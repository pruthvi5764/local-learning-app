// Step 2: Forensic Exam Analysis Pipeline
// 10-stage read-only analysis with zero intelligence leakage

import type {
    ExamTruth,
    CanonicalInput,
    TextChunk,
    ObservedSyllabusStructure,
    ParsedQuestion,
    TopicEvidence,
    QuestionPattern,
    ExamSignals,
    TopicCoupling,
    EvidenceConflict,
    AnalysisLimits,
    AnalysisConfidence,
    ExamAnalysisReport
} from '@/types/examTypes';
import { extractTextFromPDF } from './pdf-text-extractor';
import { generateAdvancedInsights } from './examAdvancedIntelligence';

// ============================================================================
// FIX 5: DOWNSTREAM TRIGGER ASSERTIONS
// ============================================================================

/**
 * Assert that no downstream modules are loaded
 * Prevents Step 2 from accidentally triggering Step 3+ functionality
 */
function assertNoDownstreamTriggers(): void {
    // Check no task engine imports
    if (typeof (globalThis as any).__taskEngineLoaded !== 'undefined') {
        throw new Error('STEP 2 VIOLATION: Task engine must not be loaded during analysis');
    }

    // Check no plan generator imports
    if (typeof (globalThis as any).__planGeneratorLoaded !== 'undefined') {
        throw new Error('STEP 2 VIOLATION: Plan generator must not be loaded during analysis');
    }

    // Check no notification service active
    if (typeof (globalThis as any).__notificationServiceActive !== 'undefined') {
        throw new Error('STEP 2 VIOLATION: Notification service must not be active during analysis');
    }
}

// ============================================================================
// STAGE 0: ENTRY GATE
// ============================================================================

interface EntryGateResult {
    allowed: boolean;
    reason?: string;
}

/**
 * Stage 0: Validate that analysis is allowed to proceed
 */
function stage0_entryGate(
    examTruth: ExamTruth,
    syllabusText?: string,
    modelPaperFiles?: File[]
): EntryGateResult {
    // Check exam exists
    if (!examTruth) {
        return { allowed: false, reason: 'Exam not found' };
    }

    // Check canAnalyze permission

    // Check canAnalyze permission
    if (examTruth.permissions?.canAnalyze === false && examTruth.type !== 'custom') {
        return { allowed: false, reason: 'Analysis not permitted for this exam (canAnalyze = false)' };
    }

    // Check syllabus OR model papers present
    const hasSyllabus = syllabusText && syllabusText.trim().length > 0;
    const hasPapers = modelPaperFiles && modelPaperFiles.length > 0;

    if (!hasSyllabus && !hasPapers) {
        return {
            allowed: false,
            reason: 'Please provide either syllabus text or model papers to analyze'
        };
    }

    return { allowed: true };
}

// ============================================================================
// STAGE 1: INPUT CANONICALIZATION
// ============================================================================

/**
 * Stage 1: Clean, normalize inputs and extract real text from PDF files.
 * THIS IS NOW ASYNC — pdf-text-extractor lazy-loads PDF.js on first call.
 */
async function stage1_canonicalize(
    syllabusText?: string,
    modelPaperFiles?: File[]
): Promise<CanonicalInput> {
    const syllabusTextChunks: TextChunk[] = [];
    const paperTextChunks: TextChunk[] = [];

    // Process syllabus text
    if (syllabusText && syllabusText.trim()) {
        const cleaned = syllabusText
            .replace(/\r\n/g, '\n')
            .replace(/\t/g, ' ')
            .replace(/  +/g, ' ')
            .replace(/^\s+|\s+$/gm, '');

        syllabusTextChunks.push({
            source: 'syllabus',
            text: syllabusText,
            cleanedText: cleaned
        });
    }

    // Process model papers — extract real text from each PDF File
    if (modelPaperFiles && modelPaperFiles.length > 0) {
        const extractions = await Promise.all(
            modelPaperFiles.map(async (file, index) => {
                try {
                    const result = await extractTextFromPDF(file);
                    if (result.success && result.text.length > 50) {
                        const cleaned = result.text
                            .replace(/\r\n/g, '\n')
                            .replace(/\t/g, ' ')
                            .replace(/  +/g, ' ')
                            .replace(/^\s+|\s+$/gm, '');
                        return {
                            source: 'model-paper' as const,
                            sourceId: `paper-${index + 1}`,
                            text: result.text,
                            cleanedText: cleaned
                        };
                    } else {
                        // Extraction failed or returned trivial text — log sentinel
                        console.warn(
                            `[Stage1] PDF text extraction yielded < 50 chars for ${file.name}. ` +
                            `Pages: ${result.pageCount}. Error: ${result.error || 'none'}`
                        );
                        return {
                            source: 'model-paper' as const,
                            sourceId: `paper-${index + 1}`,
                            text: `(No extractable text — file: ${file.name})`,
                            cleanedText: `(No extractable text — file: ${file.name})`
                        };
                    }
                } catch (err) {
                    console.warn(`[Stage1] PDF extraction threw for ${file.name}:`, err);
                    return {
                        source: 'model-paper' as const,
                        sourceId: `paper-${index + 1}`,
                        text: `(Extraction error — file: ${file.name})`,
                        cleanedText: `(Extraction error — file: ${file.name})`
                    };
                }
            })
        );
        paperTextChunks.push(...extractions);
    }

    return { syllabusTextChunks, paperTextChunks };
}

