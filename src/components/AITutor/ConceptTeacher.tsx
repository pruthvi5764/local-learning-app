// Concept Teacher Component
// Interactive teaching interface with multiple modes

import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import {
    BookOpen,
    MessageCircle,
    Code,
    CheckCircle,
    XCircle,
    Lightbulb,
    ArrowRight,
    RotateCcw
} from 'lucide-react';
import { useTutorStore } from '@/store/useTutorStore';
import {
    teachConcept,
    generatePracticeQuestions,
    assessMastery,
    continueTeaching
} from '@/lib/ai-tutor-service';
import type { TutorContext } from '@/lib/ai-tutor-service';
import type { LearnerProfile } from '@/types';
import ReactMarkdown from 'react-markdown';

interface ConceptTeacherProps {
    concept: string;
    context: TutorContext;
    onComplete?: (masteryLevel: number) => void;
    onClose?: () => void;
}

type TeachingMode = 'socratic' | 'direct' | 'practice';
type SessionPhase = 'introduction' | 'learning' | 'practice' | 'assessment' | 'completed';

export function ConceptTeacher({ concept, context, onComplete, onClose }: ConceptTeacherProps) {
    const [mode, setMode] = useState<TeachingMode>('direct');
    const [phase, setPhase] = useState<SessionPhase>('introduction');
    const [isLoading, setIsLoading] = useState(false);

    // Content states
    const [explanation, setExplanation] = useState('');
    const [practiceQuestions, setPracticeQuestions] = useState<string[]>([]);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [studentAnswer, setStudentAnswer] = useState('');
    const [answers, setAnswers] = useState<{ question: string; answer: string; correct: boolean }[]>([]);

    // Progress tracking
    const [progress, setProgress] = useState(0);
    const [masteryLevel, setMasteryLevel] = useState(0);

    const {
        startTeachingSession,
        updateSessionProgress,
        completeSession,
        getActiveSession
    } = useTutorStore();

    const activeSession = getActiveSession();

    // Start session on mount
    useEffect(() => {
        if (!activeSession) {
            startTeachingSession(concept);
        }
    }, []);

    // Load initial explanation
    useEffect(() => {
        if (phase === 'introduction') {
            loadExplanation();
        }
    }, [phase, mode]);

    const loadExplanation = async () => {
        setIsLoading(true);
        try {
            const result = await teachConcept(concept, context, mode);
            setExplanation(result.explanation);
            setPhase('learning');
            setProgress(25);
        } catch (error) {
            console.error('Failed to load explanation:', error);
            setExplanation('Failed to load explanation. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleStartPractice = async () => {
        setIsLoading(true);
        try {
            const questions = await generatePracticeQuestions(concept, 'medium', 3);
            setPracticeQuestions(questions);
            setPhase('practice');
            setProgress(50);
            setCurrentQuestionIndex(0);
        } catch (error) {
            console.error('Failed to generate practice questions:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSubmitAnswer = () => {
        if (!studentAnswer.trim()) return;

        // Record answer (simplified - in production, use AI to evaluate)
        const isCorrect = Math.random() > 0.3; // Placeholder

        setAnswers([
            ...answers,
            {
                question: practiceQuestions[currentQuestionIndex],
                answer: studentAnswer,
                correct: isCorrect
            }
        ]);

        setStudentAnswer('');

        // Move to next question or assessment
        if (currentQuestionIndex < practiceQuestions.length - 1) {
            setCurrentQuestionIndex(currentQuestionIndex + 1);
        } else {
            handleAssessment();
        }
    };

    const handleAssessment = async () => {
        setPhase('assessment');
        setProgress(75);
        setIsLoading(true);

        try {
            const result = await assessMastery(concept, answers);
            setMasteryLevel(result.masteryLevel);
            setProgress(100);

            if (activeSession) {
                updateSessionProgress(activeSession.id, 100, result.masteryLevel);
                completeSession(activeSession.id);
            }

            setPhase('completed');

            if (onComplete) {
                onComplete(result.masteryLevel);
            }
        } catch (error) {
            console.error('Failed to assess mastery:', error);
            setMasteryLevel(50);
            setPhase('completed');
        } finally {
            setIsLoading(false);
        }
    };

    const handleRetry = () => {
        setPhase('introduction');
        setProgress(0);
        setAnswers([]);
        setCurrentQuestionIndex(0);
        setPracticeQuestions([]);
        loadExplanation();
    };

    const getMasteryColor = (level: number) => {
        if (level >= 80) return 'text-green-400';
        if (level >= 60) return 'text-yellow-400';
        return 'text-red-400';
    };

    const getMasteryMessage = (level: number) => {
        if (level >= 80) return 'Excellent! You have mastered this concept.';
        if (level >= 60) return 'Good progress! A bit more practice will help.';
        return 'Keep practicing! You\'re on the right track.';
    };

    return (
        <Card className="w-full max-w-4xl mx-auto bg-slate-900 border-slate-700 p-6">
            {/* Header */}
            <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-blue-500/20">
                            <BookOpen className="h-6 w-6 text-blue-400" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-white">{concept}</h2>
                            <p className="text-sm text-slate-400">Interactive Learning Session</p>
                        </div>
                    </div>
                    {onClose && (
                        <Button variant="ghost" onClick={onClose}>
                            Close
                        </Button>
                    )}
                </div>

                {/* Progress Bar */}
                <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                        <span className="text-slate-400">Progress</span>
                        <span className="text-white font-medium">{progress}%</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                </div>
            </div>

            {/* Teaching Mode Selection (only in introduction) */}
            {phase === 'introduction' && (
                <div className="mb-6">
                    <p className="text-sm text-slate-400 mb-3">Choose your learning style:</p>
                    <div className="grid grid-cols-3 gap-3">
                        <Button
                            variant={mode === 'socratic' ? 'default' : 'outline'}
                            onClick={() => setMode('socratic')}
                            className="flex flex-col items-center gap-2 h-auto py-4"
                        >
                            <MessageCircle className="h-5 w-5" />
                            <div className="text-center">
                                <div className="font-medium">Socratic</div>
                                <div className="text-xs opacity-70">Learn through questions</div>
                            </div>
                        </Button>
                        <Button
                            variant={mode === 'direct' ? 'default' : 'outline'}
                            onClick={() => setMode('direct')}
                            className="flex flex-col items-center gap-2 h-auto py-4"
                        >
                            <Lightbulb className="h-5 w-5" />
                            <div className="text-center">
                                <div className="font-medium">Direct</div>
                                <div className="text-xs opacity-70">Clear explanations</div>
                            </div>
                        </Button>
                        <Button
                            variant={mode === 'practice' ? 'default' : 'outline'}
                            onClick={() => setMode('practice')}
                            className="flex flex-col items-center gap-2 h-auto py-4"
                        >
                            <Code className="h-5 w-5" />
                            <div className="text-center">
                                <div className="font-medium">Practice</div>
                                <div className="text-xs opacity-70">Learn by doing</div>
                            </div>
                        </Button>
                    </div>
                </div>
            )}

            {/* Content Area */}
            <div className="min-h-[400px]">
                {/* Learning Phase */}
                {phase === 'learning' && (
                    <div className="space-y-6">
                        <div className="prose prose-invert max-w-none">
                            <ReactMarkdown>{explanation}</ReactMarkdown>
                        </div>

                        <div className="flex gap-3">
                            <Button onClick={handleStartPractice} className="flex-1">
                                <ArrowRight className="h-4 w-4 mr-2" />
                                Start Practice
                            </Button>
                            <Button variant="outline" onClick={handleRetry}>
                                <RotateCcw className="h-4 w-4 mr-2" />
                                Different Style
                            </Button>
                        </div>
                    </div>
                )}

                {/* Practice Phase */}
                {phase === 'practice' && (
                    <div className="space-y-6">
                        <div className="bg-slate-800 rounded-lg p-6">
                            <div className="flex items-center justify-between mb-4">
                                <span className="text-sm text-slate-400">
                                    Question {currentQuestionIndex + 1} of {practiceQuestions.length}
                                </span>
                                <span className="text-sm text-slate-400">
                                    {answers.filter(a => a.correct).length} correct
                                </span>
                            </div>

                            <p className="text-lg text-white mb-6">
                                {practiceQuestions[currentQuestionIndex]}
                            </p>

                            <div className="space-y-3">
                                <Input
                                    value={studentAnswer}
                                    onChange={(e) => setStudentAnswer(e.target.value)}
                                    onKeyPress={(e) => e.key === 'Enter' && handleSubmitAnswer()}
                                    placeholder="Type your answer..."
                                    className="bg-slate-900 border-slate-600 text-white"
                                />
                                <Button onClick={handleSubmitAnswer} className="w-full">
                                    Submit Answer
                                </Button>
                            </div>
                        </div>

                        {/* Previous Answers */}
                        {answers.length > 0 && (
                            <div className="space-y-2">
                                <p className="text-sm text-slate-400">Previous Answers:</p>
                                {answers.map((answer, idx) => (
                                    <div
                                        key={idx}
                                        className="flex items-start gap-2 p-3 bg-slate-800 rounded"
                                    >
                                        {answer.correct ? (
                                            <CheckCircle className="h-5 w-5 text-green-400 shrink-0 mt-0.5" />
                                        ) : (
                                            <XCircle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
                                        )}
                                        <div className="flex-1">
                                            <p className="text-sm text-slate-300">{answer.answer}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Assessment/Loading Phase */}
                {phase === 'assessment' && isLoading && (
                    <div className="flex flex-col items-center justify-center py-20">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400 mb-4" />
                        <p className="text-slate-400">Assessing your mastery...</p>
                    </div>
                )}

                {/* Completed Phase */}
                {phase === 'completed' && (
                    <div className="text-center py-10">
                        <div className="mb-6">
                            <div className={`text-6xl font-bold mb-2 ${getMasteryColor(masteryLevel)}`}>
                                {masteryLevel}%
                            </div>
                            <p className="text-xl text-white mb-2">Mastery Level</p>
                            <p className="text-slate-400">{getMasteryMessage(masteryLevel)}</p>
                        </div>

                        <div className="flex gap-3 justify-center">
                            <Button onClick={handleRetry} variant="outline">
                                <RotateCcw className="h-4 w-4 mr-2" />
                                Practice Again
                            </Button>
                            {onClose && (
                                <Button onClick={onClose}>
                                    Complete Session
                                </Button>
                            )}
                        </div>
                    </div>
                )}

                {/* Loading State */}
                {isLoading && phase !== 'assessment' && (
                    <div className="flex items-center justify-center py-20">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400" />
                    </div>
                )}
            </div>
        </Card>
    );
}
