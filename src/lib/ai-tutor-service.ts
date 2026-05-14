// AI Tutor Service
// Core service for AI teaching, doubt resolution, and concept explanation

import { generateAIResponse } from './ai-service';

export interface TutorContext {
    examId: string;
    currentPhase?: string;
    currentTopic?: string;
    recentConcepts: string[];
    strugglingAreas: string[];
    studentLevel: 'beginner' | 'intermediate' | 'advanced';
    learningStyle?: 'visual' | 'auditory' | 'kinesthetic' | 'reading';
    companionContext?: string; // Information about the active companion (Name, Stage)
    videoTranscript?: string; // Full transcript of the video being watched
}

export interface ConceptExplanation {
    concept: string;
    explanation: string;
    examples: string[];
    analogies?: string[];
    visualAids?: string[];
    practiceQuestions?: string[];
    relatedConcepts?: string[];
    difficulty: 'easy' | 'medium' | 'hard';
}

export interface DoubtResolution {
    question: string;
    answer: string;
    explanation: string;
    examples?: string[];
    followUpQuestions?: string[];
    relatedTopics?: string[];
    confidence: number; // 0-1
}

export interface TeachingSession {
    concept: string;
    teachingMode: 'socratic' | 'direct' | 'practice';
    interactions: Interaction[];
    masteryLevel: number; // 0-100
    timeSpent: number; // minutes
}

export interface Interaction {
    type: 'question' | 'answer' | 'hint' | 'explanation' | 'practice';
    content: string;
    timestamp: Date;
    helpful?: boolean;
}

/**
 * Teach a concept using AI
 */
export async function teachConcept(
    concept: string,
    context: TutorContext,
    teachingMode: 'socratic' | 'direct' | 'practice' = 'direct'
): Promise<ConceptExplanation> {
    const prompt = buildTeachingPrompt(concept, context, teachingMode);

    try {
        const response = await generateAIResponse(prompt);
        return parseConceptExplanation(response, concept);
    } catch (error) {
        console.error('Concept teaching failed:', error);
        throw new Error('Failed to teach concept. Please try again.');
    }
}

/**
 * Resolve a student's doubt
 */
export async function resolveDoubt(
    question: string,
    context: TutorContext,
    previousAttempts: string[] = []
): Promise<DoubtResolution> {
    const prompt = buildDoubtResolutionPrompt(question, context, previousAttempts);

    try {
        const response = await generateAIResponse(prompt);
        return parseDoubtResolution(response, question);
    } catch (error) {
        console.error('Doubt resolution failed:', error);
        throw new Error('Failed to resolve doubt. Please try again.');
    }
}

/**
 * Continue a teaching conversation
 */
export async function continueTeaching(
    concept: string,
    studentResponse: string,
    context: TutorContext,
    previousInteractions: Interaction[]
): Promise<string> {
    const prompt = `You are an expert AI tutor teaching "${concept}" to a student.

Student Level: ${context.studentLevel}
Learning Style: ${context.learningStyle || 'adaptive'}

Previous Conversation:
${previousInteractions.map(i => `${i.type}: ${i.content}`).join('\n')}

Student's Latest Response: "${studentResponse}"

Based on the student's response:
1. Assess their understanding
2. Provide appropriate feedback
3. Ask a follow-up question OR provide next explanation
4. Keep the conversation engaging and supportive

Your response (be conversational and encouraging):`;

    try {
        return await generateAIResponse(prompt);
    } catch (error) {
        console.error('Teaching continuation failed:', error);
        return "I'm having trouble processing that. Could you rephrase your question?";
    }
}

/**
 * Generate practice questions for a concept
 */
export async function generatePracticeQuestions(
    concept: string,
    difficulty: 'easy' | 'medium' | 'hard',
    count: number = 3
): Promise<string[]> {
    const prompt = `Generate ${count} ${difficulty} practice questions for the concept: "${concept}"

Requirements:
- Questions should test understanding, not just recall
- Include a mix of types (MCQ, short answer, problem-solving)
- Progressively increase difficulty within the set
- Make questions realistic and exam-relevant

Return ONLY the questions, numbered 1-${count}.`;

    try {
        const response = await generateAIResponse(prompt);
        return response.split('\n').filter(line => line.trim().match(/^\d+\./));
    } catch (error) {
        console.error('Practice question generation failed:', error);
        return [];
    }
}

/**
 * Explain a solution step-by-step
 */
