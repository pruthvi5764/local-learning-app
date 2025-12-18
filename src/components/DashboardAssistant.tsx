import { useState, useEffect, useRef } from "react";
import { Mic, MicOff, Send, X, Trash2, Code, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAppStore, EDUCATIONAL_LAYOUT, HACKER_LAYOUT, MINIMALIST_LAYOUT, DEFAULT_LAYOUT } from "@/store/useAppStore";
import { voiceService } from "@/lib/voice-service";
import { generateRoadmap, resolveDoubt, generateTopicBriefing } from "@/lib/ai-service";
import { useNavigate } from "react-router-dom";

type MessageRole = "user" | "ai" | "system";

interface Message {
    id: string;
    role: MessageRole;
    content: string;
    timestamp: number;
    actions?: Array<{ label: string; action: () => void }>;
}

type ConversationState = 'idle' | 'briefing' | 'assessing_level' | 'assessing_goal' | 'assessing_time' | 'generating';

export function DashboardAssistant() {
    const { setLayoutConfig, setTheme, addCategory, userProgress, activeCategory, hasGreeted, setHasGreeted } = useAppStore();
    const navigate = useNavigate();

    // UI State
    const [isOpen, setIsOpen] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isThinking, setIsThinking] = useState(false);
    const [inputText, setInputText] = useState("");
    const [messages, setMessages] = useState<Message[]>([]);

    // Conversation State Machine
    const [convState, setConvState] = useState<ConversationState>('idle');
    const [pendingTopic, setPendingTopic] = useState<string | null>(null);
    const [userPreferences, setUserPreferences] = useState({
        level: 'beginner',
        goal: '',
        timeCommitment: ''
    });

    const scrollRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // Initial Greeting
    useEffect(() => {
        if (messages.length === 0 && !hasGreeted) {
            setHasGreeted(true);
            addMessage("ai", "Hello! I'm Vortex, your personal AI tutor. I can help you build custom learning paths, answer questions, or manage your dashboard. Just say 'Vortex' or type to start.");
        } else if (messages.length === 0 && hasGreeted) {
            // Silence initial message but keep chat ready
            const silentGreeting: Message = {
                id: 'silent-start',
                role: 'system',
                content: "Vortex system online. Waiting for command.",
                timestamp: Date.now()
            };
            setMessages([silentGreeting]);
        }
    }, [hasGreeted]);

    // Scroll to bottom
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, isOpen]);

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
                        if (!isOpen) setIsOpen(true);

                        const command = transcript.replace(/vortex/gi, "").trim();
                        if (command) {
                            handleUserSubmit(command);
                        } else {
                            voiceService.speak("I'm listening.");
                        }
                    } else if (isOpen && isListening) {
                        // If already listening and open, take the input
                        handleUserSubmit(transcript);
                    }
                }
            },
            onStateChange: (state) => {
                setIsListening(state === 'listening');
            }
        });
    }, [isOpen, isListening, convState]); // Critical: re-bind if state changes relevant to logic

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

        // Stop listening after submission to prevent echo/loops, unless we want continuous mode
        // For now, let's keep it manual trigger or wake-word based for safety
        // voiceService.stopListening(); 

        setInputText("");
        addMessage("user", text);
        setIsThinking(true);

        try {
            // ROUTE BASED ON STATE
            if (convState === 'idle') {
                await processIdleCommand(text);
            } else {
                await processFlowStep(text);
            }
        } catch (error) {
            console.error(error);
            addMessage("ai", "I encountered a glitch in the matrix. Could you repeat that?");
        } finally {
            setIsThinking(false);
        }
    };

    // --- STATE MACHINE HANDLERS ---

    const processIdleCommand = async (input: string) => {
        const lower = input.toLowerCase();

        // 1. Check for Roadmap Creation
        if (lower.match(/(?:create|generate|make|new|learn) (?:roadmap|learning path|course|coding)/i) ||
            lower.startsWith("i want to learn")) {

            const topicMatch = lower.match(/(?:for|about|on|learn) (.+)/i);
            const topic = topicMatch ? topicMatch[1].replace(/[.,?!]/g, "").trim() : lower.replace("i want to learn", "").trim();

            if (topic && topic.length > 2) {
                setPendingTopic(topic);

                // BRIEFING PHASE
                const briefing = await generateTopicBriefing(topic);
                addMessage("ai", briefing);

                // Transition to Needs Assessment
                setTimeout(() => {
                    setConvState('assessing_level');
                    addMessage("ai", `To build the perfect roadmap for ${topic}, I need to know: What is your current experience level with this?`, [
                        { label: "Beginner", action: () => handleUserSubmit("Beginner") },
                        { label: "Intermediate", action: () => handleUserSubmit("Intermediate") },
                        { label: "Advanced", action: () => handleUserSubmit("Advanced") }
                    ]);
                }, 1000); // Small delay for natural flow
            } else {
                addMessage("ai", "I'd love to help you create a roadmap. What specific topic do you want to learn?");
            }
            return;
        }

        // 2. Dashboard Commands
        if (checkLayoutCommands(lower)) return;

        // 3. General Q&A / Doubt Solving
        const context = `User Level: ${userProgress.level}, XP: ${userProgress.xp}. Currently viewing: ${activeCategory || 'Dashboard'}.`;
        const aiResponse = await resolveDoubt("General Assistant", context, input);
        addMessage("ai", aiResponse);
    };

    const processFlowStep = async (input: string) => {
        const lower = input.toLowerCase();

        switch (convState) {
            case 'assessing_level':
                let level: any = 'beginner';
                if (lower.includes('advance') || lower.includes('expert')) level = 'advanced';
                else if (lower.includes('intermediate') || lower.includes('medium')) level = 'intermediate';

                setUserPreferences(prev => ({ ...prev, level }));
                setConvState('assessing_goal');
                addMessage("ai", "Got it. do you have a specific goal in mind? (e.g., 'Build a portfolio website', 'Get a job', 'Just for fun')");
                break;

            case 'assessing_goal':
                setUserPreferences(prev => ({ ...prev, goal: input }));
                setConvState('assessing_time');
                addMessage("ai", "Understood. Last question: How much time can you dedicate to this per day/week?");
                break;

            case 'assessing_time':
                setUserPreferences(prev => ({ ...prev, timeCommitment: input }));
                setConvState('generating');

                // TRIGGER GENERATION
                if (pendingTopic) {
                    addMessage("ai", `Excellent. I'm generating a custom ${userPreferences.level} roadmap for "${pendingTopic}" focused on "${userPreferences.goal}". Give me a moment...`);

                    try {
                        const newCategory = await generateRoadmap(pendingTopic, userPreferences.level as any, {
                            goal: userPreferences.goal,
                            timeCommitment: input
                        });
                        addCategory(newCategory);
                        addMessage("ai", `Your roadmap is ready! I've added "${pendingTopic}" to your dashboard.`, [
                            { label: `Open ${pendingTopic}`, action: () => navigate(`/category/${newCategory.id}`) }
                        ]);
                    } catch (e) {
                        addMessage("ai", "I apologize, but I failed to generate the roadmap structure. Please try again.");
                    } finally {
                        setConvState('idle');
                        setPendingTopic(null);
                    }
                }
                break;

            default:
                setConvState('idle');
                addMessage("ai", "I think I got lost. Let's start over.");
                break;
        }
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
        return false;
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
        setConvState('idle');
        addMessage("ai", "Memory wiped. Ready for new instructions.");
    };

    return (
        <div className={`fixed z-50 transition-all duration-700 ease-[cubic-bezier(0.23,1,0.32,1)]
            ${isOpen
                ? "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 scale-100"
                : "bottom-8 right-8 translate-x-0 translate-y-0 scale-90 hover:scale-100"
            }`}
        >
            {/* BLACK HOLE CORE ANIMATION - REUSED */}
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
                            <div className="absolute inset-0 rounded-full border-t border-indigo-500/50 rotate-45 animate-spin-slow" />
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full shadow-[0_0_20px_blue] animate-pulse" />
                        </Button>
                    ) : (
                        // OPEN STATE: Jarvis Interface
                        <div className="flex flex-col h-full relative z-10">
                            {/* Header */}
                            <div className="p-5 border-b border-white/5 flex items-center justify-between bg-white/5">
                                <div className="flex items-center gap-4">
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
                                            {isThinking ? "ANALYZING..." : convState === 'idle' ? "SYSTEM ONLINE" : "TEACHER MODE ACTIVE"}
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
                                        {/* Welcome Tip */}
                                        {messages.length === 0 && (
                                            <div className="text-center text-white/30 text-xs py-10">
                                                Say "Vortex, I want to learn Python" to start a guided plan.
                                            </div>
                                        )}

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
                                    <button onClick={() => processIdleCommand("I want to learn React")} className="flex items-center gap-2 px-4 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 rounded-full text-xs font-medium whitespace-nowrap text-indigo-300 transition-all">
                                        <GraduationCap className="h-3 w-3" /> Learn React
                                    </button>
                                    <button onClick={() => processIdleCommand("Hacker Mode")} className="flex items-center gap-2 px-4 py-2 bg-green-500/10 hover:bg-green-500/20 border border-green-500/20 rounded-full text-xs font-medium whitespace-nowrap text-green-300 transition-all">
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
