import type {
    ExamTruth,
    ConceptMemory,
    MemoryState,
    ConfidenceTrend,
    ResurfacingMode,
    ResurfacingCandidate,
    BehavioralState,
    PreparationPhase,
    MemoryStore
} from '../types/examTypes';

// ============================================================================
// STEP 5: RETENTION & REVISION LOOP - CORE LOGIC
// ============================================================================

/**
 * STEP 5.1: Daily Memory Scan (LIGHTWEIGHT)
 * Scans concepts and identifies 1-2 candidates for resurfacing
 */
export function performDailyMemoryScan(exam: ExamTruth): ResurfacingCandidate[] {
    if (!exam.memoryStore) {
        return []; // No memory tracking yet
    }

    const today = new Date();
    const concepts = exam.memoryStore.concepts;

    // Compute memory state for each concept
    const conceptsWithState = concepts.map(concept => ({
        ...concept,
        memoryState: computeMemoryState(concept, today)
    }));

    // Filter to fading or fragile concepts
    const candidates = conceptsWithState.filter(c =>
        c.memoryState === 'fading' || c.memoryState === 'fragile'
    );

    // Sort by priority (fragile first, then by last seen)
    candidates.sort((a, b) => {
        if (a.memoryState === 'fragile' && b.memoryState !== 'fragile') return -1;
        if (a.memoryState !== 'fragile' && b.memoryState === 'fragile') return 1;

        // Then by last seen (older first)
        return new Date(a.lastSeenAt).getTime() - new Date(b.lastSeenAt).getTime();
    });

    // Cap to 1-2 concepts maximum
    const selected = candidates.slice(0, 2);

    // Convert to resurfacing candidates with mode
    return selected.map((concept, index) => ({
        concept,
        mode: selectResurfacingMode(concept),
        priority: index + 1 // 1 = highest
    }));
}

/**
 * Compute Memory State (INTERNAL ONLY)
 * Probabilistic classification based on signals
 */
function computeMemoryState(concept: ConceptMemory, today: Date): MemoryState {
    const daysSinceLastSeen = Math.floor(
        (today.getTime() - new Date(concept.lastSeenAt).getTime()) / (1000 * 60 * 60 * 24)
    );

    // Fresh: Recently learned (< 2 days)
    if (daysSinceLastSeen < 2) {
        return 'fresh';
    }

    // Fragile: High decay risk
    if (daysSinceLastSeen > 7 && concept.retrievalSuccessRate < 0.5) {
        return 'fragile';
    }

    if (daysSinceLastSeen > 14) {
        return 'fragile';
    }

    // Fading: Needs gentle resurfacing
    if (daysSinceLastSeen > 4 && concept.confidenceTrend === 'down') {
        return 'fading';
    }

    if (daysSinceLastSeen > 5 && concept.retrievalSuccessRate < 0.7) {
        return 'fading';
    }

    // Stable: Reinforced, low decay risk
    return 'stable';
}

/**
 * STEP 5.4: Resurfacing Mode Selection (INTERNAL ONLY)
 * Choose how to re-expose the concept
 */
function selectResurfacingMode(concept: ConceptMemory): ResurfacingMode {
    // Fragile concepts → passive recall (gentlest)
    if (concept.retrievalSuccessRate < 0.4) {
        return 'passive-recall';
    }

    // Low confidence → active recall (low pressure)
    if (concept.retrievalSuccessRate < 0.7) {
        return 'active-recall';
    }

    // Higher confidence → applied recall (if comfortable)
    return 'applied-recall';
}

// ============================================================================
// STEP 5.2: PHASE COMPATIBILITY FILTER
// ============================================================================

/**
 * Check if concept aligns with current phase intent
 * Returns true if concept should be resurfaced
 */
