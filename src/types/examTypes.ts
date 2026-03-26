// Exam Corner - Type Definitions
// Complete type system for custom exam coaching

// ============================================================================
// STEP 1: PREDEFINED EXAM INFRASTRUCTURE
// ============================================================================

/**
 * Exam mode - how the exam is conducted
 */
export type ExamMode = 'computer-based' | 'paper-based' | 'mixed';

/**
 * Question rules for exams with optional questions
 * Example: JEE Main shows 90 questions but student attempts only 75
 */
export interface QuestionRule {
    totalQuestionsShown: number;
    questionsToAttempt: number;
    isOptional: boolean;
}

/**
 * Permission system for exam mutability
 * Enforces who can do what with an exam
 */
export interface ExamPermissions {
    canEdit: boolean;      // Can user modify exam structure?
    canDelete: boolean;    // Can user delete this exam?
    canAnalyze: boolean;   // Can AI analyze this exam? (Step 1: false for predefined)
}

/**
 * Predefined exam configuration (immutable, versioned)
 * This is the canonical truth for exams like JEE Main, NEET, etc.
 */
export interface PredefinedExamConfig {
    id: string;                    // e.g., 'jee-main-2025'
    version: string;               // e.g., 'v1' - for future updates
    name: string;                  // e.g., 'JEE Main 2025'
    year: number;                  // e.g., 2025
    examDate?: Date;               // Optional specific date (overrides Jan 1 default)
    conductingBody: string;        // e.g., 'NTA'
    mode: ExamMode;                // e.g., 'computer-based'
    durationMinutes: number;       // e.g., 180

    // Subject structure (topics will be empty in Step 1)
    subjects: ExamSubject[];

    // Question rules
    questionRule?: QuestionRule;

    // Marking scheme
    markingScheme: MarkingScheme;

    // Permissions (locked for predefined exams)
    permissions: ExamPermissions;

    // Metadata
    createdAt: Date;
    description?: string;
    analysis?: ExamAnalysis;
}

// ============================================================================
// STEP 2: FORENSIC ANALYSIS TYPES (Read-Only, Industrial-Grade)
// ============================================================================

/**
 * Canonical input after cleaning and normalization
 */
export interface CanonicalInput {
    syllabusTextChunks: TextChunk[];
    paperTextChunks: TextChunk[];
}

export interface TextChunk {
    source: 'syllabus' | 'model-paper';
    sourceId?: string;
    text: string;
    cleanedText: string;
}

/**
 * ISSUE 1 FIX: Renamed from SyllabusMap to ObservedSyllabusStructure
 * This is NOT authoritative - it's observed from user-provided text
 */
export interface ObservedSyllabusStructure {
    structureType: 'observed-from-text'; // Not canonical
    authority: 'user-provided'; // Not system-verified

    subjects: {
        name: string;
        topics: {
            name: string;
            subtopics: string[];
            sourceConfidence: number; // 0-1
        }[];
    }[];
}

// STEP 2C: STAGE 3 OUTPUT (INTERNAL ONLY - NEVER IN UI)
export interface ParsedQuestion {
    id: string; // UUID
    paperId: string; // sourceId from TextChunk
    questionNumber?: number; // Only if explicitly detected
    text: string; // Raw question text

    // Exact mentions only (no inference)
    subjectMention?: 'Physics' | 'Chemistry' | 'Mathematics';
    topicMentions: string[]; // EXACT string matches only

    // Surface features (mechanical detection only)
    surfaceFeatures: {
        length: number; // Character count
        hasNumeric: boolean; // Digits, equations, units
        hasOptions: boolean; // A/B/C/D detected
        hasDiagram: boolean; // Words like "figure", "diagram"
        isMultiStep: boolean; // Connectors: then, hence, calculate
    };

    parsingConfidence: number; // 0-1

    // FORBIDDEN: difficulty, weight, priority, tags
}

/**
 * ISSUE 2 FIX: Topic evidence with anti-priority interpretation guard
 */
export interface TopicEvidence {
    topicName: string;
    appearances: number;
    papers: string[];
    questions: string[];

    // CRITICAL: Prevent misinterpretation as priority
    interpretationGuard: {
        isPriority: false;
        isWeightage: false;
        description: 'Counts only observed appearances. Not importance.';
    };
}

