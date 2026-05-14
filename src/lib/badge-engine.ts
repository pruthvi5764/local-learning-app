
import type { Badge } from "@/types";

export const MASTER_BADGES: Badge[] = [
    {
        id: 'deep_work_1',
        name: 'Deep Work Pioneer',
        description: 'Completed a focused study session of over 60 minutes.',
        icon: 'Zap',
        condition: 'session_duration > 60'
    },
    {
        id: 'consistency_3',
        name: 'Unstoppable Force',
        description: 'Reached your daily goal for 3 consecutive days.',
        icon: 'Flame',
        condition: 'streak >= 3'
    },
    {
        id: 'speed_demon',
        name: 'Speed Demon',
        description: 'Completed a topic 25% faster than the AI estimate.',
        icon: 'Wind',
        condition: 'efficiency > 125%'
    },
    {
        id: 'mastery_expert',
        name: 'Cognitive Master',
        description: 'Achieved over 90% mastery score in a category.',
        icon: 'BrainCircuit',
        condition: 'mastery > 90'
    },
    {
        id: 'night_owl',
        name: 'Night Owl',
        description: 'Completed a study session between 12 AM and 4 AM.',
        icon: 'Moon',
        condition: 'hour >= 0 && hour <= 4'
    },
    {
        id: 'early_bird',
        name: 'Early Bird',
        description: 'Completed a study session before 8 AM.',
        icon: 'Sunrise',
        condition: 'hour >= 5 && hour <= 8'
    }
];

export const checkNewBadges = (
    currentBadges: string[],
    stats: {
        sessionDuration?: number;
        streak?: number;
        efficiency?: number;
        mastery?: number;
        hour?: number;
    }
): Badge[] => {
    const newlyUnlocked: Badge[] = [];

    MASTER_BADGES.forEach(badge => {
        if (currentBadges.includes(badge.id)) return;

        let unlocked = false;
        switch (badge.id) {
            case 'deep_work_1':
                if (stats.sessionDuration && stats.sessionDuration >= 60) unlocked = true;
                break;
            case 'consistency_3':
                if (stats.streak && stats.streak >= 3) unlocked = true;
                break;
            case 'speed_demon':
                if (stats.efficiency && stats.efficiency >= 125) unlocked = true;
                break;
            case 'mastery_expert':
                if (stats.mastery && stats.mastery >= 90) unlocked = true;
                break;
            case 'night_owl':
                if (stats.hour !== undefined && stats.hour >= 0 && stats.hour <= 4) unlocked = true;
                break;
            case 'early_bird':
                if (stats.hour !== undefined && stats.hour >= 5 && stats.hour <= 8) unlocked = true;
                break;
        }

        if (unlocked) {
            newlyUnlocked.push(badge);
        }
    });

    return newlyUnlocked;
};
