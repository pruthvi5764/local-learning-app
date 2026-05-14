import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BrainCircuit, Sparkles, Video, X, RotateCw } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { VideoDoubtSolver } from "./VideoDoubtSolver";
import type { VideoFeedback, VideoTranscript, LearnerProfile } from "@/types";
import { useState, useEffect } from "react";

interface LessonVideoPlayerProps {
    videoId: string | null;
    startTime?: number;
    isVideoLoading: boolean;
    generateVideo: () => void;
    isHudVisible: boolean;
    setIsHudVisible: (visible: boolean) => void;
    hudMode: string;
    setHudMode: (mode: string) => void;
    setIsSearchOpen: (open: boolean) => void;
    videoContent: string | null;
    videoTranscript: VideoTranscript | null;
    learnerProfile: LearnerProfile;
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
    videoTranscript,
    learnerProfile,
    theme = 'dark',
}: LessonVideoPlayerProps) => {
    const [activeHudTab, setActiveHudTab] = useState<'summary' | 'assist'>('summary');
    const [rotation, setRotation] = useState(0);

    useEffect(() => {
        setIsHudVisible(false);
        setRotation(0);
    }, [videoId]);

    const handleRotate = () => setRotation(prev => (prev + 90) % 360);
    const openSummary = () => { setActiveHudTab('summary'); setIsHudVisible(true); };
    const openAssistant = () => { setActiveHudTab('assist'); setIsHudVisible(true); };

    // Is landscape rotation active?
    const isLandscape = rotation === 90 || rotation === 270;

    return (
        // Outer wrapper: full height, dark bg, flex column
        <div className="flex flex-col h-full w-full bg-zinc-950 overflow-hidden">

            {/* ── VIDEO AREA ─────────────────────────────────────────────────── */}
            <div className={cn(
                "relative flex-shrink-0 bg-black flex items-center justify-center overflow-hidden",
                // On mobile: 16:9 aspect ratio box. On desktop split: fixed height.
                isHudVisible && hudMode === 'split'
                    ? "h-[42vw] min-h-[200px] max-h-[340px] md:h-full md:flex-1"
                    : "aspect-video w-full md:flex-1 md:aspect-auto md:h-full"
            )}>
                {/* Subtle vignette */}
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_30%,rgba(0,0,0,0.6)_100%)] pointer-events-none z-10" />

                {/* Video / Loading / Empty states */}
                {isVideoLoading ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center space-y-4 bg-zinc-950">
                        <div className="relative">
                            <div className="absolute inset-0 rounded-full bg-cyan-500/20 blur-[40px] animate-pulse" />
                            <Sparkles className="relative h-12 w-12 text-cyan-400 animate-spin-slow" />
                        </div>
                        <p className="text-cyan-200/70 font-mono text-xs tracking-[0.3em] uppercase animate-pulse">Loading Video...</p>
                    </div>
                ) : videoId ? (
                    <div
                        className="w-full h-full"
                        style={{
                            transform: `rotate(${rotation}deg)`,
                            // When rotated 90/270, swap width/height to avoid overflow
                            ...(isLandscape ? { width: '56.25%', height: '177.78%' } : {})
                        }}
                    >
                        <iframe
                            width="100%"
                            height="100%"
                            src={`https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1&controls=1${startTime > 0 ? `&start=${startTime}` : ''}`}
                            title="Video player"
                            frameBorder="0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            className="w-full h-full"
                        />
                    </div>
                ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                        <Button
                            size="lg"
                            className="px-8 py-5 text-base font-bold rounded-2xl bg-white/5 hover:bg-cyan-500/10 border border-white/10 hover:border-cyan-500/50 backdrop-blur-md transition-all hover:scale-105 hover:shadow-[0_0_40px_rgba(6,182,212,0.25)] group"
                            onClick={generateVideo}
                        >
                            <Video className="mr-3 h-7 w-7 text-cyan-400 group-hover:animate-pulse" />
                            <span className="bg-gradient-to-r from-white to-cyan-200 bg-clip-text text-transparent">Load Video</span>
                        </Button>
                    </div>
                )}

            </div>

            {/* ── TOOLBAR — hidden when panel is open ──────────────────────── */}
            {!isHudVisible && (
                <div className="flex-shrink-0 flex items-center gap-2 px-3 py-2.5 bg-black/70 border-t border-white/5">
                    <button
                        onClick={openSummary}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/20 text-cyan-300 flex-1 justify-center transition-all"
                    >
                        <Sparkles className="h-4 w-4" />
                        AI Summary
                    </button>
                    <button
                        onClick={openAssistant}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 text-indigo-300 flex-1 justify-center transition-all"
                    >
                        <BrainCircuit className="h-4 w-4" />
                        AI Assistant
                    </button>
                    {videoId && (
                        <button
                            onClick={handleRotate}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/50 hover:text-white text-xs transition-all"
                        >
                            <RotateCw className="h-4 w-4" />
                        </button>
                    )}
                </div>
            )}

            {/* ── HUD PANEL — slides up, no redundant header ────────────────── */}
            <AnimatePresence>
                {isHudVisible && (
                    <motion.div
                        key="hud"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 20 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                        className="flex flex-col bg-zinc-900 border-t border-white/10 overflow-hidden flex-1 min-h-0"
                    >
                        {/* Content Area with Floating Close */}
                        <div className="flex-1 overflow-hidden relative group">
                            <button
                                onClick={() => setIsHudVisible(false)}
                                className="absolute top-4 right-4 z-[60] h-8 w-8 flex items-center justify-center bg-black/40 backdrop-blur-md rounded-full border border-white/10 text-slate-400 hover:text-white transition-all shadow-lg hover:bg-white/5 active:scale-95"
                                title="Close"
                            >
                                <X className="h-4 w-4" />
                            </button>

                            {activeHudTab === 'summary' ? (
                                <div className="h-full overflow-y-auto p-4 scrollbar-hide">
                                    {videoContent ? (
                                        <div className="prose prose-invert prose-sm max-w-none
                                                        prose-headings:text-slate-100 prose-strong:text-slate-200
                                                        prose-code:text-cyan-300 prose-code:bg-white/5 prose-code:px-1 prose-code:rounded">
                                            <MarkdownRenderer content={videoContent} theme={theme} />
                                        </div>
                                    ) : (
                                        <div className="flex flex-col items-center justify-center h-full gap-3 opacity-50">
                                            <div className="w-6 h-6 border-2 border-cyan-500/40 border-t-cyan-400 rounded-full animate-spin" />
                                            <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400">Analyzing video...</p>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <VideoDoubtSolver
                                    videoTranscript={videoTranscript}
                                    learnerProfile={learnerProfile}
                                    topicTitle={videoContent?.split('\n')[0]?.replace(/^#\s+/, '') || "Video Lesson"}
                                    videoTitle={videoId || "Current Video"}
                                    theme={theme}
                                />
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
