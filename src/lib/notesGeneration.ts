/**
 * Notes Generation Module
 * 
 * Core Rule: Notes ≠ Transcript
 * Notes = Curriculum-aligned explanation synthesized from captions
 */

import type { LearnerProfile } from '../types';
import type { BehavioralSignals } from './conceptMemory';
import {
    type VideoCaptions,
    type FilteredChunk,
    normalizeCaptions,
    chunkCaptions,
    filterRelevance,
    combineChunks,
    isNoisyCaptions
} from './captionProcessing';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface CurriculumContext {
    moduleTitle: string;
    topicTitle: string;
    lessonTitle: string;
    lessonObjective: string;
    learnerLevel: 'zero' | 'basic' | 'intermediate' | 'advanced';
    goalType: 'skill' | 'exam' | 'awareness';
}

export interface NotesStyleContext {
    explanationPreference: 'example-first' | 'structure-first' | 'intuition-first';
    learningPace: 'slow' | 'medium' | 'fast';
    preferredLanguage: string;
    behavioralSignals?: BehavioralSignals;
}

export interface GeneratedNotes {
    lessonSummary: string;
    keyConcepts: KeyConcept[];
    explanation: string;
    examples: Example[];
    commonConfusions: string[];
    keyTakeaways: string[];
    metadata?: NotesMetadata;
}

export interface KeyConcept {
    term: string;
    definition: string;
    order: number;
}

export interface Example {
    description: string;
    source: 'video' | 'generated';
}

export interface NotesMetadata {
    source: 'captions' | 'curriculum' | 'hybrid';
    message?: string;
    language: string;
    generatedAt: string;
}

// ============================================================================
// MAIN PIPELINE
// ============================================================================

/**
 * Generate curriculum-aligned notes from captions
 * 
 * Complete pipeline:
 * 1. Handle missing captions
 * 2. Normalize captions
 * 3. Semantic chunking
 * 4. Relevance filtering
 * 5. Generate base notes
 * 6. Adapt for goal type
 * 7. Enforce boundary of mastery
 * 8. Apply behavioral adaptation
 * 9. Handle language
 * 10. Validate quality
 */
export async function generateCurriculumAlignedNotes(
    captions: VideoCaptions | null,
    curriculum: CurriculumContext,
    style: NotesStyleContext,
    aiGenerateFunction: (prompt: string) => Promise<string>
): Promise<GeneratedNotes> {

    // 1. Handle missing captions
    if (!captions || !captions.fullText || captions.fullText.length < 100) {
        return generateNotesWithFallback(null, curriculum, style, aiGenerateFunction);
    }

    // 2. Normalize captions
    const normalized = normalizeCaptions(captions.fullText);

    if (normalized.length < 50) {
        return generateNotesWithFallback(null, curriculum, style, aiGenerateFunction);
    }

    // 3. Semantic chunking
    const chunks = chunkCaptions(normalized, captions.timestamps);

    // 4. Relevance filtering
    const filtered = filterRelevance(chunks, curriculum.lessonObjective);

    if (filtered.length === 0) {
        return generateNotesWithFallback(captions, curriculum, style, aiGenerateFunction);
    }

    // 5. Generate base notes
    let notes = await generateBaseNotes(
        filtered,
        captions,
        curriculum,
        style,
        aiGenerateFunction
    );

    // 6. Adapt for goal type
    notes = adaptNotesForGoal(notes, curriculum.goalType);

    // 7. Enforce boundary of mastery
    notes = enforceBoundary(notes, curriculum);

    // 8. Apply behavioral adaptation
    notes = adaptNotesDepth(notes, style.behavioralSignals);

    // 9. Add metadata
    notes.metadata = {
        source: 'captions',
        language: style.preferredLanguage,
        generatedAt: new Date().toISOString()
    };

    return notes;
}

// ============================================================================
// BASE NOTES GENERATION
// ============================================================================

/**
 * Generate base notes from filtered chunks
 */
async function generateBaseNotes(
    filteredChunks: FilteredChunk[],
    captions: VideoCaptions,
    curriculum: CurriculumContext,
    style: NotesStyleContext,
    aiGenerate: (prompt: string) => Promise<string>
): Promise<GeneratedNotes> {

    const combinedText = combineChunks(filteredChunks);

    const prompt = buildNotesPrompt(
        combinedText,
        curriculum,
        style,
        isNoisyCaptions(captions)
    );

    const response = await aiGenerate(prompt);

    // Parse AI response into structured notes
    return parseNotesResponse(response, style.preferredLanguage);
}

/**
 * Build AI prompt for notes generation
 */
