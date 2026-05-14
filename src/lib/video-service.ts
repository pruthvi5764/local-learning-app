// Video Service
// YouTube integration and video recommendation system

import { generateAIResponse } from './ai-service';
import { searchVideos } from './youtube-ai-service';
import { rankAndFilterCandidates } from './videoSelection';
import type { VideoCandidate, ScoringContext } from './videoScoring';
import type { Message } from '@/store/useAppStore';

export interface UserContext {
    activeTopic: string;
    recentTopics: string[];
    studentLevel: string;
    chatHistory: string[];
    // Holistic Signals
    recentMindMaps?: string[];
    joinedGroups?: string[];
    quizPerformance?: { avgScore: number; lastTopic?: string };
}

export interface VideoRecommendation {
    id: string;
    title: string;
    url: string;
    thumbnail: string;
    duration: string;
    channel: string;
    relevanceScore: number; // 0-100
    difficulty: 'zero' | 'basic' | 'beginner' | 'intermediate' | 'advanced';
    topics: string[];
    description: string;
}

export interface VideoAnalysis {
    keyPoints: string[];
    timestamps: { time: string; topic: string }[];
    summary: string;
    concepts: string[];
    prerequisites: string[];
    relatedTopics: string[];
}

export interface VideoNote {
    videoId: string;
    timestamp: number;
    note: string;
    type: 'question' | 'insight' | 'important' | 'doubt';
    createdAt: Date;
}

/**
 * Search and recommend videos for a topic
 */
export async function recommendVideos(
    topic: string,
    studentLevel: 'zero' | 'basic' | 'beginner' | 'intermediate' | 'advanced' = 'intermediate',
    count: number = 3
): Promise<VideoRecommendation[]> {
    console.log(`🤖 AI Video Recommendation for: ${topic}`);

    try {
        // 1. Fetch Candidates (Video Pool)
        // We use Search + AI Generated Queries to get a broad pool
        const searchPool = await searchVideos(topic, 15); // Get 15 candidates to filter down to 3

        if (!searchPool || !searchPool.videos) {
            console.warn("No search pool returned for recommendation.");
            return [];
        }

        const candidates = searchPool.videos;

        if (!candidates || candidates.length === 0) {
            throw new Error("No videos found");
        }

        // 2. Map to Scoring Candidates
        const scoringCandidates: VideoCandidate[] = candidates.map(v => ({
            id: v.id,
            title: v.title,
            description: v.description,
            duration: parseDuration(v.duration || ''),
            audioLanguage: 'en', // Default, real app would check API
            channelTitle: v.channelTitle,
            viewCount: v.viewCount,
            thumbnailUrl: v.thumbnailUrl,
            // Heuristics for metadata 
            hasTimestamps: /\d+:\d+/.test(v.description),
            isEducationChannel: false, // Default
            hasClickbaitTitle: /shocking|amazing/i.test(v.title)
        }));

        // 3. Prepare Context
        const context: ScoringContext = {
            lessonTitle: topic,
            // Learner Profile could be fetched from store in real implementation
            learnerProfile: {
                level: (studentLevel === 'intermediate' || studentLevel === 'advanced') ? studentLevel : 'beginner',
                learningStyle: 'reading',
                weakAreas: [],
                strengths: [],
                pace: 'medium',
                startingLevel: studentLevel === 'beginner' ? 'basic' : studentLevel,
                explanationPreference: 'intuition-first',
                goalType: 'awareness'
            },
            preferredLanguage: 'en'
        };

        // 4. Run Advanced Ranking Pipeline
        // (Uses videoSelection, videoScoring, videoQuality, videoProgress)
        const ranked = await rankAndFilterCandidates(scoringCandidates, context);

        // 5. Select Top N
        const topPicks = ranked.slice(0, count);

        // 6. Map back to Recommendation format
        return topPicks.map(v => {
            const isSearchPlaceholder = v.id.startsWith('SEARCH:');
            // Extract the query part if it is a placeholder
            const query = isSearchPlaceholder ? v.id.replace('SEARCH:', '') : v.title;

            return {
                id: v.id,
                title: v.title,
                // Fix: Link to search results for placeholders
                url: isSearchPlaceholder
                    ? `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
                    : `https://www.youtube.com/watch?v=${v.id}`,

                // Fix: Ensure we never use img.youtube.com for placeholders
                thumbnail: v.thumbnailUrl || (isSearchPlaceholder
                    ? 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800&q=80'
                    : `https://img.youtube.com/vi/${v.id}/maxresdefault.jpg`),

                duration: formatDuration(v.duration),
                channel: v.channelTitle,
                relevanceScore: v.score || 0,
                difficulty: studentLevel,
                topics: [topic],
                description: v.description.slice(0, 150) + "..."
            };
        });

    } catch (error) {
        console.error('Advanced video recommendation failed:', error);
        // Return empty array instead of broken fake videos
        return [];
    }
}