export interface QuestionPattern {
    patternType: string; // descriptive only
    frequency: number;
    examples: string[];
    // NO advice, NO strategy
}

export interface ExamSignals {
    difficultyProfile: 'uniform' | 'mixed' | 'progressive' | 'unknown';
    timePressureSignal: 'low' | 'medium' | 'high' | 'unknown';
    negativeMarkingSensitivity: 'low' | 'medium' | 'high';
}

export interface TopicCoupling {
    primaryTopic: string;
    secondaryTopics: string[];
    frequency: number; // Number of co-occurrences
    strength: number; // 0-1 coupling strength
    evidenceCount: number;
    questionIds: string[];
}

/**
 * ISSUE 3 FIX: Evidence conflict reporting
 */
export interface EvidenceConflict {
    topic: string;
    type: 'syllabus-only' | 'paper-only';
    severity: 'low' | 'medium' | 'high';
    description: string;
}

/**
 * Analysis limits with conflict reporting
 */
export interface AnalysisLimits {
    assumptions: string[];
    unknowns: string[];
    dataGaps: string[];
    weakSignals: string[];

    // ISSUE 3 FIX: Report conflicts between syllabus and papers
    evidenceConflicts: EvidenceConflict[];
}

export interface AnalysisConfidence {
    overall: number; // 0-1
    breakdown: {
        syllabusClarity: number;
        paperCount: number;
        patternConsistency: number;
        parsingQuality: number;
    };
    interpretation: {
        level: 'unreliable' | 'partial' | 'reasonable';
        description: string;
    };
}

/**
 * Forensic analysis report (immutable, awaiting confirmation)
 */
export interface ExamAnalysisReport {
    examId: string;
    generatedAt: Date;

    // ISSUE 4 FIX: Version and scope tagging
    analysisVersion: 'step-2-v1';
    analysisScope: 'forensics-only';

    // Stage outputs (AGGREGATED ONLY - no raw questions)
    observedStructure: ObservedSyllabusStructure; // ISSUE 1: Renamed
    topicEvidence: TopicEvidence[]; // ISSUE 2: Has interpretation guard
    questionPatterns: QuestionPattern[];
    examSignals: ExamSignals;
    topicCouplings: TopicCoupling[];

    // Critical transparency
    limits: AnalysisLimits; // ISSUE 3: Includes conflicts
    confidence: AnalysisConfidence;

    // FIX 1: Split analysis state from user decision
    analysisState: {
        reviewed: boolean;
        userDecision?: 'confirm' | 'reject';
        reviewedAt?: Date;
    };

    // FIX 3: Topic normalization guard
    topicNormalization: {
        applied: false;
        reason: 'Normalization disabled in Step 2 to prevent semantic drift';
    };

    // Immutability proof
    readonly: true;

    // FIX 2: parsedQuestions is INTERNAL ONLY - NOT in this report
}

// ============================================================================
// EXISTING TYPES (PRESERVED)
// ============================================================================

export interface ExamSubject {
    id: string;
    name: string;
    topics: ExamTopic[];
    weightage?: number; // Percentage
}

export interface ExamTopic {
    id: string;
    subjectId: string;
    name: string;
    subtopics: ExamSubtopic[];
    priority?: 'high' | 'medium' | 'low';
    weightage?: number;
    estimatedHours?: number;
}

export interface ExamSubtopic {
    id: string;
    topicId: string;
    name: string;
    depth: 'recall' | 'understand' | 'apply' | 'analyze' | 'evaluate';
    keywords?: string[];
    estimatedHours?: number;
}

export interface MarkingScheme {
    totalMarks: number;
    sections: ExamSection[];
    negativeMarking?: {
        enabled: boolean;
        deduction: number; // Per wrong answer
    };
    passingMarks?: number;
    timeLimit?: number; // minutes
}

export interface ExamSection {
    id: string;
    name: string;
    totalQuestions: number;
    marksPerQuestion: number;
    questionType: 'mcq' | 'numerical' | 'subjective' | 'mixed';
    optional?: boolean;
}

export interface ModelPaper {
    id: string;
    year?: string;
    name: string;
    fileUrl?: string;
    questions?: ExamQuestion[];
    analysis?: {
        topicDistribution: Map<string, number>;
        difficultyDistribution: Map<string, number>;
        patterns: string[];
    };
}

