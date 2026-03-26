import { useNavigate } from "react-router-dom";
import { Zap, BrainCircuit, BookOpen, ArrowRight } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/store/useAppStore";
import { MindMapGenerator } from "@/components/Dashboard/MindMapGenerator";

export function ActionGrid() {
    const navigate = useNavigate();
    const { createQuickNote } = useAppStore();

    // Quick Note State
    const [topic, setTopic] = useState("");
    const [isNoteOpen, setIsNoteOpen] = useState(false);
    const [isMindMapOpen, setIsMindMapOpen] = useState(false);

    const handleQuickNote = (mode: 'concise' | 'deep') => {
        if (!topic.trim()) return;
        const { categoryId, topicId, subTopicId } = createQuickNote(topic);
        localStorage.setItem('quickNotesMode', mode);
        setIsNoteOpen(false);
        navigate(`/category/${categoryId}/topic/${topicId}/lesson/${subTopicId}`);
    };

    return (
        <>
            <div id="action-grid" className="grid grid-cols-2 gap-4 mb-6 mx-4">
                {/* Quick Note Card - Minimal */}
                <button
                    onClick={() => setIsNoteOpen(true)}
                    className="group relative overflow-hidden rounded-[2rem] p-6 h-44 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-all text-left flex flex-col justify-between"
                >
                    <div className="flex justify-between items-start">
                        <div className="h-12 w-12 rounded-2xl bg-violet-50 dark:bg-violet-500/10 flex items-center justify-center text-violet-600 dark:text-violet-400 group-active:scale-95 transition-transform">
                            <Zap className="h-6 w-6" />
                        </div>
                        <div className="h-8 w-8 rounded-full border border-slate-100 dark:border-slate-800 flex items-center justify-center text-slate-300 group-hover:text-slate-500 transition-colors">
                            <ArrowRight className="h-4 w-4" />
                        </div>
                    </div>

                    <div>
                        <h3 className="font-bold text-lg text-slate-900 dark:text-slate-50 leading-tight mb-1">
                            Quick<br />Lesson
                        </h3>
                        <p className="text-[11px] font-medium text-slate-400 leading-snug">
                            Generate concise AI summaries instantly
                        </p>
                    </div>
                </button>

                {/* Mind Map Card - Minimal */}
                <button
                    onClick={() => setIsMindMapOpen(true)}
                    className="group relative overflow-hidden rounded-[2rem] p-6 h-44 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-all text-left flex flex-col justify-between"
                >
                    <div className="flex justify-between items-start">
                        <div className="h-12 w-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 group-active:scale-95 transition-transform">
                            <BrainCircuit className="h-6 w-6" />
                        </div>
                        <div className="h-8 w-8 rounded-full border border-slate-100 dark:border-slate-800 flex items-center justify-center text-slate-300 group-hover:text-slate-500 transition-colors">
                            <ArrowRight className="h-4 w-4" />
                        </div>
                    </div>

                    <div>
                        <h3 className="font-bold text-lg text-slate-900 dark:text-slate-50 leading-tight mb-1">
                            Mind<br />Map
                        </h3>
                        <p className="text-[11px] font-medium text-slate-400 leading-snug">
                            Visualize complex topics with AI
                        </p>
                    </div>
                </button>
            </div>

            {/* Quick Note Dialog */}
            <Dialog open={isNoteOpen} onOpenChange={setIsNoteOpen}>
                <DialogContent className="w-[90%] rounded-3xl">
                    <DialogHeader>
                        <DialogTitle>Quick Lesson</DialogTitle>
                        <DialogDescription>What do you want to learn today?</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 mt-2">
                        <Input
                            placeholder="Enter a topic..."
                            value={topic}
                            onChange={(e) => setTopic(e.target.value)}
                            className="bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                        />
                        <div className="grid grid-cols-2 gap-3">
                            <Button
                                onClick={() => handleQuickNote('concise')}
                                variant="outline"
                                className="h-auto py-4 flex flex-col gap-1 hover:bg-violet-50 hover:text-violet-600 hover:border-violet-200 dark:hover:bg-violet-950/30"
                            >
                                <Zap className="h-4 w-4" />
                                <span className="text-xs">Fast</span>
                            </Button>
                            <Button
                                onClick={() => handleQuickNote('deep')}
                                variant="outline"
                                className="h-auto py-4 flex flex-col gap-1 hover:bg-slate-50 hover:text-slate-600 hover:border-slate-200 dark:hover:bg-slate-800"
                            >
                                <BookOpen className="h-4 w-4" />
                                <span className="text-xs">Deep</span>
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Mind Map Dialog */}
            <Dialog open={isMindMapOpen} onOpenChange={setIsMindMapOpen}>
                <DialogContent className="w-full h-[90%] max-w-none m-0 p-0 rounded-t-[2rem] md:rounded-lg bg-slate-50 dark:bg-slate-950 border-none bottom-0 top-auto translate-y-0 data-[state=closed]:translate-y-full transition-transform duration-300 fixed">
                    <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="h-8 w-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600">
                                <BrainCircuit className="h-4 w-4" />
                            </div>
                            <h3 className="font-bold text-slate-900 dark:text-white">Mind Map</h3>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => setIsMindMapOpen(false)} className="rounded-full h-8 w-8 p-0">
                            <span className="sr-only">Close</span>
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                        </Button>
                    </div>
                    <div className="flex-1 h-full overflow-hidden bg-white dark:bg-slate-900">
                        <MindMapGenerator />
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
