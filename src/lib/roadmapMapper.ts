import { v4 as uuidv4 } from 'uuid';
import type { RoadmapLevel } from './ai-service';
import type { Topic, SubTopic } from '@/types';

export function mapRoadmapToTopics(roadmapLevels: RoadmapLevel[]): Topic[] {
    const topics = roadmapLevels.map((level, index) => {
        // Flatten nested AI "topics" and "lessons" into app "SubTopics"
        // We will prepend the AI Topic title to the lesson title to preserve context if needed,
        // or just list them. Let's try to keep them organized.
        // Since the App only supports 2 levels (Topic -> SubTopic), we treat:
        // Level (Module) -> Topic
        // AI Topic -> Group of SubTopics (we can't visually group them easily without structure change)
        // So we will just flatten the lessons.

        const subtopics: SubTopic[] = [];

        level.topics.forEach(aiTopic => {
            aiTopic.lessons.forEach(lesson => {
                subtopics.push({
                    id: uuidv4(),
                    title: lesson.title, // or `${aiTopic.title}: ${lesson.title}`
                    isCompleted: false,
                    type: 'explanation', // Default type
                    estimatedMinutes: lesson.estimatedMinutes,
                    description: lesson.description,
                    timeSpent: 0
                });
            });
        });

        // Inject Modular Quiz at the end of the module
        subtopics.push({
            id: uuidv4(),
            title: `Quiz: ${level.title} Mastery`,
            isCompleted: false,
            type: 'quiz',
            estimatedMinutes: 10,
            description: `Test your understanding of ${level.title}`,
            timeSpent: 0
        });

        return {
            id: level.id || uuidv4(),
            title: level.title,
            subtopics,
            progress: 0,
            isExpanded: index === 0, // Expand first module by default
            description: level.description,
            estimatedTime: `${level.topics.reduce((acc, t) => acc + t.estimatedHours, 0)} hours`,
            totalTimeSpent: 0,
            createdAt: Date.now()
        };
    });

    // Inject Grand Master Exam Section
    const grandExamTopic: Topic = {
        id: uuidv4(),
        title: "Grand Master Exam",
        subtopics: [{
            id: uuidv4(),
            title: "Final Comprehensive Exam",
            isCompleted: false,
            type: 'quiz',
            estimatedMinutes: 60,
            description: "A comprehensive analysis of your entire learning journey.",
            timeSpent: 0
        }],
        progress: 0,
        isExpanded: false,
        description: "Verify your mastery of the entire course.",
        estimatedTime: "1 hour",
        totalTimeSpent: 0,
        createdAt: Date.now()
    };

    // Filter out redundant AI-generated "Final Assessment" or "Grand Exam" modules
    // to prevent duplication with the system-injected Grand Master Exam.
    const filteredTopics = topics.filter(t => {
        const titleLower = t.title.toLowerCase();
        return !titleLower.includes("final assessment") &&
            !titleLower.includes("grand master exam") &&
            !titleLower.includes("final exam");
    });

    return [...filteredTopics, grandExamTopic];
}