export interface ExamQuestion {
    id: string;
    topicId: string;
    question: string;
    type: 'mcq' | 'numerical' | 'subjective';
    difficulty: 'easy' | 'medium' | 'hard';
    marks: number;
    solution?: string;
}

export interface CustomExamInput {
    name: string;
    examDate: Date;
    description?: string;
    syllabusText?: string; // Pasted syllabus
    syllabusFile?: File;
    subjects: string[]; // User-entered subject names
    topics?: string[]; // Optional topic list
    markingScheme?: Partial<MarkingScheme>;
    modelPapers?: File[];
    additionalInfo?: string;
}

export interface ExamTruth {
    id: string;
    type: 'custom' | 'predefined';
    name: string;
    examDate: Date;
    createdAt: Date;

    // Core syllabus
    syllabus: {
        subjects: ExamSubject[];
        totalTopics: number;
        totalSubtopics: number;
    };

    // Optional syllabus text (for AI analysis)
    syllabusText?: string;

    // Marking scheme
    markingScheme: MarkingScheme;

    // Model papers
    modelPapers: ModelPaper[];

    // Metadata
    isConfirmed: boolean;
    lastModified: Date;
    source: 'user-input' | 'ai-extracted' | 'hybrid' | 'predefined';

    // AI analysis (populated in Stage 2)
    analysis?: ExamAnalysis;

    // STEP 2: Forensic Analysis Report (confirmed and frozen)
    analysisReport?: ExamAnalysisReport;

    // STEP 3: Master Coaching Plan (confirmed and frozen)
    coachingPlan?: MasterCoachingPlan;

    // STEP 4: Execution State (signals for invisible adaptation)
    executionState?: ExecutionState;

    // STEP 5: Memory Store (invisible retention tracking)
    memoryStore?: MemoryStore;

    // STEP 6: Final Mode State (silent transition to exam-ready)
    finalModeState?: FinalModeState;

    // STEP 1: Permissions and versioning
    permissions?: ExamPermissions;  // Defines mutability rules
    version?: string;               // For predefined exams (e.g., 'v1')
    conductingBody?: string;        // e.g., 'NTA' for JEE Main
    mode?: ExamMode;                // e.g., 'computer-based'
    durationMinutes?: number;       // e.g., 180
    questionRule?: QuestionRule;    // e.g., 90 shown, 75 attempt
    attemptsAllowed?: number;       // Number of attempts allowed (default: 1)
}

// AI-generated exam analysis (Phase 2 output)
export interface ExamAnalysis {
    overview: string;
    totalEstimatedHours?: number;
    topicPriority: {
        high: ExamTopic[];
        medium: ExamTopic[];
        low: ExamTopic[];
    };
    patterns?: {
        questionTypes: string[];
        commonTopics: string[];
        difficultyCurve: string;
        timeManagementTips: string[];
        trapAreas?: string[];
        confidence?: number;
    };
    riskAreas: {
        topic: string;
        reason: string;
        mitigation?: string;
    }[];
    assumptions: string[];
    confidence: number;
    generatedAt?: Date;

    // Advanced forensics (Phase 2 Upgraded)
    advancedAnalysis?: {
        questionArchetypes: {
            archetype: string;
            description: string;
            frequency: number;
            exampleTopics: string[];
        }[];
        topicDepthProfiles: {
            topic: string;
            depthDistribution: {
                recall: number;
                application: number;
                reasoning: number;
            };
        }[];
        attemptRiskIndex: {
            topic: string;
            riskScore: number;
            riskFactors: string[];
        }[];
        timeDensityAnalysis: {
            topic: string;
            avgTimeSeconds: number;
            relativeTimeCost: 'low' | 'medium' | 'high';
        }[];
        noveltyProfile: {
            topic: string;
            repeatability: 'high' | 'medium' | 'low';
            reasoning: string;
        }[];
        crossConceptCoupling: {
            primaryTopic: string;
            secondaryTopics: string[];
            evidenceCount: number;
        }[];
        speedVsAccuracyBias: 'speed' | 'accuracy' | 'balanced';
        unknowns: string[];
    };
}

export interface ExamValidationResult {
    isValid: boolean;
    errors: string[];
    warnings: string[];
    suggestions: string[];
    completeness: number; // 0-100
}

