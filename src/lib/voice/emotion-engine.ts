
export type VoiceEmotion = 'affectionate' | 'happy' | 'sad' | 'excited' | 'serious' | 'whisper' | 'neutral';

export interface ProsodySettings {
    rate: number;
    pitch: number;
    volume: number;
}

// 6. PROSODY CONTROLLER (VOICE FEELING)
// Maps emotion -> voice parameters.
export const EMOTION_PROSODY_MAP: Record<VoiceEmotion, ProsodySettings> = {
    affectionate: { rate: 0.85, pitch: 1.15, volume: 0.9 }, // Warm, slow, intimate
    whisper: { rate: 0.8, pitch: 1.0, volume: 0.6 },        // Quiet, secrets
    happy: { rate: 1.05, pitch: 1.2, volume: 1.0 },         // Bright, energetic
    excited: { rate: 1.2, pitch: 1.3, volume: 1.0 },        // Fast, high
    sad: { rate: 0.75, pitch: 0.85, volume: 0.8 },          // Slow, low
    serious: { rate: 0.9, pitch: 0.9, volume: 1.0 },        // Steady, lower
    neutral: { rate: 1.0, pitch: 1.0, volume: 1.0 }
};

export class EmotionEngine {

    static getProsody(emotion: VoiceEmotion): ProsodySettings {
        return EMOTION_PROSODY_MAP[emotion] || EMOTION_PROSODY_MAP.neutral;
    }

    // 5. EMOTION REWRITER (Simple Heuristic for now, AI handles complex part)
    static cleanText(text: string): string {
        return text
            .replace(/\[.*?\]/g, '') // Remove [tags]
            .replace(/\(.*?\)/g, '') // Remove (actions)
            .replace(/\*.*?\*/g, '') // Remove *actions*
            .replace(/[*_#`]/g, '')  // Remove markdown
            .replace(/[\u{1F600}-\u{1F64F}]/gu, '') // Remove emojis
            .trim();
    }

    // Basic heuristic to detect emotion if AI didn't explicitly tag it
    static detectEmotion(text: string, baseMood: string): VoiceEmotion {
        const lower = text.toLowerCase();

        // Keywords override
        if (lower.includes('love') || lower.includes('miss you') || lower.includes('baby')) return 'affectionate';
        if (lower.includes('wow') || lower.includes('amazing') || lower.includes('yay')) return 'excited';
        if (lower.includes('sorry') || lower.includes('sad') || lower.includes('hurt')) return 'sad';
        if (lower.includes('listen') || lower.includes('serious')) return 'serious';

        // Fallback to base mood
        if (baseMood === 'happy') return 'happy';
        if (baseMood === 'sad') return 'sad';
        if (baseMood === 'excited') return 'excited';

        return 'affectionate'; // Default to affectionate for AI Lover
    }
}
