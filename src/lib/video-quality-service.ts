import type { VideoQuality, YouTubeVideo } from '@/types';

/**
 * Video Quality Assessment Service
 * Analyzes video quality based on metadata and statistics
 */

// Trusted high-quality channels (same as in youtube-ai-service)
const HIGH_QUALITY_CHANNELS = [
    'UC8butISFwT-Wl7EV0hUK0BQ', // freeCodeCamp.org
    'UCsBjURrPoezykLs9EqgamOA', // Fireship
    'UC-9-kyTW8ZkZNDHQJ6FgpwQ', // Computerphile
    'UC29ju8bIPH5as8OGnQzwJyA', // Traversy Media
    'UCxX9wt5FWQUAAz4UrysqK9A', // CS50
    'UC4JX40jDee_tINbkjycV4Sg', // Tech With Tim
    'UCW5YeuERMmlnqo4oq8vwUpg', // The Net Ninja
    'UCvjgXvBlbQiydffZU7m1_aw', // The Coding Train
    'UCeVMnSShP_Iviwkknt83cww', // Code with Mosh
    'UCFbNIlppjAuEX4znoulh0Cw', // Web Dev Simplified
];

/**
 * Assess audio quality based on available indicators
 */
function assessAudioQuality(video: YouTubeVideo): number {
    let score = 50; // Base score

    // High view count suggests good audio (people wouldn't watch bad audio)
    if (video.viewCount) {
        if (video.viewCount > 1000000) score += 20;
        else if (video.viewCount > 500000) score += 15;
        else if (video.viewCount > 100000) score += 10;
        else if (video.viewCount > 10000) score += 5;
    }

    // High like ratio suggests quality content
    if (video.likeCount && video.viewCount) {
        const likeRatio = video.likeCount / video.viewCount;
        if (likeRatio > 0.05) score += 15;
        else if (likeRatio > 0.03) score += 10;
        else if (likeRatio > 0.01) score += 5;
    }

    // Trusted channels have professional audio
    if (HIGH_QUALITY_CHANNELS.includes(video.channelId)) {
        score += 15;
    }

    return Math.min(100, score);
}

/**
 * Assess visual quality based on resolution and metadata
 */
function assessVisualQuality(video: YouTubeVideo): number {
    let score = 50; // Base score

    // Check thumbnail quality (high-res thumbnails suggest high-res video)
    if (video.thumbnailUrl) {
        if (video.thumbnailUrl.includes('maxresdefault')) score += 20;
        else if (video.thumbnailUrl.includes('hqdefault')) score += 15;
        else if (video.thumbnailUrl.includes('mqdefault')) score += 10;
    }

    // View count correlation
    if (video.viewCount) {
        if (video.viewCount > 1000000) score += 15;
        else if (video.viewCount > 500000) score += 10;
        else if (video.viewCount > 100000) score += 5;
    }

    // Trusted channels have professional visuals
    if (HIGH_QUALITY_CHANNELS.includes(video.channelId)) {
        score += 15;
    }

    return Math.min(100, score);
}

/**
 * Assess production quality based on channel authority and engagement
 */
function assessProductionQuality(video: YouTubeVideo): number {
    let score = 50; // Base score

    // Channel authority
    if (HIGH_QUALITY_CHANNELS.includes(video.channelId)) {
        score += 30; // Trusted channels have professional production
    }

    // Engagement metrics
    if (video.viewCount && video.likeCount) {
        const likeRatio = video.likeCount / video.viewCount;
        if (likeRatio > 0.05) score += 10;
        else if (likeRatio > 0.03) score += 7;
        else if (likeRatio > 0.01) score += 4;
    }

    // View count (popular videos usually have better production)
    if (video.viewCount) {
        if (video.viewCount > 1000000) score += 10;
        else if (video.viewCount > 500000) score += 7;
        else if (video.viewCount > 100000) score += 4;
    }

    return Math.min(100, score);
}

/**
 * Parse resolution from video metadata
 */
function parseResolution(video: YouTubeVideo): string {
    // This would require additional API call to get contentDetails
    // For now, estimate based on thumbnail quality
    if (video.thumbnailUrl) {
        if (video.thumbnailUrl.includes('maxresdefault')) return '1080p+';
        if (video.thumbnailUrl.includes('hqdefault')) return '720p';
        if (video.thumbnailUrl.includes('mqdefault')) return '480p';
    }
    return '720p'; // Default assumption
}

/**
 * Assess overall video quality
 */
export function assessVideoQuality(video: YouTubeVideo): VideoQuality {
    const audioScore = assessAudioQuality(video);
    const visualScore = assessVisualQuality(video);
    const productionScore = assessProductionQuality(video);

    // Overall score is weighted average
    const overallScore = Math.round(
        audioScore * 0.3 +
        visualScore * 0.3 +
        productionScore * 0.4
    );

    return {
        videoId: video.id,
        audioScore,
        visualScore,
        productionScore,
        overallScore,
        resolution: parseResolution(video),
        assessedAt: Date.now()
    };
}

/**
 * Filter videos by minimum quality threshold
 */
export function filterByQuality(
    videos: YouTubeVideo[],
    minQualityScore: number = 60
): YouTubeVideo[] {
    return videos.filter(video => {
        const quality = assessVideoQuality(video);
        return quality.overallScore >= minQualityScore;
    });
}

/**
 * Sort videos by quality score
 */
export function sortByQuality(videos: YouTubeVideo[]): YouTubeVideo[] {
    return [...videos].sort((a, b) => {
        const qualityA = assessVideoQuality(a);
        const qualityB = assessVideoQuality(b);
        return qualityB.overallScore - qualityA.overallScore;
    });
}

/**
 * Get quality recommendations for a video
 */
export function getQualityRecommendations(quality: VideoQuality): string[] {
    const recommendations: string[] = [];

    if (quality.audioScore < 60) {
        recommendations.push('Consider checking audio quality before watching');
    }

    if (quality.visualScore < 60) {
        recommendations.push('Video quality may be lower than HD');
    }

    if (quality.productionScore < 60) {
        recommendations.push('May be amateur production - verify content accuracy');
    }

    if (quality.overallScore >= 80) {
        recommendations.push('High-quality professional content');
    } else if (quality.overallScore >= 60) {
        recommendations.push('Good quality educational content');
    }

    return recommendations;
}

/**
 * Enhance video ranking with quality scores
 */
export function enhanceRankingWithQuality(
    baseScore: number,
    quality: VideoQuality
): number {
    // Quality contributes up to 15% of total score
    const qualityBonus = (quality.overallScore / 100) * 15;
    return Math.min(100, baseScore + qualityBonus);
}
