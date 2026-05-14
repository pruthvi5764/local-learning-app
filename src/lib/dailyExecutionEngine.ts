import type {
    ExamTruth,
    MasterCoachingPlan,
    PreparationPhase,
    DailyExecutionView,
    DailyTask,
    TaskType,
    BehavioralState,
    ExecutionSignal,
    StudentInput
} from '../types/examTypes';
import { performDailyMemoryScan, applyFatigueGate, generateRevisionPrompt, isPhaseCompatible, canFitRevision } from './retentionEngine';
import { determineExamMode, initializeFinalMode, applyLoadReduction, isInFinal48Hours, getFinalModeMessage } from './finalExamMode';

// ============================================================================
// STEP 4: DAILY EXECUTION ENGINE - CORE LOGIC
// ============================================================================

/**
 * Entry Gate (ABSOLUTE REQUIREMENTS)
 * Step 4 cannot exist unless ALL conditions pass
 */
export function validateExecutionGate(
    exam: ExamTruth
): { allowed: boolean; reason?: string } {
    // 1. Step 3 plan must be confirmed
    if (!exam.coachingPlan) {
        return {
            allowed: false,
            reason: 'No coaching plan found. Please create a plan first.'
        };
    }

    // 2. Plan must be deep-frozen
    if (!exam.coachingPlan.readonly) {
        return {
            allowed: false,
            reason: 'Coaching plan not finalized.'
        };
    }

    // 3. Plan must be confirmed
    if (exam.coachingPlan.planState.userDecision !== 'accepted') {
        return {
            allowed: false,
            reason: 'Coaching plan not accepted.'
        };
    }

    // 4. Today must be within plan timeline
    const today = new Date();
    const firstPhase = exam.coachingPlan.phases[0];
    const lastPhase = exam.coachingPlan.phases[exam.coachingPlan.phases.length - 1];

    if (today < firstPhase.startDate || today > lastPhase.endDate) {
        return {
            allowed: false,
            reason: 'Today is outside the preparation timeline.'
        };
    }

    // 5. Student has not paused preparation
    if (exam.executionState?.isPaused) {
        return {
            allowed: false,
            reason: 'Preparation is paused. Resume to see tasks.'
        };
    }

    return { allowed: true };
}

// ============================================================================
// STEP 4.1: IDENTIFY TODAY'S PHASE
// ============================================================================

function identifyTodaysPhase(plan: MasterCoachingPlan): PreparationPhase | null {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Normalize to start of day

    for (const phase of plan.phases) {
        const phaseStart = new Date(phase.startDate);
        const phaseEnd = new Date(phase.endDate);
        phaseStart.setHours(0, 0, 0, 0);
        phaseEnd.setHours(23, 59, 59, 999);

        if (today >= phaseStart && today <= phaseEnd) {
            return phase;
        }
    }

    return null;
}

// ============================================================================
// STEP 4.2: ESTABLISH DAILY LOAD ENVELOPE
// ============================================================================

interface LoadEnvelope {
    lowerBound: number; // minutes
    upperBound: number; // minutes
}

function establishLoadEnvelope(
    studentInput: StudentInput,
    signals: ExecutionSignal[]
): LoadEnvelope {
    // Start with student's declared range
    let lowerBound = studentInput.dailyTimeRange.min;
    let upperBound = studentInput.dailyTimeRange.max;

    // Shrink envelope if needed (never expand)

    // 1. Check for fatigue
    const recentFatigue = signals.slice(-3); // Last 3 days
    const hasFatigue = recentFatigue.some(s => s.fatigueLevel === 'high' || s.fatigueLevel === 'medium');
    if (hasFatigue) {
        upperBound = Math.max(lowerBound, upperBound * 0.7); // Reduce by 30%
    }

    // 2. Check stress tolerance
    if (studentInput.stressTolerance === 'low') {
        upperBound = Math.max(lowerBound, upperBound * 0.8); // Reduce by 20%
    }

    // 3. Check for recent overload (time spent > upper bound)
    const recentOverload = signals.slice(-2).some(s => s.timeSpent > studentInput.dailyTimeRange.max);
    if (recentOverload) {
        upperBound = Math.max(lowerBound, upperBound * 0.85); // Reduce by 15%
    }

    return {
        lowerBound: Math.round(lowerBound),
        upperBound: Math.round(upperBound)
    };
}

