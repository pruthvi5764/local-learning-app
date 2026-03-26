// Community Exam Types
// Defines data structures for community exam sharing and discovery

export interface CommunityExam {
    id: string;
    title: string;
    description: string;
    creatorId: string;
    creatorName: string;
    createdAt: number;

    // Exam details
    subject: string;
    tags: string[];
    difficulty: 'easy' | 'medium' | 'hard';
    estimatedDuration: number; // minutes
    questionCount: number;

    // Community features
    rating: number; // 0-5
    ratingCount: number;
    bookmarkCount: number;
    planCount: number; // How many users planned this exam

    // Exam data
    syllabusStructure?: any;
    analysisReport?: any;
    coachingPlan?: any;
    isPublic: boolean;
}

export interface ExamReview {
    id: string;
    examId: string;
    userId: string;
    userName: string;
    rating: number;
    comment: string;
    createdAt: number;
    helpfulCount: number; // Upvotes
}

export interface ExamFilters {
    subject?: string;
    difficulty?: 'easy' | 'medium' | 'hard';
    tags?: string[];
    minRating?: number;
    search?: string;
}

export type SortOption = 'popular' | 'recent' | 'rating' | 'planned';
