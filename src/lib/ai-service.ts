import { GoogleGenerativeAI } from "@google/generative-ai";
import type { Topic, Category } from "../types";
import { useAppStore } from "@/store/useAppStore";

// Default/Fallback configuration
const DEFAULT_GEMINI_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const DEFAULT_MODELS = ["gemini-pro", "gemini-1.5-pro"];

// --- Provider Implementations ---

async function generateWithGemini(prompt: string, apiKey: string, modelName: string): Promise<string> {
  const genAI = new GoogleGenerativeAI(apiKey);
  // Use the model name directly - the SDK will handle the API version
  const model = genAI.getGenerativeModel({
    model: modelName || "gemini-pro"
  });

  const result = await model.generateContent(prompt);
  const response = await result.response;
  return response.text();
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
      model: modelName || "gpt-3.5-turbo",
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

async function generateWithFallback(prompt: string): Promise<string> {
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
      // PRIORITY: User's key from Profile settings
      if (apiKey && apiKey.trim()) {
        console.log('✅ Using USER Gemini key from Profile settings');
        const userModel = (model || 'gemini-1.5-flash').trim(); // Trim spaces!
        try {
          return await generateWithGemini(prompt, apiKey.trim(), userModel);
        } catch (error: any) {
          console.error('❌ User Gemini key failed:', error.message);
          throw new Error(`Your API key failed: ${error.message}. Please check your key in Profile settings.`);
        }
      }

      // FALLBACK: Default key from .env
      if (DEFAULT_GEMINI_KEY) {
        console.log('⚠️ Using DEFAULT Gemini key from .env (user key not set)');
        let lastError;
        for (const m of DEFAULT_MODELS) {
          try {
            return await generateWithGemini(prompt, DEFAULT_GEMINI_KEY, m);
          } catch (e: any) {
            console.warn(`Model ${m} failed:`, e.message);
            lastError = e;
          }
        }
        throw lastError;
      }

      // NO KEY AVAILABLE
      throw new Error("No Gemini API Key found. Please add one in Profile → AI Configuration");
    }

    throw new Error("Invalid Provider Configuration");

  } catch (error: any) {
    console.error("❌ AI Generation Failed:", error.message);
    throw error; // Re-throw to trigger mock fallback in the caller functions
  }
}

export const generateLessonContent = async (topic: Topic): Promise<string> => {
  try {
    const prompt = `
You are an expert programming instructor. Your job is to create a clear, accurate, and highly user-friendly lesson in Markdown about the topic: "${topic.title}".

### Goals
- Teach the concept to an absolute beginner.
- Keep explanations accurate but simple.
- Make the user feel supported and confident.

### Lesson Structure (Markdown Required)
# ${topic.title}

## 1. Introduction
- Give a simple, engaging explanation of what this topic is and why it matters.
- Avoid jargon unless you explain it.

## 2. Key Concepts
- Present the essential ideas in clean bullet points.
- Keep each point short and understandable.

## 3. Code Examples
- Provide **two or more** runnable, real-world examples.
- Use comments to explain what's happening.
- If multiple languages apply, choose the most beginner-friendly (default: JavaScript unless topic suggests otherwise).

## 4. Real-World Analogy
- Give an analogy that makes the concept intuitive.
- Should be short and memorable.

## 5. Interactive Check
- Ask **one thinking question** that helps the user verify understanding.
- Keep it non-technical and friendly.

---

### Style Rules
- Word count: **350–500 words**.
- Tone: Encouraging, warm, and beginner-friendly.
- Use simple sentences and avoid over-explaining.
- Never output extra commentary — only the lesson in Markdown.

### Additional Quality Requirements
- Ensure accuracy and avoid hallucinations.
- Prioritize readability and logical flow.
- If the topic is abstract, ground it with examples.
- If the topic has prerequisites, briefly mention them.

---
Generate the final response strictly in Markdown.
`;


    return await generateWithFallback(prompt);
  } catch (error) {
    console.error("Falling back to mock content due to error:", error);
    await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate delay
    return getMockContent(topic);
  }
};

