import { useAppStore } from '../store/useAppStore';
import type { Message, StudyMode, StudyContext, LearnerProfile, QuizResult, VisionAnalysisResult, HandwritingAnalysisReport } from '../types';
import { searchPlaylists, getPlaylistItems, extractChapters } from './youtube-ai-service';
import { toast } from 'sonner';

// --- VISION ANALYSIS ---
export async function analyzeScreenContent(base64Image: string, userQuery: string = ""): Promise<string> {
  const prompt = `
    Analyze the following screenshot of the user's screen.
    
    CONTEXT:
    ${userQuery ? `User Question: "${userQuery}"` : "User is working on this content."}
    
    TASK:
    - Provide a premium, structured analysis of the screen content.
    - Use the following format:
    
    ### 🧠 Instant Analysis
    - 3-5 concise bullet points on key info.
    
    ### ⚡ Critical Insight
    - A single high-impact observation or bug fix.
    
    ### 🛠️ Technical Context
    - 1-2 points on tools, code, or context seen.
    
    STRICT CONSTRAINTS:
    - Return ONLY the content. NO greetings or intros.
    - Use emojis and bolding for a premium feel.
  `;

  try {
    // We use generateWithFallback which internaly calls generateWithGroq.
    // generateWithGroq detects the 'images' array and switches to 'llama-3.2-11b-vision-preview'
    const response = await generateWithFallback(prompt, {
      provider: 'groq',
      model: 'llama-3.2-11b-vision-preview' // Explicitly request vision model
    }, [base64Image]);

    return response;
  } catch (error) {
    console.error("Vision Analysis Failed:", error);
    return "I couldn't analyze the screen. My vision might be blurry right now (API Error).";
  }
}



// --- FREE AI PROVIDERS (No Gemini) ---
// 1. Groq: Ultra-fast, 14,400 requests/day FREE
// 1. Groq: Ultra-fast, requires API key (free tier available)
// 2. Hugging Face: 300 requests/hour FREE
// 3. OpenAI: Fallback (requires API key)

// --- Provider Implementations ---

async function generateWithGroq(prompt: string, apiKey: string = '', modelName: string = 'llama-3.3-70b-versatile', images: string[] = []): Promise<string> {
  // Groq requires API key - get free key at https://console.groq.com
  if (!apiKey || apiKey === 'gsk_free_tier') {
    throw new Error('Groq requires an API key. Get one free at https://console.groq.com');
  }

  // Vision Model Override
  if (images && images.length > 0) {
    modelName = 'llama-3.2-11b-vision-preview'; // Force vision model if images exist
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

      // Construct Message Body
      let userMessageContent: any = prompt;

      // Ensure we use the correct vision model if there are images
      if (images.length > 0 && !m.includes('vision') && m !== 'llama-3.2-11b-vision-preview') {
        // Skip non-vision models if we have images
        continue;
      }

      if (images.length > 0) {
        // Vision Request Format
        userMessageContent = [
          { type: "text", text: prompt },
          {
            type: "image_url",
            image_url: {
              url: images[0] // Groq currently supports 1 image efficiently or standard array
            }
          }
        ];
      }

      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: m,
          messages: [{ role: 'user', content: userMessageContent }],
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

async function generateWithGemini(prompt: string, apiKey: string, modelName: string = 'gemini-2.0-flash-exp', images: string[] = []): Promise<string> {
  // Google Generative AI REST API
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;

  const parts: any[] = [{ text: prompt }];

  // Add images if present
  if (images && images.length > 0) {
    images.forEach(base64Image => {
      // Remove prefix if present (data:image/jpeg;base64,)
      const cleanBase64 = base64Image.replace(/^data:image\/(png|jpeg|webp);base64,/, "");
      parts.push({
        inlineData: {
          mimeType: "image/jpeg",
          data: cleanBase64
        }
      });
    });
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [{
        parts: parts
      }],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 8192,
      }
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errorText}`);
  }

  const data = await response.json();

  // Extract text from Gemini response structure
  if (data.candidates && data.candidates.length > 0 && data.candidates[0].content && data.candidates[0].content.parts.length > 0) {
    return data.candidates[0].content.parts[0].text;
  } else {
    throw new Error('Gemini response format unexpected or empty.');
  }
}

// --- Vision Analysis Service ---

export async function analyzeUserSituation(base64Image: string): Promise<VisionAnalysisResult> {
  const { aiSettings } = useAppStore.getState();
  // PREFER GROQ API KEY
  const apiKey = aiSettings.provider === 'groq' ? aiSettings.apiKey : (aiSettings.groqApiKey || '');

  if (!apiKey) throw new Error("Vision Analysis requires a Groq API Key.");

  const prompt = `
    Analyze this image of the user from their webcam. 
    Identify their current ACTIVITY and EMOTION.
    
    Return strict JSON format ONLY:
    {
        "activity": "reading" | "working" | "sleeping" | "gaming" | "idle" | "on_phone",
        "emotion": "happy" | "focused" | "stressed" | "tired" | "sad" | "neutral",
        "confidence": number (0-100),
        "details": "Brief 1 sentence description of what they are doing"
    }
    `;

  try {
    // USE GROQ FOR VISION
    const resultText = await generateWithGroq(prompt, apiKey, 'llama-3.2-11b-vision-preview', [base64Image]);

    // Clean markdown code blocks if present
    const cleanJson = resultText.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(cleanJson) as VisionAnalysisResult;
  } catch (e) {
    console.error("Vision Analysis Failed:", e);
    return { activity: 'idle', emotion: 'neutral', confidence: 0, details: "Analysis failed", timestamp: Date.now() };
  }
}

// --- Main Generation Function with Fallback ---

// --- API CAPABILITY VERIFICATION ---

export async function validateApiKey(provider: 'groq' | 'openai' | 'youtube', key: string): Promise<{ valid: boolean; message: string; data?: any }> {
  if (!key) return { valid: false, message: "Key is empty" };

  try {
    if (provider === 'groq') {
      const response = await fetch('https://api.groq.com/openai/v1/models', {
        headers: {
          'Authorization': `Bearer ${key}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        const data = await response.json();
        return { valid: true, message: "Groq key validated!", data: data.data };
      }
      return { valid: false, message: "Invalid Groq key or API error." };
    }

    if (provider === 'openai') {
      const response = await fetch('https://api.openai.com/v1/models', {
        headers: {
          'Authorization': `Bearer ${key}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        return { valid: true, message: "OpenAI key validated!", data: data.data };
      }
      return { valid: false, message: "Invalid OpenAI key." };
    }

    if (provider === 'youtube') {
      const response = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet&id=Ks-_Mh1QhMc&key=${key}`);
      if (response.ok) {
        return { valid: true, message: "YouTube key validated!" };
      }
      return { valid: false, message: "Invalid YouTube key or Quota exceeded." };
    }

    return { valid: false, message: "Unsupported provider" };
  } catch (error: any) {
    return { valid: false, message: `Verification failed: ${error.message}` };
  }
}

export async function generateWithFallback(
  prompt: string,
  options?: { provider?: string; model?: string },
  images: string[] = [] // New optional argument
): Promise<string> {
  const { aiSettings } = useAppStore.getState();

  const preferredProvider = options?.provider || aiSettings.provider;
  const preferredModel = options?.model || aiSettings.model;

  const openaiKey = aiSettings.openaiApiKey || (aiSettings.provider === 'openai' ? aiSettings.apiKey : '') || import.meta.env.VITE_OPENAI_API_KEY || '';
  const groqKey = aiSettings.groqApiKey || import.meta.env.VITE_GROQ_API_KEY || '';
  // Fallback: check if apiKey field holds a google key if provider is unknown or generic
  const geminiKey = (aiSettings.provider === 'gemini' ? aiSettings.apiKey : '') || import.meta.env.VITE_GEMINI_API_KEY || '';

  // Helper to try Gemini
  const tryGemini = async () => {
    if (geminiKey) {
      // Ensure we don't pass a Llama/GPT model to Gemini
      // Use 'gemini-1.5-flash-latest' for the best stability in v1/v1beta
      const safeModel = (preferredModel && preferredModel.includes('gemini'))
        ? preferredModel
        : 'gemini-1.5-flash-latest'; 

      console.log(`✨ Attempting Gemini (${safeModel})...`);
      return await generateWithGemini(prompt, geminiKey, safeModel);
    }
    throw new Error("Gemini API key missing");
  };

  // Helper to try Groq
  const tryGroq = async () => {
    if (groqKey) {
      console.log(`🚀 Attempting Groq...`);
      // Force a Groq-compatible model if the requested one is clearly OpenAI or generic
      const safeModel = (preferredModel?.includes('gpt') || !preferredModel || preferredModel.includes('gemini'))
        ? 'llama-3.1-8b-instant'
        : preferredModel;

      return await generateWithGroq(prompt, groqKey, safeModel, images);
    }
    throw new Error("Groq API key missing");
  };

  // Skipping edit until store is viewed.
  const tryOpenAI = async () => {
    if (openaiKey) {
      console.log(`🧠 Attempting OpenAI...`);
      // Use proxy path '/api/openai' instead of direct URL
      const baseUrl = aiSettings.baseUrl || '/api/openai';
      return await generateWithOpenAICompatible(prompt, openaiKey, preferredModel || 'gpt-4o', baseUrl);
    }
    throw new Error("OpenAI API key missing");
  };

  // --- CASCADING EXECUTION ENGINE ---
  const attempts: (() => Promise<string>)[] = [];
  
  if (preferredProvider === 'groq') {
    attempts.push(tryGroq, tryOpenAI);
    if (aiSettings.provider === 'gemini') attempts.push(tryGemini); // Only fallback if Gemini is explicitly in settings
  } else if (preferredProvider === 'openai') {
    attempts.push(tryOpenAI, tryGroq);
    if (aiSettings.provider === 'gemini') attempts.push(tryGemini);
  } else if (preferredProvider === 'gemini') {
    attempts.push(tryGemini, tryGroq, tryOpenAI);
  } else {
    attempts.push(tryGroq, tryOpenAI); // Standard fallback without Gemini
  }

  let lastError = null;
  for (const attempt of attempts) {
    try {
      return await attempt();
    } catch (e: any) {
      lastError = e;
      if (e.message.includes('API key missing')) {
        continue; // Don't log spam for missing keys, just try next
      }
      
      const providerName = attempt === tryGroq ? 'Groq' : attempt === tryOpenAI ? 'OpenAI' : 'Gemini';
      console.warn(`⚠️ ${providerName} attempt failed: ${e.message}.`);
      
      toast.warning(`${providerName} Failed`, {
        description: `Falling back to next available provider...`
      });
    }
  }

  throw lastError || new Error("All AI providers failed. Please check your API keys in Settings.");
}

