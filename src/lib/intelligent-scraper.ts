// intelligent-scraper.ts
// AI-powered educational content scraper
// v2 — raises char cap to 8k, adds discoverExamsOnPage(), uses structured text extraction

import { generateWithFallback } from './ai-service';
import { extractLinksWithContext, extractStructuredText, type PageLink } from './exam-link-extractor';

// ─── Public Types ────────────────────────────────────────────────────────────

export interface ScrapedEducationalContent {
    type: 'course' | 'exam' | 'syllabus' | 'schedule' | 'mixed' | 'unknown';
    confidence: number;
    university?: string;
    courses?: CourseData[];
    semesters?: SemesterData[];
    exams?: ExamData[];
    topics?: TopicData[];
    rawContent?: string;
    availableBranches?: string[];
    requiresBranchSelection?: boolean;
}

export interface CourseData {
    code: string;
    name: string;
    semester?: string;
    credits?: number;
    instructor?: string;
    description?: string;
}

export interface SemesterData {
    name: string;
    year: number;
    courses: string[];
}

export interface ExamData {
    name: string;
    course?: string;
    date?: string;
    duration?: number;
    totalMarks?: number;
    format?: string;
}

export interface TopicData {
    name: string;
    subtopics?: string[];
    week?: number;
}

/**
 * A discovered exam from a listing/hub page
 */
export interface ExamListing {
    name: string;           // "JEE Main 2025"
    description: string;    // Brief context from surrounding text
    examUrl: string;        // Absolute URL to the exam's own page
    tags: string[];         // ["Engineering", "National", "Entrance"]
    confidence: number;     // 0–1
    rawLink: PageLink;      // Original link data (for debugging)
}

// ─── Fetch Helper ─────────────────────────────────────────────────────────────

/**
 * Fetch webpage HTML with CORS proxy chain fallback
 */
export async function fetchWebpageContent(url: string): Promise<string> {
    // 1) Direct fetch (works for same-origin or CORS-enabled sites)
    try {
        const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
        if (res.ok) {
            const txt = await res.text();
            if (txt.length > 200) {
                console.log(`✅ Direct fetch: ${txt.length} chars`);
                return txt;
            }
        }
    } catch {
        console.warn('Direct fetch failed, trying proxies…');
    }

    // 2) Proxy chain
    const proxies = [
        { name: 'corsproxy.io',      fetch: (u: string) => fetch(`https://corsproxy.io/?${encodeURIComponent(u)}`),                        parse: (r: Response) => r.text() },
        { name: 'allorigins (json)', fetch: (u: string) => fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(u)}`),           parse: async (r: Response) => (await r.json()).contents as string },
        { name: 'allorigins (raw)',  fetch: (u: string) => fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`),            parse: (r: Response) => r.text() },
        { name: 'codetabs',         fetch: (u: string) => fetch(`https://api.codetabs.com/v1/proxy/?quest=${encodeURIComponent(u)}`),      parse: (r: Response) => r.text() },
    ];

    for (const proxy of proxies) {
        try {
            console.log(`Trying ${proxy.name}…`);
            const res = await proxy.fetch(url);
            if (!res.ok) { console.warn(`${proxy.name}: HTTP ${res.status}`); continue; }
            const text = await proxy.parse(res);
            if (text && text.length > 200) {
                console.log(`✅ ${proxy.name}: ${text.length} chars`);
                return text;
            }
        } catch (e) {
            console.warn(`${proxy.name} error:`, e);
        }
    }

    throw new Error('All proxies failed. The site may be blocking automated access.');
}

/**
 * Fetch a binary resource (PDF) as a Blob
 */
