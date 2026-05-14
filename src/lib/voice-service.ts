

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

export type VoiceState = 'idle' | 'listening' | 'processing' | 'speaking' | 'paused' | 'error';
export type VoiceMood = 'neutral' | 'happy' | 'sad' | 'excited' | 'serious' | 'curious';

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
    onSettingsChange?: (settings: VoiceSettings) => void;
    onMoodChange?: (mood: VoiceMood) => void;
}

class VoiceService {
    private recognition: SpeechRecognition | null = null;
    private synthesis: SpeechSynthesis | null;
    private state: VoiceState = 'idle';
    private mood: VoiceMood = 'neutral';
    private listeners: VoiceServiceCallbacks[] = [];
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
        this.synthesis = typeof window !== 'undefined' ? (window.speechSynthesis ?? null) : null;
        if (!this.synthesis) {
            console.warn('Speech synthesis is not available on this device/browser.');
        }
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
                        this.notifyListeners('onTranscript', finalTranscript, true);
                    }
                } else if (interimTranscript) {
                    this.notifyListeners('onTranscript', interimTranscript, false);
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
                this.notifyListeners('onError', errorMessage);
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
                this.notifyListeners('onSpeechEnd');
            };
        }
    }

    /**
     * Add a listener for voice events
     * @returns A distinct remove function
     */
    addListener(listener: VoiceServiceCallbacks): () => void {
        this.listeners.push(listener);
        return () => {
            this.listeners = this.listeners.filter(l => l !== listener);
        };
    }

    /**
     * Set callbacks (Legacy support)
     */
    setCallbacks(callbacks: VoiceServiceCallbacks) {
        this.listeners.push(callbacks);
    }

    /**
     * Remove a listener
     */
    removeListener(listener: VoiceServiceCallbacks) {
        this.listeners = this.listeners.filter(l => l !== listener);
    }

    /**
     * Update voice settings
     */
    updateSettings(settings: Partial<VoiceSettings>) {
        this.settings = { ...this.settings, ...settings };
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.settings));
        this.notifyListeners('onSettingsChange', this.settings);
    }

    private notifyListeners<K extends keyof VoiceServiceCallbacks>(
        event: K,
        ...args: Parameters<NonNullable<VoiceServiceCallbacks[K]>>
    ) {
        this.listeners.forEach(listener => {
            const callback = listener[event];
            if (typeof callback === 'function') {
                // @ts-ignore - Arguments are correct by definition but TS struggles with spread generic
                callback(...args);
            }
        });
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
        return this.synthesis?.getVoices() ?? [];
    }

    /**
     * Get the best available voice for the specified language
     */
    getBestVoice(languageCode: string = this.settings.language): SpeechSynthesisVoice | null {
        const voices = this.getAvailableVoices();
        if (voices.length === 0) return null;

        // 1. Filter by requested language (fuzzy match, e.g., 'en' matches 'en-US')
        // We try exact match first ('en-US'), then prefix match ('en')
        let matchingVoices = voices.filter(v => v.lang === languageCode);

        if (matchingVoices.length === 0) {
            const shortLang = languageCode.split('-')[0];
            matchingVoices = voices.filter(v => v.lang.startsWith(shortLang));
        }

        if (matchingVoices.length === 0) {
            // Fallback to English if the requested language voice isn't found
            matchingVoices = voices.filter(v => v.lang.startsWith('en'));
        }

        if (matchingVoices.length === 0) return voices[0] || null;

        // 2. Prefer "Google" voices (often higher quality on Chrome)
        const googleVoice = matchingVoices.find(v => v.name.includes('Google'));
        if (googleVoice) return googleVoice;

        // 3. Prefer "natural" or "premium" voices
        const naturalVoice = matchingVoices.find(v =>
            v.name.toLowerCase().includes('natural') ||
            v.name.toLowerCase().includes('premium')
        );
        if (naturalVoice) return naturalVoice;

        // 4. Fallback to first matching voice
        return matchingVoices[0];
    }

    private manualStop = false;

    /**
     * Start listening for voice input
     */
    async startListening(): Promise<void> {
        if (!this.recognition) {
            this.notifyListeners('onError', 'Speech recognition not available. Try Chrome/Edge.');
            return;
        }

        try {
            this.manualStop = false;
            this.stopSpeaking();

            // CRAZY ADVANCED FIX: Re-initialize specific properties before start
            // This ensures language changes take effect immediately without full reconstruction
            this.recognition.lang = this.settings.language;

            this.recognition.start();
        } catch (error: any) {
            // ... error handling (same as before) logic kept simple here for brevity
            if (error.name === 'InvalidStateError') return;
            console.error('Start listening failed:', error);
            // this.callbacks.onError?.('Mic Error: ' + error.message); // Legacy fallback or remove?
            this.notifyListeners('onError', 'Mic Error: ' + error.message);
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
     * Analyze text for sentiment/mood
     */
    private detectMood(text: string): VoiceMood {
        const lower = text.toLowerCase();

        // Emojis mapping (Simplified regexes for stability)
        if (text.match(/(\uD83D\uDE00|\uD83D\uDE01|\uD83D\uDE02|\uD83D\uDE03|\uD83D\uDE04|\uD83D\uDE05|:D|:\)|lol|haha)/)) return 'happy';
        if (text.match(/(\uD83D\uDE22|\uD83D\uDE2D|:\(|sad|crying)/)) return 'sad';
        if (text.match(/(\uD83D\uDE20|\uD83D\uDE21|\uD83D\uDE24|angry|mad|furious)/)) return 'serious';
        if (text.match(/(\uD83E\uDD29|wow|amazing|awesome)/)) return 'excited';
        if (text.match(/\?|wonder|what if/)) return 'curious';

        // Keywords
        if (lower.includes('congratulations') || lower.includes('great job')) return 'happy';
        if (lower.includes('warning') || lower.includes('alert') || lower.includes('critical')) return 'serious';

        return 'neutral';
    }

    /**
     * Speak text using text-to-speech
     */
    speak(text: string, language?: string): Promise<void> {
        return new Promise((resolve) => {
            if (!this.synthesis) {
                this.notifyListeners('onError', 'Text-to-speech is not available on this device.');
                resolve();
                return;
            }

            // Stop any ongoing speech
            this.stopSpeaking();

            // 1. Detect Mood BEFORE cleaning
            const detectedMood = this.detectMood(text);
            this.setMood(detectedMood);

            // 2. Clean text for speech (remove markdown, code blocks, emojis)
            // If translating, we might want to keep it simple, but cleaning is still good.
            const cleanText = this.cleanTextForSpeech(text);

            if (!cleanText.trim()) {
                resolve();
                return;
            }

            const utterance = new SpeechSynthesisUtterance(cleanText);

            // Determine language to use
            const targetLang = language || this.settings.language;
            utterance.lang = targetLang;

            // 3. Apply settings with Dynamic Expressiveness
            let pitch = this.settings.pitch;
            let rate = this.settings.speechRate;

            // Adjust based on mood
            switch (detectedMood) {
                case 'happy': pitch *= 1.1; rate *= 1.1; break;
                case 'excited': pitch *= 1.2; rate *= 1.15; break;
                case 'sad': pitch *= 0.9; rate *= 0.85; break;
                case 'serious': pitch *= 0.8; rate *= 0.9; break;
                case 'curious': pitch *= 1.05; break;
            }

            utterance.rate = Math.max(0.5, Math.min(2, rate)); // Clamp
            utterance.pitch = Math.max(0, Math.min(2, pitch)); // Clamp

            // Set voice
            const voices = this.getAvailableVoices();

            // If a specific language is requested (and it's different from default), 
            // we MUST find a voice for that language, ignoring the `selectedVoice` setting 
            // if `selectedVoice` is for a different language.

            let voiceToUse: SpeechSynthesisVoice | null = null;

            // Check if we have a selected voice AND it matches the target language
            if (this.settings.selectedVoice) {
                const selected = voices.find(v => v.name === this.settings.selectedVoice);
                if (selected && selected.lang.startsWith(targetLang.split('-')[0])) {
                    voiceToUse = selected;
                }
            }

            // If no valid selected voice for this language, find the best one
            if (!voiceToUse) {
                voiceToUse = this.getBestVoice(targetLang);
            }

            if (voiceToUse) {
                utterance.voice = voiceToUse;
            }

            utterance.onstart = () => {
                this.setState('speaking');
                this.saveLastTranscript(cleanText);
            };

            // Added boundary event for more granular state tracking if supported
            utterance.onboundary = (event) => {
                if (event.name === 'word') {
                    // Potential future feature: highlight current word
                }
            };

            utterance.onend = () => {
                this.setState('idle');
                this.setMood('neutral'); // Reset mood after speaking
                this.notifyListeners('onSpeechEnd');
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
        if (!this.synthesis) return;

        if (this.synthesis.speaking) {
            this.synthesis.cancel();
            if (this.state === 'speaking') {
                this.setState('idle');
                this.setMood('neutral');
            }
        }
    }

    /**
     * Pause speaking
     */
    pauseSpeaking() {
        if (!this.synthesis) return;

        if (this.synthesis.speaking && !this.synthesis.paused) {
            this.synthesis.pause();
            this.setState('paused');
        }
    }

    /**
     * Resume speaking
     */
    resumeSpeaking() {
        if (!this.synthesis) return;

        if (this.synthesis.paused) {
            this.synthesis.resume();
            this.setState('speaking');
        }
    }

    /**
     * Check if currently speaking
     */
    isSpeaking(): boolean {
        return this.synthesis?.speaking ?? false;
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
        this.notifyListeners('onStateChange', state);
    }

    /**
     * Set mood and notify callbacks
     */
    private setMood(mood: VoiceMood) {
        this.mood = mood;
        this.notifyListeners('onMoodChange', mood);
    }

    /**
     * Clean text for speech output
     * Remove markdown formatting, code blocks, emojis, etc.
     */
    private cleanTextForSpeech(text: string): string {
        let cleaned = text;

        // Remove emojis (General ranges replaced with specific blocks or manual stripping for safety)
        // Note: Using 'u' flag in Regex might be safer, but partial replacement is safer for compatibility
        // Removing common blocks
        cleaned = cleaned.replace(/([\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDF00-\uDFFF]|\uD83D[\uDC00-\uDE4F]|\uD83D[\uDE80-\uDEFF]|\uD83E[\uDD00-\uDDFF])/g, '');

        // Remove code blocks and replace with description
        cleaned = cleaned.replace(/```[\s\S]*?```/g, ' Code snippet. ');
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

        // Remove bullet points and list markers (preserve flow)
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
                this.notifyListeners('onVoiceCommand', command.command);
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
            // Indian Languages
            { code: 'hi-IN', name: 'Hindi' },
            { code: 'kn-IN', name: 'Kannada' },
            { code: 'te-IN', name: 'Telugu' },
            { code: 'ta-IN', name: 'Tamil' },
            { code: 'ml-IN', name: 'Malayalam' },
            { code: 'mr-IN', name: 'Marathi' },
            { code: 'bn-IN', name: 'Bengali' },
            { code: 'gu-IN', name: 'Gujarati' },
            { code: 'pa-IN', name: 'Punjabi' },
            { code: 'ur-IN', name: 'Urdu' },
            { code: 'or-IN', name: 'Odia' },
            { code: 'as-IN', name: 'Assamese' },
            { code: 'sa-IN', name: 'Sanskrit' },

            // Global Languages
            { code: 'en-US', name: 'English (US)' },
            { code: 'en-GB', name: 'English (UK)' },
            { code: 'en-AU', name: 'English (Australia)' },
            { code: 'en-CA', name: 'English (Canada)' },
            { code: 'en-IN', name: 'English (India)' },
            { code: 'es-ES', name: 'Spanish (Spain)' },
            { code: 'es-MX', name: 'Spanish (Mexico)' },
            { code: 'fr-FR', name: 'French' },
            { code: 'fr-CA', name: 'French (Canada)' },
            { code: 'de-DE', name: 'German' },
            { code: 'it-IT', name: 'Italian' },
            { code: 'pt-BR', name: 'Portuguese (Brazil)' },
            { code: 'pt-PT', name: 'Portuguese (Portugal)' },
            { code: 'ru-RU', name: 'Russian' },
            { code: 'ja-JP', name: 'Japanese' },
            { code: 'ko-KR', name: 'Korean' },
            { code: 'zh-CN', name: 'Chinese (Simplified)' },
            { code: 'zh-TW', name: 'Chinese (Traditional)' },
            { code: 'ar-SA', name: 'Arabic' },
            { code: 'tr-TR', name: 'Turkish' },
            { code: 'nl-NL', name: 'Dutch' },
            { code: 'sv-SE', name: 'Swedish' },
            { code: 'pl-PL', name: 'Polish' },
            { code: 'id-ID', name: 'Indonesian' },
            { code: 'vi-VN', name: 'Vietnamese' },
            { code: 'th-TH', name: 'Thai' },
            { code: 'el-GR', name: 'Greek' },
            { code: 'he-IL', name: 'Hebrew' },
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

