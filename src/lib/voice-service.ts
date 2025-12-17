
/**
 * Voice Service Module
 * Handles speech recognition (input) and speech synthesis (output)
 * for the interactive AI voice assistant
 */

// TypeScript declarations for Web Speech API
declare global {
    interface Window {
        SpeechRecognition: any;
        webkitSpeechRecognition: any;
    }
}

interface SpeechRecognition extends EventTarget {
    continuous: boolean;
    interimResults: boolean;
    lang: string;
    start(): void;
    stop(): void;
    onstart: (() => void) | null;
    onresult: ((event: any) => void) | null;
    onerror: ((event: any) => void) | null;
    onend: (() => void) | null;
}

export type VoiceState = 'idle' | 'listening' | 'processing' | 'speaking' | 'error';

export interface VoiceSettings {
    selectedVoice: string;
    speechRate: number;
    pitch: number;
    autoSpeak: boolean;
    pushToTalk: boolean;
    continuousListening: boolean;
    language: string;
    voiceCommandsEnabled: boolean;
}

export interface VoiceCommand {
    command: string;
    action: () => void;
    description: string;
}

export interface VoiceAnalytics {
    totalQuestions: number;
    totalSpeakingTime: number;
    sessionsCount: number;
    lastUsed: number;
}

export interface VoiceServiceCallbacks {
    onStateChange?: (state: VoiceState) => void;
    onTranscript?: (transcript: string, isFinal: boolean) => void;
    onSpeechEnd?: () => void;
    onError?: (error: string) => void;
    onVoiceCommand?: (command: string) => void;
}

class VoiceService {
    private recognition: SpeechRecognition | null = null;
    private synthesis: SpeechSynthesis;
    private state: VoiceState = 'idle';
    private callbacks: VoiceServiceCallbacks = {};
    private settings: VoiceSettings = {
        selectedVoice: '',
        speechRate: 1.0,
        pitch: 1.0,
        autoSpeak: true,
        pushToTalk: false,
        continuousListening: false,
        language: 'en-US',
        voiceCommandsEnabled: true,
    };
    private voiceCommands: Map<string, VoiceCommand> = new Map();
    private analytics: VoiceAnalytics = {
        totalQuestions: 0,
        totalSpeakingTime: 0,
        sessionsCount: 0,
        lastUsed: 0,
    };
    private sessionStartTime: number = 0;
    private lastTranscript: string = '';
    private readonly STORAGE_KEY = 'ai-tutor-voice-settings';

    constructor() {
        this.synthesis = window.speechSynthesis;
        this.loadSettings();
        this.initializeRecognition();
    }

    private loadSettings() {
        try {
            const saved = localStorage.getItem(this.STORAGE_KEY);
            if (saved) {
                this.settings = { ...this.settings, ...JSON.parse(saved) };
            }
        } catch (e) {
            console.error('Failed to load voice settings', e);
        }
    }

