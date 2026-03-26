// Master Coaching Plan Generator
// Phase 3: Commitment Phase - High-level plan only

import type { ExamTruth, ExamTopic } from '@/types/examTypes';
import { differenceInDays, addDays, format } from 'date-fns';

export interface CoachingPhase {
    id: string;
    name: 'foundation' | 'depth' | 'high-weight' | 'practice' | 'revision';
    displayName: string;
    duration: number; // days
    percentage: number; // of total time
    startDate: Date;
    endDate: Date;
    objectives: string[];
    topics: ExamTopic[];
    weekCount: number;
}

export interface WeeklyGoal {
    weekNumber: number;
    phase: string;
    objective: string;
    topicsToComplete: string[];
    natureOfWork: 'learn' | 'revise' | 'practice' | 'mixed';
    expectedOutcome: string;
}

export interface MasterPlan {
    examId: string;
    examDate: Date;
    totalDays: number;
    totalWeeks: number;
    phases: CoachingPhase[];
    weeklyGoals: WeeklyGoal[];
    createdAt: Date;
}

/**
 * Generate Master Coaching Plan
 * 
 * SCOPE: High-level plan only
 * - 5 fixed phases
 * - Timeboxed durations
 * - Weekly goals (no daily tasks)
 */
export function generateMasterPlan(
    examTruth: ExamTruth,
    studentAvailability?: 'full-time' | 'part-time' | 'minimal',
    learnerPace?: 'slow' | 'medium' | 'fast'
): MasterPlan {
    const today = new Date();
    const examDate = new Date(examTruth.examDate);
    const totalDays = differenceInDays(examDate, today);

    if (totalDays < 7) {
        throw new Error('Exam is too soon - need at least 1 week for coaching plan');
    }

    // Calculate effective study days based on availability
    let effectiveDays = totalDays;
    if (studentAvailability === 'part-time') {
        effectiveDays = Math.floor(totalDays * 0.7); // 70% time available
    } else if (studentAvailability === 'minimal') {
        effectiveDays = Math.floor(totalDays * 0.5); // 50% time available
    }

    // Adjust for learner pace
    if (learnerPace === 'slow') {
        effectiveDays = Math.floor(effectiveDays * 0.8); // Need more time
    } else if (learnerPace === 'fast') {
        effectiveDays = Math.floor(effectiveDays * 1.2); // Can cover more
    }

    // Ensure minimum time
    effectiveDays = Math.max(effectiveDays, 7);

    // 5 FIXED PHASES (Non-negotiable order)
    const phasePercentages = {
        foundation: 0.25,    // 25% - Core concepts
        depth: 0.30,         // 30% - Problem solving
        highWeight: 0.20,    // 20% - High-priority topics
        practice: 0.15,      // 15% - Mock tests & accuracy
        revision: 0.10       // 10% - Final revision
    };

    // Calculate phase durations
    const phases: CoachingPhase[] = [];
    let currentDate = today;

    // Get all topics
    const allTopics = examTruth.syllabus.subjects.flatMap(s => s.topics);
    const highPriorityTopics = examTruth.analysis?.topicPriority.high || [];
    const mediumPriorityTopics = examTruth.analysis?.topicPriority.medium || [];
    const lowPriorityTopics = examTruth.analysis?.topicPriority.low || [];

    // Phase 1: Foundation
    const foundationDays = Math.floor(effectiveDays * phasePercentages.foundation);
    const foundationEnd = addDays(currentDate, foundationDays);
    phases.push({
        id: 'phase-1-foundation',
        name: 'foundation',
        displayName: 'Foundation (Exam-Relevant)',
        duration: foundationDays,
        percentage: phasePercentages.foundation * 100,
        startDate: currentDate,
        endDate: foundationEnd,
        objectives: [
            'Build strong foundation in core concepts',
            'Cover exam-relevant fundamentals only',
            'Establish baseline understanding'
        ],
        topics: allTopics, // All topics at foundation level
        weekCount: Math.ceil(foundationDays / 7)
    });
    currentDate = addDays(foundationEnd, 1);

    // Phase 2: Depth & Application
    const depthDays = Math.floor(effectiveDays * phasePercentages.depth);
    const depthEnd = addDays(currentDate, depthDays);
    phases.push({
        id: 'phase-2-depth',
        name: 'depth',
        displayName: 'Depth & Application',
        duration: depthDays,
        percentage: phasePercentages.depth * 100,
        startDate: currentDate,
        endDate: depthEnd,
        objectives: [
            'Develop problem-solving skills',
            'Apply concepts to exam-style questions',
            'Build speed and accuracy'
        ],
        topics: [...highPriorityTopics, ...mediumPriorityTopics],
        weekCount: Math.ceil(depthDays / 7)
    });
    currentDate = addDays(depthEnd, 1);

    // Phase 3: High-Weight Topics
    const highWeightDays = Math.floor(effectiveDays * phasePercentages.highWeight);
    const highWeightEnd = addDays(currentDate, highWeightDays);
    phases.push({
        id: 'phase-3-high-weight',
        name: 'high-weight',
        displayName: 'High-Weight Topics',
        duration: highWeightDays,
        percentage: phasePercentages.highWeight * 100,
        startDate: currentDate,
        endDate: highWeightEnd,
        objectives: [
            'Master high-priority topics',
            'Intensive practice on important areas',
            'Maximize score potential'
        ],
        topics: highPriorityTopics,
        weekCount: Math.ceil(highWeightDays / 7)
    });
    currentDate = addDays(highWeightEnd, 1);

    // Phase 4: Practice & Accuracy
    const practiceDays = Math.floor(effectiveDays * phasePercentages.practice);
    const practiceEnd = addDays(currentDate, practiceDays);
    phases.push({
        id: 'phase-4-practice',
        name: 'practice',
        displayName: 'Practice & Accuracy',
        duration: practiceDays,
        percentage: phasePercentages.practice * 100,
        startDate: currentDate,
        endDate: practiceEnd,
        objectives: [
            'Full-length mock tests',
            'Improve speed and accuracy',
            'Identify and fix weak areas'
        ],
        topics: allTopics,
        weekCount: Math.ceil(practiceDays / 7)
    });
    currentDate = addDays(practiceEnd, 1);

    // Phase 5: Revision & Exam Strategy
    const revisionDays = Math.max(
        Math.floor(effectiveDays * phasePercentages.revision),
        differenceInDays(examDate, currentDate)
    );
    phases.push({
        id: 'phase-5-revision',
        name: 'revision',
        displayName: 'Revision & Exam Strategy',
        duration: revisionDays,
        percentage: phasePercentages.revision * 100,
        startDate: currentDate,
        endDate: examDate,
        objectives: [
            'Final revision of all topics',
            'Core recall practice',
            'Exam strategy and time management'
        ],
        topics: allTopics,
        weekCount: Math.ceil(revisionDays / 7)
    });

    // Generate weekly goals
    const weeklyGoals = generateWeeklyGoals(phases, allTopics);

    return {
        examId: examTruth.id,
        examDate,
        totalDays,
        totalWeeks: Math.ceil(totalDays / 7),
        phases,
        weeklyGoals,
        createdAt: new Date()
    };
}

