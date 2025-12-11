import type { LearningPlaylist } from '@/types';

/**
 * Playlist Sharing Service
 * Export and import playlists for sharing
 */

/**
 * Generate shareable URL for a playlist
 */
export function generatePlaylistURL(playlist: LearningPlaylist): string {
    const playlistData = {
        id: playlist.id,
        topic: playlist.topic,
        videos: playlist.videos.map(v => ({
            videoId: v.videoId,
            title: v.title,
            duration: v.duration,
            difficulty: v.difficulty,
            order: v.order
        })),
        totalDuration: playlist.totalDuration,
        difficulty: playlist.difficulty,
        createdAt: playlist.createdAt
    };

    const encoded = btoa(JSON.stringify(playlistData));
    const baseUrl = window.location.origin;
    return `${baseUrl}/playlist/shared/${encoded}`;
}

/**
 * Export playlist as JSON file
 */
export function exportPlaylist(playlist: LearningPlaylist): void {
    const playlistData = JSON.stringify(playlist, null, 2);
    const blob = new Blob([playlistData], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `${playlist.topic.replace(/\s+/g, '-')}-playlist.json`;
    a.click();

    URL.revokeObjectURL(url);
}

/**
 * Import playlist from JSON file
 */
export function importPlaylist(file: File): Promise<LearningPlaylist> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = (e) => {
            try {
                const content = e.target?.result as string;
                const playlist = JSON.parse(content) as LearningPlaylist;

                // Validate playlist structure
                if (!playlist.id || !playlist.topic || !Array.isArray(playlist.videos)) {
                    throw new Error('Invalid playlist format');
                }

                // Reset completion status for imported playlist
                playlist.videos = playlist.videos.map(v => ({
                    ...v,
                    isCompleted: false
                }));
                playlist.completedVideos = 0;
                playlist.id = crypto.randomUUID(); // New ID for imported playlist

                resolve(playlist);
            } catch (error) {
                reject(new Error('Failed to parse playlist file'));
            }
        };

        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsText(file);
    });
}

/**
 * Parse playlist from shared URL
 */
export function parseSharedPlaylist(encodedData: string): LearningPlaylist | null {
    try {
        const decoded = atob(encodedData);
        const playlist = JSON.parse(decoded) as LearningPlaylist;

        // Reset for new user
        playlist.videos = playlist.videos.map(v => ({
            ...v,
            isCompleted: false
        }));
        playlist.completedVideos = 0;
        playlist.id = crypto.randomUUID();

        return playlist;
    } catch (error) {
        console.error('Failed to parse shared playlist:', error);
        return null;
    }
}

/**
 * Copy playlist URL to clipboard
 */
export async function copyPlaylistURL(playlist: LearningPlaylist): Promise<boolean> {
    try {
        const url = generatePlaylistURL(playlist);
        await navigator.clipboard.writeText(url);
        return true;
    } catch (error) {
        console.error('Failed to copy URL:', error);
        return false;
    }
}

/**
 * Share playlist via Web Share API (mobile)
 */
export async function sharePlaylist(playlist: LearningPlaylist): Promise<boolean> {
    if (!navigator.share) {
        return false;
    }

    try {
        const url = generatePlaylistURL(playlist);
        await navigator.share({
            title: `${playlist.topic} - Learning Playlist`,
            text: `Check out this ${playlist.difficulty} level playlist with ${playlist.videos.length} videos!`,
            url
        });
        return true;
    } catch (error) {
        console.error('Failed to share:', error);
        return false;
    }
}

/**
 * Create playlist from video IDs
 */
export async function createPlaylistFromVideoIds(
    topic: string,
    videoIds: string[],
    difficulty: 'beginner' | 'intermediate' | 'advanced' = 'beginner'
): Promise<LearningPlaylist> {
    const videos = videoIds.map((id, index) => ({
        videoId: id,
        order: index + 1,
        title: `Video ${index + 1}`,
        duration: 15, // Default duration
        difficulty,
        isCompleted: false
    }));

    return {
        id: crypto.randomUUID(),
        topic,
        videos,
        totalDuration: videos.length * 15,
        difficulty,
        createdAt: Date.now(),
        completedVideos: 0
    };
}

/**
 * Merge multiple playlists
 */
export function mergePlaylists(playlists: LearningPlaylist[], newTopic: string): LearningPlaylist {
    const allVideos = playlists.flatMap(p => p.videos);

    // Remove duplicates by videoId
    const uniqueVideos = Array.from(
        new Map(allVideos.map(v => [v.videoId, v])).values()
    );

    // Reorder
    const orderedVideos = uniqueVideos.map((v, index) => ({
        ...v,
        order: index + 1,
        isCompleted: false
    }));

    // Determine overall difficulty
    const difficulties = playlists.map(p => p.difficulty);
    const difficulty = difficulties.includes('advanced') ? 'advanced' :
        difficulties.includes('intermediate') ? 'intermediate' :
            'beginner';

    return {
        id: crypto.randomUUID(),
        topic: newTopic,
        videos: orderedVideos,
        totalDuration: orderedVideos.reduce((sum, v) => sum + v.duration, 0),
        difficulty,
        createdAt: Date.now(),
        completedVideos: 0
    };
}
