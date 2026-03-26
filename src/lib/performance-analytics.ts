// Performance Analytics Service
// Track and analyze student learning performance

import { generateAIResponse } from './ai-service';

export interface ConceptMastery {
    conceptId: string;
    conceptName: string;
    masteryLevel: number; // 0-100
    practiceCount: number;
    correctAnswers: number;
    totalAnswers: number;
    lastPracticed: Date;
    trend: 'improving' | 'stable' | 'declining';
}

export interface ProblemSolvingPattern {
    averageTimePerQuestion: number; // seconds
    accuracyRate: number; // 0-1
    commonMistakes: string[];
    strengthAreas: string[];
    weakAreas: string[];
    approachStrategy: 'systematic' | 'trial-error' | 'mixed';
}

export interface RetentionAnalysis {
    conceptsWellRetained: string[];
    conceptsFading: string[];
    optimalReviewTiming: Map<string, number>; // concept -> days until review
    spacedRepetitionScore: number; // 0-100
}

export interface BehavioralInsights {
    studyPatterns: {
        preferredTimeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
        averageSessionDuration: number; // minutes
        consistencyScore: number; // 0-100
        peakProductivityHours: number[];
    };
    fatigueIndicators: {
        currentLevel: 'low' | 'medium' | 'high';
        breakFrequency: number; // per hour
        recoveryTime: number; // minutes
    };
    engagementMetrics: {
        interactionRate: number; // interactions per session
        questionQuality: number; // 0-100
        curiosityScore: number; // 0-100
    };
}

export interface PerformanceSnapshot {
    date: Date;
    conceptMastery: ConceptMastery[];
    problemSolving: ProblemSolvingPattern;
    retention: RetentionAnalysis;
    behavioral: BehavioralInsights;
    overallScore: number; // 0-100
}

export interface PerformanceInsights {
    summary: string;
    strengths: string[];
    improvements: string[];
    recommendations: string[];
    predictions: {
        examReadiness: number; // 0-100
        estimatedScore: string;
        confidenceLevel: 'low' | 'medium' | 'high';
    };
}

/**
 * Analyze overall performance
 */
export async function analyzePerformance(
    examId: string,
    snapshots: PerformanceSnapshot[],
    timeframe: 'daily' | 'weekly' | 'overall'
): Promise<PerformanceInsights> {
    const latestSnapshot = snapshots[snapshots.length - 1];

    const prompt = `You are an expert learning analytics AI. Analyze this student's performance data and provide insights.

Timeframe: ${timeframe}
Total Sessions: ${snapshots.length}

Latest Performance:
- Overall Score: ${latestSnapshot.overallScore}%
- Concepts Mastered: ${latestSnapshot.conceptMastery.filter(c => c.masteryLevel >= 80).length}
- Average Accuracy: ${(latestSnapshot.problemSolving.accuracyRate * 100).toFixed(1)}%
- Study Consistency: ${latestSnapshot.behavioral.studyPatterns.consistencyScore}%

Concept Mastery Breakdown:
${latestSnapshot.conceptMastery.slice(0, 10).map(c =>
        `- ${c.conceptName}: ${c.masteryLevel}% (${c.trend})`
    ).join('\n')}

Problem-Solving Patterns:
- Strength Areas: ${latestSnapshot.problemSolving.strengthAreas.join(', ')}
- Weak Areas: ${latestSnapshot.problemSolving.weakAreas.join(', ')}
- Common Mistakes: ${latestSnapshot.problemSolving.commonMistakes.join(', ')}

Provide a comprehensive analysis in JSON format:
{
  "summary": "Brief overall assessment (2-3 sentences)",
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "improvements": ["area 1", "area 2", "area 3"],
  "recommendations": ["action 1", "action 2", "action 3"],
  "predictions": {
    "examReadiness": <0-100>,
    "estimatedScore": "score range or grade",
    "confidenceLevel": "low|medium|high"
  }
}

Be encouraging, specific, and actionable. Focus on growth mindset.

JSON Response:`;

    try {
        const response = await generateAIResponse(prompt);
        const jsonMatch = response.match(/\{[\s\S]*\}/);

        if (jsonMatch) {
            return JSON.parse(jsonMatch[0]);
        }

        throw new Error('Invalid response format');
    } catch (error) {
        console.error('Performance analysis failed:', error);
        return {
            summary: "Keep up the great work! Your consistent effort is showing results.",
            strengths: ["Regular practice", "Good engagement", "Steady progress"],
            improvements: ["Focus on weak areas", "Increase practice variety", "Review regularly"],
            recommendations: [
                "Practice 30 minutes daily",
                "Review concepts weekly",
                "Take regular breaks"
            ],
            predictions: {
                examReadiness: 70,
                estimatedScore: "Above average",
                confidenceLevel: 'medium'
            }
        };
    }
}

/**
 * Calculate concept mastery from practice data
 */