export function isPhaseCompatible(
    conceptId: string,
    currentPhase: PreparationPhase,
    exam: ExamTruth
): boolean {
    // Foundational concepts are always allowed
    const isFoundational = checkIfFoundational(conceptId, exam);
    if (isFoundational) {
        return true;
    }

    // Phase-specific compatibility
    switch (currentPhase.phaseNumber) {
        case 1: // Foundation
            // All concepts allowed (building phase)
            return true;

        case 2: // Depth & Application
            // Prefer application-related concepts
            return true;

        case 3: // Focus Rebalancing
            // All concepts allowed (rebalancing phase)
            return true;

        case 4: // Practice & Accuracy
            // Prefer practice-related concepts
            return true;

        case 5: // Revision & Strategy
            // All concepts allowed (revision phase)
            return true;

        default:
            return true;
    }
}

/**
 * Check if concept is foundational (always allowed)
 */
function checkIfFoundational(conceptId: string, exam: ExamTruth): boolean {
    const allTopics = exam.syllabus.subjects.flatMap(s => s.topics);
    const topic = allTopics.find(t => t.id === conceptId);

    // 1. Explicit markers or keywords in name
    if (topic) {
        const lowerName = topic.name.toLowerCase();
        const foundationKeywords = ['introduction', 'basic', 'fundamental', 'foundation', 'preliminary', 'concept'];
        if (foundationKeywords.some(kw => lowerName.includes(kw))) {
            return true;
        }
    }

    // 2. Position heuristic: first 25% of syllabus are usually foundational
    const conceptIndex = allTopics.findIndex(t => t.id === conceptId);
    if (conceptIndex === -1) return false;

    return conceptIndex < Math.max(3, allTopics.length * 0.25);
}

// ============================================================================
// STEP 5.3: FATIGUE GATE
// ============================================================================

/**
 * Filter resurfacing candidates based on fatigue state
 * Fatigue always wins
 */
export function applyFatigueGate(
    candidates: ResurfacingCandidate[],
    behavioralState: BehavioralState
): ResurfacingCandidate[] {
    switch (behavioralState) {
        case 'fatigued':
            // Only passive recall or skip entirely
            const passiveCandidates = candidates.filter(c => c.mode === 'passive-recall');
            return passiveCandidates.slice(0, 1); // Max 1 concept

        case 'struggling':
            // Only passive or active recall, no applied
            return candidates
                .filter(c => c.mode !== 'applied-recall')
                .slice(0, 1); // Max 1 concept

        case 'comfortable':
            // Gentle recall, max 2 concepts
            return candidates.slice(0, 2);

        case 'excelling':
            // Optional reinforcement, max 2 concepts
            return candidates.slice(0, 2).map(c => ({
                ...c,
                // Make it optional for excelling state
                mode: c.mode
            }));

        default:
            return candidates.slice(0, 2);
    }
}

// ============================================================================
// STEP 5.5: INTEGRATION INTO STEP 4
// ============================================================================

/**
 * Generate revision prompt text for embedding in tasks
 * NO "Revision Task" label - embedded in descriptions
 */
export function generateRevisionPrompt(
    candidate: ResurfacingCandidate,
    behavioralState: BehavioralState
): string {
    const conceptName = candidate.concept.conceptName;

    switch (candidate.mode) {
        case 'passive-recall':
            return `Before starting, pause and recall: ${conceptName}`;

        case 'active-recall':
            if (behavioralState === 'fatigued') {
                return `Optional: Quick recall of ${conceptName}`;
            }
            return `Start with a quick recall: ${conceptName}`;

        case 'applied-recall':
            if (behavioralState === 'excelling') {
                return `Optional: Apply ${conceptName} to a quick problem`;
            }
            return `Apply ${conceptName} in a short exercise`;

        default:
            return `Review ${conceptName} briefly`;
    }
}

// ============================================================================
// SIGNAL UPDATES (SILENT)
// ============================================================================

/**
 * Update memory signal after resurfacing
 * Called silently, no feedback to student
 */
