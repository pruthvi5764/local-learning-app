// Adaptive Notes Service
// Generate personalized, adaptive learning notes

import { generateAIResponse } from './ai-service';
import type { LearnerProfile } from '../types';

export interface AdaptiveNotes {
    topic: string;
    content: string;
    format: 'markdown' | 'outline' | 'mindmap' | 'flashcards';
    sections: NoteSection[];
    interactiveElements: InteractiveElement[];
    difficulty: 'beginner' | 'intermediate' | 'advanced';
    estimatedReadTime: number; // minutes
}

export interface NoteSection {
    title: string;
    content: string;
    type: 'explanation' | 'example' | 'practice' | 'summary';
    importance: 'high' | 'medium' | 'low';
}

export interface InteractiveElement {
    type: 'question' | 'quiz' | 'exercise' | 'diagram';
    content: string;
    answer?: string;
    explanation?: string;
}

/**
 * Generate adaptive notes for a topic
 */
export async function generateAdaptiveNotes(
    topic: string,
    profile: LearnerProfile,
    context?: string
): Promise<AdaptiveNotes> {
    const prompt = buildNotesPrompt(topic, profile, context);

    try {
        const response = await generateAIResponse(prompt);
        return parseNotesResponse(response, topic, profile);
    } catch (error) {
        console.error('Adaptive notes generation failed:', error);
        return generateFallbackNotes(topic, profile);
    }
}

/**
 * Enhance existing notes based on mistakes
 */
export async function enhanceNotesForMistakes(
    originalNotes: AdaptiveNotes,
    mistakes: string[]
): Promise<AdaptiveNotes> {
    const prompt = `Enhance these learning notes by adding explanations for common mistakes:

Original Topic: ${originalNotes.topic}

Common Mistakes:
${mistakes.map((m, i) => `${i + 1}. ${m}`).join('\n')}

Add:
1. Detailed explanations for why these mistakes happen
2. How to avoid them
3. Additional examples focusing on these areas
4. Practice problems targeting these mistakes

Maintain the original structure but expand on weak areas.

Enhanced notes in markdown format:`;

    try {
        const response = await generateAIResponse(prompt);
        return {
            ...originalNotes,
            content: response,
            sections: [
                ...originalNotes.sections,
                {
                    title: 'Common Mistakes & How to Avoid Them',
                    content: response,
                    type: 'explanation',
                    importance: 'high'
                }
            ]
        };
    } catch (error) {
        console.error('Notes enhancement failed:', error);
        return originalNotes;
    }
}

/**
 * Generate notes in different formats
 */
export async function convertNotesFormat(
    notes: AdaptiveNotes,
    targetFormat: 'markdown' | 'outline' | 'mindmap' | 'flashcards'
): Promise<string> {
    const prompt = `Convert these learning notes to ${targetFormat} format:

Topic: ${notes.topic}
Content:
${notes.content}

Requirements for ${targetFormat}:
${getFormatRequirements(targetFormat)}

Converted notes:`;

    try {
        return await generateAIResponse(prompt);
    } catch (error) {
        console.error('Format conversion failed:', error);
        return notes.content;
    }
}

/**
 * Generate flashcards from notes
 */
export async function generateFlashcards(
    notes: AdaptiveNotes,
    count: number = 10
): Promise<{ question: string; answer: string }[]> {
    const prompt = `Create ${count} flashcards from these notes:

${notes.content}

Each flashcard should:
- Test understanding, not just recall
- Be clear and concise
- Have a specific, accurate answer

Return as JSON array:
[
  {"question": "Q1", "answer": "A1"},
  {"question": "Q2", "answer": "A2"}
]

JSON Response:`;

    try {
        const response = await generateAIResponse(prompt);
        const jsonMatch = response.match(/\[[\s\S]*\]/);

        if (jsonMatch) {
            return JSON.parse(jsonMatch[0]);
        }

        throw new Error('Invalid response format');
    } catch (error) {
        console.error('Flashcard generation failed:', error);
        return [];
    }
}

/**
 * Add interactive elements to notes
 */
export async function addInteractiveElements(
    notes: AdaptiveNotes
): Promise<InteractiveElement[]> {
    const prompt = `Add 5 interactive elements to these notes:

${notes.content}

Create a mix of:
- Self-check questions
- Quick quizzes
- Practice exercises
- Concept diagrams

Return as JSON array:
[
  {
    "type": "question|quiz|exercise|diagram",
    "content": "Element content",
    "answer": "Answer if applicable",
    "explanation": "Explanation"
  }
]

JSON Response:`;

    try {
        const response = await generateAIResponse(prompt);
        const jsonMatch = response.match(/\[[\s\S]*\]/);

        if (jsonMatch) {
            return JSON.parse(jsonMatch[0]);
        }

        throw new Error('Invalid response format');
    } catch (error) {
        console.error('Interactive elements generation failed:', error);
        return [];
    }
}

