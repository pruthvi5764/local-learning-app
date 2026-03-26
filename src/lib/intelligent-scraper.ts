// Intelligent Web Scraper Service
// Uses AI to understand and extract structured educational content from any webpage

import { generateWithFallback } from './ai-service';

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
 * Fetch webpage content with CORS handling
 */
async function fetchWebpageContent(url: string): Promise<string> {
    // 1. Try Direct fetch (works if CORS is enabled on target or same origin)
    try {
        const response = await fetch(url);
        if (response.ok) {
            const text = await response.text();
            console.log(`✅ Direct fetch success. Size: ${text.length}`);
            return text;
        }
    } catch (e) {
        console.warn(`Direct fetch failed for ${url}, trying proxy chain...`);
    }

    // Proxy candidates
    // Note: Free proxies often get rate limited or blocked. We try multiple.
    const proxies = [
        { name: 'corsproxy.io', url: (u: string) => `https://corsproxy.io/?${encodeURIComponent(u)}` },
        { name: 'allorigins (json)', url: (u: string) => `https://api.allorigins.win/get?url=${encodeURIComponent(u)}`, isJson: true },
        { name: 'allorigins (raw)', url: (u: string) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}` },
        { name: 'codetabs', url: (u: string) => `https://api.codetabs.com/v1/proxy/?quest=${encodeURIComponent(u)}` },
        { name: 'google translate', url: (u: string) => `https://translate.google.com/translate?sl=auto&tl=en&u=${encodeURIComponent(u)}&client=webapp` },
    ];

    for (const proxy of proxies) {
        try {
            console.log(`Attempting via ${proxy.name}...`);
            const proxyUrl = proxy.url(url);
            const response = await fetch(proxyUrl);

            if (response.ok) {
                let text = '';
                if (proxy.isJson) {
                    const data = await response.json();
                    text = data.contents;
                } else {
                    text = await response.text();
                }

                if (text && text.length > 500) {
                    console.log(`✅ ${proxy.name} success. Size: ${text.length}`);
                    return text;
                }
            } else {
                console.warn(`${proxy.name} failed: ${response.status}`);
            }
        } catch (e) {
            console.warn(`${proxy.name} error:`, e);
        }
    }

    throw new Error("Failed to fetch content. The website might be blocking automated access or proxies.");
}

/**
 * Clean and parse HTML content
 */
function parseAndCleanHTML(html: string): string {
    // Create a temporary div to parse HTML
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    // Remove script and style tags
    const scripts = doc.querySelectorAll('script, style, noscript');
    scripts.forEach(el => el.remove());

    // Get text content
    let text = doc.body.textContent || '';

    // Clean up whitespace
    text = text
        .replace(/\s+/g, ' ')
        .replace(/\n+/g, '\n')
        .trim();

    // Limit to safe size for AI (max 1500 chars)
    if (text.length > 1500) {
        text = text.substring(0, 1500) + '...';
    }

    return text;
}

/**
 * Use AI to analyze and extract structured educational content
 */
async function analyzeWithAI(content: string, url: string): Promise<ScrapedEducationalContent> {
    console.log("Analyzing content size:", content.length);
    let prompt = `You are an intelligent educational content analyzer. Analyze the following webpage content and extract structured information.

URL: ${url}

Your task:
1. Identify the content type (course, exam, syllabus, schedule, mixed, or unknown)
2. Extract all relevant educational data
3. Structure it properly with high confidence
4. **CRITICAL**: If this is a University/College main page (like VTU, JNTU), list the available Engineering Branches/Courses found (e.g., CSE, ISE, ME, CE) and set "requiresBranchSelection": true.

Look for:
- University/institution name
- Course codes (e.g., CS101, MATH201) and names
- Semesters/academic periods (e.g., Fall 2024, Semester 1)
- Exam dates, formats, and details
- Topics, subtopics, and weekly schedules
- Grading schemes and credit hours
- Instructors and descriptions
- **Available Branches/Departments** (if generic university page)

Return ONLY valid JSON in this exact format (no markdown, no code blocks). Use these EXACT keys:

{
  "type": "course",
  "confidence": 0.85,
  "university": "Example University",
  "availableBranches": ["CSE", "ME", "ECE"],
  "requiresBranchSelection": true,
  "courses": [
    {
      "code": "CS101",
      "name": "Intro to CS",
      "semester": "1",
      "credits": 4,
      "instructor": "Dr. Smith",
      "description": "Basic concepts"
    }
  ],
  "semesters": [
    {
      "name": "Fall 2024",
      "year": 2024,
      "courses": ["CS101"]
    }
  ],
  "exams": [
    {
      "name": "Final Exam",
      "course": "CS101",
      "date": "2024-12-15",
      "duration": 180,
      "totalMarks": 100,
      "format": "Theory"
    }
  ],
  "topics": [
    {
      "name": "Algorithms",
      "subtopics": ["Sorting", "Search"],
      "week": 1
    }
  ]
}

Webpage Content:
${content}

Remember: Return ONLY the JSON object, nothing else.`;

    try {
        let response;
        try {
            response = await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
        } catch (genError: any) {
            // RETRY STRATEGY: If content too large, truncate fiercely and retry with minimal prompt
            if (genError.message?.includes('413') || genError.message?.includes('too large') || genError.message?.includes('400')) {
                console.warn("⚠️ Content too large for AI. Retrying with aggressive truncation...");
                const shortContent = content.substring(0, 600) + '... [Truncated]';
                // Minimal prompt for retry
                prompt = `Analyze this content into valid JSON. Example: { "type": "course", "university": "Name", "availableBranches": ["CSE"], "requiresBranchSelection": true, "courses": [] }. Content: ${shortContent}`;
                response = await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
                console.log("✅ Retry successful with short content");
            } else {
                throw genError;
            }
        }

        // Clean the response - remove markdown code blocks if present
        let cleanedResponse = response.trim();
        if (cleanedResponse.startsWith('```json')) {
            cleanedResponse = cleanedResponse.replace(/^```json\n/, '').replace(/\n```$/, '');
        } else if (cleanedResponse.startsWith('```')) {
            cleanedResponse = cleanedResponse.replace(/^```\n/, '').replace(/\n```$/, '');
        }

        // Extract JSON object - find first { to last }
        const firstBrace = cleanedResponse.indexOf('{');
        const lastBrace = cleanedResponse.lastIndexOf('}');

        if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
            cleanedResponse = cleanedResponse.substring(firstBrace, lastBrace + 1);
        } else {
            console.warn("AI response does not contain valid JSON structure:", cleanedResponse.substring(0, 100));
            return {
                type: 'unknown',
                confidence: 0,
                rawContent: content
            };
        }

        const parsed = JSON.parse(cleanedResponse);
        return {
            ...parsed,
            rawContent: content
        };
    } catch (error) {
        console.error('AI analysis failed:', error);
        // Return unknown type if AI fails
        return {
            type: 'unknown',
            confidence: 0,
            rawContent: content
        };
    }
}

