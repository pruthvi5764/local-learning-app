// exam-link-extractor.ts
// Pure DOM-based link extractor with surrounding context
// NO AI calls — runs entirely in the browser on raw HTML
// Used as Step 1 of the URL Discovery pipeline

export interface PageLink {
    text: string;       // Anchor text (trimmed)
    href: string;       // Resolved absolute URL
    context: string;    // ~150 chars of surrounding text (parent element text)
    isLikelyExam: boolean; // Pre-scored heuristic flag
}

// Keywords that strongly suggest this link points to an exam page
const EXAM_KEYWORDS = [
    'exam', 'test', 'jee', 'neet', 'cuet', 'upsc', 'ssc', 'gate', 'cat',
    'mat', 'gmat', 'gre', 'ias', 'ips', 'cet', 'board', 'competitive',
    'entrance', 'recruitment', 'selection', 'syllabus', 'paper', 'notification',
    'admit', 'result', 'merit', 'rank', 'score', 'percentile',
    'degree', 'diploma', 'course', 'semester', 'university', 'college',
    'vtu', 'jntu', 'anna', 'amu', 'du', 'bhu', 'iit', 'nit', 'aiims',
    '2024', '2025', '2026'
];

// Keywords that suggest a link is navigation/UI noise (skip these)
const NOISE_KEYWORDS = [
    'login', 'register', 'signup', 'sign-up', 'about us', 'contact',
    'privacy', 'terms', 'disclaimer', 'sitemap', 'career', 'advertise',
    'feedback', 'faq', 'helpdesk', 'facebook', 'twitter', 'youtube',
    'instagram', 'whatsapp', 'telegram', 'home', 'back', 'next', 'prev',
    'click here', 'read more', 'know more', 'download', 'pdf', 'menu'
];

/**
 * Resolve a relative URL against a base URL
 */
function resolveUrl(href: string, baseUrl: string): string {
    try {
        return new URL(href, baseUrl).href;
    } catch {
        return href;
    }
}

/**
 * Get surrounding context text for a DOM element
 * Walks up to the nearest block-level ancestor and takes its text content
 */
function getSurroundingContext(el: Element): string {
    // Walk up to find a meaningful block container
    const blockTags = ['P', 'LI', 'TD', 'DIV', 'SECTION', 'ARTICLE', 'ASIDE'];
    let current: Element | null = el.parentElement;

    while (current) {
        if (blockTags.includes(current.tagName)) {
            const text = (current.textContent || '').replace(/\s+/g, ' ').trim();
            if (text.length > 20 && text.length < 600) {
                return text.substring(0, 200);
            }
        }
        current = current.parentElement;
    }

    // Fallback: use the element's own parent text
    return (el.parentElement?.textContent || '').replace(/\s+/g, ' ').trim().substring(0, 200);
}

/**
 * Score a link text + context for exam likelihood
 */
function scoreExamLikelihood(text: string, context: string, href: string): boolean {
    const combined = `${text} ${context} ${href}`.toLowerCase();
    const noiseCount = NOISE_KEYWORDS.filter(k => combined.includes(k)).length;
    const examCount = EXAM_KEYWORDS.filter(k => combined.includes(k)).length;

    // Must have exam signals and the anchor text must be meaningful
    const hasExamSignal = examCount >= 1;
    const textIsSubstantial = text.length > 4 && text.length < 120;
    const notNoise = noiseCount === 0;
    const hrefIsHtml = !href.endsWith('.pdf') && !href.endsWith('.jpg') && !href.endsWith('.png');

    return hasExamSignal && textIsSubstantial && notNoise && hrefIsHtml;
}

/**
 * Main export: Extract all links with context from raw HTML
 *
 * @param html        Raw HTML string fetched from the page
 * @param baseUrl     Base URL for resolving relative hrefs
 * @param maxLinks    Max number of links to return (default 80)
 * @returns           Array of PageLink objects, sorted by exam likelihood
 */
export function extractLinksWithContext(
    html: string,
    baseUrl: string,
    maxLinks = 80
): PageLink[] {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    // Remove noisy elements before scanning links
    const noisy = doc.querySelectorAll('script, style, noscript, nav, footer, header, aside, .ads, .advertisement, [id*="cookie"], [class*="cookie"]');
    noisy.forEach(el => el.remove());

    const anchors = Array.from(doc.querySelectorAll('a[href]'));
    const seen = new Set<string>();
    const links: PageLink[] = [];

    for (const anchor of anchors) {
        const rawHref = anchor.getAttribute('href') || '';
        if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) continue;

        const href = resolveUrl(rawHref, baseUrl);
        if (seen.has(href)) continue;
        seen.add(href);

        const text = (anchor.textContent || '').replace(/\s+/g, ' ').trim();
        if (!text) continue;

        const context = getSurroundingContext(anchor);
        const isLikelyExam = scoreExamLikelihood(text, context, href);

        links.push({ text, href, context, isLikelyExam });

        if (links.length >= maxLinks * 2) break; // Over-collect then filter
    }

    // Sort: exam-likely links first
    links.sort((a, b) => (b.isLikelyExam ? 1 : 0) - (a.isLikelyExam ? 1 : 0));

    return links.slice(0, maxLinks);
}

