// Doubt Resolver Component
// Instant doubt resolution with multiple input methods

import { useState, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
    HelpCircle,
    Camera,
    Mic,
    Send,
    Image as ImageIcon,
    Loader2,
    CheckCircle,
    MessageSquare
} from 'lucide-react';
import { useTutorStore } from '@/store/useTutorStore';
import { resolveDoubt } from '@/lib/ai-tutor-service';
import type { TutorContext } from '@/lib/ai-tutor-service';
import ReactMarkdown from 'react-markdown';

interface DoubtResolverProps {
    context?: TutorContext;
    onResolved?: () => void;
}

export function DoubtResolver({ context, onResolved }: DoubtResolverProps) {
    const [question, setQuestion] = useState('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [resolution, setResolution] = useState<string | null>(null);
    const [followUpQuestions, setFollowUpQuestions] = useState<string[]>([]);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const { submitDoubt, resolveDoubt: resolveDoubtInStore } = useTutorStore();

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setImageFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = async () => {
        if (!question.trim() && !imageFile) return;

        setIsLoading(true);
        setResolution(null);

        try {
            // Submit doubt to store
            const doubtId = submitDoubt({
                question: question.trim(),
                context: context?.currentTopic || 'General',
                imageUrl: imagePreview || undefined
            });

            // Get AI resolution
            const result = await resolveDoubt(
                question.trim() || 'Please explain the concept shown in the image',
                context || {
                    examId: '',
                    recentConcepts: [],
                    strugglingAreas: [],
                    studentLevel: 'intermediate'
                }
            );

            setResolution(result.explanation);
            setFollowUpQuestions(result.followUpQuestions || []);

            // Mark as resolved in store
            resolveDoubtInStore(doubtId, result.explanation, result.followUpQuestions);

            if (onResolved) {
                onResolved();
            }
        } catch (error) {
            console.error('Failed to resolve doubt:', error);
            setResolution('Sorry, I had trouble understanding your question. Could you try rephrasing it?');
        } finally {
            setIsLoading(false);
        }
    };

    const handleFollowUp = (followUpQuestion: string) => {
        setQuestion(followUpQuestion);
        setResolution(null);
        setFollowUpQuestions([]);
    };

    const handleReset = () => {
        setQuestion('');
        setImageFile(null);
        setImagePreview(null);
        setResolution(null);
        setFollowUpQuestions([]);
    };

    return (
        <Card className="w-full max-w-3xl mx-auto bg-slate-900 border-slate-700 p-6">
            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
                <div className="p-2 rounded-lg bg-purple-500/20">
                    <HelpCircle className="h-6 w-6 text-purple-400" />
                </div>
                <div>
                    <h2 className="text-2xl font-bold text-white">Doubt Resolver</h2>
                    <p className="text-sm text-slate-400">Get instant help with your questions</p>
                </div>
            </div>

            {!resolution ? (
                <>
                    {/* Input Area */}
                    <div className="space-y-4 mb-6">
                        <div>
                            <label className="text-sm text-slate-400 mb-2 block">
                                What's your question?
                            </label>
                            <Textarea
                                value={question}
                                onChange={(e) => setQuestion(e.target.value)}
                                placeholder="Type your question here... (e.g., 'Why is the sky blue?' or 'How do I solve this equation?')"
                                className="bg-slate-800 border-slate-600 text-white min-h-[120px]"
                                disabled={isLoading}
                            />
                        </div>

                        {/* Image Preview */}
                        {imagePreview && (
                            <div className="relative">
                                <img
                                    src={imagePreview}
                                    alt="Question"
                                    className="max-h-64 rounded-lg border border-slate-600"
                                />
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                        setImageFile(null);
                                        setImagePreview(null);
                                    }}
                                    className="absolute top-2 right-2 bg-slate-900/80"
                                >
                                    Remove
                                </Button>
                            </div>
                        )}

                        {/* Input Methods */}
                        <div className="flex gap-2">
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handleImageUpload}
                                className="hidden"
                            />

                            <Button
                                variant="outline"
                                onClick={() => fileInputRef.current?.click()}
                                disabled={isLoading}
                                className="flex-1"
                            >
                                <Camera className="h-4 w-4 mr-2" />
                                Upload Image
                            </Button>

                            <Button
                                variant="outline"
                                disabled
                                className="flex-1"
                            >
                                <Mic className="h-4 w-4 mr-2" />
                                Voice Input
                            </Button>
                        </div>
                    </div>

                    {/* Submit Button */}
                    <Button
                        onClick={handleSubmit}
                        disabled={(!question.trim() && !imageFile) || isLoading}
                        className="w-full"
                    >
                        {isLoading ? (
                            <>
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                Analyzing your question...
                            </>
                        ) : (
                            <>
                                <Send className="h-4 w-4 mr-2" />
                                Get Answer
                            </>
                        )}
                    </Button>

                    {/* Tips */}
                    <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                        <p className="text-sm text-blue-300 mb-2 font-medium">💡 Tips for better answers:</p>
                        <ul className="text-sm text-blue-200 space-y-1">
                            <li>• Be specific about what you don't understand</li>
                            <li>• Include context (what topic you're studying)</li>
                            <li>• Upload images of problems or diagrams</li>
                            <li>• Ask one question at a time</li>
                        </ul>
                    </div>
                </>
            ) : (
                <>
                    {/* Resolution Display */}
                    <div className="space-y-6">
                        {/* Success Header */}
                        <div className="flex items-center gap-2 text-green-400">
                            <CheckCircle className="h-5 w-5" />
                            <span className="font-medium">Doubt Resolved!</span>
                        </div>

                        {/* Original Question */}
                        <div className="bg-slate-800 rounded-lg p-4">
                            <p className="text-sm text-slate-400 mb-2">Your Question:</p>
                            <p className="text-white">{question}</p>
                            {imagePreview && (
                                <img
                                    src={imagePreview}
                                    alt="Question"
                                    className="mt-3 max-h-48 rounded border border-slate-600"
                                />
                            )}
                        </div>

                        {/* Answer */}
                        <div className="bg-slate-800 rounded-lg p-4">
                            <p className="text-sm text-slate-400 mb-3">Answer:</p>
                            <div className="prose prose-invert max-w-none">
                                <ReactMarkdown>{resolution}</ReactMarkdown>
                            </div>
                        </div>

                        {/* Follow-up Questions */}
                        {followUpQuestions.length > 0 && (
                            <div>
                                <p className="text-sm text-slate-400 mb-3">
                                    <MessageSquare className="h-4 w-4 inline mr-1" />
                                    Related questions you might have:
                                </p>
                                <div className="space-y-2">
                                    {followUpQuestions.map((q, idx) => (
                                        <Button
                                            key={idx}
                                            variant="outline"
                                            onClick={() => handleFollowUp(q)}
                                            className="w-full text-left justify-start h-auto py-3 px-4"
                                        >
                                            {q}
                                        </Button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Actions */}
                        <div className="flex gap-3">
                            <Button onClick={handleReset} className="flex-1">
                                Ask Another Question
                            </Button>
                            {onResolved && (
                                <Button variant="outline" onClick={onResolved}>
                                    Close
                                </Button>
                            )}
                        </div>
                    </div>
                </>
            )}
        </Card>
    );
}