export function updateMemorySignal(
    concept: ConceptMemory,
    wasSuccessful: boolean
): ConceptMemory {
    const today = new Date();

    // Update temporal signals
    const updatedConcept: ConceptMemory = {
        ...concept,
        lastSeenAt: today,
        exposureCount: concept.exposureCount + 1
    };

    // Update retrieval success rate (moving average)
    const alpha = 0.3; // Weight for new observation
    updatedConcept.retrievalSuccessRate =
        alpha * (wasSuccessful ? 1.0 : 0.0) +
        (1 - alpha) * concept.retrievalSuccessRate;

    // Update confidence trend
    if (wasSuccessful && updatedConcept.retrievalSuccessRate > concept.retrievalSuccessRate) {
        updatedConcept.confidenceTrend = 'up';
    } else if (!wasSuccessful && updatedConcept.retrievalSuccessRate < concept.retrievalSuccessRate) {
        updatedConcept.confidenceTrend = 'down';
    } else {
        updatedConcept.confidenceTrend = 'flat';
    }

    return updatedConcept;
}

/**
 * Initialize concept memory (first exposure)
 */
export function initializeConceptMemory(
    conceptId: string,
    conceptName: string
): ConceptMemory {
    return {
        conceptId,
        conceptName,
        lastSeenAt: new Date(),
        exposureCount: 1,
        confidenceTrend: 'flat',
        retrievalSuccessRate: 0.5 // Neutral start
    };
}

// ============================================================================
// LOAD PROTECTION (CRITICAL)
// ============================================================================

/**
 * Check if revision can fit inside existing envelope
 * Returns true if safe to add
 */
export function canFitRevision(
    currentTaskCount: number,
    estimatedTotalMinutes: number,
    upperBound: number
): boolean {
    // Never exceed 5 tasks
    if (currentTaskCount >= 5) {
        return false;
    }

    // Never exceed time envelope
    // Revision adds ~10-15 minutes
    if (estimatedTotalMinutes + 15 > upperBound) {
        return false;
    }

    return true;
}

/**
 * Remove revision if fatigue detected
 * Revision is first to be removed under pressure
 */
export function shouldRemoveRevision(behavioralState: BehavioralState): boolean {
    return behavioralState === 'fatigued';
}
/**
 * STEP 5.6: Bulk Initialize Memory Store
 * Creates a ConceptMemory for every topic in the syllabus
 */
export function initializeMemoryFromSyllabus(exam: ExamTruth): MemoryStore {
    const concepts: ConceptMemory[] = [];

    exam.syllabus.subjects.forEach(subject => {
        subject.topics.forEach(topic => {
            // First treat subject-topic as a concept
            concepts.push(initializeConceptMemory(topic.id, `${subject.name}: ${topic.name}`));

            // Then add subtopics if they exist as separate concepts
            topic.subtopics.forEach(subtopic => {
                concepts.push(initializeConceptMemory(
                    `${topic.id}-${subtopic.name.replace(/\s+/g, '-').toLowerCase()}`,
                    `${topic.name} > ${subtopic.name}`
                ));
            });
        });
    });

    return {
        concepts,
        lastScanAt: new Date()
    };
}

/**
 * Sync Syllabus Structure from Analysis
 * Updates the exam's internal syllabus with topics extracted from AI
 */
export function syncSyllabusFromAnalysis(exam: ExamTruth): ExamTruth {
    if (!exam.analysisReport) return exam;

    const subjects = exam.analysisReport.observedStructure.subjects.map(subj => ({
        id: `subj-${subj.name.toLowerCase().replace(/\s+/g, '-')}`,
        name: subj.name,
        topics: subj.topics.map(topic => ({
            id: `topic-${topic.name.toLowerCase().replace(/\s+/g, '-')}`,
            subjectId: `subj-${subj.name.toLowerCase().replace(/\s+/g, '-')}`,
            name: topic.name,
            subtopics: topic.subtopics.map(st => ({
                id: `st-${st.toLowerCase().replace(/\s+/g, '-')}`,
                topicId: `topic-${topic.name.toLowerCase().replace(/\s+/g, '-')}`,
                name: st,
                depth: 'understand' as const
            }))
        }))
    }));

    const totalTopics = subjects.reduce((sum, s) => sum + s.topics.length, 0);
    const totalSubtopics = subjects.reduce((sum, s) => sum + s.topics.reduce((ss, t) => ss + t.subtopics.length, 0), 0);

    return {
        ...exam,
        syllabus: {
            subjects,
            totalTopics,
            totalSubtopics
        }
    };
}
