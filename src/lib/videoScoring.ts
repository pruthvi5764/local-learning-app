/**
 * Deterministic Video Scoring System
 * 
 * Education-first video selection with 7-dimension numerical scoring.
 * Principle: Relevance > Pedagogy > Language Quality > Level Match > Trust Signals
 */

import type { LearnerProfile } from '../types';
import type { BehavioralSignals } from './conceptMemory';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface VideoCandidate {
    id: string;
    title: string;
    description: string;
    duration: number; // minutes
    audioLanguage: string;
    channelTitle: string;
    viewCount?: number;
    thumbnailUrl?: string;

    // Metadata for scoring
    hasChapters?: boolean;
    hasTimestamps?: boolean;
    isEducationChannel?: boolean;
    hasClickbaitTitle?: boolean;

    // Caption information
    availableCaptions?: string[]; // Language codes
    hasManualCaptions?: boolean;

    // Computed fields
    score?: number;
}

export interface ScoringWeights {
    lessonMatch: number;        // 0.30
    pedagogicalFit: number;     // 0.20
    languageQuality: number;    // 0.15
    levelAppropriateness: number; // 0.15
    behavioralFit: number;      // 0.10
    structureClarity: number;   // 0.05
    trustSignals: number;       // 0.05
}

export interface VideoSelectionResult {
    video: VideoCandidate | null;
    score: number;
    languageStatus: 'native' | 'captioned' | 'english_with_notes' | 'unavailable';
    message: string | null;
    generateNotesInLanguage?: string;
}

export interface ScoringContext {
    lessonTitle: string;
    learnerProfile?: LearnerProfile;
    preferredLanguage: string;
    behavioralSignals?: BehavioralSignals;
}

// ============================================================================
// CONSTANTS
// ============================================================================

export const DEFAULT_WEIGHTS: ScoringWeights = {
    lessonMatch: 0.30,
    pedagogicalFit: 0.20,
    languageQuality: 0.15,
    levelAppropriateness: 0.15,
    behavioralFit: 0.10,
    structureClarity: 0.05,
    trustSignals: 0.05
};

export const MINIMUM_SCORE_THRESHOLD = 75; // Videos below this are discarded
export const LESSON_MATCH_MINIMUM = 60; // Hard filter - discard if below

// ============================================================================
// DIMENSION 1: LESSON MATCH (0-100) - Weight: 0.30
// ============================================================================

/**
 * Does this video actually teach this lesson?
 * 
 * Scoring:
 * - 100: Lesson concept fully explained
 * - 70: Partially explained
 * - <50: Only mentioned/adjacent
 * - <60: DISCARD IMMEDIATELY
 */
export function scoreLessonMatch(
    video: VideoCandidate,
    lessonTitle: string
): number {
    const title = video.title.toLowerCase();
    const description = video.description.toLowerCase();
    const lesson = lessonTitle.toLowerCase();

    // Extract key concepts from lesson title
    const lessonWords = lesson.split(/\s+/).filter(w => w.length > 3);

    // Count exact matches in title (highest weight)
    let titleMatches = 0;
    let descriptionMatches = 0;

    lessonWords.forEach(word => {
        if (title.includes(word)) titleMatches++;
        if (description.includes(word)) descriptionMatches++;
    });

    const titleMatchRatio = titleMatches / lessonWords.length;
    const descMatchRatio = descriptionMatches / lessonWords.length;

    // Scoring logic
    if (titleMatchRatio >= 0.8) return 100; // Excellent match
    if (titleMatchRatio >= 0.6) return 85;  // Good match
    if (titleMatchRatio >= 0.4) return 70;  // Partial match
    if (descMatchRatio >= 0.6) return 65;   // Description match
    if (descMatchRatio >= 0.4) return 50;   // Weak match

    return 30; // Poor match
}

// ============================================================================
// DIMENSION 2: PEDAGOGICAL FIT (0-100) - Weight: 0.20
// ============================================================================

/**
 * Matches learner's explanation preference
 * 
 * Scoring Matrix:
 * - example-first + Examples early = 100
 * - structure-first + Definitions first = 100
 * - intuition-first + Analogies first = 100
 * - Mismatch = 40-60
 */
export function scorePedagogicalFit(
    video: VideoCandidate,
    explanationPreference?: string
): number {
    if (!explanationPreference) return 70; // Neutral if no preference

    const title = video.title.toLowerCase();
    const description = video.description.toLowerCase();
    const combined = `${title} ${description}`;

    // Detect video teaching style from keywords
    const hasExamples = /example|demo|practical|hands-on|tutorial|walkthrough/i.test(combined);
    const hasStructure = /definition|theory|concept|fundamental|principle|introduction/i.test(combined);
    const hasIntuition = /intuition|analogy|understand|explain|simple|easy/i.test(combined);

    // Match against preference
    if (explanationPreference === 'example-first' && hasExamples) return 100;
    if (explanationPreference === 'structure-first' && hasStructure) return 100;
    if (explanationPreference === 'intuition-first' && hasIntuition) return 100;

    // Partial matches
    if (explanationPreference === 'example-first' && hasIntuition) return 70;
    if (explanationPreference === 'structure-first' && hasIntuition) return 60;

    return 50; // Mismatch
}

