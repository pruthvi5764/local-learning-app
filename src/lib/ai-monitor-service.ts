import type { Category, AIMetrics } from "@/types";

/**
 * AI Progress Monitor Service
 * Analyzes real-world study data to provide predictive insights.
 */

export const calculateAIProgressMetrics = (category: Category): AIMetrics => {
    const now = Date.now();
    const progress = category.totalProgress || 0;
    const timeSpent = category.totalTimeSpent || 0;
    
    // 1. Calculate Base Velocity (Minutes per 1% Progress)
    let realVelocity = 12; 
    if (progress > 2 && timeSpent > 0) {
        realVelocity = timeSpent / progress;
    }

    // --- ADVANCED REFINEMENT: Recency & Intensity ---
    let intensityFactor = 1.0;
    let consistencyScore = 1.0;
    
    if (category.studySessions && category.studySessions.length >= 3) {
        const sessions = category.studySessions;
        const last3 = sessions.slice(-3);
        const avgDuration = sessions.reduce((a, b) => a + b.durationMinutes, 0) / sessions.length;
        const recentAvgDuration = last3.reduce((a, b) => a + b.durationMinutes, 0) / 3;
        
        // Intensity Factor: Are recent sessions deeper/longer than average?
        // (Cap at 0.8 - 1.2 to avoid wild swings)
        intensityFactor = Math.min(Math.max(recentAvgDuration / avgDuration, 0.8), 1.2);
        
        // Consistency: Standard Deviation of session intervals
        if (sessions.length >= 4) {
            const intervals = [];
            for (let i = 1; i < sessions.length; i++) {
                intervals.push(sessions[i].timestamp - sessions[i-1].timestamp);
            }
            const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
            const variance = intervals.reduce((a, b) => a + Math.pow(b - avgInterval, 2), 0) / intervals.length;
            const stdDev = Math.sqrt(variance);
            
            // Higher stdDev relative to avgInterval means less consistent
            consistencyScore = Math.max(0.5, 1 - (stdDev / (avgInterval + 1)));
        }

        // Apply Intensity Factor to velocity (Inverse because more intensity usually means faster progress)
        // If intensityFactor > 1 (studying deeper), we might be progressing faster than the historical average.
        realVelocity = realVelocity / (0.8 + (intensityFactor * 0.2));
    }

    // 2. Calculate Progress Segments (TIME-WEIGHTED)
    let totalEstimated = 0;
    let completedEstimated = 0;
    let inProgressEstimated = 0;

    category.topics.forEach(t => {
        t.subtopics.forEach(s => {
            const mins = s.estimatedMinutes || 15;
            totalEstimated += mins;
            if (s.isCompleted) {
                completedEstimated += mins;
            } else if (s.timeSpent && s.timeSpent > 0) {
                inProgressEstimated += mins;
            }
        });
    });
    
    const progressSegments = {
        completed: totalEstimated > 0 ? Math.round((completedEstimated / totalEstimated) * 100) : 0,
        inProgress: totalEstimated > 0 ? Math.round((inProgressEstimated / totalEstimated) * 100) : 0,
        remaining: 0
    };
    progressSegments.remaining = Math.max(0, 100 - progressSegments.completed - progressSegments.inProgress);

    // 3. Efficiency Index (Estimated / Actual)
    const efficiencyIndex = timeSpent > 0 ? Math.round((totalEstimated / timeSpent) * 100) : 100;

    // 4. Predict Realistic Finish Date & ETA
    const remainingProgress = Math.max(0, 100 - progress);
    const estimatedRemainingMinutes = Math.round(remainingProgress * realVelocity);
    
    // Daily commitment adjusted by consistency
    const dailyCommitedMinutes = (category.dailyGoalMinutes || 60) * (0.7 + (consistencyScore * 0.3));
    const remainingDays = Math.ceil(estimatedRemainingMinutes / dailyCommitedMinutes);
    
    const predictedFinishDate = now + (remainingDays * 24 * 60 * 60 * 1000);

    // 5. Bottleneck & Retention Detection
    const bottlenecks: string[] = [];
    const lowRetentionTopics: string[] = [];

    category.topics.forEach(topic => {
       const topicProgress = topic.progress || 0;
       const topicTime = topic.totalTimeSpent || 0;
       if (topicProgress > 10) {
           const topicVelocity = topicTime / topicProgress;
           if (topicVelocity > realVelocity * 2.5) {
               bottlenecks.push(topic.title);
           }
       }

       if (topic.mastery && topic.mastery.retention < 65) {
           lowRetentionTopics.push(topic.title);
       }
    });

    // 6. Confidence Score Refinement
    const avgMastery = category.topics.length > 0
        ? category.topics.reduce((acc, t) => acc + (t.mastery?.score || 0), 0) / category.topics.length
        : 0;

    let confidenceScore = Math.min(progress * 1.5, 95); 
    if (progress < 5) confidenceScore = 15; 
    
    // Adjust confidence based on mastery and consistency
    confidenceScore *= (0.5 + (consistencyScore * 0.5));
    if (avgMastery < 30) confidenceScore *= 0.7;

    // 7. Generate Advanced AI Insight
    let insight = "Your learning trajectory is stable. Stay consistent to hit your deadline.";
    
    if (progress < 5) {
        insight = "Analyzing your learning style. Complete a few more modules to unlock high-precision ETA.";
    } else if (consistencyScore < 0.6) {
        insight = "Consistency Warning: Erratic study patterns are lowering prediction confidence. Try a fixed daily schedule.";
    } else if (lowRetentionTopics.length > 0) {
        insight = `Retention Alert: Mastery of "${lowRetentionTopics[0]}" is slipping. A quick review would be strategic now.`;
    } else if (predictedFinishDate > (category.targetDate || 0) && category.targetDate) {
        const diffDays = Math.ceil((predictedFinishDate - category.targetDate) / (24 * 60 * 60 * 1000));
        insight = `Schedule Risk: You're currently projected to finish ${diffDays} days late. Increasing intensity by 20% would close the gap.`;
    } else if (bottlenecks.length > 0) {
        insight = `Bottleneck Detected: "${bottlenecks[0]}" is taking 2x longer than your average. Consider the 'Concise' roadmap path.`;
    } else if (intensityFactor > 1.1) {
        insight = "High Intensity! Your recent focus sessions are deeper than usual. You're outperforming your own average.";
    }

    return {
        realVelocity,
        predictedFinishDate,
        estimatedRemainingMinutes,
        confidenceScore: Math.min(Math.max(confidenceScore, 5), 100),
        bottlenecks,
        insight,
        efficiencyIndex,
        progressSegments,
        lastUpdated: now
    };
};
