// Revision Loop Engine
// Phases 5-9: Automatic revision scheduling

import type { ExamTopic } from '@/types/examTypes';
import type { TaskProgress } from './dailyTaskEngine';
import { differenceInDays, addDays } from 'date-fns';

export interface RevisionSchedule {
    topicId: string;
    topicName: string;
    lastReviewed: Date;
    nextReview: Date;
    priority: 'high' | 'medium' | 'low';
    masteryLevel: number; // 0-100
    reviewCount: number;
}

export interface SpacedRepetitionConfig {
    intervals: number[]; // Days between reviews
    weakTopicBoost: number; // Multiplier for weak topics
}

// Default spaced repetition: Day 1, 3, 7, 14, 30
const DEFAULT_INTERVALS = [1, 3, 7, 14, 30];

/**
 * Calculate next review date using spaced repetition
 */
export function calculateNextReview(
    lastReviewed: Date,
    reviewCount: number,
    masteryLevel: number
): Date {
    let interval = DEFAULT_INTERVALS[Math.min(reviewCount, DEFAULT_INTERVALS.length - 1)];

    // Adjust based on mastery
    if (masteryLevel < 60) {
        // Weak topic - review sooner
        interval = Math.max(1, Math.floor(interval * 0.5));
    } else if (masteryLevel >= 80) {
        // Strong topic - can wait longer
        interval = Math.floor(interval * 1.5);
    }

    return addDays(lastReviewed, interval);
}

/**
 * Get topics due for revision today
 */
export function getTopicsDueForRevision(
    schedules: RevisionSchedule[],
    today: Date
): RevisionSchedule[] {
    return schedules.filter(schedule => {
        const daysDiff = differenceInDays(today, schedule.nextReview);
        return daysDiff >= 0;
    }).sort((a, b) => {
        // Prioritize: high priority first, then by overdue days
        if (a.priority !== b.priority) {
            const priorityOrder = { high: 0, medium: 1, low: 2 };
            return priorityOrder[a.priority] - priorityOrder[b.priority];
        }
        return differenceInDays(today, a.nextReview) - differenceInDays(today, b.nextReview);
    });
}

/**
 * Update revision schedule after review
 */
export function updateRevisionSchedule(
    schedule: RevisionSchedule,
    newMasteryLevel: number
): RevisionSchedule {
    const now = new Date();
    const nextReview = calculateNextReview(now, schedule.reviewCount + 1, newMasteryLevel);

    return {
        ...schedule,
        lastReviewed: now,
        nextReview,
        masteryLevel: newMasteryLevel,
        reviewCount: schedule.reviewCount + 1
    };
}

/**
 * Identify weak topics that need resurfacing
 */
export function identifyWeakTopics(
    schedules: RevisionSchedule[],
    threshold: number = 60
): RevisionSchedule[] {
    return schedules
        .filter(s => s.masteryLevel < threshold)
        .sort((a, b) => a.masteryLevel - b.masteryLevel);
}

/**
 * Create revision schedule for a topic
 */
export function createRevisionSchedule(
    topic: ExamTopic,
    initialMastery: number = 50
): RevisionSchedule {
    const now = new Date();
    return {
        topicId: topic.id,
        topicName: topic.name,
        lastReviewed: now,
        nextReview: calculateNextReview(now, 0, initialMastery),
        priority: topic.priority || 'medium',
        masteryLevel: initialMastery,
        reviewCount: 0
    };
}

/**
 * Generate revision tasks for the day
 */
export function generateRevisionTasks(
    schedules: RevisionSchedule[],
    maxRevisions: number = 3
): RevisionSchedule[] {
    const today = new Date();
    const dueTopics = getTopicsDueForRevision(schedules, today);

    // Limit to max revisions per day
    return dueTopics.slice(0, maxRevisions);
}
