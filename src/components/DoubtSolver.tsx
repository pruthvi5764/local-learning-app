import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Send, Mic, StopCircle, X } from "lucide-react";
import ReactMarkdown from "react-markdown";

interface Message {
    role: "user" | "ai";
    content: string;
}

interface DoubtSolverProps {
    topicTitle: string;
    contextContent: any;
    personalNotes?: string;
    codeContext?: string;
    topicId?: string;
    subTopicId?: string;
    initialQuestion?: string | null;
    onClose?: () => void;
}

export function DoubtSolver({ topicTitle, contextContent, personalNotes, codeContext, initialQuestion, onClose }: DoubtSolverProps) {
    const [messages, setMessages] = useState<Message[]>([
        { role: "ai", content: `Hi! I'm your AI Teacher. Ask me anything about **${topicTitle}**!` }
    ]);
    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const recognitionRef = useRef<any>(null);

    // Effect to handle initial question
    useEffect(() => {
        if (initialQuestion) {
            handleSend(initialQuestion);
        }
        return () => {
            window.speechSynthesis.cancel();
        };
    }, [initialQuestion]);

    const speakText = (text: string) => {
        window.speechSynthesis.cancel();
        // Clean text for speech (remove heavy markdown chars for smoother reading)
        const cleanText = text
            .replace(/[*#_`\[\]]/g, '')
            .replace(/\[(.*?)\]\(.*?\)/g, '$1') // links
            .replace(/```[\s\S]*?```/g, 'Code snippet.')
            .replace(/\n/g, '. ');

        const utterance = new SpeechSynthesisUtterance(cleanText);
        // Try to find a good voice
        const voices = window.speechSynthesis.getVoices();
        const preferredVoice = voices.find(v => v.name.includes("Google") || v.name.includes("Premium"));
        if (preferredVoice) utterance.voice = preferredVoice;

        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);

        window.speechSynthesis.speak(utterance);
    };

    const startListening = () => {
        if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
            alert("Voice input not supported in this browser.");
            return;
        }

        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = false;
        recognitionRef.current.interimResults = false;
        recognitionRef.current.lang = 'en-US';

        recognitionRef.current.onstart = () => setIsListening(true);

        recognitionRef.current.onresult = (event: any) => {
            const transcript = event.results[0][0].transcript;
            setInput(transcript);
            handleSend(transcript); // Auto-send on voice completion
        };

        recognitionRef.current.onerror = (event: any) => {
            console.error(event.error);
            setIsListening(false);
        };

        recognitionRef.current.onend = () => setIsListening(false);

        recognitionRef.current.start();
    };

    const stopSpeaking = () => {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
    };

    // We'll lazy import the service to avoid circular deps if any
    const handleSend = async (question?: string) => {
        const textToSend = question || input;
        if (!textToSend.trim()) return;

        if (!question) setInput(""); // Only clear input if typed manually

        setMessages(prev => [...prev, { role: "user", content: textToSend }]);
        setIsLoading(true);

        try {
            // Dynamic import or passed prop would be cleaner, but direct import fits this app structure
            const { resolveDoubt } = await import("@/lib/ai-service");
            const answer = await resolveDoubt(topicTitle, contextContent, textToSend, personalNotes, codeContext);

            setMessages(prev => [...prev, { role: "ai", content: answer }]);
            speakText(answer); // Auto-speak the answer

        } catch (error) {
            const errorMsg = "Sorry, I couldn't connect to the teacher right now.";
            setMessages(prev => [...prev, { role: "ai", content: errorMsg }]);
            speakText(errorMsg);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col h-full w-full bg-black/60 backdrop-blur-xl border border-cyan-500/20 rounded-2xl overflow-hidden shadow-[0_0_40px_rgba(6,182,212,0.1)]">
            {/* HUD Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-cyan-500/20 bg-cyan-950/10">
                <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_10px_#22d3ee]" />
                    <span className="text-[10px] font-mono font-bold text-cyan-300 uppercase tracking-[0.2em] drop-shadow-md">AI_TEACHER.SYS /// ONLINE</span>
                </div>
                <div className="flex items-center gap-2">
                    {isSpeaking && (
                        <Button variant="ghost" size="sm" onClick={stopSpeaking} className="h-6 gap-1 text-red-400 hover:text-red-300 hover:bg-red-900/20 font-mono text-xs">
                            <StopCircle className="h-3 w-3" /> TERMINATE_AUDIO
                        </Button>
                    )}
                </div>
                {onClose && (
                    <Button variant="ghost" size="icon" onClick={onClose} className="h-6 w-6 text-cyan-500/50 hover:text-cyan-400 hover:bg-cyan-500/10 rounded-full">
                        <X className="h-4 w-4" />
                    </Button>
                )}
            </div>

            <ScrollArea className="flex-1 p-4">
                <div className="space-y-6 pb-4">
                    {messages.map((m, i) => (
                        <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div
                                className={`max-w-[85%] px-4 py-3 backdrop-blur-md border ${m.role === 'user'
                                    ? 'bg-cyan-500/10 border-cyan-500/50 text-cyan-50 rounded-2xl rounded-tr-sm shadow-[0_0_15px_rgba(6,182,212,0.1)]'
                                    : 'bg-slate-900/60 border-white/10 text-slate-200 rounded-2xl rounded-tl-sm'
                                    }`}
                            >
                                <div className="prose prose-sm prose-invert max-w-none break-words leading-relaxed text-[13px] md:text-sm font-sans">
                                    <ReactMarkdown
                                        components={{
                                            p: ({ node, ...props }) => <p className="mb-2 last:mb-0" {...props} />,
                                            a: ({ node, ...props }) => <a className="text-cyan-400 hover:text-cyan-300 hover:underline decoration-cyan-500/30" {...props} />,
                                            code: ({ node, className, children, ...props }: any) => {
                                                const match = /language-(\w+)/.exec(className || "");
                                                const isInline = !match && !String(children).includes('\n');
                                                return isInline ? (
                                                    <code className="bg-cyan-900/30 px-1.5 py-0.5 rounded text-[11px] font-mono text-cyan-200 border border-cyan-500/20" {...props}>
                                                        {children}
                                                    </code>
                                                ) : (
                                                    <div className="rounded-lg overflow-hidden my-2 border border-cyan-500/20 bg-black/80">
                                                        <div className="overflow-x-auto p-3 text-xs font-mono scrollbar-thin scrollbar-thumb-cyan-700/50 text-cyan-100/90">
                                                            {children}
                                                        </div>
                                                    </div>
                                                );
                                            }
                                        }}
                                    >
                                        {m.content}
                                    </ReactMarkdown>
                                </div>
                            </div>
                        </div>
                    ))}
                    {isLoading && (
                        <div className="flex justify-start">
                            <div className="bg-cyan-900/10 border border-cyan-500/20 rounded-2xl rounded-tl-sm p-4 flex items-center gap-3">
                                <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
                                <span className="text-xs font-mono text-cyan-400/80 animate-pulse">PROCESSING_QUERY...</span>
                            </div>
                        </div>
                    )}
                </div>
            </ScrollArea>

            <div className="p-3 border-t border-cyan-500/20 bg-black/40 backdrop-blur-md gap-2 flex items-center">
                <Button
                    variant="outline"
                    size="icon"
                    className={`h-10 w-10 rounded-full border-cyan-500/30 transition-all duration-300 ${isListening ? 'bg-red-500/20 text-red-500 border-red-500/50 animate-pulse shadow-[0_0_20px_rgba(239,68,68,0.4)]' : 'bg-cyan-950/20 text-cyan-400 hover:text-cyan-200 hover:bg-cyan-900/40 hover:border-cyan-400/50'}`}
                    onClick={startListening}
                >
                    <Mic className="h-4 w-4" />
                </Button>

                <div className="flex-1 relative">
                    <Input
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        placeholder={isListening ? "LISTENING..." : "Enter command..."}
                        onKeyDown={e => e.key === 'Enter' && handleSend()}
                        className="w-full bg-black/40 border-cyan-500/20 text-cyan-50 placeholder:text-cyan-700/50 focus-visible:ring-1 focus-visible:ring-cyan-500/50 focus-visible:border-cyan-500/50 font-mono text-sm h-10 pl-4 pr-4"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent opacity-50" />
                </div>

                <Button
                    size="icon"
                    onClick={() => handleSend()}
                    disabled={isLoading || (!input.trim() && !isListening)}
                    className="bg-cyan-600 hover:bg-cyan-500 text-white rounded-full h-10 w-10 shadow-[0_0_15px_rgba(8,145,178,0.4)] border border-cyan-400/20"
                >
                    <Send className="w-4 h-4" />
                </Button>
            </div>
        </div>
    );
}
