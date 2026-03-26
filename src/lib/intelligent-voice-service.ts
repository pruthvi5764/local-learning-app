// Intelligent Voice Assistant Service
// Advanced AI capabilities for Vortex - ChatGPT-level intelligence

import { generateAIResponse } from './ai-service';
import { useAppStore } from '@/store/useAppStore';

export interface VortexAction {
    type: 'create_roadmap' | 'add_topic' | 'search' | 'explain' | 'navigate' | 'general';
    intent: string;
    parameters: Record<string, any>;
    confidence: number;
}

export interface ConversationContext {
    history: { role: 'user' | 'assistant'; content: string }[];
    currentTopic?: string;
    userPreferences: {
        level?: 'beginner' | 'intermediate' | 'advanced';
        learningStyle?: string;
        goals?: string[];
    };
}

/**
 * Analyze user intent and extract actionable commands
 */
export async function analyzeUserIntent(userInput: string, context: ConversationContext): Promise<VortexAction> {
    const prompt = `You are an intelligent intent analyzer for Vortex AI Assistant.

User Input: "${userInput}"

Conversation History:
${context.history.slice(-3).map(m => `${m.role}: ${m.content}`).join('\n')}

Analyze the user's intent and classify it into one of these action types:
1. **create_roadmap** - User wants to create a learning roadmap/path (e.g., "create a roadmap for React", "I want to learn Python")
2. **add_topic** - User wants to add a specific topic to existing roadmap
3. **search** - User wants to search for something
4. **explain** - User wants an explanation of a concept
5. **navigate** - User wants to navigate to a specific section
6. **general** - General conversation or question

Extract parameters based on the action type:
- For create_roadmap: { subject, level, duration, focus_areas }
- For add_topic: { topic_name, category }
- For explain: { concept }

Return ONLY a JSON object:
{
  "type": "action_type",
  "intent": "brief description of what user wants",
  "parameters": { extracted parameters },
  "confidence": 0.0-1.0
}

JSON:`;

    try {
        const response = await generateAIResponse(prompt);
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            return JSON.parse(jsonMatch[0]);
        }
    } catch (error) {
        console.error('Intent analysis failed:', error);
    }

    // Fallback
    return {
        type: 'general',
        intent: userInput,
        parameters: {},
        confidence: 0.5
    };
}

/**
 * Generate intelligent, context-aware response
 */
export async function generateIntelligentResponse(
    userInput: string,
    action: VortexAction,
    context: ConversationContext
): Promise<string> {
    const systemPrompt = `You are Vortex, an advanced AI learning assistant with ChatGPT-level intelligence.

CAPABILITIES:
- Create personalized learning roadmaps
- Understand natural language commands
- Provide detailed explanations
- Remember conversation context
- Execute user requests
- Adapt to user's level and style

PERSONALITY:
- Helpful and proactive
- Clear and concise
- Encouraging and supportive
- Professional yet friendly

CURRENT CONTEXT:
User Level: ${context.userPreferences.level || 'not specified'}
Learning Style: ${context.userPreferences.learningStyle || 'not specified'}
Current Topic: ${context.currentTopic || 'none'}

DETECTED ACTION: ${action.type}
USER INTENT: ${action.intent}

CONVERSATION HISTORY:
${context.history.slice(-5).map(m => `${m.role}: ${m.content}`).join('\n')}

USER INPUT: "${userInput}"

INSTRUCTIONS:
${getInstructionsForAction(action)}

Respond naturally and intelligently. If creating a roadmap, provide a structured plan. If explaining, be clear and detailed. Always be helpful and actionable.

Response:`;

    return await generateAIResponse(systemPrompt);
}

function getInstructionsForAction(action: VortexAction): string {
    switch (action.type) {
        case 'create_roadmap':
            return `The user wants to create a learning roadmap. 
1. Ask clarifying questions if needed (level, timeline, specific goals)
2. Suggest a structured learning path with topics
3. Offer to create the roadmap in the system
4. Be specific about what will be included

Example: "I'll create a comprehensive React roadmap for you! It will include:
- Fundamentals (JSX, Components, Props)
- State Management (Hooks, Context)
- Advanced Topics (Performance, Testing)
Would you like me to create this roadmap now? What's your current experience level?"`;

        case 'add_topic':
            return `The user wants to add a topic to their learning path.
1. Confirm the topic they want to add
2. Suggest where it fits in their roadmap
3. Offer to add it immediately

Example: "I'll add TypeScript to your JavaScript roadmap! It fits perfectly after you learn ES6 features. Should I add it now?"`;

        case 'explain':
            return `The user wants an explanation.
1. Provide a clear, concise explanation
2. Use analogies if helpful
3. Offer to go deeper or create practice materials

Example: "React Hooks are functions that let you use state and lifecycle features in functional components. Think of them as tools that 'hook into' React's features. Want me to add a Hooks module to your roadmap?"`;

        case 'search':
            return `The user wants to search for something.
1. Acknowledge what they're searching for
2. Provide relevant results or suggestions
3. Offer to help further

Example: "I found several resources on Machine Learning. Would you like me to create a structured ML roadmap for you?"`;

        case 'navigate':
            return `The user wants to navigate somewhere.
1. Confirm where they want to go
2. Provide guidance
3. Offer to take them there

Example: "I'll take you to your Dashboard. You can see all your learning paths there."`;

        default:
            return `Respond naturally to the user's question or statement. Be helpful, clear, and offer actionable next steps.`;
    }
}