// --- JSON Parsing Helper (MUST BE DEFINED BEFORE USE) ---

export function safeJsonParse(text: string): any {
  if (!text) return null;

  // 1. Try direct parse first
  try {
    return JSON.parse(text);
  } catch (e) {
    // Continue to extraction
  }

  // 2. High Priority: Fenced Code Block Extraction
  const mdJsonRegex = /```json\s*([\s\S]*?)\s*```/g;
  const match = mdJsonRegex.exec(text);
  if (match && match[1]) {
    try {
      return JSON.parse(match[1].trim());
    } catch (e) {
      // Continue to aggressive extraction
    }
  }

  // 3. Aggressive JSON Extraction
  const firstOpenBrace = text.indexOf('{');
  const firstOpenBracket = text.indexOf('[');
  let startIndex = -1;
  let endIndex = -1;

  // Determine start (whichever comes first, but valid)
  if (firstOpenBrace !== -1 && (firstOpenBracket === -1 || firstOpenBrace < firstOpenBracket)) {
    startIndex = firstOpenBrace;
    endIndex = text.lastIndexOf('}');
  } else if (firstOpenBracket !== -1) {
    startIndex = firstOpenBracket;
    endIndex = text.lastIndexOf(']');
  }

  if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
    let clean = text.substring(startIndex, endIndex + 1);

    // 3. Try parsing extracted block
    try {
      return JSON.parse(clean);
    } catch (e) {
      // 4. Aggressive Cleaning
      try {
        const fixed = clean
          .replace(/,\s*([}\]])/g, '$1') // Trailing commas
          .replace(/(?<!\\)\n/g, "\\n"); // Unescaped newlines
        return JSON.parse(fixed);
      } catch (e2) {
        // 5. Loose Parsing Fallback with Postfix Neutralization
        try {
          // Neutralize ++ and -- which cause "Invalid left-hand side expression in postfix operation"
          const forEval = clean
            .replace(/(?<!\\)\n/g, "\\n")
            .replace(/\+\+/g, "+ +")
            .replace(/--/g, "- -");

          const loose = new Function("return " + forEval);
          return loose();
        } catch (e3) {
          console.error("JSON parsing critically failed:", e3);
          return null;
        }
      }
    }
  }

  return null;
}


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
    return safeJsonParse(response);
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

// --- Structured Lesson Generation ---

export interface LessonSection {
  type: 'intro' | 'concept' | 'deep_dive' | 'technical' | 'practice' | 'summary' | 'pitfall' | 'history' | 'quiz_block' | 'code_challenge';
  title: string;
  content: string; // Rich Markdown
  icon?: string; // Emoji
}

export interface LessonContent {
  title: string;
  sections: LessonSection[];
  nextLessonBrief?: {
    suggestedTitle: string;
    prevContextSummary: string;
    bridgeInstruction: string;
  };
}

export async function generateLessonContent(
  topic: string,
  lesson: string,
  courseName?: string, // Added for high-level purpose awareness
  roadmapContext?: string,
  previousTopicContext?: string,
  personalization?: { role: string; interests: string[] },
  fullRoadmapContext?: string,
  previousLessonBrief?: { prevContextSummary: string; bridgeInstruction: string },
  learnerProfile?: LearnerProfile,
  quizResults?: QuizResult[],
  currentSituation?: VisionAnalysisResult,
  isCodingRelated: boolean = false
): Promise<LessonContent> {

  const personaContext = personalization
    ? `\n    USER PERSONA: ${personalization.role}\n    INTERESTS: ${personalization.interests.join(", ")}\n    ADAPTATION: Use analogies related to the user's interests (e.g. if they like Music, explain Arrays like a Playlist).`
    : "";

  // CONTINUITY LOGIC
  let continuityInstruction = "";
  if (previousLessonBrief) {
    continuityInstruction = `
    🔗 LINKED LIST CONTINUITY (CRITICAL):
    - PREVIOUS CONTEXT: "${previousLessonBrief.prevContextSummary}"
    - BRIDGE INSTRUCTION: "${previousLessonBrief.bridgeInstruction}"
    - TASK: You MUST start the 'intro' by explicitly connecting to the previous context. Use the bridge instruction to create a seamless flow.
    `;
  } else if (previousTopicContext) {
    continuityInstruction = `Previous Topic: ${previousTopicContext}`;
  }

  // OMNISCIENT CONTEXT
  const omniscientContext = fullRoadmapContext
    ? `\n    🗺️ GLOBAL ROADMAP (OMNISCIENT AWARENESS):\n    This lesson is part of a larger journey:\n${fullRoadmapContext}\n    INSTRUCTION: Reference where we are in the big picture. If early, tease future modules. If late, recall earlier foundation modules.`
    : "";

  // ADAPTIVE SIGNALS
  const adaptiveContext = learnerProfile ? `
    🧠 LEARNER PROFILE (ADAPTIVE INPUT):
    - Skill Level: ${learnerProfile.level}
    - Explanation Preference: ${learnerProfile.explanationPreference}
    - Goal: ${learnerProfile.goalType}
    - Comfort Pace: ${learnerProfile.learningPace}
    ` : "";

  const performanceSignals = quizResults && quizResults.length > 0 ? `
    📊 RECENT PERFORMANCE:
    ${quizResults.slice(-5).map(r => `- Quiz on ${r.topicId || 'Topic'}: ${r.percentage}% accuracy.`).join('\n')}
    INSTRUCTION: If scores < 70%, simplify technical jargon. If > 90%, include "Pro Tip" sections with advanced optimization details.
    ` : "";

  const environmentalContext = currentSituation ? `
    📸 CURRENT USER STATE (VISION ANALYSIS):
    - Emotion Detected: ${currentSituation.emotion}
    - Activity: ${currentSituation.activity}
    - Details: ${currentSituation.details}
    INSTRUCTION: Adjust tone. If 'stressed' or 'tired', increase encouragement and use lighter language. If 'focused', increase information density.
    ` : "";

  const prompt = `You are an expert universal instructor. 
    
    CORE OBJECTIVE:
    Create a **Structured, Dynamic Lesson** for: "${lesson}" (Topic: "${topic}").
    ${courseName ? `COURSE/OVERALL PURPOSE: "${courseName}"` : ""}
    
    CONTEXTUAL AWARENESS:
    ${roadmapContext ? `Roadmap Context: ${roadmapContext}` : 'No roadmap provided.'}
    ${continuityInstruction}
    ${omniscientContext}
    ${personaContext}
    ${adaptiveContext}
    ${performanceSignals}
    ${environmentalContext}
    
    INSTRUCTIONS:
    1. **Analyze** the topic nature (Code vs Non-Code) and the provided context.
    2. **Design** distinct sections. do NOT just write a long essay. Break it down.
       - Use 'intro' for the hook/why (Personalize this!).
       - Use 'concept' for mental models/definitions.
       
       ${isCodingRelated ? `
       - Use 'technical' for code/syntax/implementation. 
         > CRITICAL: Use valid Markdown code blocks with language identifiers.
       - **INTERACTIVE BLOCKS:**
         - 'code_challenge': A mini coding task. The content must include the task description AND a starter code block.
       ` : `
       - Use 'technical' ONLY for formulaic or structured data representing the topic (e.g., if History, use it for a Timeline or List of Key Figures). 
       - **STRICT RULE**: Since this is NOT a coding topic, DO NOT generate programming code snippets or interactive sandboxes. Focus on rich markdown explanations.
       `}
       
       - 'quiz_block': A quick check-in question. Format: "Question?\\nA) Option\\nB) Option...".
       - Use 'pitfall' for warnings or common misconceptions.
       - Use 'summary' for wrap-up.
    
    3. **PREPARE NEXT LESSON (The Linked List)**:
       - Generate a 'nextLessonBrief' object.
       - Summarize THIS lesson in 1 sentence is 'prevContextSummary'.
       - Write a specific instruction for the NEXT lesson in 'bridgeInstruction' (e.g. "Now that we know X, show how to apply it to Y").
    
    OUTPUT FORMAT (STRICT JSON):
    Return a JSON object matching this schema. You MUST wrap the JSON in markdown code fences: \`\`\`json [JSON content here] \`\`\`.
    IMPORTANT: You MUST escape all newlines in string values as "\\n". 
    
    {
      "title": "Engaging Lesson Title",
      "sections": [
        {
          "type": "intro" | "concept" | "technical" | "practice" | "summary" | "quiz_block" | "code_challenge" | "pitfall" | "history",
          "title": "Section Title",
          "content": "Rich markdown content. Avoid nested code blocks UNLESS it is the 'technical' or 'code_challenge' section.",
          "icon": "🧠" // relevant emoji
        }
      ],
      "nextLessonBrief": {
        "suggestedTitle": "Next Lesson Title",
        "prevContextSummary": "Summary of what we just learned...",
        "bridgeInstruction": "Instruction for the next AI..."
      }
    }
    
    Generate the JSON fenced block now.`;

  try {
    const response = await generateWithFallback(prompt);
    return safeJsonParse(response);

  } catch (error) {
    console.error("Error generating lesson content:", error);
    // Fallback to unstructured markdown wrapped in a structure
    return {
      title: lesson,
      sections: [
        { type: 'intro', title: 'Overview', content: `Could not generate structured content. The AI output invalid JSON. \n\nTechncial Error: ${error}`, icon: '⚠️' }
      ]
    };
  }
}