// ============================================================================
// DIMENSION 3: LANGUAGE QUALITY (0-100) - Weight: 0.15
// ============================================================================

/**
 * Not just language existence — language quality
 * 
 * Scoring:
 * - 100: Native explanation in preferred language
 * - 80: High-quality manual captions
 * - 50: Auto captions with errors
 * - 0: Mismatch (discard)
 */
export function scoreLanguageQuality(
    video: VideoCandidate,
    preferredLanguage: string
): number {
    // Native audio in preferred language
    if (video.audioLanguage === preferredLanguage) return 100;

    // High-quality manual captions
    if (video.hasManualCaptions && video.availableCaptions?.includes(preferredLanguage)) {
        return 80;
    }

    // Auto captions (lower quality)
    if (video.availableCaptions?.includes(preferredLanguage)) {
        return 50;
    }

    // English is acceptable as fallback
    if (video.audioLanguage === 'en') return 40;

    return 0; // Language mismatch - discard
}

// ============================================================================
// DIMENSION 4: LEVEL APPROPRIATENESS (0-100) - Weight: 0.15
// ============================================================================

/**
 * Enforces Boundary of Mastery
 * 
 * Scoring:
 * - 100: Exact depth match
 * - 70: Slightly easy/hard
 * - 30: Too advanced/basic
 * - <30: Discard (severe mismatch)
 */
export function scoreLevelAppropriateness(
    video: VideoCandidate,
    learnerLevel?: 'zero' | 'basic' | 'beginner' | 'intermediate' | 'advanced'
): number {
    if (!learnerLevel) return 70; // Neutral if no level specified

    const title = video.title.toLowerCase();
    const description = video.description.toLowerCase();
    const combined = `${title} ${description}`;

    // Detect video level from keywords
    const isBeginner = /beginner|intro|basics|fundamentals|101|getting started|for dummies/i.test(combined);
    const isIntermediate = /intermediate|practical|real-world|deep dive|advanced basics/i.test(combined);
    const isAdvanced = /advanced|expert|mastery|production|scalable|optimization|internals/i.test(combined);

    // Map learner level to expected video level
    const levelMap = {
        'zero': 'beginner',
        'basic': 'beginner',
        'beginner': 'beginner',
        'intermediate': 'intermediate',
        'advanced': 'advanced'
    };

    const expectedLevel = levelMap[learnerLevel];

    // Exact match
    if (expectedLevel === 'beginner' && isBeginner) return 100;
    if (expectedLevel === 'intermediate' && isIntermediate) return 100;
    if (expectedLevel === 'advanced' && isAdvanced) return 100;

    // Slightly off
    if (expectedLevel === 'beginner' && isIntermediate) return 60; // Slightly hard
    if (expectedLevel === 'intermediate' && isBeginner) return 70; // Slightly easy
    if (expectedLevel === 'intermediate' && isAdvanced) return 60; // Slightly hard
    if (expectedLevel === 'advanced' && isIntermediate) return 70; // Slightly easy

    // Severe mismatch
    if (expectedLevel === 'beginner' && isAdvanced) return 20;
    if (expectedLevel === 'advanced' && isBeginner) return 20;

    return 70; // Neutral if no clear level indicators
}

// ============================================================================
// DIMENSION 5: BEHAVIORAL FIT (0-100) - Weight: 0.10
// ============================================================================

/**
 * Uses concept memory for adaptation
 * 
 * Scoring Matrix:
 * - Struggling + Slower/detailed = 100
 * - Comfortable + Normal = 100
 * - Skimming + Concise = 100
 * - Mismatch = 50
 * - No memory = 70 (neutral)
 */
export function scoreBehavioralFit(
    video: VideoCandidate,
    behavioralSignals?: BehavioralSignals
): number {
    if (!behavioralSignals || !behavioralSignals.message) return 70; // Neutral

    const title = video.title.toLowerCase();
    const description = video.description.toLowerCase();
    const combined = `${title} ${description}`;

    // Detect video pacing
    const isDetailed = /detailed|comprehensive|complete|in-depth|step-by-step|thorough/i.test(combined);
    const isConcise = /quick|concise|summary|overview|crash course|in \d+ minutes/i.test(combined);
    const isLong = video.duration > 30; // >30 min
    const isShort = video.duration < 15; // <15 min

    // Match behavioral signals
    if (behavioralSignals.struggling) {
        if (isDetailed || isLong) return 100;
        if (isConcise || isShort) return 40; // Mismatch
        return 70;
    }

    if (behavioralSignals.skimming) {
        if (isConcise || isShort) return 100;
        if (isDetailed || isLong) return 40; // Mismatch
        return 70;
    }

    return 100; // Comfortable - any style works
}

