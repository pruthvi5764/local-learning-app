
import { useAppStore } from "@/store/useAppStore";
import { generateWithFallback } from "@/lib/ai-service";
import { enhanceRankingWithTranscript, simulateTranscriptAnalysis } from './video-transcript-service';
import { assessVideoQuality, enhanceRankingWithQuality } from './video-quality-service';
import { enhanceRankingWithLanguage } from './multi-language-service';
import { isTokenValid, refreshGoogleToken } from './google-oauth-service';

// YouTube Data API Configuration
const getYouTubeAuth = () => {
    const aiSettings = useAppStore.getState().aiSettings;
    return {
        apiKey: aiSettings.youtubeApiKey || import.meta.env.VITE_YOUTUBE_API_KEY,
        oauthToken: aiSettings.youtubeOAuthToken,
        tokenExpiry: aiSettings.youtubeTokenExpiry
    };
};

async function fetchYouTube(url: string, params: Record<string, string>, isRetry = false): Promise<Response> {
    let { apiKey, oauthToken, tokenExpiry } = getYouTubeAuth();

    // PHASE 4: Proactive Token Refresh
    // Check if token is expired before making request
    if (oauthToken && !isTokenValid(tokenExpiry) && !isRetry) {
        console.log('🔄 YouTube token expired, attempting silent refresh...');
        const refreshResult = await refreshGoogleToken();
        if (refreshResult.success && refreshResult.accessToken) {
            oauthToken = refreshResult.accessToken;
            // Update store immediately
            useAppStore.getState().setAISettings({
                youtubeOAuthToken: refreshResult.accessToken,
                youtubeOAuthEmail: refreshResult.email,
                youtubeTokenExpiry: refreshResult.expiresAt
            });
            // Background vault sync
            const user = useAppStore.getState().user;
            if (user?.uid) {
                import('./key-vault-service').then(m => m.saveApiKeys(user.uid, {
                    youtubeOAuthToken: refreshResult.accessToken,
                    youtubeOAuthEmail: refreshResult.email,
                    youtubeTokenExpiry: refreshResult.expiresAt
                }));
            }
        }
    }

    if (!apiKey && !oauthToken) throw new Error('YouTube auth not configured');

    const searchParams = new URLSearchParams(params);
    if (apiKey && !oauthToken) {
        searchParams.append('key', apiKey);
    }
    
    const headers: Record<string, string> = {};
    if (oauthToken) {
        headers['Authorization'] = `Bearer ${oauthToken}`;
    }

    const fullUrl = url.includes('?') ? `${url}&${searchParams}` : `${url}?${searchParams}`;
    let response = await fetch(fullUrl, { headers });

    // PHASE 4: Reactive Token Refresh (if Google expired it early or we got a 401)
    if (response.status === 401 && oauthToken && !isRetry) {
        console.log('🔄 YouTube API returned 401, forcing reactive token refresh...');
        const refreshResult = await refreshGoogleToken();
        if (refreshResult.success && refreshResult.accessToken) {
            // Update store and vault
            useAppStore.getState().setAISettings({
                youtubeOAuthToken: refreshResult.accessToken,
                youtubeOAuthEmail: refreshResult.email,
                youtubeTokenExpiry: refreshResult.expiresAt
            });
            const user = useAppStore.getState().user;
            if (user?.uid) {
                import('./key-vault-service').then(m => m.saveApiKeys(user.uid, {
                    youtubeOAuthToken: refreshResult.accessToken,
                    youtubeOAuthEmail: refreshResult.email,
                    youtubeTokenExpiry: refreshResult.expiresAt
                }));
            }
            
            // Retry fetch with new token
            headers['Authorization'] = `Bearer ${refreshResult.accessToken}`;
            response = await fetch(fullUrl, { headers });
        }
    }

    return response;
}
const YOUTUBE_SEARCH_URL = "https://www.googleapis.com/youtube/v3/search";
const YOUTUBE_VIDEOS_URL = "https://www.googleapis.com/youtube/v3/videos";
const YOUTUBE_PLAYLIST_ITEMS_URL = "https://www.googleapis.com/youtube/v3/playlistItems";
const YOUTUBE_PLAYLISTS_URL = "https://www.googleapis.com/youtube/v3/playlists";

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
    nextPageToken?: string;
}