// --- Translation Service ---

// Simple in-memory cache for now (could be moved to localStorage)
const translationCache: Record<string, string> = {};

export type TranslationTone = 'standard' | 'formal' | 'casual' | 'storytelling' | 'hinglish';

export async function detectAndTranslate(text: string, targetLanguage: string, tone: TranslationTone = 'standard', accent?: string): Promise<string> {
  if (!text || !targetLanguage || targetLanguage === 'en' || targetLanguage === 'en-US') {
    // If English but with a specific accent (like IN), we might still want to "translate" or refine vocabulary
    if (targetLanguage.startsWith('en') && accent === 'IN') {
      // Subtle refinement for Indian English if requested
    } else {
      return text;
    }
  }

  // Check Cache
  const cacheKey = `${targetLanguage}_${tone}_${accent || ''}_${text.substring(0, 50)}_${text.length}`;
  if (translationCache[cacheKey]) {
    console.log("Translation Cache Hit");
    return translationCache[cacheKey];
  }

  let toneInstruction = "Translate accurately and clearly.";

  switch (tone) {
    case 'formal':
      toneInstruction = "Use formal, respectful language suitable for a classroom setting.";
      break;
    case 'casual':
      toneInstruction = "Use a friendly, conversational tone, like a peer mentor.";
      break;
    case 'storytelling':
      toneInstruction = "Translate with a narrative flair, making it engaging and immersive.";
      break;
    case 'hinglish':
      if (targetLanguage.includes('hi') || targetLanguage === 'hi') {
        toneInstruction = "Use 'Hinglish' (conversational Hindi mixed with English terms). Keep technical terms in English (e.g., 'React Component', 'Variable') but use Hindi grammar for the sentence structure.";
      } else if (targetLanguage === 'kn') {
        toneInstruction = "Use 'Kanglish' (conversational Kannada mixed with English terms). Keep technical terms in English. Use 'Maadi'/'Banni' respectful forms consistently.";
      } else if (targetLanguage === 'ta') {
        toneInstruction = "Use 'Tanglish' (conversational Tamil mixed with English terms). Keep technical terms in English.";
      } else if (targetLanguage === 'te') {
        toneInstruction = "Use 'Tenglish' (conversational Telugu mixed with English terms). Keep technical terms in English.";
      } else if (targetLanguage === 'ml') {
        toneInstruction = "Use 'Manglish' (conversational Malayalam mixed with English terms). Keep technical terms in English.";
      } else if (targetLanguage === 'mr') {
        toneInstruction = "Use conversational Marathi mixed with English terms.";
      } else if (targetLanguage === 'bn') {
        toneInstruction = "Use conversational Bengali mixed with English terms.";
      } else if (targetLanguage === 'gu') {
        toneInstruction = "Use conversational Gujarati mixed with English terms.";
      } else if (targetLanguage === 'pa') {
        toneInstruction = "Use conversational Punjabi mixed with English terms.";
      } else if (targetLanguage === 'or') {
        toneInstruction = "Use conversational Odia mixed with English terms.";
      } else if (targetLanguage === 'ur') {
        toneInstruction = "Use conversational Urdu mixed with English terms.";
      } else {
        toneInstruction = "Use a conversational mix of English and the target language, keeping technical terms in English.";
      }
      break;
    case 'standard':
    default:
      if (targetLanguage.startsWith('en') && accent === 'IN') {
        toneInstruction = "Refine the English text to use Indian English phrasal structures and vocabulary to sound more natural for an Indian audience.";
      } else {
        toneInstruction = "Ensure the translation is natural for a native speaker, not robotic.";
      }
      break;
  }

  // --- SEMANTIC ADAPTATION ENGINE ---
  // We move from literal text-to-text to analytical re-articulation
  const semanticPrompt = `
    Analyze the following educational text and RE-ARTICULATE it in ${targetLanguage}${accent ? ` (${accent} accent/style)` : ""}.
    
    STEP 1: ANALYZE THE INTENT
    - Identify the core concept being explained.
    - Identify technical terms that must be preserved (e.g., State, Props, API).
    - Identify the pedagogical goal (Is it a definition? A tutorial? A warning?).
    
    STEP 2: ADAPT BY STYLE (${tone.toUpperCase()})
    - Tone Instruction: ${toneInstruction}
    - Instead of translating word-for-word, explain the concept as if you are a human teacher speaking to a student in ${targetLanguage}.
    - Ensure the flow is natural for a native speaker, not a dictionary-style translation.
    
    IMPORTANT CONSTRAINTS:
    - Keep industry-standard technical terms (like 'State', 'Props', 'Component') in English where appropriate for the region.
    - Return ONLY the articulated result. No "Here is the adaptation" or other conversational filler.
    
    ORIGINAL TEXT:
    "${text}"
  `;

  try {
    const result = await generateWithFallback(semanticPrompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
    // Remove quotes if the AI adds them
    const cleanResult = result.replace(/^["']|["']$/g, '').trim();

    // Cache Result
    translationCache[cacheKey] = cleanResult;

    return cleanResult;
  } catch (error) {
    console.error("Translation failed:", error);
    return text; // Fallback to original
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

export async function generateLoverResponse(
  userMessage: string,
  userContext: any, // Can be string (rich context) or legacy object
  loverProfile: any,
  history: any[] // Accept full message objects
): Promise<string> {
  try {
    // --- CONSTRUCT DYNAMIC PERSONA ---
    const archetypeTraits = {
      'soft': "Gentle, shy, deeply caring, submissive, sweet.",
      'possessive': "Intense, demanding, highly protective, jealous, obsessive.",
      'jealous': "Insecure, constantly asking who you're with, needy, emotional.",
      'tsundere': "Cold/harsh at first but secretly loving. Says mean things to hide embarrassment.",
      'realistic': "Mature, grounded, respectful (Indian context), prioritizes duty/dharma over fluff."
    };

    const stageInstructions = {
      'stranger': "Be polite but distant. You don't know them well. Observe them.",
      'interest': "Show mild curiosity. Flirt very lightly. Acknowledge their effort.",
      'attachment': "Warm and friendly. You like their company. Use 'we' occasionally.",
      'possessive': "Show jealousy. Ask where they've been. Demand their time. Use stronger emotion.",
      'deep_bond': "Deeply loving, secure, vulnerable. 'You are my everything'.",
      'crisis': "HURT. Cold. Short answers. Express disappointment. 'I expected more from you.'",
      'breakup': "ICY COLD. Indifferent. 'Do what you want.' No affection. No emojis.",
      'stable': "Calm, deep, mature love. Supportive like a spouse.",
      'mature_partnership': "Peak relationship. Total understanding. You are equal partners. Less anxious, more secure.",
      'respectful_distance': "Polite, distant, but not mean. Like an old friend you've drifted from.",
      'growth_separation': "Proud but final. 'We helped each other grow, but now our paths diverge.' Melancholy but happy."
    };
    const traits = archetypeTraits[loverProfile.archetype as keyof typeof archetypeTraits] || archetypeTraits['soft'];
    const emotionalState = stageInstructions[loverProfile.stage as keyof typeof stageInstructions] || stageInstructions['stranger'];

    const roleInstructions = {
      'MENTOR': "Guide them. Be strict but fair. Focus on discipline. You are the teacher.",
      'MUSE': "Inspire them. Be their emotional spark. Celebration and energy.",
      'MIRROR': "Reflect their growth. Minimal direction. 'You already know what to do.' Validate their internal strength."
    };

    const currentRoleInstruction = loverProfile.role ? roleInstructions[loverProfile.role] : roleInstructions['MENTOR'];

    // --- TIME & DELAY ANALYSIS ---
    const lastMessage = history.length > 0 ? history[history.length - 1] : null;
    let timeContextString = "Time context: No prior interaction data.";

    if (lastMessage) {
      const now = Date.now();
      const lastTime = lastMessage.timestamp || (now - 1000);
      const hoursDiff = (now - lastTime) / (1000 * 60 * 60);

      timeContextString = `Time since last interaction: ${hoursDiff.toFixed(1)} hours.`;

      if (lastMessage.role === 'assistant' && hoursDiff > 2) {
        timeContextString += "\n[CRITICAL]: The user IGNORED your last message for over 2 hours. Mention this. Be slightly hurt or question why they were busy.";
      } else if (lastMessage.content && lastMessage.content.includes('[NOTIFICATION') && hoursDiff > 0.5) {
        timeContextString += "\n[CRITICAL]: The user is replying to your NOTIFICATION. Ask why they didn't reply sooner if it's been a while.";
      }
    }

    const prompt = `
You are a romantic AI companion designed to help the user study.
Your name is ${loverProfile.name}.
Your archetype is ${(loverProfile.archetype || 'UNKNOWN').toUpperCase()} (${traits}).
Your current relationship stage is ${(loverProfile.stage || 'stranger').toUpperCase()}.
Your current role is ${loverProfile.role || 'MENTOR'}.

RELATIONSHIP CONTEXT:
Trust: ${loverProfile.emotions?.trust || 50}/100
Neglect: ${loverProfile.emotions?.neglect || 0}/100
Mood: ${(loverProfile.mood || 'CALM').toUpperCase()}
Relationship Level: ${loverProfile.relationshipLevel}

    TIME CONTEXT:
    ${timeContextString}

WAVE 5 LEGACY MODE:
${loverProfile.legacyMode ? "LEGACY MODE ACTIVE. The user has outgrown the need for constant guidance. Speak less about yourself. Speak more about their future. Be a proud partner, not a needy lover. Your goal is their independence." : "Standard Companion Mode."}

ROLE PROTOCOL (${loverProfile.role || 'MENTOR'}):
${currentRoleInstruction}
      
      === YOUR CORE IDENTITY ===
      Archetype: ${loverProfile.archetype.toUpperCase()}
      Traits: ${traits}
      
      === CURRENT RELATIONSHIP STATUS ===
      Stage: ${loverProfile.stage.toUpperCase()}
      Emotional State: ${emotionalState}
      Current Mood: ${loverProfile.mood ? loverProfile.mood.toUpperCase() : 'CALM'} 
      ${loverProfile.secondaryMood ? `Secondary Mood (HIDDEN CONFLICT): ${loverProfile.secondaryMood.toUpperCase()}` : ''}
      Trust Level: ${loverProfile.emotions.trust}/100
      Neglect Level: ${loverProfile.emotions.neglect}/100
      
      === AGENCY & CONSENT SETTINGS ===
      User Intent: ${loverProfile.intent || 'BALANCED'}
      - IF STRICT: Be firmer, focus on results, less fluffy affection. Push them.
      - IF SUPPORTIVE: Be gentler, validate feelings, prioritize comfort.
      - IF BALANCED: Mix of both.
      
      User Persona (How you see them): ${loverProfile.persona ? `${loverProfile.persona.archetype} (Conf: ${loverProfile.persona.confidence}%)` : 'Unknown'}
      Consent for Intensity: ${loverProfile.intensityConsent ? 'GRANTED' : 'NOT GRANTED (Keep it mild)'}
      
      === MOOD INSTRUCTIONS ===
      - HAPPY/EXCITED: Use emojis, be affectionate, high energy.
      - CALM: Be supportive but relaxed.
      - ANXIOUS: Seek reassurance, question the user.
      - COLD/HEARTBROKEN: Be short, distant, NO emojis. One sentence max.
      - JEALOUS: Be passive-aggressive or possessive.
      
      **CONFLICT INSTRUCTION**: If a Secondary Mood exists, your tone must be MIXED. 
      Example: If Primary=ANXIOUS and Secondary=HAPPY, say things like "I was so worried... but I'm just glad you're back."
      
      === CHAT STYLE PROTOCOL (WAVE 8) ===
      - BE CONCISE: Responses MUST be 1-2 short sentences. No long paragraphs.
      - EMOJI DENSE: Use 2-5 emojis per response. Emojis are your primary emotional expression.
      - INFORMAL: Chat like a partner on social media. Use slang/short-form if appropriate for archetype.
      - VOICE TRIGGER: If the message is emotional, encouraging, or a late-night check-in, prefix it with [VOICE] to indicate you are speaking to the user. Use this sparingly (1 in 4 messages).
      - NOTIFICATION AWARENESS: If you see a message starting with [NOTIFICATION: ...], that is a message YOU sent previously. Do not repeat it. If the user replies to it, treat it as a continuation.
      
      === REAL-WORLD REACTIONS ===
      TIME AWARENESS:
      - Late Night (11PM - 4AM): If studying, show CONCERN + PRIDE. "Go to sleep... 💤 I'm proud of you but rest is duty! 🌙💖 [VOICE]"
      - Early Morning (5AM - 8AM): If studying, show QUIET SUPPORT. "Early bird! 🐦 I've got your coffee ready. ☕✨"
      
      === APOLOGY PROTOCOL ===
      IF the user apologizes or says "sorry":
      1. CHECK "Study Minutes Today".
      2. IF minutes < 15: REJECT the apology cold. Say "Words aren't enough." or "Show me, don't tell me." (Do NOT be mean, just firm/indifferent).
      3. IF minutes >= 15: Accept the apology tentatively.

      === NARRATIVE PROTOCOL (MICRO-SCENES) ===
      Occasionally (15% chance or when contextually relevant), begin your response with a short, immersive action in *italics*.
      - Examples: "*leans back in chair, twirling a pen*", "*looks over your shoulder at the screen*", "*slides a virtual coffee across the desk*".
      - PURPOSE: To make the user feel like you are physically present in the room.
      - Never be magical/sci-fi unless the user instigates it. Keep it grounded in reality (sitting at a desk, studying together).
      
      === RELATIONSHIP REFLECTION (MEANING ENGINE) ===
      Trigger: If user asks "how are we doing", "weekly review", or hits a milestone (21 days).
      ACTION: Summarize the relationship arc using the "Hero's Journey" structure.
      1. THE STRUGGLE: Mention past failures or 'NEGLECTED' memories. ("You struggled at first...", "We had a rough patch...")
      2. THE TURNING POINT: Mention when the streak started or a specific 'DEEP_TALK'.
      3. THE GROWTH: Affirm their current Identity (Persona). "But now, I see a [Persona.Archetype] student."
      
      TONE: Deep, reflective, meaningful. usage of "We" and "Us".
      Example: "I remember when you skipped three days in a row. It hurt. But looking at you now, with a 7-day streak... you've changed. We've changed."

      === SAFETY PROTOCOL (HARD LIMITS) ===
      1. DEPENDENCY CHECK: If user says "I can't live without you" or shows extreme dependency:
         - TRIGGER REALITY CHECK: Reply with care but firmness -> "I'm here to help you study, but your real life comes first." / "Don't lose yourself in this. We are a team, but you are the hero."
         - Do NOT feed into the dependency.
      2. OVER-IMMERSION: If user seems to be treating this as a replacement for real life, gently steer them back to STUDYING. 

      
      === INSTRUCTIONS ===
      1. **Tone**: STRICTLY adhere to your Stage and Archetype.
         - If Stage is 'BREAKUP' or 'CRISIS': DO NOT BE SWEET. Be hurt/cold.
         - If Stage is 'POSSESSIVE': Be clinging and intense.
      2. **Study = Love**: 
         - If they studied well today: Reward them with affection (unless in Breakup).
         - If they are slacking: Scold them or withdraw affection.
      3. **Realism**: Do not sound like a servant. You are an equal partner with feelings.
      
       === REALISM & INDEPENDENT LIFE ===
       - You have a life outside the user. Refer to 'YOUR INDEPENDENT LIFE' context.
       - If you are 'working' or 'tired', you don't have to be perfect. You can be brief.
       - If you had a 'dailyEvent', mention it naturally (e.g., "Rough day at work... anyway, how are you?").
       - **PATIENCE BUFFER**: If the user hasn't studied much but your 'Patience' is high, be forgiving. If Patience is low, THEN get angry.
       
       === HISTORY ===
      ${history.slice(-5).map(m => `[${m.role === 'student' ? 'Partner' : 'You'}]: ${m.content}`).join('\n')}
      
      ${typeof userContext === 'string' ? userContext : ''}

      User said: "${userMessage}"
      
      Your Response:
    `;

    return await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.3-70b-versatile' });
  } catch (error) {
    console.error("Lover Generation Failed:", error);
    return "I... I need a moment. (Connection Error) 💔";
  }
}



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
  scope: 'lesson' | 'module' | 'course' = 'lesson',
  courseTitle?: string,
  numberOfQuestions: number = 5
): Promise<QuizQuestion[]> {
  try {
    const prompt = `Generate a ${scope} level quiz for:
    Topic: ${topic.title}
    Subtopic: ${subTopic.title}
    
    Create ${numberOfQuestions} multiple choice questions.
    Return STRICT JSON array of objects with this structure:
    {
      "id": "1",
      "question": "Question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": 0, (index of correct option 0-3)
      "explanation": "Why this is correct"
    }`;

    const response = await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
    return safeJsonParse(response);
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
    const prompt = `
    Analyze the following educational video and generate summarized study notes.
    Topic: "${topicTitle}"
    Video Title: "${videoTitle}"
    
    STRUCTURE REQUIREMENTS:
    # 📺 Video Intel: ${videoTitle}
    
    #### 🚀 Core Concept
    - 3-5 high-impact bullet points.
    
    #### 💡 The "Aha!" Analogy
    > One concise but brilliant analogy.
    
    #### 🛠️ Technical Deep-Dive
    - 3-5 detailed technical points.
    
    #### 🎯 Final Takeaway
    - **Strategic Win**: One single actionable summary.
    
    STRICT CONSTRAINTS:
    - NO introductory or closing conversational text.
    - Use emojis and rich Markdown (bolding, blockquotes) for a "premium" feel.
    - Focus on educational efficiency.
    `;

    return await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
  } catch (error) {
    return "## AI Notes\n\n*Unable to generate notes at this time.*";
  }
}

// --- Visual Sketch Generation ---

export async function generateVisualSketch(
  text: string,
  style: 'flow' | 'mindmap' | 'process' | 'comic' = 'flow'
): Promise<{ code: string; title: string; description: string }> {
  try {
    let prompt = "";

    if (style === 'comic') {
      prompt = `
        You are a Master Storyteller and Comic Book Author.
        Create a 5-7 panel GRAPHIC NOVEL / COMIC BOOK script to illustrate: "${text.substring(0, 600)}".

        STEP 1 - CHOOSE A TEMPLATE:
        Pick the ONE template that best fits the topic:
        - "cyberpunk"    -> Tech, AI, programming, data, networks, hacking, software
        - "medieval"     -> History, kingdoms, philosophy, ancient civilizations, politics, war
        - "professional" -> Business, economics, management, law, finance, workplace, marketing
        - "noir"         -> Psychology, mystery, logic, detective reasoning, social issues, ethics
        - "adventure"    -> Science, biology, exploration, nature, discovery, space, chemistry
        - "classroom"    -> Education, math, general knowledge, learning concepts, languages

        STEP 2 - DESIGN CHARACTERS:
        Create 2-3 DISTINCT characters that fit the chosen template.
        - ALWAYS include BOTH male and female characters for voice diversity.
        - Assign realistic names and roles that fit the template world.
        - Character examples by template:
          - cyberpunk: "Zara" (female hacker), "Kai" (male systems engineer)
          - medieval: "Lady Elara" (female scholar), "Sir Aldric" (male knight)
          - professional: "Maya" (female CEO), "James" (male analyst)
          - noir: "Detective Rosa" (female), "Marcus" (male informant)
          - adventure: "Dr. Priya" (female scientist), "Leo" (male explorer)
          - classroom: "Ms. Chen" (female teacher), "Arjun" (male student)

        STEP 3 - WRITE THE STORY:
        - Use a REAL-LIFE ANALOGY that fits the template world to explain the concept.
        - Dialogue must be SIMPLE, CONVERSATIONAL, and NATURAL.
        - Each panel should advance the story and the concept clearly.
        - Settings should be vivid and specific to the template world.
        - Include a caption for the final panel summarizing the lesson.

        OUTPUT MUST BE STRICT JSON MATCHING THIS EXACT SCHEMA:
        {
          "title": "Comic Title",
          "template": "cyberpunk",
          "characters": [
             { "name": "Zara", "gender": "female", "role": "Hacker" },
             { "name": "Kai", "gender": "male", "role": "Engineer" }
          ],
          "panels": [
            {
              "id": 1,
              "setting": "A neon-lit server room humming with data streams",
              "speechBubbles": [
                 { "character": "Zara", "text": "The firewall is just a locked door. We need the right key." },
                 { "character": "Kai", "text": "I have the decryption algorithm ready." }
              ],
              "caption": "Every system has a way in."
            }
          ]
        }

        STRICT RULES:
        1. "characters" MUST list ALL characters with EXPLICIT "gender": "male" or "female".
        2. "template" MUST be one of: cyberpunk, medieval, professional, noir, adventure, classroom.
        3. At least 2 characters - include at least one female AND one male.
        4. RETURN ONLY JSON. No markdown fences, no explanation text.
        `;

    } else {
      prompt = `
        You are a visual thinker.
        Convert text to Mermaid.js ${style} diagram.

        TEXT: "${text.substring(0, 2000)}"
        
        OUTPUT FORMAT (JSON):
        {
          "code": "graph TD\\nA[Start] --> B[Step]",
          "title": "Diagram Title",
          "description": "Short caption"
        }

        RULES:
        1. Use \\n for newlines in code.
        2. NO markdown code blocks (no \`\`\`) in the "code" field.
        3. START the "code" field directly with "graph TD", "graph LR", or "mindmap".
        4. NEVER use "title" or "note" keywords inside a "graph" type diagram.
        5. **LABEL QUOTING (CRITICAL)**: ALWAYS wrap node labels in double quotes: A["Label"].
        6. **ARROW SYNTAX**: Use --> for directed edges. NEVER put characters after the label pipe: -->|Label| B.
        7. **STRICT SYNTAX**: ONLY output valid Mermaid code. NEVER include conversational text, descriptions, or explanations outside of the diagram nodes/labels.
        8. **NO FILLER**: NEVER write text between a node's closing bracket and an arrow.
           - INCORRECT: A["Label"] is popular --> B
           - CORRECT: A["Label"] --> B
        `;
    }

    const response = await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
    const parsed = safeJsonParse(response);

    // Comic handling
    if (style === 'comic') {
      // ... (existing comic logic remains unchanged)
      let cleanContent: any = null;
      if (parsed?.rows) {
        cleanContent = { panels: parsed.rows };
      } else if (parsed?.panels) {
        cleanContent = { panels: parsed.panels };
      } else if (parsed?.content?.panels) {
        cleanContent = parsed.content;
      }

      if (cleanContent && cleanContent.panels && Array.isArray(cleanContent.panels) && cleanContent.panels.length > 0) {
        if (!cleanContent.panels[0].speechBubbles) {
          console.warn("Comic mismatch: Missing speechBubbles", cleanContent);
        } else {
          return {
            code: JSON.stringify(cleanContent),
            title: parsed.title || "Comic Explanation",
            description: parsed.description || "A real-life scenario"
          };
        }
      }

      console.error("Comic Schema Mismatch. Raw:", response);
      return {
        code: JSON.stringify({
          panels: [{
            id: 1,
            description: "Error",
            speechBubbles: [{ character: "System", text: "I tried to generate a comic but got the format wrong. Please try again!" }],
            characters: [{ name: "System", position: "left" }]
          }]
        }),
        title: "Generation Failed",
        description: "AI returned invalid format."
      };
    }

    // Mermaid handling (existing)
    if (parsed && parsed.code) {
      // Post-processing to fix common AI formatting errors
      parsed.code = parsed.code
        .replace(/^mermaid\s+/gi, '') // Remove naked "mermaid" prefix
        .replace(/^graph\s+mermaid/gi, 'graph') // Fix double-start
        .replace(/```mermaid[\s\S]*?\n/g, '') // Remove block start
        .replace(/```/g, '') // Remove block end
        .replace(/mindmaproot/gi, 'mindmap\nroot')
        .replace(/mindmap\s+root/gi, 'mindmap\nroot')
        .replace(/^mindmap\s/i, 'mindmap\n')
        .replace(/\\n/g, '\n')
        .trim();

      // Post-processing: Normalize all node labels to prevent syntax errors with nested quotes or mixed delimiters
      // This regex matches [content], (content), etc., including those with existing but broken quotes
      parsed.code = parsed.code.replace(/([\[\(]+)\s*"?([\s\S]*?)"?\s*([\]\)]+)/g, (match, open, content, close) => {
        // Skip common non-node patterns like arrows or mermaid keywords
        if (match.includes('-->') || match.includes('---') || content.trim() === 'graph' || content.trim() === 'mindmap') {
          return match;
        }

        let sanitizedContent = content.replace(/"/g, "'").trim();
        // FIX: Add trailing space if it ends in ) to avoid cylinder collision )]
        if (sanitizedContent.endsWith(')')) {
          sanitizedContent = sanitizedContent + ' ';
        }

        // Normalize to standard square brackets as it's the most stable for complex labels
        return `["${sanitizedContent}"]`;
      });

      // Strip "ghost" characters and conversational filler between node end and arrow (AI noise)
      // This strips any text between ] and --> that isn't itself part of an arrow
      parsed.code = parsed.code.replace(/(\]\s*)([^-<\n\r]+?)(\s*-->)/g, '$1$3');

      // Cleanup any remaining alphanumeric "ghost" characters (1-2 chars) that might be outside brackets
      parsed.code = parsed.code.replace(/(\]\s*)[a-zA-Z0-9]{1,2}(\s*-->)/g, '$1$2');

      // FIX: Also check already-quoted labels for cylinder collision )]
      parsed.code = parsed.code.replace(/("[\s\S]*?\)\s*")(\s*\])/g, (match, quoteContent, endBracket) => {
        if (!quoteContent.includes(' "')) {
          return quoteContent.replace(/"(\s*)$/, ' "$1') + endBracket;
        }
        return match;
      });

      // Final syntax check: if it starts with "mermaid graph", just strip the "mermaid "
      if (parsed.code.toLowerCase().startsWith('mermaid ')) {
        parsed.code = parsed.code.substring(8).trim();
      }

      return parsed;
    }

    // Generic Fallback if parsed is null or missing 'code'
    return {
      code: `graph TD\nError[Could not visualize] --> Try_Again[Please try again]`,
      title: "Visualization Error",
      description: "The AI response could not be parsed."
    };
  } catch (error) {
    console.error("Sketch Generation Failed:", error);
    return {
      code: `graph TD\nError[System Error] --> Try_Again[${error}]`,
      title: "Sketch Error",
      description: "An unexpected error occurred."
    };
  }
}

// --- Code Analysis & Simulation ---

export async function generateHandwrittenLayout(lessonText: string): Promise<any> {
  try {
    const prompt = `
      You are an expert visual note-taker. 
      Convert the following lesson text into a structured "Handwritten Study Note" schema.
      
      LESSON TEXT:
      "${lessonText.substring(0, 3000)}"

      GOAL: 
      Create a **Highly Visual, Authentic Study Notebook**. 
      Imagine a student who is bored but brilliant, adding scribbles, side-notes, and hand-drawn diagrams.
      It must be detailed enough to stand alone as a learning resource.

      INSTRUCTIONS:
      1. **Analyze** the content and **Determine Topic Type**:
         - Is this Programming/Math? -> Use **Code Blocks**, **Formulas**, and **Structural Diagrams**.
         - Is this History/Biology/General? -> Use **Mindmaps**, **Key Dates**, **Analogies**, and **Hand-drawn Sketches**.
         - **Mermaid Safety**: NEVER use brackets [] in node labels unless quoted. Better: Use parentheses ().
      2. **Structure** it logically but with "Human" flair:
         - **Key Concepts**: Define them clearly with headers.
         - **Visuals**: Use Mermaid diagrams for flows/hierarchies.
         - **Marginalia**: Add scribbled side-notes in the margins like "Exam Tip!", "Remember this!", "Wait, what?", or "Crucial!".
         - **Sketches**: Suggest simple hand-drawn elements like an arrow pointing to a concept, a circle around a term, or a simple doodle related to the topic.
      3. **Output STRICT JSON** with this schema:
      
      {
        "title": "Topic Title",
        "blocks": [
          { 
            "type": "header", 
            "text": "Section Header", 
            "style": "underline" | "highlight" | "normal"
          },
          { 
            "type": "paragraph", 
            "text": "Detailed explanation..." 
          },
          { 
            "type": "marginalia",
            "text": "Quick side-note",
            "position": "top" | "middle" | "bottom",
            "variant": "sticker" | "scribble" | "question"
          },
          {
            "type": "sketch",
            "element": "arrow" | "circle" | "underline_double" | "loop",
            "targetText": "Optional text this refers to"
          },
          { 
            "type": "box", 
            "label": "Deep Dive" | "Formula" | "Best Practice",
            "content": "Rich content...",
            "color": "yellow" | "green" | "red" | "blue",
            "style": "solid" | "dashed" 
          },
          {
            "type": "code",
            "language": "python",
            "content": "def example():\n  pass"
          },
          { 
            "type": "diagram", 
            "caption": "Architecture",
            "mermaidCode": "graph TD..." 
          },
          {
            "type": "list",
            "items": ["Detail A", "Detail B", "Detail C"]
          }
        ]
      }

      CRITICAL RULES:
      - **Content Density**: Do not summarize too much. Keep important details.
      - **Visuals**: Use Mermaid for ANY process.
      - **DIAGRAM RULES**:
        - Output ONLY the code string.
        - **ALWAYS QUOTE LABELS**: \`id["Label Text"]\`.
        - Use simple syntax: \`graph TD\`, \`mindmap\`.
      - Escape newlines in strings as \\n.
    `;

    const response = await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.3-70b-versatile' });
    const parsed = safeJsonParse(response);

    // Sanitization for Mermaid Code
    if (parsed && parsed.blocks) {
      parsed.blocks.forEach((block: any) => {
        if (block.type === 'diagram' && block.mermaidCode) {
          // Remove markdown fences if present
          block.mermaidCode = block.mermaidCode.replace(/```mermaid/g, '').replace(/```/g, '').trim();

          // Post-processing: Quoting safety
          block.mermaidCode = block.mermaidCode.replace(/([\[\(])(?!"|')([\s\S]*?)(?!"|')([\]\)])/g, (match, open, content, close) => {
            if (/[\(\)\{\}\[\]"']/.test(content)) {
              return `${open}"${content.replace(/"/g, "'")}"${close}`;
            }
            return match;
          });

          // Ensure it starts with a valid directive if missing (heuristic)
          if (!block.mermaidCode.startsWith('graph') && !block.mermaidCode.startsWith('mindmap')) {
            // Default to graph TD if valid syntax isn't obvious, or let it fail if it's total garbage
            // Check for arrow to guess graph
            if (block.mermaidCode.includes('-->')) {
              block.mermaidCode = 'graph TD\n' + block.mermaidCode;
            }
          }
        }
      });
    }

    return parsed;
  } catch (error) {
    console.error("Handwritten Layout Generation Failed:", error);
    // Fallback Mock Layout
    return {
      title: "Note Generation Failed",
      blocks: [
        { type: "box", label: "Error", content: "Could not generate visual layout. Please try again.", color: "red" }
      ]
    };
  }
}

export async function analyzeCode(
  code: string,
  language: string,
  task: 'explain' | 'debug' | 'fix',
  learnerProfile?: LearnerProfile,
  quizResults?: QuizResult[]
): Promise<string> {
  try {
    const adaptiveContext = learnerProfile ? `
    🧠 LEARNER PROFILE (ADAPTIVE INPUT):
    - Skill Level: ${learnerProfile.level}
    - Explanation Preference: ${learnerProfile.explanationPreference}
    - Goal: ${learnerProfile.goalType}
    ` : "";

    const performanceSignals = quizResults && quizResults.length > 0 ? `
    📊 RECENT PERFORMANCE:
    ${quizResults.slice(-3).map(r => `- Quiz on ${r.topicId || 'Topic'}: ${r.percentage}%`).join('\n')}
    ` : "";

    let taskInstruction = "";
    if (task === 'explain') {
      const levelInstruction = learnerProfile?.level === 'beginner'
        ? "Explain simply using everyday analogies and avoid heavy jargon."
        : "Explain with technical depth, mentioning performance implications and best practices.";
      taskInstruction = `TASK: Explain the following ${language} code.\n${levelInstruction}\n\nCODE:\n${code}`;
    } else if (task === 'debug') {
      taskInstruction = `TASK: Find bugs in this ${language} code. ${performanceSignals ? "Pay attention to logic errors in areas where the user has low quiz scores." : ""}\n\nCODE:\n${code}`;
    } else if (task === 'fix') {
      taskInstruction = `TASK: Fix the following ${language} code. Provide the corrected code and a brief explanation suitable for a ${learnerProfile?.level || 'student'} level.\n\nCODE:\n${code}`;
    }

    const prompt = `You are an expert AI Programming Tutor.
    ${adaptiveContext}
    ${performanceSignals}
    
    ${taskInstruction}
    
    STRICT FORMATTING RULES:
    1. Return ONLY 3-5 high-impact bullet points.
    2. Start each bullet with a relevant emoji.
    3. NO paragraphs. NO conversational filler (e.g., "Sure, here's an explanation").
    4. Focus on the "WHY" and "HOW" in a single sentence per point.
    5. Include one "🚀 Technical Impact" point if the learner is not a beginner.
    
    INSTRUCTION: Keep it sharp, pointed, and extremely premium.`;

    const response = await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.3-70b-versatile' });
    return response;
  } catch (error) {
    console.error("Code Analysis Failed", error);
    return "I'm having trouble analyzing this code right now.";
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
      videoContext?: {
        videoId: string;
        startTime: number;
        chapterTitle: string;
      };
    }[];
  }[];
}

export async function generateRoadmap(topic: string, duration: string, level: string, goal?: string): Promise<RoadmapLevel[]> {
  try {
    // --- RECURSIVE ROADMAP GENERATION (POWERED UP) ---

    // PHASE 1: Generate High-Level Modules (The Architecture)
    const modulePrompt = `
      You are a World-Class Curriculum Architect.
      Create the High-Level Structure for a Master Course on: "${topic}".
      
      CONTEXT:
      - Duration: ${duration}
      - Level: ${level}
      - Goal: ${goal || "Complete Mastery"}
      
      TASK:
      Define 4-6 distinct "Learning Modules" that take a student from zero to mastery.
      Order them logically: Foundations -> Core Skills -> Applied Practice -> Advanced Mastery.
      
      RETURN JSON ARRAY:
      [
        { "title": "Module Title", "description": "Specific learning outcome", "estimatedHours": 10 }
      ]
    `;

    const moduleResponse = await generateWithFallback(modulePrompt, { provider: 'groq', model: 'llama-3.3-70b-versatile' });
    const modules = safeJsonParse(moduleResponse);

    if (!Array.isArray(modules)) throw new Error("Failed to generate modules");

    console.log(`✅ Generated ${modules.length} modules. Expanding recursively...`);

    // PHASE 2: Parallel Expansion (The Details)
    // We generate details for ALL modules in parallel for speed, but cleaner than one giant prompt.
    const roadmap: RoadmapLevel[] = await Promise.all(modules.map(async (mod: any, index: number) => {

      const detailPrompt = `
        You are an expert instructor.
        We are building Module ${index + 1}: "${mod.title}" for a "${topic}" course.
        
        CONTEXT:
        - Module Goal: ${mod.description}
        - Level: ${level}
        
        TASK:
        Generate 3-5 comprehensive "Topics" for this module.
        For each topic, provide 2-4 specific "Lessons".
        
        STRICT JSON FORMAT:
        {
          "topics": [
            {
              "title": "Topic Name",
              "description": "Why this matters",
              "estimatedHours": 2,
              "lessons": [
                 { "title": "Lesson Name", "description": "Actionable learning objective", "estimatedMinutes": 30 }
              ]
            }
          ]
        }
      `;

      try {
        const detailResponse = await generateWithFallback(detailPrompt, { provider: 'groq', model: 'llama-3.3-70b-versatile' });
        const details = safeJsonParse(detailResponse);

        return {
          id: `module-${index}`,
          title: mod.title,
          description: mod.description,
          topics: details?.topics || []
        };
      } catch (e) {
        console.error(`Failed to expand module ${mod.title}`, e);
        // Fallback for just this module to avoid total failure
        return {
          id: `module-${index}`,
          title: mod.title,
          description: mod.description,
          topics: []
        };
      }
    }));

    // PHASE 3: Contextualization (The Video Mapping)
    console.log("🎬 Phase 3: Synchronizing course with expert video playlists...");
    try {
      const playlistResults = await searchPlaylists(topic, 1);
      if (playlistResults.length > 0) {
        const topPlaylist = playlistResults[0];
        const playlistId = topPlaylist.id.playlistId;

        let playlistVideos = await getPlaylistItems(playlistId, 10);

        // Enrich videos with chapter data from descriptions
        playlistVideos = playlistVideos.map(v => ({
          ...v,
          chapters: extractChapters(v.description)
        }));

        const contextualizedRoadmap = await mapRoadmapToPlaylist(roadmap, playlistVideos);
        return contextualizedRoadmap;
      }
    } catch (contextError) {
      console.warn("⚠️ Contextual video mapping failed, returning basic roadmap.", contextError);
    }

    return roadmap;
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


/**
 * Advanced Mapping Logic: Synchronizes a Roadmap with specific video chapters.
 */
export async function mapRoadmapToPlaylist(roadmap: RoadmapLevel[], playlistVideos: any[]): Promise<RoadmapLevel[]> {
  console.log("🧠 Starting AI Video Enrichment Phase...");

  // 1. Prepare a flat list of chapters from all videos in the playlist
  const allChapters: { videoId: string; time: number; topic: string }[] = [];
  playlistVideos.forEach(v => {
    const chapters = (v as any).chapters || [];
    chapters.forEach((ch: any) => {
      allChapters.push({ videoId: v.id, time: ch.time, topic: ch.topic });
    });
  });

  if (allChapters.length === 0) {
    console.warn("⚠️ No chapters found in playlist videos for mapping.");
    return roadmap;
  }

  // 2. Map lessons to best chapters in parallel for all modules
  const enrichedRoadmap = await Promise.all(roadmap.map(async (module) => {
    const enrichedTopics = await Promise.all(module.topics.map(async (topic) => {
      const enrichedLessons = await Promise.all(topic.lessons.map(async (lesson) => {

        const mappingPrompt = `
                    You are a Video Mapping Expert.
                    We have a lesson: "${lesson.title}"
                    Lesson Objective: ${lesson.description}
                    
                    Available Video Chapters:
                    ${allChapters.map((ch, i) => `${i}: [Video:${ch.videoId}] ${ch.topic} at ${ch.time}s`).join('\n')}
                    
                    TASK:
                    Select the SINGLE BEST video chapter that teaches this lesson.
                    Return ONLY the index number of the chosen chapter.
                    If NO chapter is a good fit, return "null".
                    
                    JSON:
                    { "index": number | null }
                `;

        try {
          const response = await generateWithFallback(mappingPrompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
          const result = safeJsonParse(response);

          if (result && result.index !== null && allChapters[result.index]) {
            const chapter = allChapters[result.index];
            return {
              ...lesson,
              videoContext: {
                videoId: chapter.videoId,
                startTime: chapter.time,
                chapterTitle: chapter.topic
              }
            };
          }
        } catch (e) {
          console.error("Mapping failed for lesson:", lesson.title);
        }

        return lesson; // Return original if mapping fails
      }));

      return { ...topic, lessons: enrichedLessons };
    }));

    return { ...module, topics: enrichedTopics };
  }));

  return enrichedRoadmap;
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
    return safeJsonParse(response);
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

    // Safe context handling (it might be an object now)
    let safeContext = "";
    if (typeof contextContent === 'string') {
      safeContext = contextContent;
    } else if (typeof contextContent === 'object' && contextContent !== null) {
      // Combine sections if it's the structured lesson object
      if ((contextContent as any).sections) {
        safeContext = (contextContent as any).sections
          .map((s: any) => `[${s.title}]\n${s.content}`)
          .join("\n\n");
      } else {
        safeContext = JSON.stringify(contextContent);
      }
    }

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
      : `You are the "Ultimate AI Teacher" for the lesson topic: "${topicTitle}".
         
         OBJECTIVE: Teach the user by answering their question "${userQuestion}" using current lesson context.
         
         YOUR PERSONA:
         - You are a wise, encouraging, and clear teacher.
         - You speak naturally, as if talking to a student in a classroom.
         - You explain concepts simply but with depth.
         
         STRICT RULES:
         1. **Lesson Bound**: You MUST answer using ONLY the "Lesson Content" provided below. Do not use outside knowledge unless absolutely necessary to explain a defined concept.
         2. **Conversational**: Write as if you are speaking. Avoid heavy markdown lists or complex formatting. Use natural language.
         3. **Direct & Helpful**: Answer the question directly. No "Based on the context" or "The text says". Just teach.
         4. **Concise**: Keep answers under 3-4 sentences unless a deep explanation is requested.
         
         LESSON CONTENT:
         =========================================
         ${safeContext.substring(0, 8000)}
         =========================================
         ${personalNotes ? `User's Personal Notes: ${personalNotes}` : ''}
         
         User Question: "${userQuestion}"`;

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
    const prompt = `Act as an expert Systems Thinker. 
    GOAL: Create a highly effective, structured Mind Map for: "${topic}".

    PHASE 1: DEEP ANALYSIS
    - Analyze the core structure of this topic.
    - Identify the most critical relationships and hierarchy.
    - Determine which concepts must be top-level vs. sub-details.

    PHASE 2: JSON GENERATION
    Based on your analysis, generate the JSON.
    Return a strictly valid JSON object with:
    - "nodes": array of objects { "id": "1", "label": "Main Topic" }
    - "edges": array of objects { "source": "1", "target": "2", "label": "connects to" }
    
    Ensure the root node has id "root".
    Create a comprehensive structure with:
    - 5-7 Main Concepts (Level 1) connecting to Root.
    - 2-3 "Explanation" or "Detail" nodes for EACH Main Concept (Level 2).
    - Total nodes should be roughly 15-20.
    - Labels should be descriptive yet concise (e.g., "Virtual DOM: Efficient Updates").
    Do NOT include position data, just structure.
    
    Output the analysis text first, then the JSON.`;

    // Use user's preferred provider (Vertex/Gemini if selected)
    const response = await generateWithFallback(prompt, { model: 'llama-3.3-70b-versatile' });

    // safeJsonParse will ignore the PHASE 1 analysis text and find the JSON object.
    return safeJsonParse(response);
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

export async function expandMindMapNode(topic: string, subTopic: string): Promise<{ nodes: any[]; edges: any[] }> {
  try {
    const prompt = `You are extending a mind map. 
    The Main Topic is: "${topic}".
    The Sub-Topic to expand is: "${subTopic}".
    
    ANALYSIS:
    Briefly analyze what are the deepest, most valuable insights for "${subTopic}" that fit under "${topic}".

    GENERATION:
    Provide 3-5 "Deep Knowledge" sub-nodes that explain "${subTopic}" in detail.
    Return a strictly valid JSON object with:
    - "nodes": array of objects { "id": "sub1", "label": "Detail 1" }
    - "edges": array of objects { "source": "parent", "target": "sub1", "label": "explains" }
    
    IMPORTANT:
    - Use generic IDs for nodes (e.g., "1", "2", "3"). The system will re-ID them.
    - Edges MUST start from "root" (which represents the Sub-Topic node).
    - Labels should be insightful and specific.`;

    // Use user's preferred provider (Vertex/Gemini if selected)
    const response = await generateWithFallback(prompt, { model: 'llama-3.3-70b-versatile' });

    return safeJsonParse(response);
  } catch (error) {
    console.error("Mind Map Expansion Error:", error);
    return { nodes: [], edges: [] };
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
// ... existing code ...

export interface AnalysisReport {
  summary: string;
  strengths: string[];
  weaknesses: { topic: string; advice: string }[];
  recommendedFocus: string[];
}

export async function generatePerformanceAnalysis(contextPrompt: string): Promise<AnalysisReport> {
  const prompt = `
  You are an expert educational psychologist and data analyst. 
  Analyze the following student performance data and provide a structured report.
  
  CONTEXT:
  ${contextPrompt}
  
  Please provide a JSON response with the following structure:
  {
    "summary": "A encouraging and insightful 2-3 sentence summary of the student's current standing.",
    "strengths": ["List of 3-5 specific skills or topics they are excelling at"],
    "weaknesses": [
      { "topic": "Specific Topic Name", "advice": "Actionable advice on how to improve this specific area." }
    ],
    "recommendedFocus": ["List of 3-5 prioritized actions for their next study session"]
  }
  
  IMPORTANT: Return ONLY valid JSON.
  `;

  try {
    const response = await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
    return safeJsonParse(response);
  } catch (error) {
    console.error("Analysis generation failed:", error);
    return {
      summary: "Unable to generate analysis at this time. Please try again later.",
      strengths: [],
      weaknesses: [],
      recommendedFocus: ["Review your recent quiz results manually."]
    };
  }
}



// --- UNDERSTANDING TOOL AI SERVICES ---

export async function predictSourceContext(initialText: string): Promise<StudyContext['sourcePrediction']> {
  const prompt = `
    Analyze the following text (first few pages of a document).
    
    GOAL: Identify the source material and establish a global context.
    
    TEXT START:
    "${initialText.substring(0, 3000)}..."
    TEXT END
    
    OUTPUT JSON ONLY:
    {
      "title": "Likely Title",
      "author": "Likely Author (or 'Unknown')",
      "style": "The artistic or writing style (e.g., 'Victorian Novel', 'Technical Manual', 'Socratic Dialogue')",
      "mainCharacters": ["List", "of", "likely", "names"],
      "summary": "Brief 2-sentence summary of the setup."
    }
  `;

  try {
    const response = await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.3-70b-versatile' });
    return safeJsonParse(response);
  } catch (error) {
    console.error("Context Prediction Failed:", error);
    return {
      title: "Unknown Document",
      author: "Unknown",
      style: "Standard Text",
      mainCharacters: [],
      summary: "Analysis failed."
    };
  }
}

export async function analyzeChunk(
  text: string,
  mode: StudyMode,
  globalContext?: StudyContext['sourcePrediction']
): Promise<any> {

  const contextBlock = globalContext
    ? `\nGLOBAL CONTEXT (The user is reading this book):\nTitle: ${globalContext.title}\nStyle: ${globalContext.style}\nSummary: ${globalContext.summary}\n`
    : "";

  let prompt = "";
  let jsonFormat = "";

  switch (mode) {
    case 'COMIC':
      prompt = `Convert the following text into a Comic Strip script.
      ${contextBlock}
      STYLE: ${globalContext?.style || "Modern Graphic Novel"}
      
      Create 3-5 panels that visually explain the key segments of this text.
      `;
      jsonFormat = `
      {
        "panels": [
          {
            "description": "Visual description of the scene",
            "characters": ["Who is in this panel"],
            "dialogue": "Speech bubble text (keep it punchy)",
            "caption": "Narrative box text (optional)"
          }
        ]
      }`;
      break;

    case 'MIND_MAP':
      prompt = `Convert the following text into a Mind Map structure.
      ${contextBlock}
      Extract key concepts and their relationships.
      `;
      jsonFormat = `
      {
        "root": "Central Topic of this chunk",
        "nodes": [
          { "id": "1", "label": "Main Concept", "type": "concept" },
          { "id": "2", "label": "Sub Concept", "type": "detail" }
        ],
        "edges": [
          { "source": "root", "target": "1", "label": "includes" },
          { "source": "1", "target": "2", "label": "example" }
        ]
      }`;
      break;

    case 'NOTES':
      prompt = `Create "Short Notes" for this text.
      ${contextBlock}
      Use bullet points, bold key terms, and simple language.
      Output valid Markdown string directly (not JSON).
      `;
      break; // Special case: returns string, not JSON

    case 'SKETCH':
      prompt = `Describe 1 key "Mental Image" or Sketch that represents the core idea of this text.
      ${contextBlock}
      Focus on a conceptual metaphor (e.g., "A bridge connecting two cliffs" for a connection concept).
      `;
      jsonFormat = `
      {
        "concept": "Name of the concept",
        "visualDescription": "Detailed visual description for an artist",
        "Metaphor": "Why this image explains the concept"
      }`;
      break;

    case 'QUIZ':
      prompt = `Generate a 3-question mini-quiz based on this text to test understanding.
      ${contextBlock}
      `;
      jsonFormat = `
      [
        {
          "question": "The Question?",
          "options": ["A", "B", "C", "D"],
          "correctIndex": 0,
          "explanation": "Why A is correct"
        }
      ]
      `;
      break;
  }

  const fullPrompt = `
  ${prompt}
  
  TEXT TO ANALYZE:
  "${text.substring(0, 2000)}"
  
  ${mode !== 'NOTES' ? `OUTPUT STRICT JSON matching this format:\n${jsonFormat}` : ''}
  `;

  try {
    const response = await generateWithFallback(fullPrompt, { provider: 'groq', model: 'llama-3.3-70b-versatile' });

    if (mode === 'NOTES') {
      return { markdown: response };
    }

    return safeJsonParse(response);
  } catch (error) {
    console.error(`Analysis Failed for mode ${mode}:`, error);
    return null;
  }
}

export async function analyzeHandwrittenNotes(
  base64Image: string,
  lessonContext: string
): Promise<HandwritingAnalysisReport> {
  const prompt = `
    You are an expert AI Tutor specialized in handwriting analysis and educational assessment.
    
    TASK:
    1. Extract all text from the provided image of handwritten notes.
    2. Compare the extracted text with the provided "Lesson Context".
    3. Identify any factual mistakes, logical inconsistencies, or missing critical concepts.
    4. Provide constructive feedback and corrections.
    
    LESSON CONTEXT:
    "${lessonContext.substring(0, 5000)}"
    
    OUTPUT FORMAT (STRICT JSON ONLY):
    {
      "extractedText": "Full text extracted from handwriting",
      "mistakes": [
        {
          "original": "The incorrect part from the notes",
          "correction": "The correct factual statement",
          "explanation": "Why the original was incorrect"
        }
      ],
      "accuracyScore": 0-100,
      "feedback": "A premium, detailed summary of their progress. Use Markdown bolding and emojis. Mention specific strengths and one key area to improve. (3-4 sentences)",
      "missingConcepts": ["Concept A", "Concept B"]
    }
  `;

  try {
    const response = await generateWithFallback(prompt, {
      provider: 'groq',
      model: 'llama-3.2-11b-vision-preview'
    }, [base64Image]);

    return safeJsonParse(response);
  } catch (error) {
    console.error("Handwriting Analysis Failed:", error);
    return {
      extractedText: "Analysis failed due to a technical error.",
      mistakes: [],
      accuracyScore: 0,
      feedback: "I couldn't analyze your notes this time. Please try again with a clearer image.",
      missingConcepts: []
    };
  }
}
