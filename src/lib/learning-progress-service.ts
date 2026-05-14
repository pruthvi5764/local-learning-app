import type { Topic, MasteryData } from "@/types";

/**
 * Advanced Learning Progress Service
 * Implements Mastery and Retention (Ebbinhaus Forgetting Curve) logic.
 */

// S is the initial strength (halving time in days)
// We estimate initial strength based on the number of successful reviews.
const calculateRecallProbability = (lastReviewDate: number, reviewCount: number): number => {
    const now = Date.now();
    const daysSince = (now - lastReviewDate) / (1000 * 60 * 60 * 24);
    
    if (reviewCount === 0) return 0;
    if (daysSince < 0.1) return 100; // Just reviewed
    
    // Half-life forgetting curve: R = 2^(-t/S)
    // S increases with each review (spaced repetition principle)
    // First review: S = 1 day, Second: S = 3 days, Third: S = 7 days, etc.
    const stability = Math.pow(2.2, reviewCount - 1);
    const recall = Math.pow(0.5, daysSince / stability) * 100;
    
    return Math.max(0, Math.min(100, recall));
};

export const updateTopicMastery = (topic: Topic, quizScore?: number, studyMinutesAddition?: number): MasteryData => {
    const now = Date.now();
    const currentMastery = topic.mastery || {
        score: 0,
        retention: 100,
        lastReviewDate: now,
        reviewCount: 0,
        strength: 'weak'
    };

    let newScore = currentMastery.score;
    let newReviewCount = currentMastery.reviewCount;

    // 1. Mastery Score Calculation (0-100)
    if (quizScore !== undefined) {
        // Quiz is a high-level mastery indicator
        // We take a weighted average favoring the new score
        newScore = (newScore * 0.4) + (quizScore * 0.6);
        newReviewCount += 1;
    }

    if (studyMinutesAddition) {
        // Study time contributes slowly but surely to mastery
        // Every 30 mins adds roughly 2 points (capped)
        const bonus = (studyMinutesAddition / 15); 
        newScore = Math.min(100, newScore + bonus);
    }

    // 2. Refresh Retention
    const finalReviewCount = newReviewCount;
    const finalLastReview = quizScore !== undefined ? now : currentMastery.lastReviewDate;
    const retention = calculateRecallProbability(finalLastReview, finalReviewCount);

    // 3. Status Classification
    let strength: 'weak' | 'stable' | 'mastered' = 'weak';
    if (newScore > 85 && retention > 80) strength = 'mastered';
    else if (newScore > 50 && retention > 50) strength = 'stable';

    return {
        score: Math.round(newScore),
        retention: Math.round(retention),
        lastReviewDate: finalLastReview,
        reviewCount: finalReviewCount,
        strength
    };
};

/**
 * Refresh all topics in a category with current retention scores based on time passage.
 */
export const refreshRetentionLevels = (topics: Topic[]): Topic[] => {
    return topics.map(topic => {
        if (!topic.mastery) return topic;
        
        const currentRecall = calculateRecallProbability(topic.mastery.lastReviewDate, topic.mastery.reviewCount);
        
        return {
            ...topic,
            mastery: {
                ...topic.mastery,
                retention: Math.round(currentRecall)
            }
        };
    });
};
