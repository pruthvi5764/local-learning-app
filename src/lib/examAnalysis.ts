// Upgraded Phase 2 - Exam Forensics Engine
// Advanced analysis with question-level intelligence

import { generateWithFallback } from './ai-service';
import type { ExamTruth, ExamAnalysis, ExamTopic } from '@/types/examTypes';

/**
 * PHASE 2 - EXAM FORENSICS (UPGRADED)
 * 
 * New capabilities:
 * - Question archetype analysis
 * - Topic depth profiling
 * - Attempt risk index
 * - Time density analysis
 * - Novelty vs repetition signals
 * - Cross-concept coupling
 * 
 * STEP 1: AI analysis is BLOCKED for predefined exams
 */

export async function performExamForensics(examTruth: ExamTruth): Promise<ExamAnalysis> {
  // STEP 1: Permission check - block AI analysis for predefined exams
  if (examTruth.permissions?.canAnalyze === false) {
    console.log('AI analysis blocked for predefined exam:', examTruth.name);
    return {
      confidence: 0,
      overview: 'Analysis not available for predefined exams in Step 1. Syllabus will be loaded in Step 2.',
      topicPriority: {
        high: [],
        medium: [],
        low: []
      },
      patterns: {
        questionTypes: [],
        commonTopics: [],
        difficultyCurve: 'Not analyzed',
        timeManagementTips: [],
        trapAreas: [],
        confidence: 0
      },
      riskAreas: [],
      assumptions: ['AI analysis is disabled for predefined exams in Step 1'],
      advancedAnalysis: {
        questionArchetypes: [],
        topicDepthProfiles: [],
        attemptRiskIndex: [],
        timeDensityAnalysis: [],
        noveltyProfile: [],
        crossConceptCoupling: [],
        speedVsAccuracyBias: 'balanced',
        unknowns: ['Complete analysis will be available in Step 2']
      }
    };
  }

  try {
    // Prepare input context
    const syllabusText = examTruth.syllabusText ||
      examTruth.syllabus.subjects.map(s =>
        `${s.name}: ${s.topics.map(t => t.name).join(', ')}`
      ).join('\n');

    const modelPapersText = examTruth.modelPapers.length > 0
      ? examTruth.modelPapers.map((paper, i) =>
        `Paper ${i + 1}: ${paper.questions?.length || 0} questions`
      ).join('\n')
      : 'No model papers provided';

    const markingScheme = JSON.stringify(examTruth.markingScheme);

    // UPGRADED FORENSICS PROMPT
    const prompt = `You are a senior exam analyst and coaching faculty.
Your task is to FORENSICALLY ANALYZE an exam based ONLY on the provided syllabus and model question papers.

IMPORTANT:
- You are NOT a teacher.
- You are NOT a planner.
- You are NOT allowed to generate lessons, roadmaps, timelines, or predictions.
- You must NOT invent topics or assume standard syllabus content.

INPUT CONTEXT (SYSTEM PROVIDED):
EXAM NAME: ${examTruth.name}
SYLLABUS TEXT: ${syllabusText}
MODEL QUESTION PAPERS: ${modelPapersText}
MARKING SCHEME: ${markingScheme}

All inputs are ground truth.

HARD STOP RULES ⚠️
❌ NO lesson creation
❌ NO roadmap or plan
❌ NO daily tasks
❌ NO predictions ("this will come")
❌ NO rank / score promises
❌ NO motivational language

If something cannot be determined → state it explicitly.

REQUIRED OUTPUT (STRICT JSON ONLY):

Return ONLY a valid JSON object with the following structure:

{
  "syllabusStructure": [
    {
      "subject": "string",
      "topics": [
        {
          "topic": "string",
          "subtopics": ["string"]
        }
      ]
    }
  ],
  "questionArchetypes": [
    {
      "archetype": "string",
      "description": "string",
      "frequency": 0,
      "exampleTopics": ["string"]
    }
  ],
  "topicDepthProfiles": [
    {
      "topic": "string",
      "depthDistribution": {
        "recall": 0,
        "application": 0,
        "reasoning": 0
      }
    }
  ],
  "weightageAnalysis": [
    {
      "topic": "string",
      "priority": "high|medium|low",
      "evidence": {
        "papersAnalyzed": 0,
        "appearances": 0,
        "relativeFrequency": 0
      },
      "confidence": 0
    }
  ],
  "attemptRiskIndex": [
    {
      "topic": "string",
      "riskScore": 0,
      "riskFactors": ["string"]
    }
  ],
  "timeDensityAnalysis": [
    {
      "topic": "string",
      "avgTimeSeconds": 0,
      "relativeTimeCost": "low|medium|high"
    }
  ],
  "noveltyProfile": [
    {
      "topic": "string",
      "repeatability": "high|medium|low",
      "reasoning": "string"
    }
  ],
  "crossConceptCoupling": [
    {
      "primaryTopic": "string",
      "secondaryTopics": ["string"],
      "evidenceCount": 0
    }
  ],
  "examOverview": {
    "difficultyProfile": "string",
    "speedVsAccuracyBias": "speed|accuracy|balanced",
    "commonMistakes": ["string"]
  },
  "assumptions": ["string"],
  "unknowns": ["string"],
  "analysisConfidence": {
    "score": 0,
    "breakdown": {
      "syllabusClarity": 0,
      "paperCoverage": 0,
      "markingSchemeClarity": 0
    }
  }
}

OUTPUT RULES (STRICT):
❗ Return ONLY JSON
❗ No markdown
❗ No explanations
❗ No comments
❗ No extra text`;

    const response = await generateWithFallback(prompt, {
      provider: 'groq',
      model: 'llama-3.1-8b-instant'
    });

    // Parse the forensics result
    // Helper to clean JSON string from LLM responses
    const cleanJson = (text: string) => {
      // Remove markdown code blocks (```json ... ``` or ``` ... ```)
      const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (jsonMatch) {
        return jsonMatch[1];
      }
      return text;
    };

    const cleanedResponse = cleanJson(response);
    let forensicsData: any;

    try {
      forensicsData = JSON.parse(cleanedResponse);
    } catch (e) {
      console.error('JSON Parse failed. Response:', response);
      throw new Error('Failed to parse analysis JSON. Please try again.');
    }

    // Convert to ExamAnalysis format
    const analysis: ExamAnalysis = {
      confidence: forensicsData.analysisConfidence.score,
      overview: forensicsData.examOverview.difficultyProfile,

      // Map weightage to topic priority
      topicPriority: {
        high: forensicsData.weightageAnalysis
          .filter((w: any) => w.priority === 'high')
          .map((w: any) => ({
            id: w.topic,
            name: w.topic,
            priority: 'high' as const
          })),
        medium: forensicsData.weightageAnalysis
          .filter((w: any) => w.priority === 'medium')
          .map((w: any) => ({
            id: w.topic,
            name: w.topic,
            priority: 'medium' as const
          })),
        low: forensicsData.weightageAnalysis
          .filter((w: any) => w.priority === 'low')
          .map((w: any) => ({
            id: w.topic,
            name: w.topic,
            priority: 'low' as const
          }))
      },

      // Map patterns
      patterns: {
        questionTypes: forensicsData.questionArchetypes.map((a: any) => a.archetype),
        commonTopics: forensicsData.weightageAnalysis
          .filter((w: any) => w.priority === 'high')
          .map((w: any) => w.topic),
        difficultyCurve: forensicsData.examOverview.difficultyProfile,
        timeManagementTips: forensicsData.timeDensityAnalysis
          .filter((t: any) => t.relativeTimeCost === 'high')
          .map((t: any) => `${t.topic} requires high time investment (~${Math.floor(t.avgTimeSeconds / 60)} min)`),
        trapAreas: forensicsData.attemptRiskIndex
          .filter((r: any) => r.riskScore > 60)
          .map((r: any) => r.topic),
        confidence: forensicsData.analysisConfidence.score
      },

      // Risk areas from attempt risk index
      riskAreas: forensicsData.attemptRiskIndex
        .filter((r: any) => r.riskScore > 60)
        .map((r: any) => ({
          topic: r.topic,
          reason: r.riskFactors.join(', ')
        })),

      // Assumptions and unknowns
      assumptions: forensicsData.assumptions,

      // Store advanced analysis in metadata
      advancedAnalysis: {
        questionArchetypes: forensicsData.questionArchetypes,
        topicDepthProfiles: forensicsData.topicDepthProfiles,
        attemptRiskIndex: forensicsData.attemptRiskIndex,
        timeDensityAnalysis: forensicsData.timeDensityAnalysis,
        noveltyProfile: forensicsData.noveltyProfile,
        crossConceptCoupling: forensicsData.crossConceptCoupling,
        speedVsAccuracyBias: forensicsData.examOverview.speedVsAccuracyBias,
        unknowns: forensicsData.unknowns
      }
    };

    return analysis;

  } catch (error) {
    console.error('Exam forensics failed:', error);

    // Fallback analysis
    return {
      confidence: 0,
      overview: `Analysis failed for ${examTruth.name}. Please check input data.`,
      topicPriority: {
        high: [],
        medium: examTruth.syllabus.subjects.flatMap(s => s.topics),
        low: []
      },
      patterns: {
        questionTypes: [],
        commonTopics: [],
        difficultyCurve: 'Unknown',
        timeManagementTips: [],
        trapAreas: [],
        confidence: 0
      },
      riskAreas: [],
      assumptions: ['Analysis unavailable - AI service error'],
      advancedAnalysis: {
        questionArchetypes: [],
        topicDepthProfiles: [],
        attemptRiskIndex: [],
        timeDensityAnalysis: [],
        noveltyProfile: [],
        crossConceptCoupling: [],
        speedVsAccuracyBias: 'balanced',
        unknowns: ['Complete analysis unavailable']
      }
    };
  }
}

/**
 * Legacy functions kept for backward compatibility
 */
export async function extractTopicsFromSyllabus(
  syllabusText: string,
  existingSubjects: string[]
): Promise<any> {
  // This is now handled by performExamForensics
  return {
    subjects: [],
    ambiguities: ['Use performExamForensics for complete analysis'],
    assumptions: [],
    confidence: 0
  };
}

export async function inferWeightage(
  topics: ExamTopic[],
  modelPapers: any[]
): Promise<any[]> {
  // This is now handled by performExamForensics
  return [];
}

export async function detectExamPatterns(
  examName: string,
  modelPapers: any[]
): Promise<any> {
  // This is now handled by performExamForensics
  return {
    questionTypes: [],
    commonTopics: [],
    difficultyCurve: 'Use performExamForensics',
    timeManagementTips: [],
    trapAreas: [],
    confidence: 0
  };
}

export async function generateExamOverview(
  examTruth: ExamTruth,
  patterns: any
): Promise<string> {
  // This is now handled by performExamForensics
  return 'Use performExamForensics for complete analysis';
}
