import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Mic, Volume2, VolumeX, Loader2, Trash2, X, Globe, AudioLines } from "lucide-react";
import { voiceService, type VoiceState } from "@/lib/voice-service";
import { useNavigate } from "react-router-dom";
import { generateWithFallback } from "@/lib/ai-service";
import { useAppStore } from "@/store/useAppStore";
import { useLoverStore } from "@/store/useLoverStore"; // Unified Brain
import { executeAppTool, getSystemPromptWithTools } from "@/lib/app-tools";

interface VoiceAssistantProps {
    topicTitle: string;
    onClose?: () => void;
    autoGreeting?: boolean;
    onStateChange?: (state: VoiceState) => void;
}

export function VoiceAssistant({
    topicTitle: _topicTitle,
    onClose,
    autoGreeting = true,
    onStateChange
}: VoiceAssistantProps) {
    // Unified Brain: Vertex uses Lover's Memory
    const { lover, chatHistory, addMessage, clearHistory } = useLoverStore();
    const { hasGreeted, setHasGreeted } = useAppStore();

    const navigate = useNavigate();

    // --- State Management ---
    const [voiceState, setVoiceState] = useState<VoiceState>('idle');
    const [currentTranscript, setCurrentTranscript] = useState("");
    const [isMuted, setIsMuted] = useState(false);
    const [selectedVoice, setSelectedVoice] = useState("");

    // Notify parent of state changes
    useEffect(() => {
        onStateChange?.(voiceState);
    }, [voiceState, onStateChange]);

    const [currentMood, setCurrentMood] = useState('neutral');

    // Helper Mood Colors
    const getMoodColor = () => {
        switch (currentMood) {
            case 'happy': return 'bg-yellow-500/40';
            case 'excited': return 'bg-pink-500/40';
            case 'serious': return 'bg-orange-600/40';
            case 'sad': return 'bg-blue-800/40';
            case 'curious': return 'bg-emerald-500/40';
            default: return 'bg-purple-500/40';
        }
    };

    const getMoodBorderColor = () => {
        switch (currentMood) {
            case 'happy': return 'border-yellow-500/50';
            case 'excited': return 'border-pink-500/50';
            case 'serious': return 'border-orange-600/50';
            case 'sad': return 'border-blue-800/50';
            case 'curious': return 'border-emerald-500/50';
            default: return 'border-purple-500/50';
        }
    };


    // Initialize voice service and load voices
    useEffect(() => {
        // Load available voices
        const loadVoices = () => {
            const voices = voiceService.getAvailableVoices();

            // Set best voice as default
            if (!selectedVoice && voices.length > 0) {
                const bestVoice = voiceService.getBestVoice();
                if (bestVoice) {
                    setSelectedVoice(bestVoice.name);
                    voiceService.updateSettings({ selectedVoice: bestVoice.name });
                }
            }
        };

        // Voices might not be loaded immediately
        loadVoices();
        if (window.speechSynthesis) {
            window.speechSynthesis.onvoiceschanged = loadVoices;
        }

        // Set up callbacks
        // Set up callbacks
        const removeListener = voiceService.addListener({
            onStateChange: (state) => setVoiceState(state),
            onTranscript: (transcript, isFinal) => {
                setCurrentTranscript(transcript);
                if (isFinal) {
                    handleVoiceInput(transcript);
                    setCurrentTranscript("");
                }
            },
            onMoodChange: (mood) => setCurrentMood(mood),
            onError: (error) => {
                console.error("Voice error:", error);
            }
        });

        return () => {
            voiceService.stopListening();
            voiceService.stopSpeaking();
            removeListener();
        };
    }, []);

    // Separate effect for greeting
    useEffect(() => {
        if (autoGreeting && !hasGreeted && voiceState === 'idle') {
            setHasGreeted(true);
            const greeting = "Hi! I'm Vortex. I can help you navigate, create courses, or answer any questions. What's on your mind?";
            // Speak greeting if not muted
            if (!isMuted) {
                setTimeout(() => voiceService.speak(greeting), 500);
            }
        }
    }, [hasGreeted, autoGreeting]);

    // Enhanced Voice Input Handler
    const handleVoiceInput = async (transcript: string) => {
        if (!transcript.trim()) return;

        // User message -> Save to Lover Store (Unified)
        addMessage({
            role: "user",
            content: transcript,
            type: 'voice', // Mark as voice input
            source: 'vortex' // SEPARATE HISTORY
        });

        // Get AI response
        setVoiceState('processing');
        try {
            // 1. Get System Prompt with Tools
            const systemPrompt = getSystemPromptWithTools();

            // 2. Prepare Conversation History
            // Use global chat history from LOVER
            const history = chatHistory
                .slice(-10) // Increase context to last 10 messages for better memory
                .map(m => `${m.role.toUpperCase()}: ${m.content}`)
                .join("\n");

            // 3. Gather Rich Context
            const now = new Date();
            const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

            let activity = "Browsing app";
            const path = window.location.pathname;
            if (path.includes("/mindmap/editor")) activity = "Editing a Mind Map";
            else if (path.includes("/mindmap")) activity = "Viewing Mind Maps";
            else if (path.includes("/exam-corner")) activity = "In Exam Corner";
            else if (path.includes("/lesson")) activity = "Studying a Lesson";
            else if (path === "/") activity = "On Dashboard";

            const settings = voiceService.getSettings();
            const currentLangName = voiceService.getAvailableLanguages().find(l => l.code === settings.language)?.name || "English";

            const context = `
CONTEXT:
- Activity: ${activity} (${path})
- Local Time: ${timeString}
- User Language: ${currentLangName} (${settings.language})
`;

            const fullPrompt = `
${systemPrompt}

${context}

CONVERSATION HISTORY:
${history}

USER INPUT: "${transcript}"

Generate response (JSON for tool, Plain text for chat):
`;

            // 4. Generate Response (Using Fallback to support all models)
            const response = await generateWithFallback(fullPrompt);

            // 5. Parse Response (Check for Tool Call)
            let aiContent = response;
            try {
                const jsonMatch = response.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    const parsed = JSON.parse(jsonMatch[0]);

                    if (parsed.tool && parsed.args) {
                        // IT IS A TOOL CALL
                        const toolCall = { name: parsed.tool, args: parsed.args };

                        // Execute Tool
                        const result = await executeAppTool(toolCall, navigate, useAppStore.getState()); // Passing AppStore for tool execution context
                        aiContent = result;
                    }
                }
            } catch (e) {
                // Not JSON, ignore
            }

            // Save to LOVER Store (Unified)
            addMessage({
                role: "assistant",
                content: aiContent,
                type: 'text',
                source: 'vortex' // SEPARATE HISTORY
            });

            // Speak response
            if (!isMuted) {
                await voiceService.speak(aiContent);
            } else {
                setVoiceState('idle');
            }
        } catch (error) {
            console.error("Failed to get AI response:", error);
            setVoiceState('idle');
        }
    };

    // Toggle listening
    const toggleListening = () => {
        if (voiceState === 'listening') {
            voiceService.stopListening();
        } else {
            voiceService.startListening();
        }
    };

    // Toggle mute
    const toggleMute = (e?: React.MouseEvent) => {
        e?.stopPropagation(); // Prevent orb click
        setIsMuted(!isMuted);
        if (!isMuted) {
            voiceService.stopSpeaking();
        }
    };

    // Clear conversation
    const clearConversation = (e?: React.MouseEvent) => {
        e?.stopPropagation();
        clearHistory(); // Global clear (Lover Store)
        voiceService.stopSpeaking();
        voiceService.stopListening();
        setHasGreeted(false);
    };

    // --- Futuristic Render ---

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
            {/* Close Button (Top Right) */}
            <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
                className="absolute right-6 text-white/50 hover:text-white hover:bg-white/10 rounded-full transition-colors z-50"
                style={{ top: 'calc(1rem + var(--safe-area-inset-top))' }}
            >
                <X className="w-8 h-8 md:w-6 md:h-6" />
            </Button>

            {/* Main Orb Container */}
            <div className="relative flex flex-col items-center justify-center w-full h-full md:w-auto md:h-auto">

                {/* The Orb */}
                <div
                    className="relative w-64 h-64 md:w-48 md:h-48 flex items-center justify-center cursor-pointer transition-all duration-500 group"
                    onClick={() => {
                        if (voiceState === 'speaking') {
                            voiceService.stopSpeaking();
                            setTimeout(() => voiceService.startListening(), 100);
                        } else if (voiceState === 'processing') {
                            setVoiceState('idle');
                        } else {
                            toggleListening();
                        }
                    }}
                >
                    {/* Core Glow (Pulsing) */}
                    <div className={`absolute inset-0 rounded-full blur-3xl transition-all duration-1000
                        ${voiceState === 'listening' ? 'bg-green-500/40 animate-pulse scale-125' :
                            voiceState === 'speaking' ? `${getMoodColor()} animate-pulse scale-110` :
                                voiceState === 'processing' ? 'bg-blue-500/40 animate-pulse' :
                                    'bg-indigo-500/20 scale-90'}`}
                    />

                    {/* Outer Ring 1 (Spinning/Reacting) */}
                    <div className={`absolute inset-0 rounded-full border-2 border-white/10 transition-all duration-700
                        ${voiceState === 'listening' ? 'border-green-500/50 scale-110 animate-[spin_4s_linear_infinite]' :
                            voiceState === 'speaking' ? `${getMoodBorderColor()} scale-105 animate-[spin_8s_linear_infinite]` :
                                voiceState === 'processing' ? 'border-blue-500/50 scale-100 animate-[spin_1s_linear_infinite]' :
                                    'scale-100'}`}
                    />

                    {/* Outer Ring 2 (Counter Spin) */}
                    <div className={`absolute inset-2 rounded-full border border-white/5 transition-all duration-700
                        ${voiceState === 'listening' ? 'border-green-500/30 scale-105 animate-[spin_6s_linear_infinite_reverse]' :
                            voiceState === 'speaking' ? 'scale-100 animate-[spin_10s_linear_infinite_reverse]' :
                                'scale-95'}`}
                    />

                    {/* Center Icon / Core */}
                    <div className={`relative z-10 w-48 h-48 md:w-32 md:h-32 rounded-full border bg-black/40 backdrop-blur-md flex items-center justify-center transition-all duration-500
                        ${voiceState === 'listening' ? 'border-green-500 shadow-[0_0_30px_rgba(34,197,94,0.3)]' :
                            voiceState === 'speaking' ? 'border-purple-500 shadow-[0_0_30px_rgba(168,85,247,0.3)]' :
                                voiceState === 'processing' ? 'border-blue-500 shadow-[0_0_30px_rgba(59,130,246,0.3)]' :
                                    'border-white/10 hover:border-white/30 shadow-lg'}`}
                    >
                        {voiceState === 'listening' ? (
                            <Mic className="w-16 h-16 md:w-12 md:h-12 text-green-400 animate-pulse" />
                        ) : voiceState === 'speaking' ? (
                            <div className="flex gap-1 items-center justify-center">
                                <div className="w-2 h-8 md:w-1.5 md:h-6 bg-purple-400 animate-[bounce_1s_infinite]" style={{ animationDelay: '0ms' }} />
                                <div className="w-2 h-12 md:w-1.5 md:h-10 bg-purple-400 animate-[bounce_1s_infinite]" style={{ animationDelay: '200ms' }} />
                                <div className="w-2 h-8 md:w-1.5 md:h-6 bg-purple-400 animate-[bounce_1s_infinite]" style={{ animationDelay: '400ms' }} />
                            </div>
                        ) : voiceState === 'processing' ? (
                            <Loader2 className="w-16 h-16 md:w-12 md:h-12 text-blue-400 animate-spin" />
                        ) : (
                            <Mic className="w-16 h-16 md:w-12 md:h-12 text-white/50 group-hover:text-white transition-colors" />
                        )}
                    </div>
                </div>

                {/* Status Text */}
                <div className="mt-12 text-center h-12">
                    <p className="text-xl md:text-lg font-light tracking-widest text-white/80 uppercase animate-in fade-in slide-in-from-bottom-2">
                        {voiceState === 'listening' ? 'Listening...' :
                            voiceState === 'speaking' ? 'Speaking...' :
                                voiceState === 'processing' ? 'Processing...' :
                                    'Tap to Speak'}
                    </p>
                    {currentTranscript && (
                        <p className="mt-2 text-base md:text-sm text-white/40 max-w-sm md:max-w-md truncate px-4 animate-in fade-in">
                            "{currentTranscript}"
                        </p>
                    )}
                </div>

                {/* Minimal Controls */}
                <div className="absolute bottom-16 md:bottom-12 flex gap-6 z-50 items-center">
                    {/* Language Switcher */}
                    <div className="relative group/lang">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="rounded-full bg-white/5 hover:bg-white/10 text-white/70 w-12 h-12 md:w-10 md:h-10"
                            title="Change Language"
                        >
                            <Globe className="w-6 h-6 md:w-5 md:h-5" />
                        </Button>

                        {/* Language Menu (Hover/Focus) */}
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 pb-4 w-48 hidden group-hover/lang:block hover:block z-50">
                            <div className="bg-black/80 backdrop-blur-md border border-white/10 rounded-xl overflow-hidden">
                                <div className="max-h-64 overflow-y-auto py-2">
                                    {voiceService.getAvailableLanguages().map((lang) => (
                                        <button
                                            key={lang.code}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                voiceService.setLanguage(lang.code);
                                                // Force state update to reflect new voice
                                                setSelectedVoice(lang.code);
                                                // Optional: Speak a confirmation? No, keep it fast.
                                            }}
                                            className={`w-full text-left px-4 py-2 text-sm hover:bg-white/10 transition-colors ${voiceService.getSettings().language === lang.code ? 'text-indigo-400 font-bold' : 'text-white/70'
                                                }`}
                                        >
                                            {lang.name}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Voice/Accent Switcher */}
                    <div className="relative group/voice">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="rounded-full bg-white/5 hover:bg-white/10 text-white/70 w-12 h-12 md:w-10 md:h-10"
                            title="Change Voice / Accent"
                        >
                            <AudioLines className="w-6 h-6 md:w-5 md:h-5" />
                        </Button>

                        {/* Voice Menu (Hover/Focus) */}
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 pb-4 w-64 hidden group-hover/voice:block hover:block z-50">
                            <div className="bg-black/80 backdrop-blur-md border border-white/10 rounded-xl overflow-hidden">
                                <div className="max-h-64 overflow-y-auto py-2">
                                    <div className="px-4 py-1 text-xs text-white/40 uppercase tracking-widest font-semibold border-b border-white/5 mb-1">
                                        Available Voices
                                    </div>
                                    {voiceService.getAvailableVoices()
                                        .filter(v => v.lang.startsWith(voiceService.getSettings().language.split('-')[0])) // Fuzzy match language
                                        .map((voice) => (
                                            <button
                                                key={voice.name}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    voiceService.updateSettings({ selectedVoice: voice.name });
                                                    setSelectedVoice(voice.name);
                                                    // Preview the voice
                                                    voiceService.speak("Hello, I am your new voice assistant.");
                                                }}
                                                className={`w-full text-left px-4 py-2 text-sm hover:bg-white/10 transition-colors truncate ${selectedVoice === voice.name ? 'text-indigo-400 font-bold' : 'text-white/70'
                                                    }`}
                                                title={voice.name} // Tooltip for full name
                                            >
                                                {voice.name.replace(/Microsoft|Google/g, '').trim()}
                                            </button>
                                        ))}
                                    {voiceService.getAvailableVoices().filter(v => v.lang.startsWith(voiceService.getSettings().language.split('-')[0])).length === 0 && (
                                        <div className="px-4 py-2 text-sm text-white/50 italic">
                                            No voices found for this language.
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={toggleMute}
                        className="rounded-full bg-white/5 hover:bg-white/10 text-white/70 w-12 h-12 md:w-10 md:h-10"
                        title={isMuted ? "Unmute" : "Mute"}
                    >
                        {isMuted ? <VolumeX className="w-6 h-6 md:w-5 md:h-5" /> : <Volume2 className="w-6 h-6 md:w-5 md:h-5" />}
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={clearConversation}
                        className="rounded-full bg-white/5 hover:bg-white/10 text-white/70 w-12 h-12 md:w-10 md:h-10"
                        title="Clear Memory"
                    >
                        <Trash2 className="w-6 h-6 md:w-5 md:h-5" />
                    </Button>
                </div>
            </div>
        </div>
    );
}
