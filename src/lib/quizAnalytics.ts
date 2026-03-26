import type { QuizResult, Topic } from "@/types";

export interface TopicPerformance {
    topicId: string;
    topicName: string; // Need to fetch this from store or pass it in
    averageScore: number;
    attempts: number;
    trend: 'improving' | 'declining' | 'stable';
    lastAttemptDate: number;
}

export interface AnalysisSummary {
    overallMastery: number; // 0-100
    totalQuizzesTaken: number;
    strongestTopics: TopicPerformance[];
    weakestTopics: TopicPerformance[];
    recentActivity: QuizResult[];
}

/**
 * Aggregates raw quiz attempts into a structured performance report.
 * @param attempts List of all quiz attempts
 * @param topicsMap Map of topicId -> topicName
 */
export function aggregateQuizResults(attempts: QuizResult[], topicsMap?: Record<string, string>): AnalysisSummary {
    if (!attempts || attempts.length === 0) {
        return {
            overallMastery: 0,
            totalQuizzesTaken: 0,
            strongestTopics: [],
            weakestTopics: [],
            recentActivity: []
        };
    }

    const topicStats: Record<string, { totalScore: number; count: number; scores: number[]; lastDate: number }> = {};

    // 1. Process each attempt
    attempts.forEach(attempt => {
        if (!topicStats[attempt.topicId]) {
            topicStats[attempt.topicId] = { totalScore: 0, count: 0, scores: [], lastDate: 0 };
        }

        const stats = topicStats[attempt.topicId];
        stats.totalScore += attempt.percentage;
        stats.count += 1;
        stats.scores.push(attempt.percentage);
        if (attempt.timestamp > stats.lastDate) {
            stats.lastDate = attempt.timestamp;
        }
    });

    // 2. Calculate topic-wise metrics
    const performances: TopicPerformance[] = Object.keys(topicStats).map(topicId => {
        const stats = topicStats[topicId];
        const average = stats.totalScore / stats.count;

        // Calculate Trend (Simple: Compare last score to avg)
        const lastScore = stats.scores[stats.scores.length - 1];
        let trend: 'improving' | 'declining' | 'stable' = 'stable';
        if (stats.count > 1) {
            if (lastScore > average + 5) trend = 'improving';
            else if (lastScore < average - 5) trend = 'declining';
        }

        return {
            topicId,
            topicName: topicsMap?.[topicId] || `Topic ${topicId}`,
            averageScore: Math.round(average),
            attempts: stats.count,
            trend,
            lastAttemptDate: stats.lastDate
        };
    });

    // 3. Sort by performance
    const sorted = [...performances].sort((a, b) => b.averageScore - a.averageScore);

    // 4. Calculate Overall Mastery (Weighted average?) -> Simple average for now
    const overallSum = performances.reduce((acc, p) => acc + p.averageScore, 0);
    const overallMastery = performances.length > 0 ? Math.round(overallSum / performances.length) : 0;

    return {
        overallMastery,
        totalQuizzesTaken: attempts.length,
        strongestTopics: sorted.filter(p => p.averageScore >= 80).slice(0, 3), // Top 3 robust topics
        weakestTopics: sorted.filter(p => p.averageScore < 70).reverse().slice(0, 3), // Bottom 3 weak topics
        recentActivity: [...attempts].sort((a, b) => b.timestamp - a.timestamp).slice(0, 5)
    };
}

/**
 * Generates a prompt for the AI Coach based on the analysis.
 */
export function generateCoachPrompt(summary: AnalysisSummary): string {
    const weakList = summary.weakestTopics.map(t => `- ${t.topicName} (Avg: ${t.averageScore}%, Trend: ${t.trend})`).join('\n');
    const strongList = summary.strongestTopics.map(t => `- ${t.topicName} (Avg: ${t.averageScore}%)`).join('\n');

    return `
    Student Performance Overview:
    - Overall Mastery Score: ${summary.overallMastery}%
    - Total Quizzes: ${summary.totalQuizzesTaken}
    
    CRITICAL WEAKNESSES (Focus Areas):
    ${weakList || "None identified. The student is performing consistently well."}
    
    CORE STRENGTHS:
    ${strongList || "None identified yet."}
    
    Instruction:
    Analyze this data as a Senior Mentor.
    1. If mastery is low (<50%), be encouraging but firm about reviewing basics.
    2. If mastery is high (>80%), suggest advanced challenges.
    3. Specifically address the "Weakest Topics" with actionable advice.
    `;
}
