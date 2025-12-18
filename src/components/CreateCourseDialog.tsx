import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sparkles, Loader2, BrainCircuit, Rocket, ArrowRight } from "lucide-react";
import { generateRoadmap } from "@/lib/ai-service";
import { useAppStore } from "@/store/useAppStore";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import type { Category } from "@/types";

interface CreateCourseDialogProps {
    trigger?: React.ReactNode;
    className?: string;
}

export function CreateCourseDialog({ trigger, className }: CreateCourseDialogProps) {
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
            // Call generateRoadmap with correct parameters: (topic, duration, level, goal)
            const roadmapLevels = await generateRoadmap(
                topic,
                "1 month", // duration
                level,
                "Self-paced deep learning" // goal
            );

            // Convert RoadmapLevel[] to Category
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
                level: level as 'beginner' | 'intermediate' | 'advanced'
            };

            console.log("🎯 Generated Category:", newCategory);
            console.log("📚 Topics count:", newCategory.topics.length);
            console.log("📖 First topic subtopics:", newCategory.topics[0]?.subtopics);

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
                {trigger || (
                    <Button
                        className={cn(
                            "relative group overflow-hidden bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all rounded-2xl px-4 md:px-6 h-10 md:h-12",
                            className
                        )}
                    >
                        {/* Inner Gradient Glow */}
                        <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-indigo-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />

                        <div className="relative flex items-center gap-2 md:gap-2.5">
                            <div className="p-1 md:p-1.5 rounded-lg bg-indigo-500/20 text-indigo-400 group-hover:scale-110 transition-transform">
                                <Sparkles className="h-3.5 w-3.5 md:h-4 md:w-4" />
                            </div>
                            <span className="font-bold text-xs md:text-sm tracking-tight text-white/90">New Course</span>
                        </div>

                        {/* Bottom Light Sweep */}
                        <div className="absolute bottom-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-indigo-400/50 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-md bg-[#020617] border-white/10 p-0 overflow-hidden shadow-2xl">
                {/* Header with Visual Decor */}
                <div className="relative p-6 pb-4">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl -z-10" />
                    <DialogHeader>
                        <div className="flex items-center gap-3 mb-2">
                            <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20">
                                <BrainCircuit className="h-5 w-5 text-indigo-400" />
                            </div>
                            <DialogTitle className="text-xl font-bold tracking-tight text-white">Create New Course</DialogTitle>
                        </div>
                        <p className="text-xs text-slate-500 font-medium">What would you like to master today? Vortex AI will build a personalized roadmap.</p>
                    </DialogHeader>
                </div>

                <div className="px-6 pb-8 space-y-6">
                    {!isGenerating ? (
                        <div className="space-y-4">
                            <div className="relative group">
                                <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-2xl opacity-10 group-focus-within:opacity-30 transition-opacity" />
                                <Input
                                    placeholder="e.g. Advanced React Patterns, UI Design, Quantum Physics..."
                                    value={topic}
                                    onChange={(e) => setTopic(e.target.value)}
                                    // Removed duplicate onKeyDown since logic is handled in Button click too, keeping it simple.
                                    onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
                                    className="relative bg-white/5 border-white/5 rounded-t-2xl rounded-b-md h-14 px-5 text-white placeholder:text-slate-600 focus-visible:ring-0 focus-visible:border-indigo-500/50 transition-all font-medium"
                                    autoFocus
                                />
                            </div>

                            {/* Level Selection */}
                            <div className="grid grid-cols-3 gap-2 p-1 bg-white/5 rounded-xl border border-white/5">
                                {(['beginner', 'intermediate', 'advanced'] as const).map((l) => (
                                    <button
                                        key={l}
                                        onClick={() => setLevel(l)}
                                        className={cn(
                                            "h-9 rounded-lg text-xs font-medium capitalize transition-all duration-300",
                                            level === l
                                                ? "bg-indigo-600 text-white shadow-lg"
                                                : "text-slate-400 hover:text-white hover:bg-white/5"
                                        )}
                                    >
                                        {l}
                                    </button>
                                ))}
                            </div>

                            <Button
                                onClick={handleGenerate}
                                disabled={!topic.trim()}
                                className="w-full h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-lg shadow-indigo-600/20 group transition-all"
                            >
                                <span className="flex items-center gap-2">
                                    Initialize Course Roadmap
                                    <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                                </span>
                            </Button>
                        </div>
                    ) : (
                        <div className="py-12 flex flex-col items-center justify-center text-center space-y-6 animate-in fade-in zoom-in-95 duration-500">
                            <div className="relative">
                                <div className="absolute inset-0 bg-indigo-500/20 blur-3xl rounded-full" />
                                <div className="relative w-20 h-20 bg-white/5 border border-white/10 rounded-3xl flex items-center justify-center">
                                    <Loader2 className="h-8 w-8 text-indigo-400 animate-spin" />
                                </div>
                                <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-indigo-600 rounded-xl flex items-center justify-center border-2 border-[#020617] animate-bounce">
                                    <Rocket className="h-4 w-4 text-white" />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <h4 className="text-lg font-bold text-white tracking-tight">System Analyzing...</h4>
                                <p className="text-xs font-mono text-indigo-400/80 uppercase tracking-widest animate-pulse h-4">{statusMessage}</p>
                            </div>

                            {/* Loading Progress Bar Mock */}
                            <div className="w-48 h-1 bg-white/5 rounded-full overflow-hidden">
                                <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 w-1/3 animate-[progress-pulse_3s_infinite_ease-in-out]" />
                            </div>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
