
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Category, UserProgress, Badge, LessonContent, Note, VideoFeedback, LearningPlaylist, LanguagePreference } from '../types';
import { generateTopicsForLevel, getDailyQuote } from '@/lib/ai-service';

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
        provider: 'openai' | 'groq' | 'huggingface' | 'gemini';
        apiKey: string; // @deprecated - kept for backward compatibility
        openaiApiKey?: string;
        groqApiKey?: string;
        huggingfaceApiKey?: string;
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
    setupCompanionProvider: 'openai' | 'youtube' | null;
    hasGreeted: boolean;
    dailyQuote: {
        text: string;
        date: string;
    };

    setTheme: (theme: 'light' | 'dark') => void;
    setLayoutConfig: (config: LayoutConfig) => void;
    setAISettings: (settings: Partial<AppState['aiSettings']>) => void;
    setActiveCategory: (id: string | null) => void;
    setActiveTopic: (id: string | null) => void;
    setDailyGoal: (minutes: number) => void;
    setHasGreeted: (value: boolean) => void;
    refreshDailyQuote: () => Promise<void>;

    // Enhancement actions
    addVideoFeedback: (feedback: VideoFeedback) => void;
    createPlaylist: (playlist: LearningPlaylist) => void;
    updatePlaylistProgress: (playlistId: string, videoId: string, completed: boolean) => void;
    setLanguagePreference: (preference: Partial<LanguagePreference>) => void;
    openSetupCompanion: (provider?: 'openai' | 'youtube') => void;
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
    clearQuickNotes: () => void;
    upgradeCategory: (categoryId: string) => Promise<void>;


    loadFromCloud: (uid: string) => Promise<void>;
    syncToCloud: () => Promise<void>;
}

export type LayoutMode = 'grid' | 'stack' | 'minimal' | 'dense';
export type LayoutTheme = 'default' | 'educational' | 'hacker' | 'sunset' | 'minimalist';
export type WidgetType = 'welcome' | 'courses' | 'daily_goal' | 'badges' | 'actions' | 'quick_note' | 'mind_map' | 'motivation' | 'my_learnings';

export interface LayoutConfig {
    mode: LayoutMode;
    theme: LayoutTheme;
    widgets: WidgetType[];
}

