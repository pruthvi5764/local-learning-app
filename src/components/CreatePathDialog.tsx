import { useState } from "react";
import { Plus, Wand2, Route, ArrowRight, Loader2, Sparkles } from "lucide-react";
import { v4 as uuidv4 } from 'uuid';
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { generateRoadmap } from "@/lib/ai-service";
import { mapRoadmapToTopics } from "@/lib/roadmapMapper";
import { useAppStore } from "@/store/useAppStore";
import type { Category } from "@/types";
import { cn } from "@/lib/utils";

export function CreatePathDialog({ trigger }: { trigger?: React.ReactNode }) {
    const [open, setOpen] = useState(false);
    const [topic, setTopic] = useState("");
    const [level, setLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const { addCategory } = useAppStore();

    const handleGenerate = async () => {
        if (!topic.trim()) return;

        setLoading(true);                                                                                                                                                                                                                                                                                                                                                                                           
        setError(null);

        try {
            const roadmap = await generateRoadmap(topic, "1 week", level);
            const topics = mapRoadmapToTopics(roadmap);

            const newCategory: Category = {
                id: uuidv4(),
                title: topic,
                icon: 'BookOpen',
                topics,
                totalProgress: 0,
                level
            };

            addCategory(newCategory);
            setOpen(false);
            setTopic("");
            setLevel('beginner');
        } catch (err) {
            console.error(err);
            setError("Failed to generate roadmap. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger ? trigger : (
                    <Button
                        variant="ghost"
                        className="gap-2 border border-dashed border-white/20 hover:bg-white/5 hover:border-indigo-500/50 text-slate-400 hover:text-indigo-300 transition-all rounded-xl h-12 px-6 w-full"
                    >
                        <Plus className="h-4 w-4" />
                        <span className="font-light">New Learning Path</span>
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[480px] bg-[#0a0a16]/95 border-white/10 p-0 overflow-hidden shadow-2xl backdrop-blur-3xl ring-1 ring-white/5 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 duration-300">

                {/* Background Atmosphere */}
                <div className="absolute top-0 left-0 w-[400px] h-[400px] bg-indigo-900/10 rounded-full blur-[100px] -z-10 pointer-events-none" />

                <div className="p-8 pb-4 relative">
                    <DialogHeader>
                        <div className="flex items-center gap-4 mb-2">
                            <div className="h-10 w-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                                <Route className="h-5 w-5 text-indigo-400" />
                            </div>
                            <div>
                                <DialogTitle className="text-xl font-light tracking-wide text-white font-outfit">Create Learning Path</DialogTitle>
                                <p className="text-xs text-slate-400 font-light mt-1">
                                    Quickly generate a structured guide for any topic.
                                </p>
                            </div>
                        </div>
                    </DialogHeader>
                </div>

                <div className="px-8 pb-8 space-y-6">
                    {!loading ? (
                        <>
                            {/* Topic Input */}
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-indigo-300/80 uppercase tracking-widest ml-1">Topic</label>
                                <div className="relative group/input">
                                    <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500/50 to-purple-600/50 rounded-xl opacity-0 group-focus-within/input:opacity-100 blur transition-opacity duration-500" />
                                    <Input
                                        placeholder="e.g. Python, Machine Learning..."
                                        value={topic}
                                        onChange={(e) => setTopic(e.target.value)}
                                        onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
                                        className="relative bg-[#05060f] border-white/10 rounded-xl h-12 px-4 text-white placeholder:text-slate-600 focus-visible:ring-0 transition-all font-light"
                                    />
                                </div>
                            </div>

                            {/* Level Selectors */}
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-indigo-300/80 uppercase tracking-widest ml-1">Difficulty</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {(['beginner', 'intermediate', 'advanced'] as const).map((l) => (
                                        <button
                                            key={l}
                                            onClick={() => setLevel(l)}
                                            className={cn(
                                                "h-10 rounded-lg text-xs font-medium capitalize transition-all duration-200 border",
                                                level === l
                                                    ? "bg-indigo-600/20 border-indigo-500/50 text-indigo-200"
                                                    : "bg-white/5 border-white/5 text-slate-500 hover:bg-white/10 hover:text-white"
                                            )}
                                        >
                                            {l}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {error && (
                                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-200 text-xs flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                                    {error}
                                </div>
                            )}

                            <Button
                                onClick={handleGenerate}
                                disabled={!topic.trim()}
                                className="w-full h-12 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium shadow-lg shadow-indigo-500/20 transition-all duration-300"
                            >
                                Generate Path
                                <Wand2 className="h-4 w-4 ml-2" />
                            </Button>
                        </>
                    ) : (
                        <div className="py-8 flex flex-col items-center justify-center text-center space-y-4">
                            <div className="relative">
                                <div className="absolute inset-0 bg-indigo-500/30 blur-2xl rounded-full" />
                                <Loader2 className="h-10 w-10 text-indigo-400 animate-spin relative z-10" />
                            </div>
                            <p className="text-sm font-light text-indigo-200 animate-pulse">Generating your path...</p>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
