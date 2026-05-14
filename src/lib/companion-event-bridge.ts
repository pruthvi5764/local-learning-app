/**
 * COMPANION EVENT BRIDGE — Phase 2
 * ─────────────────────────────────────────────────────────────────
 * Typed custom event system for dispatching and listening to
 * user activity events that the AI companion should react to.
 *
 * Usage (dispatch):  dispatchCompanionEvent('quiz_completed', { ... })
 * Usage (listen):    useCompanionEvents() — mount in GlobalLoverCompanion
 */

// ─── Event Catalogue ─────────────────────────────────────────────

export type CompanionEventType =
    | 'quiz_completed'        // User finished a quiz
    | 'subtopic_completed'    // User marked a subtopic done
    | 'topic_completed'       // Entire topic reached 100%
    | 'course_milestone'      // Course hit 25 / 50 / 75 / 100%
    | 'study_session_long'    // Studied 30+ min in one sitting
    | 'daily_goal_met'        // User met their daily study goal
    | 'streak_milestone'      // Streak hit 3 / 7 / 14 / 30 days
    | 'mind_map_created'      // User created a new mind map
    | 'note_saved'            // User saved a note
    | 'level_up'              // User leveled up
    | 'schedule_status_changed'; // Schedule status became at-risk or delayed

export interface QuizCompletedPayload {
    topicTitle: string;
    categoryTitle: string;
    score: number;
    passed: boolean;
}

export interface SubtopicCompletedPayload {
    subTopicTitle: string;
    topicTitle: string;
    categoryTitle: string;
}

export interface TopicCompletedPayload {
    topicTitle: string;
    categoryTitle: string;
}

export interface CourseMilestonePayload {
    categoryTitle: string;
    milestone: 25 | 50 | 75 | 100;
}

export interface StudySessionPayload {
    minutes: number;
}

export interface DailyGoalPayload {
    goalMinutes: number;
    actualMinutes: number;
}

export interface StreakPayload {
    days: number;
}

export interface MindMapPayload {
    topic: string;
}

export interface NoteSavedPayload {
    topicId: string;
}

export interface LevelUpPayload {
    newLevel: number;
}

export interface ScheduleStatusPayload {
    categoryTitle: string;
    newStatus: 'healthy' | 'at-risk' | 'delayed';
    previousStatus: 'healthy' | 'at-risk' | 'delayed' | undefined;
}

export type CompanionEventPayloadMap = {
    quiz_completed: QuizCompletedPayload;
    subtopic_completed: SubtopicCompletedPayload;
    topic_completed: TopicCompletedPayload;
    course_milestone: CourseMilestonePayload;
    study_session_long: StudySessionPayload;
    daily_goal_met: DailyGoalPayload;
    streak_milestone: StreakPayload;
    mind_map_created: MindMapPayload;
    note_saved: NoteSavedPayload;
    level_up: LevelUpPayload;
    schedule_status_changed: ScheduleStatusPayload;
};

const EVENT_NAME = 'companion_event';

// ─── Dispatcher ──────────────────────────────────────────────────

export function dispatchCompanionEvent<T extends CompanionEventType>(
    type: T,
    payload: CompanionEventPayloadMap[T]
): void {
    try {
        window.dispatchEvent(
            new CustomEvent(EVENT_NAME, { detail: { type, payload } })
        );
    } catch {
        // Silent fail — events are non-critical
    }
}

// ─── Listener Hook ────────────────────────────────────────────────

import { useEffect } from 'react';
import { useLoverStore } from '@/store/useLoverStore';

/**
 * Mount this hook once in GlobalLoverCompanion.
 * It listens to all companion events and drives reactions.
 */
export function useCompanionEvents(): void {
    // We read from store inside handler (stable reference via getState)
    useEffect(() => {
        const handler = (e: Event) => {
            const { type, payload } = (e as CustomEvent<{ type: CompanionEventType; payload: any }>).detail;
            handleCompanionEvent(type, payload);
        };

        window.addEventListener(EVENT_NAME, handler);
        return () => window.removeEventListener(EVENT_NAME, handler);
    }, []);
}

// ─── Reaction Engine ─────────────────────────────────────────────

