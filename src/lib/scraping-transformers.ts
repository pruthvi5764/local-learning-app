// Data Transformers for Scraped Content
// Converts scraped educational data into app-compatible formats

import type { ScrapedEducationalContent, CourseData, ExamData, TopicData } from './intelligent-scraper';
import type { PredefinedExamConfig, ExamAnalysis, ExamTopic } from '@/types/examTypes';
import type { ForensicDrillResult } from './exam-forensic-driller';

/**
 * Transform scraped content into PredefinedExamConfig format
 */
export function transformToExamConfig(
    content: ScrapedEducationalContent,
    selectedCourses?: string[],
    selectedExams?: string[]
): PredefinedExamConfig {
    const timestamp = Date.now();
    const year = new Date().getFullYear();

    // Filter courses if specific ones are selected
    const courses = content.courses?.filter(course =>
        !selectedCourses || selectedCourses.includes(course.code)
    ) || [];

    // Filter exams if specific ones are selected
    const exams = content.exams?.filter(exam =>
        !selectedExams || selectedExams.includes(exam.name)
    ) || [];

    // Create exam name
    const examName = exams.length > 0
        ? exams[0].name
        : courses.length > 0
            ? `${courses[0].name} Exam`
            : content.university
                ? `${content.university} Exam`
                : 'Imported Exam';

    // Create subjects from courses or topics
    const subjects = courses.length > 0
        ? courses.map((course, index) => ({
            id: `subject-${course.code || index}`,
            name: course.name,
            topics: content.topics
                ?.filter(topic => topic.name.toLowerCase().includes(course.name.toLowerCase()))
                .map(topic => ({
                    id: `topic-${Math.random().toString(36).substr(2, 9)}`,
                    subjectId: `subject-${course.code || index}`,
                    name: topic.name,
                    subtopics: topic.subtopics?.map(st => ({
                        id: `sub-${Math.random().toString(36).substr(2, 9)}`,
                        topicId: `topic`,
                        name: st,
                        depth: 'understand' as const
                    })) || [],
                    priority: 'medium' as const
                })) || [],
            weightage: 100 / courses.length
        }))
        : content.topics
            ? [{
                id: 'subject-general',
                name: 'General Topics',
                topics: content.topics.map(t => ({
                    id: `topic-${Math.random().toString(36).substr(2, 9)}`,
                    subjectId: 'subject-general',
                    name: t.name,
                    subtopics: t.subtopics?.map(st => ({
                        id: `sub-${Math.random().toString(36).substr(2, 9)}`,
                        topicId: `topic`,
                        name: st,
                        depth: 'understand' as const
                    })) || [],
                    priority: 'medium' as const
                })),
                weightage: 100
            }]
            : [];

    // Calculate total marks from exams
    const totalMarks = exams.reduce((sum, exam) => sum + (exam.totalMarks || 0), 0) || 100;

    // Calculate duration from exams
    const duration = exams.reduce((sum, exam) => sum + (exam.duration || 0), 0) || 180;

    // Generate Synthetic Analysis
    const allTopics: ExamTopic[] = subjects.flatMap(s => s.topics);
    // Simple distribution for "Simulated AI Analysis"
    const highPriority = allTopics.slice(0, Math.ceil(allTopics.length * 0.2));
    const mediumPriority = allTopics.slice(Math.ceil(allTopics.length * 0.2), Math.ceil(allTopics.length * 0.7));
    const lowPriority = allTopics.slice(Math.ceil(allTopics.length * 0.7));

    const analysis: ExamAnalysis = {
        overview: `Comprehensive analysis of ${content.university || 'scraped content'}. Covers ${subjects.length} main subjects with ${allTopics.length} detected topics. The curriculum appears to focus on ${subjects.map(s => s.name).slice(0, 3).join(', ')}.`,
        confidence: content.confidence || 0.85,
        generatedAt: new Date(),
        topicPriority: {
            high: highPriority,
            medium: mediumPriority,
            low: lowPriority
        },
        patterns: {
            questionTypes: ["Theory", "Problem Solving", "Conceptual"],
            commonTopics: highPriority.map(t => t.name).slice(0, 5),
            difficultyCurve: "Standard Academic Progression (Low to High complexity)",
            timeManagementTips: [
                `Allocate ${Math.floor(duration / 3)} minutes for high-priority topics`,
                "Review definitions first"
            ],
            confidence: 0.85
        },
        riskAreas: [],
        assumptions: [
            "Content is based on latest available web information",
            "Exam pattern follows standard university guidelines"
        ]
    };

    return {
        id: `scraped-${timestamp}`,
        version: 'v1',
        name: examName,
        year: year,
        conductingBody: content.university || 'Web Import',
        mode: 'computer-based',
        durationMinutes: duration,
        description: `Imported from web scraping${content.university ? ` - ${content.university}` : ''}`,
        subjects: subjects,
        questionRule: {
            totalQuestionsShown: 100,
            questionsToAttempt: 100,
            isOptional: false
        },
        markingScheme: {
            totalMarks: totalMarks,
            sections: subjects.map(subject => ({
                id: subject.id,
                name: subject.name,
                totalQuestions: Math.floor(100 / subjects.length),
                marksPerQuestion: totalMarks / 100,
                questionType: 'mixed' as const,
                optional: false
            })),
            negativeMarking: {
                enabled: false,
                deduction: 0
            },
            timeLimit: duration
        },
        permissions: {
            canEdit: true,
            canDelete: true,
            canAnalyze: true
        },
        analysis: analysis, // ATTACHED ANALYSIS
        createdAt: new Date()
    };
}

