import { useAppStore } from '../store/useAppStore';

// --- FREE AI PROVIDERS (No Gemini) ---
// 1. Groq: Ultra-fast, 14,400 requests/day FREE
// 1. Groq: Ultra-fast, requires API key (free tier available)
// 2. Hugging Face: 300 requests/hour FREE
// 3. OpenAI: Fallback (requires API key)

// --- Provider Implementations ---

async function generateWithGroq(prompt: string, apiKey: string = '', modelName: string = 'llama-3.3-70b-versatile'): Promise<string> {
  // Groq requires API key - get free key at https://console.groq.com
  if (!apiKey || apiKey === 'gsk_free_tier') {
    throw new Error('Groq requires an API key. Get one free at https://console.groq.com');
  }

  const modelsToTry = [
    modelName || 'llama-3.3-70b-versatile',
    'llama-3.1-8b-instant',      // Fastest, 14,400 req/day
    'llama-3.3-70b-versatile',   // Most capable
    'mixtral-8x7b-32768',        // Good balance
  ];

  const uniqueModels = [...new Set(modelsToTry)];
  let lastError = null;

  for (const m of uniqueModels) {
    try {
      console.log(`🚀 Attempting Groq model: ${m}...`);

      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: m,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7,
          max_tokens: 2048,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Groq API error (${response.status}): ${errorText}`);
      }

      const data = await response.json();
      console.log(`✅ Success with Groq ${m}`);
      return data.choices[0].message.content;
    } catch (error: any) {
      lastError = error;
      console.warn(`⚠️ Groq ${m} failed: ${error.message.substring(0, 100)}...`);
      continue;
    }
  }

  throw lastError || new Error('All Groq models failed');
}

async function generateWithHuggingFace(prompt: string, apiKey: string = '', modelName: string = 'mistralai/Mistral-7B-Instruct-v0.2'): Promise<string> {
  // Hugging Face Inference API: 300 requests/hour FREE
  // Popular models: mistralai/Mistral-7B-Instruct-v0.2, meta-llama/Llama-3.2-3B-Instruct

  const modelsToTry = [
    modelName || 'mistralai/Mistral-7B-Instruct-v0.2',
    'mistralai/Mistral-7B-Instruct-v0.2',
    'meta-llama/Llama-3.2-3B-Instruct',
    'google/flan-t5-large',
  ];

  const uniqueModels = [...new Set(modelsToTry)];
  let lastError = null;

  for (const m of uniqueModels) {
    try {
      console.log(`🤗 Attempting Hugging Face model: ${m}...`);

      const response = await fetch(`https://api-inference.huggingface.co/models/${m}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey || ''}`, // Optional, higher limits with API key
        },
        body: JSON.stringify({
          inputs: prompt,
          parameters: {
            max_new_tokens: 1024,
            temperature: 0.7,
            return_full_text: false,
          },
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HuggingFace API error (${response.status}): ${errorText}`);
      }

      const data = await response.json();
      console.log(`✅ Success with HuggingFace ${m}`);

      // Handle different response formats
      if (Array.isArray(data) && data[0]?.generated_text) {
        return data[0].generated_text;
      } else if (data.generated_text) {
        return data.generated_text;
      } else if (typeof data === 'string') {
        return data;
      }

      throw new Error('Unexpected response format from HuggingFace');
    } catch (error: any) {
      lastError = error;
      console.warn(`⚠️ HuggingFace ${m} failed: ${error.message.substring(0, 100)}...`);
      continue;
    }
  }

  throw lastError || new Error('All HuggingFace models failed');
}

async function generateWithOpenAICompatible(prompt: string, apiKey: string, modelName: string, baseUrl: string): Promise<string> {
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: modelName,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 2048,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI API error (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

// --- Main Generation Function with Fallback ---

export async function generateWithFallback(
  prompt: string,
  options?: { provider?: string; model?: string }
): Promise<string> {
  const { aiSettings } = useAppStore.getState();

  const preferredProvider = options?.provider || aiSettings.provider;
  const preferredModel = options?.model || aiSettings.model;

  const openaiKey = aiSettings.openaiApiKey || (aiSettings.provider === 'openai' ? aiSettings.apiKey : '');
  const groqKey = aiSettings.groqApiKey || '';

  // Helper to try Groq
  const tryGroq = async () => {
    if (groqKey) {
      console.log(`🚀 Attempting Groq...`);
      // Force a Groq-compatible model if the requested one is clearly OpenAI or generic
      const safeModel = (preferredModel?.includes('gpt') || !preferredModel)
        ? 'llama-3.1-8b-instant'
        : preferredModel;

      return await generateWithGroq(prompt, groqKey, safeModel);
    }
    throw new Error("Groq API key missing");
  };



  // Helper to try OpenAI
  const tryOpenAI = async () => {
    if (openaiKey) {
      console.log(`🤖 Attempting OpenAI...`);
      return await generateWithOpenAICompatible(prompt, openaiKey, preferredModel || "gpt-4o-mini", "https://api.openai.com/v1");
    }
    throw new Error("OpenAI API key missing");
  };

  try {
    // 1. If Groq is preferred (or Gemini/Google legacy), try Groq FIRST
    if (preferredProvider === 'groq' || preferredProvider === 'gemini' || preferredProvider === 'google') {
      try {
        return await tryGroq();
      } catch (e: any) {
        console.warn(`Groq preferred failed: ${e.message}, falling back to OpenAI...`);
        // Fallback to OpenAI if Groq fails
        if (openaiKey) {
          return await tryOpenAI();
        }
      }
    }

    // 2. If OpenAI is preferred, use OpenAI directly with GPT-4o-mini
    if (preferredProvider === 'openai') {
      try {
        return await tryOpenAI();
      } catch (e: any) {
        console.warn(`OpenAI failed: ${e.message}, falling back to Groq...`);
        // Fallback to Groq if OpenAI fails
        if (groqKey) {
          return await tryGroq();
        }
      }
    }

    // 3. Default: Try OpenAI first, then Groq
    if (openaiKey) {
      try {
        return await tryOpenAI();
      } catch (e: any) {
        console.warn(`OpenAI fallback failed: ${e.message}`);
      }
    }

    if (groqKey) {
      try {
        return await tryGroq();
      } catch (e) {
        console.warn('Groq fallback failed');
      }
    }

    throw new Error("All AI providers failed. Check your API keys in Settings.");

  } catch (error: any) {
    console.error("❌ All AI attempts failed:", error.message);
    throw new Error(`All AI providers failed: ${error.message}`);
  }
}

// --- Helper Functions ---

export async function generateCourseContent(
  topic: string,
  description: string
): Promise<string> {
  try {
    const prompt = `Generate a comprehensive course outline for the following topic:
    
    Topic: ${topic}
    Description: ${description}
    
    Create a structured course with:
    - 3-5 main modules
    - 3-5 topics per module
    - 3-5 lessons per topic
    
    Format the response as a JSON object with this structure:
    {
      "modules": [
        {
          "title": "Module Title",
          "description": "Module description",
          "topics": [
            {
              "title": "Topic Title",
              "description": "Topic description",
              "lessons": [
                {
                  "title": "Lesson Title",
                  "description": "Lesson description"
                }
              ]
            }
          ]
        }
      ]
    }
    
    Generate the response **strictly in JSON format**.
    `;

    return await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
  } catch (error) {
    console.error("Falling back to mock content due to error:", error);
    await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate delay
    return getMockCourseContent(topic);
  }
}

export async function generateTopicIntro(topic: string): Promise<string> {
  try {
    const prompt = `Write a brief, engaging introduction for the topic: "${topic}".
      Tone: Energetic, encouraging, professional.
      Keep it short (under 50 words).
    `;
    return await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
  } catch (error) {
    return `${topic} is a fascinating subject! Let's dive in and see what we can build together.`;
  }
}

export async function generateDailyQuote(): Promise<string> {
  try {
    const prompt = `Generate a motivational quote about learning, growth, or perseverance.
      Do not use common overused quotes. Be original and creative.
      No quotation marks in the output.
    `;
    return await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
  } catch (error) {
    return "Consistency is the compound interest of self-improvement.";
  }
}

// Alias for compatibility
export const getDailyQuote = generateDailyQuote;

export async function generateTopicsForLevel(category: string, level: string): Promise<any> {
  try {
    const prompt = `Generate 3-5 topics for a ${level} level course on ${category}.
    Return STRICT JSON array with objects containing: title, description, estimatedHours.
    Do NOT output conversational text. ONLY output the JSON array.
    Example: [{"title": "Topic 1", "description": "Description", "estimatedHours": 2}]`;

    const response = await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
    const cleanJson = response.replace(/```json/g, '').replace(/```/g, '').trim();
    // Try to find the start of the array if there's header text
    const jsonStart = cleanJson.indexOf('[');
    const jsonEnd = cleanJson.lastIndexOf(']');
    if (jsonStart !== -1 && jsonEnd !== -1) {
      return JSON.parse(cleanJson.substring(jsonStart, jsonEnd + 1));
    }
    return JSON.parse(cleanJson);
  } catch (error) {
    console.error("Error generating topics:", error);
    return [
      { title: `Introduction to ${category}`, description: `Learn the basics of ${category}`, estimatedHours: 2 },
      { title: `Core Concepts`, description: `Master fundamental concepts`, estimatedHours: 3 },
      { title: `Practical Applications`, description: `Apply your knowledge`, estimatedHours: 4 }
    ];
  }
}




// ... Mock Data Helpers (Keep existing implementations below) ...

function getMockCourseContent(topic: string): string {
  return JSON.stringify({
    modules: [
      {
        title: `Introduction to ${topic}`,
        description: `Learn the fundamentals of ${topic}`,
        topics: [
          {
            title: "Getting Started",
            description: "Basic concepts and setup",
            lessons: [
              { title: "What is " + topic + "?", description: "Overview and introduction" },
              { title: "Setting Up Your Environment", description: "Installation and configuration" },
              { title: "Your First Steps", description: "Hands-on introduction" }
            ]
          }
        ]
      },
      {
        title: `Core Concepts of ${topic}`,
        description: `Deep dive into ${topic} fundamentals`,
        topics: [
          {
            title: "Essential Principles",
            description: "Key concepts you need to know",
            lessons: [
              { title: "Principle 1", description: "First core principle" },
              { title: "Principle 2", description: "Second core principle" },
              { title: "Principle 3", description: "Third core principle" }
            ]
          }
        ]
      },
      {
        title: `Advanced ${topic}`,
        description: `Master advanced techniques`,
        topics: [
          {
            title: "Advanced Techniques",
            description: "Take your skills to the next level",
            lessons: [
              { title: "Advanced Technique 1", description: "First advanced concept" },
              { title: "Advanced Technique 2", description: "Second advanced concept" },
              { title: "Best Practices", description: "Industry standards and tips" }
            ]
          }
        ]
      }
    ]
  });
}

export async function generateLessonContent(
  topic: string,
  lesson: string
): Promise<string> {
  const prompt = `You are an expert universal instructor. Create a comprehensive, deep-dive text-based lesson for:
    Topic: ${topic}
    Lesson: ${lesson}
    
    Format: Markdown (use Headers, Bold, Lists, Code Blocks where appropriate).
    Tone: Professional, engaging, and extremely detailed.
    
    IMPORTANT: Dynamically structure this lesson based on the *nature* of the topic.
    - If it's **Programming/Dev**: Include core concepts, syntax, deep-dive implementation details, and robust code examples with line-by-line explanations.
    - If it's **Mathematics/Science**: Include formulas, step-by-step derivations, conceptual visualization, and problem-solving examples.
    - If it's **History/Theory**: Include timelines, key figures, cause-effect analysis, and critical arguments.
    
    Your goal is to provide the *best possible learning resource* for this specific subject without being constrained by a rigid template.
    
    Requirements:
    1. **Deep Dive**: Do not just skim surface levels. Explain *why* and *how*.
    2. **Practicality**: Always include real-world applications or examples relevant to the field.
    3. **Clarity**: Use emojis to flag important sections (e.g., 💡 for insights, ⚠️ for warnings).
    4. **Engagement**: End with a challenge or thought experiment suitable for the topic.
    
    Generate the full lesson content now.`;

  try {
    return await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
  } catch (error) {
    console.error("Error generating lesson content:", error);
    return `## ${lesson}\n\n### Overview\n\nContent for "${lesson}" in topic "${topic}" will be generated soon. Please try again or check your AI provider settings.\n\n### Key Concepts\n\n- Concept 1\n- Concept 2\n- Concept 3\n\n### Practice\n\nTry implementing these concepts in your own projects!`;
  }
}

export async function generateAIResponse(
  userMessage: string,
  context?: string
): Promise<string> {
  try {
    const prompt = `
        You are a helpful AI learning assistant. The user said: "${userMessage}"
        ${context ? `Context: ${context}` : ''}
        
        Answer clearly and concisely. If the user is asking about their code, provide specific debugging help or improvements.
        `;

    return await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
  } catch (error: any) {

    console.error("AI Service Error:", error);
    return "I'm having trouble connecting to the AI service right now. Please check your API keys in the Profile settings or try again later.";
  }
}

// --- Quiz Functions ---

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number; // Index of correct option
  explanation?: string;
  type?: 'mcq' | 'true-false' | 'code-analysis';
}

export interface QuizEvaluation {
  score: number;
  totalQuestions: number;
  feedback: string;
  correctAnswers: number;
}

export async function generateQuiz(
  topic: any,
  subTopic: any,
  scope: 'lesson' | 'module' | 'course' = 'lesson'
): Promise<QuizQuestion[]> {
  try {
    const prompt = `Generate a ${scope} level quiz for:
    Topic: ${topic.title}
    Subtopic: ${subTopic.title}
    
    Create 5 multiple choice questions.
    Return STRICT JSON array of objects with this structure:
    {
      "id": "1",
      "question": "Question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": 0, (index of correct option 0-3)
      "explanation": "Why this is correct"
    }`;

    const response = await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
    const cleanJson = response.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(cleanJson);
  } catch (error) {
    console.error("Quiz Generation Failed", error);
    // Fallback Mock Quiz
    return [
      {
        id: "1",
        question: `What is the main purpose of ${subTopic.title}?`,
        options: ["To confuse beginners", "To solve specific problems", "To increase complexity", "None of the above"],
        correctAnswer: 1,
        explanation: "It is designed to solve specific domain problems effectively."
      },
      {
        id: "2",
        question: "Which keyword is most associated with this topic?",
        options: ["function", "class", "var", "const"],
        correctAnswer: 0,
        explanation: "Functions are fundamental to this concept."
      }
    ];
  }
}

export async function evaluateQuiz(
  _topic: any,
  _subTopic: any,
  questions: QuizQuestion[],
  userAnswers: Record<string, string>
): Promise<QuizEvaluation> {
  let correctCount = 0;

  questions.forEach(q => {
    // userAnswers[q.id] comes as a string key of the option? Or index?
    // Usually Setup: user selects option text or index. 
    // Assuming UI passes the option string or index. Let's assume index string for safety or text match.
    // If we assume standard UI, let's verify.
    // Actually, for simplicity in local processing:
    const selected = userAnswers[q.id];
    // If selected is "0" or 0
    if (String(selected) === String(q.correctAnswer)) {
      correctCount++;
    } else if (q.options[q.correctAnswer] === selected) {
      correctCount++;
    }
  });

  const score = (correctCount / questions.length) * 100;

  let feedback = "";
  if (score >= 80) feedback = "Excellent work! You have mastered this topic.";
  else if (score >= 50) feedback = "Good effort, but review the material to strengthen your understanding.";
  else feedback = "We recommend going through the lesson again before moving forward.";

  return {
    score,
    totalQuestions: questions.length,
    correctAnswers: correctCount,
    feedback
  };
}

// --- Video Notes Function ---

export async function generateVideoNotes(topicTitle: string, videoTitle: string): Promise<string> {
  try {
    const prompt = `You are an expert AI tutor. Analyze the following request and generate highly detailed study notes.
    Topic: "${topicTitle}"
    Video Title: "${videoTitle}"
    
    Content Requirement:
    - **Adaptive Structure**: Organize the notes in the way that best fits this specific topic. 
      (e.g., if it's a coding tutorial, emphasize code blocks and syntax; if it's a conceptual talk, emphasize arguments and abstract models).
    - **Detail Level**: Extremely High. Provide deep dives, definitions, and extensive explanations.
    - **Key Sections**: Ensure you cover the Executive Summary, Core Concepts, Technical Details (if applicable), and Actionable Takeaways.
    
    Tone: Expert, educational, and thorough. Use Markdown formatting and emojis to enhance readability.
    
    Generate the notes now.`;

    return await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
  } catch (error) {
    return "## AI Notes\n\n*Unable to generate notes at this time.*";
  }
}

// --- Roadmap Generation ---

export interface RoadmapLevel {
  id: string;
  title: string;
  description: string;
  topics: {
    title: string;
    description: string;
    estimatedHours: number;
    lessons: {
      title: string;
      description: string;
      estimatedMinutes: number;
    }[];
  }[];
}

export async function generateRoadmap(topic: string, duration: string, level: string, goal?: string): Promise<RoadmapLevel[]> {
  try {
    const prompt = `
You are a world-class curriculum architect and senior computer science educator.
You design elite learning roadmaps used by top universities, tech companies, and self-taught experts.

━━━━━━━━━━━━━━━━━━━━━━
INPUT PARAMETERS
━━━━━━━━━━━━━━━━━━━━━━
Topic: "${topic}"
Duration: "${duration}"
Learner Level: "${level}"  // beginner | intermediate | advanced
${goal ? `Learner Goal: "${goal}"` : ""}

━━━━━━━━━━━━━━━━━━━━━━
CORE OBJECTIVE
━━━━━━━━━━━━━━━━━━━━━━
Create the **highest-quality, mastery-focused learning roadmap** for the given topic and level.

This roadmap must:
- Be **structured, progressive, and logically sequenced**
- Avoid overwhelming the learner
- Build strong fundamentals before advanced concepts
- Be suitable for **real-world skill building**, not just theory
- Match the learner's level EXACTLY (no gaps, no fluff)

━━━━━━━━━━━━━━━━━━━━━━
LEVEL-SPECIFIC RULES
━━━━━━━━━━━━━━━━━━━━━━
If Level = "beginner":
- Assume ZERO prior knowledge
- Focus on intuition, fundamentals, and mental models
- Avoid jargon unless explained clearly

If Level = "intermediate":
- Assume basic familiarity with the topic
- Focus on depth, practical usage, and internal understanding
- Introduce trade-offs and best practices

If Level = "advanced":
- Assume strong fundamentals
- Focus on system design, internals, optimization, scalability, and edge cases
- Include real-world and production-level thinking

━━━━━━━━━━━━━━━━━━━━━━
ROADMAP STRUCTURE RULES
━━━━━━━━━━━━━━━━━━━━━━
1. Divide the roadmap into **3 to 5 modules** (no more, no less)
2. Each module must:
   - Have a clear learning objective
   - Represent a meaningful phase of mastery
3. Each module must contain **2 to 4 topics**
4. Each topic must contain **2 to 4 lessons**
5. Lessons must be:
   - Specific and actionable
   - Ordered from simple → complex
   - Focused on ONE clear idea

━━━━━━━━━━━━━━━━━━━━━━
TIME ESTIMATION RULES
━━━━━━━━━━━━━━━━━━━━━━
- estimatedHours: realistic effort to complete the topic
- estimatedMinutes: 20–45 minutes per lesson
- Total roadmap duration should reasonably align with "${duration}"

━━━━━━━━━━━━━━━━━━━━━━
OUTPUT FORMAT (STRICT)
━━━━━━━━━━━━━━━━━━━━━━
❗ VERY IMPORTANT ❗
- Return **ONLY valid JSON**
- DO NOT include explanations, markdown, or comments
- DO NOT wrap the JSON in backticks
- Output must be a **JSON array**

━━━━━━━━━━━━━━━━━━━━━━
REQUIRED JSON SCHEMA
━━━━━━━━━━━━━━━━━━━━━━
[
  {
    "id": "module-1",
    "title": "Module Title",
    "description": "What the learner will master in this module",
    "topics": [
      {
        "title": "Topic Title",
        "description": "Why this topic matters",
        "estimatedHours": 2,
        "lessons": [
          {
            "title": "Lesson Title",
            "description": "Clear, specific learning objective",
            "estimatedMinutes": 30
          }
        ]
      }
    ]
  }
]

━━━━━━━━━━━━━━━━━━━━━━
QUALITY CHECK (INTERNAL)
━━━━━━━━━━━━━━━━━━━━━━
Before finalizing, ensure:
- Logical progression across modules
- No missing foundational steps
- No duplicated concepts
- Clear increase in complexity
- Professional, curriculum-grade clarity

Now generate the roadmap.
`;


    const response = await generateWithFallback(prompt, { provider: 'openai', model: 'gpt-4o-mini' });
    const cleanJson = response.replace(/```json/g, '').replace(/```/g, '').trim();

    // Improved JSON extraction
    const jsonStart = cleanJson.indexOf('[');
    const jsonEnd = cleanJson.lastIndexOf(']');
    if (jsonStart !== -1 && jsonEnd !== -1) {
      return JSON.parse(cleanJson.substring(jsonStart, jsonEnd + 1));
    }

    return JSON.parse(cleanJson);
  } catch (error) {
    console.error("Roadmap Generation Failed", error);
    // Fallback Mock Roadmap
    return [
      {
        id: "stage-1",
        title: "Foundations",
        description: `Core concepts of ${topic}`,
        topics: [
          {
            title: "Introduction",
            description: "Basic overview",
            estimatedHours: 2,
            lessons: [
              { title: "What is " + topic + "?", description: "Introduction to the core concepts", estimatedMinutes: 30 },
              { title: "History and Trends", description: "Evolution of the field", estimatedMinutes: 30 }
            ]
          },
          {
            title: "Setup",
            description: "Environment configuration",
            estimatedHours: 1,
            lessons: [
              { title: "Installation Guide", description: "Step-by-step setup", estimatedMinutes: 30 },
              { title: "Configuration", description: "Setting up your tools", estimatedMinutes: 30 }
            ]
          }
        ]
      },
      {
        id: "stage-2",
        title: "Core Skills",
        description: "Essential techniques",
        topics: [
          {
            title: "Key Concepts",
            description: "Fundamental principles",
            estimatedHours: 4,
            lessons: [
              { title: "Deep Dive into Basics", description: "Understanding the core", estimatedMinutes: 45 },
              { title: "Syntax and Structure", description: "How it works in practice", estimatedMinutes: 45 }
            ]
          },
          {
            title: "Practice",
            description: "Hands-on exercises",
            estimatedHours: 3,
            lessons: [
              { title: "First Project", description: "Building something simple", estimatedMinutes: 60 },
              { title: "Intermediate Exercises", description: "Testing your knowledge", estimatedMinutes: 60 }
            ]
          }
        ]
      }
    ];
  }
}

// --- Dashboard Assistant Types ---

export async function generateTopicBriefing(topic: string): Promise<string> {
  try {
    const prompt = `Provide a short, 2-sentence briefing on the current state of "${topic}".
    Focus on why it's important to learn right now.`;
    return await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
  } catch (error) {
    return `${topic} is a rapidly evolving field with high demand in the industry. Mastering it opens up numerous opportunities.`;
  }
}

// --- Group Session Analysis ---

export interface RoomAnalysisResult {
  summary: string;
  topicsDiscussed: string[];
  suggestedResources: string[];
  sentiment: 'positive' | 'neutral' | 'constructive';
  actionItems: {
    task: string;
    reason: string;
    priority: 'High' | 'Medium' | 'Low';
    relevantToUser: boolean;
  }[];
}

export async function analyzeGroupSession(
  messages: any[],
  userInterests: string[],
  userRole: string
): Promise<RoomAnalysisResult> {
  try {
    const transcript = messages.map(m => `${m.user}: ${m.text}`).join('\n');

    const prompt = `Analyze this study group session transcript:
    "${transcript.substring(0, 2000)}..." (truncated)
    
    User Context:
    Role: ${userRole}
    Interests: ${userInterests.join(', ')}
    
    Provide:
    1. A brief summary of the conversation.
    2. List of key topics discussed.
    3. Suggested learning resources (generic titles).
    4. Overall sentiment of the room.
    5. Specific Action Items/Tasks. For each task, indicate if it's "relevantToUser" based on their Role/Interests.
    
    Return STRICT JSON:
    {
      "summary": "...",
      "topicsDiscussed": ["..."],
      "suggestedResources": ["..."],
      "sentiment": "positive",
      "actionItems": [
        {
          "task": "Task title",
          "reason": "Why this is a good task",
          "priority": "High/Medium/Low",
          "relevantToUser": true/false
        }
      ]
    }`;

    const response = await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
    const cleanJson = response.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(cleanJson);
  } catch (error) {
    console.error("Room Analysis Error:", error);
    return {
      summary: "Session analysis unavailable due to a connection error.",
      topicsDiscussed: ["General Discussion"],
      suggestedResources: [],
      sentiment: "neutral",
      actionItems: []
    };
  }
}

// --- Doubt Solver ---

export async function resolveDoubt(
  topicTitle: string,
  contextContent: string,
  userQuestion: string,
  personalNotes?: string,
  codeContext?: string
): Promise<string> {
  try {
    // If code context is present, switch to specific "Code Debugger" persona
    const isCodeFocused = !!codeContext;

    const systemPrompt = isCodeFocused
      ? `You are an expert Code Debugger and Tutor.
         The user is asking about a specific piece of code from the lesson "${topicTitle}".
         
         Target Code:
         \`\`\`
         ${codeContext}
         \`\`\`
         
         Your Goal:
         1. Analyze the code specifically.
         2. Answer the user's question "${userQuestion}" in the context of this code.
         3. Explain *why* the code works this way.
         4. If there are errors, point them out and provide the fix.
         
         Keep the answer focused strictly on the code.`
      : `You are a helpful AI Tutor for the topic "${topicTitle}".
         Context from lesson:
         ${contextContent.substring(0, 1500)}...
         ${personalNotes ? `User's Personal Notes: ${personalNotes}` : ''}
         
         Answer the user's question: "${userQuestion}"
         
         Be encouraging, clear, and educational.`;

    return await generateWithFallback(systemPrompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
  } catch (error) {
    return "I'm having trouble connecting to the AI right now. Please try again.";
  }
}

// --- Code Simulation ---

export async function simulateCodeExecution(code: string, language: string): Promise<string> {
  try {
    const prompt = `Act as a strict ${language} console/interpreter.
    Execute this code and return ONLY the raw output.
    
    Rules:
    1. Do NOT wrap in markdown blocks (no \`\`\`).
    2. Do NOT add explanations like "Here is the output".
    3. Do NOT summarize what the code does.
    4. If there is an error, output the error message exactly as a compiler/interpreter would.
    
    Code:
    ${code}
    
    Output:`;

    // Use a smarter model for code execution if possible
    const response = await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.3-70b-versatile' });
    return response.replace(/```/g, '').trim();
  } catch (error) {
    return "Error: Unable to simulate execution at this time.";
  }
}

// Sanitize data before syncing to Firestore
export async function generateMindMap(topic: string): Promise<{ nodes: any[]; edges: any[] }> {
  try {
    const prompt = `Generate a mind map for the topic: "${topic}".
    Return a strictly valid JSON object with:
    - "nodes": array of objects { "id": "1", "label": "Main Topic" }
    - "edges": array of objects { "source": "1", "target": "2", "label": "connects to" }
    
    Ensure the root node has id "root".
    Keep it simple with 5-10 nodes maximum.
    Do NOT include position data, just structure.
    Output ONLY JSON.`;

    const response = await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });

    // Attempt to parse JSON from potential markdown wrapping
    const cleanJson = response.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(cleanJson);
  } catch (error) {
    console.error("Mind Map Generation Error:", error);
    // Fallback Mock Data
    return {
      nodes: [
        { id: 'root', label: topic },
        { id: '1', label: 'Key Concept 1' },
        { id: '2', label: 'Key Concept 2' },
        { id: '3', label: 'Key Concept 3' }
      ],
      edges: [
        { source: 'root', target: '1', label: 'includes' },
        { source: 'root', target: '2', label: 'involves' },
        { source: 'root', target: '3', label: 'leads to' }
      ]
    };
  }
}

export async function generateLearningUpdate(hint: string): Promise<string> {
  try {
    const prompt = `Draft a short, engaging social media post (under 280 chars) for a developer sharing their learning progress.
    Topic/Hint: ${hint}
    Tone: Professional, enthusiastic, humble.
    Include 1-2 relevant hashtags.
    Output ONLY the post text.`;

    return await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
  } catch (error) {
    console.error("Learning Update Error:", error);
    return `Just learned about ${hint}! fast-tracking my dev journey. #learning #${hint.replace(/\s+/g, '')}`;
  }
}

// Sanitize data before syncing to Firestore
export function sanitizeForFirestore(data: any): any {
  if (data === null || data === undefined) {
    return null;
  }

  if (Array.isArray(data)) {
    return data.map(sanitizeForFirestore).filter(item => item !== undefined);
  }

  if (typeof data === 'object' && data !== null) {
    const sanitized: any = {};
    for (const [key, value] of Object.entries(data)) {
      const cleanValue = sanitizeForFirestore(value);
      if (cleanValue !== undefined) {
        sanitized[key] = cleanValue;
      }
    }
    return sanitized;
  }

  return data;
}
