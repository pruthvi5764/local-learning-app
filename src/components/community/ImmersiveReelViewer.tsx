import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Heart, Share2, Rocket, Users, Play } from 'lucide-react';
import * as Icons from 'lucide-react';
import { useCommunityStore } from '@/store/useCommunityStore';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

interface ImmersiveReelViewerProps {
    reels: any[];
    initialIndex: number;
    onClose: () => void;
}
const ReelSlide = React.memo(({ reel, isActive, shouldLoadVideo, onJoin, onLike }: { reel: any, isActive: boolean, shouldLoadVideo: boolean, onJoin: (reel: any) => void, onLike: () => void }) => {
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const [isPaused, setIsPaused] = useState(false);

    // Initial play/pause control via postMessage
    const sendPlayerCommand = (command: 'playVideo' | 'pauseVideo') => {
        if (iframeRef.current && iframeRef.current.contentWindow) {
            const message = JSON.stringify({ event: 'command', func: command, args: '' });
            iframeRef.current.contentWindow.postMessage(message, '*');
        }

        if (videoRef.current) {
            if (command === 'playVideo') videoRef.current.play().catch(e => console.warn("Video play failed:", e));
            else videoRef.current.pause();
        }
    };

    useEffect(() => {
        if (isActive) {
            setIsPaused(false);
            // Slight delay to ensure player is ready if just mounted
            setTimeout(() => sendPlayerCommand('playVideo'), 100);
        } else {
            sendPlayerCommand('pauseVideo');
        }
    }, [isActive]);

    const togglePlayPause = () => {
        const newPausedState = !isPaused;
        setIsPaused(newPausedState);
        sendPlayerCommand(newPausedState ? 'pauseVideo' : 'playVideo');
    };

    return (
        <div className="w-full h-full flex flex-col justify-center bg-gray-900 relative snap-start snap-always shrink-0">
            {/* Video Layer */}
            <div className="absolute inset-0 bg-black">
                {shouldLoadVideo ? (
                    reel.videoUrl.includes('youtube.com') || reel.videoUrl.includes('youtu.be') ? (
                        <iframe
                            ref={iframeRef}
                            onLoad={() => {
                                if (isActive) sendPlayerCommand('playVideo');
                            }}
                            // Stable SRC: No autoplay toggle in URL to prevent reloads
                            src={`https://www.youtube.com/embed/${reel.videoUrl.includes('v=') ? reel.videoUrl.split('v=')[1].split('&')[0] : reel.videoUrl.split('shorts/').length > 1 ? reel.videoUrl.split('shorts/')[1].split('?')[0] : reel.videoUrl.split('/').pop()?.split('?')[0]}?autoplay=0&controls=0&rel=0&playsinline=1&enablejsapi=1&mute=0`}
                            className="w-full h-full object-cover pointer-events-none"
                            title={reel.title}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            loading="eager"
                        />
                    ) : (
                        <video
                            ref={videoRef}
                            src={reel.videoUrl}
                            className="w-full h-full object-cover"
                            controls={false}
                            autoPlay={isActive}
                            loop
                            playsInline
                            muted={false}
                            preload="auto"
                        />
                    )
                ) : (
                    // Facade: High-res thumbnail for pre-loading without heavy iframe
                    <img
                        src={reel.thumbnailUrl || `https://img.youtube.com/vi/${reel.videoUrl.split('v=')[1]?.split('&')[0] || reel.videoUrl.split('/').pop()}/maxresdefault.jpg`}
                        onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            // If first attempt failed and we haven't tried fallback yet
                            if (!target.src.includes('unsplash') && !target.src.includes('mqdefault')) {
                                target.src = `https://img.youtube.com/vi/${reel.videoUrl.split('v=')[1]?.split('&')[0] || reel.videoUrl.split('/').pop()}/mqdefault.jpg`;
                            } else {
                                // Ultimate safety net
                                target.src = 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800&q=80';
                            }
                        }}
                        alt={reel.title}
                        className="w-full h-full object-cover opacity-60"
                    />
                )}
            </div>

            {/* Tap to Play/Pause Overlay */}
            <div
                className="absolute inset-0 z-20 cursor-pointer flex items-center justify-center"
                onClick={togglePlayPause}
            >
                {isPaused && (
                    <div className="h-20 w-20 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center animate-in zoom-in duration-200">
                        <Icons.Play className="h-10 w-10 text-white fill-white" />
                    </div>
                )}
            </div>

            {/* Overlay Controls Layer */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/80 flex flex-col justify-end p-6 pointer-events-none">
                {/* Right Side Actions (Floating) */}
                <div className="absolute right-4 bottom-24 flex flex-col gap-6 pointer-events-auto items-center">
                    <div className="flex flex-col items-center gap-1 group/btn" onClick={(e) => {
                        e.stopPropagation();
                        onLike();
                    }}>
                        <div className="h-12 w-12 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center cursor-pointer hover:bg-pink-500/20 hover:scale-110 transition-all border border-white/10 group-hover/btn:border-pink-500/50">
                            <Heart className="h-6 w-6 text-white group-hover/btn:fill-pink-500 group-hover/btn:text-pink-500 transition-colors" />
                        </div>
                        <span className="text-xs font-bold text-white shadow-black drop-shadow-md">{reel.likes}</span>
                    </div>

                    <div className="flex flex-col items-center gap-1 group/btn">
                        <div className="h-12 w-12 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center cursor-pointer hover:bg-blue-500/20 hover:scale-110 transition-all border border-white/10 group-hover/btn:border-blue-500/50">
                            <Share2 className="h-6 w-6 text-white group-hover/btn:fill-blue-500 group-hover/btn:text-blue-500 transition-colors" />
                        </div>
                        <span className="text-xs font-bold text-white shadow-black drop-shadow-md">Share</span>
                    </div>

                    {/* Join Button if Linked */}
                    {(reel.linkedProjectId || reel.linkedGroupId) && (
                        <div className="flex flex-col items-center gap-1 group/btn" onClick={() => onJoin(reel)}>
                            <div className="h-12 w-12 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center cursor-pointer hover:bg-green-500/20 hover:scale-110 transition-all border border-white/10 group-hover/btn:border-green-500/50">
                                {reel.linkedProjectId ? <Rocket className="h-5 w-5 text-green-400" /> : <Users className="h-5 w-5 text-green-400" />}
                            </div>
                            <span className="text-[10px] font-bold text-white shadow-black drop-shadow-md">Join</span>
                        </div>
                    )}
                </div>

                {/* Text Content */}
                <div className="pr-16 pb-4">
                    <div className="flex items-center gap-3 mb-3 pointer-events-auto">
                        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 p-0.5">
                            <div className="h-full w-full rounded-full bg-black flex items-center justify-center text-sm font-bold text-white">
                                {reel.authorName[0]}
                            </div>
                        </div>
                        <span className="font-bold text-white text-sm hover:underline cursor-pointer">{reel.authorName}</span>
                        <button className="text-xs font-bold border border-white/30 rounded px-2 py-0.5 text-white/90 hover:bg-white/20 transition-colors">Follow</button>
                    </div>
                    <h3 className="text-white font-medium text-sm leading-snug mb-2 line-clamp-2">{reel.title}</h3>
                    <p className="text-white/70 text-xs line-clamp-1 mb-2">{reel.description}</p>

                    {/* Audio Track Mockup */}
                    <div className="flex items-center gap-2 text-white/60 text-xs">
                        <div className="animate-spin-slow">🎵</div>
                        <div className="overflow-hidden w-32 relative">
                            <div className="whitespace-nowrap animate-marquee">
                                Original Audio • {reel.authorName}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
});

