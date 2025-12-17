
import { useAppStore } from "@/store/useAppStore";
import { enhanceRankingWithTranscript, simulateTranscriptAnalysis } from './video-transcript-service';
import { assessVideoQuality, enhanceRankingWithQuality } from './video-quality-service';
import { enhanceRankingWithLanguage } from './multi-language-service';

// YouTube Data API Configuration
const getYouTubeApiKey = () => {
    const storeKey = useAppStore.getState().aiSettings.youtubeApiKey;
    return storeKey || import.meta.env.VITE_YOUTUBE_API_KEY;
};
const YOUTUBE_SEARCH_URL = "https://www.googleapis.com/youtube/v3/search";
const YOUTUBE_VIDEOS_URL = "https://www.googleapis.com/youtube/v3/videos";

// Trusted educational channels (prioritized in search)
const EDUCATIONAL_CHANNELS = [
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



export interface YouTubeVideo {
    id: string;
    title: string;
    description: string;
    channelTitle: string;
    channelId: string;
    thumbnailUrl: string;
    publishedAt: string;
    viewCount?: number;
    likeCount?: number;
    duration?: string;
    relevanceScore?: number;
}

export interface VideoSearchResult {
    videos: YouTubeVideo[];
    source: 'api' | 'ai' | 'fallback';
    query: string;
}

// --- YouTube Data API Functions ---

async function searchYouTubeAPI(query: string, maxResults: number = 10): Promise<YouTubeVideo[]> {
    const apiKey = getYouTubeApiKey();
    if (!apiKey) {
        throw new Error('YouTube API key not configured');
    }

    const searchParams = new URLSearchParams({
        part: 'snippet',
        q: `${query} tutorial programming learn`,
        type: 'video',
        maxResults: maxResults.toString(),
        order: 'relevance',
        videoDuration: 'medium', // 4-20 minutes
        videoDefinition: 'high',
        videoEmbeddable: 'true',
        key: apiKey,
    });

    const searchResponse = await fetch(`${YOUTUBE_SEARCH_URL}?${searchParams}`);

    if (!searchResponse.ok) {
        throw new Error(`YouTube API error: ${searchResponse.status}`);
    }

    const searchData = await searchResponse.json();
    const videoIds = searchData.items.map((item: any) => item.id.videoId).join(',');

    // Get detailed video statistics
    const videosParams = new URLSearchParams({
        part: 'statistics,contentDetails',
        id: videoIds,
        key: apiKey,
    });

    const videosResponse = await fetch(`${YOUTUBE_VIDEOS_URL}?${videosParams}`);
    const videosData = await videosResponse.json();

    // Combine search results with statistics
    const videos: YouTubeVideo[] = searchData.items.map((item: any, index: number) => {
        const stats = videosData.items[index]?.statistics || {};
        const contentDetails = videosData.items[index]?.contentDetails || {};

        return {
            id: item.id.videoId,
            title: item.snippet.title,
            description: item.snippet.description,
            channelTitle: item.snippet.channelTitle,
            channelId: item.snippet.channelId,
            thumbnailUrl: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.default.url,
            publishedAt: item.snippet.publishedAt,
            viewCount: parseInt(stats.viewCount || '0'),
            likeCount: parseInt(stats.likeCount || '0'),
            duration: contentDetails.duration,
            relevanceScore: 0 // Will be calculated later
        };
    });

    return rankVideos(videos, query);
}

// --- AI-Powered Video Recommendation ---

async function generateWithAI(prompt: string): Promise<string> {
    const { aiSettings } = useAppStore.getState();
    const { provider, apiKey } = aiSettings;

    if (!apiKey) throw new Error('API key required');

    let url = '';
    let payloadModel = '';

    if (provider === 'openai') {
        url = 'https://api.openai.com/v1/chat/completions';
        payloadModel = 'gpt-4o-mini';
    } else if (provider === 'groq') {
        url = 'https://api.groq.com/openai/v1/chat/completions';
        payloadModel = 'llama-3.1-70b-versatile';
    } else {
        throw new Error('Invalid AI provider');
    }

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model: payloadModel,
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.3,
        }),
    });

    if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
}



// --- Video Ranking Algorithm (Enhanced with all services) ---