export const DEFAULT_LAYOUT: LayoutConfig = {
    mode: 'grid',
    theme: 'default',
    widgets: ['welcome', 'quick_note', 'my_learnings', 'mind_map', 'courses', 'daily_goal', 'badges', 'motivation']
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
            hasGreeted: false,
            dailyQuote: {
                text: "Consistency is the compound interest of self-improvement.",
                date: ""
            },

            setTheme: (theme) => set({ theme }),
            setLayoutConfig: (config) => set({ layoutConfig: config }),
            setAISettings: (settings) => set((state) => ({
                aiSettings: { ...state.aiSettings, ...settings }
            })),
            setActiveCategory: (id) => set({ activeCategory: id }),
            setActiveTopic: (id) => set({ activeTopic: id }),
            setHasGreeted: (value) => set({ hasGreeted: value }),
            refreshDailyQuote: async () => {
                const today = new Date().toISOString().split('T')[0];
                const { dailyQuote } = get();

                if (dailyQuote.date !== today) {
                    try {
                        const newQuote = await getDailyQuote();
                        set({ dailyQuote: { text: newQuote, date: today } });
                    } catch (error: any) {
                        if (error.message.includes('429')) {
                            console.warn('🚦 OpenAI Rate Limit hit. Attempting rapid fallback...');
                        }
                        console.warn(`⚠️ Attempt failed:`, error.message);
                    }
                }
            },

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
                    createdAt: timestamp,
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

            clearQuickNotes: () => {
                set((state) => ({
                    categories: state.categories.map(c =>
                        c.id === 'quick-notes-category'
                            ? { ...c, topics: [] }
                            : c
                    )
                }));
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
                    const stampedTopics = newTopics.map((t: any) => ({
                        ...t,
                        id: t.id || crypto.randomUUID(),
                        createdAt: Date.now()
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

            setDailyGoal: (minutes) => set((state) => ({
                userProgress: {
                    ...state.userProgress,
                    dailyGoalMinutes: minutes
                }
            })),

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
                            videoId: videoId || null,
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

                    // Sanitize data for Firestore (replaces undefined with null and cleans objects)
                    // Sanitize logic to handle undefined and nested arrays (Firestore limitation)
                    const sanitize = (obj: any): any => {
                        try {
                            const str = JSON.stringify(obj, (_, value) => {
                                if (value === undefined) return null;
                                return value;
                            });
                            const parsed = JSON.parse(str);

                            // Recursive function to flatten nested arrays if needed, or just rely on JSON.parse behavior
                            // Firestore doesn't like [[1,2], [3,4]]. Arrays of objects are fine.
                            // We will walk the object to verify no direct nested arrays exist.
                            const walk = (o: any): any => {
                                if (Array.isArray(o)) {
                                    return o.map((item: any) => {
                                        if (Array.isArray(item)) {
                                            // Found nested array -> stringify it to save as string
                                            return JSON.stringify(item);
                                        }
                                        if (typeof item === 'object' && item !== null) return walk(item);
                                        return item;
                                    });
                                }
                                if (typeof o === 'object' && o !== null) {
                                    for (const key in o) {
                                        o[key] = walk(o[key]);
                                    }
                                }
                                return o;
                            };
                            return walk(parsed);
                        } catch (e) {
                            console.error("Sanitization error:", e);
                            return obj;
                        }
                    };

                    await setDoc(doc(db, "users", user.uid), {
                        categories: sanitize(categories),
                        userProgress: sanitize(userProgress),
                        lessonCache: sanitize(lessonCache),
                        notes: sanitize(notes),
                        videoFeedback: sanitize(videoFeedback),
                        learningPlaylists: sanitize(learningPlaylists),
                        languagePreference: sanitize(languagePreference),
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
            version: 7, // Increment version to force potential migration if needed
            migrate: (persistedState: any, _version: number) => {
                let state = persistedState as AppState;
                /* MIGRATION LOGIC REPLACEMENT:
                   To fully respect the user's sketch, we will FORCE the new layout order
                   regardless of previous state for the 'default' theme.
                */
                const targetOrder = ['welcome', 'quick_note', 'mind_map', 'my_learnings', 'courses', 'daily_goal', 'badges', 'motivation'];

                let newLayout = state.layoutConfig || DEFAULT_LAYOUT;

                // If using default theme, enforce the new structure
                if (newLayout.theme === 'default') {
                    newLayout = {
                        ...newLayout,
                        widgets: targetOrder as WidgetType[]
                    };
                }

                return {
                    ...state,
                    layoutConfig: newLayout,
                    // Ensure AI settings consistency
                    aiSettings: state.aiSettings || { provider: 'huggingface', apiKey: '', model: 'mistralai/Mistral-7B-Instruct-v0.2' }
                };
            },
            onRehydrateStorage: () => (state) => {
                // Ensure Layout Consistency on Load
                if (state && state.layoutConfig && state.layoutConfig.theme === 'default') {
                    // Double check: if explicit user widgets differ significantly, we still might want to 'fix' them
                    // based on the sketch request. To be safe/aggressive for the user request:
                    const desiredWidgets = ['welcome', 'quick_note', 'mind_map', 'my_learnings', 'courses', 'daily_goal', 'badges', 'motivation'];

                    // Simple check: if JSON.stringify matches, do nothing.
                    // If not, and we missing key items, RESET to desired.
                    const currentWidgets = state.layoutConfig.widgets;
                    const missingKeyWidgets = !currentWidgets.includes('my_learnings') || !currentWidgets.includes('mind_map');

                    if (missingKeyWidgets) {
                        state.setLayoutConfig({
                            ...state.layoutConfig,
                            widgets: desiredWidgets as WidgetType[]
                        });
                    }
                }
            }
        }
    )
);
