import type {
    ExamTruth,
    ExamAnalysisReport,
    StudentInput,
    PreparationPhase,
    MasterCoachingPlan
} from '../types/examTypes';

// ============================================================================
// STEP 3: MASTER COACHING PLAN - CORE LOGIC
// ============================================================================

/**
 * Entry Gate Validation (ABSOLUTE REQUIREMENTS)
 * Step 3 cannot initialize unless ALL conditions pass
 */
export function validateEntryGate(
    exam: ExamTruth,
    analysisReport: ExamAnalysisReport | undefined
): { allowed: boolean; reason?: string } {
    // 1.1: Required Inputs (with legacy fallback)
    const effectiveReport = analysisReport || (exam.analysis ? {
        analysisState: { userDecision: 'confirm', reviewed: true },
        readonly: true,
        confidence: { overall: 1, sectionConfidence: {} }, // SAFE DEFAULT
        limits: { evidenceConflicts: [], missingData: [] }, // SAFE DEFAULT
        ...exam.analysis
    } as any : undefined);

    if (!effectiveReport) {
        return {
            allowed: false,
            reason: 'No analysis report found. Please complete Step 2 first.'
        };
    }

    // 1.2: Analysis must be confirmed
    if (effectiveReport.analysisState.userDecision !== 'confirm') {
        return {
            allowed: false,
            reason: 'Analysis report not confirmed. Please review and confirm the analysis first.'
        };
    }

    // 1.3: Report must be deep-frozen (readonly)
    if (!effectiveReport.readonly) {
        return {
            allowed: false,
            reason: 'Analysis report not finalized. Please confirm the analysis.'
        };
    }

    // 1.4: Confidence threshold
    if (effectiveReport.confidence.overall < 0.3) {
        return {
            allowed: false,
            reason: 'Analysis confidence too low (< 0.3). Please add more data or re-analyze.'
        };
    }

    // 1.5: Check for blocking conflicts
    const blockingConflicts = effectiveReport.limits.evidenceConflicts?.filter(
        c => c.severity === 'high'
    );
    if (blockingConflicts && blockingConflicts.length > 0) {
        return {
            allowed: false,
            reason: `Unresolved blocking conflicts: ${blockingConflicts.map(c => c.topic).join(', ')}`
        };
    }

    return { allowed: true };
}

// ============================================================================
// TIME ALLOCATION LOGIC
// ============================================================================

interface TimeAllocation {
    totalWeeks: number;
    bufferWeeks: number;
    phaseWeeks: number[];
}

/**
 * Calculate time allocation with mandatory buffer
 * FIX 2: Goal framing does NOT affect time allocation
 */
