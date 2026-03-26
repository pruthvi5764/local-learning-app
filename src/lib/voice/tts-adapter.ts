import { EmotionEngine, type VoiceEmotion } from './emotion-engine';

export class BrowserTTS {
    private synth: SpeechSynthesis;

    constructor() {
        this.synth = window.speechSynthesis;
    }

    speak(text: string, emotion: VoiceEmotion, onEnd?: () => void) {
        // Cancel existing
        this.synth.cancel();

        const cleanText = EmotionEngine.cleanText(text);
        if (!cleanText) {
            onEnd?.();
            return;
        }

        const utterance = new SpeechSynthesisUtterance(cleanText);

        // 1. Voice Selection
        const voices = this.synth.getVoices();
        // Priority: Google US English -> Microsoft Zira -> First Female -> Any English
        const preferredVoice = voices.find(v => v.name === 'Google US English') ||
            voices.find(v => v.name.includes('Zira')) ||
            voices.find(v => v.name.includes('Female')) ||
            voices.find(v => v.lang === 'en-US');

        if (preferredVoice) utterance.voice = preferredVoice;

        // 2. Prosody Control
        const settings = EmotionEngine.getProsody(emotion);
        utterance.rate = settings.rate;
        utterance.pitch = settings.pitch;
        utterance.volume = settings.volume;

        // 3. Events
        utterance.onend = () => {
            onEnd?.();
        };

        this.synth.speak(utterance);
    }

    cancel() {
        this.synth.cancel();
    }
}

export const ttsEngine = new BrowserTTS();