// ============================================================================
// STAGE 2: SYLLABUS STRUCTURE EXTRACTION (AI-POWERED + REGEX FALLBACK)
// ============================================================================

import { buildSyllabusExtractionPrompt, callForensicAI } from './forensicAIPrompt';
import { generateWithFallback, safeJsonParse } from './ai-service';

/**
 * Stage 2: AI-powered syllabus structure extraction with regex fallback.
 * PRIMARY  → Forensic AI prompt (handles messy, non-linear, PDF-paste formats)
 * FALLBACK → Regex-based parser (when AI is unavailable or returns invalid data)
 */
async function stage2_extractStructure(
    chunks: TextChunk[]
): Promise<ObservedSyllabusStructure> {
    if (chunks.length === 0) {
        return { structureType: 'observed-from-text', authority: 'user-provided', subjects: [] };
    }

    const text = chunks[0].cleanedText;

    // ── PRIMARY PATH: AI-powered extraction ──────────────────────────────────
    try {
        const prompt = buildSyllabusExtractionPrompt(text);
        const result = await callForensicAI(
            prompt,
            'syllabus',
            (p) => generateWithFallback(p, { provider: 'groq', model: 'llama-3.3-70b-versatile' })
        );

        if (result.success && result.data && Array.isArray(result.data.subjects)) {
            console.log('✅ Stage 2: AI extraction successful');
            return result.data as ObservedSyllabusStructure;
        }
        console.warn('⚠️ Stage 2: AI extraction failed validation, falling back to regex', result.error);
    } catch (aiErr) {
        console.warn('⚠️ Stage 2: AI unavailable, falling back to regex', aiErr);
    }

    // ── FALLBACK PATH: Hardened regex parser ─────────────────────────────────
    return stage2_regexFallback(text);
}

/**
 * Hardened regex-based fallback parser.
 * Handles common syllabus formats: numbered lists, bullets, section headers.
 */
function stage2_regexFallback(text: string): ObservedSyllabusStructure {
    const structure: ObservedSyllabusStructure = {
        structureType: 'observed-from-text',
        authority: 'user-provided',
        subjects: []
    };

    const lines = text.split('\n');
    let currentSubject: any = null;

    // Extended subject header patterns
    const subjectPatterns = [
        /^(PHYSICS|CHEMISTRY|MATHEMATICS|BIOLOGY|ENGLISH|APTITUDE|REASONING|GENERAL\s+KNOWLEDGE|ECONOMICS|SCIENCE|HISTORY|GEOGRAPHY|CIVICS|COMPUTER\s+SCIENCE|STATISTICS)$/i,
        /^(Section|Part|Subject|Module|Unit)\s*[:\-\d]*\s*([A-Za-z][\w\s]{2,})$/i,
        /^(Chapter|Unit)\s*\d+\s*[:\-]\s*(.+)$/i,
        /^\d+\.\s+([A-Z][A-Z\s]{3,})$/,
        /^[A-Z\s]{4,}:$/,
        /^#{1,3}\s+(.+)$/, // Markdown headings
    ];

    // Extended topic patterns
    const topicPatterns = [
        /^[-•*→]\s*(.+)$/,
        /^\d+\.\d+\s*(.+)$/,
        /^[A-Z]\.\s*(.+)$/,
        /^\d+\)\s*(.+)$/,
        /^\s{2,}[-•]\s*(.+)$/, // Indented bullets (subtopics treated as topics)
        /^(Topic|Concept|Subtopic)\s*\d*\s*[:\-]?\s*(.+)$/i,
    ];

    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.length < 2) continue;

        // Detect subject headers
        let subjectName: string | null = null;
        for (const pattern of subjectPatterns) {
            const match = trimmed.match(pattern);
            if (match) {
                subjectName = (match[2] || match[1] || match[0]).trim();
                break;
            }
        }

        if (subjectName) {
            if (currentSubject) structure.subjects.push(currentSubject);
            currentSubject = { name: subjectName, topics: [] };
            continue;
        }

        // Detect topics
        let topicName: string | null = null;
        for (const pattern of topicPatterns) {
            const match = trimmed.match(pattern);
            if (match) {
                topicName = (match[2] || match[1]).trim();
                break;
            }
        }

        if (topicName) {
            // Auto-create a catch-all subject if none defined yet
            if (!currentSubject) {
                currentSubject = { name: 'General', topics: [] };
            }
            currentSubject.topics.push({
                name: topicName,
                subtopics: [],
                sourceConfidence: 0.75
            });
        } else if (currentSubject && currentSubject.topics.length > 0 && trimmed.length < 80) {
            // Treat as subtopic of the last topic
            const last = currentSubject.topics[currentSubject.topics.length - 1];
            last.subtopics.push(trimmed);
        }
    }

    if (currentSubject) structure.subjects.push(currentSubject);
    return structure;
}

