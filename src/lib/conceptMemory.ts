/**
 * Concept Memory - Silent Behavioral Tracking
 * 
 * Tracks learner behavior to enable adaptive AI without explicit feedback.
 * V1: Local storage only, rule-based signals (no ML)
 */

export interface ConceptInteraction {
    conceptId: string;
    timeSpentSeconds: number;
    openedLessons: number;
    regenerations: number;
}

export interface ConceptMemory {
    [conceptId: string]: ConceptInteraction;
}

export interface BehavioralSignals {
    struggling?: boolean;
    skimming?: boolean;
    comfortable?: boolean;
    message?: string;
}

// Storage key
const STORAGE_KEY = 'conceptMemory';

// Active timers for tracking
const activeTimers: Map<string, number> = new Map();

/**
 * Get concept memory from localStorage
 */
export function getConceptMemory(): ConceptMemory {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        return stored ? JSON.parse(stored) : {};
    } catch (error) {
        console.error('Failed to load concept memory:', error);
        return {};
    }
}

/**
 * Save concept memory to localStorage
 */
function saveConceptMemory(memory: ConceptMemory): void {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(memory));
    } catch (error) {
        console.error('Failed to save concept memory:', error);
    }
}

/**
 * Get or create concept interaction
 */
function getOrCreateInteraction(conceptId: string): ConceptInteraction {
    const memory = getConceptMemory();

    if (!memory[conceptId]) {
        memory[conceptId] = {
            conceptId,
            timeSpentSeconds: 0,
            openedLessons: 0,
            regenerations: 0
        };
        saveConceptMemory(memory);
    }

    return memory[conceptId];
}

/**
 * Start tracking time for a concept
 */
export function startTracking(conceptId: string): void {
    if (activeTimers.has(conceptId)) {
        console.warn(`Timer already active for concept: ${conceptId}`);
        return;
    }

    activeTimers.set(conceptId, Date.now());
}

/**
 * Stop tracking time for a concept and save duration
 */
export function stopTracking(conceptId: string): void {
    const startTime = activeTimers.get(conceptId);

    if (!startTime) {
        console.warn(`No active timer for concept: ${conceptId}`);
        return;
    }

    const duration = Math.floor((Date.now() - startTime) / 1000); // seconds
    activeTimers.delete(conceptId);

    const memory = getConceptMemory();
    const interaction = getOrCreateInteraction(conceptId);

    interaction.timeSpentSeconds += duration;
    memory[conceptId] = interaction;
    saveConceptMemory(memory);
}

/**
 * Increment regeneration count for a concept
 */
export function incrementRegeneration(conceptId: string): void {
    const memory = getConceptMemory();
    const interaction = getOrCreateInteraction(conceptId);

    interaction.regenerations += 1;
    memory[conceptId] = interaction;
    saveConceptMemory(memory);
}

/**
 * Increment opened lessons count for a concept
 */
export function incrementLessonOpen(conceptId: string): void {
    const memory = getConceptMemory();
    const interaction = getOrCreateInteraction(conceptId);

    interaction.openedLessons += 1;
    memory[conceptId] = interaction;
    saveConceptMemory(memory);
}

/**
 * Derive behavioral signals from concept interactions
 * V1: Simple rule-based logic (no ML)
 */
export function getBehavioralSignals(conceptId: string): BehavioralSignals {
    const interaction = getOrCreateInteraction(conceptId);
    const signals: BehavioralSignals = {};

    // Thresholds (can be tuned)
    const STRUGGLING_TIME_THRESHOLD = 1800; // 30 minutes
    const SKIMMING_TIME_THRESHOLD = 300; // 5 minutes
    const EXPECTED_LESSONS = 3; // Average lessons per topic

    // Rule: Struggling
    // High time spent + multiple regenerations = struggling
    if (interaction.timeSpentSeconds > STRUGGLING_TIME_THRESHOLD && interaction.regenerations > 0) {
        signals.struggling = true;
        signals.message = 'Learner struggled with previous concepts';
    }

    // Rule: Skimming
    // Low time spent + few lessons opened = skimming
    else if (
        interaction.timeSpentSeconds < SKIMMING_TIME_THRESHOLD &&
        interaction.openedLessons < EXPECTED_LESSONS
    ) {
        signals.skimming = true;
        signals.message = 'Learner appears to be skimming content';
    }

    // Rule: Comfortable
    // Moderate time + no regenerations = comfortable
    else if (
        interaction.timeSpentSeconds >= SKIMMING_TIME_THRESHOLD &&
        interaction.timeSpentSeconds <= STRUGGLING_TIME_THRESHOLD &&
        interaction.regenerations === 0
    ) {
        signals.comfortable = true;
        signals.message = 'Learner progressing comfortably';
    }

    return signals;
}

/**
 * Get aggregated behavioral signals across all concepts
 * Used for generating new roadmaps with adaptive pacing
 */
export function getAggregatedSignals(): BehavioralSignals {
    const memory = getConceptMemory();
    const conceptIds = Object.keys(memory);

    if (conceptIds.length === 0) {
        return {}; // No data yet
    }

    let strugglingCount = 0;
    let skimmingCount = 0;
    let comfortableCount = 0;

    conceptIds.forEach(conceptId => {
        const signals = getBehavioralSignals(conceptId);
        if (signals.struggling) strugglingCount++;
        if (signals.skimming) skimmingCount++;
        if (signals.comfortable) comfortableCount++;
    });

    const total = conceptIds.length;

    // Determine dominant pattern
    if (strugglingCount / total > 0.5) {
        return {
            struggling: true,
            message: 'Learner struggled with previous concepts'
        };
    } else if (skimmingCount / total > 0.5) {
        return {
            skimming: true,
            message: 'Learner appears to be skimming content'
        };
    } else if (comfortableCount / total > 0.5) {
        return {
            comfortable: true,
            message: 'Learner progressing comfortably'
        };
    }

    return {}; // Mixed signals, no clear pattern
}

/**
 * Clear all concept memory (for testing or reset)
 */
export function clearConceptMemory(): void {
    localStorage.removeItem(STORAGE_KEY);
    activeTimers.clear();
}