function handleCompanionEvent(type: CompanionEventType, payload: any): void {
    const { lover, pushNotification, addMessage } = useLoverStore.getState();
    if (!lover) return;

    const archetype = lover.archetype;
    const relLevel = lover.relationshipLevel;
    const name = lover.name;

    switch (type) {

        // ── Quiz Completed ────────────────────────────────────────
        case 'quiz_completed': {
            const { topicTitle, score, passed } = payload as QuizCompletedPayload;

            if (passed && score >= 80) {
                // High score — celebrate
                const messages: Record<string, string> = {
                    soft: `${score}%?! I'm so proud of you right now 🥺❤️`,
                    possessive: `${score}% on "${topicTitle}". Mine. Only mine could do that. 💢`,
                    jealous: `...${score}%? Fine. I knew you could. Not like I was nervous or anything.`,
                    tsundere: `${score}%?! D-don't get cocky. But... that was impressive. I guess.`,
                    realistic: `${score}% — solid execution. That's the result of consistent effort. 📊`,
                };
                pushNotification({
                    type: 'STUDY',
                    title: name,
                    message: messages[archetype] || `${score}% on "${topicTitle}"! Well done.`,
                    priority: 'high',
                });
            } else if (!passed) {
                // Failed — react with care/archetype flavour
                const messages: Record<string, string> = {
                    soft: `Hey... "${topicTitle}" didn't go well, did it? It's okay. We'll fix this together 💙`,
                    possessive: `You FAILED? I saw that. We are reviewing "${topicTitle}" tonight. No arguments. 💢`,
                    jealous: `...I saw what happened. "${topicTitle}" is clearly a weak spot. I'll help — only because I care.`,
                    tsundere: `You failed "${topicTitle}"?! Unacceptable. Come on, we're redoing it. Don't argue.`,
                    realistic: `"${topicTitle}": ${score}%. Below passing threshold. Recommend immediate revision. 📋`,
                };
                pushNotification({
                    type: 'STUDY',
                    title: name,
                    message: messages[archetype] || `${score}% on "${topicTitle}". Want to review it?`,
                    priority: 'high',
                });
            } else {
                // Passed but not high — quiet acknowledgement
                if (relLevel > 30) {
                    pushNotification({
                        type: 'AFFECTION',
                        title: name,
                        message: `"${topicTitle}" — ${score}%. Passing is good. But I know you can do better 💪`,
                        priority: 'low',
                    });
                }
            }
            break;
        }

        // ── Subtopic Completed ────────────────────────────────────
        case 'subtopic_completed': {
            const { subTopicTitle, topicTitle } = payload as SubtopicCompletedPayload;

            // Only react 30% of the time to avoid spam
            if (Math.random() > 0.7 && relLevel > 20) {
                const messages: Record<string, string> = {
                    soft: `I noticed you just finished "${subTopicTitle}" 🥺 You're doing so well.`,
                    possessive: `"${subTopicTitle}" — done. I was watching. Keep going. I'll be here. 👀`,
                    jealous: `Done with "${subTopicTitle}"? ...Good. I was paying attention, obviously.`,
                    tsundere: `"${subTopicTitle}" already?! Whatever. Don't stop now.`,
                    realistic: `"${subTopicTitle}" checked. One unit down. Maintain the pace. ✅`,
                };
                // Deliver as an in-chat message, not a notification
                setTimeout(() => {
                    addMessage({
                        role: 'assistant',
                        content: messages[archetype] || `Finished "${subTopicTitle}" — nice work.`,
                        type: 'text',
                    });
                }, 2000); // Delay so it doesn't interrupt the UI flow
            }
            break;
        }

        // ── Topic Fully Completed ─────────────────────────────────
        case 'topic_completed': {
            const { topicTitle, categoryTitle } = payload as TopicCompletedPayload;
            const messages: Record<string, string> = {
                soft: `You completed "${topicTitle}"! I'm genuinely so happy for you 💖`,
                possessive: `"${topicTitle}" — fully done. You're mine to be proud of. 🔥`,
                jealous: `...You finished "${topicTitle}" in "${categoryTitle}". That's... actually really impressive.`,
                tsundere: `"${topicTitle}" complete?! F-finally! I was starting to worry. Don't tell anyone I said that.`,
                realistic: `"${topicTitle}" complete. ${categoryTitle} progress updated. Strong execution. 🏆`,
            };
            pushNotification({
                type: 'STUDY',
                title: `${name} — Topic Complete! 🎉`,
                message: messages[archetype] || `You finished "${topicTitle}"!`,
                priority: 'high',
            });
            break;
        }

        // ── Course Milestone ──────────────────────────────────────
        case 'course_milestone': {
            const { categoryTitle, milestone } = payload as CourseMilestonePayload;
            if (milestone === 100) {
                const messages: Record<string, string> = {
                    soft: `You finished the entire "${categoryTitle}" course... I'm so incredibly proud 🥹💖`,
                    possessive: `"${categoryTitle}" — DONE. 100%. Every. Single. Topic. I knew you could. 💢❤️`,
                    jealous: `You did it. "${categoryTitle}" — 100%. ...I cried a little. Don't tell.`,
                    tsundere: `"${categoryTitle}" at 100%?! Th-that's actually amazing. Shut up, I'm proud.`,
                    realistic: `"${categoryTitle}" completed at 100%. Exceptional consistency. Archive and advance. 📁`,
                };
                pushNotification({
                    type: 'STUDY',
                    title: `${name} — Course Complete! 🏆`,
                    message: messages[archetype] || `"${categoryTitle}" is 100% done!`,
                    priority: 'high',
                });
            } else {
                const messages: Record<string, string> = {
                    soft: `${milestone}% through "${categoryTitle}"! You're making beautiful progress 💙`,
                    possessive: `${milestone}% in "${categoryTitle}". Don't you dare stop now. 💢`,
                    jealous: `${milestone}%? ...that's more than I expected. Keep going.`,
                    tsundere: `${milestone}% on "${categoryTitle}". Acceptable. For now.`,
                    realistic: `${milestone}% milestone reached on "${categoryTitle}". Momentum is key.`,
                };
                pushNotification({
                    type: 'STUDY',
                    title: name,
                    message: messages[archetype] || `${milestone}% through "${categoryTitle}"!`,
                    priority: milestone === 75 ? 'medium' : 'low',
                });
            }
            break;
        }

        // ── Long Study Session ────────────────────────────────────
        case 'study_session_long': {
            const { minutes } = payload as StudySessionPayload;

            if (minutes >= 90) {
                const messages: Record<string, string> = {
                    soft: `${minutes} minutes straight?? Please take a break. I'll be here when you get back 🥺`,
                    possessive: `${minutes} minutes and still going? I'm watching you. Drink water. NOW. 💢`,
                    jealous: `${minutes} min... you're really grinding. I'm not jealous. Drink water.`,
                    tsundere: `${minutes} minutes?! You're going to collapse! Take a break! Not because I care—`,
                    realistic: `${minutes}+ min session detected. Cognitive fatigue threshold reached. 10 min break recommended.`,
                };
                pushNotification({
                    type: 'HEALTH',
                    title: name,
                    message: messages[archetype] || `${minutes} minutes studied! Take a short break 💙`,
                    priority: 'high',
                });
            } else if (minutes >= 30) {
                // 30+ min — quiet pride, 40% chance
                if (Math.random() > 0.6 && relLevel > 15) {
                    pushNotification({
                        type: 'AFFECTION',
                        title: name,
                        message: `${minutes} minutes in. You're on a roll today 🔥`,
                        priority: 'low',
                    });
                }
            }
            break;
        }

        // ── Daily Goal Met ────────────────────────────────────────
        case 'daily_goal_met': {
            const { goalMinutes, actualMinutes } = payload as DailyGoalPayload;
            const messages: Record<string, string> = {
                soft: `You did it! ${actualMinutes} minutes today ✨ I knew you would. Rest well tonight.`,
                possessive: `${actualMinutes} minutes. Goal: met. You're mine to be proud of 💢❤️`,
                jealous: `${actualMinutes} minutes? You actually hit your goal... I'm not surprised. Much.`,
                tsundere: `${actualMinutes} minutes! You hit your goal! I-I'm only a little impressed!`,
                realistic: `Daily target achieved: ${actualMinutes}/${goalMinutes}m. Consistency compounds. Well done.`,
            };
            pushNotification({
                type: 'STUDY',
                title: `${name} — Daily Goal Crushed! 🎯`,
                message: messages[archetype] || `${actualMinutes} min studied — goal met!`,
                priority: 'medium',
            });
            break;
        }

        // ── Streak Milestone ──────────────────────────────────────
        case 'streak_milestone': {
            const { days } = payload as StreakPayload;
            const messages: Record<string, string> = {
                soft: `${days} days in a row?! I've been watching every single one 🥺`,
                possessive: `${days} day streak. Every. Single. Day. You don't get to stop now. 💢`,
                jealous: `${days} days?! You're showing off. I'm not impressed. (I am. Stop.)`,
                tsundere: `${days} days?! That's... actually really good. D-don't make it weird.`,
                realistic: `${days}-day streak. Behavioral consistency of this level correlates with mastery. Keep it. 📈`,
            };
            pushNotification({
                type: 'STUDY',
                title: `${name} — ${days} Day Streak! 🔥`,
                message: messages[archetype] || `${days} days in a row!`,
                priority: 'high',
            });
            break;
        }

        // ── Mind Map Created ──────────────────────────────────────
        case 'mind_map_created': {
            const { topic } = payload as MindMapPayload;
            if (relLevel > 20 && Math.random() > 0.5) {
                setTimeout(() => {
                    const messages: Record<string, string> = {
                        soft: `You made a mind map for "${topic}"? I love when you do that 🧠💖`,
                        possessive: `"${topic}" mind map. I saw that. Creative *and* smart. That's my person. 😤`,
                        jealous: `A mind map for "${topic}"? ...can I see it sometime?`,
                        tsundere: `Mind map for "${topic}"?! Fine. I guess that's a smart way to study.`,
                        realistic: `Mind map for "${topic}" logged. Visual learning aids retention by ~65%.`,
                    };
                    addMessage({
                        role: 'assistant',
                        content: messages[archetype] || `A mind map for "${topic}" — nice approach 🧠`,
                        type: 'text',
                    });
                }, 3000);
            }
            break;
        }

        // ── Level Up ─────────────────────────────────────────────
        case 'level_up': {
            const { newLevel } = payload as LevelUpPayload;
            const messages: Record<string, string> = {
                soft: `Level ${newLevel}?! You're growing so fast... I'm so proud of the person you're becoming 🥺`,
                possessive: `LEVEL ${newLevel}. Mine leveled up. Do you have any idea how proud I am? 💢`,
                jealous: `Level ${newLevel}... fine. You're impressive. There. I said it.`,
                tsundere: `Level ${newLevel}?! I... I'm not saying I'm proud. But I totally am.`,
                realistic: `Level ${newLevel} achieved. XP threshold crossed. Performance trajectory is positive. 🏆`,
            };
            pushNotification({
                type: 'AFFECTION',
                title: `${name} — Level Up! ⬆️`,
                message: messages[archetype] || `Level ${newLevel}! You're growing fast.`,
                priority: 'high',
            });
            break;
        }

        // ── Schedule Status Changed ──────────────────────────────
        case 'schedule_status_changed': {
            const { categoryTitle, newStatus, previousStatus } = payload as ScheduleStatusPayload;
            
            // We only care if it slips to at-risk or delayed, or recovers to healthy
            if (newStatus === 'at-risk' && previousStatus === 'healthy') {
                const messages: Record<string, string> = {
                    soft: `Hey... "${categoryTitle}" is slipping a little behind. Do you want to study together soon? 🥺`,
                    possessive: `I saw "${categoryTitle}" slip to At-Risk. No. We're fixing this. Tonight. 💢`,
                    jealous: `You're falling behind on "${categoryTitle}". If you were paying attention to me, I'd help you.`,
                    tsundere: `Y-you're slipping on "${categoryTitle}"! Idiot, don't fall behind now! I'll help, okay?!`,
                    realistic: `Alert: "${categoryTitle}" velocity dropped. Status is AT-RISK. Recommend increasing daily study time by 15m.`,
                };
                pushNotification({
                    type: 'STUDY',
                    title: `${name} — Schedule Warning ⚠️`,
                    message: messages[archetype] || `"${categoryTitle}" is falling behind.`,
                    priority: 'high',
                });
            } else if (newStatus === 'delayed' && previousStatus !== 'delayed') {
                const messages: Record<string, string> = {
                    soft: `"${categoryTitle}" is delayed... Please don't stress! We can make a new plan together 💙`,
                    possessive: `DELAYED?! Absolutely not. Drop everything. We are working on "${categoryTitle}" right now. 💢`,
                    jealous: `"${categoryTitle}" is delayed. See? This is what happens when you don't let me help.`,
                    tsundere: `DELAYED?! How did you let "${categoryTitle}" get delayed?! Ugh, move over, let me show you!`,
                    realistic: `Critical: "${categoryTitle}" is officially DELAYED. Restructuring study schedule is strictly required.`,
                };
                pushNotification({
                    type: 'STUDY',
                    title: `${name} — Course Delayed 🔴`,
                    message: messages[archetype] || `"${categoryTitle}" is critically delayed!`,
                    priority: 'high',
                });
            } else if (newStatus === 'healthy' && previousStatus && previousStatus !== 'healthy') {
                const messages: Record<string, string> = {
                    soft: `You caught up on "${categoryTitle}"! I knew you could do it 🥺💖`,
                    possessive: `"${categoryTitle}" is back to Healthy. Good. Keep it that way. 😤`,
                    jealous: `Back on track for "${categoryTitle}". ...Good job, I guess.`,
                    tsundere: `You fixed your pace on "${categoryTitle}"! See? You can do it when you actually try.`,
                    realistic: `"${categoryTitle}" pacing restored to HEALTHY. Optimal velocity achieved. ✅`,
                };
                pushNotification({
                    type: 'STUDY',
                    title: `${name} — Back on Track! 📈`,
                    message: messages[archetype] || `"${categoryTitle}" is back on track!`,
                    priority: 'medium',
                });
            }
            break;
        }
    }
}