function buildNotesPrompt(
    captionText: string,
    curriculum: CurriculumContext,
    style: NotesStyleContext,
    isNoisy: boolean
): string {
    return `You are an expert educator creating study notes.

CURRICULUM CONTEXT (GROUND TRUTH):
Module: ${curriculum.moduleTitle}
Topic: ${curriculum.topicTitle}
Lesson: ${curriculum.lessonTitle}
Objective: ${curriculum.lessonObjective}
Level: ${curriculum.learnerLevel}
Goal: ${curriculum.goalType}

VIDEO CAPTIONS (SUPPORT MATERIAL):
${isNoisy ? '[Auto-generated captions - use conservatively]' : ''}
${captionText}

CRITICAL RULES:
1. **Adapt to the Domain**:
   - IF topic is Programming/Technical: Use code snippets and technical syntax.
   - IF topic is Non-Technical (History, Soft Skills, Science, etc.): Use real-world analogies. **DO NOT generate code snippets.**
2. Notes must teach the lesson objective exactly.
3. Never copy captions verbatim - synthesize and clarify.
4. Add explanations if video missed key concepts.
5. Structure: Summary → Concepts → Explanation → Examples → Takeaways.
${curriculum.goalType === 'skill' ? '6. Focus on HOW and practical usage' : ''}
${curriculum.goalType === 'exam' ? '6. Focus on definitions and structured points' : ''}
${curriculum.goalType === 'awareness' ? '6. Focus on intuition and big picture' : ''}
7. Language: ${style.preferredLanguage}
8. Explanation style: ${style.explanationPreference}

Generate curriculum-aligned study notes in this JSON format:
{
  "lessonSummary": "3-5 line summary of what this lesson teaches",
  "keyConcepts": [
    {"term": "concept name", "definition": "clear definition", "order": 1}
  ],
  "explanation": "Main body explanation, rewritten clearly",
  "examples": [
    {"description": "example description", "source": "video" or "generated"}
  ],
  "commonConfusions": ["confusion 1", "confusion 2"],
  "keyTakeaways": ["takeaway 1", "takeaway 2", "takeaway 3"]
}`;
}

/**
 * Parse AI response into structured notes
 */
function parseNotesResponse(response: string, language: string): GeneratedNotes {
    try {
        // Try to parse as JSON
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            return {
                lessonSummary: parsed.lessonSummary || '',
                keyConcepts: parsed.keyConcepts || [],
                explanation: parsed.explanation || '',
                examples: parsed.examples || [],
                commonConfusions: parsed.commonConfusions || [],
                keyTakeaways: parsed.keyTakeaways || []
            };
        }
    } catch (error) {
        console.warn('Failed to parse JSON response, using fallback parsing');
    }

    // Fallback: Parse as markdown
    return parseMarkdownNotes(response);
}

/**
 * Fallback parser for markdown-style notes
 */
function parseMarkdownNotes(markdown: string): GeneratedNotes {
    const lines = markdown.split('\n');

    return {
        lessonSummary: extractSection(lines, 'summary') || 'Study notes for this lesson.',
        keyConcepts: extractConcepts(lines),
        explanation: extractSection(lines, 'explanation') || markdown,
        examples: extractExamples(lines),
        commonConfusions: extractList(lines, 'confusion'),
        keyTakeaways: extractList(lines, 'takeaway')
    };
}

function extractSection(lines: string[], keyword: string): string {
    const startIdx = lines.findIndex(l => l.toLowerCase().includes(keyword));
    if (startIdx === -1) return '';

    const endIdx = lines.findIndex((l, i) => i > startIdx && l.startsWith('#'));
    const section = lines.slice(startIdx + 1, endIdx === -1 ? undefined : endIdx);

    return section.join('\n').trim();
}

function extractConcepts(lines: string[]): KeyConcept[] {
    const concepts: KeyConcept[] = [];
    let order = 1;

    lines.forEach(line => {
        const match = line.match(/\*\*(.+?)\*\*:?\s*(.+)/);
        if (match) {
            concepts.push({
                term: match[1].trim(),
                definition: match[2].trim(),
                order: order++
            });
        }
    });

    return concepts;
}

function extractExamples(lines: string[]): Example[] {
    const examples: Example[] = [];

    lines.forEach(line => {
        if (line.toLowerCase().includes('example:')) {
            examples.push({
                description: line.replace(/example:/i, '').trim(),
                source: 'video'
            });
        }
    });

    return examples;
}

function extractList(lines: string[], keyword: string): string[] {
    const items: string[] = [];
    let inSection = false;

    lines.forEach(line => {
        if (line.toLowerCase().includes(keyword)) {
            inSection = true;
            return;
        }

        if (inSection && (line.startsWith('-') || line.startsWith('*') || line.match(/^\d+\./))) {
            items.push(line.replace(/^[-*\d.]\s*/, '').trim());
        } else if (inSection && line.startsWith('#')) {
            inSection = false;
        }
    });

    return items;
}

// ============================================================================
// GOAL-AWARE ADAPTATION
// ============================================================================

/**
 * Adapt notes based on learner's goal type
 */