// Helper to parse ISO duration
function parseDuration(duration: string): number {
    const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!match) return 0;
    const h = parseInt(match[1] || '0');
    const m = parseInt(match[2] || '0');
    return h * 60 + m;
}

function formatDuration(minutes: number): string {
    const h = Math.floor(minutes / 60);
    const m = Math.floor(minutes % 60);
    if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:00`;
    return `${m}:${Math.floor((minutes * 60) % 60).toString().padStart(2, '0')}`;
}

/**
 * Analyze video content
 */
export async function analyzeVideo(
    videoTitle: string,
    videoDescription: string
): Promise<VideoAnalysis> {
    const prompt = `Analyze this educational video and extract key information:

Title: ${videoTitle}
Description: ${videoDescription}

Provide:
1. 5-7 key points covered
2. Important timestamps (estimate based on typical video structure)
3. Highly descriptive, detailed summary (3-4 sentences with bolding and icons)
4. Main concepts taught
5. Prerequisites needed
6. Related topics to explore

Return as JSON:
{
  "keyPoints": ["point1", "point2", ...],
  "timestamps": [{"time": "0:00", "topic": "Introduction"}, ...],
  "summary": "Detailed premium summary with icons, bolding, and focus on educational value",
  "concepts": ["concept1", "concept2", ...],
  "prerequisites": ["prereq1", "prereq2", ...],
  "relatedTopics": ["topic1", "topic2", ...]
}

JSON Response:`;

    try {
        const response = await generateAIResponse(prompt);
        const jsonMatch = response.match(/\{[\s\S]*\}/);

        if (jsonMatch) {
            return JSON.parse(jsonMatch[0]);
        }

        throw new Error('Invalid response format');
    } catch (error) {
        console.error('Video analysis failed:', error);
        return {
            keyPoints: ['Introduction to the topic', 'Core concepts', 'Examples and applications'],
            timestamps: [
                { time: '0:00', topic: 'Introduction' },
                { time: '2:30', topic: 'Main Content' },
                { time: '8:00', topic: 'Examples' }
            ],
            summary: 'Educational video covering the fundamentals of the topic.',
            concepts: ['Basic concepts', 'Applications'],
            prerequisites: ['Basic understanding'],
            relatedTopics: ['Advanced topics']
        };
    }
}

/**
 * Generate quiz from video content
 */
export async function generateVideoQuiz(
    videoAnalysis: VideoAnalysis,
    questionCount: number = 5
): Promise<string[]> {
    const prompt = `Based on this video content, generate ${questionCount} quiz questions:

Key Points:
${videoAnalysis.keyPoints.join('\n')}

Concepts:
${videoAnalysis.concepts.join(', ')}

Create questions that test understanding, not just recall. Mix question types.

Return ONLY the questions, numbered 1-${questionCount}.`;

    try {
        const response = await generateAIResponse(prompt);
        return response.split('\n').filter(line => line.trim().match(/^\d+\./));
    } catch (error) {
        console.error('Quiz generation failed:', error);
        return [];
    }
}

/**
 * Extract video ID from YouTube URL
 */
export function extractVideoId(url: string): string | null {
    const patterns = [
        /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/,
        /youtube\.com\/embed\/([^&\n?#]+)/
    ];

    for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match) return match[1];
    }

    return null;
}

/**
 * Get video embed URL
 */
export function getEmbedUrl(videoId: string, startTime: number = 0): string {
    const baseUrl = `https://www.youtube.com/embed/${videoId}`;
    return startTime > 0 ? `${baseUrl}?start=${startTime}` : baseUrl;
}

/**
 * Format timestamp for display
 */
