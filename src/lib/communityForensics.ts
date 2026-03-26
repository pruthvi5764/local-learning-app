import type { GroupMessage, GroupTask } from '@/types';

export interface MomentumSignal {
    score: number; // 0-100
    label: 'Stalling' | 'Steady' | 'Rocketing' | 'Hyper-Focus';
    description: string;
    trend: 'up' | 'down' | 'stable';
    velocity: number; // messages per hour
    taskCompletionRate: number; // percentage
}

/**
 * PHASE 1 - COMMUNITY FORENSICS
 * 
 * Analyzes squad health and momentum based on chat activity and task progression.
 */
export function analyzeSquadMomentum(
    messages: GroupMessage[],
    tasks: GroupTask[]
): MomentumSignal {
    const now = Date.now();
    const oneDayAgo = now - 86400000;

    // 1. Message Velocity (Last 24h)
    const recentMessages = messages.filter(m => m.timestamp > oneDayAgo);
    const velocity = recentMessages.length / 24;

    // 2. Task Completion Rate
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.status === 'done').length;
    const taskCompletionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

    // 3. Sentiment & Engagement (Simplistic version)
    // In a real app, this would use a sentiment analyzer.
    const engagementScore = Math.min(100, (velocity * 20) + (taskCompletionRate * 0.5));

    let label: MomentumSignal['label'] = 'Steady';
    let description = 'The squad is moving at a sustainable pace.';
    let trend: MomentumSignal['trend'] = 'stable';

    if (messages.length === 0) {
        return {
            score: 0,
            label: 'Steady',
            description: 'The squad is just getting started. Send a message to build momentum!',
            trend: 'stable',
            velocity: 0,
            taskCompletionRate: 0
        };
    }

    if (engagementScore > 80) {
        label = 'Hyper-Focus';
        description = 'Extraordinary output detected. The squad is in high-alignment.';
        trend = 'up';
    } else if (engagementScore > 60) {
        label = 'Rocketing';
        description = 'Significant momentum gain. Project trajectory is sharp.';
        trend = 'up';
    } else if (engagementScore < 30) {
        label = 'Stalling';
        description = 'Low activity detected. Consider a sync or goal refinement.';
        trend = 'down';
    }

    return {
        score: Math.round(engagementScore),
        label,
        description,
        trend,
        velocity: Math.round(velocity * 10) / 10,
        taskCompletionRate: Math.round(taskCompletionRate)
    };
}