function adaptNotesForGoal(
    notes: GeneratedNotes,
    goalType: 'skill' | 'exam' | 'awareness'
): GeneratedNotes {

    if (goalType === 'skill') {
        // Emphasize: how things work, usage context
        return {
            ...notes,
            explanation: emphasizePractical(notes.explanation),
            examples: expandExamples(notes.examples),
            keyTakeaways: notes.keyTakeaways.map(t =>
                t.includes('how') ? t : `How to use: ${t}`
            )
        };
    }

    if (goalType === 'exam') {
        // Emphasize: definitions, terminology, structured points
        return {
            ...notes,
            keyConcepts: expandDefinitions(notes.keyConcepts),
            keyTakeaways: [
                ...notes.keyTakeaways,
                '💡 Exam Tip: Focus on definitions and key terminology'
            ]
        };
    }

    if (goalType === 'awareness') {
        // Emphasize: intuition, big picture
        return {
            ...notes,
            explanation: emphasizeIntuition(notes.explanation),
            keyConcepts: simplifyForAwareness(notes.keyConcepts)
        };
    }

    return notes;
}

function emphasizePractical(explanation: string): string {
    // Add practical context markers
    return explanation.replace(/\n\n/g, '\n\n**Practical Application:** ');
}

function expandExamples(examples: Example[]): Example[] {
    // Ensure at least 2 examples
    if (examples.length < 2) {
        examples.push({
            description: 'Additional practical example to be added based on context',
            source: 'generated'
        });
    }
    return examples;
}

function expandDefinitions(concepts: KeyConcept[]): KeyConcept[] {
    return concepts.map(c => ({
        ...c,
        definition: `${c.definition} (Key term for exams)`
    }));
}

function emphasizeIntuition(explanation: string): string {
    // Simplify language, focus on "why"
    return `**Big Picture:** ${explanation}`;
}

function simplifyForAwareness(concepts: KeyConcept[]): KeyConcept[] {
    return concepts.map(c => ({
        ...c,
        definition: c.definition.split('.')[0] + '.' // First sentence only
    }));
}

// ============================================================================
// BOUNDARY OF MASTERY
// ============================================================================

/**
 * Enforce boundary of mastery - keep notes tight and correct
 */
function enforceBoundary(
    notes: GeneratedNotes,
    curriculum: CurriculumContext
): GeneratedNotes {
    // Filter out advanced topics not in lesson scope
    // This is a placeholder - actual implementation would use AI
    return notes;
}

// ============================================================================
// BEHAVIORAL ADAPTATION
// ============================================================================

/**
 * Adapt notes depth based on behavioral signals (SILENT)
 */
function adaptNotesDepth(
    notes: GeneratedNotes,
    behavioralSignals?: BehavioralSignals
): GeneratedNotes {

    if (!behavioralSignals || !behavioralSignals.message) {
        return notes;
    }

    if (behavioralSignals.struggling) {
        return {
            ...notes,
            explanation: expandExplanation(notes.explanation),
            examples: expandExamples(notes.examples),
            commonConfusions: [
                ...notes.commonConfusions,
                'Take your time with each concept - mastery comes with practice'
            ]
        };
    }

    if (behavioralSignals.skimming) {
        return {
            ...notes,
            explanation: condenseExplanation(notes.explanation),
            keyTakeaways: bulletHeavy(notes.keyTakeaways)
        };
    }

    return notes;
}

function expandExplanation(explanation: string): string {
    // Add more detail, break into smaller paragraphs
    return explanation.replace(/\. /g, '.\n\n');
}

function condenseExplanation(explanation: string): string {
    // Make more concise
    return explanation.split('\n\n').map(p =>
        p.split('.')[0] + '.'
    ).join(' ');
}

function bulletHeavy(takeaways: string[]): string[] {
    // Ensure bullet format
    return takeaways.map(t => t.startsWith('•') ? t : `• ${t}`);
}

// ============================================================================
// FALLBACK GENERATION
// ============================================================================

/**
 * Generate notes from curriculum context alone (no captions)
 */
async function generateNotesWithFallback(
    captions: VideoCaptions | null,
    curriculum: CurriculumContext,
    style: NotesStyleContext,
    aiGenerate: (prompt: string) => Promise<string>
): Promise<GeneratedNotes> {

    const prompt = `You are an expert educator creating study notes.

CURRICULUM CONTEXT:
Module: ${curriculum.moduleTitle}
Topic: ${curriculum.topicTitle}
Lesson: ${curriculum.lessonTitle}
Objective: ${curriculum.lessonObjective}
Level: ${curriculum.learnerLevel}
Goal: ${curriculum.goalType}

VIDEO CAPTIONS: Not available

TASK: Generate study notes based ONLY on the lesson objective.
Focus on teaching what the learner needs to know to achieve the objective.
IMPORTANT: Adapt content to the domain. Do NOT generate code snippets unless the topic is explicitly programming.

Generate notes in JSON format with: lessonSummary, keyConcepts, explanation, examples, commonConfusions, keyTakeaways`;

    const response = await aiGenerate(prompt);
    const notes = parseNotesResponse(response, style.preferredLanguage);

    notes.metadata = {
        source: 'curriculum',
        message: 'Notes generated based on lesson objective.',
        language: style.preferredLanguage,
        generatedAt: new Date().toISOString()
    };

    return notes;
}

// ============================================================================
// EXPORT
// ============================================================================

export {
    type VideoCaptions,
    type CaptionTimestamp
} from './captionProcessing';
