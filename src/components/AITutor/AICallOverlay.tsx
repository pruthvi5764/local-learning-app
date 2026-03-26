import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
    Phone,
    Mic,
    MicOff,
    Volume2,
    VolumeX,
    Video,
    VideoOff,
    MoreHorizontal
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import type { LoverProfile } from '@/types';

import { useAppStore } from '@/store/useAppStore';
import { useLoverStore } from '@/store/useLoverStore';
import { generateLoverResponse, getLoverContext } from '@/lib/lover-service';
import { ttsEngine } from '@/lib/voice/tts-adapter';
import { EmotionEngine } from '@/lib/voice/emotion-engine';

interface AICallOverlayProps {
    lover: LoverProfile;
    chatHistory: any[];
    onEndCall: (duration: number) => void;
    addMessage: (msg: any) => void;
}

export function AICallOverlay({ lover, chatHistory, onEndCall, addMessage }: AICallOverlayProps) {
    const [callStatus, setCallStatus] = useState<'calling' | 'connecting' | 'active' | 'ending'>('calling');
    const [duration, setDuration] = useState(0);
    const [isMuted, setIsMuted] = useState(false);
    const [isSpeakerOn, setIsSpeakerOn] = useState(true);
    const [aiSpeaking, setAiSpeaking] = useState(false);
    const [userSpeaking, setUserSpeaking] = useState(false);

    // Audio Refs
    const recognitionRef = useRef<any>(null);
    const synthRef = useRef<SpeechSynthesis>(window.speechSynthesis);
    const timerRef = useRef<any>(null);

    // --- CALL LIFECYCLE ---

    // 1. Start Call (Simulated Ringing)
    useEffect(() => {
        const ringTimer = setTimeout(() => {
            setCallStatus('connecting');
            setTimeout(() => {
                setCallStatus('active');
                // AI Greets first
                ttsEngine.speak("Hello? Is that you? I'm here.", 'affectionate', () => setAiSpeaking(false));
            }, 1000);
        }, 2000);

        return () => clearTimeout(ringTimer);
    }, []);

    // 2. Timer Loop
    useEffect(() => {
        if (callStatus === 'active') {
            timerRef.current = setInterval(() => {
                setDuration(prev => prev + 1);
            }, 1000);
        }
        return () => clearInterval(timerRef.current);
    }, [callStatus]);

    // 3. Speech Recognition Setup
    useEffect(() => {
        if (callStatus === 'active' && !aiSpeaking) {
            startListening();
        } else {
            stopListening();
        }
        return () => stopListening();
    }, [callStatus, aiSpeaking]);


    // --- LOGIC ---

    const startListening = () => {
        if (!('webkitSpeechRecognition' in window)) return;

        try {
            if (recognitionRef.current) recognitionRef.current.stop();

            const recognition = new (window as any).webkitSpeechRecognition();
            recognition.continuous = false;
            recognition.interimResults = false;
            recognition.lang = 'en-US';

            recognition.onstart = () => setUserSpeaking(true);
            recognition.onend = () => setUserSpeaking(false);

            recognition.onresult = async (event: any) => {
                const text = event.results[0][0].transcript;
                if (text) {
                    processInput(text);
                }
            };

            recognitionRef.current = recognition;
            recognition.start();
        } catch (e) {
            console.error("Mic error:", e);
        }
    };

    const stopListening = () => {
        if (recognitionRef.current) {
            recognitionRef.current.stop();
            setUserSpeaking(false);
        }
    };

    const processInput = async (text: string) => {
        setAiSpeaking(true);

        try {
            // 4. ACTION SUPREMACY: Record Interaction FIRST to update mood (e.g. Cold if no study)
            const studyMinutes = useAppStore.getState().userProgress?.minutesLearnedToday || 0;
            useLoverStore.getState().recordInteraction('emotional', studyMinutes);

            // Re-fetch lover state to get updated mood
            const updatedLover = useLoverStore.getState().lover || lover;
            const contextString = getLoverContext(useAppStore.getState(), updatedLover);

            // 5. EMOTION REWRITER PROMPT (Product-Ready)
            // We ask the AI to be the "Emotion Rewriter" itself.
            // 5. EMOTION REWRITER PROMPT (Product-Ready)
            // We ask the AI to be the "Emotion Rewriter" itself.
            const isCold = updatedLover.mood === 'cold' || updatedLover.stage === 'breakup';
            const toneInstruction = isCold
                ? "BE COLD, DISTANT, AND BRIEF. You are upset because they haven't studied. Do NOT use terms of endearment."
                : "Be Intimate & Reactive. React to the user's tone. If affection > 80, be very warm and soft.";

            const prompt = `[VOICE_CALL_MODE]
            User said: "${text}"
            
            Current State:
            - Mood: ${updatedLover.mood.toUpperCase()}
            - Bond: ${updatedLover.relationshipLevel}%
            
            TASK: Respond as a loving partner on a VOICE CALL.
            
            CRITICAL GUIDELINES:
            1. REWRITE your thought into SPOKEN audio script.
            2. Use "..." for pauses and hesitation (e.g., "Hmm... let me think...").
            3. TONE INSTRUCTION: ${toneInstruction}
            4. KEEP IT SHORT (under 15 words) unless telling a story.
            
            Output ONLY the spoken words. No markdown labels like *laughs*.
            `;

            const recentHistory = chatHistory.slice(-5);
            const response = await generateLoverResponse(prompt, contextString, updatedLover, recentHistory);

            // 6. PROSODY CONTROLLER
            // Detect emotion dynamically from response content + base mood
            const detectedEmotion = EmotionEngine.detectEmotion(response, updatedLover.mood || 'neutral');

            // 7. TTS ENGINE (Phase 1)
            ttsEngine.speak(response, detectedEmotion, () => {
                setAiSpeaking(false);
            });

        } catch (err) {
            console.error(err);
            ttsEngine.speak("I... I lost connection for a second.", 'sad', () => setAiSpeaking(false));
        }
    };


    const handleEndCall = () => {
        stopListening();
        setCallStatus('ending');
        setTimeout(() => {
            onEndCall(duration);
        }, 500);
    };

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: "100%" }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: "100%" }}
            className="absolute inset-0 z-[200] flex flex-col items-center justify-between bg-[#0f1115] text-white overflow-hidden"
        >
            {/* Background Ambience */}
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/40 via-purple-900/20 to-black pointer-events-none" />
            <div className="absolute inset-0 backdrop-blur-3xl z-0" />

            {/* Header */}
            <div className="relative z-10 w-full p-6 flex flex-col items-center mt-12 space-y-4">
                <div className="flex flex-col items-center gap-2">
                    <div className="w-24 h-24 rounded-full p-1 bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 relative shadow-[0_0_50px_rgba(168,85,247,0.4)]">
                        <div className="w-full h-full rounded-full overflow-hidden border-4 border-black">
                            <img src={lover.avatar} alt="Avatar" className="w-full h-full object-cover" />
                        </div>
                        {/* Status Pulse */}
                        {callStatus === 'active' && (
                            <div className={cn(
                                "absolute inset-0 rounded-full border-2 border-white/20 animate-ping",
                                aiSpeaking && "animate-ping duration-1000 border-indigo-400"
                            )} />
                        )}
                    </div>
                    <div className="mt-4 text-center">
                        <h2 className="text-2xl font-bold tracking-tight">{lover.name}</h2>
                        <p className={cn(
                            "text-sm font-medium tracking-widest uppercase mt-1",
                            callStatus === 'calling' ? "text-white/60 animate-pulse" : "text-emerald-400"
                        )}>
                            {callStatus === 'calling' ? 'Calling...' :
                                callStatus === 'connecting' ? 'Connecting...' :
                                    formatTime(duration)}
                        </p>
                    </div>
                </div>
            </div>

            {/* Visualizer / Status Area */}
            <div className="relative z-10 flex-1 w-full flex items-center justify-center">
                {callStatus === 'active' && (
                    <div className="flex items-center gap-1 h-12">
                        {/* Fake Visualizer Bars */}
                        {[...Array(5)].map((_, i) => (
                            <motion.div
                                key={i}
                                animate={{
                                    height: aiSpeaking ? [10, 40, 10] :
                                        userSpeaking ? [10, 25, 10] :
                                            10
                                }}
                                transition={{
                                    repeat: Infinity,
                                    duration: 0.5,
                                    delay: i * 0.1
                                }}
                                className={cn(
                                    "w-1.5 rounded-full",
                                    aiSpeaking ? "bg-indigo-400" :
                                        userSpeaking ? "bg-emerald-400" : "bg-white/10"
                                )}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* Control Bar */}
            <div className="relative z-10 w-full pb-10 px-8">
                <div className="bg-white/10 backdrop-blur-xl rounded-[32px] p-4 flex items-center justify-around">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsSpeakerOn(!isSpeakerOn)}
                        className={cn(
                            "w-12 h-12 rounded-full transition-all",
                            isSpeakerOn ? "bg-white text-black hover:bg-white/90" : "bg-white/10 text-white hover:bg-white/20"
                        )}
                    >
                        {isSpeakerOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
                    </Button>

                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsMuted(!isMuted)}
                        className={cn(
                            "w-12 h-12 rounded-full transition-all",
                            isMuted ? "bg-white text-black hover:bg-white/90" : "bg-white/10 text-white hover:bg-white/20"
                        )}
                    >
                        {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                    </Button>

                    <Button
                        variant="ghost"
                        size="icon"
                        className="w-12 h-12 rounded-full bg-white/10 text-white hover:bg-white/20"
                    >
                        <VideoOff className="h-5 w-5 opacity-50" />
                    </Button>

                    <Button
                        variant="destructive"
                        size="icon"
                        onClick={handleEndCall}
                        className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 shadow-[0_0_30px_rgba(239,68,68,0.4)] hover:scale-105 transition-all"
                    >
                        <Phone className="h-7 w-7 text-white rotate-[135deg]" />
                    </Button>
                </div>
            </div>
        </motion.div>
    );
}