/**
 * Transform course data to subject structure
 */
export function courseToSubject(course: CourseData, topics?: TopicData[]) {
    return {
        id: `subject-${course.code}`,
        name: course.name,
        topics: topics?.map(t => t.name) || [],
        weightage: 100,
        credits: course.credits,
        instructor: course.instructor,
        description: course.description
    };
}

/**
 * Transform exam data to exam config
 */
export function examDataToConfig(exam: ExamData, course?: CourseData): Partial<PredefinedExamConfig> {
    return {
        name: exam.name,
        durationMinutes: exam.duration || 180,
        markingScheme: {
            totalMarks: exam.totalMarks || 100,
            sections: [],
            negativeMarking: {
                enabled: false,
                deduction: 0
            },
            timeLimit: exam.duration || 180
        }
    };
}

/**
 * Group topics by course or subject
 */
export function groupTopicsByCourse(
    topics: TopicData[],
    courses: CourseData[]
): Map<string, TopicData[]> {
    const grouped = new Map<string, TopicData[]>();

    courses.forEach(course => {
        const courseTopics = topics.filter(topic =>
            topic.name.toLowerCase().includes(course.name.toLowerCase()) ||
            topic.name.toLowerCase().includes(course.code.toLowerCase())
        );
        if (courseTopics.length > 0) {
            grouped.set(course.code, courseTopics);
        }
    });

    // Add ungrouped topics
    const ungrouped = topics.filter(topic =>
        !Array.from(grouped.values()).flat().includes(topic)
    );
    if (ungrouped.length > 0) {
        grouped.set('general', ungrouped);
    }

    return grouped;
}

/**
 * Create study schedule from topics
 */
