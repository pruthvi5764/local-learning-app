import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
    Send,
    Loader2,
    Bot,
    User,
    Sparkles,
    BrainCircuit,
    Zap,
    Radio
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { generateWithFallback } from '@/lib/ai-service';
import type { LearnerProfile, VideoTranscript } from '@/types';
import { MarkdownRenderer } from './MarkdownRenderer';
import { cn } from '@/lib/utils';

interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
}

interface VideoDoubtSolverProps {
    videoTranscript: VideoTranscript | null;
    learnerProfile: LearnerProfile;
    topicTitle: string;
    videoTitle: string;
    theme?: 'light' | 'sepia' | 'dark';
}

// Builds the system-level context prompt injected into every message
function buildSystemContext(
    transcript: VideoTranscript | null,
    topicTitle: string,
    videoTitle: string,
    level: string,
    style: string
): string {
    const transcriptBlock = transcript?.text
        ? `\n\nVIDEO TRANSCRIPT (source of truth — ground your answers in this):\n"""\n${transcript.text.slice(0, 6000)}\n"""`
        : '\n\n(No transcript available — answer from general knowledge.)';

    return `You are an expert AI tutor embedded in a video lesson. The student is watching "${videoTitle}" about "${topicTitle}".
Student level: ${level} | Learning style: ${style}.
${transcriptBlock}

RULES:
- Answer ONLY based on the transcript above when possible.
- Quote the exact moment/section if relevant.
- Be concise and direct — no filler phrases.
- Use markdown: **bold**, \`code\`, bullet lists.
- Never say "I don't know" — reason from what IS in the transcript.`;
}

