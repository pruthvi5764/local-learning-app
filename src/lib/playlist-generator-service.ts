import { searchVideos } from './youtube-ai-service';
import type { LearningPlaylist, PlaylistVideo, YouTubeVideo } from '@/types';

/**
 * Playlist Generator Service
 * Creates structured learning paths from multiple videos
 */

// Difficulty keywords for classification
const DIFFICULTY_KEYWORDS = {
    beginner: [
        'beginner', 'introduction', 'basics', 'fundamentals', 'getting started',
        'tutorial', 'crash course', 'learn', 'first', 'start', 'guide'
    ],
    intermediate: [
        'intermediate', 'advanced basics', 'deep dive', 'practical', 'building',
        'project', 'real world', 'hands-on', 'workshop'
    ],
    advanced: [
        'advanced', 'expert', 'master', 'optimization', 'performance', 'architecture',
        'best practices', 'production', 'scalable', 'enterprise'
    ]
};

// Parse ISO 8601 duration to minutes
function parseDuration(duration: string): number {
    if (!duration) return 0;

    // Format: PT#H#M#S
    const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!match) return 0;

    const hours = parseInt(match[1] || '0');
    const minutes = parseInt(match[2] || '0');
    const seconds = parseInt(match[3] || '0');

    return hours * 60 + minutes + Math.ceil(seconds / 60);
}

// Detect video difficulty level
export function detectDifficulty(video: YouTubeVideo): 'beginner' | 'intermediate' | 'advanced' {
    const text = `${video.title} ${video.description}`.toLowerCase();

    let scores = {
        beginner: 0,
        intermediate: 0,
        advanced: 0
    };

    // Count keyword matches
    for (const [level, keywords] of Object.entries(DIFFICULTY_KEYWORDS)) {
        for (const keyword of keywords) {
            if (text.includes(keyword)) {
                scores[level as keyof typeof scores]++;
            }
        }
    }

    // Return level with highest score
    const maxScore = Math.max(scores.beginner, scores.intermediate, scores.advanced);

    if (maxScore === 0) return 'beginner'; // Default to beginner

    if (scores.beginner === maxScore) return 'beginner';
    if (scores.intermediate === maxScore) return 'intermediate';
    return 'advanced';
}

// Order videos by difficulty and logical progression
function orderVideos(videos: YouTubeVideo[]): YouTubeVideo[] {
    // Separate by difficulty
    const beginner = videos.filter(v => detectDifficulty(v) === 'beginner');
    const intermediate = videos.filter(v => detectDifficulty(v) === 'intermediate');
    const advanced = videos.filter(v => detectDifficulty(v) === 'advanced');

    // Sort each group by view count (more popular first)
    const sortByViews = (a: YouTubeVideo, b: YouTubeVideo) =>
        (b.viewCount || 0) - (a.viewCount || 0);

    beginner.sort(sortByViews);
    intermediate.sort(sortByViews);
    advanced.sort(sortByViews);

    // Combine: beginner → intermediate → advanced
    return [...beginner, ...intermediate, ...advanced];
}

// Determine overall playlist difficulty
function determinePlaylistDifficulty(videos: PlaylistVideo[]): 'beginner' | 'intermediate' | 'advanced' {
    const counts = {
        beginner: videos.filter(v => v.difficulty === 'beginner').length,
        intermediate: videos.filter(v => v.difficulty === 'intermediate').length,
        advanced: videos.filter(v => v.difficulty === 'advanced').length
    };

    // Majority wins
    if (counts.beginner >= counts.intermediate && counts.beginner >= counts.advanced) {
        return 'beginner';
    }
    if (counts.advanced >= counts.intermediate) {
        return 'advanced';
    }
    return 'intermediate';
}

/**
 * Generate a learning playlist for a topic
 */
