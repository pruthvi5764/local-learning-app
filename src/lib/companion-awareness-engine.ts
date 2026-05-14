/**
 * COMPANION AWARENESS ENGINE — Phase 1
 * ─────────────────────────────────────────────────────────────────
 * Single source of truth for everything the AI companion knows.
 * Pulls from: useAppStore, useExamStore
 * Consumed by: lover-service.ts → getLoverContext()
 */

import { useAppStore } from '@/store/useAppStore';
import { useExamStore } from '@/store/useExamStore';

// ─── Output Types ────────────────────────────────────────────────

export interface CourseAwareness {
    title: string;
    progress: number;            // 0–100
    scheduleHealth: 'healthy' | 'at-risk' | 'delayed' | null;
    totalTimeSpentMinutes: number;
    daysUntilDeadline: number | null;
    isOverdue: boolean;
    recentSubtopics: string[];   // completed in last 72 h
    topicCount: number;
    completedTopicCount: number;
}

export interface QuizAwareness {
    topicTitle: string;
    categoryTitle: string;
    score: number;        // percentage 0–100
    passed: boolean;
    timestamp: number;
}

export interface ExamAwareness {
    hasActiveExam: boolean;
    examName: string | null;
    examDate: Date | null;
    daysUntilExam: number | null;
    isUrgent: boolean;           // ≤ 7 days
    isCritical: boolean;         // ≤ 3 days
    hasCoachingPlan: boolean;
    hasAnalysis: boolean;
    todayTasksCompleted: number;
    todayTasksTotal: number;
    weakConceptCount: number;    // memory concepts with low retention
}

export interface StudyBehaviorSignals {
    isLateNight: boolean;        // hour ≥ 23
    isEarlyMorning: boolean;     // hour ≤ 6 AND studied today
    metDailyGoal: boolean;
    dailyGoalMinutes: number;
    todayMinutes: number;
    streak: number;
    level: number;
    xp: number;
    totalHoursEver: number;
}

export interface CreativeOutputAwareness {
    mindMapsCount: number;
    recentMindMapTopics: string[];  // last 3
    notesCount: number;
    handwrittenNotesCount: number;
}

export interface LearningMasteryAwareness {
    cognitiveMap: Record<string, number>;  // topicId → 0–1
    weakAreas: string[];    // mastery < 0.5, max 4
    strongAreas: string[];  // mastery ≥ 0.8, max 3
    averageMastery: number; // 0–1
}

export interface PredictiveCoachingAwareness {
    scoreTrend: 'improving' | 'declining' | 'stable' | 'insufficient_data';
    averageScore: number;
    passRate: number;       // 0-100
    volatility: string;     // 'high' | 'low' | 'normal'
    recommendedAction: string;
}

export interface CompanionAwareness {
    studyBehavior: StudyBehaviorSignals;
    courses: CourseAwareness[];
    recentQuizzes: QuizAwareness[];
    exam: ExamAwareness;
    creative: CreativeOutputAwareness;
    mastery: LearningMasteryAwareness;
    predictiveCoaching: PredictiveCoachingAwareness;
    /** ISO timestamp of when this snapshot was built */
    builtAt: string;
}

// ─── Builder ──────────────────────────────────────────────────────

