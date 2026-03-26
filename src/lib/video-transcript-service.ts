import type { VideoTranscript, TranscriptSegment } from '@/types';
import { useAppStore } from '@/store/useAppStore';

const getYouTubeApiKey = () => {
    const storeKey = useAppStore.getState().aiSettings.youtubeApiKey;
    return storeKey || import.meta.env.VITE_YOUTUBE_API_KEY;
};

const YOUTUBE_CAPTIONS_URL = 'https://www.googleapis.com/youtube/v3/captions';

/**
 * Video Transcript Analysis Service
 * Fetches and analyzes video transcripts for better content matching
 */

// Fetch available captions for a video
export async function getAvailableCaptions(videoId: string): Promise<any[]> {
    const apiKey = getYouTubeApiKey();
    if (!apiKey) {
        throw new Error('YouTube API key required for transcript analysis');
    }

    const params = new URLSearchParams({
        part: 'snippet',
        videoId,
        key: apiKey,
    });

    const response = await fetch(`${YOUTUBE_CAPTIONS_URL}?${params}`);

    if (!response.ok) {
        throw new Error(`Failed to fetch captions: ${response.status}`);
    }

    const data = await response.json();
    return data.items || [];
}

// Parse SRT/VTT format transcript into segments
export function parseTranscript(text: string): TranscriptSegment[] {
    const segments: TranscriptSegment[] = [];

    // Simple SRT parser
    const blocks = text.split('\n\n').filter(block => block.trim());

    for (const block of blocks) {
        const lines = block.split('\n');
        if (lines.length < 3) continue;

        // Parse timestamp line (e.g., "00:00:10,500 --> 00:00:13,000")
        const timestampMatch = lines[1].match(/(\d{2}):(\d{2}):(\d{2}),(\d{3})\s*-->\s*(\d{2}):(\d{2}):(\d{2}),(\d{3})/);

        if (timestampMatch) {
            const [_, h1, m1, s1, ms1, h2, m2, s2, ms2] = timestampMatch;
            const start = parseInt(h1) * 3600 + parseInt(m1) * 60 + parseInt(s1) + parseInt(ms1) / 1000;
            const end = parseInt(h2) * 3600 + parseInt(m2) * 60 + parseInt(s2) + parseInt(ms2) / 1000;
            const duration = end - start;

            const text = lines.slice(2).join(' ').trim();

            segments.push({ text, start, duration });
        }
    }

    return segments;
}

// Analyze transcript relevance to a topic
function analyzeRelevance(transcript: VideoTranscript, topic: string): number {
    const topicWords = topic.toLowerCase().split(/\s+/);
    const transcriptText = transcript.text.toLowerCase();

    let score = 0;
    let totalWords = transcriptText.split(/\s+/).length;

    // Count topic word occurrences
    for (const word of topicWords) {
        const regex = new RegExp(`\\b${word}\\b`, 'gi');
        const matches = transcriptText.match(regex);
        if (matches) {
            score += matches.length;
        }
    }

    // Normalize score (0-100)
    const normalizedScore = Math.min(100, (score / totalWords) * 1000);

    // Bonus for topic words in first 20% of transcript (introduction)
    const firstPart = transcriptText.substring(0, transcriptText.length * 0.2);
    for (const word of topicWords) {
        if (firstPart.includes(word)) {
            score += 10;
        }
    }

    return Math.min(100, normalizedScore);
}

// Detect tutorial structure
export function detectTutorialStructure(transcript: VideoTranscript): {
    hasIntro: boolean;
    hasExamples: boolean;
    hasConclusion: boolean;
    structureScore: number;
} {
    const text = transcript.text.toLowerCase();

    // Keywords for different sections
    const introKeywords = ['hello', 'welcome', 'today', 'going to', 'learn', 'tutorial', 'introduction'];
    const exampleKeywords = ['example', 'let\'s', 'now', 'try', 'code', 'demo', 'practice'];
    const conclusionKeywords = ['conclusion', 'summary', 'recap', 'learned', 'thank', 'subscribe'];

    const hasIntro = introKeywords.some(keyword => text.includes(keyword));
    const hasExamples = exampleKeywords.some(keyword => text.includes(keyword));
    const hasConclusion = conclusionKeywords.some(keyword => text.includes(keyword));

    let structureScore = 0;
    if (hasIntro) structureScore += 33;
    if (hasExamples) structureScore += 34;
    if (hasConclusion) structureScore += 33;

    return { hasIntro, hasExamples, hasConclusion, structureScore };
}

// Extract key concepts from transcript
export function extractKeyConcepts(transcript: VideoTranscript, maxConcepts: number = 10): string[] {
    const text = transcript.text.toLowerCase();
    const words = text.split(/\s+/);

    // Common programming/technical terms to look for
    const technicalTerms = [
        'function', 'variable', 'class', 'object', 'array', 'loop', 'condition',
        'api', 'database', 'server', 'client', 'component', 'module', 'package',
        'async', 'promise', 'callback', 'event', 'state', 'props', 'hook',
        'method', 'property', 'interface', 'type', 'parameter', 'return'
    ];

    const conceptCounts: Record<string, number> = {};

    for (const term of technicalTerms) {
        const count = words.filter(word => word === term).length;
        if (count > 0) {
            conceptCounts[term] = count;
        }
    }

    // Sort by frequency and return top concepts
    return Object.entries(conceptCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, maxConcepts)
        .map(([term]) => term);
}