export function createStudySchedule(topics: TopicData[], startDate: Date, examDate: Date) {
    const days = Math.floor((examDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    const topicsPerDay = Math.ceil(topics.length / days);

    const schedule = [];
    let currentDate = new Date(startDate);

    for (let i = 0; i < topics.length; i += topicsPerDay) {
        const dayTopics = topics.slice(i, i + topicsPerDay);
        schedule.push({
            date: new Date(currentDate),
            topics: dayTopics.map(t => t.name)
        });
        currentDate.setDate(currentDate.getDate() + 1);
    }

    return schedule;
}

/**
/**
 * Forensic drill metadata — passed separately to the store so it can be
 * persisted on ExamTruth.syllabusText (which already exists on the type).
 * Does NOT require a new field on PredefinedExamConfig.
 */
export interface ForensicDrillMeta {
    syllabusText?: string;
    syllabusUrl?: string;
    importantDates: import('./exam-forensic-driller').ImportantDates;
    analysisReadiness: import('./exam-forensic-driller').AnalysisReadiness;
    failedDownloads: string[];
    downloadedFiles: File[]; // For pre-loading the analysis dialog
}

/**
 * Transform a ForensicDrillResult into a [PredefinedExamConfig, ForensicDrillMeta] tuple.
 *
 * The config is used to create the exam in the store.
 * The meta is passed to createPredefinedExam so ExamTruth.syllabusText is populated
 * and the analysis dialog is pre-filled correctly.
 *
 * No force-casts. No undefined fields. Compiler-verified.
 */
export function transformForensicDrillToExamConfig(
    drill: ForensicDrillResult
): [PredefinedExamConfig, ForensicDrillMeta] {
    const timestamp = Date.now();
    const year = new Date().getFullYear();

    // Build subjects (sparse — enriched after analysis confirms syllabus)
    const subjects = [
        {
            id: 'subject-general',
            name: drill.examName,
            topics: [] as import('@/types/examTypes').ExamTopic[],
            weightage: 100
        }
    ];

    // Map pattern sections to ExamSection[]
    const patternSections = (drill.examPattern.sections || []).map((s, i) => ({
        id: `section-${i}`,
        name: s,
        totalQuestions: Math.floor(
            (drill.examPattern.questionCount || 90) /
            Math.max(1, drill.examPattern.sections?.length || 1)
        ),
        marksPerQuestion: 4,
        questionType: 'mcq' as const,
        optional: false
    }));

    const totalMarks = drill.examPattern.totalMarks || 300;
    const duration = drill.examPattern.duration || 180;

    // Bug 4 fix: ExamMode is 'computer-based' | 'paper-based' | 'mixed'
    // 'pen-paper' is NOT in the union. Map 'offline' → 'paper-based'.
    const mode: import('@/types/examTypes').ExamMode =
        drill.examPattern.mode === 'offline' ? 'paper-based' : 'computer-based';

    const config: PredefinedExamConfig = {
        id: `drilled-${timestamp}`,
        version: 'v1',
        name: drill.examName,
        year,
        conductingBody: 'URL Import',
        mode,
        durationMinutes: duration,
        description: `Forensically imported from ${drill.examUrl}`,
        subjects,
        questionRule: {
            totalQuestionsShown: drill.examPattern.questionCount || 90,
            questionsToAttempt: drill.examPattern.questionCount || 90,
            isOptional: false
        },
        markingScheme: {
            totalMarks,
            sections: patternSections.length > 0
                ? patternSections
                : [{ id: 'section-0', name: 'General', totalQuestions: 90,
                     marksPerQuestion: 4, questionType: 'mcq' as const, optional: false }],
            negativeMarking: {
                enabled: (drill.examPattern.negativeMarking || 0) > 0,
                deduction: drill.examPattern.negativeMarking || 0
            },
            timeLimit: duration
        },
        permissions: { canEdit: true, canDelete: true, canAnalyze: true },
        createdAt: new Date()
    };

    // Bug 3 fix: forensic metadata is returned separately, not stuffed into
    // PredefinedExamConfig which has no metadata field.
    const meta: ForensicDrillMeta = {
        syllabusText: drill.syllabusText,
        syllabusUrl: drill.syllabusUrl,
        importantDates: drill.importantDates,
        analysisReadiness: drill.analysisReadiness,
        failedDownloads: drill.failedDownloads,
        downloadedFiles: drill.downloadedFiles
    };

    return [config, meta];
}
