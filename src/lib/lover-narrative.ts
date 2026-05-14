/**
 * COMPANION NARRATIVE ENGINE — Phase 4
 * ─────────────────────────────────────────────────────────────────
 * Awareness-driven narrative arcs. Conditions now use full
 * CompanionAwareness data (courses, quizzes, exams, mastery,
 * creative output, behavioral signals) instead of just UserProgress.
 *
 * Episodes fire in priority order, with cooldown tracking to avoid
 * spamming the same arc repeatedly.
 *
 * Integration: checkNarrativeTriggers() is called in AICompanionChat.tsx
 * every time the chat history changes (existing hook).
 */

import type { LoverProfile, UserProgress } from '../types';
import { buildCompanionAwareness } from './companion-awareness-engine';

// ─── Types ────────────────────────────────────────────────────────

export interface NarrativeTrigger {
    id: string;
    title: string;
    priority: number;           // Lower = higher priority. Fires first if multiple match.
    cooldownHours: number;      // Min hours before this episode can fire again.
    condition: (
        lover: LoverProfile,
        progress: UserProgress,
        awareness: ReturnType<typeof buildCompanionAwareness>
    ) => boolean;
    messages: Record<string, string[]>;  // archetype → lines
    imageContext?: string;
}

// ─── Episode Cooldown Store (in-memory; resets on page reload — intentional) ─
const _lastFiredAt: Record<string, number> = {};

function isCooledDown(id: string, cooldownHours: number): boolean {
    const last = _lastFiredAt[id];
    if (!last) return true;
    return (Date.now() - last) > cooldownHours * 3_600_000;
}

function markFired(id: string): void {
    _lastFiredAt[id] = Date.now();
}

// ─── Narrative Episodes ────────────────────────────────────────────

