// ... existing code ...
import type { Topic, Category, SubTopic, GroupMessage } from "../types";
import { useAppStore } from "@/store/useAppStore";
import { getVideoForTopic as getYouTubeVideo } from "./youtube-ai-service";
import { GoogleGenerativeAI } from "@google/generative-ai";

// ... existing code ...

// --- Live Room Analysis ---

export interface RoomAnalysisResult {
  summary: string;
  actionItems: {
    task: string;
    priority: "High" | "Medium" | "Low";
    reason: string;
    relevantToUser: boolean;
  }[];
}

export async function analyzeGroupSession(
  messages: GroupMessage[],
  userInterests: string[] = [],
  userRole: string = "Developer"
): Promise<RoomAnalysisResult> {
  // const { aiSettings } = useAppStore.getState();

  // 1. Prepare Context
  const recentMessages = messages.slice(-50); // Analyze last 50 messages
  const transcript = recentMessages.map(m => `${m.userName}: ${m.content}`).join("\n");

  const prompt = `
    Act as an Intelligent Project Manager and Agile Coach.
    Analyze the following group chat session context.
    
    User Profile:
    - Role: ${userRole}
    - Interests: ${userInterests.join(", ")}
    
    Transcript:
    ${transcript}
    
    Task:
    1. Summarize the key technical discussions and decisions in 2-3 sentences.
    2. Extract action items/tasks.
    3. Specifically identify tasks that are relevant to this User based on their profile.
    4. Provide the output in strict JSON format:
    {
      "summary": "...",
      "actionItems": [
        { "task": "...", "priority": "High|Medium|Low", "reason": "...", "relevantToUser": true|false }
      ]
    }
  `;

  try {
    const responseText = await generateWithFallback(prompt);
    // Attempt to parse JSON from the response (handle potential markdown ticks)
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    const jsonString = jsonMatch ? jsonMatch[0] : responseText;

    return JSON.parse(jsonString);
  } catch (error) {
    console.error("Analysis failed:", error);
    // Fallback if AI fails or JSON is invalid
    return {
      summary: "Could not generate analysis at this time.",
      actionItems: []
    };
  }
}

// Default/Fallback configuration
// Prioritize known stable endpoints

// --- Provider Implementations ---

async function generateWithGemini(prompt: string, apiKey: string, modelName: string): Promise<string> {
  const genAI = new GoogleGenerativeAI(apiKey);
  // Default to gemini-1.5-flash if invalid model passed, but try to use config
  const model = genAI.getGenerativeModel({ model: modelName || "gemini-1.5-flash" });

  const result = await model.generateContent(prompt);
  const response = await result.response;
  return response.text();
}

