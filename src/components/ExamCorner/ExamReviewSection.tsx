// Exam Review Section Component
// Display and manage reviews for community exams

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Star, ThumbsUp, MessageSquare, User } from 'lucide-react';
import type { ExamReview } from '@/types/community-exams';

interface ExamReviewSectionProps {
    examId: string;
    reviews: ExamReview[];
    onSubmitReview?: (rating: number, comment: string) => void;
    onHelpfulVote?: (reviewId: string) => void;
}

export function ExamReviewSection({
    examId,
    reviews,
    onSubmitReview,
    onHelpfulVote
}: ExamReviewSectionProps) {
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [comment, setComment] = useState('');
    const [showReviewForm, setShowReviewForm] = useState(false);

    const handleSubmit = () => {
        if (rating > 0 && comment.trim()) {
            onSubmitReview?.(rating, comment);
            setRating(0);
            setComment('');
            setShowReviewForm(false);
        }
    };

    const formatDate = (timestamp: number) => {
        const date = new Date(timestamp);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    return (
        <div className="space-y-6">
            {/* Write Review Section */}
            {!showReviewForm ? (
                <Button
                    onClick={() => setShowReviewForm(true)}
                    className="w-full"
                >
                    <MessageSquare className="h-4 w-4 mr-2" />
                    Write a Review
                </Button>
            ) : (
                <Card className="p-6 bg-white/5 border-white/10">
                    <h3 className="text-lg font-semibold text-white mb-4">Write Your Review</h3>

                    {/* Star Rating */}
                    <div className="mb-4">
                        <label className="text-sm text-slate-400 mb-2 block">Your Rating</label>
                        <div className="flex gap-2">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                    key={star}
                                    onClick={() => setRating(star)}
                                    onMouseEnter={() => setHoverRating(star)}
                                    onMouseLeave={() => setHoverRating(0)}
                                    className="transition-transform hover:scale-110"
                                >
                                    <Star
                                        className={`h-8 w-8 ${star <= (hoverRating || rating)
                                                ? 'fill-yellow-400 text-yellow-400'
                                                : 'text-slate-600'
                                            }`}
                                    />
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Comment */}
                    <div className="mb-4">
                        <label className="text-sm text-slate-400 mb-2 block">Your Review</label>
                        <Textarea
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            placeholder="Share your experience with this exam..."
                            className="bg-white/5 border-white/10 text-white min-h-[120px]"
                        />
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2">
                        <Button
                            onClick={handleSubmit}
                            disabled={rating === 0 || !comment.trim()}
                        >
                            Submit Review
                        </Button>
                        <Button
                            variant="outline"
                            onClick={() => {
                                setShowReviewForm(false);
                                setRating(0);
                                setComment('');
                            }}
                        >
                            Cancel
                        </Button>
                    </div>
                </Card>
            )}

            {/* Reviews List */}
            <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white">
                    Reviews ({reviews.length})
                </h3>

                {reviews.length === 0 ? (
                    <Card className="p-8 bg-white/5 border-white/10 text-center">
                        <MessageSquare className="h-12 w-12 text-slate-400 mx-auto mb-3" />
                        <p className="text-slate-400">No reviews yet. Be the first to review!</p>
                    </Card>
                ) : (
                    reviews.map((review) => (
                        <Card key={review.id} className="p-5 bg-white/5 border-white/10">
                            {/* Review Header */}
                            <div className="flex items-start justify-between mb-3">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 rounded-full bg-blue-500/20">
                                        <User className="h-5 w-5 text-blue-400" />
                                    </div>
                                    <div>
                                        <p className="font-medium text-white">{review.userName}</p>
                                        <p className="text-xs text-slate-400">{formatDate(review.createdAt)}</p>
                                    </div>
                                </div>

                                {/* Star Rating */}
                                <div className="flex gap-1">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <Star
                                            key={star}
                                            className={`h-4 w-4 ${star <= review.rating
                                                    ? 'fill-yellow-400 text-yellow-400'
                                                    : 'text-slate-600'
                                                }`}
                                        />
                                    ))}
                                </div>
                            </div>

                            {/* Review Comment */}
                            <p className="text-slate-300 mb-3">{review.comment}</p>

                            {/* Helpful Button */}
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => onHelpfulVote?.(review.id)}
                                className="text-slate-400 hover:text-blue-400"
                            >
                                <ThumbsUp className="h-4 w-4 mr-2" />
                                Helpful ({review.helpfulCount})
                            </Button>
                        </Card>
                    ))
                )}
            </div>
        </div>
    );
}