// ============================================================================
// STEP 4.3: BEHAVIORAL STATE DETECTION (SILENT)
// ============================================================================

function detectBehavioralState(signals: ExecutionSignal[]): BehavioralState {
    if (signals.length === 0) {
        return 'comfortable'; // Default for first day
    }

    // Analyze last 3 days
    const recentSignals = signals.slice(-3);

    // Check for fatigue
    const highFatigue = recentSignals.some(s => s.fatigueLevel === 'high');
    if (highFatigue) {
        return 'fatigued';
    }

    // Check completion rate
    const completionRates = recentSignals.map(s =>
        s.tasksTotal > 0 ? s.tasksCompleted / s.tasksTotal : 0
    );
    const avgCompletion = completionRates.reduce((sum, rate) => sum + rate, 0) / completionRates.length;

    // Check quiz performance (if available)
    const recentQuizzes = recentSignals.filter(s => s.quizOutcome);
    let avgQuizScore = 0.5; // Default neutral
    if (recentQuizzes.length > 0) {
        avgQuizScore = recentQuizzes.reduce((sum, s) =>
            sum + (s.quizOutcome!.score / s.quizOutcome!.totalQuestions), 0
        ) / recentQuizzes.length;
    }

    // Determine state
    if (avgCompletion < 0.5 || avgQuizScore < 0.4) {
        return 'struggling';
    }

    if (avgCompletion > 0.9 && avgQuizScore > 0.8) {
        return 'excelling';
    }

    return 'comfortable';
}

// ============================================================================
// STEP 4.4: TASK MIX SELECTION (ADAPTIVE)
// ============================================================================

interface TaskMix {
    newLearning: number;
    revision: number;
    practice: number;
    coreRecall: number;
    checkpoint: number;
}

function selectTaskMix(
    phase: PreparationPhase,
    behavioralState: BehavioralState
): TaskMix {
    // Base mix depends on phase
    let mix: TaskMix;

    switch (phase.phaseNumber) {
        case 1: // Foundation
            mix = { newLearning: 2, revision: 1, practice: 0, coreRecall: 1, checkpoint: 0 };
            break;
        case 2: // Depth & Application
            mix = { newLearning: 1, revision: 1, practice: 2, coreRecall: 0, checkpoint: 0 };
            break;
        case 3: // Focus Rebalancing
            mix = { newLearning: 1, revision: 2, practice: 1, coreRecall: 0, checkpoint: 0 };
            break;
        case 4: // Practice & Accuracy
            mix = { newLearning: 0, revision: 1, practice: 2, coreRecall: 1, checkpoint: 0 };
            break;
        case 5: // Revision & Strategy
            mix = { newLearning: 0, revision: 2, practice: 0, coreRecall: 2, checkpoint: 0 };
            break;
        default:
            mix = { newLearning: 1, revision: 1, practice: 1, coreRecall: 1, checkpoint: 0 };
    }

    // Adapt based on behavioral state (INVISIBLE)
    switch (behavioralState) {
        case 'struggling':
            // Reduce new learning, increase revision
            mix.newLearning = Math.max(0, mix.newLearning - 1);
            mix.revision += 1;
            mix.practice = Math.max(0, mix.practice - 1);
            mix.checkpoint = 0; // Remove pressure tasks
            break;

        case 'excelling':
            // Maintain pace, don't increase load
            // Optional challenge will be added separately
            break;

        case 'fatigued':
            // Revision or recall only, shorter duration
            mix = { newLearning: 0, revision: 2, practice: 0, coreRecall: 2, checkpoint: 0 };
            break;

        case 'comfortable':
            // Keep base mix
            break;
    }

    return mix;
}

