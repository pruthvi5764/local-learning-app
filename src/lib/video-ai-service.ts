/**
 * video-ai-service.ts
 * Connects the React frontend to the Video AI Multimodal Backend.
 * Automatically passes the user's Groq API key from aiSettings (dynamic key pattern).
 */

import { useAppStore } from '@/store/useAppStore';

const VIDEO_AI_BASE_URL = import.meta.env.VITE_VIDEO_AI_URL || 'http://localhost:8000';

function getGroqKey(): string {
    return useAppStore.getState().aiSettings.groqApiKey || '';
}

function buildHeaders(extra: Record<string, string> = {}): Record<string, string> {
    const key = getGroqKey();
    return {
        ...(key ? { 'X-Groq-Api-Key': key } : {}),
        ...extra,
    };
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface VideoAnalysisResult {
    session_id: string;
    status: string;
    data: {
        analysis: string;
        transcript: string;
        visual_summary?: string;
        session_id: string;
    };
}

// ─── API Calls ────────────────────────────────────────────────────────────────

/**
 * Analyze a YouTube URL using the multimodal backend.
 * The Groq key is pulled automatically from the user's AI Settings.
 */
export async function analyzeYouTubeVideo(
    youtubeUrl: string,
    query: string = 'Summarize this video'
): Promise<VideoAnalysisResult> {
    const response = await fetch(`${VIDEO_AI_BASE_URL}/analyze/url`, {
        method: 'POST',
        headers: buildHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
            youtube_url: youtubeUrl,
            query,
            groq_api_key: getGroqKey(), // Also in body for redundancy
        }),
    });

    if (!response.ok) {
        const err = await response.json().catch(() => ({ detail: response.statusText }));
        throw new Error(err.detail || 'Video analysis failed');
    }

    return response.json();
}

/**
 * Upload a local video file for multimodal analysis.
 */
export async function analyzeVideoFile(
    file: File,
    query: string = 'Summarize this video'
): Promise<VideoAnalysisResult> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${VIDEO_AI_BASE_URL}/analyze/upload?query=${encodeURIComponent(query)}`, {
        method: 'POST',
        headers: buildHeaders(), // No Content-Type — browser sets multipart/form-data boundary
        body: formData,
    });

    if (!response.ok) {
        const err = await response.json().catch(() => ({ detail: response.statusText }));
        throw new Error(err.detail || 'Video upload analysis failed');
    }

    return response.json();
}

/**
 * Fetch a previously stored analysis from Firestore via the backend.
 */
export async function getVideoSession(sessionId: string): Promise<VideoAnalysisResult['data']> {
    const response = await fetch(`${VIDEO_AI_BASE_URL}/sessions/${sessionId}`, {
        headers: buildHeaders(),
    });

    if (!response.ok) {
        throw new Error(`Session ${sessionId} not found`);
    }

    return response.json();
}
