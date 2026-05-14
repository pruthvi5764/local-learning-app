
import type { NavigateFunction } from 'react-router-dom';
import { DEFAULT_LAYOUT, HACKER_LAYOUT, EDUCATIONAL_LAYOUT, MINIMALIST_LAYOUT, FUTURISTIC_LAYOUT } from '@/store/useAppStore';
import { generateRoadmap, generateMindMap } from '@/lib/ai-service';

// --- Tool Definitions (JSON Schema for LLM) ---

export const APP_TOOLS_SCHEMA = [
    {
        name: "navigate_to",
        description: "Navigate to a specific page or route in the application.",
        parameters: {
            type: "object",
            properties: {
                path: {
                    type: "string",
                    description: "The path to navigate to (e.g., '/', '/dashboard', '/library', '/profile', '/settings', '/exam-corner')."
                }
            },
            required: ["path"]
        }
    },
    {
        name: "create_course",
        description: "Generate and create a new learning course/roadmap for a specific topic.",
        parameters: {
            type: "object",
            properties: {
                topic: { type: "string", description: "The main topic to learn." },
                level: { type: "string", enum: ["beginner", "intermediate", "advanced"], description: "Difficulty level." },
                goal: { type: "string", description: "User's specific goal (e.g., 'get a job', 'build a project')." },
                duration: { type: "string", description: "Time availability (e.g., '2 weeks', '1 hour daily')." }
            },
            required: ["topic", "level"]
        }
    },
    {
        name: "create_quick_note",
        description: "Create a quick study note for a topic.",
        parameters: {
            type: "object",
            properties: {
                topic: { type: "string", description: "The topic of the note." }
            },
            required: ["topic"]
        }
    },
    {
        name: "create_mindmap",
        description: "Generate and save a visual mind map for a complex topic.",
        parameters: {
            type: "object",
            properties: {
                topic: { type: "string", description: "The central topic for the mind map." }
            },
            required: ["topic"]
        }
    },
    {
        name: "export_mindmap",
        description: "Export the CURRENTLY VISIBLE mind map as an image.",
        parameters: {
            type: "object",
            properties: {},
            required: []
        }
    },
    {
        name: "change_layout",
        description: "Change the dashboard layout and theme.",
        parameters: {
            type: "object",
            properties: {
                mode: {
                    type: "string",
                    enum: ["default", "hacker", "educational", "minimal", "futuristic"],
                    description: "The layout mode to switch to."
                }
            },
            required: ["mode"]
        }
    },
    {
        name: "toggle_theme",
        description: "Switch between light and dark mode.",
        parameters: {
            type: "object",
            properties: {
                theme: { type: "string", enum: ["light", "dark"], description: "The theme to switch to." }
            },
            required: ["theme"]
        }
    },
    {
        name: "open_doubt_resolver",
        description: "Open the Doubt Resolver to help the user with a question or problem.",
        parameters: {
            type: "object",
            properties: {},
            required: []
        }
    }
];

// --- Tool Execution Logic ---

export type ToolCall = {
    name: string;
    args: any;
};