// ============================================================================
// STEP 4.5 & 4.6: GENERATE TASKS
// ============================================================================

// ============================================================================
// FORENSIC PRIORITY SORTER
// ============================================================================

interface ScoredTopicOption {
    topic: string;
    subtopic?: string;
    evidenceScore: number; // Higher = appeared more in past papers
}

/**
 * Build a forensically-ordered topic pool from the exam syllabus + analysis.
 * Phase 1-2: prioritize high-evidence (high-appearance) topics first.
 * Phase 3-5: shift toward low-evidence topics to ensure full coverage.
 */
function buildForensicTopicPool(exam: ExamTruth, phase: PreparationPhase): ScoredTopicOption[] {
    const evidenceMap = new Map<string, number>();

    // Build a lookup from the confirmed analysis report
    if (exam.analysisReport?.topicEvidence) {
        for (const ev of exam.analysisReport.topicEvidence) {
            evidenceMap.set(ev.topicName.toLowerCase(), ev.appearances);
        }
    }

    const allOptions: ScoredTopicOption[] = [];

    exam.syllabus.subjects.forEach(subject => {
        subject.topics.forEach(topic => {
            const appearances = evidenceMap.get(topic.name.toLowerCase()) ?? 0;

            allOptions.push({
                topic: `${subject.name}: ${topic.name}`,
                evidenceScore: appearances
            });

            topic.subtopics.forEach(sub => {
                const subName = typeof sub === 'string' ? sub : sub.name;
                allOptions.push({
                    topic: `${subject.name}: ${topic.name}`,
                    subtopic: subName,
                    evidenceScore: appearances // Inherit parent's score
                });
            });
        });
    });

    if (allOptions.length === 0) {
        return [{ topic: 'current syllabus areas', evidenceScore: 0 }];
    }

    // Phase 1-2 (Foundation + Depth): High-evidence topics go first (most practice data)
    // Phase 3-5 (Focus/Practice/Revision): Shift toward lower-evidence topics for full coverage
    const isEarlyPhase = phase.phaseNumber <= 2;
    allOptions.sort((a, b) =>
        isEarlyPhase
            ? b.evidenceScore - a.evidenceScore // High evidence first
            : a.evidenceScore - b.evidenceScore // Low evidence first (fill gaps)
    );

    return allOptions;
}

