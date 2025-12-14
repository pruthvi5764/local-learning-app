import { useState, useEffect, useRef } from "react";
import { Mic, MicOff, Send, Sparkles, X, Trash2, Code } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAppStore, EDUCATIONAL_LAYOUT, HACKER_LAYOUT, MINIMALIST_LAYOUT, DEFAULT_LAYOUT } from "@/store/useAppStore";
import { voiceService } from "@/lib/voice-service";
import { generateRoadmap, resolveDoubt } from "@/lib/ai-service";
import { useNavigate } from "react-router-dom";

type MessageRole = "user" | "ai" | "system";

interface Message {
    id: string;
    role: MessageRole;
    content: string;
    timestamp: number;
    actions?: Array<{ label: string; action: () => void }>;
}

export function DashboardAssistant() {
    const { setLayoutConfig, setTheme, addCategory } = useAppStore();
    const navigate = useNavigate();

    // UI State
    const [isOpen, setIsOpen] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isThinking, setIsThinking] = useState(false);
    const [inputText, setInputText] = useState("");
    const [messages, setMessages] = useState<Message[]>([]);

    // Conversation State
    const [pendingRoadmapTopic, setPendingRoadmapTopic] = useState<string | null>(null);

    const scrollRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // Initial Greeting
    useEffect(() => {
        if (messages.length === 0) {
            addMessage("ai", "Hello! I'm your Global AI Assistant. I can help you create learning roadmaps, customize your dashboard, or answer tech questions. What's on your mind?");
        }
    }, []);

    // Scroll to bottom on new message
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, isOpen]);

    // Voice Lifecycle Management - Manual Start Only now
    useEffect(() => {
        // cleaned up auto-start
        return () => {
            voiceService.disableContinuousListening();
            voiceService.stopListening();
        };
    }, []);

    // Voice Callbacks & Logic (Fresh State)
    useEffect(() => {
        voiceService.setCallbacks({
            onTranscript: (transcript, isFinal) => {
                if (isFinal) {
                    const lower = transcript.toLowerCase();
                    if (lower.includes("vortex")) {
                        // Wake Word Detected
                        setIsOpen(true);
                        const command = transcript.replace(/vortex/gi, "").trim();
                        if (command) {
                            handleUserSubmit(command);
                        } else {
                            voiceService.speak("I'm listening");
                        }
                    }
                }
            },
            onStateChange: (state) => {
                setIsListening(state === 'listening');
            }
        });
    }, [pendingRoadmapTopic, isOpen]); // Update callbacks when relevant state changes

    const addMessage = (role: MessageRole, content: string, actions?: Message['actions']) => {
        const newMessage: Message = {
            id: Date.now().toString() + Math.random(),
            role,
            content,
            timestamp: Date.now(),
            actions
        };
        setMessages(prev => [...prev, newMessage]);
        if (role === 'ai') {
            voiceService.speak(content);
        }
    };

    const handleUserSubmit = async (text: string) => {
        if (!text.trim()) return;

        setInputText("");
        addMessage("user", text);
        setIsThinking(true);

        // Process Command
        try {
            await processCommand(text);
        } catch (error) {
            console.error(error);
            addMessage("ai", "I encountered an error processing that. Could you try again?");
        } finally {
            setIsThinking(false);
        }
    };

    // Core Intelligence Interaction
    const processCommand = async (input: string) => {
        const lower = input.toLowerCase();

        // 1. Interactive Roadmap Generation Flow
        if (pendingRoadmapTopic) {
            await finalizeRoadmapGeneration(pendingRoadmapTopic, lower);
            return;
        }

        // 2. Command: Create Roadmap
        if (lower.match(/(?:create|generate|make|new) (?:roadmap|learning path|course)/i)) {
            const topicMatch = lower.match(/(?:for|about|on) (.+)/i);
            const topic = topicMatch ? topicMatch[1].replace(/[.,?!]/g, "").trim() : null;

            if (topic) {
                // Topic found, ask for level
                setPendingRoadmapTopic(topic);
                addMessage("ai", `A roadmap for ${topic}! Great choice.`, [
                    { label: "Beginner", action: () => handleUserSubmit("Beginner") },
                    { label: "Intermediate", action: () => handleUserSubmit("Intermediate") },
                    { label: "Advanced", action: () => handleUserSubmit("Advanced") }
                ]);
                addMessage("ai", "What difficulty level should I target? (Beginner, Intermediate, or Advanced?)");
            } else {
                addMessage("ai", "I can certainly help with that. What topic do you want to learn?");
            }
            return;
        }

        // 3. Command: Dashboard Customization
        if (checkLayoutCommands(lower)) return;

        // 4. Default: General Q&A / Doubt Solving
        const aiResponse = await resolveDoubt("General Programming", "User is asking a general question in the dashboard", input);
        addMessage("ai", aiResponse);
    };

    const checkLayoutCommands = (lower: string): boolean => {
        if (lower.includes("hacker") || lower.includes("terminal")) {
            setLayoutConfig(HACKER_LAYOUT);
            setTheme('dark');
            addMessage("ai", "Access granted. Initializing Hacker Interface.");
            return true;
        }
        if (lower.includes("educational") || lower.includes("focus")) {
            setLayoutConfig(EDUCATIONAL_LAYOUT);
            setTheme('light');
            addMessage("ai", "Activating Educational Focus Mode.");
            return true;
        }
        if (lower.includes("minimal") || lower.includes("simple")) {
            setLayoutConfig(MINIMALIST_LAYOUT);
            setTheme('light');
            addMessage("ai", "Simplifying interface. Minimalist Mode active.");
            return true;
        }
        if (lower.includes("reset") || lower.includes("default")) {
            setLayoutConfig(DEFAULT_LAYOUT);
            setTheme('dark');
            addMessage("ai", "Restoring default dashboard layout.");
            return true;
        }
        if (lower.includes("dark mode")) {
            setTheme('dark');
            addMessage("ai", "Switching to dark mode. Easy on the eyes.");
            return true;
        }
        if (lower.includes("light mode")) {
            setTheme('light');
            addMessage("ai", "Switching to light mode. Bright and clear.");
            return true;
        }
        return false;
    };

    const finalizeRoadmapGeneration = async (topic: string, levelInput: string) => {
        let level: 'beginner' | 'intermediate' | 'advanced' = 'beginner';
        if (levelInput.includes("advanced")) level = "advanced";
        else if (levelInput.includes("intermediate")) level = "intermediate";

        addMessage("ai", `Understood. Generating a detailed ${level} roadmap for ${topic}. This might take a moment...`);
        setPendingRoadmapTopic(null); // Clear pending state

        try {
            const newCategory = await generateRoadmap(topic, level);
            addCategory(newCategory);
            addMessage("ai", `Done! I've added the "${topic}" roadmap to your dashboard.`, [
                { label: `View ${topic}`, action: () => navigate(`/category/${newCategory.id}`) }
            ]);
        } catch (e) {
            addMessage("ai", "I had trouble generating that roadmap. Please try again.");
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
        addMessage("ai", "Chat history cleared. How can I help?");
    };

    return (
        <div className={`fixed z-50 transition-all duration-700 ease-[cubic-bezier(0.23,1,0.32,1)]
            ${isOpen
                ? "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 scale-100"
                : "bottom-8 right-8 translate-x-0 translate-y-0 scale-90 hover:scale-100"
            }`}
        >
            {/* BLACK HOLE CORE ANIMATION */}
            <div className={`relative group ${isOpen ? 'w-[500px] h-[650px]' : 'w-20 h-20'}`}>

                {/* Radiation / Event Horizon Effect */}
                <div className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-1000
                    ${isOpen || isListening
                        ? "w-[600px] h-[600px] bg-gradient-to-r from-violet-600/20 via-fuchsia-600/20 to-indigo-600/20 blur-[100px] animate-pulse-slow"
                        : "w-0 h-0 opacity-0"}
                `} />

                {/* Accretion Disk (Spinning Rings) */}
                <div className={`absolute inset-0 rounded-full border border-white/10 transition-all duration-700
                    ${!isOpen ? "animate-spin-slow opacity-100 scale-110" : "opacity-0 scale-150"}
                `} />

                {/* Main Container */}
                <div className={`relative w-full h-full overflow-hidden transition-all duration-500
                    ${isOpen
                        ? "bg-black/80 backdrop-blur-2xl rounded-3xl border border-white/10 shadow-2xl ring-1 ring-white/5"
                        : "rounded-full shadow-2xl cursor-pointer"}
                `}>

                    {!isOpen ? (
                        // CLOSED STATE: Black Hole Button
                        <Button
                            onClick={() => setIsOpen(true)}
                            className="w-full h-full rounded-full bg-black border-2 border-indigo-500/30 overflow-hidden relative p-0 hover:border-indigo-400/50 transition-colors"
                        >
                            {/* Singularity */}
                            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-black via-black to-indigo-950/20" />
                            <div className="absolute inset-[10%] rounded-full bg-black border border-white/5" />

                            {/* Photon Ring */}
                            <div className="absolute inset-0 rounded-full border-t border-indigo-500/50 rotate-45 animate-spin-slow" />
                            <div className="absolute inset-2 rounded-full border-b border-fuchsia-500/50 -rotate-45 animate-reverse-spin" />

                            {/* Inner Core */}
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full shadow-[0_0_20px_blue] animate-pulse" />
                        </Button>
                    ) : (
                        // OPEN STATE: Jarvis Interface
                        <div className="flex flex-col h-full relative z-10">
                            {/* Header */}
                            <div className="p-5 border-b border-white/5 flex items-center justify-between bg-white/5">
                                <div className="flex items-center gap-4">
                                    {/* Mini Black Hole Logo */}
                                    <div className="relative w-10 h-10 flex items-center justify-center">
                                        <div className="absolute inset-0 bg-indigo-500/20 blur-lg rounded-full animate-pulse" />
                                        <div className="w-8 h-8 bg-black rounded-full border border-indigo-500/30 relative flex items-center justify-center">
                                            <div className="w-2 h-2 bg-indigo-400 rounded-full shadow-[0_0_10px_indigo]" />
                                        </div>
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-lg bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-fuchsia-400 tracking-wide">
                                            VORTEX AI
                                        </h3>
                                        <span className="text-[10px] text-indigo-300/60 font-mono tracking-widest uppercase">
                                            {isThinking ? "ANALYZING..." : "SYSTEM ONLINE"}
                                        </span>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <Button variant="ghost" size="icon" onClick={handleClear} className="text-white/40 hover:text-white hover:bg-white/10 rounded-full w-8 h-8">
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="text-white/40 hover:text-white hover:bg-white/10 rounded-full w-8 h-8">
                                        <X className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>

                            {/* Chat Area */}
                            <div className="flex-1 overflow-hidden relative">
                                <ScrollArea ref={scrollRef} className="h-full px-6 py-6 scrollbar-hide">
                                    <div className="space-y-8 pb-4">
                                        {messages.map((msg) => (
                                            <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} animate-in fade-in slide-in-from-bottom-4 duration-500`}>
                                                <div className={`
                                                    max-w-[90%] p-4 text-sm shadow-2xl backdrop-blur-md border
                                                    ${msg.role === 'user'
                                                        ? 'bg-indigo-600/20 border-indigo-500/30 text-indigo-100 rounded-3xl rounded-tr-sm'
                                                        : 'bg-white/5 border-white/10 text-gray-100 rounded-3xl rounded-tl-sm'}
                                                `}>
                                                    <p className="leading-relaxed whitespace-pre-wrap font-light tracking-wide">{msg.content}</p>
                                                </div>
                                                {msg.actions && (
                                                    <div className="flex flex-wrap gap-2 mt-3 ml-2">
                                                        {msg.actions.map((action, idx) => (
                                                            <button
                                                                key={idx}
                                                                onClick={action.action}
                                                                className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium rounded-full transition-all hover:scale-105 active:scale-95 text-indigo-200"
                                                            >
                                                                {action.label}
                                                            </button>
                                                        ))}
                                                    </div>
                                                )}
                                                <span className="text-[9px] text-white/20 mt-2 px-2 font-mono uppercase tracking-widest">
                                                    {msg.role === 'ai' ? 'VORTEX' : 'USER'} • {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </span>
                                            </div>
                                        ))}
                                        {isThinking && (
                                            <div className="flex items-center gap-1 p-4 max-w-[50%] animate-pulse">
                                                <span className="text-xs text-indigo-400 font-mono">PROCESSING QUANTUM DATA</span>
                                                <div className="h-1 w-1 bg-indigo-400 rounded-full animate-bounce delay-75" />
                                                <div className="h-1 w-1 bg-indigo-400 rounded-full animate-bounce delay-150" />
                                                <div className="h-1 w-1 bg-indigo-400 rounded-full animate-bounce delay-300" />
                                            </div>
                                        )}
                                    </div>
                                </ScrollArea>
                            </div>

                            {/* Input Area */}
                            <div className="p-6 bg-gradient-to-t from-black/80 to-transparent backdrop-blur-sm border-t border-white/5">
                                <div className="flex gap-2 mb-4 overflow-x-auto pb-2 scrollbar-none mask-gradient-x">
                                    <button onClick={() => processCommand("Create Roadmap for AI")} className="flex items-center gap-2 px-4 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 rounded-full text-xs font-medium whitespace-nowrap text-indigo-300 transition-all">
                                        <Sparkles className="h-3 w-3" /> Gen AI Roadmap
                                    </button>
                                    <button onClick={() => processCommand("Hacker Mode")} className="flex items-center gap-2 px-4 py-2 bg-green-500/10 hover:bg-green-500/20 border border-green-500/20 rounded-full text-xs font-medium whitespace-nowrap text-green-300 transition-all">
                                        <Code className="h-3 w-3" /> Hacker Mode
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
                                            placeholder={isListening ? "Listening to frequency..." : "Enter command..."}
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
                    )}
                </div>
            </div>
        </div>
    );
}