    /**
     * Initialize speech recognition
     */
    private initializeRecognition() {
        // Check for browser support
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

        if (!SpeechRecognition) {
            console.warn('Speech recognition not supported in this browser');
            return;
        }

        this.recognition = new SpeechRecognition();
        if (this.recognition) {
            this.recognition.continuous = this.settings.continuousListening; // Use setting
            this.recognition.interimResults = true; // Get interim results
            this.recognition.lang = this.settings.language;

            // Event handlers
            this.recognition.onstart = () => {
                this.setState('listening');
            };

            this.recognition.onresult = (event: any) => {
                if (!this.recognition) return;

                let interimTranscript = '';
                let finalTranscript = '';

                for (let i = event.resultIndex; i < event.results.length; i++) {
                    const transcript = event.results[i][0].transcript;
                    if (event.results[i].isFinal) {
                        finalTranscript += transcript;
                    } else {
                        interimTranscript += transcript;
                    }
                }

                if (finalTranscript) {
                    // Check for voice commands first
                    const isCommand = this.checkForVoiceCommand(finalTranscript);
                    if (!isCommand) {
                        this.trackQuestion();
                        this.callbacks.onTranscript?.(finalTranscript, true);
                    }
                } else if (interimTranscript) {
                    this.callbacks.onTranscript?.(interimTranscript, false);
                }
            };

            this.recognition.onerror = (event: any) => {
                if (!this.recognition) return;

                console.error('Speech recognition error:', event.error);
                let errorMessage = 'Speech recognition error';

                switch (event.error) {
                    case 'no-speech':
                        // Ignore no-speech errors as they are common and not critical
                        return;
                    case 'audio-capture':
                        errorMessage = 'No microphone found. Please check your device.';
                        break;
                    case 'not-allowed':
                        errorMessage = 'Microphone permission denied. Please allow microphone access.';
                        break;
                    case 'network':
                        errorMessage = 'Network error. Please check your connection.';
                        break;
                }

                this.setState('error');
                this.callbacks.onError?.(errorMessage);
            };

            this.recognition.onend = () => {
                if (!this.recognition) return;

                // Auto-restart if continuous listening is enabled and not manually stopped
                if (this.settings.continuousListening && !this.manualStop) {
                    try {
                        this.recognition.start();
                    } catch (e) {
                        console.error('Failed to restart recognition', e);
                    }
                    return;
                }

                if (this.state === 'listening') {
                    this.setState('idle');
                }
                this.callbacks.onSpeechEnd?.();
            };
        }
    }

    /**
     * Set callbacks for voice events
     */
    setCallbacks(callbacks: VoiceServiceCallbacks) {
        this.callbacks = { ...this.callbacks, ...callbacks };
    }