// --- YouTube Data API Functions ---

// Cache configuration
const CACHE_DURATION = 60 * 60 * 1000; // 1 hour
const CACHE_PREFIX = 'video_search_';

async function searchYouTubeAPI(query: string, maxResults: number = 10, duration: string = 'medium', pageToken?: string): Promise<{ videos: YouTubeVideo[], nextPageToken?: string }> {
    const params: Record<string, string> = {
        part: 'snippet',
        q: `${query} tutorial programming learn`,
        type: 'video',
        maxResults: maxResults.toString(),
        order: 'relevance',
        videoDuration: duration,
        videoDefinition: 'high',
        videoEmbeddable: 'true',
    };

    if (pageToken) {
        params.pageToken = pageToken;
    }

    const searchResponse = await fetchYouTube(YOUTUBE_SEARCH_URL, params);

    if (!searchResponse.ok) {
        if (searchResponse.status === 401 || searchResponse.status === 403) {
             throw new Error(`YouTube API error: ${searchResponse.status}. Your key or token might be expired.`);
        }
        throw new Error(`YouTube API error: ${searchResponse.status}`);
    }

    const searchData = await searchResponse.json();

    if (!searchData.items || searchData.items.length === 0) {
        return { videos: [] };
    }

    const videoIds = searchData.items.map((item: any) => item.id.videoId).join(',');

    // Get detailed video statistics
    const videosResponse = await fetchYouTube(YOUTUBE_VIDEOS_URL, {
        part: 'statistics,contentDetails',
        id: videoIds,
    });
    const videosData = await videosResponse.json();

    // Combine search results with statistics
    const videos: YouTubeVideo[] = searchData.items.map((item: any, index: number) => {
        const stats = videosData.items?.[index]?.statistics || {};
        const contentDetails = videosData.items?.[index]?.contentDetails || {};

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

    return {
        videos: rankVideos(videos, query),
        nextPageToken: searchData.nextPageToken
    };
}

async function searchShortsAPI(query: string, maxResults: number = 10, pageToken?: string): Promise<{ videos: YouTubeVideo[], nextPageToken?: string }> {
    const params: Record<string, string> = {
        part: 'snippet',
        q: `${query} #Shorts educational`,
        type: 'video',
        maxResults: maxResults.toString(),
        order: 'relevance',
        videoDuration: 'short',
        videoDefinition: 'high',
        videoEmbeddable: 'true',
    };

    if (pageToken) {
        params.pageToken = pageToken;
    }

    const searchResponse = await fetchYouTube(YOUTUBE_SEARCH_URL, params);
    if (!searchResponse.ok) {
        if (searchResponse.status === 401 || searchResponse.status === 403) {
             throw new Error(`YouTube API error: ${searchResponse.status}. Your key or token might be expired.`);
        }
        throw new Error(`YouTube API error: ${searchResponse.status}`);
    }

    const searchData = await searchResponse.json();
    if (!searchData.items || searchData.items.length === 0) {
        return { videos: [] };
    }

    const videoIds = searchData.items.map((item: any) => item.id.videoId).join(',');
    const videosResponse = await fetchYouTube(YOUTUBE_VIDEOS_URL, {
        part: 'statistics,contentDetails',
        id: videoIds,
    });
    const videosData = await videosResponse.json();

    const videos: YouTubeVideo[] = searchData.items.map((item: any, index: number) => {
        const stats = videosData.items?.[index]?.statistics || {};
        const contentDetails = videosData.items?.[index]?.contentDetails || {};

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
            relevanceScore: 0
        };
    });

    return {
        videos: rankVideos(videos, query),
        nextPageToken: searchData.nextPageToken
    };
}

// --- AI-Powered Video Recommendation ---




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
    const { apiKey, oauthToken } = getYouTubeAuth();

    // Step 1: Fetch REAL verified videos from YouTube API
    try {
        if (apiKey || oauthToken) {
            console.log('🔍 Step 1: Fetching candidate videos via YouTube API...');
            const result = await searchYouTubeAPI(topic, 10); // Fetch top 10 candidates
            candidateVideos = result.videos;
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
        const optimizedQuery = await generateWithFallback(`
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

    const response = await generateWithFallback(prompt);

    // Clean response to get just the ID
    const cleanId = response.trim().replace(/['"`]/g, '').split('\n')[0].trim();
    return cleanId;
}

/**
 * Search for multiple videos on a topic
 * Returns detailed video information with ranking
 */
export async function searchVideos(topic: string, maxResults: number = 10, duration: string = 'medium', pageToken?: string): Promise<VideoSearchResult> {
    console.log(`🔍 YouTube AI Service: Searching videos for: ${topic}`);

    // Check cache first (only for non-paginated requests)
    if (!pageToken) {
        try {
            const cacheKey = `${CACHE_PREFIX}${topic}_${maxResults}`;
            const cached = localStorage.getItem(cacheKey);

            if (cached) {
                const { data, timestamp } = JSON.parse(cached);
                const age = Date.now() - timestamp;

                if (age < CACHE_DURATION) {
                    console.log(`✅ Using cached results for "${topic}" (${Math.floor(age / 1000 / 60)}min old)`);
                    return data;
                }
            }
        } catch (error) {
            // Cache read failed, continue to API
            console.warn('Cache read failed:', error);
        }
    }

    // Try YouTube API first
    try {
        const { apiKey, oauthToken } = getYouTubeAuth();
        if (apiKey || oauthToken) {
            const { videos, nextPageToken } = await searchYouTubeAPI(topic, maxResults, duration, pageToken);

            if (videos.length > 0) {
                const result = {
                    videos,
                    source: 'api' as const,
                    query: topic,
                    nextPageToken
                };

                // Cache successful results (only for non-paginated)
                if (!pageToken) {
                    try {
                        const cacheKey = `${CACHE_PREFIX}${topic}_${maxResults}`;
                        localStorage.setItem(cacheKey, JSON.stringify({
                            data: result,
                            timestamp: Date.now()
                        }));
                    } catch (error) {
                        // Cache write failed, but we have data so continue
                        console.warn('Cache write failed:', error);
                    }
                }

                return result;
            }
        }
    } catch (error) {
        console.warn('⚠️ YouTube API search failed:', error);
    }




    // Final fallback: Ensure this object is completely safe for UI rendering
    const videoId = `SEARCH:${topic}`;
    return {
        videos: [{
            id: videoId,
            title: `Search: ${topic}`,
            description: 'Start a new search for this topic',
            channelTitle: 'Search',
            channelId: 'search',
            // FORCE generic thumbnail - do not allow any logic that might revert to YouTube
            thumbnailUrl: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800&q=80',
            publishedAt: new Date().toISOString(),
            viewCount: 0,
            likeCount: 0,
            duration: '0:00'
        }],
        source: 'fallback',
        query: topic,
    };
}

export async function searchShorts(topic: string, maxResults: number = 10, pageToken?: string): Promise<VideoSearchResult> {
    console.log(`🔍 YouTube AI Service: Searching Shorts for: ${topic}`);
    try {
        const apiKey = getYouTubeApiKey();
        if (apiKey) {
            const { videos, nextPageToken } = await searchShortsAPI(topic, maxResults, pageToken);
            if (videos.length > 0) {
                return {
                    videos,
                    source: 'api' as const,
                    query: topic,
                    nextPageToken
                };
            }
        }
    } catch (error) {
        console.warn('⚠️ YouTube Shorts search failed:', error);
    }

    return {
        videos: [],
        source: 'fallback',
        query: topic,
    };
}

// --- Video Notes Function ---

// --- Video Notes Function (POWERED UP) ---

import { generateCurriculumAlignedNotes } from './notesGeneration';

export async function generateVideoNotes(
    topicTitle: string,
    videoTitle: string,
    description: string = "",
    channel: string = "",
    comments: string[] = [],
    transcript: string = ""
): Promise<string> {

    // 1. ADVANCED PIPELINE (If transcript exists)
    if (transcript && transcript.length > 500) {
        console.log("🚀 ACTIVATING ADVANCED NOTES PIPELINE for:", videoTitle);
        try {
            const rawNotes = await generateCurriculumAlignedNotes(
                {
                    fullText: transcript,
                    timestamps: [],
                    language: 'en', // Default to English for now
                    isAutoGenerated: false // Optimistic assumption
                },
                {
                    moduleTitle: "Video Learning",
                    topicTitle: topicTitle,
                    lessonTitle: videoTitle,
                    lessonObjective: `Understand the core concepts of ${videoTitle} and how they apply to ${topicTitle}.`,
                    learnerLevel: 'intermediate', // Default for now, could be passed
                    goalType: 'skill'
                },
                {
                    explanationPreference: 'structure-first',
                    learningPace: 'medium',
                    preferredLanguage: 'English'
                },
                // Wrapper to match signature: (prompt) => Promise<string>
                async (prompt: string) => {
                    return await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.3-70b-versatile' });
                }
            );

            // Convert Structured JSON back to Rich Markdown for the UI
            // The UI expects a markdown string.
            return `
# ${rawNotes.lessonSummary}

## 🔑 Key Concepts
${rawNotes.keyConcepts.map(c => `- **${c.term}**: ${c.definition}`).join('\n')}

## 📝 In-Depth Explanation
${rawNotes.explanation}

## 💡 Real-World Examples
${rawNotes.examples.map(e => `> ${e.description}`).join('\n\n')}

## ⚠️ Common Pitfalls
${rawNotes.commonConfusions.map(c => `- ${c}`).join('\n')}

## 🚀 Actionable Takeaways
${rawNotes.keyTakeaways.map(t => `- ${t}`).join('\n')}

---
*Generated using Curriculum-Aligned Intelligence Engine*
`.trim();

        } catch (error) {
            console.error("Advanced pipeline failed, falling back to basic:", error);
            // Fall through to basic generation below
        }
    }

    // 2. FALLBACK / BASIC PIPELINE (No transcript or error)
    try {
        const commentsText = comments.length > 0
            ? `\n\nTOP USER COMMENTS (Use these to verify key points and find timestamps):\n${comments.map(c => `- ${c}`).join('\n')}`
            : "";

        const transcriptText = transcript.length > 0
            ? `\n\nFULL VIDEO TRANSCRIPT (Use this for precise, line-by-line analysis):\n"${transcript.substring(0, 30000)}..."`
            : "\n\n(No Transcript Available)";

        const prompt = `You are an expert AI Video Analyst.
    
    TASK: Analyze the following video context and generate a complete, standalone "Video Study Guide".
    
    METADATA:
    - Topic: "${topicTitle}"
    - Video Title: "${videoTitle}"
    - Channel: "${channel}"
    - Video Description/Context: "${description.substring(0, 5000)}"
    ${commentsText}
    ${transcriptText}
    
    INSTRUCTIONS:
    1. **Synthesize**: Use the transcript, description, and title to provide deep insights.
    2. **Bullet Points**: The core of the notes MUST be a detailed, bulleted list of "Important Points".
    3. **Structure**:
       - **📺 Video Summary**: A concise 2-sentence hook.
       - **🚀 Important Points**: A comprehensive list of bullet points covering the most critical concepts, facts, and explanations from the video transcript.
       - **⏱️ Time-coded Outline**: A chronological breakdown of topics.
       - **🔑 Key Takeaways**: 3-5 high-level summary points.
       - **👨‍💻 Technical Details**: Extract any code or logic mentioned.
    
    TONE: Professional, insightful, and strictly educational. Use Markdown.
    
    GENERATE NOTES NOW.`;

        return await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
    } catch (error) {
        return "## AI Notes\n\n*Unable to generate video-specific notes at this time.*";
    }
}

/**
 * Get video metadata by ID
 */
export async function getVideoMetadata(videoId: string): Promise<YouTubeVideo | null> {
    const apiKey = getYouTubeApiKey();

    if (apiKey) {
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
            console.error('Failed to get video metadata via API:', error);
        }
    }

    return null;
}

