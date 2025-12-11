import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Star, ThumbsUp, ThumbsDown, Send } from 'lucide-react';
import type { VideoFeedback } from '@/types';
import { useAppStore } from '@/store/useAppStore';

interface VideoFeedbackProps {
    videoId: string;
    videoTitle: string;
    watchTime?: number;
    onSubmit?: () => void;
}

export function VideoFeedbackComponent({ videoId, videoTitle, watchTime = 0, onSubmit }: VideoFeedbackProps) {
    const { addVideoFeedback, videoFeedback } = useAppStore();
    const existingFeedback = videoFeedback[videoId];

    const [rating, setRating] = useState(existingFeedback?.rating || 0);
    const [helpful, setHelpful] = useState(existingFeedback?.helpful ?? null);
    const [completed, setCompleted] = useState(existingFeedback?.completed || false);
    const [hoveredStar, setHoveredStar] = useState(0);
    const [submitted, setSubmitted] = useState(false);

    const handleSubmit = () => {
        const feedback: VideoFeedback = {
            videoId,
            rating,
            completed,
            watchTime,
            helpful: helpful ?? false,
            timestamp: Date.now(),
        };

        addVideoFeedback(feedback);
        setSubmitted(true);
        onSubmit?.();

        // Reset submitted state after 3 seconds
        setTimeout(() => setSubmitted(false), 3000);
    };

    const isValid = rating > 0 && helpful !== null;

    return (
        <Card className="w-full">
            <CardHeader>
                <CardTitle className="text-lg">How was this video?</CardTitle>
                <p className="text-sm text-muted-foreground line-clamp-1">{videoTitle}</p>
            </CardHeader>

            <CardContent className="space-y-6">
                {/* Star Rating */}
                <div className="space-y-2">
                    <label className="text-sm font-medium">Rate this video</label>
                    <div className="flex items-center gap-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                            <button
                                key={star}
                                type="button"
                                className="transition-transform hover:scale-110"
                                onMouseEnter={() => setHoveredStar(star)}
                                onMouseLeave={() => setHoveredStar(0)}
                                onClick={() => setRating(star)}
                            >
                                <Star
                                    className={`w-8 h-8 ${star <= (hoveredStar || rating)
                                        ? 'fill-yellow-400 text-yellow-400'
                                        : 'text-gray-300'
                                        }`}
                                />
                            </button>
                        ))}
                        {rating > 0 && (
                            <span className="ml-2 text-sm text-muted-foreground">
                                {rating === 1 && 'Poor'}
                                {rating === 2 && 'Fair'}
                                {rating === 3 && 'Good'}
                                {rating === 4 && 'Very Good'}
                                {rating === 5 && 'Excellent'}
                            </span>
                        )}
                    </div>
                </div>

                {/* Helpful/Not Helpful */}
                <div className="space-y-2">
                    <label className="text-sm font-medium">Was this helpful?</label>
                    <div className="flex gap-2">
                        <Button
                            variant={helpful === true ? 'default' : 'outline'}
                            className="flex-1"
                            onClick={() => setHelpful(true)}
                        >
                            <ThumbsUp className="w-4 h-4 mr-2" />
                            Helpful
                        </Button>
                        <Button
                            variant={helpful === false ? 'default' : 'outline'}
                            className="flex-1"
                            onClick={() => setHelpful(false)}
                        >
                            <ThumbsDown className="w-4 h-4 mr-2" />
                            Not Helpful
                        </Button>
                    </div>
                </div>

                {/* Completion Status */}
                <div className="flex items-center gap-2">
                    <input
                        type="checkbox"
                        id="completed"
                        checked={completed}
                        onChange={(e) => setCompleted(e.target.checked)}
                        className="w-4 h-4 rounded border-gray-300"
                    />
                    <label htmlFor="completed" className="text-sm font-medium cursor-pointer">
                        I completed this video
                    </label>
                </div>

                {/* Watch Time Info */}
                {watchTime > 0 && (
                    <div className="text-sm text-muted-foreground">
                        Watch time: {Math.floor(watchTime / 60)} minutes
                    </div>
                )}

                {/* Submit Button */}
                <Button
                    className="w-full"
                    onClick={handleSubmit}
                    disabled={!isValid || submitted}
                >
                    {submitted ? (
                        <>
                            <span className="mr-2">✓</span>
                            Feedback Submitted!
                        </>
                    ) : (
                        <>
                            <Send className="w-4 h-4 mr-2" />
                            Submit Feedback
                        </>
                    )}
                </Button>

                {/* Existing Feedback Indicator */}
                {existingFeedback && !submitted && (
                    <p className="text-xs text-center text-muted-foreground">
                        You previously rated this video {existingFeedback.rating}/5 stars
                    </p>
                )}
            </CardContent>
        </Card>
    );
}