export function calculateTimeAllocation(
    examDate: Date,
    studentInput: StudentInput,
    analysisConfidence: number
): TimeAllocation {
    const today = new Date();
    const totalDays = Math.floor((examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    const totalAvailableWeeks = Math.floor(totalDays / 7);

    // Mandatory Buffer Calculation
    let bufferWeeks = 1; // Minimum 1 week buffer

    if (studentInput.stressTolerance === 'low') {
        bufferWeeks += 2;
    } else if (studentInput.stressTolerance === 'medium') {
        bufferWeeks += 1;
    }

    // First attempt (assuming this is first attempt for now)
    bufferWeeks += 1;

    // Low confidence
    if (analysisConfidence < 0.5) {
        bufferWeeks += 1;
    }

    // Never allocate 100% of time
    const usableWeeks = Math.max(1, totalAvailableWeeks - bufferWeeks);

    // Phase Distribution (BASELINE - FIX 2: goalFraming cannot change these)
    const phasePercentages = [0.25, 0.30, 0.20, 0.15, 0.10]; // Foundation, Depth, Focus, Practice, Revision

    const phaseWeeks = phasePercentages.map(pct =>
        Math.max(1, Math.round(usableWeeks * pct))
    );

    // Adjust if total doesn't match (due to rounding)
    const totalPhaseWeeks = phaseWeeks.reduce((sum, w) => sum + w, 0);
    if (totalPhaseWeeks !== usableWeeks) {
        const diff = usableWeeks - totalPhaseWeeks;
        // Add/subtract from longest phase (Depth & Application)
        phaseWeeks[1] += diff;
    }

    return {
        totalWeeks: usableWeeks,
        bufferWeeks,
        phaseWeeks
    };
}

// ============================================================================
// PHASE GENERATION
// ============================================================================

/**
 * Generate a single phase
 * FIX 3: Phase content CANNOT reference evidence counts, pattern frequency, or examSignals
 */
function generatePhase(
    phaseNumber: 1 | 2 | 3 | 4 | 5,
    durationWeeks: number,
    startDate: Date,
    studentInput: StudentInput,
    phaseTopics?: PhaseTopicAllocation[]
): PreparationPhase {
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + (durationWeeks * 7));

    // Phase definitions (FIX 1: Phase 3 is "Focus Rebalancing")
    const phaseDefinitions = {
        1: {
            name: 'Foundation' as const,
            intent: 'Build comfort and familiarity with the material',
            notFor: 'Mastery or speed - this is about reducing unfamiliarity',
            focusDescription: 'Getting acquainted with the scope and structure of the exam',
            constraints: [
                'No pressure to complete everything',
                'Confusion is expected and normal',
                'Speed is not a concern yet'
            ],
            successCriteria: [
                'Material feels less unfamiliar',
                'Can identify major areas without panic',
                'Comfortable opening study materials'
            ]
        },
        2: {
            name: 'Depth & Application' as const,
            intent: 'Understand patterns of how concepts are applied',
            notFor: 'Memorization or solving every problem',
            focusDescription: 'Exploring how understanding translates to problem-solving',
            constraints: [
                'Errors are learning signals, not failures',
                'Not all topics will feel equally clear',
                'Pace can vary week to week'
            ],
            successCriteria: [
                'Can attempt questions without immediate panic',
                'Errors feel understandable, not random',
                'Patterns start to feel recognizable'
            ]
        },
        3: {
            name: 'Focus Rebalancing' as const, // FIX 1: Renamed from "High-Weight Areas"
            intent: 'Rebalance attention based on what needs more time',
            notFor: 'Chasing completeness or perfection',
            focusDescription: 'Adjusting effort distribution where it helps most',
            constraints: [
                'Not about "important" vs "unimportant"',
                'Some areas will remain less comfortable - that\'s normal',
                'This is adjustment, not cramming'
            ],
            successCriteria: [
                'Effort feels more aligned with needs',
                'Less time spent on already-comfortable areas',
                'Can make conscious choices about time'
            ]
        },
        4: {
            name: 'Practice & Accuracy' as const,
            intent: 'Stabilize performance and reduce error rate',
            notFor: 'Speed optimization or rank chasing',
            focusDescription: 'Building consistency in how you approach problems',
            constraints: [
                'Speed comes naturally, don\'t force it',
                'Some questions will still feel hard',
                'Accuracy matters more than speed'
            ],
            successCriteria: [
                'Errors feel less frequent',
                'Can work through problems methodically',
                'Confidence in approach, not just answers'
            ]
        },
        5: {
            name: 'Revision & Strategy' as const,
            intent: 'Strengthen recall and build exam temperament',
            notFor: 'Learning new material or last-minute cramming',
            focusDescription: 'Reinforcing what you know and preparing mentally',
            constraints: [
                'No new learning - only reinforcement',
                'Rest is part of this phase',
                'Anxiety is normal, not a sign of unpreparedness'
            ],
            successCriteria: [
                'Recall feels more automatic',
                'Can visualize exam day calmly',
                'Trust in preparation, not perfection'
            ]
        }
    };

    const def = phaseDefinitions[phaseNumber];

    // FIX 2: Apply goal framing to language tone only (not structure)
    const applyGoalFraming = (text: string): string => {
        if (studentInput.goalFraming === 'rank-optimization') {
            // Firmer wording
            return text.replace('can', 'will').replace('helps', 'ensures');
        }
        // Reassuring wording (default)
        return text;
    };

    return {
        phaseNumber,
        phaseName: def.name,
        intent: applyGoalFraming(def.intent),
        notFor: def.notFor,
        focusDescription: applyGoalFraming(def.focusDescription),
        constraints: def.constraints,
        successCriteria: def.successCriteria,
        durationWeeks,
        startDate,
        endDate,
        // Forensic topic allocation
        allocatedTopics: phaseTopics ?? []
    };
}

/**
 * Generate all 5 phases
 */
function generateAllPhases(
    timeAllocation: TimeAllocation,
    studentInput: StudentInput,
    topicsByPhase?: Record<1 | 2 | 3 | 4 | 5, PhaseTopicAllocation[]>
): PreparationPhase[] {
    const phases: PreparationPhase[] = [];
    let currentDate = new Date();

    for (let i = 0; i < 5; i++) {
        const phaseNumber = (i + 1) as 1 | 2 | 3 | 4 | 5;
        const phase = generatePhase(
            phaseNumber,
            timeAllocation.phaseWeeks[i],
            currentDate,
            studentInput,
            topicsByPhase?.[phaseNumber]
        );
        phases.push(phase);
        currentDate = phase.endDate;
    }

    return phases;
}

// ============================================================================
// EXPLICIT NON-GOALS (MANDATORY)
// ============================================================================

const EXPLICIT_NON_GOALS = [
    'Completing syllabus early',
    'Solving every question',
    'Chasing rank predictions',
    'Studying without rest',
    'Comparing with peers',
    'Memorizing without understanding'
];

// ============================================================================
// FIX 4: EXPECTATION CALIBRATION (MANDATORY - Human Safety Feature)
// ============================================================================

const EXPECTATION_CALIBRATION = [
    'Progress will not feel linear',
    'Some weeks will feel slower than others',
    'Feeling confused at times is normal',
    'Understanding comes in waves, not steady increments',
    'Rest days are part of the process, not interruptions',
    'Doubt is a signal to adjust pace, not a sign of failure'
];

// ============================================================================
// RISK & REALITY NOTES
// ============================================================================

function generateRiskNotes(
    analysisReport: ExamAnalysisReport,
    timeAllocation: TimeAllocation
): string[] {
    const risks: string[] = [];

    // Time pressure risks
    if (timeAllocation.totalWeeks < 8) {
        risks.push('Limited preparation time - focus on understanding over coverage');
    }

    // Confidence risks
    if (analysisReport.confidence.overall < 0.5) {
        risks.push('Analysis confidence is partial - some uncertainty remains about exam structure');
    }

    // Data gaps
    if (analysisReport.limits.dataGaps.length > 0) {
        risks.push(`Data gaps: ${analysisReport.limits.dataGaps.slice(0, 2).join(', ')}`);
    }

    // Weak signals
    if (analysisReport.limits.weakSignals && analysisReport.limits.weakSignals.length > 0) {
        risks.push('Some analysis signals are weak - interpretations may be approximate');
    }

    return risks;
}

// ============================================================================
// PACING NOTES
// ============================================================================

function generatePacingNotes(studentInput: StudentInput): string[] {
    const notes: string[] = [];

    if (studentInput.pacePreference === 'slow') {
        notes.push('Pace is set to allow thorough understanding - resist pressure to speed up');
    } else if (studentInput.pacePreference === 'fast') {
        notes.push('Pace is ambitious - monitor stress levels and adjust if needed');
    }

    if (studentInput.stressTolerance === 'low') {
        notes.push('Extra buffer included for stress management - use it without guilt');
    }

    if (studentInput.dailyTimeRange.max - studentInput.dailyTimeRange.min > 60) {
        notes.push('Daily time is flexible - consistency matters more than daily maximums');
    }

    return notes;
}

// ============================================================================
// MAIN PLAN GENERATION
// ============================================================================

// ============================================================================
// FORENSIC TOPIC-TO-PHASE ALLOCATION (NEW - Advanced)
// ============================================================================

export interface PhaseTopicAllocation {
    topicName: string;
    subjectName: string;
    evidenceScore: number;     // Appearances from forensic analysis
    allocationReason: string;  // Why this phase
}

/**
 * Distribute syllabus topics across 5 phases using forensic evidence scores.
 *
 * Phase 1 (Foundation):        High-evidence topics — student has the most real-world data on these
 * Phase 2 (Depth):             High-medium evidence topics — build application on data-backed areas
 * Phase 3 (Focus Rebalancing): Medium evidence topics — ensure breadth across the syllabus
 * Phase 4 (Practice):          Low-medium evidence topics — fill structural gaps before exam
 * Phase 5 (Revision):          Low/zero evidence topics + high-evidence critical callouts
 */
export function distributeTopicsToPhases(
    exam: ExamTruth,
    analysisReport: ExamAnalysisReport | undefined
): Record<1 | 2 | 3 | 4 | 5, PhaseTopicAllocation[]> {
    const phaseMap: Record<1 | 2 | 3 | 4 | 5, PhaseTopicAllocation[]> = {
        1: [], 2: [], 3: [], 4: [], 5: []
    };

    // Build evidence lookup
    const evidenceMap = new Map<string, number>();
    if (analysisReport?.topicEvidence) {
        for (const ev of analysisReport.topicEvidence) {
            evidenceMap.set(ev.topicName.toLowerCase(), ev.appearances);
        }
    }

    // Collect + score all topics
    const scoredTopics: { subjectName: string; topicName: string; evidenceScore: number }[] = [];
    exam.syllabus.subjects.forEach(subject => {
        subject.topics.forEach(topic => {
            scoredTopics.push({
                subjectName: subject.name,
                topicName: topic.name,
                evidenceScore: evidenceMap.get(topic.name.toLowerCase()) ?? 0
            });
        });
    });

    if (scoredTopics.length === 0) return phaseMap;

    // Sort descending by evidence
    scoredTopics.sort((a, b) => b.evidenceScore - a.evidenceScore);

    const total = scoredTopics.length;
    // Proportional buckets: 25% / 25% / 20% / 20% / 10%
    const cutoffs = [
        Math.floor(total * 0.25),
        Math.floor(total * 0.50),
        Math.floor(total * 0.70),
        Math.floor(total * 0.90),
        total
    ];

    const phaseReasons: Record<number, string> = {
        0: 'High-evidence area — strong exam data available',
        1: 'Good evidence — explore depth with confidence',
        2: 'Moderate evidence — broaden syllabus coverage',
        3: 'Lower evidence — fill structural knowledge gaps',
        4: 'Low/no prior data — ensure complete coverage'
    };

    scoredTopics.forEach((t, idx) => {
        let bucketIdx = 0;
        for (let i = 0; i < cutoffs.length; i++) {
            if (idx < cutoffs[i]) { bucketIdx = i; break; }
        }
        const phase = (bucketIdx + 1) as 1 | 2 | 3 | 4 | 5;
        phaseMap[phase].push({
            topicName: t.topicName,
            subjectName: t.subjectName,
            evidenceScore: t.evidenceScore,
            allocationReason: phaseReasons[bucketIdx]
        });
    });

    return phaseMap;
}

export async function generateMasterCoachingPlan(
    exam: ExamTruth,
    analysisReport: ExamAnalysisReport,
    studentInput: StudentInput
): Promise<MasterCoachingPlan> {
    // Calculate time allocation
    const timeAllocation = calculateTimeAllocation(
        exam.examDate,
        studentInput,
        analysisReport.confidence.overall
    );

    // ── FORENSIC TOPIC ALLOCATION (NEW) ──────────────────────────────────────
    const topicsByPhase = distributeTopicsToPhases(exam, analysisReport);

    // Generate phases with embedded topic maps
    const phases = generateAllPhases(timeAllocation, studentInput, topicsByPhase);

    // Generate notes
    const pacingNotes = generatePacingNotes(studentInput);
    const riskNotes = generateRiskNotes(analysisReport, timeAllocation);

    // Calculate days remaining
    const today = new Date();
    const daysRemaining = Math.floor((exam.examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    return {
        examId: exam.id,
        generatedAt: new Date(),
        planVersion: 'step-3-v2',

        examSummary: {
            examName: exam.name,
            examDate: exam.examDate,
            daysRemaining,
            attemptsAllowed: exam.attemptsAllowed || 1
        },

        confidenceContext: {
            analysisConfidence: analysisReport.confidence.overall,
            reliabilityLevel: analysisReport.confidence.interpretation.level,
            dataGaps: analysisReport.limits.dataGaps
        },

        studentInput,

        phases,
        totalWeeks: timeAllocation.totalWeeks,
        bufferWeeks: timeAllocation.bufferWeeks,

        pacingNotes,
        riskNotes,

        // FIX 4: Expectation Calibration
        expectationCalibration: EXPECTATION_CALIBRATION,

        explicitNonGoals: EXPLICIT_NON_GOALS,

        planState: {
            reviewed: false
        },

        readonly: false // Will be frozen on confirmation
    };
}
