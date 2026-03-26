// Daily Task Engine
// Phase 4: Execution - Where AI intelligence lives

import type { MasterPlan, WeeklyGoal } from './masterPlan';
import type { ExamTruth, ExamTopic } from '@/types/examTypes';
import { differenceInDays, addDays, startOfDay, isSameDay } from 'date-fns';
import { getBehavioralSignals, getConceptMemory } from './conceptMemory';

export interface DailyTask {
    id: string;
    date: Date;
    weekNumber: number;
    phase: string;
    tasks: {
        lessons: LessonTask[];
        coreRecall: CoreRecallItem[];
        practice?: PracticeTask;
        revision?: RevisionTask;
        quiz?: QuizTask;
    };
    estimatedTime: number; // minutes
    priority: 'must' | 'should' | 'optional';
    isCompleted: boolean;
}

export interface LessonTask {
    topicId: string;
    topicName: string;
    subTopicName?: string;
    type: 'new' | 'revision';
    estimatedTime: number;
}

export interface CoreRecallItem {
    topicId: string;
    topicName: string;
    items: string[];
    type: 'definition' | 'formula' | 'trap' | 'key-point';
}

export interface PracticeTask {
    topicIds: string[];
    questionCount: number;
    difficulty: 'easy' | 'medium' | 'hard' | 'mixed';
    type: 'mcq' | 'numerical' | 'mixed';
}

export interface RevisionTask {
    topicIds: string[];
    reason: 'weak-performance' | 'scheduled' | 'exam-proximity';
    estimatedTime: number;
}

export interface QuizTask {
    topicIds: string[];
    questionCount: number;
    scope: 'lesson' | 'module' | 'course';
}

export interface AdaptationSignals {
    lessonCompletion: boolean;
    quizPerformance: number; // 0-100
    timeSpent: number; // minutes
    fatigueLevel: 'low' | 'medium' | 'high';
    conceptMastery: number; // 0-100
    strugglingTopics: string[];
    isAheadOfSchedule: boolean;
    isBehindSchedule: boolean;
}

export interface TaskProgress {
    examId: string;
    completedTasks: string[]; // task IDs
    currentWeek: number;
    currentPhase: string;
    topicProgress: Map<string, number>; // topicId -> completion %
    lastActivityDate: Date;
}

/**
 * Generate daily task for a specific date
 * Adapts based on behavioral signals
 */
export function generateDailyTask(
    examTruth: ExamTruth,
    masterPlan: MasterPlan,
    targetDate: Date,
    progress: TaskProgress
): DailyTask {
    const today = startOfDay(targetDate);

    // Find current week and phase
    const daysSinceStart = differenceInDays(today, startOfDay(new Date()));
    const currentWeek = Math.floor(daysSinceStart / 7) + 1;
    const weeklyGoal = masterPlan.weeklyGoals.find(w => w.weekNumber === currentWeek);

    if (!weeklyGoal) {
        // Past exam date or before start
        return createEmptyTask(today, currentWeek);
    }

    // Get adaptation signals
    const signals = getAdaptationSignals(progress, weeklyGoal);

    // Generate tasks based on phase and signals
    const tasks = adaptiveTaskGeneration(
        examTruth,
        weeklyGoal,
        signals,
        progress
    );

    return {
        id: `task-${today.toISOString()}`,
        date: today,
        weekNumber: currentWeek,
        phase: weeklyGoal.phase,
        tasks,
        estimatedTime: calculateEstimatedTime(tasks),
        priority: 'must',
        isCompleted: false
    };
}

/**
 * Get adaptation signals from progress and concept memory
 */
function getAdaptationSignals(
    progress: TaskProgress,
    weeklyGoal: WeeklyGoal
): AdaptationSignals {
    const conceptMemory = getConceptMemory();
    const behavioralSignals = getBehavioralSignals('overall');

    // Calculate quiz performance (average from recent quizzes)
    const quizPerformance = 75; // TODO: Get from actual quiz results

    // Calculate time spent today
    const timeSpent = 0; // TODO: Track from actual usage

    // Detect fatigue (if spent >4 hours in last 2 days)
    const fatigueLevel: 'low' | 'medium' | 'high' = 'low';

    // Calculate concept mastery
    const conceptMastery = 70; // TODO: Calculate from concept memory

    // Detect struggling topics
    const strugglingTopics: string[] = [];
    Object.keys(conceptMemory).forEach(conceptId => {
        const signals = getBehavioralSignals(conceptId);
        if (signals.struggling) {
            strugglingTopics.push(conceptId);
        }
    });

    // Check schedule alignment
    const expectedProgress = weeklyGoal.weekNumber * 7; // days
    const actualProgress = progress.completedTasks.length;
    const isAheadOfSchedule = actualProgress > expectedProgress;
    const isBehindSchedule = actualProgress < expectedProgress * 0.8;

    return {
        lessonCompletion: true,
        quizPerformance,
        timeSpent,
        fatigueLevel,
        conceptMastery,
        strugglingTopics,
        isAheadOfSchedule,
        isBehindSchedule
    };
}

/**
 * Adaptive task generation based on signals
 * This is where AI intelligence lives
 */
