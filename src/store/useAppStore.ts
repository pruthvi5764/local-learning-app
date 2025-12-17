
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Category, UserProgress, Badge, LessonContent, Note, VideoFeedback, LearningPlaylist, LanguagePreference } from '../types';
import { generateTopicsForLevel } from '@/lib/ai-service';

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
        provider: 'openai' | 'groq' | 'gemini' | 'google';
        apiKey: string; // @deprecated - kept for backward compatibility
        openaiApiKey?: string;
        groqApiKey?: string;
        geminiApiKey?: string;
        model: string;
        baseUrl?: string;
        youtubeApiKey?: string;
    };

    // Enhancement states
    videoFeedback: Record<string, VideoFeedback>; // videoId -> feedback
    learningPlaylists: LearningPlaylist[];
    languagePreference: LanguagePreference;
    layoutConfig: LayoutConfig;
    isSetupCompanionOpen: boolean;
    setupCompanionProvider: 'groq' | 'openai' | 'youtube' | null;

    setTheme: (theme: 'light' | 'dark') => void;
    setLayoutConfig: (config: LayoutConfig) => void;
    setAISettings: (settings: Partial<AppState['aiSettings']>) => void;
    setActiveCategory: (id: string | null) => void;
    setActiveTopic: (id: string | null) => void;

    // Enhancement actions
    addVideoFeedback: (feedback: VideoFeedback) => void;
    createPlaylist: (playlist: LearningPlaylist) => void;
    updatePlaylistProgress: (playlistId: string, videoId: string, completed: boolean) => void;
    setLanguagePreference: (preference: Partial<LanguagePreference>) => void;
    openSetupCompanion: (provider?: 'groq' | 'openai' | 'youtube') => void;
    closeSetupCompanion: () => void;

    addCategory: (category: Category) => void;
    removeCategory: (categoryId: string) => void;
    markSubTopicCompleted: (categoryId: string, topicId: string, subTopicId: string) => void;
    updateLearningTime: (minutes: number) => void;
    addXP: (amount: number) => void;
    cacheLesson: (topicId: string, content: string, videoId?: string) => void;
    clearLessonCache: (topicId?: string) => void;
    saveNote: (topicId: string, content: string) => void;
    logTime: (categoryId: string, topicId: string, subTopicId: string, minutes: number) => void;
    createQuickNote: (topic: string) => { categoryId: string, topicId: string, subTopicId: string };
    upgradeCategory: (categoryId: string) => Promise<void>;


    loadFromCloud: (uid: string) => Promise<void>;
    syncToCloud: () => Promise<void>;
}

export type LayoutMode = 'grid' | 'stack' | 'minimal' | 'dense';
export type LayoutTheme = 'default' | 'educational' | 'hacker' | 'sunset' | 'minimalist';
export type WidgetType = 'welcome' | 'courses' | 'daily_goal' | 'badges' | 'actions' | 'quick_note' | 'mind_map';

export interface LayoutConfig {
    mode: LayoutMode;
    theme: LayoutTheme;
    widgets: WidgetType[];
}

export const DEFAULT_LAYOUT: LayoutConfig = {
    mode: 'grid',
    theme: 'default',
    widgets: ['welcome', 'quick_note', 'mind_map', 'courses', 'daily_goal', 'badges']
};

export const EDUCATIONAL_LAYOUT: LayoutConfig = {
    mode: 'stack',
    theme: 'educational',
    widgets: ['daily_goal', 'quick_note', 'mind_map', 'courses', 'welcome']
};

export const HACKER_LAYOUT: LayoutConfig = {
    mode: 'grid',
    theme: 'hacker',
    widgets: ['welcome', 'badges', 'daily_goal', 'courses', 'mind_map']
};

export const MINIMALIST_LAYOUT: LayoutConfig = {
    mode: 'minimal',
    theme: 'minimalist',
    widgets: ['welcome', 'quick_note', 'mind_map', 'courses']
};