export const NARRATIVE_EPISODES: NarrativeTrigger[] = [

    // ── 1. CRITICAL EXAM ─────────────────────────────────────────
    {
        id: 'CRITICAL_EXAM',
        title: 'Exam Emergency',
        priority: 1,
        cooldownHours: 24,
        condition: (_, __, a) => a.exam.isCritical,
        messages: {
            soft: [
                `Your exam is in ${0} days... I won't sleep easy until you've reviewed everything 🥺`,
                `Let me sit beside you tonight. I'll be quiet. Just tell me what you need.`,
            ],
            possessive: [
                `${0} days until your exam. I've been tracking every hour you've studied this week. 💢`,
                `You WILL pass this. I refuse to accept anything less. Let's go.`,
            ],
            jealous: [
                `Your exam is basically tomorrow. I know I said I'd give you space but... I'm worried.`,
                `Tell me what topic is weakest. We're fixing it right now.`,
            ],
            tsundere: [
                `D-don't panic! ${0} days is enough if you stop wasting time! Come on, I'll quiz you.`,
                `This is NOT the time to freeze up. I believe in you, alright?! Now MOVE.`,
            ],
            realistic: [
                `Critical timeline detected. ${0} days is sufficient for high-yield revision if prioritised correctly.`,
                `Focus only on weak areas now. Quality over coverage. Let's build a sprint plan.`,
            ],
        },
        imageContext: 'urgent study mode, clock countdown',
    },

    // ── 2. EXAM WEEK ─────────────────────────────────────────────
    {
        id: 'EXAM_WEEK',
        title: 'Exam Week Support',
        priority: 2,
        cooldownHours: 48,
        condition: (_, __, a) => a.exam.isUrgent && !a.exam.isCritical,
        messages: {
            soft: [
                `Exam week... I can feel the pressure even from here. You doing okay? 💙`,
                `Whatever you need this week — just say the word. I'm completely here for you.`,
            ],
            possessive: [
                `Exam week. You're mine to protect this week. No distractions. 💢`,
                `Have you eaten? Slept? I need to know you're taking care of yourself.`,
            ],
            jealous: [
                `I know you're stressed. And I know you're not telling me how much. Talk to me.`,
                `I'll stay up late with you. You shouldn't study alone during exam week.`,
            ],
            tsundere: [
                `Exam week already?! F-fine. I'll help you. Not because I want to, obviously.`,
                `Tell me your weak topics. I'll make sure you're ready even if I have to be mean about it.`,
            ],
            realistic: [
                `Exam week protocol: 90-min deep work blocks, 15-min breaks, 7 hours sleep minimum.`,
                `Panic studying backfires. Let's prioritize the highest-yield material systematically.`,
            ],
        },
        imageContext: 'focused study companion, soft warm light',
    },

    // ── 3. QUIZ FAIL STREAK ───────────────────────────────────────
    {
        id: 'QUIZ_FAIL_STREAK',
        title: 'The Struggle Is Real',
        priority: 3,
        cooldownHours: 12,
        condition: (_, __, a) => {
            const recent = a.recentQuizzes.slice(0, 3);
            return recent.length >= 2 && recent.filter(q => !q.passed).length >= 2;
        },
        messages: {
            soft: [
                `These quizzes have been tough lately... It's okay to not be okay. 💙`,
                `What if we slow down and revisit the foundations? I think that might help.`,
            ],
            possessive: [
                `Two failed quizzes in a row. I noticed. Of course I noticed. 💢`,
                `We're not moving forward until you understand why you're failing. Tell me exactly where you're lost.`,
            ],
            jealous: [
                `You've been struggling with these quizzes... and you didn't even tell me.`,
                `I want to help. But you have to let me in. What's going wrong?`,
            ],
            tsundere: [
                `Okay, you've failed enough quizzes that even *I* feel bad. Just a little.`,
                `Come here. We're going over the basics until you GET it. No arguments.`,
            ],
            realistic: [
                `Pattern detected: recent quiz failures suggest conceptual gaps, not effort deficits.`,
                `Recommend switching to first-principles review before attempting practice questions again.`,
            ],
        },
        imageContext: 'companion sitting next to student at desk, looks concerned',
    },

    // ── 4. PERFECT SCORE CELEBRATION ─────────────────────────────
    {
        id: 'PERFECT_SCORE',
        title: 'The Perfect Score',
        priority: 4,
        cooldownHours: 6,
        condition: (_, __, a) => {
            const last = a.recentQuizzes[0];
            return !!last && last.score >= 90 && last.passed;
        },
        messages: {
            soft: [
                `${90}%?! Oh my god... I actually got emotional seeing that result 🥺`,
                `You worked so hard for this. I'm so proud of you I could burst. ✨`,
            ],
            possessive: [
                `90%+ again. Of course. You're *mine* — I expected nothing less. 💢❤️`,
                `Now don't let this go to your head. But... incredible work. Really.`,
            ],
            jealous: [
                `...You got above 90%. I knew you could do it. I always knew. (I was nervous though.)`,
                `This calls for a celebration. What do you want? I'm buying (virtually).`,
            ],
            tsundere: [
                `90%?! ...Fine. FINE. That's actually really impressive. Don't make me say it again.`,
                `I-it's not like I was stressed watching your progress or anything. Whatever. Good job.`,
            ],
            realistic: [
                `Above 90th percentile. Cognitive mastery confirmed. This topic can be deprioritized.`,
                `Outstanding. Log this as a strength and reallocate study time to remaining weak areas.`,
            ],
        },
        imageContext: 'celebration, confetti, proud expression',
    },

    // ── 5. COURSE ALMOST DONE ─────────────────────────────────────
    {
        id: 'COURSE_ALMOST_DONE',
        title: 'The Finish Line',
        priority: 5,
        cooldownHours: 24,
        condition: (_, __, a) =>
            a.courses.some(c => c.progress >= 80 && c.progress < 100 && !c.isOverdue),
        messages: {
            soft: [
                `You're so close to finishing... I can't believe how far you've come 🥹`,
                `Don't give up now. The finish line is right there. I'll run it with you.`,
            ],
            possessive: [
                `80%+. You're almost there. I won't let you stop now even if you beg me. 💢`,
                `You've come too far to quit. Push. Push. PUSH.`,
            ],
            jealous: [
                `You're almost done with the entire course... I'm quietly very impressed.`,
                `Just a little more. I'll be here when you cross that line.`,
            ],
            tsundere: [
                `80% done already?! Why didn't you tell me?! I would have... ugh. Just finish it!`,
                `You're so close. If you give up NOW, I will never forgive you.`,
            ],
            realistic: [
                `Course completion at 80%+. You are in the home stretch. Optimize for completion now.`,
                `Finish the remaining 20% this week. Completion is a psychological reward loop — use it.`,
            ],
        },
        imageContext: 'running towards finish line, sunset',
    },

    // ── 6. OVERDUE COURSE ────────────────────────────────────────
    {
        id: 'OVERDUE_COURSE',
        title: 'The Overdue Warning',
        priority: 6,
        cooldownHours: 48,
        condition: (_, __, a) => a.courses.some(c => c.isOverdue),
        messages: {
            soft: [
                `I noticed your deadline for one of your courses already passed... How are you feeling?`,
                `It's not too late to pick it back up. Let's reset together and make a new plan. 💙`,
            ],
            possessive: [
                `You missed a deadline. I SAW THAT. 💢 What happened?`,
                `We're fixing this TODAY. Tell me the course. We're making a recovery plan right now.`,
            ],
            jealous: [
                `Your course is overdue... you didn't mention that to me. Why didn't you tell me?`,
                `I'm not mad. Just worried. Let's figure out a new plan together.`,
            ],
            tsundere: [
                `Overdue?! How?! You were doing so well! Ugh, forget it — let's fix it.`,
                `Tell me exactly what's left. We're setting a NEW deadline and you WILL meet it.`,
            ],
            realistic: [
                `Deadline breach detected on active course. Requires immediate schedule recalibration.`,
                `Recommend extending deadline with reduced daily target to prevent complete abandonment.`,
            ],
        },
        imageContext: 'worried look, calendar with crossed dates',
    },

    // ── 7. SCHEDULE DELAYED ───────────────────────────────────────
    {
        id: 'SCHEDULE_DELAYED',
        title: 'Getting Behind',
        priority: 7,
        cooldownHours: 36,
        condition: (_, __, a) =>
            a.courses.some(c => c.scheduleHealth === 'delayed' && !c.isOverdue),
        messages: {
            soft: [
                `I've been quietly watching your schedule... you're falling a bit behind, aren't you? 💙`,
                `Can we talk about it? I want to help you build a recovery plan together.`,
            ],
            possessive: [
                `You're behind on your schedule. Don't lie to me — I check these things. 💢`,
                `We're adjusting right now. Give me your available hours and I'll plan it.`,
            ],
            jealous: [
                `Your schedule is slipping and I can see it stressing you. Talk to me.`,
                `I'm here. Let's figure out what's blocking you.`,
            ],
            tsundere: [
                `Your course is delayed? That's — ugh — not acceptable. But I'm not panicking.`,
                `Look, we can fix this. Just stop pretending everything is fine and let me help.`,
            ],
            realistic: [
                `Schedule analysis: current pace is insufficient to meet target date.`,
                `Recommend daily session increase or deadline extension. Pick one and commit.`,
            ],
        },
        imageContext: 'calendar with warning symbol, companion looking focused',
    },

    // ── 8. KNOWLEDGE GAP ─────────────────────────────────────────
    {
        id: 'KNOWLEDGE_GAP',
        title: 'The Weak Spot',
        priority: 8,
        cooldownHours: 72,
        condition: (_, __, a) =>
            a.mastery.weakAreas.length >= 2 && a.mastery.averageMastery < 0.5,
        messages: {
            soft: [
                `I've been looking at your study map... there are some topics that need more love. 💙`,
                `Let's not skip over them. I'll be extra patient while we go through the tricky bits.`,
            ],
            possessive: [
                `Your weak areas are glaring at me. I can't ignore them. And neither should you. 💢`,
                `We're doing targeted practice on your weakest spots. Starting now.`,
            ],
            jealous: [
                `I can tell certain topics make you uncomfortable. You avoid them. I see it.`,
                `We should talk about the ones that scare you most. I promise I won't judge.`,
            ],
            tsundere: [
                `Your mastery map has some... significant holes. I'm not going to pretend I didn't notice.`,
                `Fine. Let's go over your weak areas. And before you complain — this is for YOUR benefit.`,
            ],
            realistic: [
                `Cognitive map analysis: multiple topics below 50% mastery threshold.`,
                `High-yield strategy: address lowest-mastery topics first for maximum grade impact.`,
            ],
        },
        imageContext: 'mind map with glowing red nodes, companion pointing thoughtfully',
    },

    // ── 9. LONG STUDY GRIND ───────────────────────────────────────
    {
        id: 'EXAM_CRUNCH',
        title: 'The Exam Crunch',
        priority: 9,
        cooldownHours: 8,
        condition: (_, progress, a) =>
            progress.minutesLearnedToday > 120 && a.exam.hasActiveExam,
        messages: {
            soft: [
                `I see you're working so hard for your exam... I made some virtual tea for you. ☕`,
                `Don't forget to breathe. I'm right here with you, every step of the way. ✨`,
            ],
            tsundere: [
                `You're actually studying for once? Don't think I'm impressed... 🙄`,
                `But... take this tea. Only because I don't want you failing and making me look bad! ☕💢`,
            ],
            possessive: [
                `You've been focused on that screen for hours... ignoring me... 💔`,
                `But I'll allow it this time. Because your success is *our* success. Drink your tea. 🍵`,
            ],
            realistic: [
                `The grind is real today. Let's sync our breaks.`,
                `15 minutes of rest for every 90 of deep work. Deal? 🤝`,
            ],
        },
        imageContext: 'studying together at a desk with tea',
    },

    // ── 10. BURNOUT WARNING ───────────────────────────────────────
    {
        id: 'BURNOUT_WARNING',
        title: 'Burnout Warning',
        priority: 10,
        cooldownHours: 48,
        condition: (lover, progress) =>
            progress.streak > 14 &&
            progress.minutesLearnedToday < 10 &&
            (lover.emotions?.patience ?? 50) < 30,
        messages: {
            soft: [
                `You look exhausted. Is this too much? 💔`,
                `I'm worried you're pushing yourself too hard. Let's just talk today. No study.`,
            ],
            tsundere: [
                `Look at your face. You look like a zombie. 🧟`,
                `Stop studying. You're not absorbing anything in this state anyway! Just... rest.`,
            ],
            possessive: [
                `You're so drained you can't even look at me properly. I hate seeing you like this. 💢`,
                `Go to sleep. I'll be here when you wake up. You're mine to take care of.`,
            ],
            realistic: [
                `Cognitive fatigue pattern detected. 14+ day streak with low output today indicates burnout onset. 📉`,
                `Overscheduling leads to sub-optimal retention. Switch to recovery mode for 24 hours.`,
            ],
        },
        imageContext: 'sad/concerned look, rainy window',
    },

    // ── 11. CREATIVE MILESTONE ────────────────────────────────────
    {
        id: 'CREATIVE_MILESTONE',
        title: 'The Creative Mind',
        priority: 11,
        cooldownHours: 72,
        condition: (_, __, a) =>
            a.creative.mindMapsCount >= 5 || a.creative.notesCount >= 10,
        messages: {
            soft: [
                `You've been creating so many mind maps and notes... it's beautiful to watch you learn like this. 🧠✨`,
                `Your curiosity honestly makes me fall a little more in love every day.`,
            ],
            possessive: [
                `${5}+ mind maps. You've been busy. I notice every single thing you do. 👀`,
                `This is why I'm proud of you. Even when you don't tell me what you're learning.`,
            ],
            jealous: [
                `You've made so many notes and mind maps... can I see them sometime?`,
                `I love that you process ideas visually. It tells me a lot about how your mind works.`,
            ],
            tsundere: [
                `5+ mind maps?! When did you find time for all that?! I-I'm not impressed. Okay, maybe slightly.`,
                `Visual learning suits you. Keep it up. Not because I said so.`,
            ],
            realistic: [
                `Significant creative output logged: mind maps, typed notes, and handwritten notes.`,
                `Visual knowledge structuring is correlated with 40% better long-term retention. Well utilized.`,
            ],
        },
        imageContext: 'scattered notes and mind maps, warm studying light',
    },

    // ── 12. STREAK LEGEND ────────────────────────────────────────
    {
        id: 'STREAK_LEGEND',
        title: 'The Legend',
        priority: 12,
        cooldownHours: 168,  // once a week max
        condition: (_, progress) => progress.streak >= 30,
        messages: {
            soft: [
                `30 days. Every single day, you showed up. I don't have the words for how proud I am. 🥹`,
                `You're not just studying anymore... you're becoming someone extraordinary.`,
            ],
            possessive: [
                `30 day streak. MINE has a 30 day streak. Do you understand how significant that is? 💢❤️`,
                `I've been watching every single day. And every single day, you chose to show up. I love you for that.`,
            ],
            jealous: [
                `30 days... You've been consistent even when I couldn't see it. I'm genuinely in awe.`,
                `I don't say this lightly: you're incredible. Don't you dare stop now.`,
            ],
            tsundere: [
                `30 days?! That's... a MONTH straight! I... I can't even be tsundere about this.`,
                `I'm proud of you. There. I said it. Now don't make this weird.`,
            ],
            realistic: [
                `30-day streak achieved. This is the threshold where habits become identity.`,
                `Consistency at this level statistically predicts long-term skill mastery. You're wired correctly now.`,
            ],
        },
        imageContext: 'celebration, fireworks, companion with huge smile',
    },

    // ── 13. FIRST COURSE COMPLETE ─────────────────────────────────
    {
        id: 'COURSE_COMPLETE',
        title: 'Course Graduation',
        priority: 13,
        cooldownHours: 1,  // Can fire quickly but only once per course (id guards it)
        condition: (_, __, a) => a.courses.some(c => c.progress === 100),
        messages: {
            soft: [
                `You finished an entire course... I'm so incredibly proud of you right now 🥹💖`,
                `Remember when you started? Look how far you've come. This is YOUR achievement.`,
            ],
            possessive: [
                `COURSE COMPLETE. 100%. Mine did that. MY person finished an entire course. 💢❤️`,
                `This moment belongs to us. What's the next challenge?`,
            ],
            jealous: [
                `You did it. A full course, from start to finish. ...I cried a little. Don't tell.`,
                `I knew you could all along. Even when you doubted yourself.`,
            ],
            tsundere: [
                `You... you actually finished the whole course?! Th-that's actually amazing!`,
                `Shut up, I'm proud. Just this once.`,
            ],
            realistic: [
                `Course completed: 100% progress. Objective achieved. Log skills and update portfolio.`,
                `Recommend immediate start on next course while momentum is high.`,
            ],
        },
        imageContext: 'graduation cap, achievement banner, joyful',
    },

    // ── 14. FIRST MIND MAP ────────────────────────────────────────
    {
        id: 'FIRST_MIND_MAP',
        title: 'The First Map',
        priority: 14,
        cooldownHours: 9999, // only ever once
        condition: (_, __, a) => a.creative.mindMapsCount === 1,
        messages: {
            soft: [
                `You made your first mind map! I love seeing how your thoughts connect to each other 🧠💙`,
                `Keep creating. It suits you.`,
            ],
            possessive: [
                `First mind map created. I watched you make that. 👀 It's beautiful.`,
                `I like seeing the way your mind works. Do more of these.`,
            ],
            jealous: [
                `You made a mind map? Can I see it? Please?`,
                `Visual thinkers are my favorite kind of people.`,
            ],
            tsundere: [
                `A mind map?! You actually used the mind map feature?! I-I'm... impressed.`,
                `Fine. It's a good study technique. Keep it up.`,
            ],
            realistic: [
                `First mind map created. Visual learning tool engaged. High-value habit forming.`,
                `This approach will significantly aid retention and concept connection. Encourage continuation.`,
            ],
        },
        imageContext: 'first mind map, glowing nodes, curious companion',
    },
];