// Main function to fetch and analyze transcript
// Helper to fetch text from Vercel API
export async function fetchTranscript(videoId: string): Promise<string> {
    try {
        const response = await fetch(`/api/transcript?videoId=${videoId}`);
        if (!response.ok) {
            console.warn(`Transcript API returned status: ${response.status}`);
            return "";
        }

        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('text/html')) {
            console.error('🚀 PROD TIP: Your transcript API returned HTML. This usually means you are on Firebase/Static hosting and the /api route is redirecting to index.html. Ensure you are on Vercel or have set up Cloud Functions.');
            return "";
        }

        const data = await response.json();
        if (Array.isArray(data)) {
            return data.map((item: any) => item.text).join(' ');
        }
    } catch (e) {
        console.warn('Real transcript fetch failed, using fallback.', e);
    }
    return "";
}

// Main function to fetch and analyze transcript
export async function fetchAndAnalyzeTranscript(
    videoId: string,
    topic: string
): Promise<VideoTranscript | null> {
    try {
        console.log(`📝 Fetching REAL transcript for video: ${videoId}`);
        const text = await fetchTranscript(videoId);

        if (text && text.length > 0) {
            console.log("✅ Real transcript retrieved!");
            const transcript: VideoTranscript = {
                videoId,
                language: 'en',
                text: text,
                segments: [], // Segments are complex to reconstruct perfectly without raw data pass-through
                fetchedAt: Date.now(),
            };
            transcript.relevanceScore = analyzeRelevance(transcript, topic);
            return transcript;
        }

        console.warn("⚠️ Real transcript failed, using simulation.");
        return simulateTranscriptAnalysis(videoId, topic);

    } catch (error) {
        console.error('Failed to analyze transcript:', error);
        return simulateTranscriptAnalysis(videoId, topic);
    }
}

// Simulate transcript analysis for demo purposes (Fallback)
export function simulateTranscriptAnalysis(videoId: string, topic: string): VideoTranscript {
    const mockText = `Welcome to this tutorial on ${topic}. Today we're going to learn about ${topic} and how to use it effectively. 
  Let's start with the basics. ${topic} is an important concept in programming. 
  Now let's look at some examples. Here's how you can implement ${topic} in your code.
  In conclusion, ${topic} is a powerful tool that every developer should know.`;

    const segments: TranscriptSegment[] = [
        { text: `Welcome to this tutorial on ${topic}`, start: 0, duration: 5 },
        { text: `Today we're going to learn about ${topic}`, start: 5, duration: 4 },
        { text: `Let's start with the basics`, start: 9, duration: 3 },
        { text: `Now let's look at some examples`, start: 16, duration: 3 },
        { text: `In conclusion, ${topic} is powerful`, start: 24, duration: 4 },
    ];

    const transcript: VideoTranscript = {
        videoId,
        language: 'en',
        text: mockText,
        segments,
        fetchedAt: Date.now(),
    };

    transcript.relevanceScore = analyzeRelevance(transcript, topic);

    return transcript;
}

// Enhanced video ranking with transcript analysis
export function enhanceRankingWithTranscript(
    baseScore: number,
    transcript: VideoTranscript | null,
    topic: string
): number {
    if (!transcript) return baseScore;

    const relevanceScore = transcript.relevanceScore || analyzeRelevance(transcript, topic);
    const structure = detectTutorialStructure(transcript);

    // Transcript contributes up to 20% of total score
    const transcriptBonus = (relevanceScore * 0.15) + (structure.structureScore * 0.05);

    return Math.min(100, baseScore + transcriptBonus);
}

// Cache management
const CACHE_KEY_PREFIX = 'transcript_cache_';

interface CacheStats {
    count: number;
    totalSize: number;
    oldestEntry: number;
}

export function getTranscriptCacheStats(): CacheStats {
    const stats: CacheStats = {
        count: 0,
        totalSize: 0,
        oldestEntry: 0
    };

    try {
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(CACHE_KEY_PREFIX)) {
                stats.count++;
                const value = localStorage.getItem(key);
                if (value) {
                    stats.totalSize += value.length;
                    try {
                        const cached = JSON.parse(value);
                        if (cached.fetchedAt) {
                            if (stats.oldestEntry === 0 || cached.fetchedAt < stats.oldestEntry) {
                                stats.oldestEntry = cached.fetchedAt;
                            }
                        }
                    } catch (e) {
                        // Skip invalid entries
                    }
                }
            }
        }
    } catch (error) {
        console.error('Failed to get cache stats:', error);
    }

    return stats;
}

export function clearTranscriptCache(): void {
    try {
        const keysToRemove: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(CACHE_KEY_PREFIX)) {
                keysToRemove.push(key);
            }
        }
        keysToRemove.forEach(key => localStorage.removeItem(key));
        console.log(`Cleared ${keysToRemove.length} cached transcripts`);
    } catch (error) {
        console.error('Failed to clear cache:', error);
    }
}