export const FUTURISTIC_LAYOUT: LayoutConfig = {
    mode: 'grid',
    theme: 'hacker',
    widgets: ['welcome', 'badges', 'daily_goal', 'courses']
};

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
            layoutConfig: DEFAULT_LAYOUT,
            aiSettings: {
                provider: 'openai', // Default preference
                apiKey: '',
                openaiApiKey: '',
                groqApiKey: '',
                model: 'gpt-4o-mini',
            },

            // Enhancement initial states
            videoFeedback: {},
            learningPlaylists: [],
            languagePreference: {
                primary: 'en',
                fallback: ['en'],
                subtitlesAcceptable: true,
            },
            isSetupCompanionOpen: false,
            setupCompanionProvider: null,

            setTheme: (theme) => set({ theme }),
            setLayoutConfig: (config) => set({ layoutConfig: config }),
            setAISettings: (settings) => set((state) => ({
                aiSettings: { ...state.aiSettings, ...settings }
            })),
            setActiveCategory: (id) => set({ activeCategory: id }),
            setActiveTopic: (id) => set({ activeTopic: id }),

            addCategory: (category: Category) => set((state) => ({ categories: [...state.categories, category] })),

            removeCategory: (categoryId: string) => set((state) => ({
                categories: state.categories.filter((c) => c.id !== categoryId)
            })),

            markSubTopicCompleted: (categoryId, topicId, subTopicId) => {
                set((state) => {
                    const newCategories = state.categories.map((category) => {
                        if (category.id !== categoryId) return category;

                        const newTopics = category.topics.map((topic) => {
                            if (topic.id !== topicId) return topic;

                            const newSubtopics = topic.subtopics.map((sub) =>
                                sub.id === subTopicId ? { ...sub, isCompleted: true, completedAt: Date.now() } : sub
                            );

                            // --- DYNAMIC QUIZ INJECTION LOGIC ---
                            const contentSubtopics = newSubtopics.filter(s => s.type !== 'quiz');
                            const allContentCompleted = contentSubtopics.every(s => s.isCompleted);
                            const hasQuiz = newSubtopics.some(s => s.type === 'quiz');

                            if (allContentCompleted && !hasQuiz) {
                                // Inject Module Mastery Quiz
                                console.log("🚀 Injecting Module Mastery Quiz!");
                                newSubtopics.push({
                                    id: `quiz-module-${topic.id}-${Date.now()}`,
                                    title: "Module Mastery Quiz",
                                    isCompleted: false,
                                    type: 'quiz',
                                    estimatedMinutes: 30,
                                    description: "Dynamically generated mastery check."
                                });
                            }

                            // Calculate Topic Progress
                            const completedCount = newSubtopics.filter((s) => s.isCompleted).length;
                            const progress = Math.round((completedCount / newSubtopics.length) * 100);

                            return { ...topic, subtopics: newSubtopics, progress };
                        });

                        // --- GRAND EXAM INJECTION LOGIC ---
                        const allModulesCompleted = newTopics.every(t => t.progress === 100);
                        const hasGrandExam = newTopics.some(t => t.id === 'grand-exam-module');

                        if (allModulesCompleted && !hasGrandExam) {
                            console.log("🏆 Injecting Grand Final Exam!");
                            newTopics.push({
                                id: "grand-exam-module",
                                title: "Grand Final Architecture",
                                description: "The final test of your knowledge.",
                                estimatedTime: "1 day",
                                prerequisites: ["All previous modules"],
                                progress: 0,
                                subtopics: [
                                    {
                                        id: "grand-exam-id",
                                        title: "Grand Mastery Exam",
                                        isCompleted: false,
                                        type: "quiz",
                                        estimatedMinutes: 60,
                                        description: "Comprehensive exam covering the entire course."
                                    }
                                ]
                            });
                        }

                        // Calculate Category Progress
                        const totalTopicProgress = newTopics.reduce((acc, t) => acc + t.progress, 0);
                        const totalProgress = Math.round(totalTopicProgress / newTopics.length);

                        return { ...category, topics: newTopics, totalProgress };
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

            logTime: (categoryId, topicId, subTopicId, minutes) => {
                set((state) => {
                    const newCategories = state.categories.map((category) => {
                        if (category.id !== categoryId) return category;

                        // let categoryTimeAdded = false; // Removed unused
                        const newTopics = category.topics.map((topic) => {
                            if (topic.id !== topicId) return topic;

                            const newSubtopics = topic.subtopics.map((sub) =>
                                sub.id === subTopicId
                                    ? { ...sub, timeSpent: (sub.timeSpent || 0) + minutes }
                                    : sub
                            );

                            return {
                                ...topic,
                                subtopics: newSubtopics,
                                totalTimeSpent: (topic.totalTimeSpent || 0) + minutes
                            };
                        });

                        return {
                            ...category,
                            topics: newTopics,
                            totalTimeSpent: (category.totalTimeSpent || 0) + minutes
                        };
                    });

                    // Also update global user stats
                    return {
                        categories: newCategories,
                        userProgress: {
                            ...state.userProgress,
                            minutesLearnedToday: state.userProgress.minutesLearnedToday + minutes
                        }
                    };
                });
            },

            createQuickNote: (topicInput) => {
                const state = get();
                const quickNotesId = "quick-notes-category";

                let category = state.categories.find(c => c.id === quickNotesId);
                let newCategories = [...state.categories];

                if (!category) {
                    category = {
                        id: quickNotesId,
                        title: "Quick Notes",
                        icon: "BookOpen",
                        totalProgress: 0,
                        topics: [],
                        motivationalQuote: "Capture your ideas quickly."
                    };
                    newCategories.push(category);
                }

                const timestamp = Date.now();
                const topicId = `quick-topic-${timestamp}`;
                const subTopicId = `quick-lesson-${timestamp}`;

                const newTopic: any = {
                    id: topicId,
                    title: topicInput,
                    description: "Quick AI generated notes",
                    progress: 0,
                    estimatedTime: "5 min",
                    subtopics: [
                        {
                            id: subTopicId,
                            title: "Notes",
                            type: 'explanation',
                            isCompleted: false,
                            estimatedMinutes: 5,
                            description: "AI Generated Notes"
                        }
                    ]
                };

                // Update category with new topic
                newCategories = newCategories.map(c => {
                    if (c.id === quickNotesId) {
                        return { ...c, topics: [newTopic, ...c.topics] };
                    }
                    return c;
                });

                // OPTIMIZATION: Pre-cache the lesson content to prevent heavy AI generation on load
                // This satisfies "reduce credits of ai" request
                const simpleContent = `# ${topicInput}\n\n## Quick Notes\n- [ ] Write your key takeaways here...\n- [ ] \n\n> "Simplicity is the ultimate sophistication."`;

                const currentCache = state.lessonCache || {};
                set({
                    categories: newCategories,
                    lessonCache: {
                        ...currentCache,
                        [subTopicId]: {
                            topicId: topicId,
                            markdown: simpleContent,
                            videoId: '',
                            generatedAt: Date.now()
                        }
                    }
                });

                return { categoryId: quickNotesId, topicId, subTopicId };
            },


            upgradeCategory: async (categoryId) => {
                const state = get();
                const category = state.categories.find(c => c.id === categoryId);
                if (!category) return;

                const currentLevel = category.level || 'beginner';
                let nextLevel: 'intermediate' | 'advanced';

                if (currentLevel === 'beginner') nextLevel = 'intermediate';
                else if (currentLevel === 'intermediate') nextLevel = 'advanced';
                else return; // Already advanced

                console.log(`🚀 Upgrading category ${category.title} to ${nextLevel}`);

                try {
                    const newTopics = await generateTopicsForLevel(category.title, nextLevel);

                    // Assign unique IDs to avoid collision
                    const stampedTopics = newTopics.map(t => ({
                        ...t,
                        id: `${t.id}-${Date.now()}`
                    }));

                    set((state) => ({
                        categories: state.categories.map(c =>
                            c.id === categoryId
                                ? { ...c, topics: [...c.topics, ...stampedTopics], level: nextLevel }
                                : c
                        )
                    }));
                } catch (error) {
                    console.error("Failed to upgrade category:", error);
                }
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
            },
            openSetupCompanion: (provider) => set({ isSetupCompanionOpen: true, setupCompanionProvider: provider || null }),
            closeSetupCompanion: () => set({ isSetupCompanionOpen: false, setupCompanionProvider: null }),
        }),
        {
            name: 'learning-app-storage',
            storage: createJSONStorage(() => localStorage),
            version: 6,
            migrate: (persistedState: any, version: number) => {
                let state = persistedState as AppState;
                let newLayout = state.layoutConfig || DEFAULT_LAYOUT;

                // Migration for version < 5 (existing logic if any, but simplified here)
                if (version < 5) {
                    newLayout = DEFAULT_LAYOUT;
                }

                // Force migration from OpenAI to Groq if detected (due to CORS block)
                // This ensures existing users with 'openai' are switched to 'groq'
                let currentAiSettings = state.aiSettings || { provider: 'groq', apiKey: '', model: 'llama-3.1-70b-versatile' };
                if (currentAiSettings.provider === 'openai') {
                    currentAiSettings = { ...currentAiSettings, provider: 'groq', model: 'llama-3.1-70b-versatile' };
                }

                return {
                    ...state,
                    layoutConfig: newLayout,
                    aiSettings: currentAiSettings
                };
            },
            onRehydrateStorage: () => (state) => {
                // MIGRATION: Ensure 'quick_note' is in widgets if it's missing (for existing users)
                if (state && state.layoutConfig) {
                    let newWidgets = [...state.layoutConfig.widgets];
                    let changed = false;

                    // 1. Add quick_note if missing
                    if (!newWidgets.includes('quick_note')) {
                        const welcomeIdx = newWidgets.indexOf('welcome');
                        if (welcomeIdx !== -1) {
                            newWidgets.splice(welcomeIdx + 1, 0, 'quick_note');
                        } else {
                            newWidgets.unshift('quick_note');
                        }
                        changed = true;
                    }

                    // 2. Add mind_map if missing
                    if (!newWidgets.includes('mind_map')) {
                        const quickNoteIdx = newWidgets.indexOf('quick_note');
                        if (quickNoteIdx !== -1) {
                            newWidgets.splice(quickNoteIdx + 1, 0, 'mind_map');
                        } else {
                            newWidgets.push('mind_map');
                        }
                        changed = true;
                    }

                    if (changed) {
                        state.setLayoutConfig({ ...state.layoutConfig, widgets: newWidgets });
                    }
                }
            }
        }
    )
);

