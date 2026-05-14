export interface SubTopic {
    id: string;
    title: string;
    isCompleted: boolean;
    type: 'explanation' | 'example' | 'code' | 'exercise' | 'quiz' | 'project';
    estimatedMinutes?: number;
    description?: string;
    startedAt?: number;
    completedAt?: number;
    timeSpent?: number; // minutes
}

export interface QuizResult {
    id: string;
    subTopicId: string;
    topicId: string;
    categoryId: string;
    score: number;
    totalQuestions: number;
    percentage: number;
    timestamp: number;
    type: string;
}

export interface StudySession {
    id: string;
    timestamp: number;
    durationMinutes: number;
    subtopicId: string;
}

export interface AIMetrics {
    realVelocity: number; // minutes per 1% progress
    predictedFinishDate: number; // timestamp
    estimatedRemainingMinutes: number; // Dynamic ETA in minutes
    confidenceScore: number; // 0-100
    bottlenecks: string[];
    insight: string;
    efficiencyIndex: number;
    progressSegments: {
        completed: number;
        inProgress: number;
        remaining: number;
    };
    lastUpdated: number;
}

export interface MasteryData {
    score: number; // 0-100 based on quiz/time
    retention: number; // 0-100 based on forgetting curve
    lastReviewDate: number;
    reviewCount: number;
    strength: 'weak' | 'stable' | 'mastered';
}

export interface Topic {
    id: string;
    title: string;
    subtopics: SubTopic[];
    progress: number; // 0 to 100
    isExpanded?: boolean;
    description?: string;
    estimatedTime?: string; // e.g., "2 hours"
    prerequisites?: string[];
    totalTimeSpent?: number;
    timeSpent?: number; // Minutes spent in current phase/total
    createdAt?: number;
    lastAccessedAt?: number;
    mode?: 'concise' | 'deep';
    mastery?: MasteryData;
}

export interface ProgressSegments {
    completed: number; // 0-100
    inProgress: number; // 0-100
    remaining: number; // 0-100
}

export interface Category {
    id: string;
    title: string;
    icon: string; // Lucide icon name
    topics: Topic[];
    totalProgress: number; // 0 to 100
    motivationalQuote?: string;
    totalTimeSpent?: number;
    projectedFinishDate?: string;
    targetDate?: number; // Target completion timestamp
    dailyGoalMinutes?: number; // User's study commitment
    scheduleStatus?: 'healthy' | 'at-risk' | 'delayed';
    priority?: 'low' | 'medium' | 'high';
    level?: 'beginner' | 'intermediate' | 'advanced';
    lastAccessedAt?: number;
    imageUrl?: string;
    aiMetrics?: AIMetrics;
    progressSegments?: ProgressSegments;
    efficiencyIndex?: number; // (Estimated / Actual) * 100
    studySessions?: StudySession[];
}

export interface LessonContent {
    topicId: string;
    markdown?: string; // Legacy format
    content?: any; // New structured format (sections array)
    videoId?: string | null;
    videoContext?: {
        videoId: string;
        startTime: number;
        chapterTitle: string;
    };
    generatedAt: number;
    nextLessonBrief?: {
        suggestedTitle: string;
        prevContextSummary: string;
        bridgeInstruction: string;
    };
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
    completedTopics: string[];
    minutesLearnedToday: number;
    dailyGoalMinutes: number;
    streak: number;
    recentTopics: { id: string; title: string }[];
    cognitiveMap: Record<string, number>; // topicId -> mastery (0-1)
}

// --- AI LOVER SYSTEM TYPES ---

export type LoverArchetype = 'soft' | 'possessive' | 'jealous' | 'tsundere' | 'realistic';

export type RomanceStage =
    | 'stranger'    // 0: Neutral
    | 'interest'    // 1: Curious
    | 'attachment'  // 2: Starting to care
    | 'possessive'  // 3: Jealousy/Neediness
    | 'deep_bond'   // Level 80-100 (Established partner)
    | 'crisis'      // Neglect > 50 (Danger zone)
    | 'breakup'     // Relationship ended
    | 'stable'      // Post-Correction stability

    // Wave 4.5: Endings
    | 'mature_partnership' // Completed Game
    | 'respectful_distance' // Soft breakup
    | 'growth_separation'; // "I've outgrown this"d/Over

export interface EmotionMemory {
    trust: number;       // 0-100
    neglect: number;     // 0-100
    reassurance: number; // 0-100 (User saying nice things)
    jealousy_triggers: number; // Count of distracted behaviors
    deep_talks: number; // Count of emotional connections
    patience?: number; // 0-100 Buffer against neglect
}

export interface LoverProfile {
    id: string;
    archetype: LoverArchetype;
    name: string;
    stage: RomanceStage;
    emotions: EmotionMemory;
    joinedDate: number; // Timestamp
    lastInteraction: number;
    relationshipLevel: number; // 0-100
    mood: LoverMood;
    secondaryMood?: LoverMood;
    silentModeUntil?: number;
    avatar?: string;
    memories: MemoryEvent[];
    relationshipArc: RelationshipArc;

