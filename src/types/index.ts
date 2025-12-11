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

// YouTube AI Service Types
export interface YouTubeVideo {
    id: string;
    title: string;
    description: string;
    channelTitle: string;
    channelId: string;
    thumbnailUrl: string;
    publishedAt: string;
    viewCount?: number;
    likeCount?: number;
    duration?: string;
    relevanceScore?: number;
}

export interface VideoSearchResult {
    videos: YouTubeVideo[];
    source: 'api' | 'ai' | 'fallback';
    query: string;
}

// Enhancement 1: Video Transcript Analysis
export interface VideoTranscript {
    videoId: string;
    language: string;
    text: string;
    segments: TranscriptSegment[];
    relevanceScore?: number;
    fetchedAt: number;
}

export interface TranscriptSegment {
    text: string;
    start: number; // seconds
    duration: number; // seconds
}

// Enhancement 2: User Feedback System
export interface VideoFeedback {
    videoId: string;
    rating: number; // 1-5 stars
    completed: boolean;
    watchTime: number; // seconds watched
    helpful: boolean;
    timestamp: number;
    topicId?: string;
}

// Enhancement 3: Playlist Generation
export interface LearningPlaylist {
    id: string;
    topic: string;
    videos: PlaylistVideo[];
    totalDuration: number; // total minutes
    difficulty: 'beginner' | 'intermediate' | 'advanced';
    createdAt: number;
    completedVideos: number;
}

export interface PlaylistVideo {
    videoId: string;
    order: number;
    title: string;
    duration: number; // minutes
    difficulty: 'beginner' | 'intermediate' | 'advanced';
    isCompleted: boolean;
}

// Enhancement 4: Multi-Language Support
export interface LanguagePreference {
    primary: string; // ISO 639-1 code (e.g., 'en', 'es', 'fr')
    fallback: string[];
    subtitlesAcceptable: boolean;
}

export interface VideoLanguageInfo {
    videoId: string;
    audioLanguage: string;
    subtitleLanguages: string[];
    detectedAt: number;
}

// Enhancement 5: Video Quality Assessment
export interface VideoQuality {
    videoId: string;
    audioScore: number; // 0-100
    visualScore: number; // 0-100
    productionScore: number; // 0-100
    overallScore: number; // 0-100
    resolution: string; // e.g., '1080p', '720p'
    assessedAt: number;
}

// Video Progress Tracking
export interface VideoProgress {
    videoId: string;
    currentTime: number; // seconds
    duration: number; // seconds
    percentage: number; // 0-100
    lastWatched: number; // timestamp
    completed: boolean;
}

