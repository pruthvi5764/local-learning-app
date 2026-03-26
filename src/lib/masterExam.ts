// Master Exam - Comprehensive Roadmap Assessment

import type { QuizQuestion } from './ai-service';
import { generateWithFallback } from './ai-service';
import type { LearnerProfile } from '../types';

export interface MasterExamQuestion extends QuizQuestion {
    topicId: string;
    topicTitle: string;
    lessonId?: string;      // NEW: Specific lesson this question tests
    lessonTitle?: string;   // NEW: Lesson name for detailed reporting
    difficulty?: 'easy' | 'medium' | 'hard';
}

export interface TopicPerformance {
    topicId: string;
    topicTitle: string;
    score: number;
    questionsCount: number;
    correctCount: number;
}

export interface MasterExamResult {
    overallScore: number;
    totalQuestions: number;
    correctAnswers: number;
    topicPerformance: TopicPerformance[];
    strengths: string[];      // Topics with >80% score
    weaknesses: string[];     // Topics with <60% score
    recommendations: string[];
    motivationalMessage: string;
    nextSteps: string;
    performanceLevel: 'excellent' | 'good' | 'needs-improvement';
}

/**
 * Generate a comprehensive Master Exam covering ALL lessons in the roadmap
 * Option B: Dynamic scaling - 2-3 questions per lesson
 */
