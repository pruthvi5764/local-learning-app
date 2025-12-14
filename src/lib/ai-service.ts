
import type { Topic, Category, SubTopic } from "../types";
import { useAppStore } from "@/store/useAppStore";
import { getVideoForTopic as getYouTubeVideo } from "./youtube-ai-service";

// Default/Fallback configuration
const DEFAULT_GEMINI_KEY = import.meta.env.VITE_GEMINI_API_KEY;
// Prioritize known stable endpoints

// --- Provider Implementations ---

async function generateWithGemini(prompt: string, apiKey: string, modelName: string): Promise<string> {
  // Use explicit model mapping to prevent 404s on aliases
  // If the user selects a specific model, try to respect it or map to stable
  let targetModel = modelName || "gemini-1.5-flash";
  if (targetModel === 'gemini-pro') targetModel = 'gemini-1.5-flash'; // Upgrade legacy

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${targetModel}:generateContent?key=${apiKey}`;

  console.log(`📡 Gemini REST API Request: ${targetModel}`);

  const payload = {
    contents: [
      {
        role: "user",
        parts: [{ text: prompt }]
      }
    ],
    // Safety Settings: BLOCK_NONE equivalent for REST
    safetySettings: [
      { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
      { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
      { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
      { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" }
    ],
    generationConfig: {
      temperature: 0.7,
      topK: 40,
      topP: 0.95,
      maxOutputTokens: 8192,
    }
  };

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    const errorMessage = errorBody.error?.message || response.statusText;
    const status = response.status;

    console.error(`❌ Gemini API Error (${status}):`, errorMessage);

    if (status === 404) {
      throw new Error(`Model '${targetModel}' not found (404). Check API Key permission or Region.`);
    }
    if (status === 429) {
      throw new Error(`Quota Limit Exceeded (429). Check 'Billing' in Google Cloud Console.`);
    }
    throw new Error(`Gemini Error ${status}: ${errorMessage}`);
  }

  const data = await response.json();

  // Parse response
  const candidates = data.candidates;
  if (!candidates || candidates.length === 0) {
    if (data.promptFeedback) {
      throw new Error(`Blocked: ${data.promptFeedback.blockReason}`);
    }
    throw new Error("No candidates returned.");
  }

  const text = candidates[0].content?.parts?.[0]?.text;
  if (!text) throw new Error("Empty response text.");

  return text;
}

async function generateWithOpenAI(prompt: string, apiKey: string, modelName: string, baseUrl?: string): Promise<string> {
  const url = baseUrl ? `${baseUrl}/chat/completions` : "https://api.openai.com/v1/chat/completions";

  // Handle trailing slash in baseUrl just in case
  const finalUrl = baseUrl?.endsWith('/') ? `${baseUrl}chat/completions` : url;

  const response = await fetch(finalUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: modelName || "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(`OpenAI/Custom API Error: ${response.status} ${response.statusText} - ${JSON.stringify(errorData)}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

// --- Main Generator Function ---

export async function generateWithFallback(prompt: string): Promise<string> {
  const { aiSettings } = useAppStore.getState();
  const { provider, apiKey, model, baseUrl } = aiSettings;

  console.log('🔑 AI Settings:', { provider, hasApiKey: !!apiKey, model, hasBaseUrl: !!baseUrl });
  console.log('🔑 Default Key Available:', !!DEFAULT_GEMINI_KEY);

  try {
    // 1. Try User Configured Provider
    if (provider === 'openai' || provider === 'custom') {
      if (!apiKey) {
        throw new Error("OpenAI/Custom API Key is required. Please add it in Profile → AI Configuration");
      }
      console.log('✅ Using OpenAI/Custom with user key');
      return await generateWithOpenAI(prompt, apiKey, model, baseUrl);
    }

    // 2. Try Gemini (User Key FIRST, then Default Key)
    if (provider === 'gemini') {
      const activeKey = apiKey?.trim() ? apiKey.trim() : DEFAULT_GEMINI_KEY;

      if (!activeKey) {
        throw new Error("No Gemini API Key found. Please add one in Profile → AI Configuration");
      }

      // FALLBACK STRATEGY: 
      // 404 errors can happen if an alias (like 'gemini-1.5-flash') is temporarily unresolved 
      // or not available in the region/project. We try specific versions in that case.
      const modelsToTry = [
        'gemini-1.5-flash',
        'gemini-1.5-flash-001', // Explicit version
        'gemini-1.5-flash-8b',  // Smaller/Faster
        'gemini-pro'            // Legacy/Stable
      ];

      // If user specified a custom model, try that FIRST
      const userModel = (model || '').trim();
      if (userModel && !modelsToTry.includes(userModel)) {
        modelsToTry.unshift(userModel);
      }

      let lastError = null;

      for (const currentModel of modelsToTry) {
        try {
          console.log(`🤖 Attempting Gemini model: ${currentModel}`);
          return await generateWithGemini(prompt, activeKey, currentModel);
        } catch (error: any) {
          lastError = error;

          // CRITICAL: Only retry on 404 (Not Found).
          // If it's 429 (Quota) or 403 (Auth), failing fast is better than hammering the API.
          if (error.message?.includes('404')) {
            console.warn(`⚠️ Model ${currentModel} not found (404). Retrying next candidate...`);
            continue; // Try next model
          }

          // For other errors (429, 403, 500), stop immediately.
          console.error(`❌ Critical Gemini Error (${currentModel}):`, error.message);
          throw error;
        }
      }

      // If we get here, all 404 attempts failed
      if (lastError) {
        throw new Error(`All Gemini models failed (404). Please ensure 'Generative Language API' is ENABLED in Google Cloud. Last error: ${lastError.message}`);
      }
    }

    throw new Error("Invalid Provider Configuration");

  } catch (error: any) {
    console.error("❌ AI Generation Failed:", error.message);
    throw error; // Re-throw to trigger mock fallback in the caller functions
  }
}

// ... Mock Data Helpers ...
const getMockContent = (topic: Topic) => {
  const title = topic.title;
  const lowerTitle = title.toLowerCase();
  const codeLang = lowerTitle.includes("python") ? "python" : "javascript";

  return `# ${title}

## Introduction
Welcome to this lesson on **${title}**. In this module, we will dive deep into the core principles of ${lowerTitle}, understanding why it is important.

## Key Concepts
- **Concept 1: Core Definition**: Understanding what ${lowerTitle} actually represents.
- **Concept 2: Usage Patterns**: Common ways developers utilize ${lowerTitle}.

## Real-World Analogy
Think of **${title}** like a tool in a craftsman's belt. Just as a hammer is essential for driving nails, ${lowerTitle} is essential for building robust applications.

## Example Code
\`\`\`${codeLang}
// ${title} Example
function learn${title.replace(/\s+/g, '')}() {
  console.log("Mastering ${title} is key!");
}
learn${title.replace(/\s+/g, '')}();
\`\`\`

## Interactive Check
**Question**: What happens if you try to use ${lowerTitle} without proper initialization?
`;
};

const getMockRoadmap = (topic: string): Category => {
  const categoryId = topic.toLowerCase().replace(/\s+/g, '-');
  const timestamp = Date.now();

  return {
    id: `${categoryId}-${timestamp}`,
    title: topic,
    icon: 'Code',
    totalProgress: 0,
    topics: [
      {
        id: `${categoryId}-basics-${timestamp}`,
        title: `${topic} Foundations`,
        description: "Everything you need to know to get started.",
        estimatedTime: "1 week",
        progress: 0,
        subtopics: [
          { id: `${categoryId}-intro-${timestamp}`, title: `What is ${topic}?`, isCompleted: false, type: 'explanation', estimatedMinutes: 10, description: "High level overview." },
          { id: `${categoryId}-setup-${timestamp}`, title: 'Environment Setup', isCompleted: false, type: 'code', estimatedMinutes: 30, description: "Get your tools ready." },
          { id: `${categoryId}-hello-${timestamp}`, title: 'First Steps', isCompleted: false, type: 'exercise', estimatedMinutes: 20, description: "Write your first code." }
        ]
      },
      {
        id: `${categoryId}-core-${timestamp}`,
        title: 'Core Concepts',
        description: "The building blocks you'll use every day.",
        estimatedTime: "2 weeks",
        progress: 0,
        subtopics: [
          { id: `${categoryId}-syntax-${timestamp}`, title: 'Syntax Deep Dive', isCompleted: false, type: 'explanation', estimatedMinutes: 45 },
          { id: `${categoryId}-mini-project-${timestamp}`, title: 'Mini Project: Calculator', isCompleted: false, type: 'project', estimatedMinutes: 90, description: "Build a working calculator." }
        ]
      },
      {
        id: `${categoryId}-advanced-${timestamp}`,
        title: 'Professional Mastery',
        description: "Advanced techniques used by seniors.",
        estimatedTime: "3 weeks",
        progress: 0,
        subtopics: [
          { id: `${categoryId}-patterns-${timestamp}`, title: 'Design Patterns', isCompleted: false, type: 'explanation', estimatedMinutes: 60 },
          { id: `${categoryId}-capstone-${timestamp}`, title: 'Capstone Project', isCompleted: false, type: 'project', estimatedMinutes: 240, description: "Build a full portfolio app." }
        ]
      }
    ]
  };
};

export const generateLessonContent = async (topic: Topic, subTopic: SubTopic): Promise<string> => {
  try {
    const prompt = `
You are a **principal engineer, computer scientist, and elite technical author** 
(comparable to Donald Knuth + Martin Fowler + MIT course staff).

Your task is to write a **Definitive, Internals-Level, Textbook-Grade Chapter** for:

SUBTOPIC: "${subTopic.title}"
COURSE CONTEXT: "${topic.title}"

This chapter is meant for a **serious engineer mastering the subject from first principles**.
Assume the reader wants to understand **how and why things work internally**, not just how to use them.

━━━━━━━━━━━━━━━━━━━━━━
🎯 CORE OBJECTIVE
━━━━━━━━━━━━━━━━━━━━━━
Generate an **exhaustive, deeply structured learning chapter** that:
- Builds **correct mental models**
- Explains **internal mechanisms**
- Connects **theory → implementation → performance → production**
- Enables the reader to **re-derive the concept independently**

Target length: **1800–2500 words**
❌ No summaries
❌ No surface-level explanations
✅ Full depth

━━━━━━━━━━━━━━━━━━━━━━
📘 STRICT MARKDOWN STRUCTURE
━━━━━━━━━━━━━━━━━━━━━━

# ${subTopic.title}: A Complete Engineering Guide

## 0. Prerequisite Mental Models
- What the reader MUST already understand
- Brief refresher of dependent concepts
- Common misconceptions to clear before starting

## 1. Why This Concept Exists (Problem-First Thinking)
- The *exact* problem this concept was invented to solve
- Constraints and limitations of earlier approaches
- Real-world systems that failed without this concept
- Why simpler alternatives break at scale

## 2. Historical Evolution & Design Decisions
- Timeline of how this concept evolved
- Key design trade-offs made by its creators
- Why certain alternatives were rejected
- How modern systems influenced its current form

## 3. Core Conceptual Model (Intuition Layer)
- Explain using **mental models, analogies, and invariants**
- What must ALWAYS be true?
- What can NEVER happen?
- What guarantees does this concept provide?

## 4. Internal Architecture & Mechanics (Black Box Opened)
🚨 CRITICAL SECTION 🚨

- Memory layout (stack, heap, registers, caches if applicable)
- Control flow and state transitions
- Lifecycle phases (creation → execution → teardown)
- Interaction with OS / runtime / compiler / VM
- Failure modes at the system level

If helpful, include a **Mermaid diagram** inside a code block explaining the flow.

## 5. Language-Level Implementation & Syntax
Explain how this concept manifests in real languages.

### Example 1: Minimal Working Example (Syntax Grounding)
- Focus ONLY on correctness and structure
- Explain every line and keyword

### Example 2: Realistic Production Usage
- Show how professionals actually write this
- Explain architectural intent, not just syntax

### Example 3: Advanced / Scalable Pattern
- Higher-order usage, abstractions, or optimization
- Explain why this pattern exists

### Example 4: Edge Cases & Failure Handling
- What breaks?
- How to detect and guard against it

⚠️ RULE: Every single line of code must be commented explaining *intent*, not syntax.

## 6. Performance Characteristics & Optimization
- Time complexity (best / average / worst)
- Space complexity and memory pressure
- Cache behavior and locality (if relevant)
- Scaling behavior under load
- Profiling strategies and tools

## 7. Security, Reliability & Production Concerns
- Attack vectors or misuse risks
- Race conditions / deadlocks / leaks (if applicable)
- Observability: logs, metrics, tracing
- Defensive programming techniques

## 8. Anti-Patterns & Common Professional Mistakes
- What juniors usually get wrong
- What even seniors overlook
- Subtle bugs that appear only in production
- How to review this in code reviews

## 9. When NOT to Use This Concept
- Legitimate alternatives
- Decision matrix for choosing correctly
- Trade-offs explained clearly

━━━━━━━━━━━━━━━━━━━━━━
✍️ STYLE & QUALITY RULES
━━━━━━━━━━━━━━━━━━━━━━
- Tone: **Academic, precise, authoritative**
- Depth: **Explain until ambiguity is impossible**
- No motivational fluff
- No hand-waving
- Use headings, subheadings, and bullet points heavily
- Prefer correctness over simplicity

Generate the response **strictly in Markdown**.
`;



    return await generateWithFallback(prompt);
  } catch (error) {
    console.error("Falling back to mock content due to error:", error);
    await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate delay
    return getMockContent(topic);
  }
};

// Level definitions for strict typing
type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

const LEVEL_PROMPTS: Record<DifficultyLevel, string> = {
  beginner: `
        Target Audience: **Absolute Beginners**. 
        Philosophy: "Hand-holding and Building Confidence".
        Structure: 
        1. Start with "What and Why" (Mental Models).
        2. Heavy focus on syntax, setup, and "Hello World".
        3. Simple, immediate-feedback exercises.
        4. End with a simple "Toy Project".
    `,
  intermediate: `
        Target Audience: **Junior Developers / Competent Users**.
        Philosophy: "Best Practices and Design Patterns".
        Structure:
        1. Skip basics; focus on "How to do it RIGHT".
        2. Unit Testing, Refactoring, and Tooling.
        3. Deeper dive into standard libraries and ecosystem.
        4. Project: "Real-world utility or crud app".
    `,
  advanced: `
        Target Audience: **Principal Engineers / Architects**.
        Philosophy: "Extreme Mastery, Internals, and Scale".
        Structure:
        1. Start with "Deep Internals" (Memory, Compilers, Protocols).
        2. Focus on "Distributed Systems & Scalability" (if applicable).
        3. Real-world "Enterprise Patterns" (DDD, Microservices, Event-Driven).
        4. "Cutting Edge" trends and experimental features.
        5. Capstone: Build a "Production-Grade System" (e.g., Database, Compiler, OS).
    `
};

export const generateRoadmap = async (topic: string, level: DifficultyLevel = 'beginner'): Promise<Category> => {
  try {
    const levelPrompt = LEVEL_PROMPTS[level];

    const prompt = `
            You are a Senior Technical Curriculum Architect at a top tech company (like Google or Netflix). 
            Create the ULTIMATE, comprehensive learning roadmap for: "${topic}".
            
            DIFFICULTY LEVEL: **${level.toUpperCase()}**.
            ${levelPrompt}
            
            GOAL: Create a rigorous path that covers EVERYTHING from usage to internals.
            The user wants to MASTER this topic completely.
            
            Return ONLY a valid JSON object matching this structure.
            IMPORTANT: Use double quotes for all keys and values. NO comments. NO trailing commas. Ensure structure is exact.
            {
                "id": "kebab-case-topic-name",
                "title": "Topic Name",
                "icon": "Code", 
                "totalProgress": 0,
                "topics": [
                    {
                        "id": "module-id",
                        "title": "Module Title",
                        "description": "Brief concise overview.",
                        "estimatedTime": "e.g. 1 week",
                        "prerequisites": ["Concept 1", "Concept 2"],
                        "progress": 0,
                        "subtopics": [
                            { 
                                "id": "lesson-id", 
                                "title": "Lesson Title", 
                                "isCompleted": false, 
                                "type": "explanation", 
                                "estimatedMinutes": 15,
                                "description": "One sentence summary."
                            },
                             { 
                                "id": "quiz-id", 
                                "title": "Module Mastery Quiz", 
                                "isCompleted": false, 
                                "type": "quiz", 
                                "estimatedMinutes": 30,
                                "description": "Verify your mastery of this module."
                            }
                        ]
                    },
                    {
                        "id": "grand-exam-module",
                        "title": "Grand Final Architecture",
                        "description": "The final test of your knowledge.",
                        "estimatedTime": "1 day",
                        "prerequisites": ["All previous modules"],
                        "progress": 0,
                        "subtopics": [
                             { 
                                "id": "grand-exam-id", 
                                "title": "Grand Mastery Exam", 
                                "isCompleted": false, 
                                "type": "quiz", 
                                "estimatedMinutes": 60,
                                "description": "Comprehensive exam covering the entire course."
                            }
                        ]
                    }
                ]
            }

            REQUIREMENTS:
            1. **Structure**: **12-15 High-Density Modules**.
            2. **Content**: 
               - Each module MUST have 5-10 subtopics.
               - **CRITICAL**: The LAST subtopic of EVERY module MUST be a "Module Mastery Quiz".
               - The very LAST Module of the roadmap MUST be "Grand Final Architecture" containing ONLY the "Grand Mastery Exam".
            3. **Accuracy**: Use real-world industry standard terms.
            4. **Icon**: Choose one from: "Code", "Atom", "Layout", "Server", "Database", "Smartphone", "Cloud", "Brain".
            5. **Estimates**: Be realistic.
            5. **Estimates**: Be realistic.
        `;

    const result = await generateWithFallback(prompt);
    // Extract JSON from potential markdown blocks
    const jsonMatch = result.match(/```json\n([\s\S]*?)\n```/) || result.match(/{[\s\S]*}/);
    const jsonStr = jsonMatch ? jsonMatch[1] || jsonMatch[0] : result;

    return JSON.parse(jsonStr) as Category;

  } catch (error) {
    console.error("Falling back to mock roadmap due to error:", error);
    await new Promise(resolve => setTimeout(resolve, 1500));
    return getMockRoadmap(topic);
  }
};

// --- Quiz System ---

export interface QuizQuestion {
  id: string;
  question: string;
  type: 'short_answer' | 'code' | 'mcq' | 'listening';
  options?: string[]; // For MCQ
  correctAnswer?: string; // For MCQ
  audioScript?: string; // For Listening - what the AI reads out
  context?: string; // Optional code snippet or context
}

export interface QuizEvaluation {
  score: number;
  maxScore: number;
  feedback: string;
  suggestions: string[];
  productiveNotes: string; // The remedial study material
}

export const generateQuiz = async (
  topic: Topic,
  subTopic: SubTopic,
  scope: 'lesson' | 'module' | 'course'
): Promise<QuizQuestion[]> => {
  try {
    const questionCount = scope === 'lesson' ? 10 : scope === 'module' ? 20 : 25;
    const scopeDescription = scope === 'lesson'
      ? `specific to the lesson "${subTopic.title}"`
      : scope === 'module'
        ? `covering the ENTIRE module "${topic.title}"`
        : `covering the ENTIRE COURSE (Grand Final Exam)`;

    const prompt = `
      You are an expert examiner. Generate a challenging ${questionCount}-question quiz ${scopeDescription}.
      
      Requirements:
      - **Multi-modal Mix**:
        1. **Written**: Essay or coding questions.
        2. **MCQ**: Multiple choice with 4 distinct options.
        3. **Listening**: A question where the user must "listen" to a scenario. Provide a 'audioScript' for the AI to read.
      - Questions should test "Deep Understanding", not just trivia.
      - Return ONLY a valid JSON array of objects.
      
      Format:
      [
        {
          "id": "q1",
          "question": "Explain how...",
          "type": "short_answer"
        },
        {
          "id": "q2",
          "question": "Select the correct pattern...",
          "type": "mcq",
          "options": ["A", "B", "C", "D"],
          "correctAnswer": "B"
        },
        {
          "id": "q3",
          "question": "Based on the audio, what is the flaw?",
          "type": "listening",
          "audioScript": "Imagine a system where..."
        }
      ]
    `;

    const result = await generateWithFallback(prompt);
    const jsonMatch = result.match(/```json\n([\s\S]*?)\n```/) || result.match(/\[[\s\S]*\]/);
    const jsonStr = jsonMatch ? jsonMatch[1] || jsonMatch[0] : result;

    return JSON.parse(jsonStr);
  } catch (error) {
    console.error("Quiz generation failed:", error);
    // Fallback static questions if AI fails
    return [
      { id: 'err1', question: "Describe the core concept of " + subTopic.title, type: 'short_answer' }
    ];
  }
};

export const evaluateQuiz = async (
  topic: Topic,
  subTopic: SubTopic,
  questions: QuizQuestion[],
  userAnswers: Record<string, string>
): Promise<QuizEvaluation> => {
  try {
    const prompt = `
      You are a strict technical grader. Evaluate the student's answers for the "${subTopic.title}" quiz.
      Detailed Course Topic: "${topic.title}"
      
      Questions & Answers:
      ${questions.map(q => `Q: ${q.question}\nA: ${userAnswers[q.id] || "(No Answer)"}`).join('\n\n')}
      
      TASK:
      1. Score each answer from 0-10. Calculate total.
      2. Provide specific feedback on mistakes.
      3. **CRITICAL**: Generate "Productive Notes" - a mini-chapter teaching *specifically* what the student got wrong or missed.
         - If they got everything right, give "Advanced Bonus Material".
         - If they failed, give "Remedial Explanations".
         
      Return ONLY valid JSON:
      {
        "score": number (total score),
        "maxScore": ${questions.length * 10},
        "feedback": "Markdown summary of performance...",
        "suggestions": ["Tip 1", "Tip 2"],
        "productiveNotes": "# Productive Review Notes\n\nBased on your answers..."
      }
    `;

    const result = await generateWithFallback(prompt);
    const jsonMatch = result.match(/```json\n([\s\S]*?)\n```/) || result.match(/{[\s\S]*}/);
    const jsonStr = jsonMatch ? jsonMatch[1] || jsonMatch[0] : result;

    return JSON.parse(jsonStr);
  } catch (error) {
    console.error("Quiz evaluation failed:", error);
    return {
      score: 0,
      maxScore: questions.length * 10,
      feedback: "Error evaluating answers. Please try again.",
      suggestions: [],
      productiveNotes: "Could not generate notes due to an error."
    };
  }
};



export async function generateVideoNotes(topic: string, videoTitle: string): Promise<string> {
  const prompt = `You are an expert educational AI assistant.
    
    The user is watching a video titled: "${videoTitle}"
    Topic: "${topic}"

    Your task: Create a detailed, downloadable - quality study guide / set of notes based on what would likely be covered in this video.
    
    Structure the notes as follows:
     ${videoTitle} - Study Notes
    
     📌 Key Concepts
  (List the main ideas)

    💡 Detailed Explanation
  (Explain the core topics in depth)

     💻 Code Examples(if applicable)
  (Provide relevant code snippets)

    📝 Summary
  (Brief wrap - up)

    Make the content educational, accurate, and easy to read.`;

  return generateWithFallback(prompt);
}

// ... Mock Data Helpers (Keep existing implementations below) ...


// ... (previous code)

export const resolveDoubt = async (topic: string, context: string, question: string): Promise<string> => {
  try {
    const prompt = `
        You are an expert AI tutor helping a student learn "${topic}".
        Context: "${context.slice(0, 1000)}..."
        Student Question: "${question}"
        Answer clearly and concisely.
        `;

    return await generateWithFallback(prompt);
  } catch (error) {
    return "I'm having trouble connecting to the brain right now. Please check your internet or try again later.";
  }
};

// Curated educational videos for common topics (fallback when AI fails)
const FALLBACK_VIDEOS: Record<string, string> = {
  // Programming
  'javascript': 'PkZNo7MFNFg', // FreeCodeCamp JS
  'python': 'rfscVS0vtbw', // FreeCodeCamp Python
  'react': 'Ke90Tje7VS0', // React Tutorial
  'typescript': 'BwuLxPH8IDs', // TypeScript Crash Course
  'html': 'pQN-pnXPaVg', // HTML Full Course
  'css': 'OXGznpKZ_sA', // CSS Full Course
  'node': 'Oe421EPjeBE', // Node.js Tutorial
  'docker': 'fqMOX6JJhGo', // Docker Tutorial
  'git': 'RGOj5yH7evk', // Git and GitHub
  'sql': 'HXV3zeQKqGY', // SQL Tutorial

  // General
  'cooking': 'ZJy1ajvMU1k', // Basic Cooking Skills
  'default': 'PkZNo7MFNFg' // Default: FreeCodeCamp JS
};

/**
 * Get the best YouTube video for a topic
 * Now powered by dedicated YouTube AI service with API integration
 */
export const getVideoForTopic = async (topic: string): Promise<string> => {
  console.log('🎥 AI Service: Delegating to YouTube AI service for topic:', topic);

  try {
    // Use the dedicated YouTube AI service for better results
    return await getYouTubeVideo(topic);
  } catch (error) {
    console.error("YouTube AI service failed, using local fallback:", error);
    return getFallbackVideo(topic);
  }
};

function getFallbackVideo(topic: string): string {
  const topicLower = topic.toLowerCase();

  // Check for exact matches
  for (const [key, videoId] of Object.entries(FALLBACK_VIDEOS)) {
    if (topicLower.includes(key)) {
      console.log(`📺 Using fallback video for "${key}":`, videoId);
      return videoId;
    }
  }

  // Return default educational video
  console.log('📺 Using default fallback video');
  return FALLBACK_VIDEOS.default;
}

/**
 * Generates a LinkedIn-style professional update about a learning topic.
 */
export const generateLearningUpdate = async (topic: string, keyPoints?: string): Promise<string> => {
  const prompt = `
    You are a professional tech influencer on a learning platform.
    Write a short, engaging, and professional "LinkedIn-style" social media post about this topic: "${topic}".
    
    Context/Key Points to include: "${keyPoints || 'I just learned this amazing new concept!'}"

    Guidelines:
    - Use emojis to make it pop (🚀, 💡, 👨‍💻).
    - Keep it under 200 words.
    - Structure: Hook line, core value/insight, call to action (e.g., "What do you think?").
    - Add 3-4 relevant hashtags at the bottom.
    - Tone: Enthusiastic, growth-oriented, and humble-brag.
    
    Return ONLY the post text.
  `;

  try {
    return await generateWithFallback(prompt);
  } catch (error) {
    return `Just finished learning about ${topic}! It's a game changer for my workflow. 🚀 #Learning #${topic.replace(/\s/g, '')} #Growth`;
  }
};