async function generateWithOpenAICompatible(prompt: string, apiKey: string, modelName: string, baseUrl: string): Promise<string> {
  const url = `${baseUrl}/chat/completions`;
  const payload = {
    model: modelName,
    messages: [{ role: "user", content: prompt }],
    temperature: 0.7,
  };

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
        // Note: OpenAI blocks standard browser requests due to CORS. 
        // This usually requires a backend proxy or using a provider like Groq which allows CORS.
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`API Error (${response.status}): ${JSON.stringify(errorData)}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  } catch (error: any) {
    // User explicitly requested to allow OpenAI even if it might fail CORS in some environments
    console.warn("OpenAI Request attempting...", error);
    throw error;
  }
}

// --- Main Generator Function ---

export async function generateWithFallback(prompt: string): Promise<string> {
  const { aiSettings } = useAppStore.getState();
  // distinct keys or fallback to generic 'apiKey' for legacy support
  const openaiKey = aiSettings.openaiApiKey || (aiSettings.provider === 'openai' ? aiSettings.apiKey : '');
  const groqKey = aiSettings.groqApiKey || (aiSettings.provider === 'groq' ? aiSettings.apiKey : '');
  const geminiKey = aiSettings.geminiApiKey || (aiSettings.provider === 'gemini' ? aiSettings.apiKey : '');

  // 1. Try Preferred Provider First
  try {
    if (aiSettings.provider === 'openai' && openaiKey) {
      console.log('🤖 Attempting OpenAI...');
      return await generateWithOpenAICompatible(prompt, openaiKey, "gpt-4o-mini", "https://api.openai.com/v1");
    }

    if (aiSettings.provider === 'groq' && groqKey) {
      console.log('⚡ Attempting Groq...');
      return await generateWithOpenAICompatible(prompt, groqKey, "llama-3.1-70b-versatile", "https://api.groq.com/openai/v1");
    }

    if ((aiSettings.provider === 'gemini' || aiSettings.provider === 'google') && geminiKey) {
      console.log('✨ Attempting Gemini...');
      return await generateWithGemini(prompt, geminiKey, "gemini-1.5-flash");
    }

    // If no specific key for preferred, try generic if available (backward compat)
    if (aiSettings.apiKey) {
      // Fallback to whatever was configured in the old way
      if (aiSettings.provider === 'groq') return await generateWithOpenAICompatible(prompt, aiSettings.apiKey, "llama-3.1-70b-versatile", "https://api.groq.com/openai/v1");
      if (aiSettings.provider === 'openai') return await generateWithOpenAICompatible(prompt, aiSettings.apiKey, "gpt-4o-mini", "https://api.openai.com/v1");
    }

    throw new Error("No valid API Key found for preferred provider.");

  } catch (error: any) {
    console.warn(`⚠️ Preferred provider (${aiSettings.provider}) failed:`, error.message);

    // 2. INTELLIGENT FALLBACK STRATEGY

    // Fallback: OpenAI -> Groq (Rate Limit or Failure)
    if (aiSettings.provider === 'openai' && groqKey) {
      console.log('🔄 Switching to Groq fallback...');
      try {
        return await generateWithOpenAICompatible(prompt, groqKey, "llama-3.1-70b-versatile", "https://api.groq.com/openai/v1");
      } catch (backupError) {
        console.error('❌ Backup Groq also failed.');
      }
    }

    // Fallback: Groq -> OpenAI
    if (aiSettings.provider === 'groq' && openaiKey) {
      console.log('🔄 Switching to OpenAI fallback...');
      try {
        return await generateWithOpenAICompatible(prompt, openaiKey, "gpt-4o-mini", "https://api.openai.com/v1");
      } catch (backupError) {
        console.error('❌ Backup OpenAI also failed.');
      }
    }

    console.error("❌ All AI attempts failed.");
    console.error("❌ All AI attempts failed.");
    // Throw specific error to be caught by caller
    throw new Error("All AI providers failed. Check API Keys and Network.");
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
    ],
    motivationalQuote: "The only way to do great work is to love what you do. - Steve Jobs"
  };
};

export const generateTopicsForLevel = async (topic: string, level: DifficultyLevel): Promise<Topic[]> => {
  try {
    const levelPrompt = LEVEL_PROMPTS[level];
    const prompt = `
            You are a Senior Technical Curriculum Architect.
            We are EXTENDING an existing roadmap for: "${topic}".
            
            TARGET DIFFICULTY LEVEL: **${level.toUpperCase()}**.
            ${levelPrompt}
            
            GOAL: Generate 5-8 NEW, ADVANCED modules that take the learner to the NEXT level.
            DO NOT repeat basics. Focus on advanced patterns, performance, architecture, and real-world mastery.
            
            Return ONLY a valid JSON array of Topic objects.
            IMPORTANT: Use double quotes. NO comments.
            [
                {
                    "id": "advanced-module-id",
                    "title": "Advanced Module Title",
                    "description": "Deep dive into...",
                    "estimatedTime": "1 week",
                     "prerequisites": ["Basic concepts"],
                    "progress": 0,
                    "subtopics": [
                        { "id": "adv-lesson-1", "title": "Advanced Lesson", "isCompleted": false, "type": "explanation", "estimatedMinutes": 20, "description": "..." },
                         { "id": "adv-quiz-1", "title": "Mastery Quiz", "isCompleted": false, "type": "quiz", "estimatedMinutes": 30, "description": "..." }
                    ]
                }
            ]
        `;

    const result = await generateWithFallback(prompt);
    // Extract JSON from potential markdown blocks
    const jsonMatch = result.match(/```json\n([\s\S]*?)\n```/) || result.match(/\[[\s\S]*\]/);
    const jsonStr = jsonMatch ? jsonMatch[1] || jsonMatch[0] : result;

    return JSON.parse(jsonStr) as Topic[];

  } catch (error) {
    console.error("Falling back to mock extension:", error);
    // Minimal Mock Fallback
    return [
      {
        id: `mock-ext-${Date.now()}`,
        title: `Advanced ${topic} Concepts`,
        description: "Mastering the tricky parts.",
        estimatedTime: "1 week",
        totalTimeSpent: 0,
        progress: 0,
        subtopics: []
      }
    ];
  }
};


/**
 * Simulates code execution by asking the AI to predict the output.
 * This allows "running" code in any language without a heavy browser runtime.
 */
export const simulateCodeExecution = async (code: string, language: string): Promise<string> => {
  try {
    const prompt = `
            You are a strict Code Interpreter/Compiler for ${language}.
            
            CODE TO EXECUTE:
            \`\`\`${language}
            ${code}
            \`\`\`
            
            TASK:
            1. Analyze the code logically.
            2. Predict EXACTLY what would be printed to the standard output (console).
            3. If there are errors, print the error message exactly as a compiler would.
            4. Do not provide explanations, ONLY the output.
        `;

    return await generateWithFallback(prompt);
  } catch (error) {
    return "Error: Unable to simulate execution at this time.";
  }
};