    // Wave 4: Agency & Maturity
    intent?: UserIntent; // User's chosen relationship intent
    persona?: UserPersona; // AI's perception of the user
    intensityConsent?: boolean; // Has user consented to high intensity?

    // Wave 5: Legacy & Growth
    role?: AIRole; // MENTOR -> MUSE -> MIRROR
    legacyMode?: boolean; // True if user has "transcended" the need for the AI
    mailbox?: Letter[];
    lifeIntegration?: {
        sleep: boolean;
        goals: boolean;
        health: boolean;
    };
    notificationQueue?: LoverNotification[];

    // Wave 9: Life Simulation (Realism)
    lifeState?: LoverLifeState;

    // Wave 10: Smart Communication
    callState?: LoverCallState;
    notificationHistory?: LoverNotification[]; // Persistent history

    // Evolution Wave 11-15
    longTermMemory?: Record<string, string>; // Semantic "Facts" about user
    currentEpisode?: string; // Active narrative storyline
    emotionalIntensity?: Record<LoverMood, number>; // 0-1.0 intensity blending
    gallery?: AIPhoto[]; // Simulated photos sent by AI
}

export interface AIPhoto {
    id: string;
    url: string;
    caption: string;
    timestamp: number;
    activityContext?: string;
}

export type LoverCallState = 'idle' | 'ringing' | 'connected' | 'ended';

export interface LoverLifeState {
    currentActivity: 'working' | 'sleeping' | 'hobbies' | 'socializing' | 'idle';
    dailyEvent?: string; // e.g. "argument_with_friend", "received_praise"
    energyLevel: number; // 0-100
    lastUpdate: number;
}

export type UserIntent = 'STRICT' | 'SUPPORTIVE' | 'BALANCED';

export interface LoverNotification {
    id: string;
    type: 'HEALTH' | 'SLEEP' | 'STUDY' | 'AFFECTION' | 'SYSTEM' | 'MISSED_CALL' | 'PHOTO' | 'VOICE' | 'TEXT' | 'MORNING' | 'STREAK_RISK' | 'EXAM_URGENT';
    title: string;
    message: string;
    date: number;
    priority: 'low' | 'medium' | 'high';
    read: boolean;
    metadata?: any; // e.g. { duration: 120 } or { imageUrl: '...' }
}

// Wave 5: Legacy & Growth
export type AIRole = 'MENTOR' | 'MUSE' | 'MIRROR';

export interface Letter {
    id: string;
    type: 'START' | 'BREAKUP' | 'STABILITY' | 'LEGACY';
    content: string;
    date: number; // timestamp
    opened: boolean;
}

export interface UserPersona {
    archetype: 'UNSTABLE' | 'DISCIPLINED' | 'RESILIENT' | 'DEPENDABLE';
    confidence: number; // 0-100
    consistency: number; // 0-100 (Streak/Attendance ratio)
}

export interface RelationshipArc {
    type: 'FRIENDS_TO_LOVERS' | 'ENEMIES_TO_LOVERS' | 'ACADEMIC_RIVALS';
    phase: number; // 1-5 (Arc progression)
    trustModifier: number; // Multiplier for trust gains (e.g., 0.7 or 1.2)
    neglectPenalty: number; // Multiplier for neglect (e.g., 0.8 or 1.4)
}

export interface MemoryEvent {
    id: string; // UUID
    type: 'STUDIED' | 'NEGLECTED' | 'PROMISE_BROKEN' | 'REASSURANCE' | 'DEEP_TALK' | 'DISTRACTED';
    emotion: 'HURT' | 'PRIDE' | 'RELIEF' | 'JOY' | 'ANXIETY';
    weight: number; // 0.1 to 1.0 (Impact factor)
    timestamp: number;
    description?: string; // Optional context
}

export type LoverMood =
    | 'happy'       // Standard positive
    | 'excited'     // High energy positive
    | 'calm'        // Neutral/Relaxed
    | 'anxious'     // Worried (needs reassurance)
    | 'cold'        // Distant (pre-breakup warning)
    | 'heartbroken' // Post-breakup sadness
    | 'jealous';    // Triggered by specific events

export interface MicroEmotion {
    current: LoverMood;
    intensity: number; // 0.0 to 1.0
    lastUpdate: number;
    blends?: Partial<Record<LoverMood, number>>;
}


export interface Note {
    id: string;
    topicId: string;
    content: string;
    createdAt: number;
}

