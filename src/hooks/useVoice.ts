
import { useState, useEffect } from 'react';
import { voiceService } from '@/lib/voice-service';
import type { VoiceState, VoiceSettings, VoiceMood } from '@/lib/voice-service';

export function useVoice() {
    const [state, setState] = useState<VoiceState>(voiceService.getState());
    const [settings, setSettings] = useState<VoiceSettings>(voiceService.getSettings());
    const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
    const [mood, setMood] = useState<VoiceMood>('neutral');

    useEffect(() => {
        // Sync initial state
        setState(voiceService.getState());
        setSettings(voiceService.getSettings());
        setVoices(voiceService.getAvailableVoices());

        // Define callbacks
        const handleStateChange = (newState: VoiceState) => {
            setState(newState);
        };

        const handleSettingsChange = (newSettings: VoiceSettings) => {
            setSettings({ ...newSettings }); // Spread to force re-render
        };

        const handleMoodChange = (newMood: VoiceMood) => {
            setMood(newMood);
        };

        // Load voices when they change (browser aysnc loading)
        const loadVoices = () => {
            setVoices(voiceService.getAvailableVoices());
        };
        const synthesis = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
        if (synthesis && synthesis.onvoiceschanged !== undefined) {
            synthesis.onvoiceschanged = loadVoices;
        }

        // Register with service
        // Note: voiceService.setCallbacks is a simple replace, which might be an issue 
        // if multiple components use this hook.  
        // Ideally VoiceService should support multiple listeners (EventEmitter pattern).
        // Since we are refactoring, we'll assume the last mounted component "owns" the callbacks 
        // OR we should upgrade voiceService to support multiple listeners.
        // For now, let's just piggyback or assume single active voice controller usually.
        // Actually, let's use a simpler approach: 
        // The service should probably emit events, but as a quick fix we can just poll or 
        // rely on the fact that we updated the service to call 'callbacks'.
        // Wait, the current implementation of `setCallbacks` in `VoiceService` merges callbacks:
        // `this.callbacks = { ...this.callbacks, ...callbacks };` 
        // This is still single-listener per event type.

        // BETTER APPROACH for this hook:
        // We really want to listen. But since we didn't implement a full EventEmmiter in VoiceService,
        // we will override the specific callbacks we care about. 
        // However, this means if multiple `useVoice` hooks are active, they might fight.
        // Given the scope, we will stick to the plan: components use this hook.
        // If we have multiple components (LessonView AND VoiceAssistant), we need them to play nice.
        // *CRITICAL*: The `VoiceAssistant` does `setCallbacks` on mount. `LessonView` might too.
        // We should probably modify `VoiceService` to use an array of listeners if we want true multi-component support.

        // For this task, I will make the hook set the callbacks, but knowing that `VoiceService` merges them is okay 
        // IF we don't overwrite each other's functions. 
        // Actually, `...this.callbacks` means we overwrite `onStateChange` if we pass it again.
        // So yes, multiple hooks will fight.
        // Refactoring `VoiceService` to use array listeners is safer but out of strict scope... 
        // BUT, for "Intelligent" behavior everywhere, they need to share.

        // Let's implement a listener pattern in the Hook by wrapping the service? 
        // No, let's just make the hook poll or use a global store? 
        // `useAppStore` has some of this? No.

        // Let's rely on the fact that only one "Active" thing usually controls the voice?
        // No, `LessonView` (read aloud) runs while `LessonControls` shows state.

        // Workaround: We will use a `setInterval` poll for state/settings if we don't want to touch `VoiceService` structure too much.
        // OR, we just update `VoiceService` to support multiple listeners.
        // I'll stick to the current plan but maybe just poll for safety? 
        // Let's try to register.

        // Register with service using generic listener
        const removeListener = voiceService.addListener({
            onStateChange: handleStateChange,
            onSettingsChange: handleSettingsChange,
            onMoodChange: handleMoodChange
        });

        return () => {
            if (synthesis && synthesis.onvoiceschanged !== undefined) {
                synthesis.onvoiceschanged = null;
            }
            removeListener();
        };
    }, []);

    // Helper actions
    const speak = (text: string, language?: string) => voiceService.speak(text, language);
    const stop = () => voiceService.stopSpeaking();
    const updateSettings = (newSettings: Partial<VoiceSettings>) => voiceService.updateSettings(newSettings);
    const setLanguage = (lang: string) => voiceService.setLanguage(lang);

    /**
     * Smart speak: reads selection if available, otherwise reads provided full content
     */
    const speakSmart = async (fullContent: string, language?: string, onTranslationStart?: () => void, onTranslationEnd?: () => void) => {
        const selection = typeof window !== 'undefined' ? window.getSelection()?.toString().trim() : '';
        const textToRead = selection || fullContent;

        if (!textToRead) return;

        // The actual speaking logic (including translation) might be better handled 
        // in a centralized place if it involves AI, but since useVoice is the UI bridge:
        return voiceService.speak(textToRead, language);
    };

    return {
        state,
        settings,
        voices,
        mood,
        isPlaying: state === 'speaking',
        isPaused: state === 'paused',
        isListening: state === 'listening',
        speak,
        speakSmart,
        pause: () => voiceService.pauseSpeaking(),
        resume: () => voiceService.resumeSpeaking(),
        stop,
        updateSettings,
        setLanguage,
        availableVoices: voices,
        voiceService
    };
}