// ============================================================================
// STAGE 3: MODEL PAPER PARSING
// ============================================================================

/**
 * Stage 3: Parse questions from model papers (FORENSIC - MECHANICAL ONLY)
 * FIX 2: ParsedQuestion is INTERNAL ONLY - never exposed in report
 * 
 * PURPOSE: Transform raw paper text into neutral, structured observations
 * BOUNDARIES: Read-only, no difficulty, no ranking, no interpretation
 * 
 * MICRO-LOCKS (SAFETY SEALS):
 * 1. Topic mentions from FROZEN vocabulary only (no dynamic discovery)
 * 2. Boundary confidence < 0.4 → do NOT split further
 * 3. Weak parsing logged to AnalysisLimits.weakSignals
 */
async function stage3_parseQuestions(
    chunks: TextChunk[],
    observedStructure: ObservedSyllabusStructure, // MICRO-LOCK 1: Frozen vocabulary source
    weakSignals: string[] // MICRO-LOCK 3: Logging destination
): Promise<ParsedQuestion[]> {
    if (chunks.length === 0) {
        return [];
    }

    // MICRO-LOCK 1: Extract frozen topic vocabulary from confirmed syllabus
    const frozenTopicVocabulary = extractFrozenTopicVocabulary(observedStructure);

    const allQuestions: ParsedQuestion[] = [];

    // Process each paper
    for (const chunk of chunks) {
        const paperId = chunk.sourceId || `paper-${Date.now()}`;
        const questions = parseQuestionsFromPaper(
            chunk.cleanedText,
            paperId,
            frozenTopicVocabulary,
            weakSignals // Pass logging destination
        );
        allQuestions.push(...questions);
    }

    return allQuestions;
}

/**
 * MICRO-LOCK 1: Extract frozen topic vocabulary
 * NO dynamic discovery - read-only vocabulary from confirmed syllabus
 */
function extractFrozenTopicVocabulary(structure: ObservedSyllabusStructure): string[] {
    const vocabulary: string[] = [];

    structure.subjects.forEach(subject => {
        subject.topics.forEach(topic => {
            vocabulary.push(topic.name.toLowerCase());
            topic.subtopics.forEach(subtopic => {
                vocabulary.push(subtopic.toLowerCase());
            });
        });
    });

    return vocabulary;
}

/**
 * 3.1-3.6: Complete forensic question parsing pipeline
 */
function parseQuestionsFromPaper(
    paperText: string,
    paperId: string,
    frozenTopicVocabulary: string[], // MICRO-LOCK 1
    weakSignals: string[] // MICRO-LOCK 3
): ParsedQuestion[] {
    const questions: ParsedQuestion[] = [];

    // 3.1: Question Boundary Detection
    const rawBlocks = detectQuestionBoundaries(paperText);

    for (const block of rawBlocks) {
        // MICRO-LOCK 2: If boundary confidence < 0.4 → log and skip aggressive splitting
        if (block.boundaryConfidence < 0.4) {
            weakSignals.push(`Question boundaries ambiguous in ${paperId} (confidence: ${block.boundaryConfidence.toFixed(2)})`);
        }

        // 3.2: Question Number Extraction
        const questionNumber = extractQuestionNumber(block.text);

        // 3.3: Subject Mention Detection (exact only)
        const subjectMention = detectSubjectMention(block.text);

        // 3.4: Topic Mentions (MICRO-LOCK 1: frozen vocabulary only)
        const topicMentions = extractTopicMentions(block.text, frozenTopicVocabulary);

        // 3.5: Surface Feature Detection (mechanical)
        const surfaceFeatures = detectSurfaceFeatures(block.text);

        // 3.6: Parsing Confidence Calculation
        const parsingConfidence = calculateParsingConfidence(block);

        // MICRO-LOCK 3: Log weak parsing confidence
        if (parsingConfidence < 0.3) {
            weakSignals.push(`Low parsing confidence (${parsingConfidence.toFixed(2)}) for question in ${paperId}`);
        }
        if (surfaceFeatures.length < 30) {
            weakSignals.push(`Low structural clarity in short text block (${paperId})`);
        }

        questions.push({
            id: `q-${paperId}-${block.index}`,
            paperId,
            questionNumber,
            text: block.text,
            subjectMention,
            topicMentions,
            surfaceFeatures,
            parsingConfidence
        });
    }

    return questions;
}

/**
 * 3.1: Question Boundary Detection
 * Allowed signals: Q., Q1, numbered lists, option blocks
 * Rule: If ambiguous → keep larger blocks
 */
interface RawQuestionBlock {
    text: string;
    index: number;
    boundaryConfidence: number;
}