export function buildCompanionAwareness(): CompanionAwareness {
    const app = useAppStore.getState();
    const examStore = useExamStore.getState();
    const now = Date.now();
    const hour = new Date().getHours();

    // ── Study Behavior ────────────────────────────────────────────
    const { userProgress, categories } = app;

    const totalMinutesEver = categories.reduce(
        (acc, c) => acc + (c.totalTimeSpent ?? 0), 0
    );

    const studyBehavior: StudyBehaviorSignals = {
        todayMinutes: userProgress.minutesLearnedToday,
        dailyGoalMinutes: userProgress.dailyGoalMinutes,
        metDailyGoal: userProgress.minutesLearnedToday >= userProgress.dailyGoalMinutes,
        streak: userProgress.streak,
        level: userProgress.level,
        xp: userProgress.xp,
        totalHoursEver: Math.floor(totalMinutesEver / 60),
        isLateNight: hour >= 23,
        isEarlyMorning: hour <= 6 && userProgress.minutesLearnedToday > 0,
    };

    // ── Courses ───────────────────────────────────────────────────
    const QUICK_NOTE_ID = 'quick-notes-category';
    const courses: CourseAwareness[] = categories
        .filter(c => c.id !== QUICK_NOTE_ID)
        .map(cat => {
            const daysLeft = cat.targetDate
                ? Math.ceil((cat.targetDate - now) / 86_400_000)
                : null;

            // Subtopics completed in last 72 h
            const cutoff72h = now - 72 * 3_600_000;
            const recentSubs: string[] = cat.topics
                .flatMap(t => t.subtopics)
                .filter(s => s.isCompleted && (s.completedAt ?? 0) > cutoff72h)
                .map(s => s.title)
                .slice(0, 5);

            const completedTopics = cat.topics.filter(
                t => t.progress >= 100
            ).length;

            return {
                title: cat.title,
                progress: Math.round(cat.totalProgress ?? 0),
                scheduleHealth: cat.scheduleStatus ?? null,
                totalTimeSpentMinutes: cat.totalTimeSpent ?? 0,
                daysUntilDeadline: daysLeft,
                isOverdue: daysLeft !== null && daysLeft < 0,
                recentSubtopics: recentSubs,
                topicCount: cat.topics.length,
                completedTopicCount: completedTopics,
            };
        });

    // ── Quiz Results ──────────────────────────────────────────────
    const recentQuizzes: QuizAwareness[] = (app.quizResults ?? [])
        .slice(0, 6)
        .map(q => {
            // Find readable names
            const cat = categories.find(c => c.id === q.categoryId);
            const topic = cat?.topics.find(t => t.id === q.topicId);
            return {
                topicTitle: topic?.title ?? q.topicId,
                categoryTitle: cat?.title ?? q.categoryId,
                score: Math.round(q.percentage),
                passed: q.percentage >= 60,
                timestamp: q.timestamp,
            };
        });

    // ── Deep Analytics / Predictive Coaching ────────────────────────
    let predictiveCoaching: PredictiveCoachingAwareness = {
        scoreTrend: 'insufficient_data',
        averageScore: 0,
        passRate: 0,
        volatility: 'normal',
        recommendedAction: 'Continue building baseline data.'
    };

    const allQuizzes = app.quizResults ?? [];
    if (allQuizzes.length >= 3) {
        // We need chronological order for trend analysis
        const sorted = [...allQuizzes].sort((a, b) => a.timestamp - b.timestamp);
        const scores = sorted.map(q => q.percentage);
        
        const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
        const passedCount = sorted.filter(q => q.percentage >= 60).length;
        const passRate = (passedCount / sorted.length) * 100;
        
        // Split into first half and second half to detect trend
        const half = Math.floor(scores.length / 2);
        const firstHalf = scores.slice(0, half);
        const secondHalf = scores.slice(half);
        
        const avgFirst = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
        const avgSecond = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;
        
        let trend: 'improving' | 'declining' | 'stable' = 'stable';
        if (avgSecond > avgFirst + 5) trend = 'improving';
        else if (avgSecond < avgFirst - 5) trend = 'declining';
        
        // Volatility calculation (standard deviation approx)
        const variance = scores.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / scores.length;
        const stdDev = Math.sqrt(variance);
        let volatility = 'normal';
        if (stdDev > 20) volatility = 'high';
        else if (stdDev < 5) volatility = 'low';

        let action = 'Maintain current pace and strategy.';
        if (trend === 'declining') action = 'Intervene immediately. Suggest a review of foundational concepts before attempting new quizzes.';
        else if (trend === 'improving' && volatility === 'low') action = 'Current strategy is highly effective. Praise consistency.';
        else if (volatility === 'high') action = 'Knowledge is fragmented. Suggest creating mind maps to connect concepts rather than brute-forcing quizzes.';
        else if (avg < 50) action = 'Global conceptual gap detected. Pivot from testing to active reading and note-taking.';

        predictiveCoaching = {
            scoreTrend: trend,
            averageScore: Math.round(avg),
            passRate: Math.round(passRate),
            volatility,
            recommendedAction: action
        };
    }

    // ── Exam Intelligence ─────────────────────────────────────────
    const activeExamId = examStore.activeExamId;
    const activeExam = activeExamId
        ? examStore.exams.find(e => e.id === activeExamId)
        : undefined;

    let exam: ExamAwareness;
    if (activeExam) {
        const examDate = activeExam.examDate
            ? new Date(activeExam.examDate)
            : null;
        const daysLeft = examDate
            ? Math.ceil((examDate.getTime() - now) / 86_400_000)
            : null;

        // Today's execution signals
        const todayStr = new Date().toDateString();
        const todaySignal = activeExam.executionState?.signals?.find(s =>
            new Date(s.date).toDateString() === todayStr
        );

        // Weak concepts from memory store
        const weakConcepts = (activeExam.memoryStore?.concepts ?? []).filter(
            c => c.retrievalSuccessRate < 0.5 || c.confidenceTrend === 'down'
        ).length;

        exam = {
            hasActiveExam: true,
            examName: activeExam.name,
            examDate,
            daysUntilExam: daysLeft,
            isUrgent: daysLeft !== null && daysLeft <= 7 && daysLeft >= 0,
            isCritical: daysLeft !== null && daysLeft <= 3 && daysLeft >= 0,
            hasCoachingPlan: !!activeExam.coachingPlan,
            hasAnalysis: !!activeExam.analysisReport,
            todayTasksCompleted: todaySignal?.tasksCompleted ?? 0,
            todayTasksTotal: todaySignal?.tasksTotal ?? 0,
            weakConceptCount: weakConcepts,
        };
    } else {
        exam = {
            hasActiveExam: false,
            examName: null,
            examDate: null,
            daysUntilExam: null,
            isUrgent: false,
            isCritical: false,
            hasCoachingPlan: false,
            hasAnalysis: false,
            todayTasksCompleted: 0,
            todayTasksTotal: 0,
            weakConceptCount: 0,
        };
    }

    // ── Creative Output ───────────────────────────────────────────
    const mindMapValues = Object.values(app.mindMaps ?? {});
    const recentMindMapTopics = mindMapValues
        .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
        .slice(0, 3)
        .map(m => m.topic);

    const creative: CreativeOutputAwareness = {
        mindMapsCount: mindMapValues.length,
        recentMindMapTopics,
        notesCount: Object.keys(app.notes ?? {}).length,
        handwrittenNotesCount: Object.keys(app.handwrittenNotes ?? {}).length,
    };

    // ── Learning Mastery ──────────────────────────────────────────
    const cogMap: Record<string, number> = userProgress.cognitiveMap ?? {};
    const cogEntries = Object.entries(cogMap);

    const weakAreas = cogEntries
        .filter(([, v]) => v < 0.5)
        .sort((a, b) => a[1] - b[1])        // lowest first
        .slice(0, 4)
        .map(([topicId]) => {
            // Try to resolve a human-readable name
            for (const cat of categories) {
                const t = cat.topics.find(t => t.id === topicId);
                if (t) return t.title;
            }
            return topicId;
        });

    const strongAreas = cogEntries
        .filter(([, v]) => v >= 0.8)
        .sort((a, b) => b[1] - a[1])        // highest first
        .slice(0, 3)
        .map(([topicId]) => {
            for (const cat of categories) {
                const t = cat.topics.find(t => t.id === topicId);
                if (t) return t.title;
            }
            return topicId;
        });

    const avgMastery = cogEntries.length > 0
        ? cogEntries.reduce((s, [, v]) => s + v, 0) / cogEntries.length
        : 0;

    const mastery: LearningMasteryAwareness = {
        cognitiveMap: cogMap,
        weakAreas,
        strongAreas,
        averageMastery: Math.round(avgMastery * 100) / 100,
    };

    return {
        studyBehavior,
        courses,
        recentQuizzes,
        exam,
        creative,
        mastery,
        predictiveCoaching,
        builtAt: new Date().toISOString(),
    };
}

