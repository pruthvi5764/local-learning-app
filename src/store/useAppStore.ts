
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Category, UserProgress, Badge, LessonContent, VideoFeedback, LearningPlaylist, LanguagePreference, QuizResult, FeedbackSubmission, LearnerProfile } from '../types';

import { generateTopicsForLevel, getDailyQuote } from '@/lib/ai-service';

export interface Note {
    id: string;
    topicId: string;
    content: string;
    createdAt: number;
}


export interface MindMap {
    id: string;
    topic: string; // The title/topic of the map
    nodes: any[];
    edges: any[];
    topicId?: string; // Optional: linked course topic ID
    data?: any; // Legacy or extra data
    createdAt: number;
    updatedAt?: number;
}

export interface User {
    uid: string;
    email: string | null;
    displayName: string | null;
    photoURL: string | null;
}

export interface Message {
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: number;
}

export interface AppState {
    user: User | null;
    setUser: (user: User | null) => void;

    // Dashboard Tour
    hasSeenDashboardTour: boolean;
    setHasSeenDashboardTour: (seen: boolean) => void;

    categories: Category[];
    userProgress: UserProgress;
    learnerProfile: LearnerProfile;
    activeCategory: string | null;
    activeTopic: string | null;
    isAssistantOpen: boolean;
    toggleAssistant: () => void;
    vortexChatHistory: Message[];
    addVortexMessage: (message: Message) => void;
    clearVortexChatHistory: () => void;
    lessonCache: Record<string, LessonContent>;
    videoNotesCache: Record<string, { notes: string; transcript: string; generatedAt: number }>;
    notes: Record<string, Note>;
    handwrittenNotes: Record<string, any>; // New: Persist handwritten notes
    mindMaps: Record<string, MindMap>; // New: Persist mind maps
    quizResults: QuizResult[]; // New: Store quiz attempts
    theme: 'light' | 'dark';
    aiSettings: {
        provider: 'openai' | 'groq' | 'gemini';
        apiKey: string; // @deprecated - kept for backward compatibility
        openaiApiKey?: string;
        groqApiKey?: string;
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
    mobileViewPreference: 'read' | 'watch';
    dailyQuote: {
        text: string;
        date: string;
    };

    setTheme: (theme: 'light' | 'dark') => void;
    setMobileViewPreference: (mode: 'read' | 'watch') => void;
    setLayoutConfig: (config: LayoutConfig) => void;
    setAISettings: (settings: Partial<AppState['aiSettings']>) => void;
    setActiveCategory: (id: string | null) => void;
    setActiveTopic: (id: string | null) => void;
    setDailyGoal: (minutes: number) => void;
    setLearnerProfile: (profile: LearnerProfile) => void;
    setHasGreeted: (value: boolean) => void;
    refreshDailyQuote: () => Promise<void>;
    updateTopicMode: (categoryId: string, topicId: string, mode: 'concise' | 'deep') => void;

    // Enhancement actions
    addVideoFeedback: (feedback: VideoFeedback) => void;
    createPlaylist: (playlist: LearningPlaylist) => void;
    updatePlaylistProgress: (playlistId: string, videoId: string, completed: boolean) => void;
    setLanguagePreference: (preference: Partial<LanguagePreference>) => void;
    openSetupCompanion: (provider?: 'openai' | 'youtube') => void;
    closeSetupCompanion: () => void;

    // Doubt Resolver State
    isDoubtResolverOpen: boolean;
    openDoubtResolver: () => void;
    closeDoubtResolver: () => void;

    addCategory: (category: Category) => void;
    removeCategory: (categoryId: string) => void;
    markSubTopicCompleted: (categoryId: string, topicId: string, subTopicId: string) => void;
    updateLearningTime: (minutes: number) => void;
    addXP: (amount: number) => void;
    saveNote: (topicId: string, content: string) => void;
    saveHandwrittenNote: (topicId: string, data: any) => void;
    saveMindMap: (mindMap: MindMap) => void;
    deleteMindMap: (id: string) => void;
    saveQuizResult: (result: QuizResult) => void; // New
    logTime: (categoryId: string, topicId: string, subTopicId: string, minutes: number) => void;
    createQuickNote: (topic: string, mode?: 'concise' | 'deep') => { categoryId: string, topicId: string, subTopicId: string };
    clearQuickNotes: () => void;
    upgradeCategory: (categoryId: string) => Promise<void>;
    cacheLesson: (key: string, content: LessonContent) => void;
    cacheVideoNotes: (videoId: string, notes: string, transcript: string) => void;
    clearLessonCache: (topicId?: string) => void;

    loadFromCloud: (user: User) => Promise<void>;
    syncToCloud: () => Promise<void>;

    // Feedback Store (Local)
    feedbackSubmissions: FeedbackSubmission[];
    addFeedback: (feedback: FeedbackSubmission) => void;
    resolveFeedback: (id: string) => void;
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
    completedTopics: [],
    minutesLearnedToday: 0,
    dailyGoalMinutes: 60,
    streak: 0,
    recentTopics: [],
    cognitiveMap: {}
};

export const useAppStore = create<AppState>()(
    persist(
        (set, get) => ({
            user: null,
            setUser: (user) => set({ user }),

            hasSeenDashboardTour: false,
            setHasSeenDashboardTour: (seen) => set({ hasSeenDashboardTour: seen }),

            categories: initialCategories,
            userProgress: {
                xp: 1250,
                level: 4,
                badges: [],
                completedTopics: [],
                minutesLearnedToday: 45,
                dailyGoalMinutes: 60,
                streak: 12,
                recentTopics: [],
                cognitiveMap: {}
            },
            learnerProfile: {
                level: 'beginner',
                learningStyle: 'reading',
                weakAreas: [],
                strengths: [],
                pace: 'medium',
                startingLevel: 'beginner',
                explanationPreference: 'intuition-first',
                learningPace: 'medium',
                goalType: 'awareness'
            },
            activeCategory: null,
            activeTopic: null,
            lessonCache: {},
            videoNotesCache: {},
            notes: {},
            handwrittenNotes: {}, // Initialize handwrittenNotes
            mindMaps: {}, // Initialize mindMaps
            quizResults: [], // Initialize quizResults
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
            mobileViewPreference: 'read',
            dailyQuote: {
                text: "Consistency is the compound interest of self-improvement.",
                date: ""
            },
            // Feedback Initial State
            feedbackSubmissions: [],

            setTheme: (theme) => set({ theme }),
            setMobileViewPreference: (mode) => set({ mobileViewPreference: mode }),
            setLayoutConfig: (config) => set({ layoutConfig: config }),
            setAISettings: (settings) => set((state) => ({
                aiSettings: { ...state.aiSettings, ...settings }
            })),

            isDoubtResolverOpen: false,
            openDoubtResolver: () => set({ isDoubtResolverOpen: true }),
            closeDoubtResolver: () => set({ isDoubtResolverOpen: false }),

            // Global Assistant State
            isAssistantOpen: false,
            toggleAssistant: () => set((state) => ({ isAssistantOpen: !state.isAssistantOpen })),

            // Persistent Vortex Chat History
            vortexChatHistory: [],
            addVortexMessage: (message) => set((state) => {
                const newHistory = [...state.vortexChatHistory, message];
                // Keep last 50 messages to prevent bloat
                if (newHistory.length > 50) {
                    return { vortexChatHistory: newHistory.slice(newHistory.length - 50) };
                }
                return { vortexChatHistory: newHistory };
            }),
            clearVortexChatHistory: () => set({ vortexChatHistory: [] }),

            setActiveCategory: (id) => set((state) => {
                if (!id) return { activeCategory: id };
                const now = Date.now();
                return {
                    activeCategory: id,
                    categories: state.categories.map(cat =>
                        cat.id === id ? { ...cat, lastAccessedAt: now } : cat
                    )
                };
            }),
            setActiveTopic: (id) => set((state) => {
                if (!id) return { activeTopic: id };
                const now = Date.now();
                let topicTitle = "";
                const newCategories = state.categories.map(cat => {
                    const topicIndex = cat.topics.findIndex(t => t.id === id);
                    if (topicIndex === -1) return cat;
                    topicTitle = cat.topics[topicIndex].title;
                    return {
                        ...cat,
                        lastAccessedAt: now,
                        topics: cat.topics.map(t =>
                            t.id === id ? { ...t, lastAccessedAt: now } : t
                        )
                    };
                });

                let newRecent = [...state.userProgress.recentTopics];
                if (topicTitle) {
                    newRecent = [{ id, title: topicTitle }, ...newRecent.filter(t => t.id !== id)].slice(0, 5);
                }

                return {
                    activeTopic: id,
                    categories: newCategories,
                    userProgress: { ...state.userProgress, recentTopics: newRecent }
                };
            }),
            setLearnerProfile: (profile) => set({ learnerProfile: profile }),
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
                        console.warn(`⚠️ Attempt failed: `, error.message);
                    }
                }
            },

            addCategory: (category: Category) => set((state) => ({ categories: [...state.categories, category] })),

            removeCategory: (categoryId: string) => set((state) => ({
                categories: state.categories.filter((c) => c.id !== categoryId)
            })),

            updateTopicMode: (categoryId, topicId, mode) => {
                set((state) => ({
                    categories: state.categories.map((category) => {
                        if (category.id !== categoryId) return category;
                        return {
                            ...category,
                            topics: category.topics.map((topic) =>
                                topic.id === topicId
                                    ? { ...topic, mode: mode }
                                    : topic
                            )
                        };
                    })
                }));
            },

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
                                    id: `quiz - module - ${topic.id} -${Date.now()} `,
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

                            return { ...topic, subtopics: newSubtopics, progress, lastAccessedAt: Date.now() };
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

                        return { ...category, topics: newTopics, totalProgress, lastAccessedAt: Date.now() };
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
                                totalTimeSpent: (topic.totalTimeSpent || 0) + minutes,
                                lastAccessedAt: Date.now()
                            };
                        });

                        return {
                            ...category,
                            topics: newTopics,
                            totalTimeSpent: (category.totalTimeSpent || 0) + minutes,
                            lastAccessedAt: Date.now()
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

            createQuickNote: (topicInput, mode = 'concise') => {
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
                    estimatedTime: mode === 'deep' ? "20 min" : "5 min",
                    createdAt: timestamp,
                    mode: mode, // Store the mode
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

                set({
                    categories: newCategories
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

                console.log(`🚀 Upgrading category ${category.title} to ${nextLevel} `);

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

            saveQuizResult: (result) => set((state) => {
                const currentMastery = state.userProgress.cognitiveMap[result.topicId] || 0.5;
                // Weighted moving average: 70% current mastery, 30% new result (percentage/100)
                const performance = result.percentage / 100;
                const newMastery = (currentMastery * 0.7) + (performance * 0.3);

                return {
                    quizResults: [result, ...state.quizResults].slice(0, 100), // Keep last 100
                    userProgress: {
                        ...state.userProgress,
                        cognitiveMap: {
                            ...state.userProgress.cognitiveMap,
                            [result.topicId]: Math.min(1, Math.max(0, newMastery))
                        }
                    }
                };
            }),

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

            cacheLesson: (topicId: string, content: any) => {
                set((state) => ({
                    lessonCache: {
                        ...state.lessonCache,
                        [topicId]: { ...content, topicId, generatedAt: Date.now() }
                    }
                }));
            },

            cacheVideoNotes: (videoId: string, notes: string, transcript: string) => {
                set((state) => ({
                    videoNotesCache: {
                        ...state.videoNotesCache,
                        [videoId]: { notes, transcript, generatedAt: Date.now() }
                    }
                }));
            },

            clearLessonCache: (topicId: string) => {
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

            saveHandwrittenNote: (topicId, data) => {
                set((state) => ({
                    handwrittenNotes: {
                        ...state.handwrittenNotes,
                        [topicId]: data
                    }
                }));
            },

            saveMindMap: (mindMap) => {
                set((state) => ({
                    mindMaps: {
                        ...state.mindMaps,
                        [mindMap.id]: mindMap
                    }
                }));
            },

            deleteMindMap: (id) => {
                set((state) => {
                    const { [id]: _, ...rest } = state.mindMaps;
                    return { mindMaps: rest };
                });
            },


            loadFromCloud: async (user: User) => {
                if (!user.email) {
                    console.warn("☁️ Cloud sync skipped: No email associated with user.");
                    return;
                }
                const persistenceKey = user.email; // Strict Email Only
                console.log(`☁️ Loading cloud data for: ${persistenceKey}`);

                try {
                    const { doc, getDoc } = await import("firebase/firestore");
                    const { db } = await import("@/lib/firebase");

                    const docRef = doc(db, "users", persistenceKey);
                    const docSnap = await getDoc(docRef);

                    if (docSnap.exists()) {
                        const data = docSnap.data();
                        set({
                            categories: data.categories || [],
                            userProgress: data.userProgress || initialUserProgress,
                            lessonCache: data.lessonCache || {},
                            videoNotesCache: data.videoNotesCache || {},
                            notes: data.notes || {},
                            handwrittenNotes: data.handwrittenNotes || {},
                            mindMaps: data.savedMindMaps || data.mindMaps || {}
                        });
                    } else {
                        // Keep defaults for new users
                        set({
                            categories: [],
                            userProgress: initialUserProgress,
                            lessonCache: {},
                            notes: {},
                            handwrittenNotes: {},
                            mindMaps: {}
                        });
                    }
                } catch (error) {
                    console.error("Failed to load from cloud:", error);
                }
            },

            // Sanitize data for Firestore (replaces undefined with null and cleans objects)
            syncToCloud: async () => {
                const { user, categories, userProgress, lessonCache, notes, handwrittenNotes, mindMaps, videoFeedback, learningPlaylists, languagePreference } = get();
                if (!user || !user.email) { // Strict Email Check
                    if (user && !user.email) console.warn("☁️ Cloud sync skipped: No email found.");
                    return;
                }

                const persistenceKey = user.email; // Strict Email Only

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

                    await setDoc(doc(db, "users", persistenceKey), {
                        email: user.email, // Store email for reference
                        // uid removed as requested
                        categories: sanitize(categories),
                        userProgress: sanitize(userProgress),
                        lessonCache: sanitize(lessonCache),
                        notes: sanitize(notes),
                        handwrittenNotes: sanitize(handwrittenNotes),
                        savedMindMaps: sanitize(mindMaps), // Map to savedMindMaps for backward compatibility if needed, or just mindMaps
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


            // Feedback Actions
            addFeedback: (feedback) => set((state) => ({
                feedbackSubmissions: [feedback, ...state.feedbackSubmissions]
            })),
            resolveFeedback: (id) => set((state) => ({
                feedbackSubmissions: state.feedbackSubmissions.map(f =>
                    f.id === id ? { ...f, status: 'resolved' } : f
                )
            })),
        }),
        {
            name: 'learning-app-storage',
            storage: createJSONStorage(() => localStorage),
            version: 7,
            migrate: (persistedState: any, _version: number) => {
                let state = persistedState as AppState;
                const targetOrder = ['welcome', 'quick_note', 'mind_map', 'my_learnings', 'courses', 'daily_goal', 'badges', 'motivation'];

                let newLayout = state.layoutConfig || DEFAULT_LAYOUT;

                if (newLayout.theme === 'default') {
                    newLayout = {
                        ...newLayout,
                        mode: 'grid',
                        widgets: targetOrder as WidgetType[]
                    };
                }

                return {
                    ...state,
                    layoutConfig: newLayout,
                    mindMaps: state.mindMaps || {},
                    quizResults: state.quizResults || [],
                    videoFeedback: state.videoFeedback || {},
                    learningPlaylists: state.learningPlaylists || [],
                    languagePreference: state.languagePreference || { language: 'en', proficiency: 'intermediate' },
                    vortexChatHistory: state.vortexChatHistory || [] // Ensure vortexChatHistory exists check
                };
            },
            onRehydrateStorage: (state) => {
                return (state, error) => {
                    if (error) {
                        console.error('An error happened during hydration', error);
                    }
                };
            }
        }
    )
);