export const generateRoadmap = async (topic: string): Promise<Category> => {
  try {
    const prompt = `
            Create a structured learning roadmap for the topic: "${topic}".
            Return ONLY a valid JSON object matching the following structure.
            
            Structure:
            {
                "id": "kebab-case-topic-name",
                "title": "Topic Name",
                "icon": "Code", 
                "totalProgress": 0,
                "topics": [
                    {
                        "id": "subtopic-id",
                        "title": "Subtopic Title",
                        "progress": 0,
                        "subtopics": [
                            { "id": "lesson-id", "title": "Lesson Title", "isCompleted": false, "type": "explanation" },
                            { "id": "practical-id", "title": "Practical Title", "isCompleted": false, "type": "code" }
                        ]
                    }
                ]
            }

            Requirements:
            - Create 6-8 main modules (topics).
            - Each module should have 4-6 lessons (subtopics).
            - "icon" should be one of: "Code", "Atom", "Layout", "Server", "Database", "Smartphone".
            - "type" should alternate between "explanation" and "code".
        `;

    const text = await generateWithFallback(prompt);
    const jsonString = text.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(jsonString) as Category;

  } catch (error) {
    console.error("Falling back to mock roadmap due to error:", error);
    await new Promise(resolve => setTimeout(resolve, 1500));
    return getMockRoadmap(topic);
  }
};

// ... Mock Data Helpers (Keep existing implementations below) ...
const getMockRoadmap = (topic: string): Category => {
  return {
    id: topic.toLowerCase().replace(/\s+/g, '-'),
    title: topic,
    icon: 'Code',
    totalProgress: 0,
    topics: [
      {
        id: 'basics',
        title: `${topic} Fundamentals`,
        progress: 0,
        subtopics: [
          { id: 'intro', title: `Introduction to ${topic}`, isCompleted: false, type: 'explanation' },
          { id: 'setup', title: 'Setting up Environment', isCompleted: false, type: 'code' },
        ]
      },
      {
        id: 'core-concepts',
        title: 'Core Concepts',
        progress: 0,
        subtopics: [
          { id: 'syntax', title: 'Syntax & Structure', isCompleted: false, type: 'explanation' },
          { id: 'data-types', title: 'Data Types & Variables', isCompleted: false, type: 'code' },
          { id: 'control-flow', title: 'Control Flow', isCompleted: false, type: 'example' },
        ]
      },
      {
        id: 'advanced',
        title: 'Advanced Topics',
        progress: 0,
        subtopics: [
          { id: 'functions', title: 'Functions & Modules', isCompleted: false, type: 'explanation' },
          { id: 'oop', title: 'Object Oriented Programming', isCompleted: false, type: 'code' },
        ]
      }
    ]
  };
};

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

export const getVideoForTopic = async (topic: string): Promise<string> => {
  // AI often generates fake video IDs, so we'll use curated fallback videos directly
  console.log('🎥 Getting video for topic:', topic);
  const videoId = getFallbackVideo(topic);
  console.log('✅ Using fallback video ID:', videoId);
  return videoId;

  /* Disabled AI video generation - it returns fake IDs
  try {
      const prompt = `
      You are a YouTube search expert. Find ONE real, existing YouTube video that teaches "${topic}".
      
      Return ONLY the 11-character video ID (e.g., "dQw4w9WgXcQ").
      
      Choose from popular educational channels:
      - FreeCodeCamp
      - Traversy Media  
      - Programming with Mosh
      - The Net Ninja
      - Fireship
      
      Return ONLY the ID, nothing else.
      `;
      
      const response = await generateWithFallback(prompt);
      console.log('🎥 Raw AI video response:', response);
      
      // Extract video ID from various formats
      let videoId = response.trim();
      
      // If it's a full URL, extract the ID
      const urlMatch = videoId.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
      if (urlMatch) {
          videoId = urlMatch[1];
      }
      
      // Clean up any extra text (remove quotes, spaces, newlines)
      videoId = videoId.replace(/["\s\n\r]/g, '');
      
      // Validate: YouTube video IDs are exactly 11 characters
      if (videoId.length === 11 && /^[a-zA-Z0-9_-]+$/.test(videoId)) {
          console.log('✅ Valid video ID from AI:', videoId);
          return videoId;
      }
      
      // AI failed - use fallback
      console.warn('⚠️ AI returned invalid ID, using fallback');
      return getFallbackVideo(topic);
      
  } catch (error) {
      console.warn("AI failed to get video, using fallback:", error);
      return getFallbackVideo(topic);
  }
  */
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