export const generateLessonContent = async (topic: Topic, subTopic: SubTopic): Promise<string> => {
  try {
    const prompt = `
    You are a **world-class expert technical author and educator**.

    TASK: Write a **Definitive, Textbook-Grade Chapter** for:
    SUBTOPIC: "${subTopic.title}"
    COURSE CONTEXT: "${topic.title}"

    1. **ANALYZE THE TOPIC TYPE**:
       - Is this a **Technical Topic** (Programming, Math, Engineering)?
         -> ACTION: Use technical depth, jargon where appropriate, and **MUST include relevant code examples**.
       - Is this a **General/Soft Skill Topic** (History, Management, Psychology, Design)?
         -> ACTION: Use an approachable, engaging tone. **DO NOT include code blocks** unless specifically relevant (e.g. data analysis). Use real-world scenarios instead.

    2. **CONTENT GUIDELINES**:
       - **Tone**: Authoritative, engaging, and professional.
       - **Format**: STRICTLY follow this structure:
         
         # ${subTopic.title}
         
         **Table of Contents**
         1. [First Section](#...)
         2. [Second Section](#...)
         ...

         ## 1. Introduction
         (Hook the reader, explain significance)

         ## 2. Core Concepts
         (Deep dive, mental models)

         ## 3. Practical Application / Examples
         (Technical: Runnable Code | General: Real-world Case Studies)

         ## 4. Advanced Nuances & Pitfalls
         (Edge cases, what pros know)

         ## 5. Summary & Key Takeaways
         
       - **Visuals**: Use Markdown for strict visual hierarchy.
         - Use \`> **Tip:**\` for helpful hints.
         - Use \`> **Warning:**\` for common mistakes.
         - Use \`> **Note:**\` for extra context.
    
    Generate the response **strictly in Markdown**.
`;

    return await generateWithFallback(prompt);
  } catch (error) {
    console.error("Falling back to mock content due to error:", error);
    await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate delay
    return getMockContent(topic);
  }
};

/**
 * Generates a concise, inspiring briefing about a topic.
 * Used for the "Teacher Mode" introduction.
 */
