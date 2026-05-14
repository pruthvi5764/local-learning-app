import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sparkles, Loader2, BrainCircuit, Rocket, ArrowRight, Layers, Target, Wand2 } from "lucide-react";
import { generateRoadmap } from "@/lib/ai-service";
import { useAppStore } from "@/store/useAppStore";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import type { Category } from "@/types";

interface CreateCourseDialogProps {
    trigger?: React.ReactNode;
    children?: React.ReactNode;
    className?: string;
}

export function CreateCourseDialog({ trigger, children, className }: CreateCourseDialogProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [topic, setTopic] = useState("");
    const [level, setLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
    const [isGenerating, setIsGenerating] = useState(false);
    const [statusMessage, setStatusMessage] = useState("");

    const { addCategory, syncToCloud } = useAppStore();
    const navigate = useNavigate();

    const statusMessages = [
        "Analyzing topic depth...",
        "Architecting neural pathways...",
        "Sourcing intelligence nodes...",
        "Optimizing learning sequence...",
        "Finalizing roadmap structure..."
    ];

    const handleGenerate = async () => {
        if (!topic.trim()) return;

        setIsGenerating(true);
        let msgIndex = 0;
        const interval = setInterval(() => {
            setStatusMessage(statusMessages[msgIndex % statusMessages.length]);
            msgIndex++;
        }, 1500);

        try {
            const roadmapLevels = await generateRoadmap(
                topic,
                "1 month",
                level,
                "Self-paced deep learning"
            );

            const newCategory: Category = {
                id: `roadmap-${Date.now()}`,
                title: topic,
                icon: "📚",
                topics: roadmapLevels.flatMap((level, levelIndex) =>
                    level.topics.map((t, topicIndex) => ({
                        id: `${level.id}-topic-${topicIndex}`,
                        title: t.title,
                        description: t.description,
                        estimatedHours: t.estimatedHours || 2,
                        moduleTitle: level.title,
                        subtopics: ((t as any).lessons && (t as any).lessons.length > 0)
                            ? (t as any).lessons.map((l: any, lIndex: number) => ({
                                id: `${level.id}-topic-${topicIndex}-lesson-${lIndex}`,
                                title: l.title,
                                description: l.description,
                                estimatedMinutes: l.estimatedMinutes || 30,
                                isCompleted: false,
                                type: (lIndex === (t as any).lessons.length - 1) ? 'exercise' : 'explanation'
                            }))
                            : [
                                {
                                    id: `${level.id}-topic-${topicIndex}-lesson-0`,
                                    title: `Introduction to ${t.title}`,
                                    description: `Basics and overview of ${t.title}`,
                                    estimatedMinutes: 20,
                                    isCompleted: false,
                                    type: 'explanation'
                                },
                                {
                                    id: `${level.id}-topic-${topicIndex}-lesson-1`,
                                    title: `${t.title} Core Concepts`,
                                    description: `In-depth look at ${t.title}`,
                                    estimatedMinutes: 40,
                                    isCompleted: false,
                                    type: 'explanation'
                                },
                                {
                                    id: `${level.id}-topic-${topicIndex}-lesson-2`,
                                    title: `${t.title} Practical Lab`,
                                    description: `Hands-on practice with ${t.title}`,
                                    estimatedMinutes: 30,
                                    isCompleted: false,
                                    type: 'exercise'
                                }
                            ],
                        progress: 0
                    }))
                ),
                totalProgress: 0,
                level: level as 'beginner' | 'intermediate' | 'advanced',
                imageUrl: `https://image.pollinations.ai/prompt/${encodeURIComponent(topic)}%20minimalistic%20abstract%20digital%20learning%20art%20dark%20ui%20aesthetic%20high%20resolution?width=1200&height=600&nologo=true&seed=${Math.floor(Math.random() * 1000)}`
            };

            addCategory(newCategory);
            await syncToCloud();

            setIsOpen(false);
            setTopic("");
            navigate(`/category/${newCategory.id}`);
        } catch (error) {
            console.error("Generation failed:", error);
            setStatusMessage("Generation failed. Please try again.");
        } finally {
            clearInterval(interval);
            setIsGenerating(false);
            setStatusMessage("");
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                {trigger || children || (
                    <Button
                        className={cn(
                            "relative group overflow-hidden bg-[#1e1b4b]/50 border border-indigo-500/30 hover:bg-indigo-500/20 hover:border-indigo-400/50 transition-all duration-300 rounded-xl px-5 h-10 shadow-[0_0_15px_rgba(99,102,241,0.15)]",
                            className
                        )}
                    >
                        {/* Shimmer Effect */}
                        <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full bg-gradient-to-r from-transparent via-indigo-400/10 to-transparent transition-transform duration-1000 ease-in-out pointer-events-none" />

                        <div className="flex items-center gap-2.5">
                            <Sparkles className="h-4 w-4 text-indigo-300 group-hover:text-indigo-200 transition-colors" />
                            <span className="font-medium text-sm text-indigo-100 group-hover:text-white tracking-wide font-outfit">New Course</span>
                        </div>
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[480px] bg-[#0a0a16]/95 border-white/10 p-0 overflow-hidden shadow-2xl backdrop-blur-3xl ring-1 ring-white/5 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 duration-300">

                {/* Background Atmosphere */}
                <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-indigo-600/10 rounded-full blur-[100px] -z-10 pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-purple-600/10 rounded-full blur-[80px] -z-10 pointer-events-none" />

                {/* Header */}
                <div className="relative p-8 pb-2">
                    <DialogHeader>
                        <div className="flex items-center gap-4 mb-3">
                            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 flex items-center justify-center shadow-[0_0_20px_rgba(99,102,241,0.2)]">
                                <BrainCircuit className="h-6 w-6 text-indigo-300" />
                            </div>
                            <div>
                                <DialogTitle className="text-2xl font-light tracking-wide text-white font-outfit">
                                    Architect New Path
                                </DialogTitle>
                                <p className="text-sm text-slate-400 font-light mt-1">
                                    Define your objective. AI will construct the curriculum.
                                </p>
                            </div>
                        </div>
                    </DialogHeader>
                </div>

                <div className="px-8 pb-10 pt-4">
                    {!isGenerating ? (
                        <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">

                            {/* Input Field */}
                            <div className="space-y-3">
                                <label className="text-xs font-bold text-indigo-300/80 uppercase tracking-widest ml-1">Learning Objective</label>
                                <div className="relative group/input">
                                    <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl opacity-20 group-focus-within/input:opacity-50 blur transition-opacity duration-500" />
                                    <div className="relative">
                                        <Input
                                            placeholder="e.g. Quantum Computing, French History..."
                                            value={topic}
                                            onChange={(e) => setTopic(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
                                            className="bg-[#05060f] border-white/5 rounded-xl h-14 px-5 text-lg font-light text-white placeholder:text-slate-600 focus-visible:ring-0 focus-visible:border-indigo-500/50 transition-all shadow-inner"
                                            autoFocus
                                        />
                                        <div className="absolute right-4 top-1/2 -translate-y-1/2 p-1.5 rounded-lg bg-white/5">
                                            <Wand2 className="h-4 w-4 text-indigo-400" />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Level Selection */}
                            <div className="space-y-3">
                                <label className="text-xs font-bold text-indigo-300/80 uppercase tracking-widest ml-1">Depth Calibration</label>
                                <div className="grid grid-cols-3 gap-3">
                                    {(['beginner', 'intermediate', 'advanced'] as const).map((l) => (
                                        <button
                                            key={l}
                                            onClick={() => setLevel(l)}
                                            className={cn(
                                                "h-12 rounded-xl text-sm font-medium transition-all duration-300 border flex flex-col items-center justify-center gap-1",
                                                level === l
                                                    ? "bg-indigo-600/20 border-indigo-500/50 text-indigo-200 shadow-[0_0_15px_rgba(99,102,241,0.2)] scale-[1.02]"
                                                    : "bg-white/5 border-white/5 text-slate-500 hover:bg-white/10 hover:text-slate-300 hover:border-white/10"
                                            )}
                                        >
                                            <span className="capitalize">{l}</span>
                                            {/* Level Dots */}
                                            <div className="flex gap-1 opacity-50">
                                                <div className={cn("w-1 h-1 rounded-full", level === l ? "bg-indigo-400" : "bg-slate-600")} />
                                                <div className={cn("w-1 h-1 rounded-full", (l === 'intermediate' || l === 'advanced') && level === l ? "bg-indigo-400" : "bg-slate-600")} />
                                                <div className={cn("w-1 h-1 rounded-full", l === 'advanced' && level === l ? "bg-indigo-400" : "bg-slate-600")} />
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Action Button */}
                            <Button
                                onClick={handleGenerate}
                                disabled={!topic.trim()}
                                className="w-full h-14 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-medium text-lg shadow-[0_0_25px_rgba(79,70,229,0.3)] hover:shadow-[0_0_35px_rgba(79,70,229,0.5)] transition-all duration-300 group relative overflow-hidden disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <span className="relative z-10 flex items-center gap-3">
                                    Initialize Course
                                    <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                                </span>
                                {/* Button Shine */}
                                <div className="absolute top-0 -left-full w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12 group-hover:animate-shine" />
                            </Button>
                        </div>
                    ) : (
                        <div className="py-8 flex flex-col items-center justify-center text-center space-y-8 animate-in fade-in zoom-in-95 duration-700">

                            {/* Animated Scanner Hub */}
                            <div className="relative">
                                <div className="absolute inset-0 bg-indigo-500/30 blur-[60px] rounded-full animate-pulse-slow" />
                                <div className="relative w-32 h-32">
                                    {/* Rotating Rings */}
                                    <div className="absolute inset-0 border-2 border-indigo-500/30 rounded-full animate-[spin_8s_linear_infinite]" />
                                    <div className="absolute inset-4 border border-purple-500/30 rounded-full animate-[spin_12s_linear_infinite_reverse]" />

                                    {/* Center Logic Core */}
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <div className="w-16 h-16 bg-[#0a0a16] rounded-2xl border border-indigo-400/30 flex items-center justify-center shadow-[0_0_20px_rgba(99,102,241,0.4)]">
                                            <Loader2 className="h-8 w-8 text-indigo-400 animate-spin" />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-3 max-w-xs mx-auto">
                                <h4 className="text-xl font-light text-white tracking-wide font-outfit">Synthesizing Data</h4>
                                <div className="h-px w-full bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent" />
                                <p className="text-sm font-mono text-indigo-300/70 h-6 leading-relaxed">
                                    {statusMessage}
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