export function calculateConceptMastery(
    conceptId: string,
    conceptName: string,
    practiceHistory: { correct: boolean; timestamp: Date }[]
): ConceptMastery {
    const totalAnswers = practiceHistory.length;
    const correctAnswers = practiceHistory.filter(p => p.correct).length;
    const accuracyRate = totalAnswers > 0 ? correctAnswers / totalAnswers : 0;

    // Calculate mastery level (weighted by recency)
    let masteryLevel = 0;
    if (totalAnswers > 0) {
        const recentPractice = practiceHistory.slice(-10);
        const recentAccuracy = recentPractice.filter(p => p.correct).length / recentPractice.length;
        masteryLevel = Math.min(100, Math.round(recentAccuracy * 100 * (1 + Math.log10(totalAnswers + 1) / 2)));
    }

    // Determine trend
    let trend: 'improving' | 'stable' | 'declining' = 'stable';
    if (practiceHistory.length >= 6) {
        const firstHalf = practiceHistory.slice(0, Math.floor(practiceHistory.length / 2));
        const secondHalf = practiceHistory.slice(Math.floor(practiceHistory.length / 2));

        const firstAccuracy = firstHalf.filter(p => p.correct).length / firstHalf.length;
        const secondAccuracy = secondHalf.filter(p => p.correct).length / secondHalf.length;

        if (secondAccuracy > firstAccuracy + 0.1) trend = 'improving';
        else if (secondAccuracy < firstAccuracy - 0.1) trend = 'declining';
    }

    return {
        conceptId,
        conceptName,
        masteryLevel,
        practiceCount: totalAnswers,
        correctAnswers,
        totalAnswers,
        lastPracticed: practiceHistory[practiceHistory.length - 1]?.timestamp || new Date(),
        trend
    };
}

/**
 * Detect study patterns
 */
export function detectStudyPatterns(
    sessions: { startTime: Date; duration: number; interactions: number }[]
): BehavioralInsights['studyPatterns'] {
    if (sessions.length === 0) {
        return {
            preferredTimeOfDay: 'morning',
            averageSessionDuration: 0,
            consistencyScore: 0,
            peakProductivityHours: []
        };
    }

    // Determine preferred time of day
    const hourCounts = new Map<number, number>();
    sessions.forEach(s => {
        const hour = s.startTime.getHours();
        hourCounts.set(hour, (hourCounts.get(hour) || 0) + 1);
    });

    const peakHour = Array.from(hourCounts.entries())
        .sort((a, b) => b[1] - a[1])[0]?.[0] || 9;

    let preferredTimeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
    if (peakHour >= 5 && peakHour < 12) preferredTimeOfDay = 'morning';
    else if (peakHour >= 12 && peakHour < 17) preferredTimeOfDay = 'afternoon';
    else if (peakHour >= 17 && peakHour < 21) preferredTimeOfDay = 'evening';
    else preferredTimeOfDay = 'night';

    // Calculate average session duration
    const averageSessionDuration = sessions.reduce((sum, s) => sum + s.duration, 0) / sessions.length;

    // Calculate consistency score
    const daysSinceStart = Math.max(1,
        (new Date().getTime() - sessions[0].startTime.getTime()) / (1000 * 60 * 60 * 24)
    );
    const expectedSessions = daysSinceStart;
    const consistencyScore = Math.min(100, Math.round((sessions.length / expectedSessions) * 100));

    // Peak productivity hours
    const peakProductivityHours = Array.from(hourCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([hour]) => hour);

    return {
        preferredTimeOfDay,
        averageSessionDuration,
        consistencyScore,
        peakProductivityHours
    };
}

/**
 * Generate performance trends
 */
export function generatePerformanceTrends(
    snapshots: PerformanceSnapshot[]
): {
    masteryTrend: number[]; // percentage over time
    accuracyTrend: number[];
    consistencyTrend: number[];
    labels: string[];
} {
    return {
        masteryTrend: snapshots.map(s =>
            s.conceptMastery.reduce((sum, c) => sum + c.masteryLevel, 0) / s.conceptMastery.length
        ),
        accuracyTrend: snapshots.map(s => s.problemSolving.accuracyRate * 100),
        consistencyTrend: snapshots.map(s => s.behavioral.studyPatterns.consistencyScore),
        labels: snapshots.map(s => s.date.toLocaleDateString())
    };
}

/**
 * Predict exam readiness
 */
export function predictExamReadiness(
    snapshot: PerformanceSnapshot,
    daysUntilExam: number
): {
    readinessScore: number;
    confidence: 'low' | 'medium' | 'high';
    recommendations: string[];
} {
    const avgMastery = snapshot.conceptMastery.reduce((sum, c) => sum + c.masteryLevel, 0) /
        snapshot.conceptMastery.length;

    const accuracy = snapshot.problemSolving.accuracyRate * 100;
    const consistency = snapshot.behavioral.studyPatterns.consistencyScore;

    // Calculate readiness score
    const readinessScore = Math.round(
        (avgMastery * 0.5) + (accuracy * 0.3) + (consistency * 0.2)
    );

    // Determine confidence
    let confidence: 'low' | 'medium' | 'high';
    if (readinessScore >= 80 && daysUntilExam > 7) confidence = 'high';
    else if (readinessScore >= 60 && daysUntilExam > 3) confidence = 'medium';
    else confidence = 'low';

    // Generate recommendations
    const recommendations: string[] = [];

    if (avgMastery < 70) {
        recommendations.push("Focus on mastering weak concepts");
    }
    if (accuracy < 75) {
        recommendations.push("Practice more problems to improve accuracy");
    }
    if (consistency < 70) {
        recommendations.push("Maintain daily study routine");
    }
    if (daysUntilExam <= 7) {
        recommendations.push("Prioritize revision and mock tests");
    }

    return {
        readinessScore,
        confidence,
        recommendations: recommendations.length > 0 ? recommendations : ["Keep up the great work!"]
    };
}
