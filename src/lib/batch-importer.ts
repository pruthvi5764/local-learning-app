// Batch URL Importer
// Process multiple URLs simultaneously

import { scrapeExamData, type ScrapedExamData } from './web-scraper';
import { extractTextFromPDFURL, isPDFURL } from './pdf-processor';
import { generateAIResponse } from './ai-service';

export interface BatchImportItem {
    url: string;
    status: 'pending' | 'processing' | 'success' | 'error';
    data?: ScrapedExamData;
    error?: string;
    progress?: number;
}

export interface BatchImportResult {
    items: BatchImportItem[];
    successCount: number;
    errorCount: number;
    totalCount: number;
}

/**
 * Process multiple URLs in batch
 */
export async function batchImportURLs(
    urls: string[],
    onProgress?: (progress: BatchImportResult) => void
): Promise<BatchImportResult> {
    const items: BatchImportItem[] = urls.map(url => ({
        url,
        status: 'pending' as const
    }));

    const result: BatchImportResult = {
        items,
        successCount: 0,
        errorCount: 0,
        totalCount: urls.length
    };

    // Process URLs sequentially to avoid overwhelming the server
    for (let i = 0; i < urls.length; i++) {
        const item = items[i];
        item.status = 'processing';
        item.progress = 0;

        try {
            // Check if URL is a PDF
            if (isPDFURL(item.url)) {
                // Extract text from PDF
                const pdfResult = await extractTextFromPDFURL(item.url);

                if (pdfResult.success && pdfResult.text) {
                    // Use AI to extract exam data from PDF text
                    item.data = await extractExamDataFromText(pdfResult.text, item.url);
                    item.status = 'success';
                    result.successCount++;
                } else {
                    item.status = 'error';
                    item.error = pdfResult.error || 'Failed to extract PDF';
                    result.errorCount++;
                }
            } else {
                // Regular webpage scraping
                const scrapedData = await scrapeExamData(item.url);

                if (scrapedData.success) {
                    item.data = scrapedData;
                    item.status = 'success';
                    result.successCount++;
                } else {
                    item.status = 'error';
                    item.error = scrapedData.error;
                    result.errorCount++;
                }
            }
        } catch (error) {
            item.status = 'error';
            item.error = error instanceof Error ? error.message : 'Unknown error';
            result.errorCount++;
        }

        item.progress = 100;

        // Call progress callback
        if (onProgress) {
            onProgress({ ...result });
        }

        // Add delay between requests to avoid rate limiting
        if (i < urls.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 2000));
        }
    }

    return result;
}

/**
 * Extract exam data from text using AI
 */
async function extractExamDataFromText(text: string, url: string): Promise<ScrapedExamData> {
    const prompt = `You are an expert at extracting exam-related information from documents.

Analyze the following text and extract ALL relevant exam information.

URL: ${url}
Content:
${text.substring(0, 15000)} ${text.length > 15000 ? '...(truncated)' : ''}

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

Return ONLY valid JSON, no additional text.

JSON Response:`;

    try {
        const response = await generateAIResponse(prompt);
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
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to extract data'
        };
    }
}

/**
 * Merge multiple scraped data into one
 */
export function mergeScrapedData(dataArray: ScrapedExamData[]): ScrapedExamData {
    const merged: ScrapedExamData = {
        success: true,
        examName: '',
        syllabus: {
            subjects: [],
            topics: [],
            rawText: ''
        },
        questionPapers: [],
        examPattern: {},
        importantDates: {}
    };

    for (const data of dataArray) {
        if (!data.success) continue;

        // Merge exam name (use first non-empty)
        if (!merged.examName && data.examName) {
            merged.examName = data.examName;
        }

        // Merge syllabus
        if (data.syllabus) {
            if (data.syllabus.subjects) {
                merged.syllabus!.subjects = [
                    ...new Set([...merged.syllabus!.subjects, ...data.syllabus.subjects])
                ];
            }

            if (data.syllabus.topics) {
                merged.syllabus!.topics = [...merged.syllabus!.topics, ...data.syllabus.topics];
            }

            if (data.syllabus.rawText) {
                merged.syllabus!.rawText += '\n\n' + data.syllabus.rawText;
            }
        }

        // Merge question papers
        if (data.questionPapers) {
            merged.questionPapers = [...merged.questionPapers!, ...data.questionPapers];
        }

        // Merge exam pattern (use first complete one)
        if (data.examPattern && !merged.examPattern?.totalMarks) {
            merged.examPattern = data.examPattern;
        }

        // Merge dates (use first available)
        if (data.examDate && !merged.examDate) {
            merged.examDate = data.examDate;
        }

        if (data.importantDates) {
            merged.importantDates = { ...merged.importantDates, ...data.importantDates };
        }
    }

    return merged;
}
