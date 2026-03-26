// Community Exam Browser Component
// Browse, search, and filter community-shared exams

import { useState, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
    Search,
    Star,
    BookmarkPlus,
    Bookmark,
    Users,
    Clock,
    Filter,
    TrendingUp,
    Calendar,
    Target
} from 'lucide-react';
import type { CommunityExam, ExamFilters, SortOption } from '@/types/community-exams';

// Mock data for now - will be replaced with real data from store
const MOCK_COMMUNITY_EXAMS: CommunityExam[] = [
    {
        id: 'comm-1',
        title: 'JEE Main 2025 Complete Preparation',
        description: 'Comprehensive exam plan covering all subjects with previous year analysis',
        creatorId: 'user-1',
        creatorName: 'Rahul Kumar',
        createdAt: Date.now() - 86400000 * 7,
        subject: 'JEE Main',
        tags: ['Physics', 'Chemistry', 'Mathematics', 'Engineering'],
        difficulty: 'hard',
        estimatedDuration: 180,
        questionCount: 90,
        rating: 4.8,
        ratingCount: 156,
        bookmarkCount: 342,
        planCount: 289,
        isPublic: true
    },
    {
        id: 'comm-2',
        title: 'NEET Biology Mastery',
        description: 'Focus on Biology with detailed topic-wise breakdown',
        creatorId: 'user-2',
        creatorName: 'Priya Sharma',
        createdAt: Date.now() - 86400000 * 3,
        subject: 'NEET',
        tags: ['Biology', 'Botany', 'Zoology', 'Medical'],
        difficulty: 'medium',
        estimatedDuration: 120,
        questionCount: 60,
        rating: 4.6,
        ratingCount: 89,
        bookmarkCount: 178,
        planCount: 145,
        isPublic: true
    },
    {
        id: 'comm-3',
        title: 'GATE Computer Science 2025',
        description: 'Complete CS syllabus with algorithm focus',
        creatorId: 'user-3',
        creatorName: 'Amit Patel',
        createdAt: Date.now() - 86400000 * 1,
        subject: 'GATE CS',
        tags: ['Algorithms', 'Data Structures', 'OS', 'Networks'],
        difficulty: 'hard',
        estimatedDuration: 180,
        questionCount: 65,
        rating: 4.9,
        ratingCount: 234,
        bookmarkCount: 456,
        planCount: 378,
        isPublic: true
    }
];

interface CommunityExamBrowserProps {
    onPlanExam?: (exam: CommunityExam) => void;
    onBookmark?: (examId: string) => void;
    onViewDetail?: (exam: CommunityExam) => void;
    bookmarkedExams?: string[];
}

