import { useState, useEffect, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { generateQuiz } from '@/lib/ai-service';
import type { QuizQuestion } from '@/lib/ai-service';
import {
    Loader2, CheckCircle, XCircle, Award, RotateCcw,
    ArrowRight, Sparkles, Zap, Trophy, Brain
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import confetti from 'canvas-confetti';
import { useAppStore } from "@/store/useAppStore";

interface ModuleQuizProps {
    topic: any;
    subTopic: any;
    onComplete: (score: number) => void;
    onCancel: () => void;
    mode?: 'module' | 'grand_exam';
    courseTitle?: string;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

export function ModuleQuiz({ topic, subTopic, onComplete, onCancel, mode = 'module', courseTitle }: ModuleQuizProps) {
    const { saveQuizResult } = useAppStore();
    const [questions, setQuestions] = useState<QuizQuestion[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [score, setScore] = useState(0);
    const [showResult, setShowResult] = useState(false);
    const [loading, setLoading] = useState(true);
    const [selectedOption, setSelectedOption] = useState<number | null>(null);
    const [isAnswered, setIsAnswered] = useState(false);
    const [isExtending, setIsExtending] = useState(false);
    const [streak, setStreak] = useState(0);
    const [showStreakBurst, setShowStreakBurst] = useState(false);
    const streakRef = useRef(0);

    useEffect(() => { loadQuiz(); }, [topic.id, subTopic.id]);

    const loadQuiz = async () => {
        setLoading(true);
        try {
            const scope = mode === 'grand_exam' ? 'course' : 'module';
            const quizData = await generateQuiz(topic, subTopic, scope, courseTitle, 5);
            setQuestions(quizData);
            setCurrentIndex(0);
            setScore(0);
            setShowResult(false);
            setSelectedOption(null);
            setIsAnswered(false);
            setStreak(0);
            streakRef.current = 0;
        } catch (error) {
            console.error("Failed to load quiz", error);
        } finally {
            setLoading(false);
        }
    };

    const handleExtend = async (count: number) => {
        setIsExtending(true);
        try {
            const scope = mode === 'grand_exam' ? 'course' : 'module';
            const newQuestions = await generateQuiz(topic, subTopic, scope, courseTitle, count);
            const stamped = newQuestions.map((q, i) => ({ ...q, id: `ext-${Date.now()}-${i}` }));
            setQuestions(prev => [...prev, ...stamped]);
            setShowResult(false);
            setCurrentIndex(questions.length);
            setSelectedOption(null);
            setIsAnswered(false);
        } catch (error) {
            console.error("Failed to extend quiz", error);
        } finally {
            setIsExtending(false);
        }
    };

    const handleOptionClick = (index: number) => {
        if (isAnswered) return;
        setSelectedOption(index);
        setIsAnswered(true);

        const isCorrect = index === questions[currentIndex].correctAnswer;
        if (isCorrect) {
            setScore(prev => prev + 1);
            streakRef.current += 1;
            setStreak(streakRef.current);
            if (streakRef.current >= 2) {
                setShowStreakBurst(true);
                setTimeout(() => setShowStreakBurst(false), 1500);
            }
            confetti({ particleCount: 120, spread: 90, origin: { y: 0.65 }, colors: ['#22c55e', '#4ade80', '#ffffff', '#fbbf24'], scalar: 1.1 });
            setTimeout(() => {
                confetti({ particleCount: 40, angle: 60, spread: 50, origin: { x: 0 }, colors: ['#22c55e', '#ffffff'] });
                confetti({ particleCount: 40, angle: 120, spread: 50, origin: { x: 1 }, colors: ['#22c55e', '#ffffff'] });
            }, 100);
        } else {
            streakRef.current = 0;
            setStreak(0);
        }
    };

    const handleNext = () => {
        if (currentIndex < questions.length - 1) {
            setCurrentIndex(prev => prev + 1);
            setSelectedOption(null);
            setIsAnswered(false);
        } else {
            finishQuiz();
        }
    };

    const finishQuiz = () => {
        setShowResult(true);
        const finalScore = score;
        const percentage = Math.round((finalScore / questions.length) * 100);
        if (percentage >= 70) {
            confetti({ particleCount: 250, spread: 130, origin: { y: 0.55 }, colors: ['#6366f1', '#a855f7', '#ec4899', '#fbbf24', '#ffffff'] });
        }
        saveQuizResult({
            id: crypto.randomUUID(),
            subTopicId: subTopic.id,
            topicId: topic.id,
            categoryId: "curr-category",
            score: finalScore,
            totalQuestions: questions.length,
            percentage,
            timestamp: Date.now(),
            type: mode
        });
    };

    // ── Loading ────────────────────────────────────────────────────────────────
    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center h-full gap-6 p-8">
                <div className="relative">
                    <div className="absolute inset-0 bg-violet-500/30 blur-3xl rounded-full scale-150" />
                    <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-2xl shadow-violet-500/40">
                        <Brain className="w-9 h-9 text-white animate-pulse" />
                    </div>
                </div>
                <div className="text-center">
                    <h3 className="text-xl font-black text-white mb-1">Crafting Your Quiz</h3>
                    <p className="text-sm text-slate-400">Analysing <span className="text-violet-400 font-semibold">{subTopic.title}</span>...</p>
                </div>
                <div className="flex gap-1.5">
                    {[0, 1, 2].map(i => (
                        <motion.div
                            key={i}
                            animate={{ scale: [1, 1.4, 1], opacity: [0.4, 1, 0.4] }}
                            transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                            className="w-2 h-2 rounded-full bg-violet-400"
                        />
                    ))}
                </div>
            </div>
        );
    }

    // ── Result ─────────────────────────────────────────────────────────────────
    if (showResult) {
        const percentage = Math.round((score / questions.length) * 100);
        const passed = percentage >= 70;
        const grade = percentage >= 90 ? 'S' : percentage >= 80 ? 'A' : percentage >= 70 ? 'B' : percentage >= 50 ? 'C' : 'D';
        const gradeColor = percentage >= 90 ? 'text-yellow-400' : percentage >= 70 ? 'text-green-400' : 'text-slate-400';
        const gradeBg = percentage >= 90 ? 'from-yellow-500/20 to-amber-500/10 border-yellow-500/30' : percentage >= 70 ? 'from-green-500/20 to-emerald-500/10 border-green-500/30' : 'from-slate-700/30 to-slate-800/20 border-slate-600/30';

        return (
            <div className="flex flex-col items-center justify-center h-full overflow-y-auto no-scrollbar p-4 md:p-8">
                <motion.div
                    initial={{ scale: 0.8, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 200, damping: 20 }}
                    className="w-full max-w-md"
                >
                    {/* Grade Card */}
                    <div className={cn(
                        "relative rounded-3xl border bg-gradient-to-br p-6 md:p-8 mb-5 text-center overflow-hidden",
                        gradeBg
                    )}>
                        {/* Glow */}
                        <div className={cn(
                            "absolute inset-0 blur-3xl opacity-20 rounded-3xl",
                            passed ? "bg-green-500" : "bg-slate-600"
                        )} />

                        <div className="relative z-10">
                            {/* Trophy / Icon */}
                            <div className={cn(
                                "w-16 h-16 md:w-20 md:h-20 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-2xl",
                                passed ? "bg-gradient-to-br from-yellow-500 to-amber-600" : "bg-gradient-to-br from-slate-600 to-slate-700"
                            )}>
                                {passed ? <Trophy className="w-8 h-8 md:w-10 md:h-10 text-white" /> : <RotateCcw className="w-8 h-8 md:w-10 md:h-10 text-slate-300" />}
                            </div>

                            {/* Grade */}
                            <div className={cn("text-6xl md:text-8xl font-black mb-2 leading-none", gradeColor)}>
                                {grade}
                            </div>
                            <h2 className="text-xl md:text-2xl font-black text-white mb-1">
                                {passed ? "Quiz Mastered!" : "Keep Practicing"}
                            </h2>
                            <p className="text-slate-400 text-sm">
                                {score} / {questions.length} correct &nbsp;·&nbsp; {percentage}%
                            </p>
                        </div>
                    </div>

                    {/* Score Bar */}
                    <div className="bg-slate-800/60 rounded-2xl p-4 mb-5 border border-slate-700/50">
                        <div className="flex justify-between text-xs text-slate-500 mb-2 font-medium">
                            <span>Score</span>
                            <span>{percentage}%</span>
                        </div>
                        <div className="w-full bg-slate-700/50 rounded-full h-3 overflow-hidden">
                            <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${percentage}%` }}
                                transition={{ duration: 1, ease: 'easeOut', delay: 0.3 }}
                                className={cn(
                                    "h-full rounded-full",
                                    percentage >= 90 ? "bg-gradient-to-r from-yellow-500 to-amber-400"
                                        : percentage >= 70 ? "bg-gradient-to-r from-green-500 to-emerald-400"
                                            : "bg-gradient-to-r from-slate-500 to-slate-400"
                                )}
                            />
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col gap-3">
                        {questions.length < 50 && (
                            <Button
                                onClick={() => handleExtend(5)}
                                disabled={isExtending}
                                className="w-full h-12 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold shadow-lg shadow-violet-500/25 border-0 text-sm"
                            >
                                {isExtending
                                    ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Adding Questions...</>
                                    : <><Sparkles className="mr-2 h-4 w-4" />Continue (+5 Questions)</>
                                }
                            </Button>
                        )}
                        <div className="flex gap-3">
                            <Button
                                onClick={loadQuiz}
                                variant="outline"
                                className="flex-1 h-11 rounded-2xl border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white font-bold text-sm"
                            >
                                <RotateCcw className="mr-2 h-4 w-4" /> Restart
                            </Button>
                            <Button
                                onClick={() => onComplete(score)}
                                variant="ghost"
                                className="flex-1 h-11 rounded-2xl text-slate-500 hover:text-white hover:bg-slate-800 font-bold text-sm"
                            >
                                Exit
                            </Button>
                        </div>
                    </div>

                    <p className="text-center text-xs text-slate-700 mt-4">{questions.length} / 50 questions used</p>
                </motion.div>
            </div>
        );
    }

    // ── Question ───────────────────────────────────────────────────────────────
    const currentQ = questions[currentIndex];
    const progress = ((currentIndex + 1) / questions.length) * 100;

    return (
        <div className="h-full flex flex-col bg-[#080c1a] overflow-hidden">

            {/* ── Top Bar ── */}
            <div className="shrink-0 px-4 pt-4 pb-3">
                {/* Meta row */}
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/30">
                            <Zap className="w-4 h-4 text-white" />
                        </div>
                        <div>
                            <p className="text-[10px] font-black uppercase tracking-widest text-violet-400">
                                {mode === 'grand_exam' ? 'Grand Exam' : 'Quiz'}
                            </p>
                            <p className="text-[10px] text-slate-500 truncate max-w-[140px]">{subTopic.title}</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {/* Streak badge */}
                        <AnimatePresence>
                            {streak >= 2 && (
                                <motion.div
                                    initial={{ scale: 0, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0, opacity: 0 }}
                                    className="flex items-center gap-1 bg-orange-500/20 border border-orange-500/30 rounded-full px-2.5 py-1"
                                >
                                    <span className="text-orange-400 text-xs">🔥</span>
                                    <span className="text-orange-300 text-[10px] font-black">{streak}x</span>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Score */}
                        <div className="bg-slate-800/80 border border-slate-700/50 rounded-full px-3 py-1 flex items-center gap-1.5">
                            <div className="w-1.5 h-1.5 rounded-full bg-green-400" />
                            <span className="text-xs font-black text-white">{score}</span>
                            <span className="text-xs text-slate-500">/ {questions.length}</span>
                        </div>
                    </div>
                </div>

                {/* Progress bar */}
                <div className="relative w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <motion.div
                        animate={{ width: `${progress}%` }}
                        transition={{ duration: 0.5, ease: 'easeOut' }}
                        className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-violet-500 to-indigo-400"
                    />
                </div>
                <div className="flex justify-between mt-1">
                    <span className="text-[9px] text-slate-600 font-bold">Q{currentIndex + 1}</span>
                    <span className="text-[9px] text-slate-600 font-bold">{Math.round(progress)}%</span>
                </div>
            </div>

            {/* ── Streak Burst ── */}
            <AnimatePresence>
                {showStreakBurst && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.5, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.5, y: -20 }}
                        className="absolute top-1/3 left-1/2 -translate-x-1/2 z-50 pointer-events-none"
                    >
                        <div className="bg-gradient-to-r from-orange-500 to-yellow-500 text-white font-black text-lg px-6 py-3 rounded-2xl shadow-2xl shadow-orange-500/40">
                            🔥 {streak}x Streak!
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ── Scrollable Content ── */}
            <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-2">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={currentQ.id}
                        initial={{ x: 30, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        exit={{ x: -30, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                    >
                        {/* Question Card */}
                        <div className="relative rounded-3xl bg-gradient-to-br from-slate-800/60 to-slate-900/80 border border-slate-700/40 p-5 md:p-7 mb-4 shadow-2xl backdrop-blur-xl overflow-hidden">
                            {/* Decorative glow */}
                            <div className="absolute -top-10 -right-10 w-40 h-40 bg-violet-600/10 rounded-full blur-3xl pointer-events-none" />
                            <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

                            <div className="relative z-10">
                                <p className="text-sm md:text-base font-semibold text-white leading-relaxed">
                                    {currentQ.question}
                                </p>
                            </div>
                        </div>

                        {/* Options */}
                        <div className="space-y-2.5 md:space-y-3">
                            {currentQ.options.map((option, idx) => {
                                const isCorrect = idx === currentQ.correctAnswer;
                                const isSelected = idx === selectedOption;
                                const answeredCorrectly = isAnswered && selectedOption === currentQ.correctAnswer;

                                // Hide logic:
                                // - Correct answer: only show the correct option
                                // - Wrong answer: show correct + selected wrong, hide rest
                                if (isAnswered) {
                                    if (answeredCorrectly && !isCorrect) return null;
                                    if (!answeredCorrectly && !isCorrect && !isSelected) return null;
                                }

                                let cardStyle = "border-slate-700/50 bg-slate-800/40 hover:border-violet-500/50 hover:bg-slate-800/70 hover:shadow-lg hover:shadow-violet-500/10 active:scale-[0.98]";
                                let labelStyle = "bg-slate-700/60 text-slate-400";
                                let textStyle = "text-slate-300";
                                let icon = null;

                                if (isAnswered) {
                                    if (isCorrect) {
                                        cardStyle = "border-green-500/60 bg-gradient-to-r from-green-500/15 to-emerald-500/10 shadow-xl shadow-green-500/25";
                                        labelStyle = "bg-green-500 text-white";
                                        textStyle = "text-green-200 font-semibold";
                                        icon = <CheckCircle className="w-5 h-5 text-green-400 shrink-0 animate-bounce" />;
                                    } else if (isSelected) {
                                        cardStyle = "border-red-500/60 bg-gradient-to-r from-red-500/15 to-rose-500/10";
                                        labelStyle = "bg-red-500 text-white";
                                        textStyle = "text-red-200";
                                        icon = <XCircle className="w-5 h-5 text-red-400 shrink-0" />;
                                    }
                                }

                                return (
                                    <motion.button
                                        key={idx}
                                        whileTap={!isAnswered ? { scale: 0.97 } : {}}
                                        onClick={() => handleOptionClick(idx)}
                                        disabled={isAnswered}
                                        className={cn(
                                            "w-full text-left rounded-2xl border-2 transition-all duration-200 flex items-center gap-3 p-3 md:p-4 group",
                                            cardStyle
                                        )}
                                    >
                                        {/* Label badge */}
                                        <div className={cn(
                                            "w-8 h-8 md:w-9 md:h-9 rounded-xl flex items-center justify-center text-xs font-black shrink-0 transition-all",
                                            labelStyle
                                        )}>
                                            {OPTION_LABELS[idx]}
                                        </div>
                                        <span className={cn("flex-1 text-sm md:text-base font-medium leading-snug", textStyle)}>
                                            {option}
                                        </span>
                                        {icon}
                                    </motion.button>
                                );
                            })}
                        </div>

                        {/* Explanation */}
                        <AnimatePresence>
                            {isAnswered && (
                                <motion.div
                                    key="explanation"
                                    initial={{ opacity: 0, scale: 0.94, y: 10, filter: 'blur(6px)' }}
                                    animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
                                    exit={{ opacity: 0, scale: 0.94, y: 10, filter: 'blur(6px)' }}
                                    transition={{ type: 'spring', stiffness: 280, damping: 24, delay: 0.25 }}
                                    className="mt-4 rounded-2xl bg-gradient-to-br from-blue-900/30 to-indigo-900/20 border border-blue-500/20 p-4 md:p-5 overflow-hidden"
                                >
                                    <div className="flex items-center gap-2 mb-2">
                                        <div className="w-6 h-6 rounded-lg bg-blue-500/20 flex items-center justify-center">
                                            <Award className="w-3.5 h-3.5 text-blue-400" />
                                        </div>
                                        <span className="text-[10px] font-black uppercase tracking-widest text-blue-400">Explanation</span>
                                    </div>
                                    <p className="text-xs md:text-sm text-blue-200/80 leading-relaxed">{currentQ.explanation}</p>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </motion.div>
                </AnimatePresence>
            </div>

            {/* ── Footer ── */}
            <div className="shrink-0 px-4 pb-5 pt-3 bg-gradient-to-t from-[#080c1a] to-transparent">
                <motion.div whileTap={isAnswered ? { scale: 0.97 } : {}}>
                    <Button
                        onClick={handleNext}
                        disabled={!isAnswered}
                        className={cn(
                            "w-full h-13 md:h-14 rounded-2xl font-black text-sm md:text-base transition-all duration-300 shadow-2xl border-0",
                            isAnswered
                                ? "bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white shadow-violet-500/30"
                                : "bg-slate-800/50 text-slate-600 cursor-not-allowed"
                        )}
                    >
                        {currentIndex === questions.length - 1 ? (
                            <><Trophy className="mr-2 h-4 w-4" />Finish Quiz</>
                        ) : (
                            <>Next Question <ArrowRight className="ml-2 h-4 w-4" /></>
                        )}
                    </Button>
                </motion.div>
            </div>
        </div>
    );
}
