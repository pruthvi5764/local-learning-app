import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Activity, Gauge, Loader2, Timer, X } from 'lucide-react';
import { usePerfStore } from '@/store/usePerfStore';

const HOT_CORNER_REQUIRED_TAPS = 5;
const HOT_CORNER_TAP_WINDOW_MS = 1400;
const FRAME_METRIC_SAMPLE_MS = 120;

type NativeStartupEvent = Event & {
    detail?: {
        firstFrameMs?: number;
    };
};

function PerformancePanelBody({ routePathname, onClose }: { routePathname: string; onClose: () => void }) {
    // 1. Individual primitive selectors for stable React 19 rendering.
    const appStartupMs = usePerfStore((state) => state.appStartupMs);
    const nativeStartupMs = usePerfStore((state) => state.nativeStartupMs);
    const droppedFrames = usePerfStore((state) => state.droppedFrames);
    const jankEvents = usePerfStore((state) => state.jankEvents);
    const worstFrameMs = usePerfStore((state) => state.worstFrameMs);
    const latestFrameMs = usePerfStore((state) => state.latestFrameMs);
    const clearPerfMetrics = usePerfStore((state) => state.clearPerfMetrics);

    // 2. Select raw array for stability.
    const reelBufferMetrics = usePerfStore((state) => state.reelBufferMetrics);

    // 3. Slice OUTSIDE the selector using useMemo.
    const limitedReelBufferMetrics = useMemo(() => 
        reelBufferMetrics.slice(0, 8), 
        [reelBufferMetrics]
    );

    return (
        <div className="fixed top-4 right-4 z-[290] w-[min(92vw,380px)] rounded-2xl border border-cyan-400/30 bg-slate-950/95 p-4 text-slate-100 shadow-2xl backdrop-blur-xl animate-in fade-in zoom-in-95 duration-200">
            <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-cyan-300">
                    <Activity className="h-4 w-4" />
                    <span className="text-sm font-semibold">Performance Panel</span>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    className="rounded-md p-1 text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                    <X className="h-4 w-4" />
                </button>
            </div>

            <div className="space-y-2 rounded-xl border border-white/10 bg-black/30 p-3 text-xs">
                <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-slate-300"><Timer className="h-3.5 w-3.5" /> Web startup</span>
                    <span className="font-semibold text-emerald-300">{appStartupMs ?? 'N/A'} ms</span>
                </div>
                <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-slate-300"><Timer className="h-3.5 w-3.5" /> Native first frame</span>
                    <span className="font-semibold text-emerald-300">{nativeStartupMs ?? 'N/A'} ms</span>
                </div>
                <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-slate-300"><Gauge className="h-3.5 w-3.5" /> Dropped frames</span>
                    <span className="font-semibold text-amber-300">{droppedFrames}</span>
                </div>
                <div className="flex items-center justify-between">
                    <span className="text-slate-300">Jank events ({'>'}50ms)</span>
                    <span className="font-semibold text-amber-300">{jankEvents}</span>
                </div>
                <div className="flex items-center justify-between">
                    <span className="text-slate-300">Worst frame</span>
                    <span className="font-semibold text-amber-200">{worstFrameMs} ms</span>
                </div>
                <div className="flex items-center justify-between">
                    <span className="text-slate-300">Latest frame</span>
                    <span className="font-semibold text-slate-100">{latestFrameMs} ms</span>
                </div>
                <div className="flex items-center justify-between">
                    <span className="text-slate-300">Route</span>
                    <span className="max-w-[220px] truncate font-semibold text-slate-200">{routePathname}</span>
                </div>
            </div>

            <div className="mt-3 rounded-xl border border-white/10 bg-black/30 p-3">
                <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-cyan-200">Reel Telemetry</span>
                    <button
                        type="button"
                        onClick={clearPerfMetrics}
                        className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 hover:text-white"
                    >
                        Clear
                    </button>
                </div>

                {limitedReelBufferMetrics.length === 0 ? (
                    <div className="text-xs text-slate-400">No reel telemetry yet.</div>
                ) : (
                    <div className="space-y-1.5 text-[11px]">
                        {limitedReelBufferMetrics.map((metric) => {
                            const statusColor =
                                metric.status === 'ready'
                                    ? 'text-emerald-300'
                                    : metric.status === 'failed'
                                        ? 'text-rose-300'
                                        : metric.status === 'interrupted'
                                            ? 'text-amber-300'
                                            : 'text-cyan-300';

                            return (
                                <div key={metric.metricId} className="flex items-center justify-between rounded-md bg-white/5 px-2 py-1">
                                    <div className="min-w-0">
                                        <div className="truncate font-semibold text-slate-200">
                                            Reel #{metric.index + 1} ({metric.sourceKind})
                                        </div>
                                        <div className={`text-[10px] uppercase tracking-wide ${statusColor}`}>
                                            {metric.status}
                                        </div>
                                    </div>
                                    <div className="ml-3 shrink-0 font-semibold text-slate-100">
                                        {metric.status === 'pending' ? (
                                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        ) : (
                                            `${metric.latencyMs ?? 0} ms`
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

export function PerformancePanel() {
    const location = useLocation();
    const [isOpen, setIsOpen] = useState(false);
    const tapCountRef = useRef(0);
    const lastTapAtRef = useRef(0);

    useEffect(() => {
        if (typeof performance === 'undefined') return;
        const bootAt = typeof window.__learnEngBootAt === 'number' ? window.__learnEngBootAt : null;
        if (bootAt !== null) {
            usePerfStore.getState().markAppStartup(performance.now() - bootAt);
        }
    }, []);

    useEffect(() => {
        const handleNativeStartup = (event: Event) => {
            const customEvent = event as NativeStartupEvent;
            const firstFrameMs = customEvent.detail?.firstFrameMs;
            if (typeof firstFrameMs === 'number' && Number.isFinite(firstFrameMs)) {
                usePerfStore.getState().markNativeStartup(firstFrameMs);
            }
        };
        window.addEventListener('native-startup-metric', handleNativeStartup as EventListener);
        return () => window.removeEventListener('native-startup-metric', handleNativeStartup as EventListener);
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined' || typeof performance === 'undefined') {
            return;
        }

        let rafId = 0;
        let lastFrameMs = performance.now();
        let lastSampleAtMs = 0;

        const loop = (nowMs: number) => {
            const deltaMs = nowMs - lastFrameMs;
            lastFrameMs = nowMs;

            if (
                document.visibilityState === 'visible' &&
                (lastSampleAtMs === 0 || nowMs - lastSampleAtMs >= FRAME_METRIC_SAMPLE_MS)
            ) {
                lastSampleAtMs = nowMs;
                usePerfStore.getState().recordFrameDelta(deltaMs);
            }

            rafId = window.requestAnimationFrame(loop);
        };

        rafId = window.requestAnimationFrame(loop);
        return () => window.cancelAnimationFrame(rafId);
    }, []);

    const handleHiddenTap = () => {
        const now = Date.now();
        if (now - lastTapAtRef.current > HOT_CORNER_TAP_WINDOW_MS) {
            tapCountRef.current = 0;
        }
        lastTapAtRef.current = now;
        tapCountRef.current += 1;

        if (tapCountRef.current >= HOT_CORNER_REQUIRED_TAPS) {
            tapCountRef.current = 0;
            setIsOpen((open) => !open);
        }
    };

    const handleClose = useCallback(() => setIsOpen(false), []);

    return (
        <>
            <button
                type="button"
                aria-label="Open performance panel"
                onClick={handleHiddenTap}
                className="fixed top-0 right-0 z-[280] h-10 w-10 opacity-[0.01]"
            />

            {isOpen && (
                <PerformancePanelBody routePathname={location.pathname} onClose={handleClose} />
            )}
        </>
    );
}
