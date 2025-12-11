import type { VideoLanguageInfo, LanguagePreference, YouTubeVideo } from '@/types';

/**
 * Multi-Language Support Service
 * Handles language detection, filtering, and subtitle support
 */

const YOUTUBE_API_KEY = import.meta.env.VITE_YOUTUBE_API_KEY;
const YOUTUBE_VIDEOS_URL = 'https://www.googleapis.com/youtube/v3/videos';

// Common language codes and names
export const SUPPORTED_LANGUAGES = {
    'en': 'English',
    'es': 'Spanish',
    'fr': 'French',
    'de': 'German',
    'it': 'Italian',
    'pt': 'Portuguese',
    'ru': 'Russian',
    'ja': 'Japanese',
    'ko': 'Korean',
    'zh': 'Chinese',
    'hi': 'Hindi',
    'ar': 'Arabic',
    'nl': 'Dutch',
    'pl': 'Polish',
    'tr': 'Turkish',
};

/**
 * Detect video language from metadata
 */
export async function detectVideoLanguage(videoId: string): Promise<VideoLanguageInfo | null> {
    if (!YOUTUBE_API_KEY) {
        console.warn('YouTube API key required for language detection');
        return null;
    }

    try {
        const params = new URLSearchParams({
            part: 'snippet,contentDetails',
            id: videoId,
            key: YOUTUBE_API_KEY,
        });

        const response = await fetch(`${YOUTUBE_VIDEOS_URL}?${params}`);

        if (!response.ok) {
            throw new Error(`Failed to fetch video details: ${response.status}`);
        }

        const data = await response.json();

        if (!data.items || data.items.length === 0) {
            return null;
        }

        const video = data.items[0];
        const audioLanguage = video.snippet.defaultAudioLanguage ||
            video.snippet.defaultLanguage ||
            'en'; // Default to English

        // Note: Getting subtitle languages requires captions API
        const subtitleLanguages: string[] = [];

        return {
            videoId,
            audioLanguage,
            subtitleLanguages,
            detectedAt: Date.now()
        };

    } catch (error) {
        console.error('Failed to detect video language:', error);
        return null;
    }
}

/**
 * Detect language from video title and description
 */
export function detectLanguageFromText(video: YouTubeVideo): string {
    const text = `${video.title} ${video.description}`.toLowerCase();

    // Simple heuristic: check for non-English characters
    const hasNonLatin = /[^\u0000-\u007F]/.test(text);

    if (!hasNonLatin) return 'en';

    // Check for specific language patterns
    if (/[\u4E00-\u9FFF]/.test(text)) return 'zh'; // Chinese
    if (/[\u3040-\u309F\u30A0-\u30FF]/.test(text)) return 'ja'; // Japanese
    if (/[\uAC00-\uD7AF]/.test(text)) return 'ko'; // Korean
    if (/[\u0400-\u04FF]/.test(text)) return 'ru'; // Russian
    if (/[\u0600-\u06FF]/.test(text)) return 'ar'; // Arabic
    if (/[\u0900-\u097F]/.test(text)) return 'hi'; // Hindi

    // Default to English if can't determine
    return 'en';
}

/**
 * Filter videos by language preference
 */
export function filterByLanguage(
    videos: YouTubeVideo[],
    preference: LanguagePreference
): YouTubeVideo[] {
    return videos.filter(video => {
        const detectedLang = detectLanguageFromText(video);

        // Check if matches primary language
        if (detectedLang === preference.primary) {
            return true;
        }

        // Check if matches fallback languages
        if (preference.fallback.includes(detectedLang)) {
            return true;
        }

        // If subtitles are acceptable, include all videos
        // (assuming subtitles might be available)
        if (preference.subtitlesAcceptable) {
            return true;
        }

        return false;
    });
}

/**
 * Sort videos by language preference match
 */
export function sortByLanguagePreference(
    videos: YouTubeVideo[],
    preference: LanguagePreference
): YouTubeVideo[] {
    return [...videos].sort((a, b) => {
        const langA = detectLanguageFromText(a);
        const langB = detectLanguageFromText(b);

        // Primary language gets highest priority
        if (langA === preference.primary && langB !== preference.primary) return -1;
        if (langB === preference.primary && langA !== preference.primary) return 1;

        // Fallback languages get medium priority
        const aInFallback = preference.fallback.includes(langA);
        const bInFallback = preference.fallback.includes(langB);

        if (aInFallback && !bInFallback) return -1;
        if (bInFallback && !aInFallback) return 1;

        return 0; // Same priority
    });
}

/**
 * Get language name from code
 */
export function getLanguageName(code: string): string {
    return SUPPORTED_LANGUAGES[code as keyof typeof SUPPORTED_LANGUAGES] || code.toUpperCase();
}

/**
 * Detect if video has subtitles/captions
 */
export async function hasSubtitles(videoId: string): Promise<boolean> {
    if (!YOUTUBE_API_KEY) {
        return false;
    }

    try {
        const params = new URLSearchParams({
            part: 'contentDetails',
            id: videoId,
            key: YOUTUBE_API_KEY,
        });

        const response = await fetch(`${YOUTUBE_VIDEOS_URL}?${params}`);
        const data = await response.json();

        if (data.items && data.items.length > 0) {
            return data.items[0].contentDetails?.caption === 'true';
        }

        return false;
    } catch (error) {
        console.error('Failed to check subtitles:', error);
        return false;
    }
}

/**
 * Get recommended videos in user's preferred language
 */
export async function getRecommendedLanguageVideos(
    videos: YouTubeVideo[],
    preference: LanguagePreference
): Promise<YouTubeVideo[]> {
    // Filter by language
    const filtered = filterByLanguage(videos, preference);

    // Sort by language preference
    const sorted = sortByLanguagePreference(filtered, preference);

    return sorted;
}

/**
 * Enhance video ranking with language preference
 */
export function enhanceRankingWithLanguage(
    baseScore: number,
    video: YouTubeVideo,
    preference: LanguagePreference
): number {
    const detectedLang = detectLanguageFromText(video);

    // Language match contributes up to 10% of total score
    let languageBonus = 0;

    if (detectedLang === preference.primary) {
        languageBonus = 10; // Perfect match
    } else if (preference.fallback.includes(detectedLang)) {
        languageBonus = 5; // Acceptable match
    } else if (preference.subtitlesAcceptable) {
        languageBonus = 2; // Subtitles might help
    }

    return Math.min(100, baseScore + languageBonus);
}

/**
 * Get language statistics for a set of videos
 */
export function getLanguageStatistics(videos: YouTubeVideo[]): Record<string, number> {
    const stats: Record<string, number> = {};

    for (const video of videos) {
        const lang = detectLanguageFromText(video);
        stats[lang] = (stats[lang] || 0) + 1;
    }

    return stats;
}