export async function explainSolution(
    problem: string,
    studentAttempt?: string
): Promise<string> {
    const prompt = `Explain the solution to this problem step-by-step:

Problem: ${problem}

${studentAttempt ? `Student's Attempt: ${studentAttempt}\n\nFirst, identify if the attempt is correct. If not, explain the mistake gently.` : ''}

Provide:
1. Step-by-step solution
2. Explanation for each step
3. Key concepts used
4. Common mistakes to avoid

Be clear, encouraging, and educational.`;

    try {
        return await generateAIResponse(prompt);
    } catch (error) {
        console.error('Solution explanation failed:', error);
        return "I'm having trouble explaining this solution. Please try asking in a different way.";
    }
}

/**
 * Provide hints for a problem
 */
export async function provideHint(
    problem: string,
    hintLevel: 1 | 2 | 3 | 4 | 5
): Promise<string> {
    const hintDescriptions = {
        1: 'Gentle nudge - just point in the right direction',
        2: 'Approach suggestion - hint at the method to use',
        3: 'Partial solution - show the first step',
        4: 'Step-by-step guide - outline all steps without details',
        5: 'Complete solution - full explanation'
    };

    const prompt = `Provide a Level ${hintLevel} hint for this problem:

Problem: ${problem}

Hint Level ${hintLevel}: ${hintDescriptions[hintLevel]}

Provide ONLY the hint at this level, nothing more. Be encouraging.`;

    try {
        return await generateAIResponse(prompt);
    } catch (error) {
        console.error('Hint generation failed:', error);
        return "Think about the key concepts involved in this problem.";
    }
}

/**
 * Assess concept mastery
 */
export async function assessMastery(
    concept: string,
    studentResponses: { question: string; answer: string; correct: boolean }[]
): Promise<{ masteryLevel: number; feedback: string; nextSteps: string[] }> {
    const prompt = `Assess the student's mastery of "${concept}" based on their responses:

${studentResponses.map((r, i) => `
Q${i + 1}: ${r.question}
Student Answer: ${r.answer}
Correct: ${r.correct ? 'Yes' : 'No'}
`).join('\n')}

Provide:
1. Mastery level (0-100)
2. Specific feedback on understanding
3. 2-3 concrete next steps for improvement

Return as JSON:
{
  "masteryLevel": <number>,
  "feedback": "<string>",
  "nextSteps": ["<step1>", "<step2>", "<step3>"]
}`;

    try {
        const response = await generateAIResponse(prompt);
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            return JSON.parse(jsonMatch[0]);
        }
        throw new Error('Invalid response format');
    } catch (error) {
        console.error('Mastery assessment failed:', error);
        return {
            masteryLevel: 50,
            feedback: "Keep practicing! You're making progress.",
            nextSteps: ["Review the concept", "Try more practice problems", "Ask questions when stuck"]
        };
    }
}

// Helper Functions

function buildTeachingPrompt(
    concept: string,
    context: TutorContext,
    mode: 'socratic' | 'direct' | 'practice'
): string {
    const basePrompt = `You are an expert AI tutor teaching "${concept}" to a student.

Student Context:
- Level: ${context.studentLevel}
- Learning Style: ${context.learningStyle || 'adaptive'}
- Recent Concepts: ${context.recentConcepts.join(', ') || 'None'}
- Struggling Areas: ${context.strugglingAreas.join(', ') || 'None'}
- Current Topic: ${context.currentTopic || 'General'}

Teaching Mode: ${mode}
    
${context.companionContext ? `COMPANION AWARENESS:
* The user has a companion named: ${context.companionContext}
* Occasionally (but not always) mention asking ${context.companionContext.split(' ')[0]} for help, or congratulate the user on behalf of them. 
* Example: "Great job! ${context.companionContext.split(' ')[0]} would be proud."` : ''}`;

    const modeInstructions = {
        socratic: `
Use the Socratic method:
1. Ask guiding questions
2. Let the student discover answers
3. Provide hints when needed
4. Build understanding through dialogue
5. Be patient and encouraging`,

        direct: `
Provide a clear, structured explanation:
1. Start with the core concept
2. Use simple language
3. Provide 2-3 concrete examples
4. Use analogies when helpful
5. Connect to what they already know
6. End with a quick check question`,

        practice: `
Teach through practice:
1. Present a simple problem
2. Guide through solution step-by-step
3. Explain reasoning at each step
4. Provide similar practice problems
5. Encourage active problem-solving`
    };

    return `${basePrompt}

${modeInstructions[mode]}

IMPORTANT:
- Be encouraging and supportive
- Use the student's level and style
- Build on their existing knowledge
- Make it engaging and clear
- No pressure or judgment

Begin teaching "${concept}":`;
}

function buildDoubtResolutionPrompt(
    question: string,
    context: TutorContext,
    previousAttempts: string[]
): string {
    return `You are an expert AI tutor helping resolve a student's doubt.

Student Question: "${question}"

Student Context:
- Level: ${context.studentLevel}
- Current Topic: ${context.currentTopic || 'General'}
- Recent Concepts: ${context.recentConcepts.join(', ') || 'None'}
${context.companionContext ? `- Companion: ${context.companionContext} (Mention them occasionally)` : ''}
${context.videoTranscript ? `
VIDEO TRANSCRIPT KNOWLEDGE:
The student is watching a video. Here is the full transcript for context. Use this to provide precise, video-specific answers:
"${context.videoTranscript.substring(0, 20000)}..."
` : ''}

${previousAttempts.length > 0 ? `
Previous Explanation Attempts:
${previousAttempts.map((a, i) => `${i + 1}. ${a}`).join('\n')}

The student is still confused. Try a different approach.
` : ''}

Provide:
1. Direct answer to the question
2. Clear explanation
3. 1-2 concrete examples
4. Related concepts they should know
5. 2-3 follow-up questions to verify understanding

Be clear, patient, and encouraging. Use simple language.

Your response:`;
}

function parseConceptExplanation(response: string, concept: string): ConceptExplanation {
    // Simple parsing - in production, use more sophisticated NLP
    return {
        concept,
        explanation: response,
        examples: extractExamples(response),
        difficulty: 'medium',
        practiceQuestions: []
    };
}

function parseDoubtResolution(response: string, question: string): DoubtResolution {
    return {
        question,
        answer: response.split('\n')[0] || response.substring(0, 200),
        explanation: response,
        confidence: 0.9
    };
}

function extractExamples(text: string): string[] {
    const examples: string[] = [];
    const examplePattern = /example[:\s]+(.+?)(?=\n\n|\n[A-Z]|$)/gi;
    let match;

    while ((match = examplePattern.exec(text)) !== null) {
        examples.push(match[1].trim());
    }

    return examples;
}
