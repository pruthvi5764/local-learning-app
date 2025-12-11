import type { VideoProgress } from '@/types';

/**
 * Video Progress Tracking Service
 * Tracks watch position and enables resume functionality
 */

const STORAGE_KEY = 'video_progress';

// Get all video progress from storage
function getAllProgress(): Record<string, VideoProgress> {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        return stored ? JSON.parse(stored) : {};
    } catch (error) {
        console.error('Failed to load video progress:', error);
        return {};
    }
}

// Save all progress to storage
function saveAllProgress(progress: Record<string, VideoProgress>): void {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (error) {
        console.error('Failed to save video progress:', error);
    }
}

/**
 * Save video progress
 */
export function saveVideoProgress(videoId: string, currentTime: number, duration: number): void {
    const allProgress = getAllProgress();

    const progress: VideoProgress = {
        videoId,
        currentTime,
        duration,
        percentage: duration > 0 ? (currentTime / duration) * 100 : 0,
        lastWatched: Date.now(),
        completed: currentTime >= duration * 0.95, // 95% watched = completed
    };

    allProgress[videoId] = progress;
    saveAllProgress(allProgress);
}

/**
 * Get video progress
 */
export function getVideoProgress(videoId: string): VideoProgress | null {
    const allProgress = getAllProgress();
    return allProgress[videoId] || null;
}

/**
 * Mark video as completed
 */
export function markVideoCompleted(videoId: string, duration: number): void {
    saveVideoProgress(videoId, duration, duration);
}

/**
 * Clear video progress
 */
export function clearVideoProgress(videoId: string): void {
    const allProgress = getAllProgress();
    delete allProgress[videoId];
    saveAllProgress(allProgress);
}

/**
 * Get all videos in progress (not completed)
 */
export function getVideosInProgress(): VideoProgress[] {
    const allProgress = getAllProgress();
    return Object.values(allProgress)
        .filter(p => !p.completed && p.percentage > 5) // At least 5% watched
        .sort((a, b) => b.lastWatched - a.lastWatched); // Most recent first
}

/**
 * Get completed videos
 */
export function getCompletedVideos(): VideoProgress[] {
    const allProgress = getAllProgress();
    return Object.values(allProgress)
        .filter(p => p.completed)
        .sort((a, b) => b.lastWatched - a.lastWatched);
}

/**
 * Get total watch time across all videos (in seconds)
 */
export function getTotalWatchTime(): number {
    const allProgress = getAllProgress();
    return Object.values(allProgress).reduce((total, p) => total + p.currentTime, 0);
}

/**
 * Get watch statistics
 */
export function getWatchStatistics(): {
    totalVideos: number;
    completedVideos: number;
    inProgressVideos: number;
    totalWatchTime: number; // seconds
    averageCompletion: number; // percentage
} {
    const allProgress = getAllProgress();
    const videos = Object.values(allProgress);

    const completed = videos.filter(v => v.completed);
    const inProgress = videos.filter(v => !v.completed && v.percentage > 5);
    const totalWatchTime = videos.reduce((sum, v) => sum + v.currentTime, 0);
    const avgCompletion = videos.length > 0
        ? videos.reduce((sum, v) => sum + v.percentage, 0) / videos.length
        : 0;

    return {
        totalVideos: videos.length,
        completedVideos: completed.length,
        inProgressVideos: inProgress.length,
        totalWatchTime,
        averageCompletion: avgCompletion,
    };
}

/**
 * Auto-save progress at intervals
 */
export function createProgressTracker(
    videoId: string,
    videoElement: HTMLVideoElement,
    onProgress?: (progress: VideoProgress) => void
): () => void {
    const interval = setInterval(() => {
        if (!videoElement.paused && !videoElement.ended) {
            const currentTime = videoElement.currentTime;
            const duration = videoElement.duration;

            if (duration > 0) {
                saveVideoProgress(videoId, currentTime, duration);

                if (onProgress) {
                    const progress = getVideoProgress(videoId);
                    if (progress) onProgress(progress);
                }
            }
        }
    }, 5000); // Save every 5 seconds

    // Return cleanup function
    return () => clearInterval(interval);
}

/**
 * Resume video from saved position
 */
export function resumeVideo(videoId: string, videoElement: HTMLVideoElement): boolean {
    const progress = getVideoProgress(videoId);

    if (progress && progress.currentTime > 5 && !progress.completed) {
        videoElement.currentTime = progress.currentTime;
        return true;
    }

    return false;
}
