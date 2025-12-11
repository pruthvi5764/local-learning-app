
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Category, UserProgress, Badge, LessonContent, Note, VideoFeedback, LearningPlaylist, LanguagePreference } from '../types';

export interface User {
    uid: string;
    email: string | null;
    displayName: string | null;
    photoURL: string | null;
}

interface AppState {
    user: User | null;
    setUser: (user: User | null) => void;

    categories: Category[];
    userProgress: UserProgress;
    activeCategory: string | null;
    activeTopic: string | null;
    lessonCache: Record<string, LessonContent>;
    notes: Record<string, Note>;
    theme: 'light' | 'dark';
    aiSettings: {
        provider: 'gemini' | 'openai' | 'custom';
        apiKey: string;
        model: string;
        baseUrl?: string;
        youtubeApiKey?: string; // YouTube Data API v3 key for enhanced video search
    };

    // Enhancement states
    videoFeedback: Record<string, VideoFeedback>; // videoId -> feedback
    learningPlaylists: LearningPlaylist[];
    languagePreference: LanguagePreference;

    setTheme: (theme: 'light' | 'dark') => void;
    setAISettings: (settings: Partial<AppState['aiSettings']>) => void;
    setActiveCategory: (id: string | null) => void;
    setActiveTopic: (id: string | null) => void;

    // Enhancement actions
    addVideoFeedback: (feedback: VideoFeedback) => void;
    createPlaylist: (playlist: LearningPlaylist) => void;
    updatePlaylistProgress: (playlistId: string, videoId: string, completed: boolean) => void;
    setLanguagePreference: (preference: Partial<LanguagePreference>) => void;

    addCategory: (category: Category) => void;
    markSubTopicCompleted: (categoryId: string, topicId: string, subTopicId: string) => void;
    updateLearningTime: (minutes: number) => void;
    addXP: (amount: number) => void;
    cacheLesson: (topicId: string, content: string, videoId?: string) => void;
    clearLessonCache: (topicId?: string) => void;
    saveNote: (topicId: string, content: string) => void;

    loadFromCloud: (uid: string) => Promise<void>;
    syncToCloud: () => Promise<void>;
}

export const AVAILABLE_BADGES: Badge[] = [
    {
        id: 'first-step',
        name: 'First Step',
        description: 'Complete your first subtopic',
        icon: 'Footprints',
        condition: 'Complete 1 subtopic'
    },
    {
        id: 'streak-master',
        name: 'Streak Master',
        description: 'Reach a 3-day streak',
        icon: 'Flame',
        condition: 'Login for 3 consecutive days'
    },
    {
        id: 'code-warrior',
        name: 'Code Warrior',
        description: 'Reach Level 5',
        icon: 'Sword',
        condition: 'Reach Level 5'
    }
];

// Initial Data
const initialCategories: Category[] = [];

const initialUserProgress: UserProgress = {
    xp: 0,
    level: 1,
    badges: [],
    dailyGoalMinutes: 60,
    minutesLearnedToday: 0,
    streak: 0,
    lastLoginDate: new Date().toISOString().split('T')[0],
};

