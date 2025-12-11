import { GoogleGenerativeAI } from "@google/generative-ai";
import { useAppStore } from "@/store/useAppStore";
import { enhanceRankingWithTranscript, simulateTranscriptAnalysis } from './video-transcript-service';
import { assessVideoQuality, enhanceRankingWithQuality } from './video-quality-service';
import { enhanceRankingWithLanguage } from './multi-language-service';

// YouTube Data API Configuration
const YOUTUBE_API_KEY = import.meta.env.VITE_YOUTUBE_API_KEY;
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
    if (!YOUTUBE_API_KEY) {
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
        key: YOUTUBE_API_KEY,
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
        key: YOUTUBE_API_KEY,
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
        };
    });

    return rankVideos(videos, query);
}

// --- AI-Powered Video Recommendation ---

async function generateWithAI(prompt: string): Promise<string> {
    const { aiSettings } = useAppStore.getState();
    const { provider, apiKey, model, baseUrl } = aiSettings;

    if (provider === 'gemini') {
        const key = apiKey || import.meta.env.VITE_GEMINI_API_KEY;
        if (!key) throw new Error('No Gemini API key available');

        const genAI = new GoogleGenerativeAI(key);
        const aiModel = genAI.getGenerativeModel({ model: model || 'gemini-pro' });
        const result = await aiModel.generateContent(prompt);
        return result.response.text();
    }

    if (provider === 'openai' || provider === 'custom') {
        if (!apiKey) throw new Error('API key required');

        const url = baseUrl
            ? `${baseUrl.replace(/\/$/, '')}/chat/completions`
            : 'https://api.openai.com/v1/chat/completions';

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
                model: model || 'gpt-4o-mini',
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

    throw new Error('Invalid AI provider');
}

async function getVideoFromAI(topic: string): Promise<string> {
    const prompt = `You are a YouTube video recommendation expert specializing in educational content.

Your task: Find the BEST, MOST POPULAR, and VERIFIED YouTube video for learning about: "${topic}"

STRICT REQUIREMENTS:
1. The video ID MUST be real and exist on YouTube
2. The video MUST be educational and highly rated
3. Prioritize videos from these trusted channels:
   - freeCodeCamp.org (most preferred for comprehensive tutorials)
   - Fireship (for quick, engaging overviews)
   - Traversy Media (for practical web development)
   - The Net Ninja (for structured series)
   - Tech With Tim (for Python and AI)
   - CS50 (for computer science fundamentals)
   - Computerphile (for theoretical concepts)
   - Web Dev Simplified (for modern web development)

4. Choose videos that are:
   - Beginner-friendly and well-explained
   - Between 10-60 minutes long (avoid too short or too long)
   - Have high view counts (100k+ views preferred)
   - Recent (within last 2-3 years if possible)
   - In English

5. DO NOT invent or guess video IDs
6. Think of the actual video title first, then provide its ID

OUTPUT FORMAT:
Return ONLY the 11-character YouTube video ID.
No explanation, no description, no extra text.
Just the ID.

Topic: "${topic}"
Video ID:`;

    const response = await generateWithAI(prompt);

    // Extract and validate video ID
    let videoId = response.trim().replace(/["`\s\n\r]/g, '');

    // Extract from URL if provided
    const urlMatch = videoId.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    if (urlMatch) {
        videoId = urlMatch[1];
    }

    // Validate format
    if (videoId.length === 11 && /^[a-zA-Z0-9_-]+$/.test(videoId)) {
        return videoId;
    }

    // Fallback to a search embed if no valid ID found
    console.warn('⚠️ All AI candidates failed validation. Using search embed fallback.');
    return `SEARCH:${topic}`;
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
export async function getVideoForTopic(topic: string): Promise<string> {
    console.log('🎥 YouTube AI Service: Getting video for topic:', topic);

    try {
        // Strategy 1: Try YouTube Data API (best results)
        if (YOUTUBE_API_KEY) {
            console.log('🔍 Attempting YouTube API search...');
            const videos = await searchYouTubeAPI(topic, 5);

            if (videos.length > 0) {
                console.log('✅ Found videos via YouTube API:', videos.length);
                console.log('🏆 Top video:', videos[0].title, 'by', videos[0].channelTitle);
                return videos[0].id;
            }
        }
    } catch (error) {
        console.warn('⚠️ YouTube API failed:', error);
    }

    // Strategy 2: AI Recommendation - DISABLED due to unreliable video IDs
    // Directly use search embed for better reliability
    /*
    try {
        console.log('🤖 Attempting AI recommendation...');
        const videoId = await getVideoFromAI(topic);
        console.log('✅ AI recommended video:', videoId);
        return videoId;
    } catch (error) {
        console.warn('⚠️ AI recommendation failed:', error);
    }
    */

    // Strategy 3: Use search embed fallback (preferred by user)
    console.log('📚 Using search embed fallback');
    return `SEARCH:${topic}`;
}

/**
 * Search for multiple videos on a topic
 * Returns detailed video information with ranking
 */
export async function searchVideos(topic: string, maxResults: number = 10): Promise<VideoSearchResult> {
    console.log('🔍 YouTube AI Service: Searching videos for:', topic);

    try {
        // Try YouTube API first
        if (YOUTUBE_API_KEY) {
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

    try {
        // Fallback to AI recommendation (single video)
        const videoId = await getVideoFromAI(topic);
        return {
            videos: [{
                id: videoId,
                title: `Learn ${topic}`,
                description: 'AI-recommended educational video',
                channelTitle: 'Educational Content',
                channelId: '',
                thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
                publishedAt: new Date().toISOString(),
            }],
            source: 'ai',
            query: topic,
        };
    } catch (error) {
        console.warn('⚠️ AI search failed:', error);
    }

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
    if (!YOUTUBE_API_KEY) {
        return null;
    }

    try {
        const params = new URLSearchParams({
            part: 'snippet,statistics,contentDetails',
            id: videoId,
            key: YOUTUBE_API_KEY,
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