// Exam store state
export interface ExamState {
    exams: ExamTruth[];
    activeExamId: string | null;

    // Actions
    createCustomExam: (input: CustomExamInput) => Promise<string>; // Returns exam ID
    updateExamTruth: (examId: string, updates: Partial<ExamTruth>) => void;
    confirmExamTruth: (examId: string) => void;
    deleteExam: (examId: string) => void;
    setActiveExam: (examId: string) => void;

    // STEP 1: Predefined exam actions
    loadPredefinedExam: (examId: string) => string; // Returns exam ID

    // Getters
    getExam: (examId: string) => ExamTruth | undefined;
    getActiveExam: () => ExamTruth | undefined;
    validateExam: (examId: string) => ExamValidationResult;

    // STEP 1: Permission check getters
    canModifyExam: (examId: string) => boolean;
    isPredefinedExam: (examId: string) => boolean;

    // STEP 2A: Forensic analysis state and actions
    pendingReports: Record<string, ExamAnalysisReport>;
    generateAnalysisReport: (examId: string, syllabusText?: string, modelPaperFiles?: File[]) => Promise<ExamAnalysisReport>;
    confirmAnalysisReport: (examId: string) => void;
    rejectAnalysisReport: (examId: string) => void;
    getPendingReport: (examId: string) => ExamAnalysisReport | undefined;
}

// ============================================================================
// STEP 3: MASTER COACHING PLAN TYPES
// ============================================================================

/**
 * Student Input (MANDATORY QUESTIONS - no defaults)
 * These are explicit, not inferred
 */
export interface StudentInput {
    availableDaysPerWeek: number; // 1-7
    dailyTimeRange: {
        min: number; // minutes per day
        max: number; // minutes per day
    };
    pacePreference: 'slow' | 'medium' | 'fast';
    stressTolerance: 'low' | 'medium' | 'high';
    goalFraming: 'exam-certainty' | 'rank-optimization';
    // FIX 2: goalFraming affects ONLY language tone, NEVER time allocation
}

/**
 * Preparation Phase (5 phases, fixed order)
 * FIX 1: Phase 3 renamed to "Focus Rebalancing" (not "High-Weight Areas")
 */
export interface PreparationPhase {
    phaseNumber: 1 | 2 | 3 | 4 | 5;
    phaseName: 'Foundation' | 'Depth & Application' | 'Focus Rebalancing' | 'Practice & Accuracy' | 'Revision & Strategy';
    intent: string; // What this phase is for
    notFor: string; // What it is NOT for
    focusDescription: string; // Broad, non-specific (FIX 3: NO evidence counts)
    constraints: string[]; // What not to worry about
    successCriteria: string[]; // Psychological markers only
    durationWeeks: number;
    startDate: Date;
    endDate: Date;
}

/**
 * Master Coaching Plan (Step 3 Output)
 * First intelligence layer - calm, ethical, phase-based
 */
export interface MasterCoachingPlan {
    readonly examId: string;
    readonly generatedAt: Date;
    readonly planVersion: string; // 'step-3-v1'

    // Exam Context
    examSummary: {
        examName: string;
        examDate: Date;
        daysRemaining: number;
        attemptsAllowed: number;
    };

    // Confidence Context (from Step 2)
    confidenceContext: {
        analysisConfidence: number;
        reliabilityLevel: 'unreliable' | 'partial' | 'reasonable';
        dataGaps: string[];
    };

    // Student Context
    studentInput: StudentInput;

    // Phase Timeline
    phases: PreparationPhase[];
    totalWeeks: number;
    bufferWeeks: number;

    // Pacing Notes
    pacingNotes: string[];

    // Risk & Reality
    riskNotes: string[];

    // FIX 4: Expectation Calibration (MANDATORY - human safety feature)
    expectationCalibration: string[];

    // Explicit Non-Goals (MANDATORY)
    explicitNonGoals: string[];

    // Confirmation State
    planState: {
        reviewed: boolean;
        userDecision?: 'accepted' | 'adjusted' | 'cancelled';
        confirmedAt?: Date;
        confirmationReason?: string; // FIX 5: Record why accepted
    };

    readonly: boolean;
}

