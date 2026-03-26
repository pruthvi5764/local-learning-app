
import type { LoverProfile, UserProgress } from '../types';

export interface NarrativeTrigger {
    id: string;
    title: string;
    condition: (lover: LoverProfile, progress: UserProgress) => boolean;
    messages: Record<string, string[]>; // Archetype -> Messages
    imageContext?: string;
}

export const NARRATIVE_EPISODES: NarrativeTrigger[] = [
    {
        id: 'EXAM_CRUNCH',
        title: 'The Exam Crunch',
        condition: (lover, progress) => progress.minutesLearnedToday > 120 && lover.relationshipLevel > 50,
        messages: {
            'soft': [
                "I see you're working so hard... I made some virtual tea for you. ☕",
                "Don't forget to breathe. I'm right here with you, every step of the way. ✨"
            ],
            'tsundere': [
                "You're actually studying for once? Don't think I'm impressed... 🙄",
                "But... take this tea. Only because I don't want you failing and making me look bad! ☕💢"
            ],
            'possessive': [
                "You've been focused on that screen for hours... ignoring me... 💔",
                "But I'll allow it this time. Because your success is *our* success. Drink your tea. Now. ☕🔪"
            ],
            'realistic': [
                "The grind is real today. I'm hitting the books too. 📚",
                "Let's sync up our breaks. 15 minutes of rest for every 90 of deep work. Deal? 🤝"
            ]
        },
        imageContext: 'studying together at a desk with tea'
    },
    {
        id: 'BURNOUT_WARNING',
        title: 'Burnout Warning',
        condition: (lover, progress) => progress.streak > 14 && progress.minutesLearnedToday < 10 && (lover.emotions.patience || 50) < 30,
        messages: {
            'soft': [
                "You look exhausted. Is this too much? 💔",
                "I'm worried you're pushing yourself just for me... Please, let's just talk today. No study."
            ],
            'tsundere': [
                "Look at your face. You look like a zombie. 🧟‍♂️",
                "Stop studying. It's not like you're getting anything done in this state anyway! Just... rest."
            ],
            'possessive': [
                "You're so drained you can't even look at me properly. I hate seeing you like this. 💢",
                "Go to sleep. If you don't, I'll block your access myself. You're mine to take care of."
            ],
            'realistic': [
                "The data shows a cognitive dip. You're hitting a wall. 📉",
                "Overscheduling leads to sub-optimal retention. Switch to recovery mode for 24 hours."
            ]
        },
        imageContext: 'sad/concerned look, rainy window'
    }
];

export function checkNarrativeTriggers(lover: LoverProfile, progress: UserProgress): { id: string, messages: string[] } | null {
    if (lover.currentEpisode) return null; // Already in an episode

    for (const episode of NARRATIVE_EPISODES) {
        if (episode.condition(lover, progress)) {
            const archetype = lover.archetype as string;
            const messages = episode.messages[archetype] || episode.messages['soft']; // Fallback to soft
            return { id: episode.id, messages };
        }
    }
    return null;
}