function rankVideos(videos: YouTubeVideo[], query: string): YouTubeVideo[] {
    const queryLower = query.toLowerCase();
    const queryWords = queryLower.split(/\s+/);
    const { languagePreference, videoFeedback } = useAppStore.getState();

    return videos.map(video => {
        let score = 0;

        // 1. Channel Authority (0-30 points)
        if (EDUCATIONAL_CHANNELS.includes(video.channelId)) {
            score += 30;
        }

        // 2. Title Relevance (0-25 points)
        const titleLower = video.title.toLowerCase();
        const titleWords = titleLower.split(/\s+/);
        const matchingWords = queryWords.filter(word => titleWords.includes(word));
        score += (matchingWords.length / queryWords.length) * 25;

        // 3. View Count (0-20 points)
        if (video.viewCount) {
            if (video.viewCount > 1000000) score += 20;
            else if (video.viewCount > 500000) score += 15;
            else if (video.viewCount > 100000) score += 10;
            else if (video.viewCount > 10000) score += 5;
        }

        // 4. Like Ratio (0-15 points)
        if (video.likeCount && video.viewCount) {
            const likeRatio = video.likeCount / video.viewCount;
            if (likeRatio > 0.05) score += 15;
            else if (likeRatio > 0.03) score += 10;
            else if (likeRatio > 0.01) score += 5;
        }

        // 5. Recency (0-10 points)
        const publishDate = new Date(video.publishedAt);
        const ageInDays = (Date.now() - publishDate.getTime()) / (1000 * 60 * 60 * 24);
        if (ageInDays < 365) score += 10;
        else if (ageInDays < 730) score += 7;
        else if (ageInDays < 1095) score += 4;

        // ENHANCEMENT 1: Transcript Analysis (up to +20 points)
        try {
            const transcript = simulateTranscriptAnalysis(video.id, query);
            score = enhanceRankingWithTranscript(score, transcript, query);
        } catch (error) {
            // Transcript analysis is optional
        }

        // ENHANCEMENT 2: User Feedback (up to +15 points)
        const feedback = videoFeedback[video.id];
        if (feedback) {
            // Positive feedback boosts score
            if (feedback.helpful) score += 10;
            if (feedback.completed) score += 5;
            if (feedback.rating >= 4) score += (feedback.rating - 3) * 5;

            // Negative feedback reduces score
            if (feedback.rating <= 2) score -= (3 - feedback.rating) * 5;
        }

        // ENHANCEMENT 4: Language Preference (up to +10 points)
        score = enhanceRankingWithLanguage(score, video, languagePreference);

        // ENHANCEMENT 5: Quality Assessment (up to +15 points)
        const quality = assessVideoQuality(video);
        score = enhanceRankingWithQuality(score, quality);

        return { ...video, relevanceScore: Math.min(100, score) };
    }).sort((a, b) => (b.relevanceScore || 0) - (a.relevanceScore || 0));
}

// --- Main Export Functions ---

/**
 * Get the best YouTube video for a topic using multi-source strategy
 * Priority: YouTube API → AI Recommendation → Curated Fallback
 */
/**
 * Get the best YouTube video for a topic using strict "Fetch -> Select" pipeline.
 * 1. Fetch REAL videos via YouTube Data API.
 * 2. Ask AI to select the best one from that specific list.
 * 3. Validate the selection exists in the list.
 */
