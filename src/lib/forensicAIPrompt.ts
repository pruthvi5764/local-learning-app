// Step 2C: Forensic AI Prompt
// AI acts as parser/counter/recognizer ONLY - NOT educator/planner/strategist

import type { ObservedSyllabusStructure } from '@/types/examTypes';

// ============================================================================
// FORBIDDEN LANGUAGE (AUTO-REJECT IF FOUND)
// ============================================================================

export const FORBIDDEN_WORDS = [
    'should',
    'recommend',
    'priority',
    'important',
    'focus',
    'strategy',
    'study',
    'prepare',
    'must',
    'need to',
    'essential',
    'critical',
    'key',
    'crucial',
    'vital',
    'master',
    'learn',
    'practice',
    'revise'
];

// ============================================================================
// SCHEMA DEFINITIONS (INJECTED INTO PROMPT)
// ============================================================================

const SYLLABUS_STRUCTURE_SCHEMA = `{
  "structureType": "observed-from-text",
  "authority": "user-provided",
  "subjects": [
    {
      "name": "string (exact text from source)",
      "topics": [
        {
          "name": "string (exact text from source)",
          "subtopics": ["string (exact text from source)"],
          "sourceConfidence": "number 0-1 (how clear the extraction was)"
        }
      ]
    }
  ]
}`;

// ============================================================================
// FORENSIC AI PROMPT BUILDER
// ============================================================================

/**
 * Build forensic analysis prompt for syllabus structure extraction
 * STRICT RULES: JSON-only, no advice, no priorities, descriptive only
 */
export function buildSyllabusExtractionPrompt(syllabusText: string): string {
    return `# ROLE DECLARATION
You are a forensic exam analyst.
You do NOT teach. You do NOT advise. You do NOT plan.
You are a text extraction engine ONLY.

# SCOPE LOCK
You must ONLY extract what is EXPLICITLY present in the provided text.
- Extract exact headings and topic names
- Preserve original wording (no paraphrasing)
- Only trim whitespace and normalize casing
- NO synonym merging
- NO bracket removal
- NO abbreviation expansion
- NO topic inference

# FORBIDDEN ACTIONS
You are STRICTLY FORBIDDEN from:
- Using modal verbs (should, must, recommend)
- Using comparative adjectives (important, key, critical)
- Suggesting priorities or rankings
- Providing study advice
- Making forward-looking statements
- Adding explanatory text
- Including markdown formatting
- Adding comments or notes

FORBIDDEN WORDS (auto-reject if found):
${FORBIDDEN_WORDS.join(', ')}

# REQUIRED BEHAVIOR
- If unsure → leave field empty + note in assumptions
- If ambiguous → list in unknowns
- If weak signal → mark sourceConfidence low
- If no data → return empty arrays (valid)
- If fabrication needed → STOP and return partial data

# OUTPUT SCHEMA
Return ONLY this JSON structure. Any deviation is INVALID:

${SYLLABUS_STRUCTURE_SCHEMA}

# INPUT PAYLOAD
Syllabus Text:
"""
${syllabusText}
"""

# STOP INSTRUCTION
Return the JSON object and STOP.
NO explanations. NO markdown. NO additional text.`;
}

/**
 * Build forensic analysis prompt for question parsing
 */
export function buildQuestionParsingPrompt(paperText: string, paperId: string): string {
    return `# ROLE DECLARATION
You are a forensic exam analyst.
You do NOT teach. You do NOT advise. You do NOT plan.
You are a question parser ONLY.

# SCOPE LOCK
Extract individual questions from the provided exam paper text.
- Identify question numbers
- Extract question text verbatim
- Detect explicit subject/topic mentions ONLY
- Identify structural patterns (has options, numerical, diagrams, multi-step)
- NO inference about difficulty
- NO inference about importance
- NO inference about topic if not explicitly mentioned

# FORBIDDEN ACTIONS
You are STRICTLY FORBIDDEN from:
- Rating question difficulty
- Suggesting which questions are "important"
- Providing solving strategies
- Explaining concepts
- Making recommendations

FORBIDDEN WORDS (auto-reject if found):
${FORBIDDEN_WORDS.join(', ')}

# REQUIRED BEHAVIOR
- If question number unclear → use position index
- If topic not mentioned → leave topicMentions empty
- If pattern uncertain → mark parsingConfidence low
- Preserve exact question text

# OUTPUT SCHEMA
Return ONLY this JSON array:

[
  {
    "id": "string (unique ID)",
    "paperId": "${paperId}",
    "questionNumber": "number",
    "text": "string (exact question text)",
    "subjectMention": "string or null (only if explicitly stated)",
    "topicMentions": ["string (only if explicitly mentioned)"],
    "patterns": {
      "length": "number (character count)",
      "hasOptions": "boolean",
      "hasNumerical": "boolean",
      "hasDiagram": "boolean (if mentions 'figure', 'diagram', etc.)",
      "isMultiStep": "boolean (if multiple parts like a, b, c)"
    },
    "parsingConfidence": "number 0-1"
  }
]

# INPUT PAYLOAD
Paper ID: ${paperId}
Paper Text:
"""
${paperText}
"""

# STOP INSTRUCTION
Return the JSON array and STOP.
NO explanations. NO markdown. NO additional text.`;
}

