import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toPng } from 'html-to-image';
import { analyzeScreenContent } from '@/lib/ai-service';
import { toast } from 'sonner';
import {
    Send,
    Heart,
    Trash2,
    X,
    Minimize2,
    ArrowLeft,
    Sparkles,
    BrainCircuit,
    Settings2,
    Mic,
    Image as ImageIcon,
    Smile,
    StopCircle,
    Play,
    Pause,
    Phone,
    Eye
} from 'lucide-react';
import { useLoverStore } from '@/store/useLoverStore';
import { useAppStore } from '@/store/useAppStore';
import { generateLoverResponse, getLoverContext } from '@/lib/lover-service';
import { extractFactsFromMessage, shouldRunDeepExtraction, deepExtractFacts } from '@/lib/companion-fact-extractor';
import { AICallOverlay } from './AICallOverlay';
import { LoverOnboarding } from './LoverOnboarding';
import { RelationshipSettings } from './RelationshipSettings';
import { EmojiPicker } from './EmojiPicker';
import ReactMarkdown from "react-markdown";
import { getMoodStyles } from '@/lib/mood-theme';
import { cn } from '@/lib/utils';
import { LiveAvatar } from './LiveAvatar';
import { voiceService } from '@/lib/voice-service';

interface AICompanionChatProps {
    minimized?: boolean;
    onClose?: () => void;
}

