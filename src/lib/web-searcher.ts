// web-searcher.ts
// AI-powered web searching for the Smart Exam Hunter

import { fetchWebpageContent } from './intelligent-scraper';
import { generateWithFallback } from './ai-service';

export interface SearchResult {
    title: string;
    url: string;
    snippet: string;
}

export interface RankedSource {
    url: string;
    title: string;
    reason: string;
    isOfficial: boolean;
}

export interface ComprehensiveExamProfile {
    syllabusSource?: RankedSource;
    papersSource?: RankedSource;
    infoSource?: RankedSource;
    confidence: number;
    reasoning: string;
}

/**
 * Perform a web search using DuckDuckGo HTML fallback via CORS proxies.
 * DuckDuckGo HTML is used because it doesn't require JS and is easier to proxy than Google.
 */
export async function performWebSearch(query: string): Promise<SearchResult[]> {
    console.log(`[Web Search] Query: "${query}"`);
    const encodedQuery = encodeURIComponent(query);
    const url = `https://html.duckduckgo.com/html/?q=${encodedQuery}`;
    
    try {
        const html = await fetchWebpageContent(url);
        
        // Use browser's DOMParser to parse the raw HTML
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        
        const results: SearchResult[] = [];
        // DuckDuckGo HTML classes:
        // .result - the container
        // .result__title - the title link
        // .result__url - the url text
        // .result__snippet - the description
        const resultNodes = doc.querySelectorAll('.result');
        
        resultNodes.forEach(node => {
            const titleEl = node.querySelector('.result__title a');
            const snippetEl = node.querySelector('.result__snippet');
            let resultUrl = '';
            
            // Extract the actual URL from the href (DDG wraps it in a redirect sometimes)
            if (titleEl) {
                const href = titleEl.getAttribute('href') || '';
                if (href.startsWith('//duckduckgo.com/l/?uddg=')) {
                    const urlParams = new URLSearchParams(href.split('?')[1]);
                    const decoded = urlParams.get('uddg');
                    resultUrl = decoded ? decodeURIComponent(decoded) : '';
                } else {
                    resultUrl = href;
                }
            }
            
            if (titleEl && snippetEl && resultUrl) {
                const title = titleEl.textContent?.trim() || '';
                const snippet = snippetEl.textContent?.trim() || '';
                
                // Filter out non-http results and obvious DDG ads or internal links
                if (resultUrl.startsWith('http') && !resultUrl.includes('duckduckgo.com')) {
                    results.push({ title, url: resultUrl, snippet });
                }
            }
        });
        
        console.log(`[Web Search] Found ${results.length} results`);
        return results;
    } catch (err) {
        console.error('[Web Search] Failed to fetch search results:', err);
        return [];
    }
}

/**
 * Analyzes search results using AI to pick the best sources for forensic exam drilling.
 */
export async function analyzeSearchResultsWithAI(
    examDetails: { name: string; year: string; conductor?: string },
    results: SearchResult[]
): Promise<ComprehensiveExamProfile | null> {
    if (!results.length) return null;

    // Provide the top 12 results to the AI to save tokens
    const topResults = results.slice(0, 12);
    const resultsContext = topResults.map((r, i) => 
        `[${i + 1}] TITLE: "${r.title}"\nURL: ${r.url}\nSNIPPET: "${r.snippet}"`
    ).join('\n\n');

    const prompt = `You are an expert academic investigator helping a student find the EXACT official syllabus, past papers, and information for an exam.

Target Exam: ${examDetails.name}
Target Year: ${examDetails.year}
${examDetails.conductor ? `Conductor: ${examDetails.conductor}` : ''}

Here are the search results:
${resultsContext}

TASK:
Analyze these results and return a single JSON object that provides the best URL for the syllabus, the best URL for past papers, and the best URL for general information.
You may use the exact same URL for multiple categories if one portal contains everything.
Prioritize OFFICIAL websites (e.g., ending in .gov.in, .ac.in, .edu, nta.ac.in, etc.) or high-quality educational portals.
IGNORE spammy sites, test-series promotions, or irrelevant links.

Output strictly as a JSON object matching this structure:
{
  "syllabusSource": {
    "url": "https://exact-url...",
    "title": "Title of the page",
    "reason": "1-sentence explanation of why this is a good syllabus source",
    "isOfficial": true or false
  },
  "papersSource": {
    "url": "https://exact-url...",
    "title": "Title of the page",
    "reason": "1-sentence explanation of why this is a good papers source",
    "isOfficial": true or false
  },
  "infoSource": {
    "url": "https://exact-url...",
    "title": "Title of the page",
    "reason": "1-sentence explanation of why this is a good info source",
    "isOfficial": true or false
  },
  "confidence": 0.0 to 1.0 (overall confidence in these sources),
  "reasoning": "1-sentence summary of the reasoning for this profile"
}
If you cannot find a good source for a specific category, set it to null.`;

    try {
        const rawResponse = await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.3-70b-versatile' });
        
        // Extract JSON from markdown
        let clean = rawResponse.trim();
        clean = clean.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
        const firstIdx = clean.indexOf('{');
        const lastIdx = clean.lastIndexOf('}');
        if (firstIdx !== -1 && lastIdx > firstIdx) {
            clean = clean.substring(firstIdx, lastIdx + 1);
        }
        
        const profile: ComprehensiveExamProfile = JSON.parse(clean);
        return profile;
    } catch (err) {
        console.error('[Web Search] AI analysis failed:', err);
        return null;
    }
}
