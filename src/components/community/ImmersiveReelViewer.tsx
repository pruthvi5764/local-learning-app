import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Heart, Share2, X, Volume2, VolumeX, Loader2 } from 'lucide-react';
import { useCommunityStore } from '@/store/useCommunityStore';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { usePerfStore } from '@/store/usePerfStore';
import type { Reel } from '@/types';

interface ImmersiveReelViewerProps {
    reels: Reel[];
    initialIndex: number;
    onClose: () => void;
}

type ReelSource =
    | { kind: 'youtube'; videoId: string }
    | { kind: 'file'; url: string };

const BASE_RENDER_WINDOW_RADIUS = 4;
const LOW_MEMORY_RENDER_WINDOW_RADIUS = 2;
const BASE_MEDIA_PRIME_RADIUS = 1;
const LOW_MEMORY_MEDIA_PRIME_RADIUS = 0;
const PREFETCH_LOOKAHEAD = 4;
const EMBED_PREFETCH_LOOKAHEAD = 2;
const FETCH_AHEAD_THRESHOLD = 5;
const LOW_MEMORY_MODE_TIMEOUT_MS = 20_000;

const PRECONNECT_DOMAINS = [
    'https://www.youtube.com',
    'https://www.youtube-nocookie.com',
    'https://i.ytimg.com',
    'https://img.youtube.com',
    'https://www.googleapis.com',
];

function ensureHeadLink(
    rel: 'preconnect' | 'dns-prefetch' | 'prefetch',
    href: string,
    options: { crossOrigin?: boolean } = {},
) {
    if (typeof document === 'undefined') return;
    const existing = document.head.querySelector(`link[rel="${rel}"][href="${href}"]`);
    if (existing) return;

    const link = document.createElement('link');
    link.rel = rel;
    link.href = href;
    if (options.crossOrigin) {
        link.crossOrigin = 'anonymous';
    }
    document.head.appendChild(link);
}

function getYouTubeId(videoUrl: string): string | null {
    if (!videoUrl) return null;
    if (videoUrl.includes('shorts/')) {
        const id = videoUrl.split('shorts/')[1]?.split('?')[0];
        if (id) return id;
    }
    if (videoUrl.includes('v=')) {
        return videoUrl.split('v=')[1]?.split('&')[0] || null;
    }
    if (videoUrl.includes('youtu.be/')) {
        return videoUrl.split('youtu.be/')[1]?.split('?')[0] || null;
    }
    return null;
}

function resolveReelSource(videoUrl: string): ReelSource {
    const ytId = getYouTubeId(videoUrl);
    if (ytId) {
        return { kind: 'youtube', videoId: ytId };
    }
    return { kind: 'file', url: videoUrl };
}

function getFallbackThumbnail(reel: Reel, source: ReelSource): string {
    if (reel.thumbnailUrl) return reel.thumbnailUrl;
    if (source.kind === 'youtube') {
        return `https://img.youtube.com/vi/${source.videoId}/hqdefault.jpg`;
    }
    return 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800&q=80';
}

// Post a command to a YouTube iframe without reloading it
function postYTCommand(iframe: HTMLIFrameElement | null, func: string, args?: unknown[]) {
    if (!iframe || !iframe.contentWindow) return;
    try {
        iframe.contentWindow.postMessage(
            JSON.stringify({ event: 'command', func, args: args ?? [] }),
            '*',
        );
    } catch {
        // Ignore cross-origin errors on unsupported devices
    }
}

const ReelPlaceholder = React.memo(({ reel, source }: { reel: Reel; source: ReelSource }) => {
    const thumbnail = getFallbackThumbnail(reel, source);
    return (
        <div
            className="w-full h-[100dvh] relative bg-black snap-start snap-always shrink-0 select-none"
            style={{ contain: 'strict', willChange: 'transform' }}
        >
            <img
                src={thumbnail}
                alt={reel.title}
                className="absolute inset-0 w-full h-full object-cover opacity-95"
                loading="lazy"
                decoding="async"
                onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800&q=80';
                }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-black/25 pointer-events-none" />
            <div className="absolute bottom-0 left-0 right-0 px-5 pb-6 pointer-events-none">
                <p className="text-white/90 text-sm font-semibold line-clamp-2">{reel.title}</p>
            </div>
        </div>
    );
});
ReelPlaceholder.displayName = 'ReelPlaceholder';