/**
 * Execute action based on user intent
 */
export async function executeVortexAction(
    action: VortexAction,
    context: ConversationContext
): Promise<{ success: boolean; message: string; data?: any }> {
    try {
        switch (action.type) {
            case 'create_roadmap':
                return await createRoadmapAction(action.parameters);

            case 'add_topic':
                return await addTopicAction(action.parameters);

            case 'explain':
                return {
                    success: true,
                    message: 'Explanation provided in response',
                    data: null
                };

            default:
                return {
                    success: true,
                    message: 'General response provided',
                    data: null
                };
        }
    } catch (error) {
        return {
            success: false,
            message: `Failed to execute action: ${error}`,
            data: null
        };
    }
}

async function createRoadmapAction(params: Record<string, any>): Promise<{ success: boolean; message: string; data?: any }> {
    // This would integrate with your roadmap creation system
    return {
        success: true,
        message: `Roadmap for ${params.subject} is ready to be created. Please confirm the details.`,
        data: {
            subject: params.subject,
            level: params.level || 'beginner',
            estimatedDuration: params.duration || '4 weeks',
            focusAreas: params.focus_areas || []
        }
    };
}

async function addTopicAction(params: Record<string, any>): Promise<{ success: boolean; message: string; data?: any }> {
    // This would integrate with your topic management system
    return {
        success: true,
        message: `Topic "${params.topic_name}" added to your roadmap.`,
        data: {
            topicName: params.topic_name,
            category: params.category
        }
    };
}

/**
 * Generate personalized roadmap structure
 */
export async function generatePersonalizedRoadmap(
    subject: string,
    level: 'beginner' | 'intermediate' | 'advanced',
    goals?: string[]
): Promise<any> {
    const prompt = `Create a detailed, personalized learning roadmap for ${subject}.

Level: ${level}
Goals: ${goals?.join(', ') || 'General mastery'}

Generate a structured roadmap with:
1. **Prerequisites** - What they should know first
2. **Core Topics** - Main learning modules (8-12 topics)
3. **Advanced Topics** - Optional advanced content
4. **Projects** - Hands-on practice ideas
5. **Timeline** - Estimated duration for each phase

Format as JSON:
{
  "title": "roadmap title",
  "description": "brief description",
  "level": "${level}",
  "estimatedDuration": "X weeks",
  "prerequisites": ["topic1", "topic2"],
  "phases": [
    {
      "name": "Phase 1: Fundamentals",
      "duration": "2 weeks",
      "topics": [
        { "title": "Topic 1", "description": "...", "duration": "3 days" }
      ]
    }
  ],
  "projects": ["project1", "project2"],
  "resources": ["resource1", "resource2"]
}

JSON:`;

    const response = await generateAIResponse(prompt);
    const jsonMatch = response.match(/\{[\s\S]*\}/);

    if (jsonMatch) {
        try {
            return JSON.parse(jsonMatch[0]);
        } catch (error) {
            console.error('Failed to parse roadmap JSON:', error);
        }
    }

    return null;
}

/**
 * Smart conversation manager
 */
export class VortexConversationManager {
    private context: ConversationContext;

    constructor() {
        this.context = {
            history: [],
            userPreferences: {}
        };
    }

    async processUserInput(userInput: string): Promise<string> {
        // Add to history
        this.context.history.push({
            role: 'user',
            content: userInput
        });

        // Analyze intent
        const action = await analyzeUserIntent(userInput, this.context);

        // Generate intelligent response
        const response = await generateIntelligentResponse(userInput, action, this.context);

        // Execute action if needed
        if (action.confidence > 0.7 && action.type !== 'general') {
            await executeVortexAction(action, this.context);
        }

        // Add to history
        this.context.history.push({
            role: 'assistant',
            content: response
        });

        // Keep history manageable
        if (this.context.history.length > 20) {
            this.context.history = this.context.history.slice(-20);
        }

        return response;
    }

    updateUserPreferences(prefs: Partial<ConversationContext['userPreferences']>) {
        this.context.userPreferences = {
            ...this.context.userPreferences,
            ...prefs
        };
    }

    setCurrentTopic(topic: string) {
        this.context.currentTopic = topic;
    }

    getContext(): ConversationContext {
        return this.context;
    }

    clearHistory() {
        this.context.history = [];
    }
}