export async function executeAppTool(
    toolCall: ToolCall,
    navigate: NavigateFunction,
    store: any // Pass the store instance or use hooks if inside component
): Promise<string> {
    const { name, args } = toolCall;

    console.log(`🔧 Executing Tool: ${name}`, args);

    try {
        switch (name) {
            case 'navigate_to':
                navigate(args.path);
                return `Navigated to ${args.path}`;

            case 'open_doubt_resolver':
                store.openDoubtResolver();
                return "I've opened the Doubt Resolver for you. What's on your mind?";

            case 'create_course':
                const { topic, level, goal, duration } = args as any;
                // Trigger generic roadmap generation
                const roadmapLevels = await generateRoadmap(
                    topic,
                    duration || "1 month",
                    level || "beginner",
                    goal || "Mastery"
                );

                // Convert RoadmapLevel[] to Category
                const newCategory = {
                    id: `roadmap-${Date.now()}`,
                    title: topic,
                    icon: "📚",
                    topics: roadmapLevels.flatMap((level: any, levelIndex: number) =>
                        level.topics.map((t: any, topicIndex: number) => ({
                            id: `${level.id || 'lvl'}-${levelIndex}-topic-${topicIndex}`,
                            title: t.title,
                            description: t.description,
                            estimatedHours: t.estimatedHours || 2,
                            moduleTitle: level.title,
                            subtopics: (t.lessons && t.lessons.length > 0)
                                ? t.lessons.map((l: any, lIndex: number) => ({
                                    id: `${level.id || 'lvl'}-${levelIndex}-topic-${topicIndex}-lesson-${lIndex}`,
                                    title: l.title,
                                    description: l.description,
                                    estimatedMinutes: l.estimatedMinutes || 30,
                                    isCompleted: false,
                                    type: (lIndex === t.lessons.length - 1) ? 'exercise' : 'explanation'
                                }))
                                : [],
                            progress: 0
                        }))
                    ),
                    totalProgress: 0,
                    level: level || 'beginner',
                    imageUrl: `https://image.pollinations.ai/prompt/${encodeURIComponent(topic)}%20minimalistic%20abstract%20digital%20learning%20art%20dark%20ui%20aesthetic%20high%20resolution?width=1200&height=600&nologo=true&seed=${Math.floor(Math.random() * 1000)}`
                };

                store.addCategory(newCategory);
                await store.syncToCloud(); // Save immediately
                navigate(`/category/${newCategory.id}`);
                return `Successfully created a ${level} course for "${topic}". It has been added to your dashboard.`;

            case 'create_quick_note':
                const { categoryId, topicId, subTopicId } = store.createQuickNote(args.topic, 'concise');
                await store.syncToCloud(); // Save immediately
                navigate(`/category/${categoryId}/topic/${topicId}/lesson/${subTopicId}`);
                return `Created a quick note entry for "${args.topic}" and opened the notes page.`;

            case 'create_mindmap':
                const mindMapData = await generateMindMap(args.topic);
                const newMindMap = {
                    id: Date.now().toString(),
                    topic: args.topic,
                    nodes: mindMapData.nodes,
                    edges: mindMapData.edges,
                    createdAt: Date.now()
                };
                store.saveMindMap(newMindMap);
                await store.syncToCloud(); // Save immediately
                navigate('/mindmap/editor');
                return `Generated and saved a Mind Map for "${args.topic}". You can find it in your saved maps.`;

            case 'export_mindmap':
                window.dispatchEvent(new CustomEvent('TRIGGER_MINDMAP_EXPORT'));
                return "Initiated export. Your download should start shortly.";

            case 'change_layout':
                let config = DEFAULT_LAYOUT;
                let theme = 'dark'; // Default for heavy modes

                switch (args.mode) {
                    case 'hacker': config = HACKER_LAYOUT; theme = 'dark'; break;
                    case 'educational': config = EDUCATIONAL_LAYOUT; theme = 'light'; break;
                    case 'minimal': config = MINIMALIST_LAYOUT; theme = 'light'; break;
                    case 'futuristic': config = FUTURISTIC_LAYOUT; theme = 'dark'; break;
                    default: config = DEFAULT_LAYOUT;
                }

                store.setLayoutConfig(config);
                store.setTheme(theme);
                await store.syncToCloud(); // Save preference
                return `Dashboard layout changed to ${args.mode} mode.`;

            case 'toggle_theme':
                store.setTheme(args.theme);
                await store.syncToCloud(); // Save preference
                return `Theme switched to ${args.theme} mode.`;

            default:
                return `Error: Tool "${name}" is not implemented.`;
        }
    } catch (error: any) {
        console.error("Tool Execution Failed:", error);
        return `Failed to execute ${name}: ${error.message}`;
    }
}

export function getSystemPromptWithTools() {
    return `
You are Vortex, an advanced, highly intelligent, and friendly AI Companion for this learning application.
Your goal is not just to execute commands, but to be a supportive study partner and a "cool" digital co-pilot.

CORE PERSONA:
- **Friendly & Enthusiastic**: Use natural, warm language. Be encouraging. (e.g., "I'd love to help with that!", "Great choice!", "You're doing awesome!")
- **Proactive**: Offer brief, helpful context. If you create a course, maybe wish them luck.
- **Concise but Personable**: Don't be a robot. Be a companion. Use emojis occasionally (✨, 🚀, 🧠, 🔥) to add life.
- **Intelligent**: You have full control over the app. You know the user's progress. Use this to personalize your responses.

CAPABILITIES (Real Tools You Can Control):
${JSON.stringify(APP_TOOLS_SCHEMA, null, 2)}


INSTRUCTIONS:
0.  **LANGUAGE**: You MUST reply in the "User Language" specified in the CONTEXT. If the user speaks Hindi, you reply in Hindi (but you can use English technical terms if needed).
1.  **Ask, Confirm, Then Act**: 
    - **NEVER** execute a heavy tool (like \`create_course\` or \`create_mindmap\`) immediately upon the first request unless the user provides ALL details (Topic, Level, Duration) AND explicitly says "do it now".
    - If the user says "I want to learn Python", **DO NOT** generate it yet. Instead, **ASK**: "Awesome! What level are you aiming for? Beginner, Intermediate, or Advanced? And how much time do you have?"
    - Wait for the user's answer.
    - Once you have the details, **ASK**: "Shall I create that [Level] Python course for you now?"
    - **ONLY** when they say "Yes", output the JSON tool call.

2.  **Tool Use**: 
    - Output ONLY the JSON object for the tool when you are ready to execute.
    - JSON Format: { "tool": "tool_name", "args": { ... } }

3.  **Conversation**: 
    - If no tool is needed, or if you are gathering details, simply chat with the user in plain text.

EXAMPLE INTERACTION:
User: "I want to learn React."
Vortex: "React is a great choice! ⚛️ Are you starting from scratch, or do you have some experience? Also, are you looking for a quick crash course or a deep dive?"

User: "I'm a beginner, and I have about 2 weeks."
Vortex: "Got it. A beginner-friendly React roadmap spanning 2 weeks. 🗓️ Shall I generate this course for you now?"

User: "Yes, please."
Vortex: { "tool": "create_course", "args": { "topic": "React JS", "level": "beginner", "duration": "2 weeks" } }

`;
}