function detectQuestionBoundaries(text: string): RawQuestionBlock[] {
    const blocks: RawQuestionBlock[] = [];
    const lines = text.split('\n');

    let currentBlock = '';
    let blockIndex = 0;
    let boundaryConfidence = 0.5;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();

        // Detect question markers
        const isQuestionStart = /^(Q\.|Q\d+|Question\s+\d+|\d+\.)/.test(line);
        const hasOptions = /\(A\)|\(B\)|\(C\)|\(D\)/.test(line);

        if (isQuestionStart && currentBlock.length > 0) {
            // Save previous block
            blocks.push({
                text: currentBlock.trim(),
                index: blockIndex++,
                boundaryConfidence
            });
            currentBlock = line;
            boundaryConfidence = 0.8; // High confidence for explicit markers
        } else {
            currentBlock += '\n' + line;
            if (hasOptions) boundaryConfidence = Math.max(boundaryConfidence, 0.6);
        }
    }

    // Save last block
    if (currentBlock.trim().length > 0) {
        blocks.push({
            text: currentBlock.trim(),
            index: blockIndex,
            boundaryConfidence
        });
    }

    return blocks;
}

/**
 * 3.2: Question Number Extraction
 * Rule: Extract only if explicitly present, no inferred numbering
 */
function extractQuestionNumber(text: string): number | undefined {
    const match = text.match(/^(?:Q\.|Q|Question\s+)?(\d+)/);
    return match ? parseInt(match[1], 10) : undefined;
}

/**
 * 3.3: Subject Mention Detection
 * Allowed: Explicit words only - Physics, Chemistry, Mathematics
 * Forbidden: Guessing from topic or formula style
 */
function detectSubjectMention(text: string): 'Physics' | 'Chemistry' | 'Mathematics' | undefined {
    const lowerText = text.toLowerCase();

    if (lowerText.includes('physics')) return 'Physics';
    if (lowerText.includes('chemistry')) return 'Chemistry';
    if (lowerText.includes('mathematics') || lowerText.includes('math')) return 'Mathematics';

    return undefined; // If unsure → leave undefined
}

/**
 * 3.4: Topic Mentions (Exact Match Only)
 * MICRO-LOCK 1: Match ONLY against frozen vocabulary from confirmed syllabus
 * Rule: NO dynamic discovery, NO synonym expansion, NO normalization
 * This preserves forensic integrity and prevents ontology growth
 */
function extractTopicMentions(text: string, frozenVocabulary: string[]): string[] {
    const mentions: string[] = [];
    const lowerText = text.toLowerCase();

    // Match only against frozen vocabulary (read-only, user-confirmed)
    for (const topic of frozenVocabulary) {
        if (lowerText.includes(topic)) {
            mentions.push(topic);
        }
    }

    return mentions;
}

/**
 * 3.5: Surface Feature Detection
 * Mechanical checks only - NO semantics, NO interpretation
 */
function detectSurfaceFeatures(text: string): ParsedQuestion['surfaceFeatures'] {
    return {
        length: text.length,
        hasNumeric: /\d|=|±|kg|m\/s|cm|mol|°C/.test(text),
        hasOptions: /\(A\)|\(B\)|\(C\)|\(D\)/.test(text),
        hasDiagram: /(figure|diagram|shown|graph|chart)/i.test(text),
        isMultiStep: /(then|hence|therefore|calculate|find|determine)/i.test(text)
    };
}

/**
 * 3.6: Parsing Confidence Calculation
 * Formula: boundaryConfidence * 0.4 + structureClarity * 0.3 + textCompleteness * 0.3
 * Rule: If confidence < 0.3 → mark as weak (allowed, must be logged)
 */
function calculateParsingConfidence(block: RawQuestionBlock): number {
    const boundaryConfidence = block.boundaryConfidence;

    // Structure clarity: has question number or options
    const hasStructure = /^(Q\.|Q\d+|Question\s+\d+)/.test(block.text) || /\(A\)/.test(block.text);
    const structureClarity = hasStructure ? 0.8 : 0.4;

    // Text completeness: reasonable length
    const textCompleteness = block.text.length > 50 ? 0.8 : 0.5;

    const confidence =
        boundaryConfidence * 0.4 +
        structureClarity * 0.3 +
        textCompleteness * 0.3;

    return Math.min(confidence, 1.0);
}

// ============================================================================
// STAGE 4: TOPIC EVIDENCE MAPPING
// ============================================================================

/**
 * Stage 4: Map topic appearances (observed evidence only)
 * ISSUE 2 FIX: Includes anti-priority interpretation guard
 */
function stage4_mapEvidence(
    structure: ObservedSyllabusStructure,
    parsedQuestions: ParsedQuestion[]
): TopicEvidence[] {
    const evidence: TopicEvidence[] = [];

    // For each topic in structure, count appearances
    structure.subjects.forEach(subject => {
        subject.topics.forEach(topic => {
            const appearances = parsedQuestions.filter(q =>
                q.topicMentions.includes(topic.name)
            ).length;

            evidence.push({
                topicName: topic.name,
                appearances,
                papers: [], // TODO: Track which papers
                questions: [], // TODO: Track question IDs

                // ISSUE 2 FIX: Anti-priority guard
                interpretationGuard: {
                    isPriority: false,
                    isWeightage: false,
                    description: 'Counts only observed appearances. Not importance.'
                }
            });
        });
    });

    return evidence;
}

