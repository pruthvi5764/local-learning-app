// Community Exam Detail Component
// Full details view for a community exam with reviews and actions

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
    Star,
    Bookmark,
    BookmarkPlus,
    Target,
    Clock,
    Users,
    Calendar,
    ThumbsUp,
    MessageSquare,
    Share2,
    X
} from 'lucide-react';
import type { CommunityExam } from '@/types/community-exams';

interface CommunityExamDetailProps {
    exam: CommunityExam | null;
    isOpen: boolean;
    onClose: () => void;
    onPlanExam: (exam: CommunityExam) => void;
    onBookmark: (examId: string) => void;
    isBookmarked: boolean;
}

export function CommunityExamDetail({
    exam,
    isOpen,
    onClose,
    onPlanExam,
    onBookmark,
    isBookmarked
}: CommunityExamDetailProps) {
    const [activeTab, setActiveTab] = useState<'overview' | 'reviews'>('overview');

    if (!exam) return null;

    const getDifficultyColor = (difficulty: string) => {
        switch (difficulty) {
            case 'easy': return 'bg-green-500/20 text-green-300 border-green-500/30';
            case 'medium': return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
            case 'hard': return 'bg-red-500/20 text-red-300 border-red-500/30';
            default: return 'bg-slate-500/20 text-slate-300 border-slate-500/30';
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-slate-900 border-slate-700">
                <DialogHeader>
                    <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                            <DialogTitle className="text-2xl font-bold text-white mb-2">
                                {exam.title}
                            </DialogTitle>
                            <div className="flex items-center gap-2 text-sm text-slate-400">
                                <Users className="h-4 w-4" />
                                <span>Created by {exam.creatorName}</span>
                                <span>•</span>
                                <Calendar className="h-4 w-4" />
                                <span>{new Date(exam.createdAt).toLocaleDateString()}</span>
                            </div>
                        </div>

                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={onClose}
                            className="shrink-0"
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                </DialogHeader>

                {/* Stats Bar */}
                <div className="grid grid-cols-4 gap-4 p-4 bg-white/5 rounded-lg border border-white/10">
                    <div className="text-center">
                        <div className="flex items-center justify-center gap-1 text-yellow-400 mb-1">
                            <Star className="h-4 w-4 fill-yellow-400" />
                            <span className="text-lg font-bold">{exam.rating.toFixed(1)}</span>
                        </div>
                        <p className="text-xs text-slate-400">{exam.ratingCount} ratings</p>
                    </div>
                    <div className="text-center">
                        <div className="flex items-center justify-center gap-1 text-blue-400 mb-1">
                            <Users className="h-4 w-4" />
                            <span className="text-lg font-bold">{exam.planCount}</span>
                        </div>
                        <p className="text-xs text-slate-400">planned</p>
                    </div>
                    <div className="text-center">
                        <div className="flex items-center justify-center gap-1 text-purple-400 mb-1">
                            <Bookmark className="h-4 w-4" />
                            <span className="text-lg font-bold">{exam.bookmarkCount}</span>
                        </div>
                        <p className="text-xs text-slate-400">bookmarks</p>
                    </div>
                    <div className="text-center">
                        <div className="flex items-center justify-center gap-1 text-green-400 mb-1">
                            <Clock className="h-4 w-4" />
                            <span className="text-lg font-bold">{exam.estimatedDuration}m</span>
                        </div>
                        <p className="text-xs text-slate-400">duration</p>
                    </div>
                </div>

                {/* Tags and Difficulty */}
                <div className="flex flex-wrap gap-2">
                    <Badge className={getDifficultyColor(exam.difficulty)}>
                        {exam.difficulty.toUpperCase()}
                    </Badge>
                    <Badge variant="outline" className="text-slate-300">
                        {exam.subject}
                    </Badge>
                    {exam.tags.map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">
                            {tag}
                        </Badge>
                    ))}
                </div>

                {/* Tabs */}
                <div className="flex gap-2 border-b border-slate-700">
                    <button
                        onClick={() => setActiveTab('overview')}
                        className={`px-4 py-2 font-medium transition-colors ${activeTab === 'overview'
                            ? 'text-blue-400 border-b-2 border-blue-400'
                            : 'text-slate-400 hover:text-slate-300'
                            }`}
                    >
                        Overview
                    </button>
                    <button
                        onClick={() => setActiveTab('reviews')}
                        className={`px-4 py-2 font-medium transition-colors ${activeTab === 'reviews'
                            ? 'text-blue-400 border-b-2 border-blue-400'
                            : 'text-slate-400 hover:text-slate-300'
                            }`}
                    >
                        Reviews ({exam.ratingCount})
                    </button>
                </div>

                {/* Content */}
                <div className="space-y-4">
                    {activeTab === 'overview' ? (
                        <>
                            {/* Description */}
                            <div>
                                <h3 className="text-lg font-semibold text-white mb-2">Description</h3>
                                <p className="text-slate-300 leading-relaxed">{exam.description}</p>
                            </div>

                            {/* Exam Details */}
                            <div>
                                <h3 className="text-lg font-semibold text-white mb-3">Exam Details</h3>
                                <div className="grid md:grid-cols-2 gap-3">
                                    <Card className="p-3 bg-white/5 border-white/10">
                                        <p className="text-sm text-slate-400 mb-1">Total Questions</p>
                                        <p className="text-xl font-bold text-white">{exam.questionCount}</p>
                                    </Card>
                                    <Card className="p-3 bg-white/5 border-white/10">
                                        <p className="text-sm text-slate-400 mb-1">Estimated Time</p>
                                        <p className="text-xl font-bold text-white">{exam.estimatedDuration} minutes</p>
                                    </Card>
                                </div>
                            </div>

                            {/* Syllabus Preview */}
                            {exam.syllabusStructure && (
                                <div>
                                    <h3 className="text-lg font-semibold text-white mb-2">Syllabus Structure</h3>
                                    <Card className="p-4 bg-white/5 border-white/10">
                                        <p className="text-slate-400 text-sm">
                                            Comprehensive syllabus included with this exam plan
                                        </p>
                                    </Card>
                                </div>
                            )}
                        </>
                    ) : (
                        /* Reviews Tab */
                        <div className="space-y-4">
                            <Card className="p-6 bg-white/5 border-white/10 text-center">
                                <MessageSquare className="h-12 w-12 text-slate-400 mx-auto mb-3" />
                                <h3 className="text-lg font-semibold text-white mb-2">
                                    Reviews Coming Soon
                                </h3>
                                <p className="text-slate-400 text-sm">
                                    Rating and review system will be available in the next update
                                </p>
                            </Card>
                        </div>
                    )}
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 pt-4 border-t border-slate-700">
                    <Button
                        className="flex-1"
                        onClick={() => {
                            onPlanExam(exam);
                            onClose();
                        }}
                    >
                        <Target className="h-4 w-4 mr-2" />
                        Plan This Exam
                    </Button>
                    <Button
                        variant="outline"
                        onClick={() => onBookmark(exam.id)}
                    >
                        {isBookmarked ? (
                            <>
                                <Bookmark className="h-4 w-4 mr-2 fill-current" />
                                Bookmarked
                            </>
                        ) : (
                            <>
                                <BookmarkPlus className="h-4 w-4 mr-2" />
                                Bookmark
                            </>
                        )}
                    </Button>
                    <Button variant="outline">
                        <Share2 className="h-4 w-4 mr-2" />
                        Share
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
