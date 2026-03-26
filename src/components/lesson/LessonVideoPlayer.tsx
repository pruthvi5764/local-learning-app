import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BrainCircuit, Layout, Maximize, Move, Search, Sparkles, Video, X } from "lucide-react";
import { motion } from "framer-motion";
import { MarkdownRenderer } from "./MarkdownRenderer";
import type { VideoFeedback } from "@/types";

interface LessonVideoPlayerProps {
    videoId: string | null;
    startTime?: number;
    isVideoLoading: boolean;
    generateVideo: () => void;
    // HUD Props
    isHudVisible: boolean;
    setIsHudVisible: (visible: boolean) => void;
    hudMode: string;
    setHudMode: (mode: string) => void;
    setIsSearchOpen: (open: boolean) => void;
    videoContent: string | null;
    theme?: 'light' | 'sepia' | 'dark';
    onFeedback?: (helpful: boolean) => void;
    currentFeedback?: VideoFeedback;
}

export const LessonVideoPlayer = ({
    videoId,
    startTime = 0,
    isVideoLoading,
    generateVideo,
    isHudVisible,
    setIsHudVisible,
    hudMode,
    setHudMode,
    setIsSearchOpen,
    videoContent,
    theme = 'dark',
    onFeedback,
    currentFeedback
}: LessonVideoPlayerProps) => {
    return (
        <div className="absolute inset-0 bg-black overflow-hidden animate-in fade-in zoom-in-95 duration-700 flex">

            {/* 1. Video Container (Flexible) */}
            <div className={cn(
                "relative transition-all duration-500 flex items-center justify-center bg-black/90",
                hudMode === 'split' && isHudVisible ? "w-[70%] h-full border-r border-white/10" : "flex-1 w-full h-full"
            )}>
                {/* Vignette Overlay */}
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.8)_100%)] pointer-events-none z-10" />

                {/* Video Player */}
                <div className={cn(
                    "relative shadow-[0_0_150px_rgba(6,182,212,0.1)] overflow-hidden ring-1 ring-white/10 group transition-all duration-500",
                    hudMode === 'split' ? "w-full h-full rounded-none" : "w-[90%] max-h-[85%] aspect-video rounded-2xl"
                )}>
                    {isVideoLoading ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center space-y-6 bg-zinc-950">
                            <div className="relative">
                                <div className="absolute inset-0 rounded-full bg-cyan-500/20 blur-[50px] animate-pulse" />
                                <Sparkles className="relative h-16 w-16 text-cyan-400 animate-spin-slow" />
                            </div>
                            <p className="text-cyan-200 font-mono text-sm tracking-[0.3em] uppercase animate-pulse">Establishing Neural Link...</p>
                        </div>
                    ) : videoId ? (
                        <iframe
                            width="100%" height="100%"
                            src={`https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1&controls=1${startTime > 0 ? `&start=${startTime}` : ''}`}
                            title="Video player" frameBorder="0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen className="w-full h-full"
                        />
                    ) : (
                        <div className="absolute inset-0 flex items-center justify-center bg-zinc-950/20">
                            <Button
                                size="lg"
                                className="h-24 px-16 text-2xl font-bold rounded-full bg-white/5 hover:bg-cyan-500/10 border border-white/10 hover:border-cyan-500/50 backdrop-blur-md transition-all hover:scale-105 hover:shadow-[0_0_50px_rgba(6,182,212,0.3)] group"
                                onClick={generateVideo}
                            >
                                <Video className="mr-4 h-10 w-10 text-cyan-400 group-hover:animate-pulse" />
                                <span className="bg-gradient-to-r from-white to-cyan-200 bg-clip-text text-transparent tracking-wide">Initialize Neural Stream</span>
                            </Button>
                        </div>
                    )}
                </div>

                {/* Re-Open HUD Button */}
                {!isHudVisible && (
                    <div className="absolute top-6 right-6 z-30">
                        <Button
                            size="sm"
                            onClick={() => setIsHudVisible(true)}
                            className="bg-black/50 hover:bg-cyan-950/50 text-cyan-200 border border-cyan-500/30 backdrop-blur-md transition-all hover:scale-105"
                        >
                            <BrainCircuit className="h-4 w-4 mr-2" />
                            CONTEXT LINK
                        </Button>
                    </div>
                )}
            </div>

            {/* 2. HUD Panel (Draggable/Split) */}
            {isHudVisible && (
                <motion.div
                    drag={hudMode === 'floating'}
                    dragMomentum={false}
                    // Free drag constraints (window)
                    dragConstraints={{ top: 0, left: 0, right: 0, bottom: 0 }}
                    dragElastic={0.1}
                    className={cn(
                        "z-50 flex flex-col transition-all duration-300",
                        hudMode === 'split'
                            ? "w-[30%] h-full relative border-l border-white/10 bg-black/95"
                            : "absolute top-24 bottom-8 right-8 w-[380px] rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,0.7)]"
                    )}
                >
                    <div className={cn(
                        "flex-1 flex flex-col overflow-hidden backdrop-blur-2xl group/panel h-full",
                        hudMode === 'floating' ? "bg-black/80 rounded-3xl border border-white/10 hover:border-cyan-500/50 transition-colors" : ""
                    )}>

                        {/* HUD Header */}
                        <div className="p-3 bg-gradient-to-r from-white/5 to-transparent border-b border-white/5 flex items-center justify-between cursor-grab active:cursor-grabbing">
                            <div className="flex items-center gap-2">
                                <div className="h-6 w-6 rounded bg-cyan-950/50 flex items-center justify-center border border-cyan-500/20">
                                    <BrainCircuit className="w-3.5 h-3.5 text-cyan-400" />
                                </div>
                                <div>
                                    <h3 className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-cyan-200">Context_Link</h3>
                                </div>
                            </div>

                            {/* HUD Controls */}
                            <div className="flex items-center gap-1" onPointerDownCapture={(e) => e.stopPropagation()}>
                                <Button
                                    variant="ghost" size="icon"
                                    className="h-7 w-7 text-slate-400 hover:text-white hover:bg-white/10 rounded-md"
                                    onClick={() => setHudMode(hudMode === 'floating' ? 'split' : 'floating')}
                                    title={hudMode === 'floating' ? "Dock to Side (30/70)" : "Float Window"}
                                >
                                    {hudMode === 'floating' ? <Layout className="h-3.5 w-3.5" /> : <Maximize className="h-3.5 w-3.5" />}
                                </Button>


                                <Button
                                    variant="ghost" size="icon"
                                    className="h-7 w-7 text-slate-400 hover:text-white hover:bg-white/10 rounded-md"
                                    onClick={() => setIsSearchOpen(true)}
                                >
                                    <Search className="h-3.5 w-3.5" />
                                </Button>

                                <div className="h-4 w-px bg-white/10 mx-1" />

                                <Button
                                    variant="ghost" size="icon"
                                    className={cn(
                                        "h-7 w-7 rounded-md transition-all",
                                        currentFeedback?.helpful === true ? "text-cyan-400 bg-cyan-500/10" : "text-slate-400 hover:text-white"
                                    )}
                                    onClick={() => onFeedback?.(true)}
                                    title="Helpful Video"
                                >
                                    <Sparkles className={cn("h-3.5 w-3.5", currentFeedback?.helpful === true && "fill-current animate-pulse")} />
                                </Button>

                                <Button
                                    variant="ghost" size="icon"
                                    className={cn(
                                        "h-7 w-7 rounded-md transition-all",
                                        currentFeedback?.helpful === false ? "text-red-400 bg-red-500/10" : "text-slate-400 hover:text-white"
                                    )}
                                    onClick={() => onFeedback?.(false)}
                                    title="Not Helpful"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </Button>

                                <Button
                                    variant="ghost" size="icon"
                                    className="h-7 w-7 text-slate-400 hover:text-red-400 hover:bg-white/10 rounded-md"
                                    onClick={() => setIsHudVisible(false)}
                                    title="Close HUD"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </Button>
                            </div>
                        </div>

                        {/* Content Stream */}
                        <div className="flex-1 overflow-y-auto p-6 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                            <div className="prose prose-invert prose-sm max-w-none 
                                            prose-headings:text-cyan-100 prose-headings:font-bold
                                            prose-strong:text-cyan-200
                                            prose-code:text-cyan-200 prose-code:bg-cyan-950/30 prose-code:px-1 prose-code:rounded
                                            prose-li:text-slate-400 prose-li:text-xs">
                                {videoContent ? (
                                    <MarkdownRenderer content={videoContent} theme={theme} />
                                ) : (
                                    <div className="flex flex-col items-center justify-center py-10 space-y-4 opacity-50">
                                        <div className="w-8 h-8 border-2 border-cyan-500/30 border-t-cyan-400 rounded-full animate-spin" />
                                        <p className="text-[10px] font-mono uppercase tracking-widest text-cyan-200/50">Analyzing Video Data...</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* HUD Footer */}
                        <div className="p-2 bg-black/40 border-t border-white/5 flex gap-2 justify-center">
                            {hudMode === 'floating' && <Move className="w-3 h-3 text-slate-600 animate-pulse" />}
                            <span className="text-[9px] text-slate-600 font-mono tracking-widest uppercase">
                                {hudMode === 'floating' ? "DRAG TO MOVE" : "DOCKED MODE"}
                            </span>
                        </div>
                    </div>
                </motion.div>
            )}
        </div>
    );
};
