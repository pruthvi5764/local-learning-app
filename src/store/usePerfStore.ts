import { create } from 'zustand';

const FRAME_BUDGET_MS = 16.67;
const JANK_THRESHOLD_MS = 50;
const MAX_REEL_METRICS = 24;

export type ReelMetricStatus = 'pending' | 'ready' | 'failed' | 'interrupted';
export type ReelSourceKind = 'youtube' | 'file';

export interface ReelBufferMetric {
    metricId: string;
    reelId: string;
    index: number;
    sourceKind: ReelSourceKind;
    status: ReelMetricStatus;
    startedAtMs: number;
    settledAtMs?: number;
    latencyMs?: number;
}

interface PerfState {
    appStartupMs: number | null;
    nativeStartupMs: number | null;
    droppedFrames: number;
    jankEvents: number;
    worstFrameMs: number;
    latestFrameMs: number;
    reelBufferMetrics: ReelBufferMetric[];
    pendingMetricByReelId: Record<string, string>;
    markAppStartup: (startupMs: number) => void;
    markNativeStartup: (startupMs: number) => void;
    recordFrameDelta: (deltaMs: number) => void;
    beginReelSwipe: (payload: { reelId: string; index: number; sourceKind: ReelSourceKind }) => void;
    settleReelSwipe: (payload: { reelId: string; status: Extract<ReelMetricStatus, 'ready' | 'failed'> }) => void;
    clearPerfMetrics: () => void;
}

function nowMs() {
    if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
        return performance.now();
    }
    return Date.now();
}

function settleMetric(
    metric: ReelBufferMetric,
    status: ReelMetricStatus,
    settledAtMs: number,
): ReelBufferMetric {
    if (metric.status !== 'pending') {
        return metric;
    }

    return {
        ...metric,
        status,
        settledAtMs,
        latencyMs: Math.max(0, Math.round(settledAtMs - metric.startedAtMs)),
    };
}

/**
 * usePerfStore
 * Standard Zustand store created at module level.
 */
export const usePerfStore = create<PerfState>((set) => ({
    appStartupMs: null,
    nativeStartupMs: null,
    droppedFrames: 0,
    jankEvents: 0,
    worstFrameMs: 0,
    latestFrameMs: 0,
    reelBufferMetrics: [],
    pendingMetricByReelId: {},

    markAppStartup: (startupMs) => {
        set((state) => {
            if (state.appStartupMs !== null) return state;
            return { appStartupMs: Math.max(0, Math.round(startupMs)) };
        });
    },

    markNativeStartup: (startupMs) => {
        set(() => ({ nativeStartupMs: Math.max(0, Math.round(startupMs)) }));
    },

    recordFrameDelta: (deltaMs) => {
        const clampedDelta = Math.max(0, Math.round(deltaMs));
        const droppedEstimate = Math.max(0, Math.round(deltaMs / FRAME_BUDGET_MS) - 1);

        set((state) => ({
            latestFrameMs: clampedDelta,
            worstFrameMs: Math.max(state.worstFrameMs, clampedDelta),
            jankEvents: state.jankEvents + (deltaMs > JANK_THRESHOLD_MS ? 1 : 0),
            droppedFrames: state.droppedFrames + droppedEstimate,
        }));
    },

    beginReelSwipe: ({ reelId, index, sourceKind }) => {
        const startedAtMs = nowMs();
        const metricId = `${reelId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

        set((state) => {
            const interruptedMetrics = state.reelBufferMetrics.map((metric) => {
                if (metric.status !== 'pending') return metric;
                return settleMetric(metric, 'interrupted', startedAtMs);
            });

            const nextMetric: ReelBufferMetric = {
                metricId,
                reelId,
                index,
                sourceKind,
                status: 'pending',
                startedAtMs,
            };

            const nextPending = { [reelId]: metricId };

            return {
                pendingMetricByReelId: nextPending,
                reelBufferMetrics: [nextMetric, ...interruptedMetrics].slice(0, MAX_REEL_METRICS),
            };
        });
    },

    settleReelSwipe: ({ reelId, status }) => {
        const settledAtMs = nowMs();
        set((state) => {
            const metricId = state.pendingMetricByReelId[reelId];
            if (!metricId) return state;

            const nextMetrics = state.reelBufferMetrics.map((metric) => {
                if (metric.metricId !== metricId) return metric;
                return settleMetric(metric, status, settledAtMs);
            });

            const nextPending = { ...state.pendingMetricByReelId };
            delete nextPending[reelId];

            return {
                pendingMetricByReelId: nextPending,
                reelBufferMetrics: nextMetrics,
            };
        });
    },

    clearPerfMetrics: () => {
        set((state) => ({
            appStartupMs: state.appStartupMs,
            nativeStartupMs: state.nativeStartupMs,
            droppedFrames: 0,
            jankEvents: 0,
            worstFrameMs: 0,
            latestFrameMs: 0,
            reelBufferMetrics: [],
            pendingMetricByReelId: {},
        }));
    },
}));