// Exam store state
export interface ExamState {
    exams: ExamTruth[];
    activeExamId: string | null;

    // Actions
    createCustomExam: (input: CustomExamInput) => Promise<string>; // Returns exam ID
    updateExamTruth: (examId: string, updates: Partial<ExamTruth>) => void;
    confirmExamTruth: (examId: string) => void;
    deleteExam: (examId: string) => void;
    setActiveExam: (examId: string) => void;

    // STEP 1: Predefined exam actions
    loadPredefinedExam: (examId: string) => string; // Returns exam ID
    createPredefinedExam: (config: any) => string;  // Returns exam ID

    // Getters
    getExam: (examId: string) => ExamTruth | undefined;
    getActiveExam: () => ExamTruth | undefined;
    validateExam: (examId: string) => ExamValidationResult;

    // STEP 1: Permission check getters
    canModifyExam: (examId: string) => boolean;
    isPredefinedExam: (examId: string) => boolean;

    // STEP 2A: Forensic analysis state and actions
    pendingReports: Record<string, ExamAnalysisReport>;
    generateAnalysisReport: (examId: string, syllabusText?: string, modelPaperFiles?: File[]) => Promise<ExamAnalysisReport>;
    confirmAnalysisReport: (examId: string) => void;
    rejectAnalysisReport: (examId: string) => void;
    getPendingReport: (examId: string) => ExamAnalysisReport | undefined;

    // STEP 3: Master Coaching Plan state and actions
    pendingPlans: Record<string, MasterCoachingPlan>;
    generateCoachingPlan: (examId: string, studentInput: StudentInput) => Promise<MasterCoachingPlan>;
    confirmCoachingPlan: (examId: string, confirmationReason: string) => void; // FIX 5
    adjustCoachingPlan: (examId: string, newInput: StudentInput) => Promise<MasterCoachingPlan>;
    cancelCoachingPlan: (examId: string) => void;
    getPendingPlan: (examId: string) => MasterCoachingPlan | undefined;

    // STEP 4: Daily Execution Engine
    generateDailyTasks: (examId: string) => DailyExecutionView | null;
    recordTaskCompletion: (examId: string, taskId: string, timeSpent: number) => void;
    recordFatigueSignal: (examId: string, level: 'low' | 'medium' | 'high') => void;
}

// ============================================================================
// STEP 4: DAILY EXECUTION ENGINE TYPES
// ============================================================================

/**
 * Task Types (FIXED, LIMITED)
 * Only these types are allowed - no custom types
 */
export type TaskType =
    | 'new-learning'
    | 'revision'
    | 'practice'
    | 'core-recall'
    | 'checkpoint';

export const TASK_TYPE_CONFIG: Record<TaskType, { label: string; colorClass: string; borderColorClass: string; textColorClass: string }> = {
    'new-learning': {
        label: 'New Learning',
        colorClass: 'bg-blue-50',
        borderColorClass: 'border-blue-200',
        textColorClass: 'text-blue-900'
    },
    'revision': {
        label: 'Revision',
        colorClass: 'bg-purple-50',
        borderColorClass: 'border-purple-200',
        textColorClass: 'text-purple-900'
    },
    'practice': {
        label: 'Practice',
        colorClass: 'bg-green-50',
        borderColorClass: 'border-green-200',
        textColorClass: 'text-green-900'
    },
    'core-recall': {
        label: 'Core Recall',
        colorClass: 'bg-orange-50',
        borderColorClass: 'border-orange-200',
        textColorClass: 'text-orange-900'
    },
    'checkpoint': {
        label: 'Checkpoint',
        colorClass: 'bg-yellow-50',
        borderColorClass: 'border-yellow-200',
        textColorClass: 'text-yellow-900'
    }
};

/**
 * Daily Task (ephemeral - not stored permanently)
 */
export interface DailyTask {
    id: string; // Temporary ID for today only
    type: TaskType;
    description: string; // Actionable, non-judgmental, no outcome language
    estimatedMinutes: number;
    isOptional: boolean; // For challenge tasks in "excelling" state
    isCompleted?: boolean;
}

/**
 * Behavioral State (INTERNAL ONLY - never shown to student)
 * Derived from signals, used for invisible adaptation
 */
export type BehavioralState =
    | 'comfortable'
    | 'struggling'
    | 'excelling'
    | 'fatigued';