// ============================================================================
// REMAINING STAGES (Simplified for initial implementation)
// ============================================================================

// ============================================================================
// STAGE 5: QUESTION PATTERN DETECTION (FORENSIC)
// ============================================================================

/**
 * 5.1: Canonical Pattern Vocabulary (STATIC - NO DYNAMIC TYPES)
 * This list is FIXED and cannot be expanded by AI or inference
 */
const PATTERN_TYPES = {
    MULTI_STEP: 'multi-step phrasing',
    NUMERICAL: 'numerical computation present',
    DIAGRAM: 'diagram or figure referenced',
    OPTION_BASED: 'multiple-choice options detected',
    LONG_FORM: 'long-form question text',
    SHORT_FORM: 'short direct phrasing'
} as const;

const LONG_THRESHOLD = 200; // characters
const SHORT_THRESHOLD = 50; // characters
const MAX_EXAMPLES = 5; // Cap example count to prevent salience bias
const MIN_QUESTIONS_FOR_RELIABILITY = 5;

/**
 * Forbidden language in pattern output (MANDATORY SCAN)
 */
const FORBIDDEN_PATTERN_LANGUAGE = [
    'frequent', 'common', 'important', 'should', 'tends to',
    'usually', 'typically', 'often', 'rarely', 'always',
    'recommend', 'focus', 'priority', 'key', 'critical'
];

/**
 * Stage 5: Analyze question patterns (FORENSIC - MECHANICAL ONLY)
 * PURPOSE: Detect observable surface-level question patterns
 * BOUNDARIES: Descriptive aggregates only, no advice, no ranking
 */
async function stage5_analyzePatterns(
    questions: ParsedQuestion[],
    weakSignals: string[] // For confidence adjustment logging
): Promise<QuestionPattern[]> {
    if (questions.length === 0) {
        return [];
    }

    // 5.2: Pattern Assignment (MECHANICAL ONLY)
    const patternAssignments = assignPatternsToQuestions(questions);

    // 5.3: Frequency Aggregation
    const patterns = aggregatePatternFrequencies(patternAssignments);

    // 5.4: Confidence Adjustment
    applyConfidenceAdjustment(questions, patterns, weakSignals);

    // 5.5: Forbidden Language Scan (MANDATORY)
    const scanResult = scanForForbiddenLanguage(patterns);
    if (!scanResult.valid) {
        console.error('Stage 5 VIOLATION: Forbidden language detected:', scanResult.violations);
        weakSignals.push('Pattern detection output rejected due to forbidden language');
        return []; // Return safe empty list
    }

    return patterns;
}

/**
 * 5.2: Pattern Assignment (MECHANICAL ONLY)
 * A question may belong to multiple patterns (no exclusivity)
 */
interface PatternAssignment {
    questionId: string;
    patterns: string[];
}

function assignPatternsToQuestions(questions: ParsedQuestion[]): PatternAssignment[] {
    return questions.map(q => {
        const patterns: string[] = [];

        // Mechanical checks based on surfaceFeatures
        if (q.surfaceFeatures.isMultiStep) {
            patterns.push(PATTERN_TYPES.MULTI_STEP);
        }
        if (q.surfaceFeatures.hasNumeric) {
            patterns.push(PATTERN_TYPES.NUMERICAL);
        }
        if (q.surfaceFeatures.hasDiagram) {
            patterns.push(PATTERN_TYPES.DIAGRAM);
        }
        if (q.surfaceFeatures.hasOptions) {
            patterns.push(PATTERN_TYPES.OPTION_BASED);
        }
        if (q.surfaceFeatures.length > LONG_THRESHOLD) {
            patterns.push(PATTERN_TYPES.LONG_FORM);
        }
        if (q.surfaceFeatures.length < SHORT_THRESHOLD) {
            patterns.push(PATTERN_TYPES.SHORT_FORM);
        }

        return {
            questionId: q.id,
            patterns
        };
    });
}

/**
 * 5.3: Frequency Aggregation
 * Count occurrences and cap examples (prevents salience bias)
 */
function aggregatePatternFrequencies(assignments: PatternAssignment[]): QuestionPattern[] {
    const patternMap = new Map<string, string[]>();

    // Collect all question IDs for each pattern
    assignments.forEach(assignment => {
        assignment.patterns.forEach(pattern => {
            if (!patternMap.has(pattern)) {
                patternMap.set(pattern, []);
            }
            patternMap.get(pattern)!.push(assignment.questionId);
        });
    });

    // Convert to QuestionPattern objects
    const patterns: QuestionPattern[] = [];
    patternMap.forEach((questionIds, patternType) => {
        patterns.push({
            patternType,
            frequency: questionIds.length, // Count, not weight
            examples: questionIds.slice(0, MAX_EXAMPLES) // Cap examples
        });
    });

    // DO NOT sort by frequency (prevents UI emphasis)
    return patterns;
}

/**
 * 5.4: Confidence Adjustment (SAFETY)
 * Log weak signals if parsing confidence is low or sample size is small
 */
