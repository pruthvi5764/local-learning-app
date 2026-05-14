// exam-forensic-driller.ts
// Phase 3: Deep forensic drill into a specific exam page.
// Discovers and downloads: syllabus, question papers, exam pattern, important dates.

import { fetchWebpageContent, fetchBinaryContent } from './intelligent-scraper';
import { extractStructuredText, extractPDFLinks, extractLinksWithContext, extractYearFromText, type PDFLink } from './exam-link-extractor';
import { extractTextFromPDF, blobToFile, type PDFExtractionResult } from './pdf-text-extractor';
import { generateWithFallback } from './ai-service';

// ─── Public Types ────────────────────────────────────────────────────────────

export interface QuestionPaperAsset {
    year: string;
    url: string;
    title: string;
    text?: string;     // Extracted text (if PDF was successfully fetched)
    file?: File;       // Actual File object (passed to forensic analysis)
    status: 'downloaded' | 'linked' | 'failed';
}

export interface ExamPatternInfo {
    totalMarks?: number;
    duration?: number;        // In minutes
    sections?: string[];
    markingScheme?: string;
    negativeMarking?: number;
    questionCount?: number;
    mode?: 'online' | 'offline' | 'both';
}

export interface ImportantDates {
    examDate?: string;
    admitCardDate?: string;
    registrationStart?: string;
    registrationEnd?: string;
    resultDate?: string;
    answerKeyDate?: string;
}

export type AnalysisReadiness = 'full' | 'partial' | 'manual-needed';

export interface ForensicDrillResult {
    examName: string;
    examUrl: string;

    // Syllabus
    syllabusText?: string;
    syllabusSource: 'pdf' | 'html' | 'none';
    syllabusUrl?: string;           // Direct link if text extraction failed

    // Past papers
    questionPapers: QuestionPaperAsset[];

    // Exam info
    examPattern: ExamPatternInfo;
    importantDates: ImportantDates;

    // Files ready for forensic analysis
    downloadedFiles: File[];
    failedDownloads: string[];      // URLs we couldn't fetch

    // How ready is this for the analysis pipeline?
    analysisReadiness: AnalysisReadiness;
}

export interface DrillProgress {
    stage: string;
    detail: string;
    done: boolean;
    success?: boolean;
}

// ─── Main Export ─────────────────────────────────────────────────────────────

/**
 * Drill into a specific exam URL and extract all forensic materials.
 *
 * @param examUrl      The URL of the exam's dedicated page
 * @param examName     Name of the exam (for logging)
 * @param onProgress   Optional progress callback
 */