export const useAppStore = create<AppState>()(
    persist(
        (set, get) => ({
            user: null,
            setUser: (user) => set({ user }),

            categories: initialCategories,
            userProgress: initialUserProgress,
            activeCategory: null,
            activeTopic: null,
            lessonCache: {},
            notes: {},
            theme: 'dark',
            aiSettings: {
                provider: 'gemini',
                apiKey: '',
                model: 'gemini-pro',
            },

            // Enhancement initial states
            videoFeedback: {},
            learningPlaylists: [],
            languagePreference: {
                primary: 'en',
                fallback: ['en'],
                subtitlesAcceptable: true,
            },

            setTheme: (theme) => set({ theme }),
            setAISettings: (settings) => set((state) => ({
                aiSettings: { ...state.aiSettings, ...settings }
            })),
            setActiveCategory: (id) => set({ activeCategory: id }),
            setActiveTopic: (id) => set({ activeTopic: id }),

            addCategory: (category: Category) => set((state) => ({ categories: [...state.categories, category] })),

            markSubTopicCompleted: (categoryId, topicId, subTopicId) => {
                set((state) => {
                    const newCategories = state.categories.map((cat) => {
                        if (cat.id !== categoryId) return cat;

                        const newTopics = cat.topics.map((topic) => {
                            if (topic.id !== topicId) return topic;

                            const newSubtopics = topic.subtopics.map((sub) =>
                                sub.id === subTopicId ? { ...sub, isCompleted: true } : sub
                            );

                            const completedCount = newSubtopics.filter(s => s.isCompleted).length;
                            const progress = Math.round((completedCount / newSubtopics.length) * 100);

                            return { ...topic, subtopics: newSubtopics, progress };
                        });

                        const totalTopicProgress = newTopics.reduce((acc, t) => acc + t.progress, 0);
                        const totalProgress = Math.round(totalTopicProgress / newTopics.length);

                        return { ...cat, topics: newTopics, totalProgress };
                    });

                    // Add XP
                    const xpToAdd = 10;
                    const newXP = state.userProgress.xp + xpToAdd;
                    const newLevel = Math.floor(newXP / 100) + 1;

                    // Check Badges
                    const earnedBadges = [...state.userProgress.badges];
                    if (!earnedBadges.includes('first-step')) {
                        earnedBadges.push('first-step');
                    }
                    if (newLevel >= 5 && !earnedBadges.includes('code-warrior')) {
                        earnedBadges.push('code-warrior');
                    }

                    return {
                        categories: newCategories,
                        userProgress: {
                            ...state.userProgress,
                            xp: newXP,
                            level: newLevel,
                            badges: earnedBadges
                        }
                    };
                });
            },

            updateLearningTime: (minutes) => {
                set((state) => ({
                    userProgress: {
                        ...state.userProgress,
                        minutesLearnedToday: state.userProgress.minutesLearnedToday + minutes
                    }
                }));
            },

            addXP: (amount) => {
                set((state) => ({
                    userProgress: {
                        ...state.userProgress,
                        xp: state.userProgress.xp + amount
                    }
                }));
            },

            cacheLesson: (topicId, content, videoId) => {
                set((state) => ({
                    lessonCache: {
                        ...state.lessonCache,
                        [topicId]: {
                            topicId,
                            markdown: content,
                            videoId,
                            generatedAt: Date.now()
                        }
                    }
                }));
            },

            clearLessonCache: (topicId) => {
                set((state) => {
                    if (topicId) {
                        // Clear specific lesson
                        const { [topicId]: _, ...rest } = state.lessonCache;
                        return { lessonCache: rest };
                    } else {
                        // Clear all lessons
                        return { lessonCache: {} };
                    }
                });
            },

            saveNote: (topicId, content) => {
                set((state) => ({
                    notes: {
                        ...state.notes,
                        [topicId]: {
                            id: crypto.randomUUID(),
                            topicId,
                            content,
                            createdAt: Date.now()
                        }
                    }
                }));
            },

            loadFromCloud: async (uid: string) => {
                try {
                    const { doc, getDoc } = await import("firebase/firestore");
                    const { db } = await import("@/lib/firebase");

                    const docRef = doc(db, "users", uid);
                    const docSnap = await getDoc(docRef);

                    if (docSnap.exists()) {
                        const data = docSnap.data();
                        set({
                            categories: data.categories || [],
                            userProgress: data.userProgress || initialUserProgress,
                            lessonCache: data.lessonCache || {},
                            notes: data.notes || {}
                        });
                    } else {
                        // Keep defaults for new users
                        set({
                            categories: [],
                            userProgress: initialUserProgress,
                            lessonCache: {},
                            notes: {}
                        });
                    }
                } catch (error) {
                    console.error("Failed to load from cloud:", error);
                }
            },

            syncToCloud: async () => {
                const { user, categories, userProgress, lessonCache, notes, videoFeedback, learningPlaylists, languagePreference } = get();
                if (!user) return;

                try {
                    const { doc, setDoc } = await import("firebase/firestore");
                    const { db } = await import("@/lib/firebase");

                    await setDoc(doc(db, "users", user.uid), {
                        categories,
                        userProgress,
                        lessonCache,
                        notes,
                        videoFeedback,
                        learningPlaylists,
                        languagePreference,
                        lastUpdated: Date.now()
                    }, { merge: true });
                } catch (error) {
                    console.error("Failed to sync to cloud:", error);
                }
            },

            // Enhancement actions implementation
            addVideoFeedback: (feedback) => {
                set((state) => ({
                    videoFeedback: {
                        ...state.videoFeedback,
                        [feedback.videoId]: feedback
                    }
                }));
            },

            createPlaylist: (playlist) => {
                set((state) => ({
                    learningPlaylists: [...state.learningPlaylists, playlist]
                }));
            },

            updatePlaylistProgress: (playlistId, videoId, completed) => {
                set((state) => ({
                    learningPlaylists: state.learningPlaylists.map(playlist => {
                        if (playlist.id !== playlistId) return playlist;

                        const updatedVideos = playlist.videos.map(video =>
                            video.videoId === videoId ? { ...video, isCompleted: completed } : video
                        );

                        const completedCount = updatedVideos.filter(v => v.isCompleted).length;

                        return {
                            ...playlist,
                            videos: updatedVideos,
                            completedVideos: completedCount
                        };
                    })
                }));
            },

            setLanguagePreference: (preference) => {
                set((state) => ({
                    languagePreference: { ...state.languagePreference, ...preference }
                }));
            }
        }),
        {
            name: 'learning-app-storage',
            storage: createJSONStorage(() => localStorage),
        }
    )
);