/**
 * Build forensic analysis prompt for pattern detection
 */
export function buildPatternDetectionPrompt(questions: string): string {
    return `# ROLE DECLARATION
You are a forensic exam analyst.
You do NOT teach. You do NOT advise. You do NOT plan.
You are a pattern recognizer ONLY.

# SCOPE LOCK
Identify DESCRIPTIVE patterns in question structures.
- Question length distribution
- Option similarity patterns
- Multi-step phrasing patterns
- Diagram mention frequency
- Numerical vs conceptual balance

# FORBIDDEN ACTIONS
You are STRICTLY FORBIDDEN from:
- Suggesting how to prepare for these patterns
- Ranking patterns by importance
- Providing solving strategies
- Making recommendations

FORBIDDEN WORDS (auto-reject if found):
${FORBIDDEN_WORDS.join(', ')}

# REQUIRED BEHAVIOR
- Patterns must be DESCRIPTIVE only
- Frequency counts, not importance
- Observable facts, not advice

# OUTPUT SCHEMA
Return ONLY this JSON array:

[
  {
    "patternType": "string (descriptive label)",
    "frequency": "number (count of occurrences)",
    "examples": ["string (question IDs showing this pattern)"]
  }
]

# INPUT PAYLOAD
Questions (JSON):
${questions}

# STOP INSTRUCTION
Return the JSON array and STOP.
NO explanations. NO markdown. NO additional text.`;
}

// ============================================================================
// VALIDATION PIPELINE
// ============================================================================

/**
 * Validate AI output against schema and forbidden language
 */
export function validateAIOutput(
    output: string,
    expectedType: 'syllabus' | 'questions' | 'patterns'
): { valid: boolean; errors: string[]; data?: any } {
    const errors: string[] = [];

    // Step 1: Check for forbidden language
    const lowerOutput = output.toLowerCase();
    const foundForbidden = FORBIDDEN_WORDS.filter(word =>
        lowerOutput.includes(word.toLowerCase())
    );

    if (foundForbidden.length > 0) {
        errors.push(`Forbidden language detected: ${foundForbidden.join(', ')}`);
        return { valid: false, errors };
    }

    // Step 2: Parse JSON
    let parsed: any;
    try {
        // Remove markdown code blocks if present (shouldn't be there but handle it)
        const cleaned = output.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        parsed = JSON.parse(cleaned);
    } catch (e) {
        errors.push('Invalid JSON format');
        return { valid: false, errors };
    }

    // Step 3: Schema validation
    if (expectedType === 'syllabus') {
        if (!parsed.structureType || parsed.structureType !== 'observed-from-text') {
            errors.push('Missing or invalid structureType');
        }
        if (!parsed.authority || parsed.authority !== 'user-provided') {
            errors.push('Missing or invalid authority');
        }
        if (!Array.isArray(parsed.subjects)) {
            errors.push('subjects must be an array');
        }
    } else if (expectedType === 'questions') {
        if (!Array.isArray(parsed)) {
            errors.push('Questions must be an array');
        }
    } else if (expectedType === 'patterns') {
        if (!Array.isArray(parsed)) {
            errors.push('Patterns must be an array');
        }
    }

    // Step 4: Confidence sanity check
    if (expectedType === 'syllabus' && parsed.subjects) {
        parsed.subjects.forEach((subject: any, idx: number) => {
            if (subject.topics) {
                subject.topics.forEach((topic: any, topicIdx: number) => {
                    if (topic.sourceConfidence > 0.9 && (!topic.name || topic.name.length < 3)) {
                        errors.push(`Subject ${idx} topic ${topicIdx}: High confidence with minimal data`);
                    }
                });
            }
        });
    }

    if (errors.length > 0) {
        return { valid: false, errors };
    }

    return { valid: true, errors: [], data: parsed };
}

/**
 * Safe AI call wrapper with validation
 */
export async function callForensicAI(
    prompt: string,
    expectedType: 'syllabus' | 'questions' | 'patterns',
    aiFunction: (prompt: string) => Promise<string>
): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
        // Call AI
        const rawOutput = await aiFunction(prompt);

        // Validate output
        const validation = validateAIOutput(rawOutput, expectedType);

        if (!validation.valid) {
            return {
                success: false,
                error: `AI output validation failed: ${validation.errors.join(', ')}`
            };
        }

        return {
            success: true,
            data: validation.data
        };
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown AI error'
        };
    }
}