export function formatTimestamp(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hours > 0) {
        return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Parse timestamp to seconds
 */
export function parseTimestamp(timestamp: string): number {
    const parts = timestamp.split(':').map(Number);

    if (parts.length === 3) {
        return parts[0] * 3600 + parts[1] * 60 + parts[2];
    } else if (parts.length === 2) {
        return parts[0] * 60 + parts[1];
    }

    return 0;
}
/**
 * Generate a hyper-personalized search query based on user context
 */
export async function generatePersonalizedSearchQuery(context: UserContext): Promise<string> {
    try {
        // Construct a holistic profile
        const mindMapSignal = context.recentMindMaps?.length ? `User is brainstorming about: ${context.recentMindMaps.join(', ')}.` : '';
        const groupSignal = context.joinedGroups?.length ? `User is part of communities: ${context.joinedGroups.join(', ')}.` : '';
        const quizSignal = context.quizPerformance
            ? `Quiz Performance: Avg Score ${context.quizPerformance.avgScore}% (Last topic: ${context.quizPerformance.lastTopic || 'N/A'}). ${context.quizPerformance.avgScore < 60 ? "User is struggling, needs basics." : context.quizPerformance.avgScore > 90 ? "User is excelling, needs advanced content." : ""}`
            : "";

        const prompt = `
        You are a smart Personal Learning Assistant.
        Analyze the user's COMPLETE activity to suggest the perfect YouTube search query.

        USER PROFILE:
        - Current Focus: "${context.activeTopic}"
        - Level: ${context.studentLevel}
        - Recent Topics: ${context.recentTopics.join(', ')}
        
        HOLISTIC SIGNALS:
        - ${mindMapSignal}
        - ${groupSignal}
        - ${quizSignal}

        RECENT CHAT CONTEXT:
        ${context.chatHistory.length > 0 ? context.chatHistory.join('\n') : "(No recent chat)"}

        TASK:
        Generate a single, highly engaging YouTube search query.
        
        RULES:
        1. If they are in a Group (e.g., "React Builders"), prioritize that topic occasionally.
        2. If they are brainstorming (Mind Maps), suggest deep dives or essays on that topic.
        3. If Query Score is LOW (<60%), suggest "Simple explanation" or "Funny introduction".
        4. If Query Score is HIGH (>90%), suggest "Advanced project" or "Challenge".
        5. If Chat History shows frustration, suggest "Funny fixes" or "Comedy".
        6. OTHERWISE, blend their Current Focus with their Social/Creative interests.

        OUTPUT:
        Return ONLY the raw search query string (max 6 words). no quotes.
        `;

        const query = await generateAIResponse(prompt);

        // Safety: Check if response is an error message from ai-service
        if (query.includes("trouble connecting") || query.includes("API key")) {
            console.warn("⚠️ AI Service unavailable for personalization. Using fallback.");
            return `${context.activeTopic} practical tutorial`;
        }

        // Clean up response
        const cleanQuery = query.replace(/["']/g, '').replace(/Search query:/i, '').trim();
        console.log(`🧠 AI Personalized Query: "${cleanQuery}"`);
        return cleanQuery;

    } catch (error) {
        console.warn("Personalized query generation failed, falling back.");
        return `${context.activeTopic} practical tutorial`;
    }
}

/**
 * Efficient "Lite" recommendation that bypasses AI query generation
 * and focuses on short-form content (< 15 mins).
 */
export async function recommendSimpleVideos(
    topic: string,
    studentLevel: 'zero' | 'basic' | 'beginner' | 'intermediate' | 'advanced' = 'intermediate',
    count: number = 3
): Promise<VideoRecommendation[]> {
    console.log(`⚡ Efficient "Lite" Recommendation for: ${topic}`);

    try {
        // Use 'medium' duration but we'll manually filter or trust the 'tutorial' keyword
        // YouTube API doesn't have a strict "< 15 mins" but 'medium' is 4-20 mins.
        const result = await searchVideos(topic, 15, 'medium');

        if (!result || !result.videos) return [];

        // Shuffle the results to get "random" ones from the pool
        const shuffled = [...result.videos].sort(() => Math.random() - 0.5);

        // Simple mapping
        return shuffled.slice(0, count).map(v => ({
            id: v.id,
            title: v.title,
            url: `https://www.youtube.com/watch?v=${v.id}`,
            thumbnail: `https://img.youtube.com/vi/${v.id}/maxresdefault.jpg`,
            duration: v.duration ? formatDuration(parseDuration(v.duration)) : 'Play',
            channel: v.channelTitle,
            relevanceScore: 90,
            difficulty: studentLevel,
            topics: [topic],
            description: v.description.slice(0, 150) + "..."
        }));
    } catch (error) {
        console.error('Lite recommendation failed:', error);
        return [];
    }
}