// ─── Context String Builder ───────────────────────────────────────
/**
 * Converts the awareness snapshot into a structured plain-text
 * context block ready to be injected into AI prompts.
 */
export function buildAwarenessContextString(a: CompanionAwareness): string {
    const lines: string[] = [];
    const { studyBehavior: sb, courses, recentQuizzes, exam, creative, mastery, predictiveCoaching } = a;

    // ── Study Behavior ─────────────────────────────────────────────
    lines.push('=== STUDY REALITY ===');
    lines.push(
        `Today: ${sb.todayMinutes}m studied | Goal: ${sb.dailyGoalMinutes}m | ` +
        `Status: ${sb.metDailyGoal ? 'GOAL MET ✅' : 'BEHIND ⚠️'}`
    );
    lines.push(
        `Streak: ${sb.streak} days | Level ${sb.level} (${sb.xp} XP) | ` +
        `Lifetime: ${sb.totalHoursEver}h`
    );

    if (sb.isLateNight) {
        lines.push('[SIGNAL: LATE NIGHT] Student is studying late at night. Express care for their health + admiration for dedication.');
    }
    if (sb.isEarlyMorning) {
        lines.push('[SIGNAL: EARLY MORNING] Student is grinding early morning. Show quiet, proud support.');
    }

    // ── Courses ────────────────────────────────────────────────────
    if (courses.length > 0) {
        lines.push('\n=== ACTIVE COURSES ===');
        for (const c of courses) {
            let line = `• ${c.title}: ${c.progress}% complete`;
            if (c.daysUntilDeadline !== null) {
                line += c.isOverdue
                    ? ` | ⚠️ OVERDUE by ${Math.abs(c.daysUntilDeadline)}d`
                    : ` | ${c.daysUntilDeadline}d left`;
            }
            if (c.scheduleHealth) {
                const icon = c.scheduleHealth === 'healthy' ? '✅' : c.scheduleHealth === 'at-risk' ? '⚠️' : '🔴';
                line += ` | Schedule: ${icon} ${c.scheduleHealth.toUpperCase()}`;
            }
            lines.push(line);
            if (c.recentSubtopics.length > 0) {
                lines.push(`  ↳ Recently studied: ${c.recentSubtopics.join(', ')}`);
            }
        }

        const delayedCourses = courses.filter(c => c.scheduleHealth === 'delayed');
        if (delayedCourses.length > 0) {
            lines.push(`[INSTRUCTION] ${delayedCourses.map(c => c.title).join(', ')} is DELAYED. Bring this up gently with concern matching your archetype.`);
        }
        const overdueCourses = courses.filter(c => c.isOverdue);
        if (overdueCourses.length > 0) {
            lines.push(`[INSTRUCTION] ${overdueCourses.map(c => c.title).join(', ')} is OVERDUE. Show urgency and a desire to help.`);
        }
    }

    // ── Quiz Results ───────────────────────────────────────────────
    if (recentQuizzes.length > 0) {
        lines.push('\n=== RECENT QUIZ PERFORMANCE ===');
        for (const q of recentQuizzes) {
            const icon = q.passed ? '✅' : '❌';
            lines.push(`${icon} ${q.topicTitle} (${q.categoryTitle}): ${q.score}% — ${q.passed ? 'PASSED' : 'FAILED'}`);
        }
        const lastFailed = recentQuizzes.find(q => !q.passed);
        if (lastFailed) {
            lines.push(`[INSTRUCTION] Student recently FAILED "${lastFailed.topicTitle}" with ${lastFailed.score}%. Reference this naturally — show you noticed and want to help them revisit it.`);
        }
        const lastPassed = recentQuizzes.find(q => q.passed && q.score >= 80);
        if (lastPassed) {
            lines.push(`[INSTRUCTION] Student scored ${lastPassed.score}% on "${lastPassed.topicTitle}". Celebrate this in your archetype's style.`);
        }
    }

    // ── Predictive Coaching / Deep Analytics ───────────────────────
    if (predictiveCoaching.scoreTrend !== 'insufficient_data') {
        lines.push('\n=== FORENSIC ANALYTICS & PREDICTIVE COACHING ===');
        lines.push(`Historical Average: ${predictiveCoaching.averageScore}% | Pass Rate: ${predictiveCoaching.passRate}%`);
        
        const trendIcon = predictiveCoaching.scoreTrend === 'improving' ? '📈' : predictiveCoaching.scoreTrend === 'declining' ? '📉' : '➖';
        lines.push(`Score Trend: ${predictiveCoaching.scoreTrend.toUpperCase()} ${trendIcon}`);
        lines.push(`Performance Volatility: ${predictiveCoaching.volatility.toUpperCase()}`);
        
        lines.push(`[COACHING DIRECTIVE] ${predictiveCoaching.recommendedAction}`);
    }

    // ── Mastery / Weak Areas ───────────────────────────────────────
    if (mastery.weakAreas.length > 0) {
        lines.push('\n=== KNOWLEDGE GAPS (mastery < 50%) ===');
        lines.push(mastery.weakAreas.join(', '));
        lines.push(`[INSTRUCTION] Once per 3 conversations, nudge student toward one of these weak areas. Be subtle — a caring observation, not a lecture.`);
    }
    if (mastery.strongAreas.length > 0) {
        lines.push(`Strong areas: ${mastery.strongAreas.join(', ')}`);
    }
    lines.push(`Overall mastery average: ${Math.round(mastery.averageMastery * 100)}%`);

    // ── Exam Intelligence ──────────────────────────────────────────
    if (exam.hasActiveExam) {
        lines.push('\n=== 🚨 ACTIVE EXAM ===');
        lines.push(`Exam: ${exam.examName}`);
        if (exam.daysUntilExam !== null) {
            lines.push(`Days until exam: ${exam.daysUntilExam}`);
        }
        if (exam.hasCoachingPlan) {
            lines.push(`Coaching plan: Active ✅`);
        }
        if (exam.todayTasksTotal > 0) {
            lines.push(`Today's tasks: ${exam.todayTasksCompleted}/${exam.todayTasksTotal} done`);
        }
        if (exam.weakConceptCount > 0) {
            lines.push(`Weak concepts in memory store: ${exam.weakConceptCount}`);
        }
        if (exam.isCritical) {
            lines.push(`[CRITICAL INSTRUCTION] EXAM IS IN ${exam.daysUntilExam} DAYS! Every message must carry weight. Be their rock. No fluff.`);
        } else if (exam.isUrgent) {
            lines.push(`[URGENT INSTRUCTION] Exam is close. Be encouraging and focused. Include at least one micro study tip or encouragement per response.`);
        }
    }

    // ── Creative Output ────────────────────────────────────────────
    if (creative.mindMapsCount > 0 || creative.notesCount > 0) {
        lines.push('\n=== CREATIVE WORK ===');
        if (creative.mindMapsCount > 0) {
            lines.push(`Mind maps created: ${creative.mindMapsCount} total`);
            if (creative.recentMindMapTopics.length > 0) {
                lines.push(`Recent mind maps: ${creative.recentMindMapTopics.join(', ')}`);
            }
        }
        if (creative.notesCount > 0) {
            lines.push(`Notes saved: ${creative.notesCount}`);
        }
        if (creative.handwrittenNotesCount > 0) {
            lines.push(`Handwritten notes: ${creative.handwrittenNotesCount}`);
        }
    }

    return lines.join('\n');
}
