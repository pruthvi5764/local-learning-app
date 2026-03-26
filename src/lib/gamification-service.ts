// Gamification Service
// Achievement system, streaks, and rewards

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface Achievement {
    id: string;
    title: string;
    description: string;
    icon: string;
    category: 'learning' | 'practice' | 'consistency' | 'mastery' | 'social';
    requirement: number;
    progress: number;
    unlocked: boolean;
    unlockedAt?: Date;
    rarity: 'common' | 'rare' | 'epic' | 'legendary';
    points: number;
}

export interface Streak {
    type: 'daily' | 'weekly';
    current: number;
    longest: number;
    lastActivity: Date;
}

export interface UserStats {
    totalPoints: number;
    level: number;
    experiencePoints: number;
    experienceToNextLevel: number;
    rank: string;
    achievements: Achievement[];
    streaks: {
        daily: Streak;
        weekly: Streak;
    };
    badges: string[];
}

interface GamificationState {
    stats: UserStats;

    // Actions
    addPoints: (points: number, reason: string) => void;
    checkAchievements: () => void;
    updateStreak: (type: 'daily' | 'weekly') => void;
    unlockAchievement: (achievementId: string) => void;
    getLevel: () => number;
    getRank: () => string;
}

// Achievement definitions
const ACHIEVEMENTS: Omit<Achievement, 'progress' | 'unlocked' | 'unlockedAt'>[] = [
    // Learning Achievements
    {
        id: 'first_concept',
        title: 'First Steps',
        description: 'Learn your first concept',
        icon: '🎓',
        category: 'learning',
        requirement: 1,
        rarity: 'common',
        points: 10
    },
    {
        id: 'concept_master_10',
        title: 'Knowledge Seeker',
        description: 'Master 10 concepts',
        icon: '📚',
        category: 'learning',
        requirement: 10,
        rarity: 'rare',
        points: 50
    },
    {
        id: 'concept_master_50',
        title: 'Scholar',
        description: 'Master 50 concepts',
        icon: '🎖️',
        category: 'learning',
        requirement: 50,
        rarity: 'epic',
        points: 200
    },

    // Practice Achievements
    {
        id: 'practice_10',
        title: 'Practice Makes Perfect',
        description: 'Complete 10 practice sessions',
        icon: '💪',
        category: 'practice',
        requirement: 10,
        rarity: 'common',
        points: 20
    },
    {
        id: 'perfect_score',
        title: 'Perfectionist',
        description: 'Get 100% on a practice test',
        icon: '⭐',
        category: 'practice',
        requirement: 1,
        rarity: 'rare',
        points: 100
    },

    // Consistency Achievements
    {
        id: 'streak_7',
        title: 'Week Warrior',
        description: 'Maintain a 7-day streak',
        icon: '🔥',
        category: 'consistency',
        requirement: 7,
        rarity: 'rare',
        points: 75
    },
    {
        id: 'streak_30',
        title: 'Dedicated Learner',
        description: 'Maintain a 30-day streak',
        icon: '🏆',
        category: 'consistency',
        requirement: 30,
        rarity: 'epic',
        points: 300
    },
    {
        id: 'streak_100',
        title: 'Unstoppable',
        description: 'Maintain a 100-day streak',
        icon: '👑',
        category: 'consistency',
        requirement: 100,
        rarity: 'legendary',
        points: 1000
    },

    // Mastery Achievements
    {
        id: 'mastery_80',
        title: 'Expert',
        description: 'Achieve 80%+ mastery in any topic',
        icon: '🎯',
        category: 'mastery',
        requirement: 80,
        rarity: 'rare',
        points: 150
    },
    {
        id: 'all_topics_mastered',
        title: 'Master of All',
        description: 'Master all topics in your exam',
        icon: '🌟',
        category: 'mastery',
        requirement: 100,
        rarity: 'legendary',
        points: 500
    },

    // Social Achievements
    {
        id: 'help_others_10',
        title: 'Helpful Friend',
        description: 'Help 10 other students',
        icon: '🤝',
        category: 'social',
        requirement: 10,
        rarity: 'rare',
        points: 100
    }
];

