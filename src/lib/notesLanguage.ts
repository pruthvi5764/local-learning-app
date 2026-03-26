/**
 * Notes Language Handling Module
 * 
 * Integrates with video language fallback system
 * 
 * Critical Rule: Never translate captions directly.
 * Always translate final notes.
 */

import type { GeneratedNotes } from './notesGeneration';

// ============================================================================
// LANGUAGE HANDLING
// ============================================================================

/**
 * Translate generated notes to target language
 * 
 * IMPORTANT: Translates final notes, NOT captions
 */
export async function translateNotes(
    notes: GeneratedNotes,
    targetLanguage: string,
    aiTranslate: (text: string, targetLang: string) => Promise<string>
): Promise<GeneratedNotes> {

    if (!targetLanguage || targetLanguage === 'en') {
        return notes;
    }

    // Translate each section
    const [
        translatedSummary,
        translatedExplanation,
        translatedConfusions,
        translatedTakeaways
    ] = await Promise.all([
        aiTranslate(notes.lessonSummary, targetLanguage),
        aiTranslate(notes.explanation, targetLanguage),
        Promise.all(notes.commonConfusions.map(c => aiTranslate(c, targetLanguage))),
        Promise.all(notes.keyTakeaways.map(t => aiTranslate(t, targetLanguage)))
    ]);

    // Translate concepts
    const translatedConcepts = await Promise.all(
        notes.keyConcepts.map(async (concept) => ({
            term: await aiTranslate(concept.term, targetLanguage),
            definition: await aiTranslate(concept.definition, targetLanguage),
            order: concept.order
        }))
    );

    // Translate examples
    const translatedExamples = await Promise.all(
        notes.examples.map(async (example) => ({
            description: await aiTranslate(example.description, targetLanguage),
            source: example.source
        }))
    );

    return {
        ...notes,
        lessonSummary: translatedSummary,
        keyConcepts: translatedConcepts,
        explanation: translatedExplanation,
        examples: translatedExamples,
        commonConfusions: translatedConfusions,
        keyTakeaways: translatedTakeaways,
        metadata: {
            source: notes.metadata?.source || 'curriculum',
            message: notes.metadata?.message,
            language: targetLanguage,
            generatedAt: notes.metadata?.generatedAt || new Date().toISOString()
        }
    };
}

/**
 * Detect caption language (placeholder - would use actual API)
 */
export function detectCaptionLanguage(captionText: string): string {
    // Placeholder: Simple heuristic detection
    // In production, use language detection API

    // Check for common non-English patterns
    if (/[àáâãäåæçèéêëìíîïðñòóôõöøùúûüýþÿ]/i.test(captionText)) {
        return 'unknown-european';
    }

    if (/[а-яА-Я]/.test(captionText)) {
        return 'ru'; // Russian
    }

    if (/[一-龯]/.test(captionText)) {
        return 'zh'; // Chinese
    }

    if (/[ぁ-んァ-ン]/.test(captionText)) {
        return 'ja'; // Japanese
    }

    if (/[가-힣]/.test(captionText)) {
        return 'ko'; // Korean
    }

    if (/[ऀ-ॿ]/.test(captionText)) {
        return 'hi'; // Hindi
    }

    if (/[؀-ۿ]/.test(captionText)) {
        return 'ar'; // Arabic
    }

    // Default to English
    return 'en';
}

/**
 * Get human-readable language name
 */
export function getLanguageName(code: string): string {
    const languageNames: Record<string, string> = {
        'en': 'English',
        'es': 'Spanish',
        'fr': 'French',
        'de': 'German',
        'it': 'Italian',
        'pt': 'Portuguese',
        'ru': 'Russian',
        'zh': 'Chinese',
        'ja': 'Japanese',
        'ko': 'Korean',
        'ar': 'Arabic',
        'hi': 'Hindi',
        'bn': 'Bengali',
        'pa': 'Punjabi',
        'te': 'Telugu',
        'mr': 'Marathi',
        'ta': 'Tamil',
        'ur': 'Urdu',
        'gu': 'Gujarati',
        'kn': 'Kannada',
        'ml': 'Malayalam'
    };

    return languageNames[code] || code.toUpperCase();
}

/**
 * Format notes as markdown for display
 */
export function formatNotesAsMarkdown(notes: GeneratedNotes): string {
    let markdown = `# ${notes.metadata?.source === 'curriculum' ? '📚 ' : '🎥 '}Study Notes\n\n`;

    // Metadata message
    if (notes.metadata?.message) {
        markdown += `> ℹ️ ${notes.metadata.message}\n\n`;
    }

    // Summary
    markdown += `## Summary\n\n${notes.lessonSummary}\n\n`;

    // Key Concepts
    if (notes.keyConcepts.length > 0) {
        markdown += `## Key Concepts\n\n`;
        notes.keyConcepts
            .sort((a, b) => a.order - b.order)
            .forEach(concept => {
                markdown += `**${concept.term}**: ${concept.definition}\n\n`;
            });
    }

    // Explanation
    markdown += `## Explanation\n\n${notes.explanation}\n\n`;

    // Examples
    if (notes.examples.length > 0) {
        markdown += `## Examples\n\n`;
        notes.examples.forEach((example, i) => {
            markdown += `${i + 1}. ${example.description}\n`;
        });
        markdown += '\n';
    }

    // Common Confusions
    if (notes.commonConfusions.length > 0) {
        markdown += `## Common Confusions\n\n`;
        notes.commonConfusions.forEach(confusion => {
            markdown += `- ${confusion}\n`;
        });
        markdown += '\n';
    }

    // Key Takeaways
    if (notes.keyTakeaways.length > 0) {
        markdown += `## Key Takeaways\n\n`;
        notes.keyTakeaways.forEach(takeaway => {
            markdown += `- ${takeaway}\n`;
        });
    }

    return markdown;
}