export function AICompanionChat({
    minimized: initialMinimized = false,
    onClose
}: AICompanionChatProps) {
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [minimized, setMinimized] = useState(initialMinimized);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Lover Store Hooks
    const {
        lover,
        chatHistory,
        addMessage,
        clearHistory,
        updateRelationship,
        checkSilentMode,
        handleCrisisChoice,
        currentEpisode,
        startEpisode,
        endEpisode,
        gallery,
        addPhotoToGallery,
        longTermMemory,
        addFact
    } = useLoverStore();

    const { userProgress } = useAppStore();
    const [showOnboarding, setShowOnboarding] = useState(false);
    const [showSettings, setShowSettings] = useState(false);

    // Media States
    const [isCallActive, setIsCallActive] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [recordingTime, setRecordingTime] = useState(0);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const timerRef = useRef<any>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showGallery, setShowGallery] = useState(false);
    const emojiPickerRef = useRef<HTMLDivElement>(null);

    const [isAgentSpeaking, setIsAgentSpeaking] = useState(false);
    const [isFocusing, setIsFocusing] = useState(false);
    const userMessageCountRef = useRef(0); // Phase 3: message counter for deep extraction

    // Sync voice service state
    useEffect(() => {
        const removeListener = voiceService.addListener({
            onStateChange: (state) => setIsAgentSpeaking(state === 'speaking')
        });
        return removeListener;
    }, []);

    const toggleFocusMode = () => {
        setIsFocusing(!isFocusing);
        if (!isFocusing) {
            toast.success("Focus Mode: ON. I'll stay quiet.");
        } else {
            toast.info("Focus Mode: OFF.");
        }
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target as Node)) {
                const isTrigger = (event.target as HTMLElement).closest('.emoji-trigger');
                if (!isTrigger) {
                    setShowEmojiPicker(false);
                }
            }
        };

        if (showEmojiPicker) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showEmojiPicker]);

    useEffect(() => {
        if (!lover) {
            setShowOnboarding(true);
        }
    }, [lover]);

    useEffect(() => {
        if (lover) {
            updateRelationship(userProgress.minutesLearnedToday || 0, false, userProgress.streak || 0);
        }
    }, [userProgress.minutesLearnedToday, userProgress.streak, lover?.name, updateRelationship]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });

        // WAVE 12: Narrative Check (Only when chat changes or on load)
        if (lover && !currentEpisode) {
            import('@/lib/lover-narrative').then(({ checkNarrativeTriggers }) => {
                const trigger = checkNarrativeTriggers(lover, userProgress);
                if (trigger) {
                    startEpisode(trigger.id);
                    trigger.messages.forEach((msg: string, i: number) => {
                        setTimeout(() => {
                            addMessage({
                                role: 'assistant',
                                content: msg,
                                type: 'text'
                            });
                        }, (i + 1) * 1500);
                    });
                }
            });
        }
    }, [chatHistory, isLoading, lover?.relationshipLevel, userProgress.minutesLearnedToday]);

    const handleSend = async () => {
        if (!input.trim() || isLoading) return;
        if (!lover) return;

        const userMessage = input.trim();
        setInput('');

        addMessage({
            role: 'student',
            content: userMessage,
            type: 'text'
        });

        // PHASE 3 — Instant Fact Extraction (zero latency, always runs)
        const instantFacts = extractFactsFromMessage(userMessage);
        instantFacts.forEach(({ key, value }) => addFact(key, value));

        userMessageCountRef.current += 1;

        setIsLoading(true);

        try {
            const history = [...chatHistory, { role: 'student', content: userMessage, timestamp: Date.now() }];
            const contextString = getLoverContext(useAppStore.getState(), lover, { isFocusing });
            const response = await generateLoverResponse(
                userMessage,
                contextString,
                lover,
                history
            );

            let finalResponse = response;
            let isTTS = false;
            if (response.includes('[VOICE]')) {
                finalResponse = response.replace('[VOICE]', '').trim();
                isTTS = true;
            }

            // --- IMPROVED CHUNKING (WhatsApp-style) ---
            // Split by newlines OR by sentence boundaries if a single chunk is too long (>120 chars)
            let chunks = finalResponse.split('\n')
                .map(c => c.trim())
                .filter(c => c.length > 0);

            // Sub-split long blocks into sentences if they are long and have no newlines
            const refinedChunks: string[] = [];
            chunks.forEach(chunk => {
                if (chunk.length > 150) {
                    const sentenceSplit = chunk.split(/(?<=[.!?])\s+/);
                    refinedChunks.push(...sentenceSplit);
                } else {
                    refinedChunks.push(chunk);
                }
            });
            chunks = refinedChunks.filter(c => c.length > 0);

            // --- DYNAMIC DELAY (WhatsApp-style unpredictable timing) ---
            const isShortResponse = finalResponse.length < 30;
            const quickReplyProbability = isShortResponse ? 0.7 : 0.25;
            const initialDelay = Math.random() < quickReplyProbability
                ? 300 + (Math.random() * 500)   // Fast: 300-800ms
                : 1200 + (Math.random() * 1800); // Normal: 1.2-3s
                
            await new Promise(resolve => setTimeout(resolve, initialDelay));

            for (let i = 0; i < chunks.length; i++) {
                const chunk = chunks[i];
                const isLast = i === chunks.length - 1;

                // Simulated "typing" delay between chunks
                if (i > 0) {
                    const typingDelay = 1000 + (chunk.length * 25) + (Math.random() * 1000);
                    await new Promise(resolve => setTimeout(resolve, typingDelay));
                }

                addMessage({
                    role: 'assistant',
                    content: chunk,
                    type: 'text',
                    isTTS: isLast && isTTS
                });

                if (isLast && isTTS) {
                    voiceService.speak(finalResponse);
                }
            }

            // PHASE 3 — Deep AI Fact Extraction (fires every 5 msgs, non-blocking)
            if (shouldRunDeepExtraction(userMessageCountRef.current)) {
                const historySnapshot = [...chatHistory];
                deepExtractFacts(historySnapshot).then(deepFacts => {
                    deepFacts.forEach(({ key, value }) => addFact(key, value));
                });
            }

            // WAVE 15: AI-Sent Photo Simulation (10% chance)
            if (Math.random() > 0.9 && lover.relationshipLevel > 30) {
                setTimeout(() => {
                    const newPhoto = {
                        id: crypto.randomUUID(),
                        url: `https://picsum.photos/seed/${Math.random()}/400/600`,
                        caption: "Thinking of you...",
                        timestamp: Date.now()
                    };
                    addPhotoToGallery(newPhoto);
                    addMessage({
                        role: 'assistant',
                        content: `[PHOTO] I just saw this and thought of you...`,
                        type: 'text'
                    });
                }, 3000);
            }


        } catch (error: any) {
            console.error('Failed to get AI response:', error);
            const isMissingKey = error.message?.includes('API key') || error.message?.includes('Missing');

            if (isMissingKey) {
                addMessage({
                    role: 'assistant',
                    content: "I need a brain to think! Please add your **Groq or OpenAI API Key** in the settings so we can chat. 🧠✨",
                    type: 'text'
                });
                setShowSettings(true);
            } else {
                addMessage({
                    role: 'tutor',
                    content: "I... I can't reach you right now. (Connection Error)",
                    type: 'text'
                });
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleScreenVision = async () => {
        if (isLoading) return;
        setMinimized(true);
        await new Promise(r => setTimeout(r, 500));

        try {
            const dataUrl = await toPng(document.body, { pixelRatio: 0.8 });
            setMinimized(false);

            addMessage({
                role: 'student',
                content: 'Look at my screen...',
                type: 'text',
            });

            setIsLoading(true);
            const analysis = await analyzeScreenContent(dataUrl, input);

            addMessage({
                role: 'assistant',
                content: analysis,
                type: 'text'
            });

            voiceService.speak(analysis);

        } catch (e) {
            console.error("Screen Capture Failed:", e);
            setMinimized(false);
            toast.error("Failed to capture screen.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const recorder = new MediaRecorder(stream);
            mediaRecorderRef.current = recorder;
            audioChunksRef.current = [];

            recorder.ondataavailable = (e) => audioChunksRef.current.push(e.data);
            recorder.onstop = () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
                const audioUrl = URL.createObjectURL(audioBlob);
                addMessage({
                    role: 'student',
                    content: 'Voice Message',
                    type: 'voice',
                    attachment: { type: 'voice', url: audioUrl }
                });
                stream.getTracks().forEach(track => track.stop());
            };

            recorder.start();
            setIsRecording(true);
            setRecordingTime(0);
            timerRef.current = setInterval(() => setRecordingTime(prev => prev + 1), 1000);
        } catch (err) {
            console.error("Mic access denied:", err);
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
            if (timerRef.current) clearInterval(timerRef.current);
        }
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const url = event.target?.result as string;
                addMessage({
                    role: 'student',
                    content: 'Shared a photo',
                    type: 'image',
                    attachment: { type: 'image', url }
                });
            };
            reader.readAsDataURL(file);
        }
    };

    const handleCall = () => {
        setIsCallActive(true);
    };

    const handleCallEnd = (duration: number) => {
        setIsCallActive(false);
        addMessage({
            role: 'student',
            content: '[CALL_STARTED]',
            type: 'text'
        });
        addMessage({
            role: 'assistant',
            content: `[NOTIFICATION: Call ended • ${Math.floor(duration / 60)}:${(duration % 60).toString().padStart(2, '0')}]`,
            type: 'text'
        });
    };

    if (showOnboarding || !lover) {
        return <LoverOnboarding onComplete={() => setShowOnboarding(false)} />;
    }

    if (minimized) {
        return (
            <div className="fixed bottom-4 right-4 z-50 animate-in slide-in-from-bottom duration-300">
                <Button
                    onClick={() => setMinimized(false)}
                    className={cn(
                        "rounded-full w-14 h-14 shadow-[0_0_20px_rgba(99,102,241,0.5)] border border-white/20 hover:scale-110 transition-all duration-300",
                        isFocusing
                            ? "bg-indigo-600 ring-2 ring-indigo-400 animate-pulse"
                            : "bg-gradient-to-tr from-indigo-600 to-violet-600"
                    )}
                >
                    {isFocusing ? (
                        <BrainCircuit className="h-7 w-7 text-white drop-shadow-md" />
                    ) : (
                        <Heart className="h-6 w-6 fill-white drop-shadow-md animate-pulse" />
                    )}
                </Button>
            </div>
        );
    }

    const moodStyles = getMoodStyles(lover.mood || 'calm');

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className={cn(
                "fixed bottom-0 md:bottom-6 right-0 md:right-6 w-full md:w-[380px] h-[100dvh] md:h-[650px] flex flex-col z-[100] overflow-hidden",
                "border border-white/10 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)] bg-slate-950/40 backdrop-blur-3xl rounded-none md:rounded-[32px] ring-1 ring-white/5"
            )}
            style={{ 
                paddingBottom: 'var(--safe-area-inset-bottom)',
            }}
        >
            {showSettings && <RelationshipSettings onClose={() => setShowSettings(false)} />}
            <AnimatePresence>
                {isCallActive && (
                    <AICallOverlay
                        lover={lover}
                        chatHistory={chatHistory}
                        onEndCall={handleCallEnd}
                        addMessage={addMessage}
                    />
                )}
            </AnimatePresence>
 
            {/* Premium Minimalist Header */}
            <div 
                className="relative px-6 flex justify-between items-center bg-white/[0.03] border-b border-white/5 backdrop-blur-xl z-10"
                style={{ 
                    paddingTop: 'calc(1rem + var(--safe-area-inset-top))',
                    paddingBottom: '1rem'
                }}
            >
                <div className="flex items-center gap-4">
                    <div className="relative group">
                        {/* Glowing Ring representing Mood/Status */}
                        <div className={cn(
                            "absolute -inset-1 rounded-full blur-md opacity-40 group-hover:opacity-70 transition-all duration-700",
                            moodStyles.primary === 'text-emerald-400' ? "bg-emerald-500/50" : 
                            moodStyles.primary === 'text-rose-400' ? "bg-rose-500/50" :
                            moodStyles.primary === 'text-amber-400' ? "bg-amber-500/50" : "bg-indigo-500/50"
                        )} />
                        
                        <div className="relative w-12 h-12 rounded-full p-0.5 bg-gradient-to-tr from-white/20 to-transparent border border-white/10 overflow-hidden">
                            <LiveAvatar
                                src={lover.avatar}
                                alt={lover.name}
                                isSpeaking={isAgentSpeaking}
                                mood={lover.mood || 'calm'}
                                isFocusing={isFocusing}
                            />
                        </div>
                        {/* Live Status Dot */}
                        <div className="absolute bottom-0.5 right-0.5 w-3 h-3 bg-emerald-500 border-2 border-[#030712] rounded-full shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                    </div>
 
                    <div className="flex flex-col">
                        <h3 className="font-bold text-white text-lg tracking-tight leading-tight group-hover:text-indigo-200 transition-colors">
                            {lover.name}
                        </h3>
                    </div>
                </div>
 
                <div className="flex items-center gap-1.5 overflow-hidden">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={handleCall}
                        title="Voice Call"
                        className="text-slate-400 hover:text-white hover:bg-white/10 rounded-full h-9 w-9 transition-all active:scale-95"
                    >
                        <Phone className="h-4 w-4" />
                    </Button>
                    
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={clearHistory}
                        title="Clear History"
                        className="text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-full h-9 w-9 transition-all active:scale-95"
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
 
                    <div className="w-px h-6 bg-white/10 mx-1" />
 
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={onClose}
                        title="Close"
                        className="text-slate-400 hover:text-white hover:bg-white/10 rounded-full h-9 w-9 transition-all active:scale-95"
                    >
                        <X className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            {/* Chat Area with Smooth Scrolling */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide pb-32">
                {chatHistory.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full opacity-30 space-y-4">
                        <Heart className="h-10 w-10 text-indigo-400/50" />
                        <p className="text-[10px] uppercase tracking-[0.3em] font-black text-indigo-200/50">
                            Neural Link Established
                        </p>
                    </div>
                )}

                {chatHistory.filter(m => m.source !== 'vortex').map((message) => {
                    const isUser = message.role === 'user' || message.role === 'student';
                    const isNotification = message.content.startsWith('[NOTIFICATION');

                    if (isNotification) {
                        const content = message.content.replace(/\[NOTIFICATION:.*?\]/, '').trim();
                        const type = message.content.match(/\[NOTIFICATION: (.*?)\]/)?.[1] || 'SYSTEM';

                        return (
                            <div key={message.id} className="flex justify-center my-4 animate-in zoom-in-95 duration-500">
                                <div className="bg-slate-900/60 border border-indigo-500/20 backdrop-blur-md px-3 py-1 rounded-full flex items-center gap-2 shadow-lg max-w-[90%]">
                                    <span className="text-[9px] font-bold text-indigo-400 tracking-wider uppercase">{type}</span>
                                    <div className="w-px h-2.5 bg-white/10" />
                                    <span className="text-[11px] text-slate-300 line-clamp-1">{content}</span>
                                </div>
                            </div>
                        );
                    }

                    return (
                        <motion.div
                            key={message.id}
                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ type: "spring", damping: 25, stiffness: 400 }}
                            className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                        >
                            <div
                                className={cn(
                                    "max-w-[85%] px-3.5 py-2.5 text-[13px] leading-relaxed shadow-lg transition-all duration-300",
                                    "rounded-[18px]",
                                    isUser
                                        ? "bg-gradient-to-br from-indigo-600 to-violet-600 text-white rounded-br-[4px] shadow-indigo-500/10"
                                        : "bg-white/5 backdrop-blur-xl text-slate-100 rounded-bl-[4px] border border-white/10"
                                )}
                            >
                                <div className="prose prose-invert prose-xs max-w-none prose-p:my-0 prose-p:leading-relaxed">
                                    <ReactMarkdown>{message.content}</ReactMarkdown>
                                </div>
                            </div>
                        </motion.div>
                    );
                })}

                {isLoading && (
                    <motion.div
                        layout
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex justify-start pl-2"
                    >
                        <div className="bg-white/5 backdrop-blur-md rounded-[18px] rounded-bl-[4px] px-3 py-2 border border-white/5 flex gap-1">
                            <div className="w-1 h-1 rounded-full bg-indigo-400/60 animate-bounce" style={{ animationDelay: '0ms' }} />
                            <div className="w-1 h-1 rounded-full bg-indigo-400/60 animate-bounce" style={{ animationDelay: '150ms' }} />
                            <div className="w-1 h-1 rounded-full bg-indigo-400/60 animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                    </motion.div>
                )}
                <div ref={messagesEndRef} className="h-4" />

                {/* WAVE 15: Gallery Overlay */}
                <AnimatePresence>
                    {showGallery && (
                        <motion.div
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            className="absolute inset-0 bg-slate-950 z-[120] p-6 flex flex-col"
                        >
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-lg font-black text-white">Moments</h3>
                                <Button variant="ghost" size="icon" onClick={() => setShowGallery(false)}>
                                    <X className="h-5 w-5" />
                                </Button>
                            </div>
                            <div className="flex-1 overflow-y-auto pr-2 scrollbar-hide">
                                {gallery.length === 0 ? (
                                    <div className="h-full flex flex-col items-center justify-center opacity-20 text-center">
                                        <ImageIcon className="h-12 w-12 mb-4" />
                                        <p className="text-sm">No photos shared yet.</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 gap-3">
                                        {gallery.map(photo => (
                                            <motion.div
                                                key={photo.id}
                                                whileHover={{ scale: 1.02 }}
                                                className="aspect-[3/4] rounded-2xl overflow-hidden border border-white/10 relative group"
                                            >
                                                <img src={photo.url} alt={photo.caption} className="w-full h-full object-cover" />
                                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-3 flex flex-col justify-end">
                                                    <p className="text-[10px] text-white line-clamp-2">{photo.caption}</p>
                                                </div>
                                            </motion.div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>


            {/* Adaptive Input Bar */}
            <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent">
                <div className={cn(
                    "flex items-center gap-1.5 p-1 rounded-[24px] transition-all duration-500 overflow-hidden",
                    "bg-white/5 border border-white/10 backdrop-blur-2xl ring-1 ring-white/5",
                    input.trim().length > 0 && "border-indigo-500/30 bg-white/10"
                )}>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                        className="h-10 w-10 rounded-full text-slate-400 hover:text-indigo-400 hover:bg-white/5"
                    >
                        <Smile className="h-5 w-5" />
                    </Button>

                    <Input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="Say something..."
                        autoComplete="off"
                        autoCorrect="on"
                        autoCapitalize="sentences"
                        spellCheck="true"
                        inputMode="text"
                        className="flex-1 bg-transparent border-none text-white placeholder:text-slate-500 focus-visible:ring-0 h-11 px-2 shadow-none text-[15.5px]"
                    />

                    <div className="flex items-center gap-1 pr-1">
                        <AnimatePresence mode="wait">
                            {input.trim() ? (
                                <motion.div
                                    key="send"
                                    initial={{ scale: 0, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0, opacity: 0 }}
                                >
                                    <Button
                                        onClick={handleSend}
                                        className="h-8 w-8 rounded-full bg-indigo-500 hover:bg-indigo-600 text-white shadow-lg shadow-indigo-500/20 p-0"
                                    >
                                        <Send className="h-3.5 w-3.5" />
                                    </Button>
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="actions"
                                    className="flex items-center gap-1"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                >
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={handleScreenVision}
                                        className="h-8 w-8 rounded-full text-slate-500 hover:text-indigo-400"
                                    >
                                        <Eye className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => fileInputRef.current?.click()}
                                        className="h-8 w-8 rounded-full text-slate-500 hover:text-indigo-400"
                                    >
                                        <ImageIcon className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={startRecording}
                                        className="h-8 w-8 rounded-full text-slate-500 hover:text-indigo-400"
                                    >
                                        <Mic className="h-4 w-4" />
                                    </Button>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </div>

            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
            {showEmojiPicker && (
                <div ref={emojiPickerRef} className="absolute bottom-24 left-6 z-[110]">
                    <EmojiPicker onSelect={(e) => setInput(p => p + e)} onClose={() => setShowEmojiPicker(false)} />
                </div>
            )}
        </motion.div>
    );
}