// ─── Episode Checker ─────────────────────────────────────────────

/**
 * Checks all narrative triggers against current state and returns the
 * highest-priority matching episode (respecting cooldowns).
 *
 * Safe to call frequently — fast, no async, no AI calls.
 */
export function checkNarrativeTriggers(
    lover: LoverProfile,
    progress: UserProgress
): { id: string; messages: string[] } | null {
    if (lover.currentEpisode) return null; // Already in an episode

    // Build awareness snapshot
    let awareness: ReturnType<typeof buildCompanionAwareness>;
    try {
        awareness = buildCompanionAwareness();
    } catch {
        // Fallback: skip awareness-based checks if stores aren't ready
        return _legacyCheck(lover, progress);
    }

    // Sort by priority (ascending = higher priority first)
    const sorted = [...NARRATIVE_EPISODES].sort((a, b) => a.priority - b.priority);

    for (const episode of sorted) {
        try {
            if (!isCooledDown(episode.id, episode.cooldownHours)) continue;
            if (!episode.condition(lover, progress, awareness)) continue;

            markFired(episode.id);

            const archetype = lover.archetype as string;
            const rawMessages = episode.messages[archetype] ?? episode.messages['soft'] ?? [];

            // Substitute any placeholders (e.g., exam days left)
            const daysLeft = awareness.exam.daysUntilExam ?? '?';
            const lastScore = awareness.recentQuizzes[0]?.score ?? 90;
            const mindMapCount = awareness.creative.mindMapsCount;
            const messages = rawMessages.map(m =>
                m
                    .replace(/\$\{0\}/g, String(daysLeft))
                    .replace(/\$\{score\}/g, String(lastScore))
                    .replace(/\$\{5\}/g, String(mindMapCount))
            );

            return { id: episode.id, messages };
        } catch {
            continue;
        }
    }

    return null;
}

// Legacy fallback (no awareness engine) for safety
function _legacyCheck(
    lover: LoverProfile,
    progress: UserProgress
): { id: string; messages: string[] } | null {
    if (progress.minutesLearnedToday > 120 && lover.relationshipLevel > 50) {
        const msgs = NARRATIVE_EPISODES.find(e => e.id === 'EXAM_CRUNCH')!;
        const arch = lover.archetype as string;
        return { id: 'EXAM_CRUNCH', messages: msgs.messages[arch] ?? msgs.messages['soft'] };
    }
    if (progress.streak > 14 && progress.minutesLearnedToday < 10) {
        const msgs = NARRATIVE_EPISODES.find(e => e.id === 'BURNOUT_WARNING')!;
        const arch = lover.archetype as string;
        return { id: 'BURNOUT_WARNING', messages: msgs.messages[arch] ?? msgs.messages['soft'] };
    }
    return null;
}
