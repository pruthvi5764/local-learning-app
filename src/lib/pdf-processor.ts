// PDF Processor
// Extract text content from PDF files

import { getDocument, GlobalWorkerOptions, version } from 'pdfjs-dist';

// Configure PDF.js worker
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

if (typeof window !== 'undefined') {
    console.log('Configuring PDF Worker:', pdfWorker);
    GlobalWorkerOptions.workerSrc = pdfWorker;
}

export interface PDFExtractionResult {
    success: boolean;
    text?: string;
    pageCount?: number;
    error?: string;
}

/**
 * Extract text from PDF file
 */
export async function extractTextFromPDF(file: File): Promise<PDFExtractionResult> {
    try {
        // Convert file to ArrayBuffer
        const arrayBuffer = await file.arrayBuffer();

        // Load PDF document
        const loadingTask = getDocument({ data: arrayBuffer });
        const pdf = await loadingTask.promise;

        const pageCount = pdf.numPages;
        let fullText = '';

        // Extract text from each page
        for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
            const page = await pdf.getPage(pageNum);
            const textContent = await page.getTextContent();

            // Combine text items
            const pageText = textContent.items
                .map((item: any) => item.str)
                .join(' ');

            fullText += pageText + '\n\n';
        }

        return {
            success: true,
            text: fullText.trim(),
            pageCount
        };
    } catch (error) {
        console.error('PDF extraction error:', error);
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to extract PDF text'
        };
    }
}

/**
 * Extract text from PDF URL
 */
export async function extractTextFromPDFURL(url: string): Promise<PDFExtractionResult> {
    try {
        // Fetch PDF from URL
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Failed to fetch PDF: ${response.statusText}`);
        }

        const arrayBuffer = await response.arrayBuffer();

        // Load PDF document
        const loadingTask = getDocument({ data: arrayBuffer });
        const pdf = await loadingTask.promise;

        const pageCount = pdf.numPages;
        let fullText = '';

        // Extract text from each page
        for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
            const page = await pdf.getPage(pageNum);
            const textContent = await page.getTextContent();

            // Combine text items
            const pageText = textContent.items
                .map((item: any) => item.str)
                .join(' ');

            fullText += pageText + '\n\n';
        }

        return {
            success: true,
            text: fullText.trim(),
            pageCount
        };
    } catch (error) {
        console.error('PDF URL extraction error:', error);
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to extract PDF text from URL'
        };
    }
}

/**
 * Check if URL points to a PDF
 */
export function isPDFURL(url: string): boolean {
    return url.toLowerCase().endsWith('.pdf') ||
        url.toLowerCase().includes('.pdf?') ||
        url.toLowerCase().includes('pdf');
}

/**
 * Extract tables from PDF text
 * Simple heuristic-based table detection
 */
export function extractTablesFromText(text: string): string[][] {
    const tables: string[][] = [];
    const lines = text.split('\n');

    let currentTable: string[] = [];
    let inTable = false;

    for (const line of lines) {
        // Detect table rows (lines with multiple spaces/tabs)
        const hasMultipleColumns = line.split(/\s{2,}|\t/).length > 2;

        if (hasMultipleColumns) {
            inTable = true;
            currentTable.push(line);
        } else if (inTable && line.trim()) {
            // End of table
            if (currentTable.length > 0) {
                tables.push(currentTable);
                currentTable = [];
            }
            inTable = false;
        }
    }

    // Add last table if exists
    if (currentTable.length > 0) {
        tables.push(currentTable);
    }

    return tables;
}
