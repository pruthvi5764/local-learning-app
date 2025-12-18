import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Mic, MicOff, Volume2, VolumeX, Loader2, Settings, Trash2, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { voiceService, type VoiceState } from "@/lib/voice-service";
import { resolveDoubt } from "@/lib/ai-service";
import { useAppStore } from "@/store/useAppStore";

interface Message {
    role: "user" | "ai";
    content: string;
    timestamp: number;
}

interface VoiceAssistantProps {
    topicTitle: string;
    onClose?: () => void;
    autoGreeting?: boolean;
    onStateChange?: (state: VoiceState) => void;
}

export function VoiceAssistant({
    topicTitle,
    onClose,
    autoGreeting = true,
    onStateChange
}: VoiceAssistantProps) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [voiceState, setVoiceState] = useState<VoiceState>('idle');
    const [currentTranscript, setCurrentTranscript] = useState("");
    const [isMuted, setIsMuted] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    const [speechRate, setSpeechRate] = useState(1.0);
    const [selectedVoice, setSelectedVoice] = useState("");
    const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
    const [continuousListening, setContinuousListening] = useState(false);
    const [selectedLanguage, setSelectedLanguage] = useState('en-US');
    const [showAnalytics, setShowAnalytics] = useState(false);
    const scrollAreaRef = useRef<HTMLDivElement>(null);
    const { hasGreeted, setHasGreeted } = useAppStore();

    // Notify parent of state changes
    useEffect(() => {
        onStateChange?.(voiceState);
    }, [voiceState, onStateChange]);

    // Initialize voice service and load voices
    useEffect(() => {
        // Load available voices
        const loadVoices = () => {
            const voices = voiceService.getAvailableVoices();
            setAvailableVoices(voices);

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
        voiceService.setCallbacks({
            onStateChange: (state) => setVoiceState(state),
            onTranscript: (transcript, isFinal) => {
                setCurrentTranscript(transcript);
                if (isFinal) {
                    handleVoiceInput(transcript);
                    setCurrentTranscript("");
                }
            },
            onError: (error) => {
                console.error("Voice error:", error);
                setMessages(prev => [...prev, {
                    role: "ai",
                    content: `⚠️ ${error}`,
                    timestamp: Date.now()
                }]);
            }
        });

        return () => {
            voiceService.stopListening();
            voiceService.stopSpeaking();
        };
    }, []); // Run once on mount

    // Separate effect for greeting to handle rehydration safely
    useEffect(() => {
        if (autoGreeting && !hasGreeted && voiceState === 'idle') {
            setHasGreeted(true);
            const greeting = "Hi! I'm Vortex, your Learning Architect. I'm here to help you build and refine your custom learning roadmaps. What would you like to learn today?";
            setMessages([{
                role: "ai",
                content: greeting,
                timestamp: Date.now()
            }]);

            // Speak greeting if not muted
            if (!isMuted) {
                setTimeout(() => voiceService.speak(greeting), 500);
            }
        }
    }, [hasGreeted, autoGreeting]);

    // Auto-scroll to bottom when new messages arrive
    useEffect(() => {
        if (scrollAreaRef.current) {
            const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
            if (scrollContainer) {
                scrollContainer.scrollTop = scrollContainer.scrollHeight;
            }
        }
    }, [messages]);

    // Handle voice input (when user finishes speaking)
    const handleVoiceInput = async (transcript: string) => {
        if (!transcript.trim()) return;

        // Add user message
        const userMessage: Message = {
            role: "user",
            content: transcript,
            timestamp: Date.now()
        };
        setMessages(prev => [...prev, userMessage]);

        // Get AI response
        setVoiceState('processing');
        try {
            // RESTRICTION: Specifically ask for roadmap assistance and keep it brief
            const roadmapPrompt = `
                USER REQUEST: "${transcript}"
                ROLE: You are "Vortex", a specialized Roadmap Architect.
                
                STRICT RESTRICTIONS:
                1. Do NOT explain concepts, definitions, or code. Do NOT teach the user.
                2. Your ONLY goal is to interview the user to design the perfect course roadmap.
                3. Ask clarifying questions about their current level (Beginner/Intermediate/Advanced) and specific goals.
                4. Advise them on what topics should be included in their roadmap.
                
                If the user asks "What is React?", DO NOT answer definition. Instead say: "To learn React, we should include components and hooks in your roadmap. Shall we generate a Beginner React course?"
                
                BE BRIEF. Focus strictly on planning the roadmap structure.
            `;

            const response = await resolveDoubt(
                "Roadmap Assistant",
                "User is asking for help via voice.",
                roadmapPrompt
            );

            const aiMessage: Message = {
                role: "ai",
                content: response,
                timestamp: Date.now()
            };
            setMessages(prev => [...prev, aiMessage]);

            // Speak response if not muted
            if (!isMuted) {
                await voiceService.speak(response);
            } else {
                setVoiceState('idle');
            }
        } catch (error) {
            console.error("Failed to get AI response:", error);
            const errorMessage: Message = {
                role: "ai",
                content: "Sorry, I couldn't process that. I'm specialized in roadmap generation. Please try again.",
                timestamp: Date.now()
            };
            setMessages(prev => [...prev, errorMessage]);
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
    const toggleMute = () => {
        setIsMuted(!isMuted);
        if (!isMuted) {
            voiceService.stopSpeaking();
        }
    };

    // Clear conversation
    const clearConversation = () => {
        setMessages([]);
        voiceService.stopSpeaking();
        voiceService.stopListening();
        setHasGreeted(false);
    };

    // Update speech rate
    const handleRateChange = (rate: number) => {
        setSpeechRate(rate);
        voiceService.updateSettings({ speechRate: rate });
    };

    // Update selected voice
    const handleVoiceChange = (voiceName: string) => {
        setSelectedVoice(voiceName);
        voiceService.updateSettings({ selectedVoice: voiceName });
    };

    // Get state indicator
    const getStateIndicator = () => {
        switch (voiceState) {
            case 'listening':
                return (
                    <div className="flex items-center gap-2 text-green-500">
                        <div className="flex gap-1">
                            <div className="w-1 h-4 bg-green-500 animate-pulse" style={{ animationDelay: '0ms' }} />
                            <div className="w-1 h-6 bg-green-500 animate-pulse" style={{ animationDelay: '150ms' }} />
                            <div className="w-1 h-4 bg-green-500 animate-pulse" style={{ animationDelay: '300ms' }} />
                        </div>
                        <span className="text-sm font-medium">Listening...</span>
                    </div>
                );
            case 'processing':
                return (
                    <div className="flex items-center gap-2 text-blue-500">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span className="text-sm font-medium">Thinking...</span>
                    </div>
                );
            case 'speaking':
                return (
                    <div className="flex items-center gap-2 text-purple-500">
                        <Volume2 className="w-4 h-4 animate-pulse" />
                        <span className="text-sm font-medium">Speaking...</span>
                    </div>
                );
            case 'error':
                return (
                    <div className="flex items-center gap-2 text-red-500">
                        <span className="text-sm font-medium">Error</span>
                    </div>
                );
            default:
                return (
                    <div className="flex items-center gap-2 text-muted-foreground">
                        <span className="text-sm">Ready</span>
                    </div>
                );
        }
    };

    return (
        <div className="flex flex-col h-full bg-gradient-to-b from-card to-card/50 border-l">
            {/* Header */}
            <div className="p-4 border-b bg-primary/10 backdrop-blur-sm">
                <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
                            <Mic className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h3 className="font-semibold text-primary">AI Voice Tutor</h3>
                            <p className="text-xs text-muted-foreground">{topicTitle}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-1">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowSettings(!showSettings)}
                            className="h-8 w-8 p-0"
                            title="Settings"
                        >
                            <Settings className="w-4 h-4" />
                        </Button>
                        {onClose && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={onClose}
                                className="h-8 w-8 p-0"
                                title="Close"
                            >
                                <X className="w-4 h-4" />
                            </Button>
                        )}
                    </div>
                </div>

                {/* State Indicator */}
                <div className="flex items-center justify-between">
                    {getStateIndicator()}
                    <div className="flex items-center gap-1">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={toggleMute}
                            className="h-8 w-8 p-0"
                            title={isMuted ? "Unmute AI" : "Mute AI"}
                        >
                            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={clearConversation}
                            className="h-8 w-8 p-0"
                            title="Clear conversation"
                        >
                            <Trash2 className="w-4 h-4" />
                        </Button>
                    </div>
                </div>

                {/* Current Transcript */}
                {currentTranscript && (
                    <div className="mt-2 p-2 bg-green-500/10 border border-green-500/20 rounded text-sm text-green-600">
                        {currentTranscript}
                    </div>
                )}
            </div>

            {/* Settings Panel */}
            {showSettings && (
                <div className="p-4 border-b bg-muted/50 space-y-3 max-h-[300px] overflow-y-auto">
                    <div>
                        <label className="text-xs font-medium mb-1 block">Speech Rate: {speechRate.toFixed(1)}x</label>
                        <input
                            type="range"
                            min="0.5"
                            max="2"
                            step="0.1"
                            value={speechRate}
                            onChange={(e) => handleRateChange(parseFloat(e.target.value))}
                            className="w-full"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-medium mb-1 block">Voice</label>
                        <select
                            value={selectedVoice}
                            onChange={(e) => handleVoiceChange(e.target.value)}
                            className="w-full p-2 rounded border bg-background text-sm"
                        >
                            {availableVoices.map((voice) => (
                                <option key={voice.name} value={voice.name}>
                                    {voice.name} ({voice.lang})
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="text-xs font-medium mb-1 block">Language</label>
                        <select
                            value={selectedLanguage}
                            onChange={(e) => {
                                setSelectedLanguage(e.target.value);
                                voiceService.setLanguage(e.target.value);
                            }}
                            className="w-full p-2 rounded border bg-background text-sm"
                        >
                            {voiceService.getAvailableLanguages().map((lang) => (
                                <option key={lang.code} value={lang.code}>
                                    {lang.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="flex items-center justify-between">
                        <label className="text-xs font-medium">Continuous Listening</label>
                        <input
                            type="checkbox"
                            checked={continuousListening}
                            onChange={(e) => {
                                setContinuousListening(e.target.checked);
                                if (e.target.checked) {
                                    voiceService.enableContinuousListening();
                                } else {
                                    voiceService.disableContinuousListening();
                                }
                            }}
                            className="h-4 w-4"
                        />
                    </div>
                    <div className="pt-2 border-t">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setShowAnalytics(!showAnalytics)}
                            className="w-full"
                        >
                            {showAnalytics ? 'Hide' : 'Show'} Analytics
                        </Button>
                    </div>
                    {showAnalytics && (
                        <div className="p-3 bg-card rounded border space-y-2">
                            <h4 className="text-xs font-semibold mb-2">Session Statistics</h4>
                            <div className="grid grid-cols-2 gap-2 text-xs">
                                <div>
                                    <span className="text-muted-foreground">Questions:</span>
                                    <span className="ml-2 font-medium">{voiceService.getAnalytics().totalQuestions}</span>
                                </div>
                                <div>
                                    <span className="text-muted-foreground">Sessions:</span>
                                    <span className="ml-2 font-medium">{voiceService.getAnalytics().sessionsCount}</span>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Messages */}
            <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
                <div className="space-y-4">
                    {messages.map((message, index) => (
                        <div
                            key={index}
                            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                        >
                            <div
                                className={`max-w-[85%] rounded-lg p-3 text-sm ${message.role === 'user'
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-muted'
                                    }`}
                            >
                                <ReactMarkdown>{message.content}</ReactMarkdown>
                            </div>
                        </div>
                    ))}
                </div>
            </ScrollArea>

            {/* Microphone Button */}
            <div className="p-4 border-t bg-card">
                <Button
                    onClick={() => {
                        if (voiceState === 'speaking') {
                            // Interrupt: Stop speaking and start listening
                            voiceService.stopSpeaking();
                            setTimeout(() => voiceService.startListening(), 100);
                        } else if (voiceState === 'processing') {
                            // Cancel processing
                            setVoiceState('idle');
                        } else {
                            toggleListening();
                        }
                    }}
                    className={`w-full h-16 text-lg font-semibold transition-all ${voiceState === 'listening'
                        ? 'bg-green-500 hover:bg-green-600 animate-pulse'
                        : voiceState === 'speaking'
                            ? 'bg-amber-500 hover:bg-amber-600 animate-pulse'
                            : 'bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600'
                        }`}
                >
                    {voiceState === 'listening' ? (
                        <>
                            <MicOff className="w-6 h-6 mr-2" />
                            Stop Listening
                        </>
                    ) : voiceState === 'speaking' ? (
                        <>
                            <Mic className="w-6 h-6 mr-2" />
                            Tap to Interrupt
                        </>
                    ) : (
                        <>
                            <Mic className="w-6 h-6 mr-2" />
                            {voiceState === 'processing' ? 'Cancel' : 'Push to Talk'}
                        </>
                    )}
                </Button>
                <p className="text-xs text-center text-muted-foreground mt-2">
                    Click and speak your question
                </p>
            </div>
        </div>
    );
}
