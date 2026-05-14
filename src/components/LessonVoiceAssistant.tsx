// Lesson Voice Assistant - Mobile Optimized
// Dedicated voice assistant for lesson context with mobile-first design

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Mic, MicOff, Volume2, VolumeX, X, MessageSquare, Sparkles, Zap, Lightbulb, Trash2, Settings, Check, Loader2, ChevronDown } from 'lucide-react';
import { voiceService } from '@/lib/voice-service';
import { generateAIResponse } from '@/lib/ai-service';
import { cn } from '@/lib/utils';
import ReactMarkdown from 'react-markdown';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

interface LessonVoiceAssistantProps {
    lessonTitle: string;
    lessonContent: string;
    onClose?: () => void;
    videoContext?: { title: string; description?: string };
    videoNotes?: string | null;
    videoTranscript?: string | null;
    userNotes?: string;
    userName?: string;
}

interface Message {
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
}

export function LessonVoiceAssistant({
    lessonTitle,
    lessonContent,
    onClose,
    videoContext,
    videoNotes,
    videoTranscript,
    userNotes,
    userName = "Student"
}: LessonVoiceAssistantProps) {
    const [isListening, setIsListening] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const STORAGE_KEY = `chat_history_${lessonTitle.replace(/[^a-zA-Z0-9]/g, '_')}`;
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Load initial messages from storage or default
    const [messages, setMessages] = useState<Message[]>(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                return JSON.parse(saved).map((m: any) => ({ ...m, timestamp: new Date(m.timestamp) }));
            }
        } catch (e) {
            console.error("Failed to load chat history", e);
        }
        return [{
            role: 'assistant',
            content: `Hi ${userName}! I'm your lesson assistant for "${lessonTitle}". Ask me anything about this lesson${videoContext ? ' or the video' : ''}!`,
            timestamp: new Date()
        }];
    });

    const [currentTranscript, setCurrentTranscript] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const [currentMood, setCurrentMood] = useState<string>('neutral');

    // Settings State
    const [showSettings, setShowSettings] = useState(false);
    const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
    const [voiceSettings, setVoiceSettings] = useState(voiceService.getSettings());
    const [filteredLanguage, setFilteredLanguage] = useState<string>(voiceService.getSettings().language || 'en-US');

    const LANGUAGES = voiceService.getAvailableLanguages();

    // Load Voices
    useEffect(() => {
        const loadVoices = () => {
            const available = voiceService.getAvailableVoices();
            setVoices(available);
            setVoiceSettings(voiceService.getSettings());
        };

        loadVoices();
        const synthesis = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
        if (synthesis && synthesis.onvoiceschanged !== undefined) {
            synthesis.onvoiceschanged = loadVoices;
        }
    }, [filteredLanguage]);

    const handleSettingChange = (key: keyof typeof voiceSettings, value: any) => {
        const newSettings = { ...voiceSettings, [key]: value };
        setVoiceSettings(newSettings);
        voiceService.updateSettings({ [key]: value });
    };

    // Persist messages
    useEffect(() => {
        if (messages.length > 1) { // Don't save if it's just the default welcome
            localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
        } else if (messages.length === 1 && messages[0].role === 'assistant') {
            // If we reset to default, ensure we don't keep old history
            // But we might want to save the default state? 
            // Actually, saving the reset state is fine.
            localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
        }
    }, [messages, STORAGE_KEY]);

    // Detect mobile
    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    const clearChat = () => {
        const defaultMsg: Message = {
            role: 'assistant',
            content: `Chat history cleared. What would you like to discuss now?`,
            timestamp: new Date()
        };
        setMessages([defaultMsg]);
        localStorage.removeItem(STORAGE_KEY);
        voiceService.speak("Chat history cleared.");
    };

    // Auto-scroll to bottom
    useEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, isProcessing, currentTranscript]);

    useEffect(() => {
        // Set up voice service listeners
        const removeListener = voiceService.addListener({
            onStateChange: (state) => {
                setIsListening(state === 'listening');
                setIsSpeaking(state === 'speaking');
            },
            onTranscript: (transcript, isFinal) => {
                setCurrentTranscript(transcript);
                if (isFinal) {
                    handleVoiceInput(transcript);
                }
            },
            onMoodChange: (mood) => {
                setCurrentMood(mood);
            },
            onSettingsChange: (settings) => {
                setVoiceSettings(settings);
            },
            onError: (error) => {
                console.error('Voice error:', error);
                setIsListening(false);
            }
        });

        return () => {
            voiceService.stopListening();
            voiceService.stopSpeaking();
            removeListener();
        };
    }, []);

    const handleVoiceInput = async (transcript: string) => {
        const cleanCalc = transcript.trim().toLowerCase();
        if (!cleanCalc) return;

        // COMMAND: Clear Chat
        if (cleanCalc.includes("clear chat") || cleanCalc.includes("delete history") || cleanCalc.includes("clear history")) {
            clearChat();
            return;
        }

        // Add user message
        const userMessage: Message = {
            role: 'user',
            content: transcript,
            timestamp: new Date()
        };
        setMessages(prev => [...prev, userMessage]);
        setCurrentTranscript('');
        setIsProcessing(true);

        try {
            // Generate AI response with lesson context
            // Build conversation history (last 6 messages for context)
            const historyContext = messages.slice(-6).map(m =>
                `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.content}`
            ).join('\n');

            const prompt = `You are an intelligent, context-aware expert tutor. 
            
CONTEXT:
Current Lesson: "${lessonTitle}"

User Name: ${userName}

${videoContext ? `Currently Watching Video: ${videoContext.title}
${videoContext.description ? `Video Description: ${videoContext.description}` : ''}` : ''}

${videoNotes ? `Detailed Video Analysis Notes (Use these to answer questions about the video):
${videoNotes}` : ''}

${videoTranscript ? `VIDEO TRANSCRIPT (Truncated):
"${videoTranscript.substring(0, 5000)}..."` : ''}

${userNotes ? `User's Personal Notes:
"${userNotes}"` : ''}

Lesson Content (Context):
${lessonContent.substring(0, 800)}...

CONVERSATION HISTORY:
${historyContext}
Student: ${transcript}

INSTRUCTIONS:
1. **Be Intelligent**: Do NOT repeat intro/hello if history is not empty.
2. **Be Direct & Helpful**: Use lesson/video context to answer precisely.
3. **Be Concise**: Max 60 words unless detail requested.
4. **Style**: Scientific, patient, and clear.

Response:`;

            const response = await generateAIResponse(prompt);

            // Add assistant message
            const assistantMessage: Message = {
                role: 'assistant',
                content: response,
                timestamp: new Date()
            };
            setMessages(prev => [...prev, assistantMessage]);

            // Speak the response
            await voiceService.speak(response);
        } catch (error) {
            console.error('Failed to process voice input:', error);
            const errorMessage: Message = {
                role: 'assistant',
                content: 'Sorry, I had trouble processing that. Could you try again?',
                timestamp: new Date()
            };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsProcessing(false);
        }
    };

    const toggleListening = () => {
        if (isListening) {
            voiceService.stopListening();
        } else {
            voiceService.startListening();
        }
    };

    const toggleSpeaking = () => {
        if (isSpeaking) {
            voiceService.stopSpeaking();
        } else {
            // Speak the last assistant message
            const lastAssistantMessage = [...messages].reverse().find(m => m.role === 'assistant');
            if (lastAssistantMessage) {
                voiceService.speak(lastAssistantMessage.content);
            }
        }
    };

    // Helper for mood color
    const getMoodColor = () => {
        switch (currentMood) {
            case 'happy': return 'bg-yellow-500/40';
            case 'excited': return 'bg-pink-500/40';
            case 'serious': return 'bg-indigo-900/40';
            case 'sad': return 'bg-blue-900/40';
            case 'curious': return 'bg-emerald-500/40';
            default: return isSpeaking ? 'bg-indigo-500/40' : 'bg-blue-500/20';
        }
    };

    // Mobile View - Bottom Sheet Style
    if (isMobile) {
        return (
            <div className="h-full flex flex-col bg-gradient-to-b from-slate-900 to-slate-950 relative overflow-hidden">
                {/* Settings Overlay */}
                {showSettings && (
                    <div className="absolute inset-0 z-50 bg-slate-950 flex flex-col animate-in slide-in-from-bottom-10 duration-200">
                        <div className="flex items-center justify-between p-4 border-b border-white/10 bg-slate-900/50">
                            <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                <Settings className="h-5 w-5 text-blue-400" />
                                Voice Settings
                            </h3>
                            <Button variant="ghost" size="sm" onClick={() => setShowSettings(false)} className="rounded-full hover:bg-white/10">
                                <X className="h-5 w-5" />
                            </Button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4 space-y-8 no-scrollbar scroll-smooth">
                            {/* Language */}
                            <div className="space-y-4">
                                <label className="text-sm font-bold text-slate-400 uppercase tracking-wider">Language</label>
                                <div className="grid grid-cols-1 gap-2">
                                    <Select
                                        value={filteredLanguage}
                                        onValueChange={(value) => {
                                            setFilteredLanguage(value);
                                            handleSettingChange('language', value);
                                        }}
                                    >
                                        <SelectTrigger className="w-full bg-slate-800/50 border-white/5 rounded-xl h-12 text-white text-sm focus:ring-2 focus:ring-blue-500/50 outline-none transition-all placeholder:text-slate-500">
                                            <SelectValue placeholder="Select Language" />
                                        </SelectTrigger>
                                        <SelectContent className="bg-slate-900 border-white/10 text-white rounded-xl shadow-2xl">
                                            {LANGUAGES.map(lang => (
                                                <SelectItem key={lang.code} value={lang.code} className="focus:bg-blue-600 focus:text-white rounded-lg cursor-pointer">
                                                    {lang.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            {/* Speed */}
                            <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <label className="text-sm font-bold text-slate-400 uppercase tracking-wider">Speaking Rate</label>
                                    <span className="text-sm font-mono text-blue-400 bg-blue-900/30 px-2 py-1 rounded">{voiceSettings.speechRate}x</span>
                                </div>
                                <input
                                    type="range"
                                    min="0.5"
                                    max="2.0"
                                    step="0.1"
                                    value={voiceSettings.speechRate}
                                    onChange={(e) => handleSettingChange('speechRate', parseFloat(e.target.value))}
                                    className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                                />
                                <div className="flex justify-between text-xs text-slate-600 font-medium px-1">
                                    <span>Slow</span>
                                    <span>Normal</span>
                                    <span>Fast</span>
                                </div>
                            </div>

                            {/* Voices */}
                            <div className="space-y-3">
                                <label className="text-sm font-bold text-slate-400 uppercase tracking-wider">Voice Selection</label>
                                <div className="grid gap-2 pb-20">
                                    {voices
                                        .filter(v => v.lang.startsWith(filteredLanguage.split('-')[0]))
                                        .map(voice => (
                                            <button
                                                key={voice.name}
                                                onClick={() => handleSettingChange('selectedVoice', voice.name)}
                                                className={cn(
                                                    "w-full text-left px-5 py-4 rounded-2xl border transition-all flex items-center justify-between group active:scale-[0.98] outline-none",
                                                    voiceSettings.selectedVoice === voice.name
                                                        ? "bg-gradient-to-r from-blue-600 to-indigo-600 border-blue-400 text-white shadow-lg shadow-blue-900/40 transform scale-[1.02]"
                                                        : "bg-slate-800/40 border-white/5 text-slate-300 hover:bg-slate-800/60 hover:border-white/10"
                                                )}
                                            >
                                                <div className="flex flex-col">
                                                    <span className="font-bold text-base tracking-tight">{voice.name.replace(/Google/g, '').replace(/Microsoft/g, '').trim()}</span>
                                                    <span className="text-[10px] font-medium opacity-60 uppercase tracking-widest mt-1">{voice.lang}</span>
                                                </div>
                                                {voiceSettings.selectedVoice === voice.name ? (
                                                    <div className="h-6 w-6 rounded-full bg-white text-blue-600 flex items-center justify-center shadow-inner">
                                                        <Check className="h-3.5 w-3.5 stroke-[4px]" />
                                                    </div>
                                                ) : (
                                                    <div className="h-6 w-6 rounded-full bg-white/5 border border-white/10 group-hover:border-white/20 transition-colors" />
                                                )}
                                            </button>
                                        ))}
                                    {voices.length === 0 && (
                                        <div className="text-center p-8 opacity-50">
                                            <Loader2 className="h-8 w-8 mx-auto mb-2 animate-spin" />
                                            <p>Loading voices...</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Compact Header */}
                <div className="flex items-center justify-between p-3 border-b border-slate-700 bg-gradient-to-r from-blue-900/30 to-purple-900/30">
                    <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-blue-500/20">
                            <Sparkles className="h-4 w-4 text-blue-400" />
                        </div>
                        <div>
                            <h3 className="text-sm font-semibold text-white">AI Tutor</h3>
                            <p className="text-xs text-slate-400">{lessonTitle.substring(0, 20)}...</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setShowSettings(true)} className="h-8 w-8 p-0 text-slate-400 hover:text-white">
                            <Settings className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={clearChat} className="h-8 w-8 p-0 text-slate-400 hover:text-red-400">
                            <Trash2 className="h-4 w-4" />
                        </Button>
                        {onClose && (
                            <Button variant="ghost" size="sm" onClick={onClose} className="h-8 w-8 p-0">
                                <X className="h-4 w-4" />
                            </Button>
                        )}
                    </div>
                </div>

                {/* Advanced AI Visualizer */}
                <div className="flex-1 flex flex-col items-center justify-center relative overflow-hidden">
                    {/* Orb Container */}
                    <div className="absolute inset-0 flex items-center justify-center z-0 opacity-30 pointer-events-none">
                        <div className={cn(
                            "w-64 h-64 rounded-full blur-[80px] transition-all duration-1000",
                            isListening ? "bg-red-500/40 scale-125" :
                                isSpeaking ? `${getMoodColor()} scale-110 animate-pulse` :
                                    "bg-blue-500/20 scale-100"
                        )} />
                    </div>

                    {/* Messages - Overlay on top of visualizer */}
                    <div className="w-full h-full overflow-y-auto p-4 space-y-4 z-10 relative mask-image-gradient no-scrollbar scroll-smooth">
                        {messages.length === 0 && (
                            <div className="h-full flex flex-col items-center justify-center text-center opacity-60">
                                <Sparkles className="h-12 w-12 text-blue-400 mb-4 animate-pulse" />
                                <p className="text-sm text-blue-200">Tap the mic to start your session</p>
                            </div>
                        )}
                        {messages.map((message, idx) => (
                            <div
                                key={idx}
                                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                                <div
                                    className={`max-w-[85%] rounded-2xl px-5 py-3.5 backdrop-blur-md border ${message.role === 'user'
                                        ? 'bg-blue-600/20 border-blue-500/30 text-white'
                                        : 'bg-slate-800/40 border-white/10 text-slate-100 shadow-xl'
                                        }`}
                                >
                                    <div className="text-sm leading-relaxed">
                                        <ReactMarkdown>{message.content}</ReactMarkdown>
                                    </div>
                                </div>
                            </div>
                        ))}

                        {isProcessing && (
                            <div className="flex justify-start">
                                <div className="bg-slate-800 rounded-2xl px-4 py-2.5">
                                    <div className="flex items-center gap-2">
                                        <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-400" />
                                        <span className="text-sm text-slate-400">Thinking...</span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {currentTranscript && (
                            <div className="flex justify-end">
                                <div className="bg-blue-600/50 rounded-2xl px-4 py-2.5 max-w-[85%]">
                                    <p className="text-sm text-white italic">{currentTranscript}</p>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>
                </div>

                {/* Quick Actions - Mobile Optimized */}
                <div className="p-3 space-y-2 border-t border-slate-700 bg-slate-900/50">
                    <div className="grid grid-cols-2 gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleVoiceInput("Explain the main concept")}
                            className="h-9 text-xs bg-slate-800 border-slate-600 hover:bg-slate-700"
                        >
                            <Lightbulb className="h-3 w-3 mr-1" />
                            Explain
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleVoiceInput("Give me an example")}
                            className="h-9 text-xs bg-slate-800 border-slate-600 hover:bg-slate-700"
                        >
                            <Zap className="h-3 w-3 mr-1" />
                            Example
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleVoiceInput("Quiz me on this")}
                            className="h-9 text-xs bg-slate-800 border-slate-600 hover:bg-slate-700"
                        >
                            <MessageSquare className="h-3 w-3 mr-1" />
                            Quiz
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleVoiceInput("Summarize this lesson")}
                            className="h-9 text-xs bg-slate-800 border-slate-600 hover:bg-slate-700"
                        >
                            <Sparkles className="h-3 w-3 mr-1" />
                            Summary
                        </Button>
                    </div>

                    {/* Voice Controls - Large Touch Targets */}
                    <div className="flex items-center gap-2">
                        <Button
                            onClick={toggleListening}
                            className={`flex-1 h-12 text-sm font-semibold ${isListening
                                ? 'bg-red-600 hover:bg-red-700 animate-pulse'
                                : 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700'
                                }`}
                        >
                            {isListening ? (
                                <>
                                    <MicOff className="h-5 w-5 mr-2" />
                                    Stop
                                </>
                            ) : (
                                <>
                                    <Mic className="h-5 w-5 mr-2" />
                                    Tap to Speak
                                </>
                            )}
                        </Button>

                        <Button
                            onClick={toggleSpeaking}
                            variant="outline"
                            className={`h-12 w-12 p-0 ${isSpeaking ? 'bg-orange-500/20 border-orange-500' : 'bg-slate-800 border-slate-600'}`}
                        >
                            {isSpeaking ? (
                                <VolumeX className="h-5 w-5" />
                            ) : (
                                <Volume2 className="h-5 w-5" />
                            )}
                        </Button>
                    </div>

                    {isListening && (
                        <div className="flex items-center justify-center gap-2 text-sm text-red-400 animate-pulse">
                            <div className="h-2 w-2 rounded-full bg-red-500" />
                            <span>{isListening ? "Listening..." : "Tap to Speak"}</span>
                        </div>
                    )}
                </div>
            </div >
        );
    }

    // Desktop View - Original Design
    return (
        <Card className="h-full flex flex-col bg-slate-900 border-slate-700">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-700">
                <div className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-blue-400" />
                    <h3 className="font-semibold text-white">AI Tutor</h3>
                </div>
                <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" onClick={() => setShowSettings(!showSettings)} className="h-8 w-8 p-0 text-slate-400 hover:text-blue-400">
                        <Settings className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={clearChat} className="h-8 w-8 p-0 text-slate-400 hover:text-red-400">
                        <Trash2 className="h-4 w-4" />
                    </Button>
                    {onClose && (
                        <Button variant="ghost" size="sm" onClick={onClose} className="h-8 w-8 p-0 text-slate-400 hover:text-white">
                            <X className="h-4 w-4" />
                        </Button>
                    )}
                </div>
            </div>


            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar scroll-smooth">
                {messages.map((message, idx) => (
                    <div
                        key={idx}
                        className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                        <div
                            className={`max-w-[80%] rounded-lg p-3 ${message.role === 'user'
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-800 text-slate-100'
                                }`}
                        >
                            <div className="prose prose-invert prose-sm max-w-none">
                                <ReactMarkdown>{message.content}</ReactMarkdown>
                            </div>
                            <p className="text-xs opacity-60 mt-1">
                                {message.timestamp.toLocaleTimeString()}
                            </p>
                        </div>
                    </div>
                ))}

                {isProcessing && (
                    <div className="flex justify-start">
                        <div className="bg-slate-800 rounded-lg p-3">
                            <div className="flex items-center gap-2">
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-400" />
                                <span className="text-sm text-slate-400">Thinking...</span>
                            </div>
                        </div>
                    </div>
                )}

                {currentTranscript && (
                    <div className="flex justify-end">
                        <div className="bg-blue-600/50 rounded-lg p-3 max-w-[80%]">
                            <p className="text-sm text-white italic">{currentTranscript}</p>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Controls */}
            <div className="p-4 border-t border-slate-700">
                <div className="flex items-center gap-2">
                    <Button
                        onClick={toggleListening}
                        className={`flex-1 ${isListening
                            ? 'bg-red-600 hover:bg-red-700'
                            : 'bg-blue-600 hover:bg-blue-700'
                            }`}
                    >
                        {isListening ? (
                            <>
                                <MicOff className="h-4 w-4 mr-2" />
                                Stop Listening
                            </>
                        ) : (
                            <>
                                <Mic className="h-4 w-4 mr-2" />
                                Start Listening
                            </>
                        )}
                    </Button>

                    <Button
                        onClick={toggleSpeaking}
                        variant="outline"
                        className={isSpeaking ? 'bg-orange-500/20' : ''}
                    >
                        {isSpeaking ? (
                            <VolumeX className="h-4 w-4" />
                        ) : (
                            <Volume2 className="h-4 w-4" />
                        )}
                    </Button>
                </div>

                {isListening && (
                    <div className="mt-2 flex items-center gap-2 text-sm text-slate-400">
                        <div className="animate-pulse h-2 w-2 rounded-full bg-red-500" />
                        <span>Listening... speak now</span>
                    </div>
                )}
            </div>

            {/* Quick Actions */}
            <div className="p-4 pt-0 space-y-2">
                <p className="text-xs text-slate-400 mb-2">Quick commands:</p>
                <div className="grid grid-cols-2 gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleVoiceInput("Explain the main concept")}
                        className="text-xs"
                    >
                        Explain concept
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleVoiceInput("Give me an example")}
                        className="text-xs"
                    >
                        Give example
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleVoiceInput("Quiz me on this")}
                        className="text-xs"
                    >
                        Quiz me
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleVoiceInput("Summarize this lesson")}
                        className="text-xs"
                    >
                        Summarize
                    </Button>
                </div>
            </div>
        </Card >
    );
}
