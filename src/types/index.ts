export interface SubTopic {
    id: string;
    title: string;
    isCompleted: boolean;
    type: 'explanation' | 'example' | 'code' | 'exercise' | 'quiz';
}

export interface Topic {
    id: string;
    title: string;
    subtopics: SubTopic[];
    progress: number; // 0 to 100
    isExpanded?: boolean;
}

export interface Category {
    id: string;
    title: string;
    icon: string; // Lucide icon name
    topics: Topic[];
    totalProgress: number; // 0 to 100
}

export interface LessonContent {
    topicId: string;
    markdown: string;
    videoId?: string;
    generatedAt: number;
}

export interface Badge {
    id: string;
    name: string;
    description: string;
    icon: string; // Lucide icon name
    condition: string; // Description of how to earn
}

export interface UserProgress {
    xp: number;
    level: number;
    badges: string[];
    dailyGoalMinutes: number;
    minutesLearnedToday: number;
    streak: number;
    lastLoginDate: string;
}

export interface Note {
    id: string;
    topicId: string;
    content: string;
    createdAt: number;
}

export interface AppState {
    categories: Category[];
    userProgress: UserProgress;
    activeCategory: string | null;
    activeTopic: string | null;
    lessonCache: Record<string, LessonContent>;
    notes: Record<string, Note>; // topicId -> Note
    theme: 'light' | 'dark';

    // Actions
    setTheme: (theme: 'light' | 'dark') => void;
    setActiveCategory: (id: string | null) => void;
    setActiveTopic: (id: string | null) => void;
    markSubTopicCompleted: (categoryId: string, topicId: string, subTopicId: string) => void;
    updateLearningTime: (minutes: number) => void;
    addXP: (amount: number) => void;
    addCategory: (category: Category) => void;
    cacheLesson: (topicId: string, content: string) => void;
    saveNote: (topicId: string, content: string) => void;
}