export const useGamificationStore = create<GamificationState>()(
    persist(
        (set, get) => ({
            stats: {
                totalPoints: 0,
                level: 1,
                experiencePoints: 0,
                experienceToNextLevel: 100,
                rank: 'Beginner',
                achievements: ACHIEVEMENTS.map(a => ({
                    ...a,
                    progress: 0,
                    unlocked: false
                })),
                streaks: {
                    daily: {
                        type: 'daily',
                        current: 0,
                        longest: 0,
                        lastActivity: new Date()
                    },
                    weekly: {
                        type: 'weekly',
                        current: 0,
                        longest: 0,
                        lastActivity: new Date()
                    }
                },
                badges: []
            },

            addPoints: (points, reason) => {
                set(state => {
                    const newExp = state.stats.experiencePoints + points;
                    const newTotalPoints = state.stats.totalPoints + points;
                    let newLevel = state.stats.level;
                    let expToNext = state.stats.experienceToNextLevel;

                    // Level up logic
                    while (newExp >= expToNext) {
                        newLevel++;
                        expToNext = calculateExpForLevel(newLevel);
                    }

                    return {
                        stats: {
                            ...state.stats,
                            totalPoints: newTotalPoints,
                            experiencePoints: newExp,
                            level: newLevel,
                            experienceToNextLevel: expToNext,
                            rank: calculateRank(newLevel)
                        }
                    };
                });
            },

            checkAchievements: () => {
                // This would be called after various actions to check if achievements are unlocked
                // Implementation would check progress against requirements
            },

            updateStreak: (type) => {
                set(state => {
                    const streak = state.stats.streaks[type];
                    const now = new Date();
                    const lastActivity = new Date(streak.lastActivity);

                    const daysDiff = Math.floor((now.getTime() - lastActivity.getTime()) / (1000 * 60 * 60 * 24));

                    let newCurrent = streak.current;

                    if (daysDiff === 0) {
                        // Same day, no change
                        return state;
                    } else if (daysDiff === 1) {
                        // Consecutive day, increment
                        newCurrent = streak.current + 1;
                    } else {
                        // Streak broken, reset
                        newCurrent = 1;
                    }

                    const newLongest = Math.max(streak.longest, newCurrent);

                    return {
                        stats: {
                            ...state.stats,
                            streaks: {
                                ...state.stats.streaks,
                                [type]: {
                                    ...streak,
                                    current: newCurrent,
                                    longest: newLongest,
                                    lastActivity: now
                                }
                            }
                        }
                    };
                });
            },

            unlockAchievement: (achievementId) => {
                set(state => ({
                    stats: {
                        ...state.stats,
                        achievements: state.stats.achievements.map(a =>
                            a.id === achievementId
                                ? { ...a, unlocked: true, unlockedAt: new Date() }
                                : a
                        )
                    }
                }));
            },

            getLevel: () => get().stats.level,
            getRank: () => get().stats.rank
        }),
        {
            name: 'gamification-storage',
            version: 1
        }
    )
);

// Helper functions
function calculateExpForLevel(level: number): number {
    return Math.floor(100 * Math.pow(1.5, level - 1));
}

function calculateRank(level: number): string {
    if (level < 5) return 'Beginner';
    if (level < 10) return 'Learner';
    if (level < 20) return 'Student';
    if (level < 30) return 'Scholar';
    if (level < 50) return 'Expert';
    if (level < 75) return 'Master';
    return 'Grand Master';
}

// Point rewards for different actions
export const POINT_REWARDS = {
    CONCEPT_LEARNED: 10,
    PRACTICE_COMPLETED: 5,
    PERFECT_SCORE: 50,
    DOUBT_RESOLVED: 3,
    VIDEO_WATCHED: 2,
    NOTES_CREATED: 5,
    DAILY_LOGIN: 5,
    STREAK_MILESTONE: 25,
    HELP_PEER: 10,
    SHARE_RESOURCE: 5
};