/**
 * Fetch top comments for context
 */
export async function fetchVideoComments(videoId: string): Promise<string[]> {
    const apiKey = getYouTubeApiKey();
    if (!apiKey) return [];

    try {
        const params = new URLSearchParams({
            part: 'snippet',
            videoId: videoId,
            maxResults: '20', // Fetch 20 to get good chance of summaries
            order: 'relevance',
            key: apiKey,
        });

        const response = await fetch(`https://www.googleapis.com/youtube/v3/commentThreads?${params}`);
        const data = await response.json();

        if (data.items) {
            return data.items.map((item: any) =>
                item.snippet.topLevelComment.snippet.textDisplay
            ).slice(0, 15); // Top 15 reliable comments
        }
    } catch (error) {
        console.warn('Failed to fetch comments:', error);
    }
    return [];
}
/**
 * Search for playlists on a topic
 */
export async function searchPlaylists(topic: string, maxResults: number = 5): Promise<any[]> {
    const apiKey = getYouTubeApiKey();
    if (!apiKey) return [];

    try {
        const params = new URLSearchParams({
            part: 'snippet',
            q: `${topic} course tutorial playlist`,
            type: 'playlist',
            maxResults: maxResults.toString(),
            key: apiKey,
        });

        const response = await fetch(`${YOUTUBE_SEARCH_URL}?${params}`);
        const data = await response.json();
        return data.items || [];
    } catch (error) {
        console.error('Playlist search failed:', error);
        return [];
    }
}