/**
 * Augment scraped data with specific branch syllabus
 * Uses the LLM's knowledge + context to generate branch-specific syllabus
 */
export async function augmentWithBranchData(originalData: ScrapedEducationalContent, branch: string): Promise<ScrapedEducationalContent> {
    console.log(`Augmenting data for branch: ${branch}`);
    const prompt = `You are an expert academic curriculum designer.
    The user is looking for the syllabus and exam topics for:
    University: ${originalData.university || "Generic University"}
    Branch/Course: ${branch}

    Based on your knowledge of this university's standard curriculum and the provided context, generate a DETAILED structure of the key subjects and topics for this branch.

    Return valid JSON matching this format:
    {
      "courses": [
         { "code": "SubCode", "name": "Subject Name", "description": "Brief summary", "semester": "Sem Number" }
      ],
      "exams": [
         { "name": "${branch} Exam", "totalMarks": 100, "duration": 180, "format": "Theory + Practical" }
      ],
      "topics": [
         { "name": "Subject Topic 1", "week": 1 }
      ]
    }

    Context (from website):
    ${originalData.rawContent?.substring(0, 800) || "No context"}
    `;

    try {
        const response = await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
        // Clean the response
        let cleanedResponse = response.trim();
        if (cleanedResponse.startsWith('```json')) cleanedResponse = cleanedResponse.replace(/^```json\n/, '').replace(/\n```$/, '');
        else if (cleanedResponse.startsWith('```')) cleanedResponse = cleanedResponse.replace(/^```\n/, '').replace(/\n```$/, '');

        const firstBrace = cleanedResponse.indexOf('{');
        const lastBrace = cleanedResponse.lastIndexOf('}');
        if (firstBrace !== -1 && lastBrace !== -1) cleanedResponse = cleanedResponse.substring(firstBrace, lastBrace + 1);

        const augmentedParts = JSON.parse(cleanedResponse);

        return {
            ...originalData,
            ...augmentedParts, // Override generic data with specific branch data
            type: 'course', // Now it's a specific course
            requiresBranchSelection: false // Done
        };
    } catch (e) {
        console.error("Failed to augment data:", e);
        return originalData;
    }
}

/**
 * Main function: Scrape and analyze educational content from URL
 */
export async function scrapeEducationalContent(url: string): Promise<ScrapedEducationalContent> {
    try {
        // Step 1: Fetch webpage content
        const html = await fetchWebpageContent(url);

        // Step 2: Parse and clean HTML
        const cleanedContent = parseAndCleanHTML(html);

        // Step 3: AI Analysis
        const analysis = await analyzeWithAI(cleanedContent, url);

        return analysis;
    } catch (error) {
        throw new Error(`Scraping failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}

/**
 * Validate scraped content
 */
export function validateScrapedContent(content: ScrapedEducationalContent): boolean {
    if (content.type === 'unknown' || content.confidence < 0.5) {
        return false;
    }

    const hasData = Boolean(
        (content.courses && content.courses.length > 0) ||
        (content.exams && content.exams.length > 0) ||
        (content.topics && content.topics.length > 0) ||
        (content.semesters && content.semesters.length > 0)
    );

    return hasData;
}

/**
 * Get human-readable summary of scraped content
 */
export function getScrapedContentSummary(content: ScrapedEducationalContent): string {
    const parts: string[] = [];

    if (content.university) {
        parts.push(`University: ${content.university}`);
    }

    if (content.courses && content.courses.length > 0) {
        parts.push(`${content.courses.length} course(s)`);
    }

    if (content.exams && content.exams.length > 0) {
        parts.push(`${content.exams.length} exam(s)`);
    }

    if (content.topics && content.topics.length > 0) {
        parts.push(`${content.topics.length} topic(s)`);
    }

    if (content.semesters && content.semesters.length > 0) {
        parts.push(`${content.semesters.length} semester(s)`);
    }

    return parts.join(' • ') || 'No structured data found';
}