export const VideoDoubtSolver = ({
    videoTranscript,
    learnerProfile,
    topicTitle,
    videoTitle,
    theme = 'dark'
}: VideoDoubtSolverProps) => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    // Initial greeting with transcript awareness indicator
    useEffect(() => {
        if (messages.length === 0) {
            const hasTranscript = !!videoTranscript?.text;
            setMessages([{
                id: 'greeting',
                role: 'assistant',
                content: hasTranscript
                    ? `I've read the full transcript of **"${videoTitle}"**. Ask me anything — I'll answer from the actual video content.`
                    : `I'm your AI assistant for **"${videoTitle}"**. I'll do my best — note that the transcript isn't loaded yet, so answers will be from general knowledge.`
            }]);
        }
    }, [videoTitle, messages.length, videoTranscript]);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, isLoading]);

    const handleSendMessage = async () => {
        if (!input.trim() || isLoading) return;

        const userMessage: Message = {
            id: Date.now().toString(),
            role: 'user',
            content: input.trim()
        };

        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        try {
            // Build the full conversation as a prompt — works with ANY provider (Groq/Gemini/OpenAI)
            const systemCtx = buildSystemContext(
                videoTranscript,
                topicTitle,
                videoTitle,
                learnerProfile.level,
                learnerProfile.learningStyle || 'visual'
            );

            // Only keep last 6 exchanges to stay within context window
            const recentMsgs = messages.slice(-6);
            const conversationHistory = recentMsgs
                .map(m => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.content}`)
                .join('\n');

            const fullPrompt = `${systemCtx}

CONVERSATION SO FAR:
${conversationHistory}

Student: ${userMessage.content}

Tutor:`;

            const response = await generateWithFallback(fullPrompt, {
                provider: 'groq',
                model: 'llama-3.3-70b-versatile',
            });

            setMessages(prev => [...prev, {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: response
            }]);
        } catch (error: any) {
            setMessages(prev => [...prev, {
                id: 'error',
                role: 'assistant',
                content: `⚠️ ${error?.message?.includes('Groq') || error?.message?.includes('API')
                    ? 'No AI provider found. Go to **Settings → AI Setup** and add a Groq API key (free at groq.com).'
                    : 'Something went wrong. Try again.'}`
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    const hasTranscript = !!videoTranscript?.text;

    return (
        <div className="flex flex-col h-full bg-black/40 rounded-2xl overflow-hidden border border-white/5 shadow-2xl">

            {/* Chat Area */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar scroll-smooth">
                <AnimatePresence initial={false}>
                    {messages.map((msg) => (
                        <motion.div
                            key={msg.id}
                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            className={cn(
                                "flex gap-3 max-w-[92%]",
                                msg.role === 'user' ? "ml-auto flex-row-reverse" : ""
                            )}
                        >
                            <div className={cn(
                                "h-8 w-8 rounded-xl shrink-0 flex items-center justify-center border",
                                msg.role === 'assistant'
                                    ? "bg-cyan-500/10 border-cyan-500/20 text-cyan-400"
                                    : "bg-indigo-500/10 border-indigo-500/20 text-indigo-400"
                            )}>
                                {msg.role === 'assistant' ? <Bot className="h-4 w-4" /> : <User className="h-4 w-4" />}
                            </div>

                            <div className={cn(
                                "p-3 rounded-2xl text-sm leading-relaxed",
                                msg.role === 'assistant'
                                    ? "bg-white/5 text-slate-200 rounded-tl-none border border-white/5"
                                    : "bg-indigo-600 text-white rounded-tr-none shadow-lg shadow-indigo-600/20"
                            )}>
                                {msg.role === 'assistant'
                                    ? <MarkdownRenderer content={msg.content} theme={theme} />
                                    : msg.content
                                }
                            </div>
                        </motion.div>
                    ))}

                    {isLoading && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex gap-3"
                        >
                            <div className="h-8 w-8 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
                                <Loader2 className="h-4 w-4 animate-spin" />
                            </div>
                            <div className="p-3 bg-white/5 border border-white/5 rounded-2xl rounded-tl-none flex items-center gap-2">
                                <div className="w-1 h-3 bg-cyan-400/50 rounded-full animate-bounce [animation-delay:-0.3s]" />
                                <div className="w-1 h-3 bg-cyan-400/50 rounded-full animate-bounce [animation-delay:-0.15s]" />
                                <div className="w-1 h-3 bg-cyan-400/50 rounded-full animate-bounce" />
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Quick-ask chips - Moved down to bottom per user request */}
            {messages.length === 1 && (
                <div className="px-4 pb-3 flex flex-wrap gap-2">
                    {['Summarize this video', 'What are the key concepts?', 'Give me a quiz question'].map(q => (
                        <button
                            key={q}
                            onClick={() => { setInput(q); }}
                            className="px-3 py-1 text-[10px] rounded-full bg-white/5 border border-white/10 text-slate-400 hover:text-cyan-300 hover:border-cyan-500/30 transition-all font-medium"
                        >
                            {q}
                        </button>
                    ))}
                </div>
            )}

            {/* Input Area */}
            <div className="p-4 border-t border-white/5 bg-black/60 backdrop-blur-md">
                <div className="relative group">
                    <Textarea
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSendMessage();
                            }
                        }}
                        placeholder="Ask anything about this video..."
                        className="min-h-[60px] max-h-[120px] w-full bg-white/5 border-white/10 rounded-xl pr-12 text-sm focus:ring-cyan-500/30 focus:border-cyan-500/50 resize-none transition-all placeholder:text-slate-600 custom-scrollbar"
                    />
                    <Button
                        size="icon"
                        onClick={handleSendMessage}
                        disabled={!input.trim() || isLoading}
                        className={cn(
                            "absolute right-2 bottom-2 h-8 w-8 rounded-lg transition-all",
                            input.trim() ? "bg-cyan-600 hover:bg-cyan-500 text-white" : "bg-white/5 text-slate-600"
                        )}
                    >
                        <Send className="h-4 w-4" />
                    </Button>
                </div>
                <div className="mt-2 flex items-center justify-between px-1">
                    <div className="flex items-center gap-1 opacity-50">
                        <BrainCircuit className="h-3 w-3 text-cyan-400" />
                        <span className="text-[9px] font-mono text-cyan-200 uppercase tracking-tighter">
                            Groq · Llama-3.3-70b
                        </span>
                    </div>
                    <span className="text-[9px] text-slate-500 italic">Enter to send</span>
                </div>
            </div>
        </div>
    );
};