function applyConfidenceAdjustment(
    questions: ParsedQuestion[],
    patterns: QuestionPattern[],
    weakSignals: string[]
): void {
    // Check average parsing confidence
    const avgConfidence = questions.reduce((sum, q) => sum + q.parsingConfidence, 0) / questions.length;

    if (avgConfidence < 0.4) {
        weakSignals.push(`Pattern detection reliability reduced due to low parsing confidence (avg: ${avgConfidence.toFixed(2)})`);
    }

    // Check sample size
    if (questions.length < MIN_QUESTIONS_FOR_RELIABILITY) {
        weakSignals.push(`Pattern detection based on small sample size (${questions.length} questions)`);
    }

    // Check if any pattern has very low frequency
    patterns.forEach(pattern => {
        if (pattern.frequency === 1) {
            weakSignals.push(`Pattern "${pattern.patternType}" detected in only 1 question (low reliability)`);
        }
    });
}

/**
 * 5.5: Forbidden Language Scan (MANDATORY)
 * Scan all pattern output for forbidden words
 * If found → reject entire output
 */
function scanForForbiddenLanguage(patterns: QuestionPattern[]): { valid: boolean; violations: string[] } {
    const violations: string[] = [];

    patterns.forEach(pattern => {
        const lowerType = pattern.patternType.toLowerCase();

        FORBIDDEN_PATTERN_LANGUAGE.forEach(forbidden => {
            if (lowerType.includes(forbidden)) {
                violations.push(`Pattern type contains forbidden word "${forbidden}": ${pattern.patternType}`);
            }
        });
    });

    return {
        valid: violations.length === 0,
        violations
    };
}

/**
 * Fallback pattern detection (no AI)
 * Used when AI-powered detection fails
 */
function fallbackPatternDetection(questions: ParsedQuestion[]): QuestionPattern[] {
    const patterns: QuestionPattern[] = [];

    // Detect basic patterns using surfaceFeatures
    const multiStepCount = questions.filter(q => q.surfaceFeatures.isMultiStep).length;
    if (multiStepCount > 0) {
        patterns.push({
            patternType: 'Multi-step questions',
            frequency: multiStepCount,
            examples: questions.filter(q => q.surfaceFeatures.isMultiStep).slice(0, 3).map(q => q.id)
        });
    }

    const diagramCount = questions.filter(q => q.surfaceFeatures.hasDiagram).length;
    if (diagramCount > 0) {
        patterns.push({
            patternType: 'Questions with diagrams',
            frequency: diagramCount,
            examples: questions.filter(q => q.surfaceFeatures.hasDiagram).slice(0, 3).map(q => q.id)
        });
    }

    const numericCount = questions.filter(q => q.surfaceFeatures.hasNumeric).length;
    if (numericCount > 0) {
        patterns.push({
            patternType: 'Numerical/calculation questions',
            frequency: numericCount,
            examples: questions.filter(q => q.surfaceFeatures.hasNumeric).slice(0, 3).map(q => q.id)
        });
    }

    return patterns;
}

function stage6_deriveSignals(
    questions: ParsedQuestion[],
    evidence: TopicEvidence[]
): ExamSignals {
    if (questions.length === 0) {
        return {
            difficultyProfile: 'unknown',
            timePressureSignal: 'unknown',
            negativeMarkingSensitivity: 'medium'
        };
    }

    // 6.1: Time Pressure Signal (Heuristic)
    // Formula: (Avg Length + MultiStepCount) / Total Questions
    const multiStepCount = questions.filter(q => q.surfaceFeatures.isMultiStep).length;
    const avgLength = questions.reduce((sum, q) => sum + q.surfaceFeatures.length, 0) / questions.length;
    const numericDensity = questions.filter(q => q.surfaceFeatures.hasNumeric).length / questions.length;

    let timePressureSignal: ExamSignals['timePressureSignal'] = 'medium';
    if (avgLength > 300 || multiStepCount > questions.length * 0.6 || (numericDensity > 0.7 && avgLength < 150)) {
        timePressureSignal = 'high'; // Technical/short calculations usually mean time pressure
    } else if (avgLength < 100 && multiStepCount < questions.length * 0.2) {
        timePressureSignal = 'low';
    }

    // 6.2: Difficulty Profile (Heuristic)
    // Based on variety of surface features and complexity markers
    const hasNumericCount = questions.filter(q => q.surfaceFeatures.hasNumeric).length;
    const hasDiagramCount = questions.filter(q => q.surfaceFeatures.hasDiagram).length;
    const multiStepDensity = multiStepCount / questions.length;

    let difficultyProfile: ExamSignals['difficultyProfile'] = 'mixed';
    if (multiStepDensity > 0.7 && hasNumericCount > questions.length * 0.5) {
        difficultyProfile = 'progressive'; // High multi-step + numeric = likely high difficulty
    } else if (avgLength < 150 && !hasDiagramCount && multiStepDensity < 0.2) {
        difficultyProfile = 'uniform'; // Simple, direct questions
    }

    return {
        difficultyProfile,
        timePressureSignal,
        negativeMarkingSensitivity: 'medium' // Default as it's usually rules-based
    };
}