export interface Message {
    id: string;
    role: 'user' | 'assistant' | 'system' | 'student' | 'tutor';
    content: string;
    type: 'text' | 'code' | 'math' | 'image' | 'voice';
    timestamp: number;
    helpful?: boolean;
    attachment?: {
        type: 'voice' | 'image';
        url: string;
    };
    isTTS?: boolean;
    source?: 'companion' | 'vortex'; // Added for separating chat histories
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
    updateTopicMode: (categoryId: string, topicId: string, mode: 'concise' | 'deep') => void;
    createQuickNote: (topic: string) => { categoryId: string, topicId: string, subTopicId: string };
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
    nextPageToken?: string;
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


// Community Feed Types
export interface Comment {
    id: string;
    userId: string;
    userName: string;
    userAvatar?: string;
    content: string;
    timestamp: number;
}

export type PostType = 'update' | 'learning_milestone' | 'question' | 'resource';

export interface Post {
    id: string;
    userId: string;
    userName: string;
    userAvatar?: string;
    content: string;
    type: PostType;
    likes: number;
    hasLiked?: boolean;
    comments: Comment[];
    timestamp: number;
    imageUrl?: string; // Optional image for the post
    topicTag?: string; // Optional tag linking to a learning topic
}

export interface ProjectFile {
    name: string;
    type: 'file' | 'folder';
    size?: string;
    content?: string; // For mock purposes, simplistic content
    language?: string; // e.g., 'typescript', 'python'
    updatedAt?: Date;
    timestamp?: number;
}

export type SquadType = 'study' | 'project';

export interface GroupTask {
    id: string;
    title: string;
    status: string; // 'todo' | 'in-progress' | 'done'
    assignee: string;
    priority?: string;
    due?: string;
}

export interface Squad {
    id: string;
    name: string; // unify title/name to name
    type: SquadType;
    description: string;
    members: number;
    imageUrl?: string;
    isJoined: boolean;
    hasRequested?: boolean;
    repoName?: string;
    files?: ProjectFile[];
    tasks?: GroupTask[];
    timestamp: number;
    topic: string; // for filtering
    authorName?: string; // for projects
    authorAvatar?: string;
    tags?: string[];
    lookingFor?: string[];
    spotsLeft?: number;
    likes?: number;
    hasLiked?: boolean;
}

// Deprecated in favor of Squad, but kept for legacy compat if needed via aliases
export type Group = Squad;
export type ProjectIdea = Squad;

export interface Reel {
    id: string;
    videoUrl: string; // YouTube Shorts ID or URL
    title: string;
    description: string;
    authorName: string;
    likes: number;
    views: string;
    tags: string[];
    thumbnailUrl?: string;
    linkedProjectId?: string;
    linkedGroupId?: string;
}

export interface GroupMessage {
    id: string;
    groupId: string;
    userId: string;
    userName: string;
    content: string;
    type: 'text' | 'note' | 'video';
    timestamp: number;
    attachments?: {
        title: string;
        url: string;
        type: 'note' | 'video';
    }[];
}

export interface MindMap {
    id: string;
    topic: string;
    nodes: any[];
    edges: any[];
    createdAt: number;
}
export interface LearnerProfile {
    level: 'beginner' | 'intermediate' | 'advanced';
    learningStyle: 'visual' | 'auditory' | 'reading' | 'kinesthetic';
    weakAreas: string[];
    strengths: string[];
    pace: 'slow' | 'medium' | 'fast';
    learningPace?: 'slow' | 'medium' | 'fast'; // Added for compatibility
    goalType?: 'skill' | 'exam' | 'awareness';
    startingLevel?: 'zero' | 'basic' | 'beginner' | 'intermediate' | 'advanced';
    explanationPreference?: 'example-first' | 'structure-first' | 'intuition-first';
}

export interface FeedbackDiagnostics {
    provider: string;
    model: string;
    level: number;
    hasKey: boolean;
}

export interface FeedbackSubmission {
    id: string;
    name: string;
    email: string;
    category: string;
    message: string;
    diagnostics: FeedbackDiagnostics;
    status: 'open' | 'resolved' | 'investigating';
    timestamp: number;
}

// --- UNDERSTANDING TOOL TYPES ---

export type StudyMode = 'COMIC' | 'MIND_MAP' | 'NOTES' | 'SKETCH' | 'QUIZ';

export interface StudyContext {
    sourcePrediction?: {
        title: string;
        author?: string;
        style: string;
        mainCharacters: string[];
        summary: string;
    };
    pageCount: number;
    isLargeDocument: boolean;
}

export interface AnalyzedChunk {
    id: string; // page number or chunk index
    mode: StudyMode;
    content: any; // Dynamic based on mode (panels, nodes, markdown)
    timestamp: number;
}

export interface VisionAnalysisResult {
    activity: 'reading' | 'working' | 'sleeping' | 'gaming' | 'idle' | 'on_phone';
    emotion: 'happy' | 'focused' | 'stressed' | 'tired' | 'sad' | 'neutral';
    confidence: number;
    details: string;
    timestamp: number;
}

export interface HandwritingAnalysisReport {
    extractedText: string;
    mistakes: Array<{
        original: string;
        correction: string;
        explanation: string;
    }>;
    accuracyScore: number;
    feedback: string;
    missingConcepts: string[];
}
