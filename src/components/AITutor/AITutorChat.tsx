import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    MessageSquare,
    Send,
    Mic,
    Image as ImageIcon,
    ThumbsUp,
    ThumbsDown,
    X,
    Minimize2,
    Heart,
    Brain,
    Sparkles,
    Trash2,
    Zap,
    Mail as MailIcon,
    Phone,
    MoreVertical
} from 'lucide-react';
import { LetterView } from './LetterView';
import { useTutorStore } from '@/store/useTutorStore';
import { useAppStore } from '@/store/useAppStore';
import { useLoverStore } from '@/store/useLoverStore';
import { teachConcept, resolveDoubt, continueTeaching } from '@/lib/ai-tutor-service';
import { generateLoverResponse, getLoverContext } from '@/lib/lover-service';
import { LoverOnboarding } from './LoverOnboarding';
import { voiceService } from '@/lib/voice-service';
import type { TutorContext } from '@/lib/ai-tutor-service';
import ReactMarkdown from "react-markdown";

const Markdown = ReactMarkdown as any;

interface AITutorChatProps {
    examId?: string;
    topic?: string;
    context?: TutorContext;
    minimized?: boolean;
    initialMode?: 'tutor' | 'lover';
    onClose?: () => void;
}

export function AITutorChat({
    examId,
    context,
    topic,
    minimized: initialMinimized = false,
    initialMode = 'tutor',
    onClose
}: AITutorChatProps) {
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [minimized, setMinimized] = useState(initialMinimized);
    const [isLoverMode, setIsLoverMode] = useState(initialMode === 'lover');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const {
        conversations,
        activeConversationId,
        createConversation,
        addMessage,
        setActiveConversation,
        markMessageHelpful,
        deleteConversation,
        getActiveConversation
    } = useTutorStore();

    const { userProgress } = useAppStore();
    const { lover, getStageDescription, updateRelationship } = useLoverStore();
    const [showOnboarding, setShowOnboarding] = useState(false);
    const [selectedLetter, setSelectedLetter] = useState<any>(null);
    const [showMailbox, setShowMailbox] = useState(false);

    const activeConversation = getActiveConversation();

    // Check relationship status on mount
    useEffect(() => {
        // Run the "Master Algorithm" on mount to update stats based on today
        // REMOVED 'lover' from dependency array to prevent infinite loop (updateRelationship updates lover -> triggers effect -> loop)
        updateRelationship(userProgress.minutesLearnedToday || 0, false);
    }, [userProgress.minutesLearnedToday]);

    useEffect(() => {
        if (!activeConversationId) {
            const id = createConversation(examId, topic);
            setActiveConversation(id);
            addMessage(id, {
                role: 'tutor',
                content: `Hi! I'm your AI tutor. I'm here to help you learn and understand concepts. Feel free to ask me anything about ${topic || 'your exam preparation'}!`,
                type: 'text'
            });
        }
    }, []);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [activeConversation?.messages]);

    const handleToggleMode = () => {
        if (!lover && !isLoverMode) {
            setShowOnboarding(true);
        }
        setIsLoverMode(!isLoverMode);
    };

    const handleSend = async () => {
        if (!input.trim() || !activeConversationId || isLoading) return;

        const userMessage = input.trim();
        setInput('');

        addMessage(activeConversationId, {
            role: 'student',
            content: userMessage,
            type: 'text'
        });

        setIsLoading(true);

        try {
            let response: string;

            if (isLoverMode && lover) {
                const history = activeConversation?.messages.map(m => ({
                    role: m.role,
                    content: m.content
                })) || [];

                const contextString = getLoverContext(useAppStore.getState(), lover);
                const rawResponse = await generateLoverResponse(
                    userMessage,
                    contextString,
                    lover,
                    history
                );

                let isTTS = false;
                response = rawResponse;
                if (rawResponse.includes('[VOICE]')) {
                    response = rawResponse.replace('[VOICE]', '').trim();
                    isTTS = true;
                }

                if (isTTS) {
                    voiceService.speak(response);
                }
            } else {
                if (context && activeConversation) {
                    response = await continueTeaching(
                        topic || 'general',
                        userMessage,
                        { ...context, companionContext: lover ? `${lover.name} (Stage: ${lover.stage}, Mood: ${lover.mood})` : undefined },
                        activeConversation.messages.map(m => ({
                            type: m.role === 'student' ? 'answer' : 'question',
                            content: m.content,
                            timestamp: m.timestamp
                        }))
                    );
                } else {
                    const resolution = await resolveDoubt(
                        userMessage,
                        {
                            ...(context || {
                                examId: examId || '',
                                recentConcepts: [],
                                strugglingAreas: [],
                                studentLevel: 'intermediate',
                                currentTopic: topic
                            }),
                            companionContext: lover ? `${lover.name} (Stage: ${lover.stage}, Mood: ${lover.mood})` : undefined
                        }
                    );
                    response = resolution.explanation;
                }
            }

            addMessage(activeConversationId, {
                role: 'tutor',
                content: response,
                type: 'text'
            });
        } catch (error) {
            console.error('Failed to get AI response:', error);
            addMessage(activeConversationId, {
                role: 'tutor',
                content: "I'm sorry, I'm having trouble processing that. Could you try rephrasing your question?",
                type: 'text'
            });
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

    const handleClearChat = () => {
        if (activeConversationId && confirm('Clear this conversation?')) {
            deleteConversation(activeConversationId);
            const newId = createConversation(examId, topic);
            setActiveConversation(newId);
        }
    };

    if (showOnboarding) {
        return <LoverOnboarding onComplete={() => setShowOnboarding(false)} />;
    }

    if (minimized) {
        return (
            <motion.div
                initial={{ scale: 0, rotate: -20 }}
                animate={{ scale: 1, rotate: 0 }}
                className="fixed bottom-6 right-6 z-50"
            >
                <div className="relative">
                    <span className="absolute -inset-1 rounded-full bg-gradient-to-tr from-rose-500 to-indigo-500 opacity-75 blur animate-pulse" />
                    <Button
                        onClick={() => setMinimized(false)}
                        className={`relative rounded-full w-16 h-16 shadow-2xl transition-all duration-500 border-2 border-white/20 ${isLoverMode
                            ? 'bg-gradient-to-br from-rose-600 to-rose-900 hover:from-rose-500 hover:to-rose-800'
                            : 'bg-gradient-to-br from-indigo-600 to-purple-900 hover:from-indigo-500 hover:to-purple-800'
                            }`}
                    >
                        {isLoverMode ? <Heart className="h-7 w-7 fill-white animate-pulse" /> : <Brain className="h-7 w-7 text-indigo-100" />}
                    </Button>
                </div>
            </motion.div>
        );
    }

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0, y: 50, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 50, scale: 0.95 }}
                className={`fixed bottom-6 right-6 w-[420px] h-[700px] flex flex-col z-50 overflow-hidden rounded-[2rem] border border-white/10 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)] backdrop-blur-3xl transition-all duration-700
                    ${isLoverMode
                        ? 'bg-gradient-to-b from-rose-950/80 via-slate-950/90 to-slate-950/95 shadow-rose-900/20'
                        : 'bg-gradient-to-b from-indigo-950/80 via-slate-950/90 to-slate-950/95 shadow-indigo-900/20'
                    }`}
            >
                {/* Background Atmosphere */}
                <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
                    <div className={`absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b ${isLoverMode ? 'from-rose-500/10' : 'from-indigo-500/10'} to-transparent`} />
                    <div className={`absolute -top-20 -right-20 w-60 h-60 rounded-full blur-[80px] ${isLoverMode ? 'bg-rose-500/20' : 'bg-indigo-500/20'}`} />
                    <div className={`absolute top-1/2 -left-20 w-40 h-40 rounded-full blur-[60px] ${isLoverMode ? 'bg-purple-500/10' : 'bg-blue-500/10'}`} />

                    {/* Floating Particles (CSS Animation) */}
                    {isLoverMode && (
                        <>
                            {/* Add particles here if simpler CSS needed later */}
                        </>
                    )}
                </div>

                {/* Header */}
                <div className="relative z-10 flex items-center justify-between px-6 py-5 border-b border-white/5 bg-white/5 backdrop-blur-md">
                    <div className="flex items-center gap-4">
                        <div className="relative">
                            <div className={`absolute inset-0 rounded-full blur-md opacity-60 ${isLoverMode ? 'bg-rose-500' : 'bg-indigo-500'}`} />
                            <div className={`relative p-2.5 rounded-full border border-white/10 ${isLoverMode ? 'bg-rose-500/20' : 'bg-indigo-500/20'}`}>
                                {isLoverMode ? <Heart className="h-5 w-5 text-rose-200 fill-rose-500/20" /> : <Brain className="h-5 w-5 text-indigo-200" />}
                            </div>
                            {/* Online Status */}
                            <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-slate-950 rounded-full shadow-[0_0_8px_rgba(34,197,94,0.6)]" />
                        </div>

                        <div>
                            <h3 className="font-bold text-lg text-white tracking-tight flex items-center gap-2">
                                {isLoverMode ? lover?.name || 'Companion' : 'AI Tutor'}
                                {isLoverMode && lover?.stage === 'breakup' && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-rose-950 text-rose-500 border border-rose-900">Broken</span>}
                            </h3>
                            <div className="flex items-center gap-2 text-xs text-white/40">
                                {isLoverMode && lover ? (
                                    <>
                                        <span className="capitalize">{lover.mood || 'Neutral'}</span>
                                        <span className="w-1 h-1 rounded-full bg-white/20" />
                                        <span>Lev {lover.relationshipLevel}</span>
                                    </>
                                ) : (
                                    <span>{topic || 'Learning Assistant'}</span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-1">
                        {isLoverMode && (
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setShowMailbox(true)}
                                className={`rounded-full w-9 h-9 text-rose-200/70 hover:bg-white/10 hover:text-rose-100 ${lover?.mailbox?.some(l => !l.opened) ? "animate-pulse" : ""}`}
                            >
                                <MailIcon className="h-5 w-5" />
                            </Button>
                        )}
                        <Button variant="ghost" size="icon" onClick={handleToggleMode} className="rounded-full w-9 h-9 text-white/50 hover:bg-white/10 hover:text-white transition-all">
                            {isLoverMode ? <Brain className="w-5 h-5" /> : <Heart className="w-5 h-5 text-rose-400" />}
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setMinimized(true)} className="rounded-full w-9 h-9 text-white/50 hover:bg-white/10 hover:text-white transition-all">
                            <X className="w-5 h-5" />
                        </Button>
                    </div>
                </div>

                {/* Messages Area */}
                <div className="relative z-10 flex-1 overflow-y-auto px-5 py-6 space-y-6 custom-scrollbar scroll-smooth">
                    {/* Breakup Banner */}
                    {isLoverMode && lover?.stage === 'breakup' && (
                        <div className="mx-4 p-4 rounded-xl bg-gradient-to-r from-red-950/40 to-slate-950/40 border border-red-500/10 text-center backdrop-blur-sm">
                            <p className="text-sm text-red-200/60 italic">"The distance between us feels infinite..."</p>
                        </div>
                    )}

                    {activeConversation?.messages.map((message, idx) => (
                        <motion.div
                            key={message.id}
                            initial={{ opacity: 0, y: 20, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ duration: 0.3, delay: idx * 0.05 }}
                            className={`flex ${message.role === 'student' ? 'justify-end' : 'justify-start'}`}
                        >
                            <div className={`relative max-w-[85%] rounded-2xl p-4 shadow-lg text-[15px] leading-relaxed tracking-wide group
                                ${message.role === 'student'
                                    ? (isLoverMode
                                        ? 'bg-gradient-to-br from-rose-600 to-pink-600 text-white rounded-br-none shadow-rose-900/20 shadow-lg'
                                        : 'bg-gradient-to-br from-indigo-600 to-blue-600 text-white rounded-br-none shadow-blue-900/20 shadow-lg')
                                    : 'bg-white/10 border border-white/5 text-slate-100 rounded-bl-none backdrop-blur-sm'
                                }`}
                            >
                                <div className="prose prose-invert prose-p:my-0 prose-pre:my-2 max-w-none">
                                    <ReactMarkdown>{message.content}</ReactMarkdown>
                                </div>
                                <span className="text-[10px] opacity-40 mt-1 block text-right font-medium tracking-wider">
                                    {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                            </div>
                        </motion.div>
                    ))}

                    {/* Typing Indicator */}
                    {isLoading && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="flex justify-start"
                        >
                            <div className="bg-white/5 border border-white/5 rounded-2xl rounded-bl-none px-4 py-3 backdrop-blur-md">
                                <div className="flex gap-1.5 items-center h-full">
                                    <div className={`w-1.5 h-1.5 rounded-full animate-bounce ${isLoverMode ? 'bg-rose-400' : 'bg-indigo-400'}`} style={{ animationDuration: '0.6s', animationDelay: '0s' }} />
                                    <div className={`w-1.5 h-1.5 rounded-full animate-bounce ${isLoverMode ? 'bg-rose-400' : 'bg-indigo-400'}`} style={{ animationDuration: '0.6s', animationDelay: '0.2s' }} />
                                    <div className={`w-1.5 h-1.5 rounded-full animate-bounce ${isLoverMode ? 'bg-rose-400' : 'bg-indigo-400'}`} style={{ animationDuration: '0.6s', animationDelay: '0.4s' }} />
                                </div>
                            </div>
                        </motion.div>
                    )}
                    <div ref={messagesEndRef} className="h-4" />
                </div>

                {/* Floating Input Area */}
                <div className="relative z-20 px-4 pb-5 pt-2">
                    <div className={`relative flex items-center gap-2 p-1.5 rounded-[1.5rem] border backdrop-blur-xl shadow-2xl transition-colors duration-500
                        ${isLoverMode
                            ? 'bg-slate-950/60 border-rose-500/20 focus-within:border-rose-500/50 focus-within:bg-slate-950/80 shadow-rose-900/10'
                            : 'bg-slate-950/60 border-indigo-500/20 focus-within:border-indigo-500/50 focus-within:bg-slate-950/80 shadow-indigo-900/10'
                        }`}
                    >
                        <Button
                            variant="ghost"
                            size="icon"
                            className="rounded-full w-10 h-10 text-white/40 hover:text-white hover:bg-white/10 shrink-0"
                        >
                            <Sparkles className="h-5 w-5" />
                        </Button>

                        <Input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyPress={handleKeyPress}
                            placeholder={isLoverMode ? "Type a message..." : "Ask your tutor"}
                            className="flex-1 bg-transparent border-0 focus-visible:ring-0 text-white placeholder:text-white/30 h-10 px-2"
                            disabled={isLoading}
                        />

                        <Button
                            onClick={handleSend}
                            disabled={!input.trim() || isLoading}
                            className={`rounded-full w-10 h-10 transition-all duration-300 shadow-lg shrink-0 ${input.trim()
                                ? (isLoverMode ? 'bg-rose-600 hover:bg-rose-500 hover:scale-110' : 'bg-indigo-600 hover:bg-indigo-500 hover:scale-110')
                                : 'bg-white/5 text-white/20'
                                }`}
                        >
                            {isLoverMode ? <Heart className={`h-5 w-5 ${input.trim() ? "fill-white" : ""}`} /> : <Send className="h-5 w-5" />}
                        </Button>
                    </div>
                </div>

                {/* Onboarding Overlay */}
                {showOnboarding && (
                    <div className="absolute inset-0 z-[60] bg-slate-950">
                        <LoverOnboarding onComplete={() => setShowOnboarding(false)} />
                    </div>
                )}

                {/* Letter View Overlay */}
                <AnimatePresence>
                    {selectedLetter && (
                        <div className="absolute inset-0 z-[70] backdrop-blur-md bg-slate-950/50 flex items-center justify-center p-4">
                            <LetterView
                                letter={selectedLetter}
                                companionName={lover?.name || "Your Companion"}
                                onClose={() => setSelectedLetter(null)}
                            />
                        </div>
                    )}
                </AnimatePresence>

                {/* Mailbox Drawer */}
                <AnimatePresence>
                    {showMailbox && isLoverMode && lover && (
                        <motion.div
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            transition={{ type: "spring", damping: 25, stiffness: 200 }}
                            className="absolute inset-y-0 right-0 w-80 bg-slate-950/95 border-l border-white/10 shadow-2xl z-[65] flex flex-col backdrop-blur-xl"
                        >
                            <div className="p-5 border-b border-white/10 bg-gradient-to-r from-rose-950/20 to-transparent">
                                <h3 className="text-xl font-light text-rose-100 flex items-center gap-3">
                                    <MailIcon className="h-5 w-5" /> Mailbox
                                </h3>
                            </div>

                            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                                {lover.mailbox?.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center h-full text-white/30 space-y-4">
                                        <MailIcon className="w-12 h-12 opacity-20" />
                                        <p className="text-sm font-light">No letters yet...</p>
                                    </div>
                                ) : (
                                    [...(lover.mailbox || [])].reverse().map((letter, i) => (
                                        <motion.div
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: i * 0.05 }}
                                            key={letter.id}
                                            onClick={() => setSelectedLetter(letter)}
                                            className={`group p-4 rounded-xl border cursor-pointer transition-all duration-300 relative overflow-hidden
                                                ${letter.opened
                                                    ? 'bg-white/5 border-white/5 hover:bg-white/10'
                                                    : 'bg-rose-500/10 border-rose-500/30 hover:bg-rose-500/20 hover:border-rose-500/50'
                                                }`}
                                        >
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-[10px] font-mono text-white/40 uppercase tracking-widest">{new Date(letter.date).toLocaleDateString()}</span>
                                                {!letter.opened && <span className="w-2 h-2 bg-rose-500 rounded-full shadow-[0_0_8px_rgba(244,63,94,0.8)] animate-pulse" />}
                                            </div>
                                            <p className="font-medium text-rose-100 mb-1">{letter.type.charAt(0).toUpperCase() + letter.type.slice(1)} Letter</p>
                                            <p className="text-xs text-white/50 line-clamp-2 leading-relaxed">{letter.content}</p>
                                        </motion.div>
                                    ))
                                )}
                            </div>
                            <div className="p-4 border-t border-white/10">
                                <Button variant="outline" className="w-full border-white/10 hover:bg-white/5 text-white/60" onClick={() => setShowMailbox(false)}>
                                    Close Mailbox
                                </Button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>
        </AnimatePresence>
    );
}