/**
 * Daily Execution View (THE ONLY OUTPUT)
 * This is what the student sees - nothing else
 */
export interface DailyExecutionView {
    readonly examId: string;
    readonly generatedAt: Date;
    readonly forDate: Date; // Today's date

    // Today's context
    todaysFocus: string; // 1 sentence - from phase intent
    currentPhase: {
        phaseName: string;
        phaseNumber: number;
        intent: string;
    };

    // Tasks (3-5 maximum)
    tasks: DailyTask[];

    // Estimated total time (soft, not a target)
    estimatedTotalMinutes: number;

    // Tone: calm, supportive, optional
    supportiveMessage: string;

    // NO backlog, NO tomorrow, NO pressure
}

/**
 * Execution Signals (ONLY WHAT'S STORED)
 * Stored per day, used for invisible adaptation
 */
export interface ExecutionSignal {
    date: Date;
    timeSpent: number; // Total minutes
    tasksCompleted: number; // Count only
    tasksTotal: number;
    quizOutcome?: {
        score: number;
        totalQuestions: number;
    };
    fatigueLevel?: 'low' | 'medium' | 'high';
}

/**
 * Execution State (stored in ExamTruth)
 * Minimal state for adaptation
 */
export interface ExecutionState {
    signals: ExecutionSignal[]; // Last 7 days only
    isPaused: boolean; // Student can pause preparation
    pausedAt?: Date;
}

// Exam store state
export interface ExamState {
    exams: ExamTruth[];
    activeExamId: string | null;

    // STEP 2A: Pending analysis reports (not persisted)
    pendingReports: Record<string, ExamAnalysisReport>;

    // STEP 3: Pending coaching plans (not persisted)
    pendingPlans: Record<string, MasterCoachingPlan>;

    // Community Exams: Bookmarked exam IDs
    bookmarkedExams?: string[];

    // Actions
    createCustomExam: (input: CustomExamInput) => Promise<string>; // Returns exam ID
    updateExamTruth: (examId: string, updates: Partial<ExamTruth>) => void;
    confirmExamTruth: (examId: string) => void;
    deleteExam: (examId: string) => void;
    setActiveExam: (examId: string) => void;

    // STEP 1: Predefined exam actions
    loadPredefinedExam: (examId: string) => string; // Returns exam ID

    // Getters
    getExam: (examId: string) => ExamTruth | undefined;
    getActiveExam: () => ExamTruth | undefined;
    validateExam: (examId: string) => ExamValidationResult;
    getExamProgress: (examId: string) => number;

    // STEP 1: Permission check getters
    canModifyExam: (examId: string) => boolean;
    isPredefinedExam: (examId: string) => boolean;

    // STEP 2A: Forensic analysis state and actions
    generateAnalysisReport: (examId: string, syllabusText?: string, modelPaperFiles?: File[]) => Promise<ExamAnalysisReport>;
    confirmAnalysisReport: (examId: string) => void;
    rejectAnalysisReport: (examId: string) => void;
    getPendingReport: (examId: string) => ExamAnalysisReport | undefined;

    // STEP 3: Master Coaching Plan state and actions
    generateCoachingPlan: (examId: string, studentInput: StudentInput) => Promise<MasterCoachingPlan>;
    confirmCoachingPlan: (examId: string, confirmationReason: string) => void; // FIX 5
    adjustCoachingPlan: (examId: string, newInput: StudentInput) => Promise<MasterCoachingPlan>;
    cancelCoachingPlan: (examId: string) => void;
    getPendingPlan: (examId: string) => MasterCoachingPlan | undefined;

    // STEP 4: Daily Execution Engine
    generateDailyTasks: (examId: string) => DailyExecutionView | null;
    recordTaskCompletion: (examId: string, taskId: string, timeSpent: number) => void;
    recordFatigueSignal: (examId: string, level: 'low' | 'medium' | 'high') => void;

    // STEP 5: Retention & Revision Loop
    updateMemorySignal: (examId: string, conceptId: string, wasSuccessful: boolean) => void;
    getResurfacingCandidates: (examId: string) => string[]; // Returns concept IDs (internal only)