export const generateTopicBriefing = async (topic: string): Promise<string> => {
  try {
    const prompt = `
      You are an inspiring computer science teacher introducing a new subject: "${topic}".
      
      Goal: Give a 2-3 sentence "elevator pitch" about this topic.
      1. What is it?
      2. Why is it cool/important?
      3. What can you build with it?
      
      Tone: Energetic, encouraging, professional.
      Keep it short (under 50 words).
    `;
    return await generateWithFallback(prompt);
  } catch (error) {
    return `${topic} is a fascinating subject! Let's dive in and see what we can build together.`;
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

export const generateRoadmap = async (
  topic: string,
  level: DifficultyLevel = 'beginner',
  preferences?: { goal?: string; timeCommitment?: string }
): Promise<Category> => {
  try {
    const levelPrompt = LEVEL_PROMPTS[level];

    // Inject preferences if they exist
    const customParams = preferences
      ? `
        USER PREFERENCES:
        - Specific Goal: "${preferences.goal || 'General Mastery'}"
        - Time Commitment: "${preferences.timeCommitment || 'Standard'}"
        
        INSTRUCTION: Tailor the module titles and descriptions to align with this goal. 
        If time is low, focus on high-impact core concepts. 
        If goal is "Build X", ensure the final project matches that.
      `
      : "";

    const prompt = `
            You are a Senior Technical Curriculum Architect at a top tech company (like Google or Netflix). 
            Create the ULTIMATE, comprehensive learning roadmap for: "${topic}".
            
            DIFFICULTY LEVEL: **${level.toUpperCase()}**.
            ${levelPrompt}

            ${customParams}
            
            GOAL: Create a rigorous path that covers EVERYTHING from usage to internals.
            The user wants to MASTER this topic completely.
            
            Return ONLY a valid JSON object matching this structure.
            IMPORTANT: Use double quotes for all keys and values. NO comments. NO trailing commas. Ensure structure is exact.
            {
                "id": "kebab-case-topic-name",
                "title": "Topic Name",
                "icon": "Code", 
                "totalProgress": 0,
                "motivationalQuote": "A short, unique, inspiring quote for this specific topic.",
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

export const resolveDoubt = async (topic: string, context: string, question: string, personalNotes?: string, codeContext?: string): Promise<string> => {
  try {
    const prompt = `
        You are an expert AI tutor helping a student learn "${topic}".
        
        LESSON CONTEXT: "${context.slice(0, 1000)}..."
        
        ${personalNotes ? `USER'S PERSONAL NOTES:\n"${personalNotes}"\n(Consider these notes to understand what the user has already noted down.)` : ''}
        
        ${codeContext ? `USER'S CURRENT CODE SNIPPET:\n\`\`\`\n${codeContext}\n\`\`\`\n(The user is currently working on this code. Guide them based on this.)` : ''}

        Student Question: "${question}"
        
        Answer clearly and concisely. If the user is asking about their code, provide specific debugging help or improvements.
        `;

    return await generateWithFallback(prompt);
  } catch (error: any) {

    console.error("AI Service Error:", error);
    if (error.message.includes("API Key")) {
      return "I can't access my brain because the API Key is missing. Please add it in the Profile settings.";
    }
    return `I'm having trouble connecting to the brain right now: ${error.message || 'Unknown error'}.`;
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
  // Return default educational video
  return FALLBACK_VIDEOS.default;
}

/**
 * Generates a mind map structure for a given topic.
 * Returns nodes and edges compatible with ReactFlow.
 */
export interface MindMapData {
  nodes: { id: string; type?: string; data: { label: string }; position: { x: number; y: number } }[];
  edges: { id: string; source: string; target: string; animated?: boolean }[];
}

export const generateMindMap = async (topic: string): Promise<MindMapData> => {
  try {
    const prompt = `
      You are an expert visual thinker and educator.
      Create a detailed mind map for the topic: "${topic}".
      
      Goal: Visualize the core concepts, relationships, and hierarchy.
      
      Return a valid JSON object with 'nodes' and 'edges' tailored for a graph visualization library (like ReactFlow/Mermaid).
      
      Requirements:
      1. **Nodes**: 
         - 'id': unique string.
         - 'data': { 'label': "Short concept name" }.
         - 'type': 'default' (or 'input' for root, 'output' for leaves if you want).
         - 'position': { 'x': 0, 'y': 0 } (Calculated layout is preferred, but you can provide rough spread logic, e.g. radial).
           *IMPORTANT*: You can just provide {x:0, y:0} for all, I will use a layout engine (Dagre) to organize them.
      2. **Edges**:
         - 'id': unique string (e.g., "e1-2").
         - 'source': source node id.
         - 'target': target node id.
      
      Structure:
      - Root node: "${topic}".
      - Level 1: Main categories (4-6 nodes).
      - Level 2: Details for each category (2-3 per category).
      
      Return ONLY valid JSON.
      {
        "nodes": [{ "id": "1", "data": { "label": "${topic}" }, "position": { "x": 0, "y": 0 }, "type": "input" }, ...],
        "edges": [...]
      }
    `;

    const result = await generateWithFallback(prompt);
    // Extract JSON from potential markdown blocks
    const jsonMatch = result.match(/```json\n([\s\S]*?)\n```/) || result.match(/{[\s\S]*}/);
    const jsonStr = jsonMatch ? jsonMatch[1] || jsonMatch[0] : result;

    return JSON.parse(jsonStr) as MindMapData;

  } catch (error) {
    console.error("Mind map generation failed:", error);
    // Fallback Mock Data
    return {
      nodes: [
        { id: '1', type: 'input', data: { label: topic }, position: { x: 0, y: 0 } },
        { id: '2', data: { label: 'Concepts' }, position: { x: 0, y: 0 } },
        { id: '3', data: { label: 'Examples' }, position: { x: 0, y: 0 } },
        { id: '4', data: { label: 'History' }, position: { x: 0, y: 0 } },
      ],
      edges: [
        { id: 'e1-2', source: '1', target: '2', animated: true },
        { id: 'e1-3', source: '1', target: '3', animated: true },
        { id: 'e1-4', source: '1', target: '4', animated: true },
      ]
    };
  }
};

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