// ============================================================================
// DIMENSION 6: STRUCTURE & CLARITY (0-100) - Weight: 0.05
// ============================================================================

/**
 * Video organization quality
 * 
 * Scoring:
 * - 100: Chapters/clear sections
 * - 90: Timestamps
 * - 80: Linear but clear
 * - 40: Rambling
 */
export function scoreStructureClarity(video: VideoCandidate): number {
    if (video.hasChapters) return 100;
    if (video.hasTimestamps) return 90;

    // Check description for structure indicators
    const description = video.description.toLowerCase();
    const hasTimestamps = /\d+:\d+/g.test(description);
    const hasSections = /chapter|section|part \d+/i.test(description);

    if (hasTimestamps || hasSections) return 85;

    return 70; // Assume decent structure
}

// ============================================================================
// DIMENSION 7: TRUST SIGNALS (0-100) - Weight: 0.05
// ============================================================================

/**
 * Channel credibility (LOW weight intentionally)
 * 
 * Scoring:
 * - 100: Education-focused channel
 * - 60: Mixed content
 * - 0: Clickbait (discard)
 */
export function scoreTrustSignals(video: VideoCandidate): number {
    if (video.hasClickbaitTitle) return 0; // Discard
    if (video.isEducationChannel) return 100;

    // Check for clickbait indicators
    const title = video.title;
    const hasExcessiveCaps = (title.match(/[A-Z]/g) || []).length / title.length > 0.5;
    const hasClickbaitWords = /shocking|amazing|you won't believe|secret|hack/i.test(title);

    if (hasExcessiveCaps || hasClickbaitWords) return 20;

    return 60; // Mixed content
}

// ============================================================================
// MAIN SCORING FUNCTION
// ============================================================================

/**
 * Calculate weighted score for a video candidate
 */
export function calculateVideoScore(
    video: VideoCandidate,
    context: ScoringContext,
    weights: ScoringWeights = DEFAULT_WEIGHTS
): number {
    // Calculate individual dimension scores
    const lessonMatch = scoreLessonMatch(video, context.lessonTitle);

    // Hard filter: Discard if lesson match too low
    if (lessonMatch < LESSON_MATCH_MINIMUM) return 0;

    const pedagogicalFit = scorePedagogicalFit(
        video,
        context.learnerProfile?.explanationPreference || undefined
    );

    const languageQuality = scoreLanguageQuality(video, context.preferredLanguage);

    // Hard filter: Discard if language mismatch
    if (languageQuality === 0) return 0;

    const levelAppropriateness = scoreLevelAppropriateness(
        video,
        context.learnerProfile?.startingLevel || undefined
    );

    const behavioralFit = scoreBehavioralFit(video, context.behavioralSignals);
    const structureClarity = scoreStructureClarity(video);
    const trustSignals = scoreTrustSignals(video);

    // Hard filter: Discard clickbait
    if (trustSignals === 0) return 0;

    // Calculate weighted sum
    const totalScore =
        weights.lessonMatch * lessonMatch +
        weights.pedagogicalFit * pedagogicalFit +
        weights.languageQuality * languageQuality +
        weights.levelAppropriateness * levelAppropriateness +
        weights.behavioralFit * behavioralFit +
        weights.structureClarity * structureClarity +
        weights.trustSignals * trustSignals;

    return Math.round(totalScore);
}

// ============================================================================
// BEHAVIORAL BIAS ADJUSTMENT
// ============================================================================

/**
 * Apply behavioral bias to scoring weights
 * 
 * NEVER changes: topic order, level, goals
 * ONLY influences: video depth, pacing, teaching style
 */
export function applyBehavioralBias(
    baseWeights: ScoringWeights,
    behavioralSignals?: BehavioralSignals
): ScoringWeights {
    if (!behavioralSignals || !behavioralSignals.message) {
        return baseWeights;
    }

    const adjustedWeights = { ...baseWeights };

    // Case A: Struggling - prefer slower, detailed videos
    if (behavioralSignals.struggling) {
        adjustedWeights.pedagogicalFit *= 1.20; // +20% weight
        adjustedWeights.structureClarity *= 1.20; // +20% weight
        adjustedWeights.behavioralFit *= 1.30; // +30% weight to detailed videos
    }

    // Case C: Skimming - prefer concise videos
    if (behavioralSignals.skimming) {
        adjustedWeights.pedagogicalFit *= 1.25; // +25% weight to concise
        adjustedWeights.behavioralFit *= 1.30; // +30% weight
    }

    // Normalize weights to sum to 1.0
    const sum = Object.values(adjustedWeights).reduce((a, b) => a + b, 0);
    Object.keys(adjustedWeights).forEach(key => {
        adjustedWeights[key as keyof ScoringWeights] /= sum;
    });

    return adjustedWeights;
}