export async function generateMasterExam(
    category: any, // Category with all topics (modules)
    learnerProfile?: LearnerProfile,
    behavioralSignals?: import('./conceptMemory').BehavioralSignals
): Promise<MasterExamQuestion[]> {
    try {
        // Get learner profile
        const storedProfile = typeof localStorage !== 'undefined' ? localStorage.getItem('learnerProfile') : null;
        const profile = learnerProfile || (storedProfile ? JSON.parse(storedProfile) : null);

        // Get behavioral signals
        let signals = behavioralSignals;
        if (!signals) {
            const { getAggregatedSignals } = await import('./conceptMemory');
            signals = getAggregatedSignals();
        }

        const goalType = profile?.goalType || 'skill';
        const startingLevel = profile?.startingLevel || 'basic';

        // ============================================================================
        // EXTRACT ALL LESSONS FROM ALL MODULES
        // ============================================================================
        interface LessonInfo {
            lessonId: string;
            lessonTitle: string;
            lessonDescription: string;
            topicId: string;
            topicTitle: string;
            moduleId: string;
            moduleTitle: string;
            keyConcepts?: string[];
        }

        const allLessons: LessonInfo[] = [];

        // Flatten the roadmap structure: modules -> topics -> lessons
        if (category.topics && Array.isArray(category.topics)) {
            category.topics.forEach((module: any) => {
                const moduleId = module.id || 'unknown-module';
                const moduleTitle = module.title || 'Unknown Module';

                // Each module has subtopics (which are actually lessons in the flattened structure)
                if (module.subtopics && Array.isArray(module.subtopics)) {
                    module.subtopics.forEach((lesson: any) => {
                        allLessons.push({
                            lessonId: lesson.id || `lesson-${allLessons.length}`,
                            lessonTitle: lesson.title || 'Untitled Lesson',
                            lessonDescription: lesson.description || '',
                            topicId: moduleId, // In flattened structure, module is the topic
                            topicTitle: moduleTitle,
                            moduleId: moduleId,
                            moduleTitle: moduleTitle,
                            keyConcepts: lesson.keyConcepts || []
                        });
                    });
                }
            });
        }

        // If no lessons found, fall back to old behavior
        if (allLessons.length === 0) {
            console.warn('No lessons found in roadmap structure, using fallback');
            return generateFallbackExam(category);
        }

        // ============================================================================
        // CALCULATE QUESTIONS PER LESSON (Option B: Dynamic Scaling)
        // ============================================================================
        const questionsPerLesson = 2; // 2-3 questions per lesson
        const totalQuestions = allLessons.length * questionsPerLesson;

        console.log(`📊 Master Exam: ${allLessons.length} lessons, ${totalQuestions} questions total`);

        // ============================================================================
        // BUILD COMPREHENSIVE LESSON LIST FOR AI PROMPT
        // ============================================================================
        const lessonsList = allLessons.map((lesson, idx) => {
            const conceptsStr = lesson.keyConcepts && lesson.keyConcepts.length > 0
                ? `\n     Key Concepts: ${lesson.keyConcepts.join(', ')}`
                : '';
            return `${idx + 1}. [Module: ${lesson.moduleTitle}] ${lesson.lessonTitle}${conceptsStr}`;
        }).join('\n');

        const prompt = `Generate a comprehensive MASTER EXAM covering ALL lessons in the roadmap.

━━━━━━━━━━━━━━━━━━━━━━
ROADMAP CONTEXT
━━━━━━━━━━━━━━━━━━━━━━
Roadmap: ${category.title}
Level: ${category.level || startingLevel}
Total Lessons: ${allLessons.length}

ALL LESSONS TO COVER:
${lessonsList}

━━━━━━━━━━━━━━━━━━━━━━
LEARNER PROFILE
━━━━━━━━━━━━━━━━━━━━━━
Level: ${startingLevel}
Goal: ${goalType}

━━━━━━━━━━━━━━━━━━━━━━
EXAM REQUIREMENTS
━━━━━━━━━━━━━━━━━━━━━━

1. **Question Count**: Generate exactly ${totalQuestions} questions
   - ${questionsPerLesson} questions per lesson
   - MUST cover ALL ${allLessons.length} lessons listed above
   - Distribute evenly across all modules

2. **Coverage**: 
   - Each lesson MUST have ${questionsPerLesson} questions
   - Test key concepts from each lesson
   - Ensure comprehensive coverage of the entire roadmap

3. **Difficulty**:
   - Mix of easy (30%), medium (50%), hard (20%)
   - Progressive difficulty throughout exam

4. **Question Style** (based on goal: ${goalType}):
${goalType === 'skill' ? '   - Practical application and real-world scenarios' : ''}
${goalType === 'exam' ? '   - Definitions, terminology, and structured recall' : ''}
${goalType === 'awareness' ? '   - Big picture and conceptual understanding' : ''}

5. **Format Requirements**:
   - Clear, unambiguous questions
   - 4 options per question
   - Detailed explanations
   - Tag each question with:
     * lessonId: exact lesson ID from the list above
     * lessonTitle: lesson name
     * topicId: module/topic ID
     * topicTitle: module/topic name
     * difficulty: "easy", "medium", or "hard"

━━━━━━━━━━━━━━━━━━━━━━
OUTPUT FORMAT
━━━━━━━━━━━━━━━━━━━━━━

Return ONLY valid JSON array:
[
  {
    "id": "1",
    "question": "Question text",
    "options": ["A", "B", "C", "D"],
    "correctAnswer": 0,
    "explanation": "Detailed explanation",
    "difficulty": "medium",
    "lessonId": "lesson-id-from-list",
    "lessonTitle": "Lesson Name",
    "topicId": "module-id",
    "topicTitle": "Module Name"
  }
]

CRITICAL: Generate exactly ${totalQuestions} questions covering ALL ${allLessons.length} lessons.
Generate the Master Exam now.`;

        const response = await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
        const cleanJson = response.replace(/```json/g, '').replace(/```/g, '').trim();
        const questions = JSON.parse(cleanJson);

        // Ensure all questions have proper metadata
        return questions.map((q: any, index: number) => {
            const lessonIndex = index % allLessons.length;
            const lesson = allLessons[lessonIndex];

            return {
                ...q,
                lessonId: q.lessonId || lesson.lessonId,
                lessonTitle: q.lessonTitle || lesson.lessonTitle,
                topicId: q.topicId || lesson.topicId,
                topicTitle: q.topicTitle || lesson.topicTitle
            };
        });

    } catch (error) {
        console.error("Master Exam Generation Failed", error);
        return generateFallbackExam(category);
    }
}

/**
 * Fallback exam generator for when main generation fails
 */
function generateFallbackExam(category: any): MasterExamQuestion[] {
    const fallbackQuestions: MasterExamQuestion[] = [];
    const topics = category.topics || [];

    topics.slice(0, 5).forEach((topic: any, i: number) => {
        fallbackQuestions.push({
            id: `master-${i + 1}`,
            question: `What is the main concept covered in ${topic.title}?`,
            options: [
                "Fundamental principles",
                "Advanced techniques",
                "Practical applications",
                "All of the above"
            ],
            correctAnswer: 3,
            explanation: `${topic.title} covers multiple aspects including fundamentals, techniques, and applications.`,
            difficulty: "medium",
            topicId: topic.id,
            topicTitle: topic.title,
            lessonId: topic.id,
            lessonTitle: topic.title
        });
    });

    return fallbackQuestions;
}

/**
 * Evaluate Master Exam and generate comprehensive performance report
 */
