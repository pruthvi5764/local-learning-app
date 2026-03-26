// Notification System
// Phase 10: Calm, minimal, purposeful notifications

export interface ExamNotification {
    id: string;
    type: 'task' | 'revision' | 'mock' | 'encouragement' | 'exam-mode';
    message: string;
    tone: 'calm' | 'motivating' | 'informative';
    priority: 'low' | 'medium' | 'high';
    createdAt: Date;
    read: boolean;
}

/**
 * Generate calm notifications
 * Rules:
 * - Minimal
 * - Calm
 * - Purposeful
 * - NO shaming
 * - NO "you missed"
 * - NO "you are behind"
 */
export class NotificationService {

    /**
     * Daily task ready notification
     */
    static taskReady(): ExamNotification {
        return {
            id: `notif-${Date.now()}`,
            type: 'task',
            message: "Today's focus is ready",
            tone: 'calm',
            priority: 'medium',
            createdAt: new Date(),
            read: false
        };
    }

    /**
     * Revision reminder
     */
    static revisionTime(topicName: string): ExamNotification {
        return {
            id: `notif-${Date.now()}`,
            type: 'revision',
            message: `Revision time for ${topicName}`,
            tone: 'calm',
            priority: 'medium',
            createdAt: new Date(),
            read: false
        };
    }

    /**
     * Mock test reminder
     */
    static mockTestReminder(): ExamNotification {
        return {
            id: `notif-${Date.now()}`,
            type: 'mock',
            message: "Mock test tomorrow at 10 AM",
            tone: 'informative',
            priority: 'high',
            createdAt: new Date(),
            read: false
        };
    }

    /**
     * Encouragement (weekly)
     */
    static weeklyEncouragement(weekNumber: number): ExamNotification {
        const messages = [
            "You're on track for this week",
            "Steady progress - keep going",
            "Great work this week",
            "You're building momentum"
        ];

        return {
            id: `notif-${Date.now()}`,
            type: 'encouragement',
            message: messages[weekNumber % messages.length],
            tone: 'motivating',
            priority: 'low',
            createdAt: new Date(),
            read: false
        };
    }

    /**
     * Final exam mode activated
     */
    static finalExamMode(daysToExam: number): ExamNotification {
        return {
            id: `notif-${Date.now()}`,
            type: 'exam-mode',
            message: `You are in final preparation mode. ${daysToExam} days to exam.`,
            tone: 'calm',
            priority: 'high',
            createdAt: new Date(),
            read: false
        };
    }

    /**
     * NEVER generate these messages:
     * - "You missed today's task"
     * - "You are behind schedule"
     * - "Plan changed due to delays"
     * - Any shaming or negative tone
     */
}

/**
 * Notification preferences
 */
export interface NotificationPreferences {
    enabled: boolean;
    dailyReminder: boolean;
    revisionReminders: boolean;
    mockTestReminders: boolean;
    weeklyEncouragement: boolean;
    quietHours: {
        start: string; // "22:00"
        end: string;   // "08:00"
    };
}

export const DEFAULT_PREFERENCES: NotificationPreferences = {
    enabled: true,
    dailyReminder: true,
    revisionReminders: true,
    mockTestReminders: true,
    weeklyEncouragement: true,
    quietHours: {
        start: "22:00",
        end: "08:00"
    }
};