export async function drillExamForensics(
    examUrl: string,
    examName: string,
    onProgress?: (p: DrillProgress) => void
): Promise<ForensicDrillResult> {
    const report: ForensicDrillResult = {
        examName,
        examUrl,
        syllabusSource: 'none',
        questionPapers: [],
        examPattern: {},
        importantDates: {},
        downloadedFiles: [],
        failedDownloads: [],
        analysisReadiness: 'manual-needed'
    };

    const progress = (stage: string, detail: string, done = false, success?: boolean) => {
        console.log(`[DrillForensics] ${stage}: ${detail}`);
        onProgress?.({ stage, detail, done, success });
    };

    // ── Stage 1: Fetch the exam page ─────────────────────────────────────────
    progress('Fetching page', `Loading ${examUrl}…`);
    let html: string;
    try {
        html = await fetchWebpageContent(examUrl);
        progress('Fetching page', 'Page loaded successfully', true, true);
    } catch (err) {
        progress('Fetching page', 'Failed to load page', true, false);
        return report;
    }

    const pageText = extractStructuredText(html, 8000);
    const pdfLinks = extractPDFLinks(html, examUrl);

    // ── Stage 2: AI-powered extraction of pattern + dates ────────────────────
    progress('Parsing exam info', 'Extracting exam pattern and dates with AI…');
    try {
        const aiInfo = await extractExamInfoWithAI(pageText, examUrl);
        report.examPattern = aiInfo.examPattern;
        report.importantDates = aiInfo.importantDates;
        progress('Parsing exam info', 'Exam pattern and dates extracted', true, true);
    } catch {
        progress('Parsing exam info', 'AI extraction failed, continuing…', true, false);
    }

    // ── Stage 3: Find and download syllabus ──────────────────────────────────
    const syllabusPDFs = pdfLinks.filter(l => l.likelyType === 'syllabus');
    const syllabusHtmlLinks = extractLinksWithContext(html, examUrl, 30)
        .filter(l => {
            const t = (l.text + l.href + l.context).toLowerCase();
            return t.includes('syllabus') || t.includes('curriculum');
        });

    if (syllabusPDFs.length > 0) {
        const target = syllabusPDFs[0];
        progress('Syllabus', `Found syllabus PDF: ${target.text || target.href}`);
        const result = await downloadAndExtract(target.href, 'syllabus.pdf');
        if (result.file) {
            report.downloadedFiles.push(result.file);
            report.syllabusSource = 'pdf';
            report.syllabusUrl = target.href;
            report.syllabusText = result.text || undefined;
            progress('Syllabus', `Downloaded: ${result.text?.length || 0} chars extracted`, true, true);
        } else {
            report.syllabusUrl = target.href;
            report.failedDownloads.push(target.href);
            progress('Syllabus', 'PDF download blocked — link saved for manual download', true, false);
        }
    } else if (syllabusHtmlLinks.length > 0) {
        // Try fetching the syllabus HTML page instead
        const target = syllabusHtmlLinks[0];
        progress('Syllabus', `Fetching syllabus page: ${target.text}`);
        try {
            const syllHtml = await fetchWebpageContent(target.href);
            report.syllabusText = extractStructuredText(syllHtml, 6000);
            report.syllabusSource = 'html';
            report.syllabusUrl = target.href;
            progress('Syllabus', `Syllabus page extracted: ${report.syllabusText.length} chars`, true, true);
        } catch {
            progress('Syllabus', 'Syllabus page fetch failed', true, false);
        }
    } else {
        // Try to pull syllabus content from the current page itself
        const syllabusInPage = extractSyllabusFromPageText(pageText);
        if (syllabusInPage && syllabusInPage.length > 200) {
            report.syllabusText = syllabusInPage;
            report.syllabusSource = 'html';
            progress('Syllabus', `Syllabus content found in page: ${syllabusInPage.length} chars`, true, true);
        } else {
            progress('Syllabus', 'No syllabus found on this page', true, false);
        }
    }

    // ── Stage 4: Find and download question papers ────────────────────────────
    const paperPDFs = pdfLinks.filter(l =>
        l.likelyType === 'question-paper' || l.likelyType === 'answer-key'
    );

    if (paperPDFs.length > 0) {
        progress('Question Papers', `Found ${paperPDFs.length} paper(s) — downloading…`);
        const maxPapers = Math.min(paperPDFs.length, 5); // Limit to 5 most recent

        for (let i = 0; i < maxPapers; i++) {
            const paper = paperPDFs[i];
            const year = extractYearFromText(`${paper.text} ${paper.href}`);
            const title = paper.text || `${examName} Paper ${year || i + 1}`;

            progress('Question Papers', `Downloading: ${title}…`);
            const result = await downloadAndExtract(paper.href, `paper_${year || i + 1}.pdf`);

            const asset: QuestionPaperAsset = {
                year: year || `Paper ${i + 1}`,
                url: paper.href,
                title,
                text: result.text,
                file: result.file || undefined,
                status: result.file ? 'downloaded' : (result.linked ? 'linked' : 'failed')
            };

            report.questionPapers.push(asset);
            if (result.file) {
                report.downloadedFiles.push(result.file);
            } else {
                report.failedDownloads.push(paper.href);
            }
        }
        progress('Question Papers', `${report.questionPapers.filter(p => p.status === 'downloaded').length}/${maxPapers} papers downloaded`, true, true);
    } else {
        progress('Question Papers', 'No question papers found on this page', true, false);
    }

    // ── Stage 5: Calculate analysis readiness ────────────────────────────────
    const hasSyllabus = !!report.syllabusText && report.syllabusText.length > 100;
    const hasPapers = report.downloadedFiles.length > 0;

    if (hasSyllabus && hasPapers) {
        report.analysisReadiness = 'full';
    } else if (hasSyllabus || hasPapers) {
        report.analysisReadiness = 'partial';
    } else {
        report.analysisReadiness = 'manual-needed';
    }

    progress('Complete', `Analysis readiness: ${report.analysisReadiness}`, true, true);
    return report;
}

// ─── Unified Multi-Drill Wrapper ─────────────────────────────────────────────
/**
 * Drill into multiple distinct exam URLs (e.g. syllabus page, papers page).
 * Executes drills concurrently and intelligently merges their results into a 
 * single, unified ForensicDrillResult.
 */
