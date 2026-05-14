// pdf-text-extractor.ts
// Browser-native PDF text extraction using bundled PDF.js.

import * as pdfjs from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.mjs?url';

let workerConfigured = false;

function loadPDFJS() {
    if (!workerConfigured) {
        pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
        workerConfigured = true;
    }

    return pdfjs;
}

export interface PDFExtractionResult {
    text: string;
    pageCount: number;
    success: boolean;
    error?: string;
}

/**
 * Extract text from a PDF Blob using PDF.js.
 * Returns extracted text joined from all pages, or empty string on failure.
 */
export async function extractTextFromPDF(
    blob: Blob,
    maxPages = 30
): Promise<PDFExtractionResult> {
    try {
        const pdfjsLib = loadPDFJS();
        const arrayBuffer = await blob.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const numPages = Math.min(pdf.numPages, maxPages);

        const pageTexts: string[] = [];

        for (let pageNum = 1; pageNum <= numPages; pageNum++) {
            try {
                const page = await pdf.getPage(pageNum);
                const textContent = await page.getTextContent();
                const pageText = textContent.items
                    .map((item) => ('str' in item ? item.str : ''))
                    .join(' ')
                    .replace(/\s+/g, ' ')
                    .trim();
                if (pageText) pageTexts.push(pageText);
            } catch (pageErr) {
                console.warn(`Page ${pageNum} extraction failed:`, pageErr);
            }
        }

        const fullText = pageTexts.join('\n\n').trim();
        return {
            text: fullText,
            pageCount: pdf.numPages,
            success: fullText.length > 50
        };
    } catch (err) {
        console.error('PDF extraction error:', err);
        return {
            text: '',
            pageCount: 0,
            success: false,
            error: err instanceof Error ? err.message : 'Unknown PDF error'
        };
    }
}

export function blobToFile(blob: Blob, filename: string): File {
    return new File([blob], filename, {
        type: blob.type || 'application/pdf',
        lastModified: Date.now()
    });
}

export async function extractTextFromPDFUrl(url: string): Promise<PDFExtractionResult | null> {
    try {
        const { fetchBinaryContent } = await import('./intelligent-scraper');
        const blob = await fetchBinaryContent(url);
        if (!blob) return null;
        return extractTextFromPDF(blob);
    } catch (err) {
        console.error('PDF URL extraction failed:', err);
        return null;
    }
}