function generateTasks(
    taskMix: TaskMix,
    loadEnvelope: LoadEnvelope,
    phase: PreparationPhase,
    behavioralState: BehavioralState,
    exam: ExamTruth
): DailyTask[] {
    const tasks: DailyTask[] = [];

    // ── FORENSIC TOPIC POOL (replaces Math.random()) ──────────────────────────
    const forensicPool = buildForensicTopicPool(exam, phase);
    let optionIndex = 0;

    // Helper to create task
    const createTask = (
        type: TaskType,
        description: string,
        minutes: number,
        isOptional: boolean = false,
        forensicReason?: string,
        evidenceScore?: number
    ): DailyTask => ({
        id: `task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        type,
        description,
        estimatedMinutes: minutes,
        isOptional,
        forensicReason,
        evidenceScore
    });

    const getForensicReason = (score: number): string => {
        if (score >= 3) return 'High-evidence topic';
        if (score >= 1) return 'Prioritized evidence';
        return phase.phaseNumber <= 2 ? 'Foundational coverage' : 'Structural gap filling';
    };

    // Generate tasks based on mix
    // New Learning
    for (let i = 0; i < taskMix.newLearning; i++) {
        const minutes = behavioralState === 'fatigued' ? 20 : 30;
        const option = forensicPool[optionIndex++ % forensicPool.length]; // Use forensicPool directly
        const detail = option.subtopic ? `Focus on ${option.subtopic}` : `Explore key concepts`;
        tasks.push(createTask(
            'new-learning',
            `${detail} in ${option.topic}`,
            minutes,
            false,
            getForensicReason(option.evidenceScore),
            option.evidenceScore
        ));
    }

    // Revision
    for (let i = 0; i < taskMix.revision; i++) {
        const minutes = behavioralState === 'fatigued' ? 15 : 25;
        const option = forensicPool[optionIndex++ % forensicPool.length];
        const detail = option.subtopic ? `Revisit ${option.subtopic}` : `Review essential principles`;
        tasks.push(createTask(
            'revision',
            `${detail} of ${option.topic}`,
            minutes,
            false,
            getForensicReason(option.evidenceScore),
            option.evidenceScore
        ));
    }

    // Practice
    for (let i = 0; i < taskMix.practice; i++) {
        const minutes = behavioralState === 'fatigued' ? 20 : 30;
        const option = forensicPool[optionIndex++ % forensicPool.length];
        const detail = option.subtopic ? `Solve problems on ${option.subtopic}` : `Work through application problems`;
        tasks.push(createTask(
            'practice',
            `${detail} for ${option.topic}`,
            minutes,
            false,
            getForensicReason(option.evidenceScore),
            option.evidenceScore
        ));
    }

    // Core Recall
    for (let i = 0; i < taskMix.coreRecall; i++) {
        const minutes = 15;
        tasks.push(createTask(
            'core-recall',
            'Quick recall of key concepts',
            minutes,
            false,
            'Retention preservation'
        ));
    }

    // Checkpoint (quiz)
    if (taskMix.checkpoint > 0 && behavioralState !== 'struggling' && behavioralState !== 'fatigued') {
        tasks.push(createTask(
            'checkpoint',
            'Optional checkpoint quiz',
            20,
            true, // Always optional
            'Psychological verification'
        ));
    }

    // Optional challenge for excelling state
    if (behavioralState === 'excelling' && tasks.length < 5) {
        tasks.push(createTask(
            'practice',
            'Optional: Try a challenging problem',
            25,
            true,
            'Stretch development'
        ));
    }

    // Ensure task count is within bounds (2-5)
    while (tasks.length > 5) {
        tasks.pop();
    }

    return tasks;
}

// ============================================================================
// SUPPORTIVE MESSAGES (CALM, ENCOURAGING)
// ============================================================================

function generateSupportiveMessage(
    behavioralState: BehavioralState,
    phase: PreparationPhase
): string {
    const messages = {
        comfortable: [
            "You're making steady progress. Take it one step at a time.",
            "Focus on understanding, not speed. You're doing well.",
            "Consistency matters more than perfection."
        ],
        struggling: [
            "It's okay to slow down. Understanding takes time.",
            "Confusion is part of learning. Be patient with yourself.",
            "Focus on clarity over coverage today."
        ],
        excelling: [
            "You're building strong foundations. Keep the pace sustainable.",
            "Confidence is growing. Remember to rest when needed.",
            "Progress feels good, but rest is equally important."
        ],
        fatigued: [
            "Rest is part of preparation. Take it easy today.",
            "Light review is enough for today. Energy matters.",
            "Listen to your body. Tomorrow is a new day."
        ]
    };

    const stateMessages = messages[behavioralState];
    return stateMessages[Math.floor(Math.random() * stateMessages.length)];
}

// ============================================================================
// MAIN DAILY EXECUTION GENERATOR
// ============================================================================

export function generateDailyExecutionView(
    exam: ExamTruth
): DailyExecutionView | null {
    const plan = exam.coachingPlan!;
    const signals = exam.executionState?.signals || [];

    // ========================================================================
    // STEP 6: FINAL EXAM MODE DETECTION (SILENT)
    // ========================================================================

    // Initialize/update final mode state
    const finalModeState = initializeFinalMode(exam);
    const examMode = finalModeState.modeState;

    // Exam day or post-exam: return null (silent)
    if (examMode === 'exam-day' || examMode === 'post-exam') {
        return null;
    }

    // Check if in final 48 hours
    const inFinal48Hours = isInFinal48Hours(exam);

    // STEP 4.1: Identify today's phase
    const currentPhase = identifyTodaysPhase(plan);
    if (!currentPhase) {
        return null; // Outside timeline
    }

    // STEP 4.2: Establish load envelope
    let loadEnvelope = establishLoadEnvelope(plan.studentInput, signals);

    // STEP 6.3: Apply load reduction for final mode
    if (examMode === 'final-mode') {
        loadEnvelope.upperBound = applyLoadReduction(loadEnvelope.upperBound, examMode);
    }

    // STEP 4.3: Detect behavioral state (SILENT)
    const behavioralState = detectBehavioralState(signals);

    // STEP 4.4: Select task mix (ADAPTIVE)
    let taskMix = selectTaskMix(currentPhase, behavioralState);

    // STEP 6.2 & 6.7: Restrict task types for final mode
    if (examMode === 'final-mode') {
        if (inFinal48Hours) {
            // Final 48 hours: only core recall
            taskMix = { newLearning: 0, revision: 0, practice: 0, coreRecall: 2, checkpoint: 0 };
        } else {
            // Final mode: freeze new learning
            taskMix.newLearning = 0;
        }
    }

    // STEP 4.5 & 4.6: Generate tasks
    let tasks = generateTasks(taskMix, loadEnvelope, currentPhase, behavioralState, exam);

    // ========================================================================
    // STEP 5: INTEGRATE REVISION (INVISIBLE)
    // ========================================================================

    // Perform daily memory scan
    const resurfacingCandidates = performDailyMemoryScan(exam);

    // Apply fatigue gate
    const filteredCandidates = applyFatigueGate(resurfacingCandidates, behavioralState);

    // Check if revision can fit
    const currentTaskCount = tasks.length;
    const currentTotalMinutes = tasks
        .filter(t => !t.isOptional)
        .reduce((sum, t) => sum + t.estimatedMinutes, 0);

    if (filteredCandidates.length > 0 && canFitRevision(currentTaskCount, currentTotalMinutes, loadEnvelope.upperBound)) {
        // Embed revision prompts in task descriptions (NO separate revision task)
        for (const candidate of filteredCandidates) {
            // Check phase compatibility
            if (isPhaseCompatible(candidate.concept.conceptId, currentPhase, exam)) {
                // Generate revision prompt
                const revisionPrompt = generateRevisionPrompt(candidate, behavioralState);

                // Embed in first non-optional task
                const targetTask = tasks.find(t => !t.isOptional);
                if (targetTask) {
                    // Prepend revision prompt to task description
                    targetTask.description = `${revisionPrompt}. Then ${targetTask.description.toLowerCase()}`;
                }

                break; // Only embed one revision per day
            }
        }
    }

    // Calculate total time
    const estimatedTotalMinutes = tasks
        .filter(t => !t.isOptional)
        .reduce((sum, t) => sum + t.estimatedMinutes, 0);

    // Generate supportive message
    let supportiveMessage = generateSupportiveMessage(behavioralState, currentPhase);

    // STEP 6: Override with final mode message if applicable
    if (examMode === 'final-mode') {
        const today = new Date();
        const examDate = new Date(exam.examDate);
        const daysUntilExam = Math.floor((examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        const finalModeMsg = getFinalModeMessage(examMode, daysUntilExam);
        if (finalModeMsg) {
            supportiveMessage = finalModeMsg;
        }
    }

    // Create today's focus from phase intent
    const todaysFocus = currentPhase.intent;

    return {
        examId: exam.id,
        generatedAt: new Date(),
        forDate: new Date(),
        todaysFocus,
        currentPhase: {
            phaseName: currentPhase.phaseName,
            phaseNumber: currentPhase.phaseNumber,
            intent: currentPhase.intent
        },
        tasks,
        estimatedTotalMinutes,
        supportiveMessage
    };
}