export async function generatePlaylist(
    topic: string,
    maxVideos: number = 10
): Promise<LearningPlaylist> {
    console.log(`📚 Generating playlist for: "${topic}"`);

    try {
        // Search for videos
        const searchResult = await searchVideos(topic, maxVideos);

        if (searchResult.videos.length === 0) {
            throw new Error('No videos found for topic');
        }

        // Order videos by difficulty
        const orderedVideos = orderVideos(searchResult.videos);

        // Convert to PlaylistVideo format
        const playlistVideos: PlaylistVideo[] = orderedVideos.map((video, index) => ({
            videoId: video.id,
            order: index + 1,
            title: video.title,
            duration: parseDuration(video.duration || ''),
            difficulty: detectDifficulty(video),
            isCompleted: false
        }));

        // Calculate total duration
        const totalDuration = playlistVideos.reduce((sum, v) => sum + v.duration, 0);

        // Determine playlist difficulty
        const difficulty = determinePlaylistDifficulty(playlistVideos);

        const playlist: LearningPlaylist = {
            id: crypto.randomUUID(),
            topic,
            videos: playlistVideos,
            totalDuration,
            difficulty,
            createdAt: Date.now(),
            completedVideos: 0
        };

        console.log(`✅ Generated playlist with ${playlistVideos.length} videos (${totalDuration} min total)`);

        return playlist;

    } catch (error) {
        console.error('Failed to generate playlist:', error);

        // Return empty playlist on error
        return {
            id: crypto.randomUUID(),
            topic,
            videos: [],
            totalDuration: 0,
            difficulty: 'beginner',
            createdAt: Date.now(),
            completedVideos: 0
        };
    }
}

/**
 * Generate a multi-topic learning path
 */
export async function generateLearningPath(
    topics: string[],
    videosPerTopic: number = 5
): Promise<LearningPlaylist[]> {
    console.log(`🎯 Generating learning path for ${topics.length} topics`);

    const playlists: LearningPlaylist[] = [];

    for (const topic of topics) {
        try {
            const playlist = await generatePlaylist(topic, videosPerTopic);
            playlists.push(playlist);

            // Small delay to avoid rate limiting
            await new Promise(resolve => setTimeout(resolve, 500));
        } catch (error) {
            console.error(`Failed to generate playlist for "${topic}":`, error);
        }
    }

    return playlists;
}

/**
 * Get recommended next video in playlist
 */
export function getNextVideo(playlist: LearningPlaylist): PlaylistVideo | null {
    const nextVideo = playlist.videos.find(v => !v.isCompleted);
    return nextVideo || null;
}

/**
 * Calculate playlist progress percentage
 */
export function calculateProgress(playlist: LearningPlaylist): number {
    if (playlist.videos.length === 0) return 0;
    return Math.round((playlist.completedVideos / playlist.videos.length) * 100);
}

/**
 * Get estimated time remaining
 */
export function getTimeRemaining(playlist: LearningPlaylist): number {
    const remainingVideos = playlist.videos.filter(v => !v.isCompleted);
    return remainingVideos.reduce((sum, v) => sum + v.duration, 0);
}

/**
 * Suggest related playlists based on completed topics
 */
export function suggestRelatedTopics(completedTopics: string[]): string[] {
    const suggestions: Record<string, string[]> = {
        'javascript': ['TypeScript', 'React', 'Node.js', 'Vue.js'],
        'python': ['Django', 'Flask', 'Data Science', 'Machine Learning'],
        'react': ['Next.js', 'Redux', 'React Native', 'TypeScript'],
        'typescript': ['Angular', 'React', 'Node.js', 'NestJS'],
        'html': ['CSS', 'JavaScript', 'Web Design', 'Responsive Design'],
        'css': ['Sass', 'Tailwind CSS', 'CSS Grid', 'Flexbox'],
        'node': ['Express', 'MongoDB', 'REST API', 'GraphQL'],
        'docker': ['Kubernetes', 'DevOps', 'CI/CD', 'Linux'],
        'git': ['GitHub', 'GitLab', 'Version Control', 'Collaboration'],
        'sql': ['PostgreSQL', 'MySQL', 'Database Design', 'NoSQL'],
    };

    const related = new Set<string>();

    for (const topic of completedTopics) {
        const topicLower = topic.toLowerCase();
        for (const [key, values] of Object.entries(suggestions)) {
            if (topicLower.includes(key)) {
                values.forEach(v => related.add(v));
            }
        }
    }

    // Remove already completed topics
    const completedSet = new Set(completedTopics.map(t => t.toLowerCase()));
    return Array.from(related).filter(topic =>
        !completedSet.has(topic.toLowerCase())
    ).slice(0, 5);
}