/**
 * Simplify notes for struggling students
 */
export async function simplifyNotes(
    notes: AdaptiveNotes,
    targetLevel: 'beginner' | 'intermediate'
): Promise<string> {
    const prompt = `Simplify these notes for a ${targetLevel} student:

${notes.content}

Requirements:
- Use simpler language
- Break down complex concepts
- Add more examples
- Use analogies and metaphors
- Shorter sentences
- Clear structure

Simplified notes:`;

    try {
        return await generateAIResponse(prompt);
    } catch (error) {
        console.error('Notes simplification failed:', error);
        return notes.content;
    }
}

// Helper Functions

function buildNotesPrompt(
    topic: string,
    profile: LearnerProfile,
    context?: string
): string {
    return `Generate comprehensive, adaptive learning notes for: "${topic}"

Student Profile:
- Level: ${profile.level}
- Learning Style: ${profile.learningStyle}
- Weak Areas: ${profile.weakAreas.join(', ') || 'None specified'}
- Strengths: ${profile.strengths.join(', ') || 'None specified'}
- Pace: ${profile.pace}

${context ? `Context: ${context}` : ''}

Create notes that:
1. Match the student's level (${profile.level})
2. Emphasize ${profile.learningStyle} learning
3. Provide extra detail on weak areas
4. Include multiple examples
5. Have clear structure and headings
6. Include practice questions
7. Use diagrams/visuals for ${profile.learningStyle === 'visual' ? 'visual learners' : 'clarity'}

Structure:
# ${topic}

## Introduction
[Brief overview]

## Core Concepts
[Main concepts with explanations]

## Examples
[2-3 detailed examples]

## Common Mistakes
[What to avoid]

## Practice Questions
[3-5 questions]

## Summary
[Key takeaways]

Write in markdown format. Be clear, engaging, and educational.

Notes:`;
}

function parseNotesResponse(
    response: string,
    topic: string,
    profile: LearnerProfile
): AdaptiveNotes {
    // Extract sections
    const sections: NoteSection[] = [];
    const sectionRegex = /##\s+(.+?)\n([\s\S]+?)(?=##|$)/g;
    let match;

    while ((match = sectionRegex.exec(response)) !== null) {
        sections.push({
            title: match[1].trim(),
            content: match[2].trim(),
            type: determineSectionType(match[1]),
            importance: 'medium'
        });
    }

    // Estimate read time (200 words per minute)
    const wordCount = response.split(/\s+/).length;
    const estimatedReadTime = Math.ceil(wordCount / 200);

    return {
        topic,
        content: response,
        format: 'markdown',
        sections,
        interactiveElements: [],
        difficulty: profile.level,
        estimatedReadTime
    };
}

function determineSectionType(title: string): NoteSection['type'] {
    const lowerTitle = title.toLowerCase();

    if (lowerTitle.includes('example')) return 'example';
    if (lowerTitle.includes('practice') || lowerTitle.includes('question')) return 'practice';
    if (lowerTitle.includes('summary') || lowerTitle.includes('takeaway')) return 'summary';

    return 'explanation';
}

function getFormatRequirements(format: string): string {
    const requirements = {
        markdown: '- Use markdown syntax\n- Clear headings\n- Bullet points\n- Code blocks if needed',
        outline: '- Hierarchical structure\n- Roman numerals for main points\n- Letters for sub-points\n- Numbers for details',
        mindmap: '- Central concept\n- Main branches\n- Sub-branches\n- Use indentation\n- Show relationships',
        flashcards: '- Question on front\n- Answer on back\n- One concept per card\n- Clear and concise'
    };

    return requirements[format as keyof typeof requirements] || requirements.markdown;
}

function generateFallbackNotes(topic: string, profile: LearnerProfile): AdaptiveNotes {
    const content = `# ${topic}

## Introduction
This topic covers the fundamental concepts of ${topic}.

## Core Concepts
- Key concept 1
- Key concept 2
- Key concept 3

## Examples
Example 1: [Detailed example]
Example 2: [Another example]

## Practice Questions
1. What is ${topic}?
2. How does it work?
3. Why is it important?

## Summary
${topic} is an important concept that...`;

    return {
        topic,
        content,
        format: 'markdown',
        sections: [],
        interactiveElements: [],
        difficulty: profile.level,
        estimatedReadTime: 5
    };
}