/**
 * Stage 7: Find topic couplings (co-occurrence analysis)
 */
function stage7_findCouplings(questions: ParsedQuestion[]): TopicCoupling[] {
    const couplings: TopicCoupling[] = [];
    const topicPairs = new Map<string, Set<string>>();

    // Find questions that mention multiple topics
    questions.forEach(q => {
        if (q.topicMentions && q.topicMentions.length > 1) {
            const primary = q.topicMentions[0];
            const secondaries = q.topicMentions.slice(1);

            if (!topicPairs.has(primary)) {
                topicPairs.set(primary, new Set());
            }

            secondaries.forEach(secondary => {
                topicPairs.get(primary)!.add(secondary);
            });
        }
    });

    // Convert to coupling objects
    topicPairs.forEach((secondaries, primary) => {
        if (secondaries.size > 0) {
            // Find questions that show this coupling
            const couplingQuestions = questions.filter(q =>
                q.topicMentions && q.topicMentions.includes(primary) &&
                q.topicMentions.some(t => secondaries.has(t))
            );

            couplings.push({
                primaryTopic: primary,
                secondaryTopics: Array.from(secondaries),
                frequency: secondaries.size,
                strength: secondaries.size / questions.length, // Relative strength
                evidenceCount: couplingQuestions.length,
                questionIds: couplingQuestions.map(q => q.id)
            });
        }
    });

    return couplings;
}

/**
 * Stage 8: Document limits, unknowns, and gaps
 * ISSUE 3 FIX: Includes evidence conflict detection
 * MICRO-LOCK 3: Includes weak parsing signals from Stage 3
 */
function stage8_documentLimits(
    structure: ObservedSyllabusStructure,
    questions: ParsedQuestion[],
    evidence: TopicEvidence[],
    weakSignalsFromStage3: string[] // MICRO-LOCK 3
): AnalysisLimits {
    const assumptions: string[] = [];
    const unknowns: string[] = [];
    const dataGaps: string[] = [];
    const weakSignals: string[] = [...weakSignalsFromStage3]; // MICRO-LOCK 3: Include Stage 3 signals
    const evidenceConflicts: EvidenceConflict[] = [];

    // Check for syllabus-only topics (in syllabus but not in papers)
    structure.subjects.forEach(subject => {
        subject.topics.forEach(topic => {
            const hasEvidence = evidence.find(e => e.topicName === topic.name && e.appearances > 0);
            if (!hasEvidence) {
                evidenceConflicts.push({
                    topic: topic.name,
                    type: 'syllabus-only',
                    severity: 'medium',
                    description: `Topic "${topic.name}" appears in syllabus but not in analyzed papers`
                });
            }
        });
    });

    // Add assumptions
    if (structure.subjects.length === 0) {
        assumptions.push('No syllabus structure provided - analysis based on papers only');
    }

    if (questions.length === 0) {
        dataGaps.push('No model papers analyzed - topic evidence unavailable');
    }

    return {
        assumptions,
        unknowns,
        dataGaps,
        weakSignals,
        evidenceConflicts
    };
}

/**
 * Stage 9: Calculate confidence with interpretation
 * FIX 4: Confidence floor rules applied
 */
function stage9_calculateConfidence(
    structure: ObservedSyllabusStructure,
    questions: ParsedQuestion[],
    patterns: QuestionPattern[],
    limits: AnalysisLimits
): AnalysisConfidence {
    // Calculate component scores
    const syllabusClarity = structure.subjects.length > 0 ? 0.7 : 0.3;
    const paperCount = questions.length > 0 ? 0.5 : 0.0;
    const patternConsistency = patterns.length > 0 ? 0.6 : 0.3;
    const parsingQuality = 0.5; // Medium for initial implementation

    const overall = (syllabusClarity + paperCount + patternConsistency + parsingQuality) / 4;

    // FIX 4: Interpret confidence level
    let level: 'unreliable' | 'partial' | 'reasonable';
    let description: string;

    if (overall < 0.3) {
        level = 'unreliable';
        description = 'Analysis highly unreliable - insufficient data or low parsing quality';
    } else if (overall < 0.6) {
        level = 'partial';
        description = 'Partial visibility only - some patterns detected but significant gaps remain';
    } else {
        level = 'reasonable';
        description = 'Reasonable coverage - not complete, but sufficient for initial understanding';
    }

    return {
        overall,
        breakdown: {
            syllabusClarity,
            paperCount,
            patternConsistency,
            parsingQuality
        },
        interpretation: {
            level,
            description
        }
    };
}

/**
 * Stage 10: Assemble final report
 */