export function CommunityExamBrowser({
    onPlanExam,
    onBookmark,
    onViewDetail,
    bookmarkedExams = []
}: CommunityExamBrowserProps) {
    const [searchQuery, setSearchQuery] = useState('');
    const [filters, setFilters] = useState<ExamFilters>({});
    const [sortBy, setSortBy] = useState<SortOption>('popular');
    const [showFilters, setShowFilters] = useState(false);

    // Filter and sort exams
    const filteredExams = useMemo(() => {
        let result = [...MOCK_COMMUNITY_EXAMS];

        // Search
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            result = result.filter(exam =>
                exam.title.toLowerCase().includes(query) ||
                exam.description.toLowerCase().includes(query) ||
                exam.subject.toLowerCase().includes(query) ||
                exam.tags.some(tag => tag.toLowerCase().includes(query))
            );
        }

        // Filters
        if (filters.subject) {
            result = result.filter(exam => exam.subject === filters.subject);
        }
        if (filters.difficulty) {
            result = result.filter(exam => exam.difficulty === filters.difficulty);
        }
        if (filters.minRating !== undefined) {
            result = result.filter(exam => exam.rating >= filters.minRating);
        }

        // Sort
        switch (sortBy) {
            case 'popular':
                result.sort((a, b) => b.bookmarkCount - a.bookmarkCount);
                break;
            case 'recent':
                result.sort((a, b) => b.createdAt - a.createdAt);
                break;
            case 'rating':
                result.sort((a, b) => b.rating - a.rating);
                break;
            case 'planned':
                result.sort((a, b) => b.planCount - a.planCount);
                break;
        }

        return result;
    }, [searchQuery, filters, sortBy]);

    const getDifficultyColor = (difficulty: string) => {
        switch (difficulty) {
            case 'easy': return 'bg-green-500/20 text-green-300';
            case 'medium': return 'bg-yellow-500/20 text-yellow-300';
            case 'hard': return 'bg-red-500/20 text-red-300';
            default: return 'bg-slate-500/20 text-slate-300';
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-white mb-1">Community Exams</h2>
                    <p className="text-slate-400">Discover and plan exams created by others</p>
                </div>

                <div className="flex gap-2">
                    <Button
                        variant={sortBy === 'popular' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setSortBy('popular')}
                    >
                        <TrendingUp className="h-4 w-4 mr-2" />
                        Popular
                    </Button>
                    <Button
                        variant={sortBy === 'recent' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setSortBy('recent')}
                    >
                        <Calendar className="h-4 w-4 mr-2" />
                        Recent
                    </Button>
                    <Button
                        variant={sortBy === 'rating' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setSortBy('rating')}
                    >
                        <Star className="h-4 w-4 mr-2" />
                        Top Rated
                    </Button>
                </div>
            </div>

            {/* Search and Filters */}
            <div className="flex gap-3">
                <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                        placeholder="Search exams by title, subject, or tags..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10 bg-white/5 border-white/10 text-white"
                    />
                </div>
                <Button
                    variant="outline"
                    onClick={() => setShowFilters(!showFilters)}
                >
                    <Filter className="h-4 w-4 mr-2" />
                    Filters
                </Button>
            </div>

            {/* Filter Panel */}
            {showFilters && (
                <Card className="p-4 bg-white/5 border-white/10">
                    <div className="grid md:grid-cols-3 gap-4">
                        <div>
                            <label className="text-sm text-slate-400 mb-2 block">Difficulty</label>
                            <div className="flex gap-2">
                                {['easy', 'medium', 'hard'].map((diff) => (
                                    <Button
                                        key={diff}
                                        variant={filters.difficulty === diff ? 'default' : 'outline'}
                                        size="sm"
                                        onClick={() => setFilters(f => ({ ...f, difficulty: f.difficulty === diff ? undefined : diff as any }))}
                                    >
                                        {diff.charAt(0).toUpperCase() + diff.slice(1)}
                                    </Button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label className="text-sm text-slate-400 mb-2 block">Min Rating</label>
                            <div className="flex gap-2">
                                {[3, 4, 4.5].map((rating) => (
                                    <Button
                                        key={rating}
                                        variant={filters.minRating === rating ? 'default' : 'outline'}
                                        size="sm"
                                        onClick={() => setFilters(f => ({ ...f, minRating: f.minRating === rating ? undefined : rating }))}
                                    >
                                        {rating}+ ⭐
                                    </Button>
                                ))}
                            </div>
                        </div>

                        <div className="flex items-end">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setFilters({})}
                                className="text-slate-400"
                            >
                                Clear Filters
                            </Button>
                        </div>
                    </div>
                </Card>
            )}

            {/* Results Count */}
            <div className="text-sm text-slate-400">
                Found {filteredExams.length} exam{filteredExams.length !== 1 ? 's' : ''}
            </div>

            {/* Exam Grid */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredExams.map((exam) => (
                    <Card key={exam.id} className="p-5 bg-white/5 border-white/10 hover:bg-white/10 transition-all group">
                        {/* Header */}
                        <div className="flex justify-between items-start mb-3">
                            <div className="flex-1">
                                <h3 className="text-lg font-semibold text-white mb-1 group-hover:text-blue-400 transition-colors">
                                    {exam.title}
                                </h3>
                                <p className="text-xs text-slate-400">by {exam.creatorName}</p>
                            </div>

                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => onBookmark?.(exam.id)}
                                className="shrink-0"
                            >
                                {bookmarkedExams.includes(exam.id) ? (
                                    <Bookmark className="h-4 w-4 text-blue-400 fill-blue-400" />
                                ) : (
                                    <BookmarkPlus className="h-4 w-4 text-slate-400" />
                                )}
                            </Button>
                        </div>

                        {/* Description */}
                        <p className="text-sm text-slate-300 mb-4 line-clamp-2">
                            {exam.description}
                        </p>

                        {/* Tags */}
                        <div className="flex flex-wrap gap-1.5 mb-4">
                            <Badge className={getDifficultyColor(exam.difficulty)}>
                                {exam.difficulty}
                            </Badge>
                            {exam.tags.slice(0, 3).map((tag) => (
                                <Badge key={tag} variant="outline" className="text-xs">
                                    {tag}
                                </Badge>
                            ))}
                            {exam.tags.length > 3 && (
                                <Badge variant="outline" className="text-xs">
                                    +{exam.tags.length - 3}
                                </Badge>
                            )}
                        </div>

                        {/* Stats */}
                        <div className="grid grid-cols-3 gap-2 mb-4 text-xs text-slate-400">
                            <div className="flex items-center gap-1">
                                <Star className="h-3 w-3 text-yellow-400 fill-yellow-400" />
                                <span>{exam.rating.toFixed(1)}</span>
                                <span className="text-slate-500">({exam.ratingCount})</span>
                            </div>
                            <div className="flex items-center gap-1">
                                <Users className="h-3 w-3" />
                                <span>{exam.planCount}</span>
                            </div>
                            <div className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                <span>{exam.estimatedDuration}m</span>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex gap-2">
                            <Button
                                className="flex-1"
                                size="sm"
                                onClick={() => onPlanExam?.(exam)}
                            >
                                <Target className="h-4 w-4 mr-2" />
                                Plan This Exam
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => onViewDetail?.(exam)}
                            >
                                View Details
                            </Button>
                        </div>
                    </Card>
                ))}
            </div>

            {/* Empty State */}
            {filteredExams.length === 0 && (
                <Card className="p-12 bg-white/5 border-white/10 text-center">
                    <div className="max-w-md mx-auto">
                        <div className="p-4 rounded-full bg-slate-500/10 w-fit mx-auto mb-4">
                            <Search className="h-12 w-12 text-slate-400" />
                        </div>
                        <h3 className="text-xl font-semibold text-white mb-2">
                            No exams found
                        </h3>
                        <p className="text-slate-400 mb-6">
                            Try adjusting your search or filters
                        </p>
                        <Button onClick={() => { setSearchQuery(''); setFilters({}); }}>
                            Clear All
                        </Button>
                    </div>
                </Card>
            )}
        </div>
    );
}