export async function drillMultipleExamForensics(
    examUrls: string[],
    examName: string,
    onProgress?: (p: DrillProgress) => void
): Promise<ForensicDrillResult> {
    if (!examUrls || examUrls.length === 0) {
        throw new Error('No valid URLs provided to drill.');
    }

    if (examUrls.length === 1) {
        return drillExamForensics(examUrls[0], examName, onProgress);
    }

    onProgress?.({ stage: 'Initialization', detail: `Preparing multi-drill across ${examUrls.length} aggregated sources`, done: false });

    // Drill concurrently
    const results = await Promise.all(
        examUrls.map(url => drillExamForensics(url, examName, onProgress))
    );

    // Initial Merge Base
    const mergedResult: ForensicDrillResult = {
        examName,
        examUrl: examUrls[0], // Main reference url
        syllabusSource: 'none',
        questionPapers: [],
        examPattern: {},
        importantDates: {},
        downloadedFiles: [],
        failedDownloads: [],
        analysisReadiness: 'manual-needed'
    };

    let aggregatedSyllabusText = '';

    for (const r of results) {
        // Concatenate syllabus
        if (r.syllabusText) {
            aggregatedSyllabusText += `\n\n--- Extracted from ${r.examUrl} ---\n${r.syllabusText}`;
            if (r.syllabusSource !== 'none') {
                mergedResult.syllabusSource = r.syllabusSource; 
                mergedResult.syllabusUrl = r.syllabusUrl || r.examUrl;
            }
        }

        // Combine papers
        mergedResult.questionPapers.push(...r.questionPapers);

        // Combine files and fails
        mergedResult.downloadedFiles.push(...r.downloadedFiles);
        mergedResult.failedDownloads.push(...r.failedDownloads);

        // Shallow merge Objects (later ones overwrite, or we could selectively take valid values)
        Object.keys(r.examPattern).forEach(k => {
            const val = (r.examPattern as any)[k];
            if (val !== null && val !== undefined && val !== '') (mergedResult.examPattern as any)[k] = val;
        });
        
        Object.keys(r.importantDates).forEach(k => {
            const val = (r.importantDates as any)[k];
            if (val !== null && val !== undefined && val !== '') (mergedResult.importantDates as any)[k] = val;
        });
    }

    if (aggregatedSyllabusText.trim()) {
        mergedResult.syllabusText = aggregatedSyllabusText.trim();
    }

    // Deduplicate papers by URL
    const seenFiles = new Set<string>();
    mergedResult.questionPapers = mergedResult.questionPapers.filter(p => {
        if (seenFiles.has(p.url)) return false;
        seenFiles.add(p.url);
        return true;
    });

    const hasSyllabus = !!mergedResult.syllabusText && mergedResult.syllabusText.length > 100;
    const hasPapers = mergedResult.downloadedFiles.length > 0;

    if (hasSyllabus && hasPapers) {
        mergedResult.analysisReadiness = 'full';
    } else if (hasSyllabus || hasPapers) {
        mergedResult.analysisReadiness = 'partial';
    } else {
        mergedResult.analysisReadiness = 'manual-needed';
    }

    onProgress?.({ stage: 'Complete', detail: `Unified Multi-Drill Complete: Readiness = ${mergedResult.analysisReadiness}`, done: true, success: true });

    return mergedResult;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

interface DownloadResult {
    file: File | null;
    text: string | null;
    linked: boolean;
}

/**
 * Download a PDF URL and extract its text content.
 * Returns null file if download is blocked by CORS.
 */
async function downloadAndExtract(url: string, filename: string): Promise<DownloadResult> {
    try {
        const blob = await fetchBinaryContent(url);
        if (!blob) {
            return { file: null, text: null, linked: true };
        }

        const file = blobToFile(blob, filename);
        const extraction = await extractTextFromPDF(blob);

        return {
            file,
            text: extraction.success ? extraction.text : null,
            linked: false
        };
    } catch {
        return { file: null, text: null, linked: true };
    }
}

/**
 * AI extraction of exam pattern and important dates from page text
 */
async function extractExamInfoWithAI(pageText: string, url: string): Promise<{
    examPattern: ExamPatternInfo;
    importantDates: ImportantDates;
}> {
    const prompt = `Analyze this exam page and extract the exam pattern and important dates.

URL: ${url}

Page Content:
${pageText.substring(0, 4000)}

Return ONLY valid JSON, no markdown:
{
  "examPattern": {
    "totalMarks": 300,
    "duration": 180,
    "sections": ["Physics", "Chemistry", "Mathematics"],
    "markingScheme": "+4 for correct, -1 for wrong",
    "negativeMarking": 1,
    "questionCount": 90,
    "mode": "online"
  },
  "importantDates": {
    "examDate": "2025-01-22",
    "admitCardDate": "2025-01-14",
    "registrationStart": "2024-10-28",
    "registrationEnd": "2024-11-22",
    "resultDate": null
  }
}

Use null for unknown fields. Return ONLY the JSON object.`;

    const response = await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.3-70b-versatile' });
    const clean = cleanJSON(response, false);
    const parsed = JSON.parse(clean);

    return {
        examPattern: parsed.examPattern || {},
        importantDates: parsed.importantDates || {}
    };
}

/**
 * Try to extract inline syllabus content from page text.
 * Used when no separate syllabus PDF or page is found.
 */
function extractSyllabusFromPageText(text: string): string | null {
    const lower = text.toLowerCase();
    const syllabusIdx = lower.indexOf('syllabus');
    const curriculumIdx = lower.indexOf('curriculum');
    const schemeIdx = lower.indexOf('scheme of examination');

    const startIdx = Math.min(
        ...[syllabusIdx, curriculumIdx, schemeIdx].filter(i => i !== -1)
    );

    if (startIdx === Infinity) return null;

    // Take up to 4000 chars from the syllabus section
    return text.substring(Math.max(0, startIdx - 100), startIdx + 4000);
}



function cleanJSON(raw: string, isArray: boolean): string {
    let clean = raw.trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    if (isArray) {
        const a = clean.indexOf('['), b = clean.lastIndexOf(']');
        if (a !== -1 && b > a) return clean.substring(a, b + 1);
    } else {
        const a = clean.indexOf('{'), b = clean.lastIndexOf('}');
        if (a !== -1 && b > a) return clean.substring(a, b + 1);
    }
    return clean;
}
