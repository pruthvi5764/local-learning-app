
import { useState, useEffect, useRef } from "react";
import { Mic, MicOff, Send, X, Trash2, Code, GraduationCap, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAppStore } from "@/store/useAppStore";
import { voiceService } from "@/lib/voice-service";
import { generateWithFallback } from "@/lib/ai-service";
import { useNavigate } from "react-router-dom";
import { executeAppTool, getSystemPromptWithTools } from "@/lib/app-tools";
import type { ToolCall } from "@/lib/app-tools";

type MessageRole = "user" | "ai" | "system" | "tool";

interface Message {
    id: string;
    role: MessageRole;
    content: string; // Display text
    timestamp: number;
    actions?: Array<{ label: string; action: () => void }>;
    toolCall?: ToolCall;
}

interface VortexChatProps {
    onClose?: () => void;
    isMobile?: boolean; // To adjust styling if needed
}

export function VortexChat({ onClose, isMobile = false }: VortexChatProps) {
    const store = useAppStore();
    const { hasGreeted, setHasGreeted } = store;
    const navigate = useNavigate();

    // UI State
    const [isListening, setIsListening] = useState(false);
    const [isThinking, setIsThinking] = useState(false);
    const [inputText, setInputText] = useState("");
    // Use store history if available, else local (though we should sync)
    // We map store messages to local Message format if needed, but they are similar?
    // Store message: { role, content, timestamp }
    // Local message: { id, role, content, timestamp, actions?, toolCall? }

    // We need to sync types. For now, let's load initial messages from store
    const [messages, setMessages] = useState<Message[]>(() => {
        return store.vortexChatHistory.map(m => ({
            id: m.timestamp.toString() + Math.random(),
            role: m.role as MessageRole,
            content: m.content,
            timestamp: m.timestamp
        }));
    });

    const scrollRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // Initial Greeting
    useEffect(() => {
        if (store.vortexChatHistory.length === 0 && !hasGreeted && messages.length === 0) {
            setHasGreeted(true);
            addMessage("ai", "Hello! I'm Vortex, your intelligent assistant. I can help with navigation, course creation, mind maps, and more. Just ask!");
        } else if (messages.length === 0 && hasGreeted) {
            // If store has history but local state was empty (shouldn't happen with lazy init above, but just in case)
            // or if explicitly cleared
            // setMessages([{ id: 'sys-online', role: 'system', content: 'Vortex System Online', timestamp: Date.now() }]);
        }
    }, [hasGreeted, store.vortexChatHistory.length]);

    // Scroll to bottom
    useEffect(() => {
        const scrollToBottom = () => {
            if (scrollRef.current) {
                const scrollContainer = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]');
                if (scrollContainer) {
                    scrollContainer.scrollTop = scrollContainer.scrollHeight;
                } else {
                    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
                }
            }
        };

        // Use requestAnimationFrame to ensure the DOM has updated
        const frameId = requestAnimationFrame(scrollToBottom);
        return () => cancelAnimationFrame(frameId);
    }, [messages.length, isThinking]);

    // Voice Cleanup
    useEffect(() => {
        return () => {
            voiceService.disableContinuousListening();
            voiceService.stopListening();
        };
    }, []);

    // Voice Callbacks & Wake Word
    useEffect(() => {
        voiceService.setCallbacks({
            onTranscript: (transcript, isFinal) => {
                if (isFinal) {
                    const lower = transcript.toLowerCase();
                    if (lower.includes("vortex")) {
                        // Wake Word Detected
                        const command = transcript.replace(/vortex/gi, "").trim();
                        if (command) {
                            handleUserSubmit(command);
                        } else {
                            voiceService.speak("Yes?");
                        }
                    } else if (isListening) {
                        handleUserSubmit(transcript);
                    }
                }
            },
            onStateChange: (state) => {
                setIsListening(state === 'listening');
            }
        });
    }, [isListening]);

    const addMessage = (role: MessageRole, content: string, actions?: Message['actions'], toolCall?: ToolCall) => {
        const newMessage: Message = {
            id: Date.now().toString() + Math.random(),
            role,
            content,
            timestamp: Date.now(),
            actions,
            toolCall
        };

        setMessages(prev => [...prev, newMessage]);

        // Persist to Store (Global Memory)
        // Map local Message to store Message type
        if (role !== 'tool') { // Don't persist tool calls to global chat for now, keep it clean? Or maybe we should?
            // User requested "knowledge of previous chat", so we definitely need user/ai messages.
            store.addVortexMessage({
                role: role === 'ai' ? 'assistant' : role === 'user' ? 'user' : 'system',
                content,
                timestamp: newMessage.timestamp
            });
        }

        if (role === 'ai' && content) {
            voiceService.speak(content);
        }
    };

    const handleUserSubmit = async (text: string) => {
        if (!text.trim()) return;

        setInputText("");
        addMessage("user", text);
        setIsThinking(true);

        try {
            // 1. Construct Prompt with Tool Definitions
            const systemPrompt = getSystemPromptWithTools();

            // 2. Prepare Conversation History
            const history = messages
                .slice(-5)
                .map(m => `${m.role.toUpperCase()}: ${m.content}`)
                .join("\n");

            // 3. Gather Rich Context
            const now = new Date();
            const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

            // Map common routes to readable activity descriptions
            let activity = "Browsing app";
            const path = window.location.pathname;
            if (path.includes("/mindmap/editor")) activity = "Editing a Mind Map";
            else if (path.includes("/mindmap")) activity = "Viewing Mind Maps";
            else if (path.includes("/exam-corner")) activity = "In Exam Corner";
            else if (path.includes("/lesson")) activity = "Studying a Lesson";
            else if (path === "/") activity = "On Dashboard";

            const context = `
CURRENT SITUATION:
- Activity: ${activity} (${path})
- Active Topic: ${store.activeTopic || "None"}
- Active Category: ${store.activeCategory || "None"}

USER STATS:
- Level: ${store.userProgress.level} (XP: ${store.userProgress.xp})
- Streak: ${store.userProgress.streak} days
- Learning Today: ${store.userProgress.minutesLearnedToday} minutes
- Learning Today: ${store.userProgress.minutesLearnedToday} minutes

ENVIRONMENT:
- Local Time: ${timeString}
- Mobile Device: ${isMobile ? "Yes" : "No"}
`;

            const fullPrompt = `
${systemPrompt}

${context}

CONVERSATION HISTORY:
${history}

USER INPUT: "${text}"

Generate response (JSON for tool, Plain text for chat):
`;

            // 3. call LLM
            const response = await generateWithFallback(fullPrompt);

            // 4. Parse Response (Check for Tool Call JSON)
            try {
                // Attempt to find JSON object in response
                const jsonMatch = response.match(/\{[\s\S]*\}/);

                if (jsonMatch) {
                    const parsed = JSON.parse(jsonMatch[0]);

                    if (parsed.tool && parsed.args) {
                        // IT IS A TOOL CALL!
                        const toolCall: ToolCall = { name: parsed.tool, args: parsed.args };

                        // Notify user we are doing something
                        addMessage("ai", `Executing ${parsed.tool.replace('_', ' ')}...`, undefined, toolCall);

                        // Execute Tool
                        const result = await executeAppTool(toolCall, navigate, store);

                        // Report Result
                        addMessage("ai", result);

                    } else {
                        // Valid JSON but not our tool format? Treat as text.
                        addMessage("ai", response);
                    }
                } else {
                    // Plain Text Response
                    addMessage("ai", response);
                }

            } catch (jsonError) {
                // Not JSON, just regular chat
                addMessage("ai", response);
            }

        } catch (error) {
            console.error(error);
            addMessage("ai", "I'm having trouble connecting to my neural network. Please check your connection.");
        } finally {
            setIsThinking(false);
        }
    };

    const toggleListening = () => {
        if (isListening) {
            voiceService.stopListening();
        } else {
            voiceService.startListening();
        }
    };

    const handleClear = () => {
        setMessages([]);
        store.clearVortexChatHistory(); // Clear global persistence
        addMessage("ai", "Memory wiped. Ready for new instructions.");
    };

    return (
        <div className="flex flex-col h-full w-full relative z-10 bg-black/90 md:bg-black/80 backdrop-blur-2xl">
            {/* Compact Header */}
            <div className="p-3 px-4 border-b border-white/10 flex items-center justify-between bg-white/5">
                <div className="flex items-center gap-3">
                    <div className="relative w-8 h-8 flex items-center justify-center">
                        <div className="absolute inset-0 bg-indigo-500/20 blur-lg rounded-full animate-pulse" />
                        <div className="w-6 h-6 bg-black rounded-full border border-indigo-500/30 relative flex items-center justify-center">
                            <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full shadow-[0_0_8px_indigo]" />
                        </div>
                    </div>
                    <div>
                        <h3 className="font-bold text-base bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-fuchsia-400 tracking-wide">
                            VORTEX AI
                        </h3>
                        <span className="text-[9px] text-indigo-300/60 font-mono tracking-widest uppercase">
                            {isThinking ? "ANALYZING..." : "SYSTEM ONLINE"}
                        </span>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Button variant="ghost" size="icon" onClick={handleClear} className="text-white/40 hover:text-white hover:bg-white/10 rounded-full w-8 h-8">
                        <Trash2 className="h-4 w-4" />
                    </Button>
                    {onClose && (
                        <Button variant="ghost" size="icon" onClick={onClose} className="text-white/40 hover:text-white hover:bg-white/10 rounded-full w-8 h-8">
                            <X className="h-4 w-4" />
                        </Button>
                    )}
                </div>
            </div>

            {/* Chat Area */}
            <div className="flex-1 overflow-hidden relative">
                <ScrollArea ref={scrollRef} className="h-full px-4 py-6 scrollbar-hide">
                    <div className="space-y-6 pb-4">
                        {messages.length === 0 && (
                            <div className="text-center text-white/30 text-xs py-10">
                                <p>Say "Vortex, create a roadmap for Python" or "Switch to Hacker Mode"</p>
                            </div>
                        )}

                        {messages.map((msg) => (
                            <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} animate-in fade-in slide-in-from-bottom-4 duration-500`}>
                                <div className={`
                                    max-w-[90%] p-3.5 text-sm shadow-2xl backdrop-blur-md border
                                    ${msg.role === 'user'
                                        ? 'bg-indigo-600/20 border-indigo-500/30 text-indigo-100 rounded-3xl rounded-tr-sm'
                                        : msg.role === 'tool'
                                            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-200 rounded-lg font-mono text-xs'
                                            : 'bg-white/5 border-white/10 text-gray-100 rounded-3xl rounded-tl-sm'}
                                `}>
                                    <p className="leading-relaxed whitespace-pre-wrap font-light tracking-wide">{msg.content}</p>
                                    {msg.toolCall && (
                                        <div className="mt-2 p-2 bg-black/30 rounded border border-white/5 text-[10px] font-mono text-white/40">
                                            Trying: {msg.toolCall.name}
                                        </div>
                                    )}
                                </div>

                                <span className="text-[9px] text-white/20 mt-2 px-2 font-mono uppercase tracking-widest">
                                    {msg.role === 'ai' ? 'VORTEX' : msg.role === 'user' ? 'USER' : 'SYSTEM'} • {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                            </div>
                        ))}
                        {isThinking && (
                            <div className="flex items-center gap-1 p-4 max-w-[50%] animate-pulse">
                                <span className="text-xs text-indigo-400 font-mono">PROCESSING...</span>
                                <Loader2 className="h-3 w-3 animate-spin text-indigo-400" />
                            </div>
                        )}
                    </div>
                </ScrollArea>
            </div>

            {/* Compact Input Area */}
            <div className="p-3 bg-gradient-to-t from-black/90 to-transparent backdrop-blur-sm border-t border-white/5">
                <div className="flex gap-2 mb-3 overflow-x-auto pb-2 scrollbar-none mask-gradient-x">
                    <button onClick={() => handleUserSubmit("I want to learn detailed React")} className="flex items-center gap-2 px-3 py-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 rounded-full text-[11px] font-medium whitespace-nowrap text-indigo-300 transition-all">
                        <GraduationCap className="h-3 w-3" /> Learn React
                    </button>
                    <button onClick={() => handleUserSubmit("Switch to Hacker Mode")} className="flex items-center gap-2 px-3 py-1.5 bg-green-500/10 hover:bg-green-500/20 border border-green-500/20 rounded-full text-[11px] font-medium whitespace-nowrap text-green-300 transition-all">
                        <Code className="h-3 w-3" /> Hacker Mode
                    </button>
                    <button onClick={() => handleUserSubmit("Create a mindmap for Quantum Computing")} className="flex items-center gap-2 px-3 py-1.5 bg-pink-500/10 hover:bg-pink-500/20 border border-pink-500/20 rounded-full text-[11px] font-medium whitespace-nowrap text-pink-300 transition-all">
                        <Sparkles className="h-3 w-3" /> Mind Map
                    </button>
                </div>

                <div className="relative group/input">
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500 to-fuchsia-500 rounded-full opacity-20 group-hover/input:opacity-50 transition duration-500 blur" />
                    <div className="relative flex items-center bg-black rounded-full p-1 border border-white/10">
                        <Button
                            size="icon"
                            variant="ghost"
                            onClick={toggleListening}
                            className={`h-10 w-10 rounded-full shrink-0 transition-all ${isListening ? 'text-red-400 bg-red-400/10 animate-pulse' : 'text-zinc-400 hover:text-white'}`}
                        >
                            {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                        </Button>
                        <Input
                            ref={inputRef}
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleUserSubmit(inputText)}
                            placeholder={isListening ? "Listening..." : "Command Vortex..."}
                            className="flex-1 bg-transparent border-none focus-visible:ring-0 text-white placeholder:text-zinc-600 h-10"
                        />
                        <Button
                            size="icon"
                            onClick={() => handleUserSubmit(inputText)}
                            disabled={!inputText.trim() || isThinking}
                            className="h-10 w-10 rounded-full bg-white text-black hover:bg-indigo-50 shadow-[0_0_15px_rgba(255,255,255,0.3)] transition-all transform hover:scale-105 active:scale-95"
                        >
                            <Send className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