/**
 * Get items (videos) within a playlist
 */
export async function getPlaylistItems(playlistId: string, maxResults: number = 20): Promise<YouTubeVideo[]> {
    const apiKey = getYouTubeApiKey();
    if (!apiKey) return [];

    try {
        const params = new URLSearchParams({
            part: 'snippet,contentDetails',
            playlistId: playlistId,
            maxResults: maxResults.toString(),
            key: apiKey,
        });

        const response = await fetch(`${YOUTUBE_PLAYLIST_ITEMS_URL}?${params}`);
        const data = await response.json();

        if (!data.items) return [];

        return data.items.map((item: any) => ({
            id: item.snippet.resourceId.videoId,
            title: item.snippet.title,
            description: item.snippet.description,
            channelTitle: item.snippet.channelTitle,
            channelId: item.snippet.channelId,
            thumbnailUrl: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.default.url,
            publishedAt: item.snippet.publishedAt,
            duration: item.contentDetails?.duration // Might be missing here, need video details for full info
        }));
    } catch (error) {
        console.error('Failed to get playlist items:', error);
        return [];
    }
}

/**
 * Extract chapters/timestamps from video description
 */
export function extractChapters(description: string): { time: number; topic: string }[] {
    const chapters: { time: number; topic: string }[] = [];

    // Look for patterns like 00:00 - Introduction or (12:34) Topic
    const lines = description.split('\n');
    const timestampRegex = /(?:(\d{1,2}):)?(\d{1,2}):(\d{2})/;

    lines.forEach(line => {
        const match = line.match(timestampRegex);
        if (match) {
            const h = match[1] ? parseInt(match[1]) : 0;
            const m = parseInt(match[2]);
            const s = parseInt(match[3]);
            const seconds = h * 3600 + m * 60 + s;

            // Clean up the label by removing the timestamp and leading dashes/punctuation
            const label = line.replace(timestampRegex, '').replace(/^[\s\-:|.)]+/, '').trim();
            if (label) {
                chapters.push({ time: seconds, topic: label });
            }
        }
    });

    // Valid chapters usually start at 0:00 and are in chronological order
    return chapters.sort((a, b) => a.time - b.time);
}