/**
 * Extract all PDF links from a page (for syllabus/paper discovery)
 */
export interface PDFLink {
    text: string;
    href: string;
    context: string;
    likelyType: 'syllabus' | 'question-paper' | 'answer-key' | 'notification' | 'admit-card' | 'other';
    year?: string;       // Extracted year (e.g. "2024")
}

const PDF_TYPE_PRIORITY: Record<PDFLink['likelyType'], number> = {
    'syllabus': 0,
    'question-paper': 1,
    'answer-key': 2,
    'notification': 3,
    'admit-card': 4,
    'other': 5
};


const PDF_TYPE_SIGNALS: Record<PDFLink['likelyType'], string[]> = {
    'syllabus':       ['syllabus', 'curriculum', 'scheme', 'paper pattern', 'subjects'],
    'question-paper': ['question paper', 'previous year', 'sample paper', 'model paper', 'past paper', 'pyq', 'old paper'],
    'answer-key':     ['answer key', 'solution', 'expected answer', 'official key'],
    'notification':   ['notification', 'official notice', 'brochure', 'advertisement', 'advt', 'notice'],
    'admit-card':     ['admit card', 'hall ticket', 'admit', 'hall pass'],
    'other':          []
};

function classifyPDFLink(text: string, context: string, href: string): PDFLink['likelyType'] {
    const combined = `${text} ${context} ${href}`.toLowerCase();

    for (const [type, signals] of Object.entries(PDF_TYPE_SIGNALS) as [PDFLink['likelyType'], string[]][]) {
        if (type === 'other') continue;
        if (signals.some(s => combined.includes(s))) return type;
    }
    return 'other';
}

export function extractPDFLinks(html: string, baseUrl: string): PDFLink[] {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    const anchors = Array.from(doc.querySelectorAll('a[href]'));
    const seen = new Set<string>();
    const pdfLinks: PDFLink[] = [];

    for (const anchor of anchors) {
        const rawHref = anchor.getAttribute('href') || '';
        if (!rawHref) continue;

        const href = resolveUrl(rawHref, baseUrl);
        const isPDF = href.toLowerCase().includes('.pdf') ||
            href.toLowerCase().includes('download') ||
            rawHref.toLowerCase().includes('pdf');

        if (!isPDF) continue;
        if (seen.has(href)) continue;
        seen.add(href);

        const text = (anchor.textContent || '').replace(/\s+/g, ' ').trim();
        const context = getSurroundingContext(anchor);
        const year = extractYearFromText(`${text} ${href} ${context}`) || undefined;

        pdfLinks.push({
            text,
            href,
            context,
            likelyType: classifyPDFLink(text, context, href),
            year
        });
    }

    return pdfLinks.sort((a, b) => {
        // First sort by type priority
        const typeDiff = PDF_TYPE_PRIORITY[a.likelyType] - PDF_TYPE_PRIORITY[b.likelyType];
        if (typeDiff !== 0) return typeDiff;

        // Within same type, sort descending by year (most recent first)
        const yearA = parseInt(a.year || '0', 10);
        const yearB = parseInt(b.year || '0', 10);
        return yearB - yearA;
    });
}

/**
 * Extract a year from a string (for question paper dating)
 * Matches 4-digit years between 2000 and 2099
 */
export function extractYearFromText(text: string): string | null {
    const match = text.match(/\b(20[0-9]{2})\b/);
    return match ? match[1] : null;
}

/**
 * Extract visible page text with structure (for AI analysis)
 * Smarter than the old 1,500-char approach — preserves headings and lists
 */
export function extractStructuredText(html: string, maxChars = 8000): string {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    // Remove noise
    doc.querySelectorAll('script, style, noscript, nav, footer, .ads, [class*="cookie"]').forEach(el => el.remove());

    const parts: string[] = [];

    // Extract page title
    const title = doc.querySelector('title')?.textContent?.trim();
    if (title) parts.push(`# ${title}`);

    // Extract headings with their immediate content
    const headings = doc.querySelectorAll('h1, h2, h3, h4');
    for (const h of headings) {
        const hText = h.textContent?.replace(/\s+/g, ' ').trim();
        if (hText && hText.length > 2 && hText.length < 200) {
            parts.push(`## ${hText}`);

            // Get the next sibling paragraph/list for context
            let sibling = h.nextElementSibling;
            let sibCount = 0;
            while (sibling && sibCount < 3) {
                const sibText = sibling.textContent?.replace(/\s+/g, ' ').trim();
                if (sibText && sibText.length > 5 && sibText.length < 400) {
                    parts.push(sibText);
                }
                sibling = sibling.nextElementSibling;
                sibCount++;
            }
        }
    }

    // Extract lists
    const lists = doc.querySelectorAll('ul, ol');
    for (const list of lists) {
        const items = list.querySelectorAll('li');
        for (const item of items) {
            const iText = item.textContent?.replace(/\s+/g, ' ').trim();
            if (iText && iText.length > 2 && iText.length < 200) {
                parts.push(`- ${iText}`);
            }
        }
    }

    const result = parts.join('\n').replace(/\n{3,}/g, '\n\n').trim();
    return result.length > maxChars ? result.substring(0, maxChars) + '\n...[truncated]' : result;
}
