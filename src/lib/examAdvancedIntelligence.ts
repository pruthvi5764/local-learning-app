import { generateWithFallback, safeJsonParse } from './ai-service';
import type { ExamAnalysisReport, AdvancedExamInsights, ExamTruth } from '@/types/examTypes';

/**
 * Builds the mega-prompt to feed raw PDF texts and syllabus into the advanced AI.
 */
function buildAdvancedIntelligencePrompt(
  syllabusText: string,
  rawPapersText: string,
  examConfig: Partial<ExamTruth>
): string {
  const { mode, durationMinutes, conductingBody } = examConfig;
  
  return `You are an elite academic AI forensically analyzing an exam format based on RAW previous question papers.
Your goal is to map the raw past papers into high-level, advanced predictive insights by cross-referencing them against the syllabus.

### Exam Profile:
- Conductor: ${conductingBody || 'Unknown'}
- Mode: ${mode || 'Unknown'}
- Duration: ${durationMinutes || 'Unknown'} mins

### Original Syllabus (Context):
${syllabusText.substring(0, 5000)}

### RAW Past Papers Text:
${rawPapersText.substring(0, 100000)} /* We truncate to ~100k chars to stay safe inside 128k context window */

### TASK:
Analyze the syllabus alongside the actual questions asked in the RAW papers above.

Extract the following in strictly valid JSON matching this schema exactly:
{
  "subjects": [
    {
      "subjectName": "string",
      "highWeightageTopics": [
        { "topic": "string", "frequency": "string (e.g. 'Highly Repeated')", "reasoning": "string", "weightageScore": number (0 to 100) }
      ],
      "repeatedPatterns": [
        { "patternDescription": "string", "examplesFound": "string" }
      ],
      "difficultyTrend": "string"
    }
  ],
  "predictiveTrends": [
    { "trend": "string (e.g., 'Increasing difficulty in organic chemistry')", "explanation": "string", "relatedTopics": ["TopicA", "TopicB"] }
  ],
  "examStrategy": {
    "timeManagement": "string (advanced time management tactics)",
    "negativeMarkingTactics": "string (strategy if negative marking applies)",
    "focusAreas": ["string"]
  },
  "overallSummary": "string (A holistic view of the exam's forensic pattern)"
}

Do NOT use markdown wrappers around the JSON. ONLY output the raw JSON string.`;
}

export async function generateAdvancedInsights(
  syllabusText: string | undefined,
  rawPapers: Array<{ sourceId?: string, cleanedText: string }>,
  examTruth: Partial<ExamTruth>
): Promise<AdvancedExamInsights | undefined> {
  if (!syllabusText && rawPapers.length === 0) {
      console.warn("No syllabus or raw papers provided for Advanced Intelligence.");
      return undefined;
  }

  try {
      console.log("🚀 Firing Advanced Intelligence Protocol with RAW texts...");
      
      const allText = rawPapers.map(p => p.cleanedText).join('\n\n--- NEXT PAPER ---\n\n');
      const prompt = buildAdvancedIntelligencePrompt(syllabusText || "No syllabus provided", allText, examTruth);

      const aiResponse = await generateWithFallback(prompt, {
          provider: 'groq',
          model: 'llama-3.3-70b-versatile'
      });

      const parsed = safeJsonParse(aiResponse) as AdvancedExamInsights;
      
      if (!parsed) {
          throw new Error("Could not parse Advanced Insights JSON.");
      }

      console.log("✅ Advanced Intelligence Acquired successfully.");
      return parsed;

  } catch (err) {
      console.error("Advanced Intelligence Failed:", err);
      return undefined;
  }
}
