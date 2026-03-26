// Web Scraper Service
// Extracts exam data from university/board URLs using AI-powered content analysis

import { generateAIResponse } from './ai-service';

export interface ScrapedExamData {
    success: boolean;
    examName?: string;
    examDate?: string;
    syllabus?: {
        subjects: string[];
        topics: { subject: string; topics: string[] }[];
        rawText?: string;
    };
    questionPapers?: {
        year: string;
        url: string;
        title: string;
    }[];
    examPattern?: {
        totalMarks?: number;
        duration?: number;
        sections?: string[];
        markingScheme?: string;
    };
    importantDates?: {
        examDate?: string;
        registrationStart?: string;
        registrationEnd?: string;
    };
    error?: string;
}

// CORS proxy to bypass browser restrictions
const CORS_PROXIES = [
    'https://api.allorigins.win/raw?url=',
    'https://corsproxy.io/?',
    'https://api.codetabs.com/v1/proxy?quest='
];

/**
 * Fetch webpage content via CORS proxy
 */
async function fetchWithProxy(url: string): Promise<string> {
    // Try each proxy until one works
    for (const proxy of CORS_PROXIES) {
        try {
            const response = await fetch(proxy + encodeURIComponent(url), {
                method: 'GET',
                headers: {
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                }
            });

            if (response.ok) {
                return await response.text();
            }
        } catch (error) {
            console.warn(`Proxy ${proxy} failed, trying next...`);
            continue;
        }
    }

    throw new Error('All CORS proxies failed. The website may be blocking requests.');
}

/**
 * Extract text content from HTML
 */
function extractTextFromHTML(html: string): string {
    // Create a temporary DOM element to parse HTML
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    // Remove script and style tags
    const scripts = doc.querySelectorAll('script, style, noscript');
    scripts.forEach(el => el.remove());

    // Get text content
    const text = doc.body.textContent || '';

    // Clean up whitespace
    return text
        .replace(/\s+/g, ' ')
        .replace(/\n+/g, '\n')
        .trim();
}

/**
 * Use AI to extract exam data from webpage content
 */
async function extractExamDataWithAI(content: string, url: string): Promise<ScrapedExamData> {
    const prompt = `You are an expert at extracting exam-related information from university/board websites.

Analyze the following webpage content and extract ALL relevant exam information.

URL: ${url}
Content:
${content.substring(0, 15000)} ${content.length > 15000 ? '...(truncated)' : ''}

Extract and return a JSON object with the following structure:
{
  "examName": "Full name of the exam",
  "examDate": "Exam date if mentioned (YYYY-MM-DD format)",
  "syllabus": {
    "subjects": ["Subject 1", "Subject 2", ...],
    "topics": [
      {"subject": "Subject 1", "topics": ["Topic 1", "Topic 2", ...]},
      ...
    ],
    "rawText": "Full syllabus text if available"
  },
  "questionPapers": [
    {"year": "2024", "url": "URL to paper", "title": "Paper title"},
    ...
  ],
  "examPattern": {
    "totalMarks": 100,
    "duration": 180,
    "sections": ["Section A", "Section B"],
    "markingScheme": "Description of marking scheme"
  },
  "importantDates": {
    "examDate": "YYYY-MM-DD",
    "registrationStart": "YYYY-MM-DD",
    "registrationEnd": "YYYY-MM-DD"
  }
}

IMPORTANT:
- Extract ONLY information that is explicitly present
- For URLs in questionPapers, make them absolute URLs (prepend base URL if needed)
- If information is not found, omit that field or use null
- Be thorough - look for syllabus links, PDF links, exam pattern details
- Return ONLY valid JSON, no additional text

JSON Response:`;

    try {
        const response = await generateAIResponse(prompt);

        // Extract JSON from response
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error('AI did not return valid JSON');
        }

        const data = JSON.parse(jsonMatch[0]);

        return {
            success: true,
            ...data
        };
    } catch (error) {
        console.error('AI extraction failed:', error);
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to extract data with AI'
        };
    }
}

/**
 * Main function to scrape exam data from URL
 */
export async function scrapeExamData(url: string): Promise<ScrapedExamData> {
    try {
        // Validate URL
        if (!url || !url.startsWith('http')) {
            return {
                success: false,
                error: 'Invalid URL. Please provide a valid HTTP/HTTPS URL.'
            };
        }

        // Fetch webpage content
        console.log('Fetching content from:', url);
        const html = await fetchWithProxy(url);

        // Extract text content
        const textContent = extractTextFromHTML(html);

        if (!textContent || textContent.length < 100) {
            return {
                success: false,
                error: 'Could not extract meaningful content from the webpage.'
            };
        }

        // Use AI to extract exam data
        console.log('Analyzing content with AI...');
        const examData = await extractExamDataWithAI(textContent, url);

        return examData;
    } catch (error) {
        console.error('Scraping error:', error);
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to scrape webpage'
        };
    }
}

/**
 * Extract syllabus from scraped data
 */
export function extractSyllabusFromData(data: ScrapedExamData) {
    if (!data.success || !data.syllabus) {
        return null;
    }

    return {
        subjects: data.syllabus.subjects || [],
        topics: data.syllabus.topics || [],
        rawText: data.syllabus.rawText
    };
}

/**
 * Extract question papers from scraped data
 */
export function extractQuestionPapersFromData(data: ScrapedExamData) {
    if (!data.success || !data.questionPapers) {
        return [];
    }

    return data.questionPapers;
}

/**
 * Extract exam pattern from scraped data
 */
export function extractExamPatternFromData(data: ScrapedExamData) {
    if (!data.success || !data.examPattern) {
        return null;
    }

    return data.examPattern;
}