export async function fetchBinaryContent(url: string): Promise<Blob | null> {
    const proxies = [
        (u: string) => fetch(`https://corsproxy.io/?${encodeURIComponent(u)}`),
        (u: string) => fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`),
        (u: string) => fetch(u), // Direct last
    ];

    for (const proxyFn of proxies) {
        try {
            const res = await proxyFn(url);
            if (res.ok) {
                const blob = await res.blob();
                if (blob.size > 500) return blob;
            }
        } catch { /* try next */ }
    }
    return null;
}

// ─── Phase 1: Exam Page Discovery ────────────────────────────────────────────

/**
 * Discover all exams listed on a hub/listing URL.
 * Use this FIRST when the user pastes a generic site URL.
 *
 * Flow:
 *   1. Fetch the HTML
 *   2. Pure-DOM link extraction (fast, no AI cost)
 *   3. AI classifies which links are real exam pages
 *
 * @returns ExamListing[] sorted by confidence
 */
export async function discoverExamsOnPage(url: string): Promise<ExamListing[]> {
    const html = await fetchWebpageContent(url);

    // Extract link candidates (pure DOM, no AI)
    const candidates = extractLinksWithContext(html, url, 80);
    const likelyLinks = candidates.filter(l => l.isLikelyExam);

    // Also capture structured text for AI context
    const pageText = extractStructuredText(html, 3000);

    if (likelyLinks.length === 0) {
        // No obvious exam links — run generic content analysis
        const fallback = await analyzeWithAI(pageText, url);
        if (fallback.exams && fallback.exams.length > 0) {
            return fallback.exams.map(e => ({
                name: e.name,
                description: e.format || '',
                examUrl: url,
                tags: [],
                confidence: 0.5,
                rawLink: { text: e.name, href: url, context: '', isLikelyExam: true }
            }));
        }
        return [];
    }

    // Build AI prompt with the link candidates + page context
    const linkSummary = likelyLinks.slice(0, 40).map((l, i) =>
        `${i + 1}. TEXT: "${l.text}" | URL: ${l.href} | CONTEXT: ${l.context.substring(0, 120)}`
    ).join('\n');

    const prompt = `You are a forensic exam analyst. Given a list of hyperlinks found on an exam website, identify which links point to specific exam pages (not generic pages, not PDFs, not login pages).

Base URL: ${url}
Page Summary:
${pageText.substring(0, 1500)}

Found Links (candidates):
${linkSummary}

For each link that represents a SPECIFIC EXAM (e.g., "JEE Main 2025", "UPSC Civil Services", "NEET UG"), return a JSON array:

[
  {
    "name": "Full exam name with year",
    "description": "1-2 sentence description from context",
    "examUrl": "Exact URL from the list above",
    "tags": ["Engineering", "National", "2025"],
    "confidence": 0.9
  }
]

Rules:
- Only include links that clearly point to a SPECIFIC exam's page
- Do NOT include: homepage links, login links, PDF links, generic category pages
- Return empty array [] if none qualify
- Return ONLY valid JSON array, no markdown`;

    try {
        const raw = await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.3-70b-versatile' });
        const clean = extractJSON(raw, true);
        const parsed: ExamListing[] = JSON.parse(clean);

        // Attach the original PageLink data
        return parsed.map(e => ({
            ...e,
            rawLink: likelyLinks.find(l => l.href === e.examUrl) || likelyLinks[0]
        })).sort((a, b) => b.confidence - a.confidence);
    } catch (err) {
        console.error('discoverExamsOnPage AI failed:', err);

        // Graceful fallback: return the top likely links as-is
        return likelyLinks.slice(0, 10).map(l => ({
            name: l.text,
            description: l.context.substring(0, 120),
            examUrl: l.href,
            tags: [],
            confidence: 0.4,
            rawLink: l
        }));
    }
}

// ─── Legacy: Generic Content Analysis ────────────────────────────────────────

/**
 * Use AI to analyze and extract structured educational content from text.
 * Used when the URL points directly to a syllabus/course page (not a listing).
 */
async function analyzeWithAI(content: string, url: string): Promise<ScrapedEducationalContent> {
    const prompt = `You are an intelligent educational content analyzer. Analyze the following webpage content and extract structured information.

URL: ${url}

Tasks:
1. Identify content type (course, exam, syllabus, schedule, mixed, or unknown)
2. Extract all relevant educational data
3. If this is a university portal listing branches (VTU, JNTU etc.), list available branches and set "requiresBranchSelection": true

Return ONLY valid JSON (no markdown):
{
  "type": "course",
  "confidence": 0.85,
  "university": "Name",
  "availableBranches": ["CSE", "ME"],
  "requiresBranchSelection": false,
  "courses": [{ "code": "CS101", "name": "Intro to CS", "semester": "1", "credits": 4 }],
  "semesters": [{ "name": "Fall 2024", "year": 2024, "courses": ["CS101"] }],
  "exams": [{ "name": "Final Exam", "course": "CS101", "date": "2024-12-15", "duration": 180, "totalMarks": 100, "format": "Theory" }],
  "topics": [{ "name": "Algorithms", "subtopics": ["Sorting", "Search"], "week": 1 }]
}

Webpage Content:
${content}

Return ONLY the JSON object.`;

    try {
        let response: string;
        try {
            response = await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
        } catch (err: any) {
            if (err.message?.includes('413') || err.message?.includes('too large') || err.message?.includes('400')) {
                const short = content.substring(0, 800) + '... [truncated]';
                response = await generateWithFallback(
                    `Analyze this content into JSON: { "type": "course", "university": "Name", "courses": [] }. Content: ${short}`,
                    { provider: 'groq', model: 'llama-3.1-8b-instant' }
                );
            } else throw err;
        }

        const clean = extractJSON(response, false);
        return { ...JSON.parse(clean), rawContent: content };
    } catch {
        return { type: 'unknown', confidence: 0, rawContent: content };
    }
}

/**
 * Main export: Scrape and analyze educational content from a direct content URL.
 * For listing pages, use discoverExamsOnPage() instead.
 */
export async function scrapeEducationalContent(url: string): Promise<ScrapedEducationalContent> {
    const html = await fetchWebpageContent(url);
    const text = extractStructuredText(html, 8000); // Raised from 1,500 to 8,000
    return analyzeWithAI(text, url);
}

// ─── Branch Augmentation (unchanged from v1) ─────────────────────────────────

export async function augmentWithBranchData(
    originalData: ScrapedEducationalContent,
    branch: string
): Promise<ScrapedEducationalContent> {
    const prompt = `You are an expert academic curriculum designer.
University: ${originalData.university || 'Generic University'}
Branch: ${branch}

Generate a structured syllabus JSON for this branch:
{
  "courses": [{ "code": "SubCode", "name": "Subject Name", "description": "Brief", "semester": "1" }],
  "exams": [{ "name": "${branch} Exam", "totalMarks": 100, "duration": 180, "format": "Theory + Practical" }],
  "topics": [{ "name": "Topic 1", "week": 1 }]
}

Context (from website):
${originalData.rawContent?.substring(0, 800) || 'No context'}`;

    try {
        const raw = await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
        const clean = extractJSON(raw, false);
        return { ...originalData, ...JSON.parse(clean), type: 'course', requiresBranchSelection: false };
    } catch {
        return originalData;
    }
}

// ─── Validation & Summaries ───────────────────────────────────────────────────

export function validateScrapedContent(content: ScrapedEducationalContent): boolean {
    if (content.type === 'unknown' || content.confidence < 0.5) return false;
    return Boolean(
        (content.courses?.length ?? 0) > 0 ||
        (content.exams?.length ?? 0) > 0 ||
        (content.topics?.length ?? 0) > 0 ||
        (content.semesters?.length ?? 0) > 0
    );
}

export function getScrapedContentSummary(content: ScrapedEducationalContent): string {
    const parts: string[] = [];
    if (content.university) parts.push(`University: ${content.university}`);
    if (content.courses?.length) parts.push(`${content.courses.length} course(s)`);
    if (content.exams?.length) parts.push(`${content.exams.length} exam(s)`);
    if (content.topics?.length) parts.push(`${content.topics.length} topic(s)`);
    if (content.semesters?.length) parts.push(`${content.semesters.length} semester(s)`);
    return parts.join(' • ') || 'No structured data found';
}

// ─── Internal Helpers ─────────────────────────────────────────────────────────

function extractJSON(raw: string, isArray: boolean): string {
    let clean = raw.trim();
    // Strip markdown code fences
    clean = clean.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');

    if (isArray) {
        const first = clean.indexOf('[');
        const last = clean.lastIndexOf(']');
        if (first !== -1 && last > first) return clean.substring(first, last + 1);
    } else {
        const first = clean.indexOf('{');
        const last = clean.lastIndexOf('}');
        if (first !== -1 && last > first) return clean.substring(first, last + 1);
    }
    return clean;
}