export async function getVideoForTopic(topic: string): Promise<string> {
    console.log('🎥 YouTube AI Service: Getting video for topic:', topic);

    let candidateVideos: YouTubeVideo[] = [];
    const apiKey = getYouTubeApiKey();

    // Step 1: Fetch REAL verified videos from YouTube API
    try {
        if (apiKey) {
            console.log('🔍 Step 1: Fetching candidate videos via YouTube API...');
            candidateVideos = await searchYouTubeAPI(topic, 10); // Fetch top 10 candidates
            console.log(`✅ Found ${candidateVideos.length} candidates.`);
        }
    } catch (error) {
        console.warn('⚠️ YouTube API search failed:', error);
    }

    // Step 2: Use AI to select the best video from the list
    if (candidateVideos.length > 0) {
        try {
            console.log('🤔 Step 2: Asking AI to select the best video from candidates...');
            const selectedId = await selectBestVideoWithAI(topic, candidateVideos);

            // Step 3: Strict Validation
            const isValid = candidateVideos.some(v => v.id === selectedId);

            if (isValid) {
                console.log(`✅ AI successfully selected verified video: ${selectedId}`);
                return selectedId;
            } else {
                console.error(`❌ AI Security Block: AI returned ID ${selectedId} which was NOT in the provided list.`);
            }

        } catch (error) {
            console.error('⚠️ AI selection failed:', error);
        }

        // Fallback: If AI fails but we have videos, return the first one (most relevant by YouTube ranking)
        console.log('⚠️ AI selection failed or invalid. Falling back to top YouTube result.');
        return candidateVideos[0].id;
    }

    // Step 4: Final Fallback (No API key or API failure)
    console.log('📚 Step 4: No candidates found. Asking AI for optimized search query...');
    try {
        const optimizedQuery = await generateWithAI(`
            You are a YouTube Search Expert.
            I need to find the absolute best educational video for the topic: "${topic}".
            
            Return a highly optimized, precise YouTube search query (max 6 words).
            Focus on high-quality tutorials, crash courses, or deep dives.
            
            Return ONLY the clean query string. Do not include quotes or "Search query:".
        `);

        const cleanQuery = optimizedQuery.replace(/["']/g, '').trim();
        console.log(`✅ AI Optimized Query: "${cleanQuery}"`);
        return `SEARCH:${cleanQuery}`;
    } catch (e) {
        console.warn('⚠️ AI Query Optimization failed, using simple fallback.');
        return `SEARCH:${topic}`;
    }
}

/**
 * Strict AI Selection Helper
 * Ask AI to choose one video from the provided list.
 */
async function selectBestVideoWithAI(topic: string, videos: YouTubeVideo[]): Promise<string> {
    const videoListFormatted = videos.map((v, i) => `
${i + 1}.
videoId: ${v.id}
title: ${v.title}
channel: ${v.channelTitle}
views: ${v.viewCount || 'N/A'}
duration: ${v.duration || 'N/A'}
`).join('\n');

    const prompt = `You are an expert technical educator.

Below is a list of REAL YouTube videos for the topic: "${topic}".

Choose the SINGLE BEST video for deep learning quality.
Return ONLY the videoId from the list.
DO NOT explain.
DO NOT modify the ID.
DO NOT generate a new ID.

VIDEOS:
${videoListFormatted}
`;

    const response = await generateWithAI(prompt);

    // Clean response to get just the ID
    const cleanId = response.trim().replace(/['"`]/g, '').split('\n')[0].trim();
    return cleanId;
}

/**
 * Search for multiple videos on a topic
 * Returns detailed video information with ranking
 */
export async function searchVideos(topic: string, maxResults: number = 10): Promise<VideoSearchResult> {
    console.log('🔍 YouTube AI Service: Searching videos for:', topic);

    try {
        // Try YouTube API first
        const apiKey = getYouTubeApiKey();
        if (apiKey) {
            const videos = await searchYouTubeAPI(topic, maxResults);
            return {
                videos,
                source: 'api',
                query: topic,
            };
        }
    } catch (error) {
        console.warn('⚠️ YouTube API search failed:', error);
    }

    // Strategy 2: AI Recommendation - REMOVED strictly to prevent hallucinations
    // AI cannot reliably guess video IDs without access.

    // Final fallback
    const videoId = `SEARCH:${topic}`;
    return {
        videos: [{
            id: videoId,
            title: `Learn ${topic}`,
            description: 'Curated educational video',
            channelTitle: 'Educational Content',
            channelId: '',
            thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
            publishedAt: new Date().toISOString(),
        }],
        source: 'fallback',
        query: topic,
    };
}

/**
 * Get video metadata by ID
 */
export async function getVideoMetadata(videoId: string): Promise<YouTubeVideo | null> {
    const apiKey = getYouTubeApiKey();
    if (!apiKey) {
        return null;
    }

    try {
        const params = new URLSearchParams({
            part: 'snippet,statistics,contentDetails',
            id: videoId,
            key: apiKey,
        });

        const response = await fetch(`${YOUTUBE_VIDEOS_URL}?${params}`);
        const data = await response.json();

        if (data.items && data.items.length > 0) {
            const item = data.items[0];
            return {
                id: item.id,
                title: item.snippet.title,
                description: item.snippet.description,
                channelTitle: item.snippet.channelTitle,
                channelId: item.snippet.channelId,
                thumbnailUrl: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.default.url,
                publishedAt: item.snippet.publishedAt,
                viewCount: parseInt(item.statistics.viewCount || '0'),
                likeCount: parseInt(item.statistics.likeCount || '0'),
                duration: item.contentDetails.duration,
            };
        }
    } catch (error) {
        console.error('Failed to get video metadata:', error);
    }

    return null;
}