function adaptiveTaskGeneration(
    examTruth: ExamTruth,
    weeklyGoal: WeeklyGoal,
    signals: AdaptationSignals,
    progress: TaskProgress
): DailyTask['tasks'] {
    const lessons: LessonTask[] = [];
    const coreRecall: CoreRecallItem[] = [];
    let practice: PracticeTask | undefined;
    let revision: RevisionTask | undefined;
    let quiz: QuizTask | undefined;

    // ADAPTATION LOGIC

    // If struggling: reduce new content, increase revision
    if (signals.strugglingTopics.length > 0 || signals.quizPerformance < 60) {
        // Light day - focus on revision
        revision = {
            topicIds: signals.strugglingTopics.slice(0, 2),
            reason: 'weak-performance',
            estimatedTime: 45
        };

        // Add core recall for weak topics
        signals.strugglingTopics.slice(0, 2).forEach(topicId => {
            coreRecall.push({
                topicId,
                topicName: topicId, // TODO: Get actual name
                items: ['Review key concepts', 'Practice problems'],
                type: 'key-point'
            });
        });

        // Reduce new lessons
        if (weeklyGoal.topicsToComplete.length > 0) {
            lessons.push({
                topicId: weeklyGoal.topicsToComplete[0],
                topicName: weeklyGoal.topicsToComplete[0],
                type: 'new',
                estimatedTime: 30
            });
        }
    }

    // If excelling: maintain pace, add optional challenges
    else if (signals.isAheadOfSchedule && signals.quizPerformance >= 80) {
        // Normal load + optional practice
        weeklyGoal.topicsToComplete.slice(0, 2).forEach(topic => {
            lessons.push({
                topicId: topic,
                topicName: topic,
                type: 'new',
                estimatedTime: 40
            });

            coreRecall.push({
                topicId: topic,
                topicName: topic,
                items: ['Key definitions', 'Important formulas'],
                type: 'definition'
            });
        });

        // Add optional challenge
        practice = {
            topicIds: weeklyGoal.topicsToComplete.slice(0, 2),
            questionCount: 10,
            difficulty: 'hard',
            type: 'mixed'
        };
    }

    // If fatigued: light day
    else if (signals.fatigueLevel === 'high') {
        // Only core recall and light revision
        coreRecall.push({
            topicId: 'general',
            topicName: 'Quick Review',
            items: ['Review key concepts from this week'],
            type: 'key-point'
        });

        revision = {
            topicIds: weeklyGoal.topicsToComplete.slice(0, 1),
            reason: 'scheduled',
            estimatedTime: 30
        };
    }

    // Standard day: balanced load
    else {
        // 1-2 new lessons based on weekly goal
        const lessonsToday = weeklyGoal.natureOfWork === 'learn' ? 2 : 1;
        weeklyGoal.topicsToComplete.slice(0, lessonsToday).forEach(topic => {
            lessons.push({
                topicId: topic,
                topicName: topic,
                type: 'new',
                estimatedTime: 45
            });

            coreRecall.push({
                topicId: topic,
                topicName: topic,
                items: ['Key concepts', 'Common traps'],
                type: 'key-point'
            });
        });

        // Add practice based on phase
        if (weeklyGoal.natureOfWork === 'practice') {
            practice = {
                topicIds: weeklyGoal.topicsToComplete.slice(0, 2),
                questionCount: 15,
                difficulty: 'mixed',
                type: 'mcq'
            };
        }

        // Add quiz checkpoint
        if (weeklyGoal.weekNumber % 2 === 0) {
            quiz = {
                topicIds: weeklyGoal.topicsToComplete,
                questionCount: 10,
                scope: 'lesson'
            };
        }
    }

    return {
        lessons,
        coreRecall,
        practice,
        revision,
        quiz
    };
}

/**
 * Calculate estimated time for all tasks
 */
function calculateEstimatedTime(tasks: DailyTask['tasks']): number {
    let total = 0;

    tasks.lessons.forEach(l => total += l.estimatedTime);
    tasks.coreRecall.forEach(() => total += 10); // 10 min per recall
    if (tasks.practice) total += 30;
    if (tasks.revision) total += tasks.revision.estimatedTime;
    if (tasks.quiz) total += tasks.quiz.questionCount * 2; // 2 min per question

    return total;
}

/**
 * Create empty task (for invalid dates)
 */
function createEmptyTask(date: Date, weekNumber: number): DailyTask {
    return {
        id: `task-empty-${date.toISOString()}`,
        date,
        weekNumber,
        phase: 'none',
        tasks: {
            lessons: [],
            coreRecall: [],
        },
        estimatedTime: 0,
        priority: 'optional',
        isCompleted: false
    };
}

/**
 * Mark task as completed
 */
export function completeTask(taskId: string, progress: TaskProgress): TaskProgress {
    return {
        ...progress,
        completedTasks: [...progress.completedTasks, taskId],
        lastActivityDate: new Date()
    };
}

/**
 * Update topic progress
 */
export function updateTopicProgress(
    topicId: string,
    completion: number,
    progress: TaskProgress
): TaskProgress {
    const newProgress = new Map(progress.topicProgress);
    newProgress.set(topicId, completion);

    return {
        ...progress,
        topicProgress: newProgress,
        lastActivityDate: new Date()
    };
}
