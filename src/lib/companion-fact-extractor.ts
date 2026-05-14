/**
 * COMPANION FACT EXTRACTOR — Phase 3
 * ─────────────────────────────────────────────────────────────────
 * Automatically extracts personal facts from user messages and
 * stores them in useLoverStore's longTermMemory (addFact).
 *
 * Two modes:
 *  1. INSTANT: Regex-based patterns — zero latency, always runs.
 *  2. DEEP (async): AI-powered extraction — runs every N messages.
 *
 * Usage:
 *   import { extractFactsFromMessage, shouldRunDeepExtraction, deepExtractFacts } from './companion-fact-extractor';
 *   const facts = extractFactsFromMessage(userMessage);
 *   facts.forEach(({ key, value }) => addFact(key, value));
 */

import { generateWithFallback } from './ai-service';

// ─── Types ────────────────────────────────────────────────────────

export interface ExtractedFact {
    key: string;    // Normalized, human-readable label
    value: string;  // The extracted value
}

// ─── Instant Extraction (Regex) ──────────────────────────────────

/**
 * Pattern bank — each entry has a regex and a key generator.
 * Patterns are checked in order; first match per category wins.
 */
const INSTANT_PATTERNS: Array<{
    regex: RegExp;
    keyFn: (match: RegExpMatchArray) => string;
    valueFn: (match: RegExpMatchArray) => string;
}> = [
    // Name patterns
    {
        regex: /(?:(?:call|name) me|i(?:'m| am)) ([A-Z][a-z]{1,20})\b/i,
        keyFn: () => 'Preferred Name',
        valueFn: (m) => m[1].trim(),
    },
    // Goal patterns
    {
        regex: /(?:i want to|i'm trying to|my goal is to|i need to) (become|get|pass|crack|clear|score|finish|learn|build) ([^.!?]{5,60})/i,
        keyFn: () => 'Goal',
        valueFn: (m) => `${m[1]} ${m[2]}`.trim(),
    },
    // Exam target
    {
        regex: /(?:preparing for|studying for|appearing for|giving) ([\w\s]{3,30})\s*(?:exam|test|interview)?/i,
        keyFn: () => 'Target Exam',
        valueFn: (m) => m[1].trim(),
    },
    // Likes / favorites
    {
        regex: /(?:i love|i like|i enjoy|i prefer|i'm into) ([\w\s]{3,40})/i,
        keyFn: () => `Likes`,
        valueFn: (m) => m[1].trim(),
    },
    // Dislikes
    {
        regex: /(?:i hate|i dislike|i can't stand|i don't like) ([\w\s]{3,40})/i,
        keyFn: () => `Dislikes`,
        valueFn: (m) => m[1].trim(),
    },
    // Feeling / current state
    {
        regex: /(?:i(?:'m| am) feeling|i feel) (very |really |extremely |so )?(tired|stressed|anxious|great|happy|sad|burnout|overwhelmed|motivated|depressed|lonely|excited)[,.\s]/i,
        keyFn: () => 'Recent Emotion',
        valueFn: (m) => `${m[1] ?? ''}${m[2]}`.trim(),
    },
    // Occupation / study status
    {
        regex: /i(?:'m| am) (?:a |an )?(student|fresher|working professional|engineer|doctor|developer|designer|teacher|self[-\s]employed)[,.\s!]/i,
        keyFn: () => 'Occupation',
        valueFn: (m) => m[1].trim(),
    },
    // City / location
    {
        regex: /(?:i(?:'m| am) from|i live in|i stay in) ([\w\s]{3,25})[,.\s]/i,
        keyFn: () => 'Location',
        valueFn: (m) => m[1].trim(),
    },
    // Age
    {
        regex: /(?:i(?:'m| am)|i am) (\d{1,2}) (?:years? old|yr)/i,
        keyFn: () => 'Age',
        valueFn: (m) => `${m[1]} years old`,
    },
    // Sleep patterns
    {
        regex: /(?:i sleep|i go to sleep|i wake up|i get up) (?:at|around|by) ([\d:]+\s*(?:am|pm))/i,
        keyFn: (m) => m[0].toLowerCase().includes('wake') ? 'Wake Time' : 'Sleep Time',
        valueFn: (m) => m[1].trim(),
    },
    // Study schedule
    {
        regex: /(?:i study|i learn|i revise) (?:at|during|in the) (morning|afternoon|evening|night|[\d:]+\s*(?:am|pm))/i,
        keyFn: () => 'Study Time Preference',
        valueFn: (m) => m[1].trim(),
    },
    // Weaknesses
    {
        regex: /(?:i struggle with|i find|i'm weak (?:at|in)) ([\w\s]{3,40}) (?:hard|difficult|tough|confusing)/i,
        keyFn: () => 'Study Weakness',
        valueFn: (m) => m[1].trim(),
    },
    // Strengths
    {
        regex: /(?:i(?:'m| am) good at|i excel at|my strength is) ([\w\s]{3,40})/i,
        keyFn: () => 'Study Strength',
        valueFn: (m) => m[1].trim(),
    },
    // Degree / college
    {
        regex: /(?:i(?:'m| am) (?:studying|doing|pursuing)|my degree is)(?: a)? (b\.?tech|b\.?e|m\.?tech|bsc|bca|mca|mba|ba|b\.?com|graduation|post[-\s]graduation)(?:\s+in\s+([\w\s]{3,30}))?/i,
        keyFn: () => 'Degree',
        valueFn: (m) => `${m[1]}${m[2] ? ` in ${m[2]}` : ''}`.trim(),
    },
    // Deadline pressure
    {
        regex: /(?:my exam is|exam date is|test is) (?:on |in )?([\w\s,]{5,30})/i,
        keyFn: () => 'Exam Date',
        valueFn: (m) => m[1].trim(),
    },
    // Motivation note
    {
        regex: /(?:i want to|i'm doing this|i study because) ([\w\s']{5,60})/i,
        keyFn: () => 'Motivation',
        valueFn: (m) => m[1].trim(),
    },
];

/**
 * Fast, synchronous extraction using regex patterns.
 * Returns deduplicated list of facts found in the message.
 */
export function extractFactsFromMessage(message: string): ExtractedFact[] {
    const facts: ExtractedFact[] = [];
    const usedKeys = new Set<string>();

    for (const { regex, keyFn, valueFn } of INSTANT_PATTERNS) {
        const match = message.match(regex);
        if (match) {
            const key = keyFn(match);
            if (!usedKeys.has(key)) {
                const value = valueFn(match);
                if (value.length >= 2 && value.length <= 100) {
                    facts.push({ key, value });
                    usedKeys.add(key);
                }
            }
        }
    }

    return facts;
}

// ─── Deep Extraction (AI-powered) ────────────────────────────────

/** Run deep extraction every 5 user messages */
export const DEEP_EXTRACT_INTERVAL = 5;

/**
 * Determines if deep AI extraction should run now.
 * @param messageCount Total user messages sent so far.
 */
export function shouldRunDeepExtraction(messageCount: number): boolean {
    return messageCount > 0 && messageCount % DEEP_EXTRACT_INTERVAL === 0;
}

/**
 * Uses the AI to extract facts from the last N messages.
 * Returns a list of { key, value } pairs.
 * This is async — run fire-and-forget; don't block the chat.
 */
export async function deepExtractFacts(
    recentMessages: Array<{ role: string; content: string }>
): Promise<ExtractedFact[]> {
    const userMessages = recentMessages
        .filter(m => m.role === 'student' || m.role === 'user')
        .slice(-10)
        .map(m => m.content)
        .join('\n');

    if (!userMessages.trim()) return [];

    const prompt = `You are a silent memory assistant for an AI companion. 
Analyze the user's recent messages and extract ONLY factual personal details they've shared.

RULES:
- Extract ONLY explicitly stated facts (not inferences)
- Facts must be about the USER (not AI)
- Each fact must be useful for a long-term companion to remember
- Categories: name, goals, emotions, schedule, study habits, location, occupation, struggles, strengths, exam info, personal preferences
- Format: JSON array of {"key": "...", "value": "..."} pairs
- Max 5 facts per call
- If nothing new, return: []

USER MESSAGES:
${userMessages}

Respond ONLY with valid JSON array. No explanation. Example:
[{"key": "Preferred Name", "value": "Raj"}, {"key": "Goal", "value": "crack UPSC 2026"}]`;

    try {
        const raw = await generateWithFallback(prompt, { provider: 'groq' });
        // Extract JSON from response (model may add text around it)
        const jsonMatch = raw.match(/\[[\s\S]*\]/);
        if (!jsonMatch) return [];

        const parsed: Array<{ key: string; value: string }> = JSON.parse(jsonMatch[0]);
        return parsed.filter(f =>
            typeof f.key === 'string' &&
            typeof f.value === 'string' &&
            f.key.length > 0 &&
            f.value.length > 0 &&
            f.value.length < 200
        );
    } catch {
        return []; // Silent fail — memory is non-critical
    }
}