/**
 * Generate high-level weekly goals
 * NO daily tasks - just weekly objectives
 */
function generateWeeklyGoals(
    phases: CoachingPhase[],
    allTopics: ExamTopic[]
): WeeklyGoal[] {
    const weeklyGoals: WeeklyGoal[] = [];
    let weekNumber = 1;

    phases.forEach(phase => {
        const topicsPerWeek = Math.ceil(phase.topics.length / phase.weekCount);

        for (let week = 0; week < phase.weekCount; week++) {
            const startIndex = week * topicsPerWeek;
            const endIndex = Math.min(startIndex + topicsPerWeek, phase.topics.length);
            const weekTopics = phase.topics.slice(startIndex, endIndex);

            // Determine nature of work based on phase
            let natureOfWork: 'learn' | 'revise' | 'practice' | 'mixed' = 'learn';
            let expectedOutcome = '';

            switch (phase.name) {
                case 'foundation':
                    natureOfWork = 'learn';
                    expectedOutcome = 'Understand core concepts and fundamentals';
                    break;
                case 'depth':
                    natureOfWork = 'mixed';
                    expectedOutcome = 'Apply concepts to solve problems';
                    break;
                case 'high-weight':
                    natureOfWork = 'practice';
                    expectedOutcome = 'Master high-priority topics';
                    break;
                case 'practice':
                    natureOfWork = 'practice';
                    expectedOutcome = 'Improve speed and accuracy';
                    break;
                case 'revision':
                    natureOfWork = 'revise';
                    expectedOutcome = 'Recall and reinforce all concepts';
                    break;
            }

            weeklyGoals.push({
                weekNumber,
                phase: phase.displayName,
                objective: phase.objectives[0],
                topicsToComplete: weekTopics.map(t => t.name),
                natureOfWork,
                expectedOutcome
            });

            weekNumber++;
        }
    });

    return weeklyGoals;
}

/**
 * Get phase color for UI
 */
export function getPhaseColor(phaseName: string): string {
    switch (phaseName) {
        case 'foundation':
            return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
        case 'depth':
            return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
        case 'high-weight':
            return 'bg-orange-500/10 text-orange-400 border-orange-500/20';
        case 'practice':
            return 'bg-green-500/10 text-green-400 border-green-500/20';
        case 'revision':
            return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
        default:
            return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
}