function stage10_assembleReport(data: {
    examId: string;
    observedStructure: ObservedSyllabusStructure;
    topicEvidence: TopicEvidence[];
    questionPatterns: QuestionPattern[];
    examSignals: ExamSignals;
    topicCouplings: TopicCoupling[];
    limits: AnalysisLimits;
    confidence: AnalysisConfidence;
}): ExamAnalysisReport {
    return {
        examId: data.examId,
        generatedAt: new Date(),

        // ISSUE 4 FIX: Version and scope tagging
        analysisVersion: 'step-2-v1',
        analysisScope: 'forensics-only',

        // Stage outputs
        observedStructure: data.observedStructure,
        topicEvidence: data.topicEvidence,
        questionPatterns: data.questionPatterns,
        examSignals: data.examSignals,
        topicCouplings: data.topicCouplings,

        // Transparency
        limits: data.limits,
        confidence: data.confidence,

        // FIX 1: Analysis state (not yet reviewed)
        analysisState: {
            reviewed: false
        },

        // FIX 3: Topic normalization guard
        topicNormalization: {
            applied: false,
            reason: 'Normalization disabled in Step 2 to prevent semantic drift'
        },

        // Immutability proof
        readonly: true
    };
}

// ============================================================================
// MAIN PIPELINE
// ============================================================================

/**
 * Perform forensic analysis on exam
 * Returns immutable report awaiting user confirmation
 */
export async function performForensicAnalysis(
    examTruth: ExamTruth,
    syllabusText?: string,
    modelPaperFiles?: File[]
): Promise<ExamAnalysisReport> {
    // FIX 5: Assert no downstream triggers at start
    assertNoDownstreamTriggers();

    // Stage 0: Entry Gate
    const gateResult = stage0_entryGate(examTruth, syllabusText, modelPaperFiles);
    if (!gateResult.allowed) {
        // Return blocked report
        return {
            examId: examTruth.id,
            generatedAt: new Date(),
            analysisVersion: 'step-2-v1',
            analysisScope: 'forensics-only',
            observedStructure: {
                structureType: 'observed-from-text',
                authority: 'user-provided',
                subjects: []
            },
            topicEvidence: [],
            questionPatterns: [],
            examSignals: {
                difficultyProfile: 'unknown',
                timePressureSignal: 'unknown',
                negativeMarkingSensitivity: 'medium'
            },
            topicCouplings: [],
            limits: {
                assumptions: [],
                unknowns: [],
                dataGaps: [gateResult.reason || 'Analysis blocked'],
                weakSignals: [],
                evidenceConflicts: []
            },
            confidence: {
                overall: 0,
                breakdown: {
                    syllabusClarity: 0,
                    paperCount: 0,
                    patternConsistency: 0,
                    parsingQuality: 0
                },
                interpretation: {
                    level: 'unreliable',
                    description: gateResult.reason || 'Analysis blocked'
                }
            },
            analysisState: {
                reviewed: false
            },
            topicNormalization: {
                applied: false,
                reason: 'Normalization disabled in Step 2 to prevent semantic drift'
            },
            readonly: true
        };
    }

    // Stage 1: Canonicalization (async — extracts real PDF text)
    const canonical = await stage1_canonicalize(syllabusText, modelPaperFiles);

    // Stage 2: Structure Extraction
    const observedStructure = await stage2_extractStructure(canonical.syllabusTextChunks);

    // Stage 3: Question Parsing (INTERNAL ONLY)
    // MICRO-LOCKS: Uses frozen vocabulary, logs weak parsing
    const weakSignals: string[] = []; // MICRO-LOCK 3: Logging destination
    const parsedQuestions = await stage3_parseQuestions(
        canonical.paperTextChunks,
        observedStructure, // MICRO-LOCK 1: Frozen vocabulary source
        weakSignals // MICRO-LOCK 3: Weak parsing logging
    );

    // Stage 4: Evidence Mapping
    const topicEvidence = stage4_mapEvidence(observedStructure, parsedQuestions);

    // Stage 5: Pattern Forensics (MECHANICAL - uses weakSignals for confidence adjustment)
    const questionPatterns = await stage5_analyzePatterns(parsedQuestions, weakSignals);

    // Stage 6: Exam Signals
    const examSignals = stage6_deriveSignals(parsedQuestions, topicEvidence);

    // Stage 7: Topic Couplings
    const topicCouplings = stage7_findCouplings(parsedQuestions);

    // Stage 8: Document Limits (MICRO-LOCK 3: Include weak parsing signals)
    const limits = stage8_documentLimits(observedStructure, parsedQuestions, topicEvidence, weakSignals);

    // Stage 9: Calculate Confidence
    const confidence = stage9_calculateConfidence(
        observedStructure,
        parsedQuestions,
        questionPatterns,
        limits
    );

    // Stage 10: Assemble Report (FIX 2: parsedQuestions NOT included)
    const report = stage10_assembleReport({
        examId: examTruth.id,
        observedStructure,
        topicEvidence,
        questionPatterns,
        examSignals,
        topicCouplings,
        limits,
        confidence
    });

    // Stage 11: Advanced AI Intelligence Layer
    // Feed the raw text and get advanced synthesis
    const advancedInsights = await generateAdvancedInsights(syllabusText, canonical.paperTextChunks, examTruth);
    if (advancedInsights) {
        report.advancedInsights = advancedInsights;
        report.analysisScope = 'advanced-forensics' as any;
    }

    // FIX 5: Assert no downstream triggers at end
    assertNoDownstreamTriggers();

    return report;
}
