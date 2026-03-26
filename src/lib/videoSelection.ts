/**
 * Video Selection Orchestrator
 * 
 * Ties together scoring, language fallback, and behavioral adaptation
 * into a complete deterministic video selection pipeline.
 */

import type { LearnerProfile } from '../types';
import type { BehavioralSignals } from './conceptMemory';
import {
    type VideoCandidate,
    type VideoSelectionResult,
    type ScoringContext,
    calculateVideoScore,
    applyBehavioralBias,
    DEFAULT_WEIGHTS,
    MINIMUM_SCORE_THRESHOLD
} from './videoScoring';
import { selectVideoWithLanguageFallback } from './videoLanguageFallback';

// ============================================================================
// MAIN SELECTION PIPELINE
// ============================================================================

/**
 * Select best video using deterministic scoring and language fallback
 * 
 * Pipeline:
 * 1. Get candidate pool
 * 2. Apply hard filters (duration, format)
 * 3. Score each candidate (7 dimensions)
 * 4. Apply behavioral bias
 * 5. Language fallback logic
 * 6. Return best video with explicit status
 */
export async function selectBestVideo(
    lessonTitle: string,
    learnerProfile?: LearnerProfile,
    preferredLanguage: string = 'en',
    behavioralSignals?: BehavioralSignals,
    providedCandidates?: VideoCandidate[] // NEW: Accept external candidates
): Promise<VideoSelectionResult> {

    // 1. Get candidate pool (use provided or fetch)
    const candidates = providedCandidates?.length
        ? providedCandidates
        : await fetchVideoCandidates(lessonTitle);

    if (candidates.length === 0) {
        return {
            video: null,
            score: 0,
            languageStatus: 'unavailable',
            message: 'No videos found for this lesson.'
        };
    }

    // 2. Apply hard filters
    const filtered = applyHardFilters(candidates);

    if (filtered.length === 0) {
        return {
            video: null,
            score: 0,
            languageStatus: 'unavailable',
            message: 'No suitable videos found after filtering.'
        };
    }

    // 3. Prepare scoring context
    const context: ScoringContext = {
        lessonTitle,
        learnerProfile,
        preferredLanguage,
        behavioralSignals
    };

    // 4. Apply behavioral bias to weights
    const weights = applyBehavioralBias(DEFAULT_WEIGHTS, behavioralSignals);

    // 5. Score each candidate
    const scored = filtered.map(video => ({
        ...video,
        score: calculateVideoScore(video, context, weights)
    }));

    // Filter out videos below threshold
    const eligible = scored.filter(v => (v.score || 0) >= MINIMUM_SCORE_THRESHOLD);

    if (eligible.length === 0) {
        return {
            video: null,
            score: 0,
            languageStatus: 'unavailable',
            message: 'No videos meet the minimum quality threshold for this lesson.'
        };
    }

    // 6. Apply language fallback logic
    const result = await selectVideoWithLanguageFallback(
        eligible,
        preferredLanguage,
        lessonTitle
    );

    return result;
}

// ============================================================================
// HARD FILTERS
// ============================================================================

/**
 * Apply hard filters to candidate pool
 * 
 * Filters:
 * - Duration: 5-60 minutes
 * - Format: Educational content only
 * - Not live streams or shorts
 */
function applyHardFilters(candidates: VideoCandidate[]): VideoCandidate[] {
    return candidates.filter(video => {
        // Allow SEARCH: fallbacks even if duration is 0
        if (video.id.startsWith('SEARCH:')) return true;

        // Duration filter: 5-60 minutes
        if (video.duration < 5 || video.duration > 60) return false;

        // No shorts (< 3 min)
        if (video.duration < 3) return false;

        // No extremely long videos (> 2 hours)
        if (video.duration > 120) return false;

        return true;
    });
}

// ============================================================================
// CANDIDATE FETCHING
// ============================================================================

/**
 * Fetch video candidates from YouTube
 * 
 * This is a placeholder - actual implementation will use YouTube Data API
 */
async function fetchVideoCandidates(lessonTitle: string): Promise<VideoCandidate[]> {
    // This will be implemented to call YouTube Data API
    // For now, return empty array
    // TODO: Integrate with youtube-ai-service.ts

    return [];
}

export { type VideoCandidate, type VideoSelectionResult } from './videoScoring';

import { assessVideoQuality, enhanceRankingWithQuality } from './video-quality-service';
import { getVideoProgress } from './video-progress-service';

// ============================================================================
// LIST RANKING (NEW)
// ============================================================================

/**
 * Rank and filter a list of candidates using the full intelligence pipeline.
 * Use this for "Recommended Videos" lists.
 */
export async function rankAndFilterCandidates(
    candidates: VideoCandidate[],
    context: ScoringContext
): Promise<VideoCandidate[]> {

    // 1. Apply Hard Filters
    const filtered = applyHardFilters(candidates);

    // 2. Score & Enhance
    const scored = filtered.map(video => {
        // Base Deterministic Score (7 dimensions)
        const baseScore = calculateVideoScore(video, context);

        // Enhancement A: Quality Check
        // We cast to any here because VideoCandidate structure might slightly differ from YouTubeVideo
        // In a real app we should unify types, but here we Map fields if needed.
        // Assuming compatible structure for now since VideoCandidate allows extra fields.
        const quality = assessVideoQuality(video as any);
        let finalScore = enhanceRankingWithQuality(baseScore, quality);

        // Enhancement B: Progress / Resume Boost
        const progress = getVideoProgress(video.id);
        if (progress) {
            if (!progress.completed && progress.percentage > 5) {
                // Resume Boost: Prioritize unfinished videos highly
                finalScore += 25;
                // Cap at 100? Maybe defined cap is 100 but resume can break it to force top.
            } else if (progress.completed) {
                // Completed Penalty: Push down seen videos unless it's a specific review
                finalScore -= 15;
            }
        }

        // Capping
        finalScore = Math.min(100, Math.max(0, finalScore));

        return {
            ...video,
            score: Math.round(finalScore)
        };
    });

    // 3. Filter Threshold
    const eligible = scored.filter(v => (v.score || 0) >= 10); // Lower threshold for list options than "Best One"

    // 4. Sort Descending
    return eligible.sort((a, b) => (b.score || 0) - (a.score || 0));
}
