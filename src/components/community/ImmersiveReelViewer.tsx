import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Heart, Share2, X, Play, Volume2, VolumeX } from 'lucide-react';
import { useCommunityStore } from '@/store/useCommunityStore';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

interface ImmersiveReelViewerProps {
    reels: any[];
    initialIndex: number;
    onClose: () => void;
}

function getYouTubeId(videoUrl: string): string | null {
    if (!videoUrl) return null;
    if (videoUrl.includes('shorts/')) {
        const id = videoUrl.split('shorts/')[1]?.split('?')[0];
        if (id) return id;
    }
    if (videoUrl.includes('v=')) return videoUrl.split('v=')[1].split('&')[0];
    if (videoUrl.includes('youtu.be/')) return videoUrl.split('youtu.be/')[1].split('?')[0];
    return null;
}

// ─── Single reel card ─────────────────────────────────────────────────────────
// When not playing: shows full-screen thumbnail (instant, zero network cost).
// When playing: loads a single YouTube Shorts embed on top of thumbnail.
//   The thumbnail stays visible behind the iframe — user sees it immediately,
//   then the video fades in once YouTube's player is ready.
const ReelCard = React.memo(({
    reel,
    isActive,
    onLike,
}: {
    reel: any;
    isActive: boolean;
    onLike: () => void;
}) => {
    const [playing, setPlaying] = useState(false);
    const [videoReady, setVideoReady] = useState(false);
    const [muted, setMuted] = useState(false);
    const ytId = getYouTubeId(reel.videoUrl);
    const thumb = reel.thumbnailUrl ?? (ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : undefined);

    // Auto-play when card becomes active (after a short delay for scroll settle)
    useEffect(() => {
        if (!isActive) {
            setPlaying(false);
            setVideoReady(false);
            return;
        }
        const t = setTimeout(() => setPlaying(true), 250);
        return () => clearTimeout(t);
    }, [isActive]);

    return (
        <div className="w-full h-full relative bg-black snap-start snap-always shrink-0 select-none">
            {/* ─── Thumbnail: always rendered, instant visual ─── */}
            <div
                className="absolute inset-0"
                style={{ transition: 'opacity 0.5s ease', opacity: videoReady ? 0 : 1 }}
            >
                {thumb ? (
                    <img
                        src={thumb}
                        alt={reel.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                        onError={(e) => {
                            (e.target as HTMLImageElement).src =
                                'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800&q=80';
                        }}
                    />
                ) : (
                    <div className="w-full h-full bg-neutral-900" />
                )}
            </div>

            {/* ─── YouTube Shorts iframe — only mounts when playing ─── */}
            {/* Mounting happens after scroll settles (250ms delay).      */}
            {/* Once onLoad fires, we fade thumbnail out → clean reveal.  */}
            {playing && ytId && (
                <iframe
                    // key={ytId} NOT used intentionally — prevents remount on isActive flip
                    src={`https://www.youtube.com/embed/${ytId}?autoplay=1&mute=${muted ? 1 : 0}&controls=0&rel=0&playsinline=1&modestbranding=1&fs=0&loop=1&playlist=${ytId}`}
                    className="absolute inset-0 w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    title={reel.title}
                    loading="eager"
                    onLoad={() => {
                        // Give player ~1.2s to buffer before revealing video over thumbnail
                        setTimeout(() => setVideoReady(true), 1200);
                    }}
                    style={{ border: 'none', pointerEvents: 'none' }}
                />
            )}

            {/* ─── Play button (shown before auto-play starts) ─── */}
            {isActive && !playing && (
                <button
                    className="absolute inset-0 z-20 flex items-center justify-center"
                    onClick={() => setPlaying(true)}
                >
                    <div className="w-16 h-16 rounded-full bg-black/60 backdrop-blur-sm border border-white/20 flex items-center justify-center">
                        <Play className="w-7 h-7 text-white fill-white ml-1" />
                    </div>
                </button>
            )}

            {/* ─── Gradient overlay ─── */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 pointer-events-none" />

            {/* ─── Right-side actions ─── */}
            <div className="absolute right-4 bottom-28 flex flex-col gap-5 items-center z-10">
                <button className="flex flex-col items-center gap-1 active:scale-90 transition-transform" onClick={onLike}>
                    <div className="w-11 h-11 rounded-full bg-white/10 backdrop-blur-md border border-white/10 flex items-center justify-center">
                        <Heart className="w-5 h-5 text-white" />
                    </div>
                    <span className="text-[11px] text-white/80 font-semibold">{reel.likes ?? 0}</span>
                </button>

                <button className="flex flex-col items-center gap-1 active:scale-90 transition-transform">
                    <div className="w-11 h-11 rounded-full bg-white/10 backdrop-blur-md border border-white/10 flex items-center justify-center">
                        <Share2 className="w-5 h-5 text-white" />
                    </div>
                    <span className="text-[11px] text-white/80 font-semibold">Share</span>
                </button>

                {playing && (
                    <button
                        className="flex flex-col items-center gap-1 active:scale-90 transition-transform"
                        onClick={() => setMuted(m => !m)}
                    >
                        <div className="w-11 h-11 rounded-full bg-white/10 backdrop-blur-md border border-white/10 flex items-center justify-center">
                            {muted
                                ? <VolumeX className="w-5 h-5 text-white" />
                                : <Volume2 className="w-5 h-5 text-white" />
                            }
                        </div>
                        <span className="text-[11px] text-white/80 font-semibold">{muted ? 'Muted' : 'Sound'}</span>
                    </button>
                )}
            </div>

            {/* ─── Author + title ─── */}
            <div className="absolute bottom-0 left-0 right-16 px-5 pb-6 z-10 pointer-events-none">
                <div className="flex items-center gap-2.5 mb-2">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-sm font-bold text-white shrink-0">
                        {reel.authorName?.[0] ?? '?'}
                    </div>
                    <span className="text-white font-bold text-sm">{reel.authorName}</span>
                </div>
                <p className="text-white/85 text-sm font-medium leading-snug line-clamp-2">{reel.title}</p>
            </div>
        </div>
    );
});
ReelCard.displayName = 'ReelCard';

// ─── ImmersiveReelViewer ──────────────────────────────────────────────────────
export function ImmersiveReelViewer({ reels, initialIndex, onClose }: ImmersiveReelViewerProps) {
    const [activeIndex, setActiveIndex] = useState(initialIndex);
    const activeIndexRef = useRef(initialIndex);
    const containerRef = useRef<HTMLDivElement>(null);
    const { fetchReels, markReelSeen, isLoading } = useCommunityStore();
    const isLoadingRef = useRef(isLoading);
    isLoadingRef.current = isLoading;

    const haptic = useCallback(async (s: ImpactStyle = ImpactStyle.Light) => {
        try { await Haptics.impact({ style: s }); } catch (_) {}
    }, []);

    // Scroll to starting reel
    useEffect(() => {
        const el = containerRef.current?.children[initialIndex] as HTMLElement;
        el?.scrollIntoView({ behavior: 'auto' });
    }, []);

    // IntersectionObserver — stable, single mount
    useEffect(() => {
        const c = containerRef.current;
        if (!c) return;

        const obs = new IntersectionObserver((entries) => {
            for (const e of entries) {
                if (e.isIntersecting && e.intersectionRatio >= 0.6) {
                    const i = Array.from(c.children).indexOf(e.target as HTMLElement);
                    if (i !== -1 && i !== activeIndexRef.current) {
                        activeIndexRef.current = i;
                        setActiveIndex(i);
                        haptic();
                        if (reels[i]) markReelSeen(reels[i].id);
                        if (i >= reels.length - 3 && !isLoadingRef.current) {
                            fetchReels('coding tips', true);
                        }
                    }
                }
            }
        }, { root: c, threshold: 0.6 });

        Array.from(c.children).forEach(ch => obs.observe(ch));
        return () => obs.disconnect();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div className="fixed inset-0 z-[100] bg-black">
            {/* Close */}
            <button
                onClick={onClose}
                className="absolute top-5 left-4 z-30 w-10 h-10 rounded-full bg-black/50 backdrop-blur-md border border-white/10 flex items-center justify-center active:scale-90 transition-transform"
            >
                <X className="w-5 h-5 text-white" />
            </button>

            {/* Progress dots */}
            <div className="absolute top-6 left-1/2 -translate-x-1/2 z-30 flex gap-1.5 pointer-events-none">
                {reels.slice(0, Math.min(reels.length, 8)).map((_, i) => (
                    <div
                        key={i}
                        className={`h-1 rounded-full transition-all duration-300 ${i === activeIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/30'}`}
                    />
                ))}
            </div>

            {/* Snap scroll container */}
            <div
                ref={containerRef}
                className="w-full h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar"
                style={{ touchAction: 'pan-y', willChange: 'scroll-position' }}
            >
                {reels.map((reel, i) => (
                    <ReelCard
                        key={reel.id}
                        reel={reel}
                        isActive={i === activeIndex}
                        onLike={() => haptic(ImpactStyle.Medium)}
                    />
                ))}
            </div>
        </div>
    );
}
