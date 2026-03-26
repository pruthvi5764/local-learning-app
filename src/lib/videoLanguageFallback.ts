/**
 * Strict Language Fallback Logic
 * 
 * Principle: Never silently downgrade language quality.
 * If we fall back, we say so explicitly.
 */

import type { VideoCandidate, VideoSelectionResult } from './videoScoring';
import { MINIMUM_SCORE_THRESHOLD } from './videoScoring';

// ============================================================================
// LANGUAGE GUARANTEE PRINCIPLE
// ============================================================================

/**
 * Language Selection Order:
 * 1. Native video in preferred language
 * 2. Video with high-quality captions in preferred language
 * 3. Best English video + notes in preferred language
 * 4. STOP - no silent compromises
 */

// ============================================================================
// STEP 1: NATIVE VIDEO
// ============================================================================

/**
 * Find best video with native audio in preferred language
 */
export function findBestNativeVideo(
    candidates: VideoCandidate[],
    preferredLanguage: string
): VideoCandidate | null {
    const nativeVideos = candidates.filter(
        video =>
            video.audioLanguage === preferredLanguage &&
            (video.score || 0) >= MINIMUM_SCORE_THRESHOLD
    );

    if (nativeVideos.length === 0) return null;

    // Sort by score descending
    nativeVideos.sort((a, b) => (b.score || 0) - (a.score || 0));

    return nativeVideos[0];
}

// ============================================================================
// STEP 2: HIGH-QUALITY CAPTIONS
// ============================================================================

/**
 * Find best video with high-quality manual captions in preferred language
 */
export function findBestCaptionedVideo(
    candidates: VideoCandidate[],
    preferredLanguage: string
): VideoCandidate | null {
    const captionedVideos = candidates.filter(
        video =>
            video.audioLanguage !== preferredLanguage && // Not native
            video.hasManualCaptions === true && // Manual captions only
            video.availableCaptions?.includes(preferredLanguage) &&
            (video.score || 0) >= MINIMUM_SCORE_THRESHOLD
    );

    if (captionedVideos.length === 0) return null;

    // Sort by score descending
    captionedVideos.sort((a, b) => (b.score || 0) - (a.score || 0));

    return captionedVideos[0];
}

// ============================================================================
// STEP 3: ENGLISH VIDEO + NOTES
// ============================================================================

/**
 * Find best English video (will generate notes in preferred language)
 */
export function findBestEnglishVideo(
    candidates: VideoCandidate[]
): VideoCandidate | null {
    const englishVideos = candidates.filter(
        video =>
            video.audioLanguage === 'en' &&
            (video.score || 0) >= MINIMUM_SCORE_THRESHOLD
    );

    if (englishVideos.length === 0) return null;

    // Sort by score descending
    englishVideos.sort((a, b) => (b.score || 0) - (a.score || 0));

    return englishVideos[0];
}

// ============================================================================
// MAIN FALLBACK LOGIC
// ============================================================================

/**
 * Select video with strict language fallback
 * 
 * Returns result with explicit language status and user message
 */
export async function selectVideoWithLanguageFallback(
    candidates: VideoCandidate[],
    preferredLanguage: string,
    lessonTitle: string
): Promise<VideoSelectionResult> {

    // STEP 1: Native Video in Preferred Language
    const nativeVideo = findBestNativeVideo(candidates, preferredLanguage);
    if (nativeVideo) {
        return {
            video: nativeVideo,
            score: nativeVideo.score || 0,
            languageStatus: 'native',
            message: null // No message needed - perfect match
        };
    }

    // STEP 2: Video with High-Quality Captions
    const captionedVideo = findBestCaptionedVideo(candidates, preferredLanguage);
    if (captionedVideo) {
        const audioLang = getLanguageName(captionedVideo.audioLanguage);
        return {
            video: captionedVideo,
            score: captionedVideo.score || 0,
            languageStatus: 'captioned',
            message: `Video is in ${audioLang}, captions available in your language.`
        };
    }

    // STEP 3: Best English Video + Notes in Preferred Language
    const englishVideo = findBestEnglishVideo(candidates);
    if (englishVideo) {
        return {
            video: englishVideo,
            score: englishVideo.score || 0,
            languageStatus: 'english_with_notes',
            message: 'Best video not available in your language yet. Notes are provided in your language.',
            generateNotesInLanguage: preferredLanguage
        };
    }

    // STEP 4: STOP - No suitable video
    return {
        video: null,
        score: 0,
        languageStatus: 'unavailable',
        message: 'No high-quality video available for this lesson yet.'
    };
}

// ============================================================================
// WHAT WE DON'T DO
// ============================================================================

/**
 * ❌ Downgrade to low-quality local videos
 * ❌ Choose random translated content
 * ❌ Silent compromises
 * 
 * This protects trust.
 */

// ============================================================================
// HELPERS
// ============================================================================

/**
 * Get human-readable language name from code
 */
function getLanguageName(code: string): string {
    const languageNames: Record<string, string> = {
        'en': 'English',
        'es': 'Spanish',
        'fr': 'French',
        'de': 'German',
        'it': 'Italian',
        'pt': 'Portuguese',
        'ru': 'Russian',
        'zh': 'Chinese',
        'ja': 'Japanese',
        'ko': 'Korean',
        'ar': 'Arabic',
        'hi': 'Hindi',
        'bn': 'Bengali',
        'pa': 'Punjabi',
        'te': 'Telugu',
        'mr': 'Marathi',
        'ta': 'Tamil',
        'ur': 'Urdu',
        'gu': 'Gujarati',
        'kn': 'Kannada',
        'ml': 'Malayalam',
        'or': 'Odia'
    };

    return languageNames[code] || code.toUpperCase();
}

/**
 * Validate language fallback result
 */
export function validateLanguageFallback(
    result: VideoSelectionResult,
    preferredLanguage: string
): boolean {
    // If no video, must have unavailable status
    if (!result.video) {
        return result.languageStatus === 'unavailable';
    }

    // If native, must match preferred language
    if (result.languageStatus === 'native') {
        return result.video.audioLanguage === preferredLanguage;
    }

    // If captioned, must have captions in preferred language
    if (result.languageStatus === 'captioned') {
        return result.video.availableCaptions?.includes(preferredLanguage) || false;
    }

    // If English with notes, must be English video
    if (result.languageStatus === 'english_with_notes') {
        return result.video.audioLanguage === 'en' &&
            result.generateNotesInLanguage === preferredLanguage;
    }

    return false;
}
