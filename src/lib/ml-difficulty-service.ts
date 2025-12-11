import type { YouTubeVideo, VideoTranscript } from '@/types';
import { useAppStore } from '@/store/useAppStore';
import { GoogleGenerativeAI } from "@google/generative-ai";

/**
 * ML-Based Difficulty Detection Service
 * Uses AI models to accurately classify video difficulty levels
 */

export interface DifficultyAnalysis {
    difficulty: 'beginner' | 'intermediate' | 'advanced';
    confidence: number; // 0-100
    reasoning: string;
    factors: {
        technicalDepth: number; // 0-100
        prerequisiteKnowledge: number; // 0-100
        complexity: number; // 0-100
        pacing: number; // 0-100
    };
}

/**
 * Generate content using AI (standalone implementation)
 */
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

/**
 * Analyze video difficulty using AI
 */
export async function analyzeVideoDifficulty(
    video: YouTubeVideo,
    transcript?: VideoTranscript
): Promise<DifficultyAnalysis> {
    const prompt = `You are an expert at analyzing educational video content and determining difficulty levels.

Analyze this video and classify its difficulty level as beginner, intermediate, or advanced.

VIDEO INFORMATION:
Title: ${video.title}
Description: ${video.description.substring(0, 500)}
Channel: ${video.channelTitle}
${transcript ? `Transcript Preview: ${transcript.text.substring(0, 1000)}` : ''}

DIFFICULTY CRITERIA:

BEGINNER:
- Assumes no prior knowledge
- Explains basic concepts from scratch
- Uses simple language and analogies
- Covers fundamentals and introductory topics
- Slow, methodical pacing
- Keywords: "introduction", "basics", "getting started", "beginner", "tutorial"

INTERMEDIATE:
- Assumes basic knowledge of the topic
- Builds on fundamental concepts
- Introduces practical applications
- Moderate technical depth
- Project-based or hands-on approach
- Keywords: "practical", "project", "building", "intermediate", "hands-on"

ADVANCED:
- Assumes strong foundational knowledge
- Deep technical concepts
- Advanced patterns and architectures
- Optimization and best practices
- Fast pacing, assumes familiarity
- Keywords: "advanced", "expert", "optimization", "architecture", "production"

ANALYSIS REQUIRED:
1. Technical Depth (0-100): How deep does it go into technical details?
2. Prerequisite Knowledge (0-100): How much prior knowledge is required?
3. Complexity (0-100): How complex are the concepts covered?
4. Pacing (0-100): How fast-paced is the content? (0=slow, 100=fast)

OUTPUT FORMAT (JSON):
{
  "difficulty": "beginner|intermediate|advanced",
  "confidence": 85,
  "reasoning": "Brief explanation of why this classification",
  "factors": {
    "technicalDepth": 30,
    "prerequisiteKnowledge": 20,
    "complexity": 25,
    "pacing": 40
  }
}

Respond ONLY with valid JSON, no other text.`;

    try {
        const response = await generateWithAI(prompt);

        // Parse AI response
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error('Invalid AI response format');
        }

        const analysis = JSON.parse(jsonMatch[0]) as DifficultyAnalysis;

        // Validate and normalize
        if (!['beginner', 'intermediate', 'advanced'].includes(analysis.difficulty)) {
            throw new Error('Invalid difficulty level');
        }

        analysis.confidence = Math.min(100, Math.max(0, analysis.confidence));

        return analysis;

    } catch (error) {
        console.error('AI difficulty analysis failed:', error);

        // Fallback to keyword-based detection
        return fallbackDifficultyDetection(video);
    }
}

/**
 * Fallback keyword-based detection
 */