export async function evaluateMasterExam(
    category: any,
    questions: MasterExamQuestion[],
    userAnswers: Record<string, string>
): Promise<MasterExamResult> {
    // Calculate performance by topic
    const topicPerformanceMap = new Map<string, TopicPerformance>();

    questions.forEach(q => {
        const selected = userAnswers[q.id];
        const isCorrect = String(selected) === String(q.correctAnswer) ||
            q.options[q.correctAnswer] === selected;

        if (!topicPerformanceMap.has(q.topicId)) {
            topicPerformanceMap.set(q.topicId, {
                topicId: q.topicId,
                topicTitle: q.topicTitle,
                score: 0,
                questionsCount: 0,
                correctCount: 0
            });
        }

        const perf = topicPerformanceMap.get(q.topicId)!;
        perf.questionsCount++;
        if (isCorrect) perf.correctCount++;
        perf.score = (perf.correctCount / perf.questionsCount) * 100;
    });

    const topicPerformance = Array.from(topicPerformanceMap.values());

    // Calculate overall score
    const totalQuestions = questions.length;
    const correctAnswers = topicPerformance.reduce((sum, t) => sum + t.correctCount, 0);
    const overallScore = (correctAnswers / totalQuestions) * 100;

    // Identify strengths and weaknesses
    const strengths = topicPerformance
        .filter(t => t.score >= 80)
        .map(t => t.topicTitle);

    const weaknesses = topicPerformance
        .filter(t => t.score < 60)
        .map(t => t.topicTitle);

    // Determine performance level
    let performanceLevel: 'excellent' | 'good' | 'needs-improvement';
    if (overallScore >= 85) performanceLevel = 'excellent';
    else if (overallScore >= 60) performanceLevel = 'good';
    else performanceLevel = 'needs-improvement';

    // Generate motivational message
    let motivationalMessage = '';
    if (performanceLevel === 'excellent') {
        motivationalMessage = `🎉 Outstanding! You've mastered the ${category.title} roadmap!\\n\\nYour comprehensive understanding across all topics is impressive. You're ready to apply these skills in real-world scenarios and tackle advanced challenges.`;
    } else if (performanceLevel === 'good') {
        motivationalMessage = `👍 Great progress! You have a solid understanding of ${category.title}.\\n\\nWith a bit more practice on the weaker areas, you'll achieve mastery. Keep up the good work!`;
    } else {
        motivationalMessage = `🌱 Keep going! Learning ${category.title} takes time and practice.\\n\\nDon't be discouraged - every expert was once a beginner. Focus on the fundamentals and practice regularly. You've got this!`;
    }

    // Generate recommendations
    const recommendations: string[] = [];

    if (weaknesses.length > 0) {
        recommendations.push(`📚 Review these topics: ${weaknesses.slice(0, 3).join(', ')}`);
        recommendations.push(`💡 Revisit the lessons and try the practice quizzes for weak areas`);
    }

    if (strengths.length > 0) {
        recommendations.push(`🌟 You've mastered: ${strengths.slice(0, 3).join(', ')}`);
    }

    if (overallScore < 60) {
        recommendations.push(`🎯 Focus on fundamentals first, then build up to advanced topics`);
        recommendations.push(`🤝 Use the AI Tutor to clarify confusing concepts`);
    } else if (overallScore < 85) {
        recommendations.push(`💪 Practice more exercises to solidify your understanding`);
    }

    // Generate next steps
    let nextSteps = '';
    if (performanceLevel === 'excellent') {
        nextSteps = `🚀 You're ready for the next level! Consider exploring:\\n  • Advanced topics in ${category.title}\\n  • Related roadmaps to expand your knowledge\\n  • Real-world projects to apply your skills`;
    } else if (performanceLevel === 'good') {
        nextSteps = `📖 Recommended next steps:\\n  1. Review weak topics: ${weaknesses.slice(0, 2).join(', ')}\\n  2. Retake topic quizzes for practice\\n  3. Try building a small project\\n  4. Retake Master Exam in a few days`;
    } else {
        nextSteps = `📚 Study plan for improvement:\\n  1. Start with: ${weaknesses[0] || 'basics'}\\n  2. Review all lessons carefully\\n  3. Practice with lesson quizzes\\n  4. Ask AI Tutor for help\\n  5. Retake Master Exam after review`;
    }

    return {
        overallScore,
        totalQuestions,
        correctAnswers,
        topicPerformance,
        strengths,
        weaknesses,
        recommendations,
        motivationalMessage,
        nextSteps,
        performanceLevel
    };
}