    /**
     * Update voice settings
     */
    updateSettings(settings: Partial<VoiceSettings>) {
        this.settings = { ...this.settings, ...settings };
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.settings));
    }

    /**
     * Get current settings
     */
    getSettings(): VoiceSettings {
        return { ...this.settings };
    }

    /**
     * Get available voices
     */
    getAvailableVoices(): SpeechSynthesisVoice[] {
        return this.synthesis.getVoices();
    }

    /**
     * Get the best available voice (prefer English, natural-sounding)
     */
    getBestVoice(): SpeechSynthesisVoice | null {
        const voices = this.getAvailableVoices();

        if (voices.length === 0) return null;

        // Try to find a good English voice
        const englishVoices = voices.filter(v => v.lang.startsWith('en'));

        // Prefer voices with "natural" or "premium" in the name
        const naturalVoice = englishVoices.find(v =>
            v.name.toLowerCase().includes('natural') ||
            v.name.toLowerCase().includes('premium')
        );

        if (naturalVoice) return naturalVoice;

        // Otherwise, prefer female voices (often clearer)
        const femaleVoice = englishVoices.find(v =>
            v.name.toLowerCase().includes('female') ||
            v.name.toLowerCase().includes('zira') ||
            v.name.toLowerCase().includes('samantha')
        );

        if (femaleVoice) return femaleVoice;

        // Fall back to first English voice or first available voice
        return englishVoices[0] || voices[0];
    }

    private manualStop = false;

    /**
     * Start listening for voice input
     */
    async startListening(): Promise<void> {
        if (!this.recognition) {
            this.callbacks.onError?.('Speech recognition not available in this browser. Please use Chrome or Edge.');
            return;
        }

        try {
            this.manualStop = false;
            // Stop any ongoing speech
            this.stopSpeaking();

            // Request microphone permission and start
            this.recognition.start();
        } catch (error: any) {
            console.error('Failed to start listening:', error);
            // If already started, ignore (common in strict mode or rapid remounts)
            if (error.name === 'InvalidStateError' || (error.message && error.message.includes('already started'))) {
                return;
            }
            this.callbacks.onError?.('Failed to start microphone: ' + error.message);
            this.setState('error');
        }
    }

    /**
     * Stop listening
     */
    stopListening() {
        if (this.recognition) {
            this.manualStop = true;
            this.recognition.stop();
            this.setState('idle');
        }
    }

    /**
     * Speak text using text-to-speech
     */
    /**
     * Speak text using text-to-speech
     */
    speak(text: string): Promise<void> {
        return new Promise((resolve) => {
            // Stop any ongoing speech
            this.stopSpeaking();

            // Clean text for speech (remove markdown, code blocks, etc.)
            const cleanText = this.cleanTextForSpeech(text);

            if (!cleanText.trim()) {
                resolve();
                return;
            }

            const utterance = new SpeechSynthesisUtterance(cleanText);

            // Apply settings
            utterance.rate = this.settings.speechRate;
            utterance.pitch = this.settings.pitch;

            // Set voice
            const voices = this.getAvailableVoices();
            if (this.settings.selectedVoice) {
                const selectedVoice = voices.find(v => v.name === this.settings.selectedVoice);
                if (selectedVoice) {
                    utterance.voice = selectedVoice;
                }
            } else {
                // Use best available voice
                const bestVoice = this.getBestVoice();
                if (bestVoice) {
                    utterance.voice = bestVoice;
                }
            }

            utterance.onstart = () => {
                this.setState('speaking');
                this.saveLastTranscript(cleanText);
            };

            utterance.onend = () => {
                this.setState('idle');
                this.callbacks.onSpeechEnd?.();
                resolve();
            };

            utterance.onerror = (event) => {
                // Ignore interruption errors (when we cancel speech to start new speech)
                if (event.error === 'interrupted' || event.error === 'canceled') {
                    resolve();
                    return;
                }

                // Ignore not-allowed errors (autoplay restrictions)
                if (event.error === 'not-allowed') {
                    console.log('Speech synthesis prevented (autoplay blocked).');
                    this.setState('idle');
                    resolve();
                    return;
                }

                // Only log actual errors
                console.warn('Speech synthesis interrupt/error:', event.error);

                // Don't treat as a critical failure, just end the state
                this.setState('idle');
                resolve();
            };

            try {
                this.synthesis.speak(utterance);
            } catch (e) {
                console.error("Speech synthesis failed immediately", e);
                resolve();
            }
        });
    }

    /**
     * Stop speaking
     */
    stopSpeaking() {
        if (this.synthesis.speaking) {
            this.synthesis.cancel();
            if (this.state === 'speaking') {
                this.setState('idle');
            }
        }
    }

    /**
     * Pause speaking
     */
    pauseSpeaking() {
        if (this.synthesis.speaking && !this.synthesis.paused) {
            this.synthesis.pause();
        }
    }

    /**
     * Resume speaking
     */
    resumeSpeaking() {
        if (this.synthesis.paused) {
            this.synthesis.resume();
        }
    }

    /**
     * Check if currently speaking
     */
    isSpeaking(): boolean {
        return this.synthesis.speaking;
    }

    /**
     * Check if currently listening
     */
    isListening(): boolean {
        return this.state === 'listening';
    }

    /**
     * Get current state
     */
    getState(): VoiceState {
        return this.state;
    }

    /**
     * Set state and notify callbacks
     */
    private setState(state: VoiceState) {
        this.state = state;
        this.callbacks.onStateChange?.(state);
    }

    /**
     * Clean text for speech output
     * Remove markdown formatting, code blocks, etc.
     */
    private cleanTextForSpeech(text: string): string {
        let cleaned = text;

        // Remove code blocks and replace with description
        cleaned = cleaned.replace(/```[\s\S]*?```/g, ' Here is a code example. ');
        cleaned = cleaned.replace(/`[^`]+`/g, ' code ');

        // Remove markdown headers
        cleaned = cleaned.replace(/#{1,6}\s+/g, '');

        // Remove markdown bold/italic
        cleaned = cleaned.replace(/\*\*([^*]+)\*\*/g, '$1');
        cleaned = cleaned.replace(/\*([^*]+)\*/g, '$1');
        cleaned = cleaned.replace(/__([^_]+)__/g, '$1');
        cleaned = cleaned.replace(/_([^_]+)_/g, '$1');

        // Remove markdown links but keep text
        cleaned = cleaned.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

        // Remove bullet points and list markers
        cleaned = cleaned.replace(/^[\s]*[-*+]\s+/gm, '');
        cleaned = cleaned.replace(/^\d+\.\s+/gm, '');

        // Remove extra whitespace
        cleaned = cleaned.replace(/\s+/g, ' ').trim();

        return cleaned;
    }

    /**
     * Register a voice command
     */
    registerCommand(trigger: string, action: () => void, description: string) {
        this.voiceCommands.set(trigger.toLowerCase(), { command: trigger, action, description });
    }

    /**
     * Unregister a voice command
     */
    unregisterCommand(trigger: string) {
        this.voiceCommands.delete(trigger.toLowerCase());
    }

    /**
     * Check if transcript contains a voice command
     */
    private checkForVoiceCommand(transcript: string): boolean {
        if (!this.settings.voiceCommandsEnabled) return false;

        const lowerTranscript = transcript.toLowerCase().trim();

        for (const [trigger, command] of this.voiceCommands) {
            if (lowerTranscript.includes(trigger)) {
                this.callbacks.onVoiceCommand?.(command.command);
                command.action();
                return true;
            }
        }

        return false;
    }

    /**
     * Get all registered voice commands
     */
    getVoiceCommands(): VoiceCommand[] {
        return Array.from(this.voiceCommands.values());
    }

    /**
     * Get analytics data
     */
    getAnalytics(): VoiceAnalytics {
        return { ...this.analytics };
    }

    /**
     * Reset analytics
     */
    resetAnalytics() {
        this.analytics = {
            totalQuestions: 0,
            totalSpeakingTime: 0,
            sessionsCount: 0,
            lastUsed: 0,
        };
    }

    /**
     * Track a question
     */
    private trackQuestion() {
        this.analytics.totalQuestions++;
        this.analytics.lastUsed = Date.now();
    }

    /**
     * Track speaking time
     */
    private trackSpeakingTime(duration: number) {
        this.analytics.totalSpeakingTime += duration;
    }

    /**
     * Start a new session
     */
    startSession() {
        this.sessionStartTime = Date.now();
        this.analytics.sessionsCount++;
    }

    /**
     * End current session
     */
    endSession() {
        if (this.sessionStartTime > 0) {
            const duration = Date.now() - this.sessionStartTime;
            this.trackSpeakingTime(duration);
            this.sessionStartTime = 0;
        }
    }

    /**
     * Set language for speech recognition
     */
    setLanguage(language: string) {
        this.settings.language = language;
        if (this.recognition) {
            this.recognition.lang = language;
        }
    }

    /**
     * Get available languages
     */
    getAvailableLanguages(): { code: string; name: string }[] {
        return [
            { code: 'en-US', name: 'English (US)' },
            { code: 'en-GB', name: 'English (UK)' },
            { code: 'es-ES', name: 'Spanish (Spain)' },
            { code: 'es-MX', name: 'Spanish (Mexico)' },
            { code: 'fr-FR', name: 'French' },
            { code: 'de-DE', name: 'German' },
            { code: 'it-IT', name: 'Italian' },
            { code: 'pt-BR', name: 'Portuguese (Brazil)' },
            { code: 'ru-RU', name: 'Russian' },
            { code: 'ja-JP', name: 'Japanese' },
            { code: 'ko-KR', name: 'Korean' },
            { code: 'zh-CN', name: 'Chinese (Simplified)' },
            { code: 'hi-IN', name: 'Hindi' },
            { code: 'ar-SA', name: 'Arabic' },
        ];
    }

    /**
     * Enable continuous listening mode
     */
    enableContinuousListening() {
        this.settings.continuousListening = true;
        if (this.recognition) {
            this.recognition.continuous = true;
        }
    }

    /**
     * Disable continuous listening mode
     */
    disableContinuousListening() {
        this.settings.continuousListening = false;
        if (this.recognition) {
            this.recognition.continuous = false;
        }
    }

    /**
     * Repeat last response
     */
    repeatLast() {
        if (this.lastTranscript) {
            this.speak(this.lastTranscript);
        }
    }

    /**
     * Save last transcript for repeat functionality
     */
    private saveLastTranscript(text: string) {
        this.lastTranscript = text;
    }

    /**
     * Clean up resources
     */
    destroy() {
        this.stopListening();
        this.stopSpeaking();
        this.recognition = null;
    }
}

// Export singleton instance
export const voiceService = new VoiceService();