function fallbackDifficultyDetection(video: YouTubeVideo): DifficultyAnalysis {
    const text = `${video.title} ${video.description}`.toLowerCase();

    const beginnerKeywords = [
        'beginner', 'introduction', 'basics', 'fundamentals', 'getting started',
        'tutorial', 'crash course', 'learn', 'first', 'start', 'guide', '101'
    ];

    const intermediateKeywords = [
        'intermediate', 'practical', 'building', 'project', 'real world',
        'hands-on', 'workshop', 'deep dive', 'complete guide'
    ];

    const advancedKeywords = [
        'advanced', 'expert', 'master', 'optimization', 'performance',
        'architecture', 'best practices', 'production', 'scalable', 'enterprise'
    ];

    let scores = {
        beginner: 0,
        intermediate: 0,
        advanced: 0
    };

    // Count keyword matches
    beginnerKeywords.forEach(kw => {
        if (text.includes(kw)) scores.beginner++;
    });

    intermediateKeywords.forEach(kw => {
        if (text.includes(kw)) scores.intermediate++;
    });

    advancedKeywords.forEach(kw => {
        if (text.includes(kw)) scores.advanced++;
    });

    // Determine difficulty
    let difficulty: 'beginner' | 'intermediate' | 'advanced' = 'beginner';
    let maxScore = scores.beginner;

    if (scores.intermediate > maxScore) {
        difficulty = 'intermediate';
        maxScore = scores.intermediate;
    }

    if (scores.advanced > maxScore) {
        difficulty = 'advanced';
        maxScore = scores.advanced;
    }

    // Calculate confidence (low for fallback)
    const totalMatches = scores.beginner + scores.intermediate + scores.advanced;
    const confidence = totalMatches > 0 ? Math.min(60, maxScore * 15) : 30;

    return {
        difficulty,
        confidence,
        reasoning: `Keyword-based detection (fallback). Found ${maxScore} matching keywords.`,
        factors: {
            technicalDepth: difficulty === 'advanced' ? 70 : difficulty === 'intermediate' ? 50 : 30,
            prerequisiteKnowledge: difficulty === 'advanced' ? 80 : difficulty === 'intermediate' ? 50 : 20,
            complexity: difficulty === 'advanced' ? 75 : difficulty === 'intermediate' ? 50 : 25,
            pacing: difficulty === 'advanced' ? 70 : difficulty === 'intermediate' ? 50 : 40
        }
    };
}

/**
 * Batch analyze multiple videos
 */
export async function batchAnalyzeDifficulty(
    videos: YouTubeVideo[],
    transcripts?: Map<string, VideoTranscript>
): Promise<Map<string, DifficultyAnalysis>> {
    const results = new Map<string, DifficultyAnalysis>();

    // Analyze in parallel with rate limiting
    const batchSize = 3;
    for (let i = 0; i < videos.length; i += batchSize) {
        const batch = videos.slice(i, i + batchSize);

        const analyses = await Promise.all(
            batch.map(video =>
                analyzeVideoDifficulty(
                    video,
                    transcripts?.get(video.id)
                ).catch(error => {
                    console.error(`Failed to analyze ${video.id}:`, error);
                    return fallbackDifficultyDetection(video);
                })
            )
        );

        batch.forEach((video, index) => {
            results.set(video.id, analyses[index]);
        });

        // Small delay between batches to avoid rate limiting
        if (i + batchSize < videos.length) {
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
    }

    return results;
}

/**
 * Get difficulty distribution for a set of videos
 */
export function getDifficultyDistribution(
    analyses: Map<string, DifficultyAnalysis>
): {
    beginner: number;
    intermediate: number;
    advanced: number;
    averageConfidence: number;
} {
    const distribution = {
        beginner: 0,
        intermediate: 0,
        advanced: 0,
        averageConfidence: 0
    };

    let totalConfidence = 0;

    analyses.forEach(analysis => {
        distribution[analysis.difficulty]++;
        totalConfidence += analysis.confidence;
    });

    distribution.averageConfidence = analyses.size > 0
        ? totalConfidence / analyses.size
        : 0;

    return distribution;
}

/**
 * Recommend difficulty level for a learning path
 */
export function recommendLearningPath(
    currentLevel: 'beginner' | 'intermediate' | 'advanced',
    completedVideos: DifficultyAnalysis[]
): 'beginner' | 'intermediate' | 'advanced' {
    if (completedVideos.length === 0) {
        return currentLevel;
    }

    // Count completed videos by difficulty
    const completed = {
        beginner: completedVideos.filter(v => v.difficulty === 'beginner').length,
        intermediate: completedVideos.filter(v => v.difficulty === 'intermediate').length,
        advanced: completedVideos.filter(v => v.difficulty === 'advanced').length
    };

    // Progression logic
    if (currentLevel === 'beginner') {
        // If completed 5+ beginner videos, suggest intermediate
        if (completed.beginner >= 5) {
            return 'intermediate';
        }
    } else if (currentLevel === 'intermediate') {
        // If completed 5+ intermediate videos, suggest advanced
        if (completed.intermediate >= 5) {
            return 'advanced';
        }
        // If struggling (completed < 3 intermediate), go back to beginner
        if (completed.intermediate < 3 && completedVideos.length >= 5) {
            return 'beginner';
        }
    }

    return currentLevel;
}