    // Community Exams: Bookmark management
    bookmarkExam?: (examId: string) => void;
    unbookmarkExam?: (examId: string) => void;
    toggleBookmark?: (examId: string) => void;
    isBookmarked?: (examId: string) => boolean;
    resetAnalysis: (examId: string) => void;
}

// ============================================================================
// STEP 5: RETENTION & REVISION LOOP TYPES
// ============================================================================

/**
 * Memory State (INTERNAL ONLY - never shown to student)
 * Probabilistic classification based on signals
 */
export type MemoryState =
    | 'fresh'      // Recently learned (< 2 days)
    | 'stable'     // Reinforced, low decay risk
    | 'fading'     // Needs gentle resurfacing
    | 'fragile';   // High decay risk, priority resurfacing

/**
 * Confidence Trend (INTERNAL ONLY)
 * Coarse trend, not a score
 */
export type ConfidenceTrend =
    | 'up'         // Improving
    | 'flat'       // Stable
    | 'down';      // Declining

/**
 * Resurfacing Mode (INTERNAL ONLY)
 * How to re-expose the concept
 */
export type ResurfacingMode =
    | 'passive-recall'   // "Pause and think" prompts
    | 'active-recall'    // 1-2 questions max, low pressure
    | 'applied-recall';  // Micro-application, only if comfortable

/**
 * Concept Memory (INTERNAL ONLY - stored per concept)
 * Minimal state for memory tracking
 */
export interface ConceptMemory {
    conceptId: string;           // Reference to topic/subtopic
    conceptName: string;         // For internal use only

    // Temporal signals
    lastSeenAt: Date;            // Last exposure
    exposureCount: number;       // Total exposures

    // Memory signals (coarse, not scores)
    confidenceTrend: ConfidenceTrend;
    retrievalSuccessRate: number; // 0.0-1.0, coarse (e.g., 0.6 = "mostly successful")

    // Derived state (computed, not stored)
    memoryState?: MemoryState;   // Computed from signals

    // Optional fatigue association
    fatigueAssociation?: boolean; // True if often struggled when fatigued
}

/**
 * Resurfacing Candidate (INTERNAL ONLY)
 * Concept selected for gentle resurfacing
 */
export interface ResurfacingCandidate {
    concept: ConceptMemory;
    mode: ResurfacingMode;
    priority: number; // 1-3 (1 = highest)
}

/**
 * Memory Store (stored in ExamTruth)
 * Minimal memory tracking state
 */
export interface MemoryStore {
    concepts: ConceptMemory[];   // All tracked concepts
    lastScanAt?: Date;           // Last daily scan
}

// ============================================================================
// STEP 6: FINAL EXAM MODE & READINESS STATE TYPES
// ============================================================================

/**
 * Exam Mode State (INTERNAL ONLY - never shown to student)
 * Tracks preparation phase
 */
export type ExamModeState =
    | 'pre-exam'      // Normal preparation (Steps 4-5)
    | 'final-mode'    // Final exam mode active (Step 6)
    | 'exam-day'      // Day of exam
    | 'post-exam';    // After exam completion

/**
 * Final Mode Configuration
 * Controls Step 6 behavior
 */
export interface FinalModeConfig {
    examWindow: number;          // Days before exam to activate (default: 21)
    loadReductionPercent: number; // Reduce envelope by % (20-40)
    mockTestInterval: number;    // Min days between mocks (5-7)
    finalHoursThreshold: number; // Hours before exam for final mode (48)
}

/**
 * Mock Test Record (tracking only)
 * Stored to enforce mock constraints
 */
export interface MockTestRecord {
    date: Date;
    inducedFatigue: boolean; // True if student reported fatigue after
}

/**
 * Readiness Signals (INTERNAL ONLY)
 * Used for confidence protection, never shown
 */
export interface ReadinessSignals {
    performanceStability: 'stable' | 'unstable'; // Last 5 days trend
    emotionalState: 'calm' | 'anxious';          // Derived from fatigue signals
    lastMockTest?: MockTestRecord;
}

/**
 * Final Mode State (stored in ExamTruth)
 * Minimal state for Step 6
 */
export interface FinalModeState {
    modeState: ExamModeState;
    activatedAt?: Date;          // When final-mode started
    mockTests: MockTestRecord[]; // Last 3 mocks only
    readinessSignals?: ReadinessSignals;
}