const ReelCard = React.memo(({
    reel,
    source,
    isActive,
    shouldPrime,
    onLike,
    onShare,
    onActiveBufferStatus,
}: {
    reel: Reel;
    source: ReelSource;
    isActive: boolean;
    shouldPrime: boolean;
    onLike: (reelId: string) => void;
    onShare: (reel: Reel) => void;
    onActiveBufferStatus: (reelId: string, status: 'ready' | 'failed') => void;
}) => {
    const [videoReady, setVideoReady] = useState(false);
    const [failed, setFailed] = useState(false);
    const [muted, setMuted] = useState(true);
    const thumbnail = getFallbackThumbnail(reel, source);
    const localVideoRef = useRef<HTMLVideoElement | null>(null);
    // FIX: keep a stable ref to the iframe so we can postMessage without remounting
    const iframeRef = useRef<HTMLIFrameElement | null>(null);
    const reportedStatusRef = useRef<'ready' | 'failed' | null>(null);

    const shouldMountMedia = isActive || shouldPrime;

    useEffect(() => {
        if (!shouldMountMedia) {
            setVideoReady(false);
            setFailed(false);
        }
    }, [shouldMountMedia]);

    useEffect(() => {
        if (!isActive) {
            reportedStatusRef.current = null;
        }
    }, [isActive]);

    // FIX: Control YouTube playback via postMessage instead of changing iframe src.
    // This prevents the iframe from remounting (and reloading) when isActive/muted changes.
    useEffect(() => {
        if (source.kind !== 'youtube') return;
        if (!videoReady) return; // iframe not ready yet, onLoad will trigger the right initial state
        if (isActive) {
            postYTCommand(iframeRef.current, 'playVideo');
        } else {
            postYTCommand(iframeRef.current, 'pauseVideo');
        }
    }, [isActive, source.kind, videoReady]);

    useEffect(() => {
        if (source.kind !== 'youtube') return;
        if (!videoReady) return;
        if (muted) {
            postYTCommand(iframeRef.current, 'mute');
        } else {
            postYTCommand(iframeRef.current, 'unMute');
        }
    }, [muted, source.kind, videoReady]);

    // FIX: When iframe first loads & we are active, kick off playback immediately
    const handleIframeLoad = useCallback(() => {
        setVideoReady(true);
        // Give the player a short moment to initialise before we send commands
        if (isActive) {
            setTimeout(() => {
                postYTCommand(iframeRef.current, 'playVideo');
                // Ensure mute state matches
                postYTCommand(iframeRef.current, muted ? 'mute' : 'unMute');
            }, 300);
        }
    }, [isActive, muted]);

    // Control local <video> element playback
    useEffect(() => {
        if (source.kind !== 'file' || !localVideoRef.current) {
            return;
        }

        const video = localVideoRef.current;
        if (isActive) {
            const playPromise = video.play();
            if (playPromise && typeof playPromise.catch === 'function') {
                playPromise.catch(() => {
                    // Some devices block autoplay until user interacts.
                });
            }
        } else {
            video.pause();
        }
    }, [isActive, source.kind]);

    useEffect(() => {
        if (!isActive || !videoReady) {
            return;
        }

        if (reportedStatusRef.current === null) {
            reportedStatusRef.current = 'ready';
            onActiveBufferStatus(reel.id, 'ready');
        }
    }, [isActive, onActiveBufferStatus, reel.id, videoReady]);

    useEffect(() => {
        if (!isActive || !failed) {
            return;
        }

        if (reportedStatusRef.current === null) {
            reportedStatusRef.current = 'failed';
            onActiveBufferStatus(reel.id, 'failed');
        }
    }, [failed, isActive, onActiveBufferStatus, reel.id]);

    // FIX: Stable YouTube embed URL — does NOT depend on isActive or muted.
    // Playback & mute are controlled via postMessage. The iframe only remounts
    // when the videoId itself changes (via the key prop below).
    const youtubeEmbedUrl = useMemo(() => {
        if (source.kind !== 'youtube') return null;
        // enablejsapi=1 is required for postMessage commands to work
        return `https://www.youtube.com/embed/${source.videoId}?autoplay=0&mute=1&controls=0&rel=0&playsinline=1&modestbranding=1&loop=1&playlist=${source.videoId}&enablejsapi=1`;
    }, [source]);

    return (
        <div
            className="w-full h-[100dvh] relative bg-black snap-start snap-always shrink-0 select-none"
            // FIX: GPU layer promotion — the browser composites this element independently
            style={{ contain: 'strict', willChange: 'transform', backfaceVisibility: 'hidden' }}
        >
            <img
                src={thumbnail}
                alt={reel.title}
                className="absolute inset-0 w-full h-full object-cover"
                loading={isActive ? 'eager' : 'lazy'}
                decoding="async"
                onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800&q=80';
                }}
            />

            {shouldMountMedia && source.kind === 'youtube' && youtubeEmbedUrl && (
                <iframe
                    // FIX: key is ONLY the videoId — not isActive or muted — so the iframe
                    // is never destroyed/recreated when scrolling between reels or toggling mute.
                    key={source.videoId}
                    ref={iframeRef}
                    src={youtubeEmbedUrl}
                    className={`absolute inset-0 w-full h-full transition-opacity duration-200 ${videoReady ? 'opacity-100' : 'opacity-0'}`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    title={reel.title}
                    loading={isActive ? 'eager' : 'lazy'}
                    onLoad={handleIframeLoad}
                    onError={() => setFailed(true)}
                    style={{ border: 'none', pointerEvents: 'none' }}
                />
            )}

            {shouldMountMedia && source.kind === 'file' && (
                <video
                    ref={localVideoRef}
                    src={source.url}
                    poster={thumbnail}
                    className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-200 ${videoReady ? 'opacity-100' : 'opacity-0'}`}
                    preload={shouldPrime ? 'auto' : 'metadata'}
                    muted={muted}
                    loop
                    playsInline
                    onCanPlay={() => setVideoReady(true)}
                    onError={() => setFailed(true)}
                />
            )}

            {isActive && !videoReady && !failed && (
                <div className="absolute inset-0 z-20 flex items-center justify-center">
                    <div className="rounded-full bg-black/50 p-3 backdrop-blur-sm">
                        <Loader2 className="h-6 w-6 animate-spin text-white" />
                    </div>
                </div>
            )}

            {isActive && failed && (
                <div className="absolute inset-0 z-20 flex items-center justify-center">
                    <div className="rounded-xl border border-white/20 bg-black/65 px-4 py-2 text-xs text-white">
                        Video failed to load
                    </div>
                </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 pointer-events-none" />

            <div className="absolute right-4 bottom-28 flex flex-col gap-5 items-center z-10">
                <button className="flex flex-col items-center gap-1 active:scale-90 transition-transform" onClick={() => onLike(reel.id)}>
                    <div className="w-11 h-11 rounded-full bg-white/10 backdrop-blur-md border border-white/10 flex items-center justify-center">
                        <Heart className="w-5 h-5 text-white" />
                    </div>
                    <span className="text-[11px] text-white/80 font-semibold">{reel.likes ?? 0}</span>
                </button>

                <button className="flex flex-col items-center gap-1 active:scale-90 transition-transform" onClick={() => onShare(reel)}>
                    <div className="w-11 h-11 rounded-full bg-white/10 backdrop-blur-md border border-white/10 flex items-center justify-center">
                        <Share2 className="w-5 h-5 text-white" />
                    </div>
                    <span className="text-[11px] text-white/80 font-semibold">Share</span>
                </button>

                {shouldMountMedia && (
                    <button
                        className="flex flex-col items-center gap-1 active:scale-90 transition-transform"
                        onClick={() => setMuted((m) => !m)}
                    >
                        <div className="w-11 h-11 rounded-full bg-white/10 backdrop-blur-md border border-white/10 flex items-center justify-center">
                            {muted ? <VolumeX className="w-5 h-5 text-white" /> : <Volume2 className="w-5 h-5 text-white" />}
                        </div>
                        <span className="text-[11px] text-white/80 font-semibold">{muted ? 'Muted' : 'Sound'}</span>
                    </button>
                )}
            </div>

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

export function ImmersiveReelViewer({ reels, initialIndex, onClose }: ImmersiveReelViewerProps) {
    const [activeIndex, setActiveIndex] = useState(initialIndex);
    const [lowMemoryMode, setLowMemoryMode] = useState(false);
    const activeIndexRef = useRef(initialIndex);
    const hasInitializedRef = useRef(false);
    const lastInitialIndexRef = useRef<number | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const animationFrameRef = useRef<number | null>(null);
    const isFetchingMoreRef = useRef(false);
    const lowMemoryResetTimeoutRef = useRef<number | null>(null);
    const prefetchedThumbsRef = useRef(new Set<string>());
    const prefetchedEmbedsRef = useRef(new Set<string>());
    const { fetchReels, markReelSeen, isLoading, reelsQuery, reelsHasMore } = useCommunityStore();
    const beginReelSwipe = usePerfStore((state) => state.beginReelSwipe);
    const settleReelSwipe = usePerfStore((state) => state.settleReelSwipe);

    const reelSources = useMemo(() => reels.map((reel) => resolveReelSource(reel.videoUrl)), [reels]);
    const renderWindowRadius = lowMemoryMode ? LOW_MEMORY_RENDER_WINDOW_RADIUS : BASE_RENDER_WINDOW_RADIUS;
    const mediaPrimeRadius = lowMemoryMode ? LOW_MEMORY_MEDIA_PRIME_RADIUS : BASE_MEDIA_PRIME_RADIUS;

    // FIX: Keep stable refs for reels/reelSources so updateActiveIndex never
    // needs them in its dep array — preventing handleScroll reference churn
    // when new reels are appended to the list.
    const reelsRef = useRef(reels);
    const reelSourcesRef = useRef(reelSources);
    useEffect(() => {
        reelsRef.current = reels;
        reelSourcesRef.current = reelSources;
    }, [reels, reelSources]);

    const haptic = useCallback(async (style: ImpactStyle = ImpactStyle.Light) => {
        try {
            await Haptics.impact({ style });
        } catch {
            // Ignore haptics errors on unsupported devices.
        }
    }, []);

    const markActiveBufferStatus = useCallback((reelId: string, status: 'ready' | 'failed') => {
        settleReelSwipe({ reelId, status });
    }, [settleReelSwipe]);

    // FIX: updateActiveIndex reads from refs instead of closure-captured arrays.
    // This means handleScroll reference never needs to change when reels update.
    const updateActiveIndex = useCallback(() => {
        const container = containerRef.current;
        const currentReels = reelsRef.current;
        const currentSources = reelSourcesRef.current;
        if (!container || currentReels.length === 0) {
            return;
        }

        const reelHeight = container.clientHeight || 1;
        const nextIndex = Math.max(0, Math.min(currentReels.length - 1, Math.round(container.scrollTop / reelHeight)));
        if (nextIndex === activeIndexRef.current) {
            return;
        }

        activeIndexRef.current = nextIndex;
        setActiveIndex(nextIndex);
        if (currentReels[nextIndex]) {
            const nextReel = currentReels[nextIndex];
            markReelSeen(nextReel.id);
            beginReelSwipe({
                reelId: nextReel.id,
                index: nextIndex,
                sourceKind: currentSources[nextIndex]?.kind === 'file' ? 'file' : 'youtube',
            });
        }
        void haptic();
    }, [beginReelSwipe, haptic, markReelSeen]); // no reels/reelSources dep — uses refs

    const handleScroll = useCallback(() => {
        if (animationFrameRef.current !== null) {
            return;
        }

        animationFrameRef.current = window.requestAnimationFrame(() => {
            animationFrameRef.current = null;
            updateActiveIndex();
        });
    }, [updateActiveIndex]);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) {
            return;
        }

        container.addEventListener('scroll', handleScroll, { passive: true });
        return () => {
            container.removeEventListener('scroll', handleScroll);
        };
    }, [handleScroll]);

    useEffect(() => {
        const container = containerRef.current;
        if (!container || reels.length === 0) {
            return;
        }

        const shouldApplyInitialIndex = !hasInitializedRef.current || lastInitialIndexRef.current !== initialIndex;
        if (!shouldApplyInitialIndex) {
            return;
        }

        const clampedIndex = Math.max(0, Math.min(reels.length - 1, initialIndex));
        hasInitializedRef.current = true;
        lastInitialIndexRef.current = initialIndex;
        activeIndexRef.current = clampedIndex;
        setActiveIndex(clampedIndex);
        // FIX: Use requestAnimationFrame to ensure the DOM has laid out all reel
        // cards before we scroll, preventing scroll to wrong position.
        requestAnimationFrame(() => {
            if (containerRef.current) {
                containerRef.current.scrollTo({ top: clampedIndex * containerRef.current.clientHeight, behavior: 'auto' });
            }
        });
        if (reels[clampedIndex]) {
            const initialReel = reels[clampedIndex];
            markReelSeen(initialReel.id);
            beginReelSwipe({
                reelId: initialReel.id,
                index: clampedIndex,
                sourceKind: reelSources[clampedIndex]?.kind === 'file' ? 'file' : 'youtube',
            });
        }
    }, [beginReelSwipe, initialIndex, markReelSeen, reelSources, reels]);

    useEffect(() => {
        return () => {
            if (animationFrameRef.current !== null) {
                window.cancelAnimationFrame(animationFrameRef.current);
            }
            if (lowMemoryResetTimeoutRef.current !== null) {
                window.clearTimeout(lowMemoryResetTimeoutRef.current);
            }
        };
    }, []);

    useEffect(() => {
        const handleMemoryPressure = () => {
            setLowMemoryMode(true);
            if (lowMemoryResetTimeoutRef.current !== null) {
                window.clearTimeout(lowMemoryResetTimeoutRef.current);
            }
            lowMemoryResetTimeoutRef.current = window.setTimeout(() => {
                setLowMemoryMode(false);
                lowMemoryResetTimeoutRef.current = null;
            }, LOW_MEMORY_MODE_TIMEOUT_MS);
        };

        window.addEventListener('app-memory-pressure', handleMemoryPressure);
        return () => window.removeEventListener('app-memory-pressure', handleMemoryPressure);
    }, []);

    useEffect(() => {
        PRECONNECT_DOMAINS.forEach((domain) => {
            ensureHeadLink('dns-prefetch', domain);
            ensureHeadLink('preconnect', domain, { crossOrigin: true });
        });
    }, []);

    useEffect(() => {
        for (let offset = 1; offset <= PREFETCH_LOOKAHEAD; offset += 1) {
            const nextIndex = activeIndex + offset;
            const nextReel = reels[nextIndex];
            const nextSource = reelSources[nextIndex];
            if (!nextReel || !nextSource) {
                break;
            }

            const nextThumb = getFallbackThumbnail(nextReel, nextSource);
            if (!prefetchedThumbsRef.current.has(nextThumb)) {
                const image = new Image();
                image.decoding = 'async';
                image.src = nextThumb;
                prefetchedThumbsRef.current.add(nextThumb);
            }

            if (nextSource.kind === 'youtube' && offset <= EMBED_PREFETCH_LOOKAHEAD) {
                const nextEmbed = `https://www.youtube.com/embed/${nextSource.videoId}?autoplay=0&mute=1&controls=0&playsinline=1&rel=0&enablejsapi=1`;
                if (!prefetchedEmbedsRef.current.has(nextEmbed)) {
                    ensureHeadLink('prefetch', nextEmbed);
                    prefetchedEmbedsRef.current.add(nextEmbed);
                }
            }
        }
    }, [activeIndex, reelSources, reels]);

    useEffect(() => {
        if (!reelsHasMore || isLoading || isFetchingMoreRef.current) {
            return;
        }
        if (activeIndex < reels.length - FETCH_AHEAD_THRESHOLD) {
            return;
        }

        isFetchingMoreRef.current = true;
        fetchReels(reelsQuery || 'coding tips', true).finally(() => {
            isFetchingMoreRef.current = false;
        });
    }, [activeIndex, fetchReels, isLoading, reels.length, reelsHasMore, reelsQuery]);

    const handleLike = useCallback(async (_reelId: string) => {
        await haptic(ImpactStyle.Medium);
    }, [haptic]);

    const handleShare = useCallback(async (reel: Reel) => {
        await haptic(ImpactStyle.Light);
        try {
            if (navigator.share) {
                await navigator.share({
                    title: reel.title,
                    text: reel.description,
                    url: reel.videoUrl,
                });
                return;
            }
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(reel.videoUrl);
            }
        } catch {
            // Ignore share interruptions.
        }
    }, [haptic]);

    const renderWindowStart = Math.max(0, activeIndex - renderWindowRadius);
    const renderWindowEnd = Math.min(reels.length - 1, activeIndex + renderWindowRadius);

    return (
        <div className="fixed inset-0 z-[100] bg-black">
            <button
                onClick={onClose}
                className="absolute top-5 left-4 z-30 w-10 h-10 rounded-full bg-black/50 backdrop-blur-md border border-white/10 flex items-center justify-center active:scale-90 transition-transform"
            >
                <X className="w-5 h-5 text-white" />
            </button>

            <div className="absolute top-6 left-1/2 -translate-x-1/2 z-30 flex gap-1.5 pointer-events-none">
                {reels.slice(0, Math.min(reels.length, 8)).map((_, i) => (
                    <div
                        key={i}
                        className={`h-1 rounded-full transition-all duration-300 ${i === activeIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/30'}`}
                    />
                ))}
            </div>

            <div
                ref={containerRef}
                className="w-full h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar"
                style={{
                    // FIX: overrides global scroll-behavior:smooth from html/body
                    scrollBehavior: 'auto',
                    touchAction: 'pan-y',
                    willChange: 'scroll-position',
                    overscrollBehaviorY: 'contain',
                    // FIX: promote to its own GPU compositing layer
                    WebkitOverflowScrolling: 'touch',
                    transform: 'translateZ(0)',
                }}
            >
                {reels.map((reel, index) => {
                    const source = reelSources[index];
                    if (!source) return null;

                    if (index < renderWindowStart || index > renderWindowEnd) {
                        return <ReelPlaceholder key={reel.id} reel={reel} source={source} />;
                    }

                    const shouldPrime = Math.abs(index - activeIndex) <= mediaPrimeRadius;
                    return (
                        <ReelCard
                            key={reel.id}
                            reel={reel}
                            source={source}
                            isActive={index === activeIndex}
                            shouldPrime={shouldPrime}
                            onLike={handleLike}
                            onShare={handleShare}
                            onActiveBufferStatus={markActiveBufferStatus}
                        />
                    );
                })}

                {isLoading && (
                    <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-30 rounded-full bg-black/60 px-3 py-1.5 text-xs text-white/80 backdrop-blur-md">
                        Loading more reels...
                    </div>
                )}
            </div>
        </div>
    );
}
