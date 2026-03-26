import type {
    ExamTruth,
    ExamModeState,
    FinalModeConfig,
    FinalModeState,
    MockTestRecord,
    ReadinessSignals,
    BehavioralState,
    ExecutionSignal
} from '../types/examTypes';

// ============================================================================
// STEP 6: FINAL EXAM MODE & READINESS STATE - CORE LOGIC
// ============================================================================

/**
 * Default Final Mode Configuration
 * Conservative defaults for safety
 */
export const DEFAULT_FINAL_MODE_CONFIG: FinalModeConfig = {
    examWindow: 21,              // Activate 21 days before exam
    loadReductionPercent: 30,    // Reduce load by 30%
    mockTestInterval: 6,         // Min 6 days between mocks
    finalHoursThreshold: 48      // Final 48 hours before exam
};

/**
 * Entry Gate: Determine current exam mode
 * Returns mode state based on date proximity to exam
 */
export function determineExamMode(
    exam: ExamTruth,
    config: FinalModeConfig = DEFAULT_FINAL_MODE_CONFIG
): ExamModeState {
    const today = new Date();
    const examDate = new Date(exam.examDate);

    // Normalize to start of day
    today.setHours(0, 0, 0, 0);
    examDate.setHours(0, 0, 0, 0);

    const daysUntilExam = Math.floor((examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    // Post-exam
    if (daysUntilExam < 0) {
        return 'post-exam';
    }

    // Exam day
    if (daysUntilExam === 0) {
        return 'exam-day';
    }

    // Final mode (within exam window)
    if (daysUntilExam <= config.examWindow) {
        return 'final-mode';
    }

    // Pre-exam (normal preparation)
    return 'pre-exam';
}

/**
 * Initialize or update final mode state (SILENT)
 */
export function initializeFinalMode(exam: ExamTruth): FinalModeState {
    const currentMode = determineExamMode(exam);

    if (exam.finalModeState && exam.finalModeState.modeState === currentMode) {
        return exam.finalModeState;
    }

    return {
        modeState: currentMode,
        activatedAt: currentMode === 'final-mode' ? new Date() : undefined,
        mockTests: exam.finalModeState?.mockTests || [],
        readinessSignals: exam.finalModeState?.readinessSignals
    };
}

/**
 * Apply load reduction for final mode
 */
export function applyLoadReduction(
    upperBound: number,
    modeState: ExamModeState,
    config: FinalModeConfig = DEFAULT_FINAL_MODE_CONFIG
): number {
    if (modeState !== 'final-mode') return upperBound;
    return Math.round(upperBound * (1 - config.loadReductionPercent / 100));
}

/**
 * Check if mock test is allowed (strict constraints)
 */
export function canPerformMockTest(
    exam: ExamTruth,
    config: FinalModeConfig = DEFAULT_FINAL_MODE_CONFIG
): boolean {
    const finalModeState = exam.finalModeState;
    if (!finalModeState) return false;

    const today = new Date();
    const examDate = new Date(exam.examDate);
    const hoursUntilExam = (examDate.getTime() - today.getTime()) / (1000 * 60 * 60);

    // Never within last 48 hours
    if (hoursUntilExam <= config.finalHoursThreshold) return false;

    const mockTests = finalModeState.mockTests || [];
    if (mockTests.length === 0) return true;

    const lastMock = mockTests[mockTests.length - 1];
    const daysSinceLastMock = Math.floor(
        (today.getTime() - new Date(lastMock.date).getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysSinceLastMock < 1) return false; // Never consecutive
    if (daysSinceLastMock < config.mockTestInterval) return false;
    if (lastMock.inducedFatigue) return false;

    return true;
}

/**
 * Assess readiness signals (INTERNAL ONLY)
 */
export function assessReadinessSignals(signals: ExecutionSignal[]): ReadinessSignals {
    if (signals.length < 5) {
        return { performanceStability: 'stable', emotionalState: 'calm' };
    }

    const recentSignals = signals.slice(-5);
    const completionRates = recentSignals.map(s => s.tasksCompleted / s.tasksTotal);
    const avgCompletion = completionRates.reduce((sum, rate) => sum + rate, 0) / completionRates.length;
    const variance = completionRates.reduce((sum, rate) => sum + Math.pow(rate - avgCompletion, 2), 0) / completionRates.length;

    const performanceStability: 'stable' | 'unstable' = variance < 0.1 ? 'stable' : 'unstable';
    const highFatigueCount = recentSignals.filter(s => s.fatigueLevel === 'high').length;
    const emotionalState: 'calm' | 'anxious' = highFatigueCount >= 2 ? 'anxious' : 'calm';

    return { performanceStability, emotionalState };
}

/**
 * Check if in final 48 hours
 */
export function isInFinal48Hours(exam: ExamTruth, config: FinalModeConfig = DEFAULT_FINAL_MODE_CONFIG): boolean {
    const today = new Date();
    const examDate = new Date(exam.examDate);
    const hoursUntilExam = (examDate.getTime() - today.getTime()) / (1000 * 60 * 60);
    return hoursUntilExam > 0 && hoursUntilExam <= config.finalHoursThreshold;
}

/**
 * Get calm message for final mode
 */
export function getFinalModeMessage(modeState: ExamModeState, daysUntilExam: number): string {
    if (modeState === 'exam-day') return "Today is about showing what you already know.";
    if (modeState === 'post-exam') return "";
    if (modeState === 'final-mode') {
        if (daysUntilExam <= 2) return "You've prepared. Now rest and stay steady.";
        return "Focus on what you know. Confidence comes from familiarity.";
    }
    return "";
}