export function ImmersiveReelViewer({ reels, initialIndex, onClose }: ImmersiveReelViewerProps) {
    const [activeReelIndex, setActiveReelIndex] = useState<number>(initialIndex);
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const { joinProject, joinGroup, fetchReels, markReelSeen, isLoading } = useCommunityStore();

    const triggerHaptic = async (style: ImpactStyle = ImpactStyle.Light) => {
        try {
            await Haptics.impact({ style });
        } catch (e) {
            // Fallback
        }
    };

    // Time Awareness State
    // Initialize next nudge for 15 minutes from now
    const [nextNudgeTime, setNextNudgeTime] = useState(() => Date.now() + 15 * 60 * 1000);
    const [showTimeNudge, setShowTimeNudge] = useState(false);

    // Scroll to the selected reel on mount
    useEffect(() => {
        if (scrollContainerRef.current) {
            const container = scrollContainerRef.current;
            const target = container.children[activeReelIndex] as HTMLElement;
            if (target) {
                target.scrollIntoView({ behavior: 'auto' });
            }
        }
    }, []); // Run once on mount

    // Mark as seen when activeReelIndex changes
    useEffect(() => {
        if (reels[activeReelIndex]) {
            markReelSeen(reels[activeReelIndex].id);
        }
    }, [activeReelIndex, reels, markReelSeen]);

    // Handle Scroll to update active index
    const handleScroll = () => {
        if (!scrollContainerRef.current) return;
        const container = scrollContainerRef.current;
        const height = container.clientHeight;
        const scrollPosition = container.scrollTop;
        const index = Math.round(scrollPosition / height);

        if (index !== activeReelIndex && index >= 0 && index < reels.length) {
            setActiveReelIndex(index);
            triggerHaptic(ImpactStyle.Light);

            // Check if it's time for a nudge (on every swipe)
            if (Date.now() >= nextNudgeTime) {
                setShowTimeNudge(true);
            }

            // Pre-fetch more reels when nearing the end
            if (index >= reels.length - 3 && !isLoading) {
                console.log("⚡ Auto-fetching more reels for infinite scroll...");
                fetchReels("coding tips", true); // Pass true to append
            }
        }
    };

    const handleJoinLink = (reel: any) => {
        triggerHaptic(ImpactStyle.Heavy);
        if (reel.linkedProjectId) {
            joinProject(reel.linkedProjectId);
            // Replaced alert with sonner if available, but staying consistent for now
            alert("Joined Project! You've shown interest in this project.");
        } else if (reel.linkedGroupId) {
            joinGroup(reel.linkedGroupId);
            alert("Joined Group! You are now a member of this study group.");
        }
    };

    const handleNext = () => {
        if (activeReelIndex < reels.length - 1) {
            const nextIndex = activeReelIndex + 1;
            setActiveReelIndex(nextIndex);

            // Check if it's time for a nudge
            if (Date.now() >= nextNudgeTime) {
                setShowTimeNudge(true);
            }

            scrollContainerRef.current?.children[nextIndex]?.scrollIntoView({ behavior: 'smooth' });
        }
    };

    const handlePrev = () => {
        if (activeReelIndex > 0) {
            const prevIndex = activeReelIndex - 1;
            setActiveReelIndex(prevIndex);
            scrollContainerRef.current?.children[prevIndex]?.scrollIntoView({ behavior: 'smooth' });
        }
    };

    const handleNudgeAction = (action: 'study' | 'continue') => {
        setShowTimeNudge(false);
        if (action === 'study') {
            onClose(); // Close viewer and go back to dashboard/study
        } else {
            // Add 5 more minutes (5 * 60 * 1000)
            setNextNudgeTime(Date.now() + 5 * 60 * 1000);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] bg-black flex items-center justify-center animate-in fade-in duration-300">
            {/* Close Button */}
            <Button
                variant="ghost"
                size="icon"
                className="absolute top-4 right-4 text-white/50 hover:text-white hover:bg-white/10 z-[110] rounded-full h-12 w-12"
                onClick={onClose}
            >
                <span className="sr-only">Close</span>
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </Button>

            {/* Time Nudge Overlay */}
            {showTimeNudge && (
                <div className="absolute inset-0 z-[120] bg-black/80 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in zoom-in duration-300">
                    <div className="bg-[#18181b] border border-white/10 p-8 rounded-3xl max-w-sm w-full text-center shadow-2xl">
                        <div className="w-16 h-16 rounded-full bg-indigo-500/20 flex items-center justify-center mx-auto mb-6">
                            <Rocket className="h-8 w-8 text-indigo-400" />
                        </div>
                        <h3 className="text-2xl font-bold text-white mb-2">Time Check! ⏱️</h3>
                        <p className="text-slate-400 mb-8">
                            You've been scrolling for 15 minutes.
                            Ready to switch back to deep focus mode?
                        </p>

                        <div className="flex flex-col gap-3">
                            <Button
                                size="lg"
                                className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white border-0"
                                onClick={() => handleNudgeAction('study')}
                            >
                                Back to Focus Mode
                            </Button>
                            <Button
                                variant="ghost"
                                size="lg"
                                className="w-full text-slate-500 hover:text-white hover:bg-white/5"
                                onClick={() => handleNudgeAction('continue')}
                            >
                                Just 5 more minutes
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            <div className="relative w-full h-full md:w-[450px] md:h-full bg-black shadow-2xl overflow-hidden">
                {/* Scroll Container */}
                <div
                    ref={scrollContainerRef}
                    onScroll={handleScroll}
                    className="w-full h-full overflow-y-scroll snap-y snap-mandatory scroll-smooth"
                >
                    {reels.map((reel, index) => {
                        const isActive = index === activeReelIndex;

                        // Optimized Smart Windowing for YouTube/Instagram-style smooth scrolling:
                        // 1. Keep a wide window of items in DOM (active-2 to active+10) to prevent "jumpy" scrolls or spinners.
                        // 2. Buffer videos/iframes predictive (active-1 to active+3) so the next swipe is instant.
                        const isInWindow = (index >= activeReelIndex - 2 && index <= activeReelIndex + 10);
                        const shouldLoadVideo = (index >= activeReelIndex - 1 && index <= activeReelIndex + 3);

                        return isInWindow ? (
                            <ReelSlide
                                key={reel.id}
                                reel={reel}
                                isActive={isActive}
                                shouldLoadVideo={shouldLoadVideo}
                                onJoin={handleJoinLink}
                                onLike={() => triggerHaptic(ImpactStyle.Medium)}
                            />
                        ) : (
                            // Lightweight Placeholder for off-screen reels to maintain scroll height
                            <div key={reel.id} className="w-full h-full flex items-center justify-center bg-gray-900 snap-start snap-always shrink-0">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white/20" />
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Navigation Buttons (Desktop Side) */}
            <div className="hidden md:flex flex-col gap-4 ml-6 z-[110]">
                <Button
                    variant="secondary"
                    size="icon"
                    className="rounded-full h-12 w-12 bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/10"
                    onClick={handlePrev}
                    disabled={activeReelIndex === 0}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="18 15 12 9 6 15"></polyline></svg>
                </Button>
                <Button
                    variant="secondary"
                    size="icon"
                    className="rounded-full h-12 w-12 bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/10"
                    onClick={handleNext}
                    disabled={activeReelIndex === reels.length - 1}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
                </Button>
            </div>
        </div>
    );
}
