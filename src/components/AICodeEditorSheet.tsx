import { useState, useEffect } from "react";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { InteractiveCodeBlock } from "@/components/ui/InteractiveCodeBlock";
import { Sparkles, Terminal, Bot } from "lucide-react";
import { resolveDoubt } from "@/lib/ai-service";
import ReactMarkdown from "react-markdown";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface AICodeEditorSheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    initialCode?: string;
    initialLanguage?: string;
    topicContext?: string;
}

export function AICodeEditorSheet({
    open,
    onOpenChange,
    initialCode = "// Start typing your code here...",
    initialLanguage = "javascript",
    topicContext = "General Programming"
}: AICodeEditorSheetProps) {
    const [messages, setMessages] = useState<{ role: 'user' | 'ai', content: string }[]>([]);
    const [isAiLoading, setIsAiLoading] = useState(false);
    const [currentCode, setCurrentCode] = useState(initialCode);
    const [selectedLanguage, setSelectedLanguage] = useState(initialLanguage);

    // Reset state when opening with new code
    useEffect(() => {
        if (open) {
            setCurrentCode(initialCode);
            setSelectedLanguage(initialLanguage);
            setMessages([]);
        }
    }, [open, initialCode, initialLanguage]);

    const handleAiAction = async (action: 'explain' | 'fix' | 'debug', code: string) => {
        setCurrentCode(code);
        setIsAiLoading(true);

        let question = "";
        switch (action) {
            case 'explain':
                question = "Explain this code in detail.";
                setMessages(prev => [...prev, { role: 'user', content: "Explain this code" }]);
                break;
            case 'fix':
                question = "Find and fix bugs in this code.";
                setMessages(prev => [...prev, { role: 'user', content: "Fix this code" }]);
                break;
            case 'debug':
                question = "Debug this code and point out potential issues.";
                setMessages(prev => [...prev, { role: 'user', content: "Debug this code" }]);
                break;
        }

        try {
            // Corrected resolveDoubt call matching signature:
            // topicTitle, contextContent, userQuestion, personalNotes, codeContext
            const response = await resolveDoubt(
                topicContext,
                "", // No specific lesson context needed
                question,
                undefined,
                code
            );
            setMessages(prev => [...prev, { role: 'ai', content: response }]);
        } catch (error) {
            setMessages(prev => [...prev, { role: 'ai', content: "Sorry, I encountered an error analyzing the code." }]);
        } finally {
            setIsAiLoading(false);
        }
    };

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent side="right" className="w-[100vw] sm:w-[50vw] sm:max-w-[50vw] p-0 bg-[#0F1115] border-l border-white/10 text-white flex flex-col z-[150]">
                {/* Header */}
                <div className="p-6 border-b border-white/10 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-12 bg-indigo-500/10 blur-[50px] rounded-full pointer-events-none" />
                    <div className="relative z-10 flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-indigo-500/20 flex items-center justify-center border border-indigo-500/30">
                            <Terminal className="h-5 w-5 text-indigo-400" />
                        </div>
                        <div>
                            <SheetTitle className="text-xl font-bold text-white">AI Code Studio</SheetTitle>
                            <SheetDescription className="text-xs text-slate-400">
                                Edit, Run, and Analyze code with AI
                            </SheetDescription>
                        </div>
                    </div>
                </div>

                {/* Main Content - Scrollable */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {/* Code Editor */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Editor</label>

                            <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
                                <SelectTrigger className="w-[140px] h-7 text-xs bg-indigo-500/10 border-indigo-500/20 text-indigo-400 font-mono focus:ring-0">
                                    <SelectValue placeholder="Language" />
                                </SelectTrigger>
                                <SelectContent className="bg-[#0F1115] border-white/10 text-slate-300 max-h-[300px] z-[200]">
                                    <SelectItem value="javascript">JavaScript</SelectItem>
                                    <SelectItem value="typescript">TypeScript</SelectItem>
                                    <SelectItem value="python">Python</SelectItem>
                                    <SelectItem value="java">Java</SelectItem>
                                    <SelectItem value="c">C</SelectItem>
                                    <SelectItem value="cpp">C++</SelectItem>
                                    <SelectItem value="csharp">C#</SelectItem>
                                    <SelectItem value="go">Go</SelectItem>
                                    <SelectItem value="rust">Rust</SelectItem>
                                    <SelectItem value="sql">SQL</SelectItem>
                                    <SelectItem value="html">HTML</SelectItem>
                                    <SelectItem value="css">CSS</SelectItem>
                                    <SelectItem value="json">JSON</SelectItem>
                                    <SelectItem value="bash">Bash</SelectItem>
                                    <SelectItem value="yaml">YAML</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <InteractiveCodeBlock
                            key={initialCode} // Force reset when code changes externally
                            language={selectedLanguage || "javascript"}
                            initialCode={currentCode}
                            onAction={handleAiAction}
                        />
                    </div>

                    {/* AI Chat / Analysis Output */}
                    {(messages.length > 0 || isAiLoading) && (
                        <div className="space-y-3 pt-4 border-t border-white/5 animate-in slide-in-from-bottom-4">
                            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                                <Bot className="w-3.5 h-3.5" /> AI Assistant
                            </label>

                            <div className="space-y-4">
                                {messages.map((msg, idx) => (
                                    <div key={idx} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                        {msg.role === 'ai' && (
                                            <div className="h-6 w-6 rounded-full bg-indigo-500/20 flex items-center justify-center shrink-0 mt-1">
                                                <Sparkles className="h-3 w-3 text-indigo-400" />
                                            </div>
                                        )}
                                        <div className={`rounded-2xl p-4 text-sm max-w-[85%] ${msg.role === 'user'
                                            ? 'bg-indigo-600 text-white rounded-tr-sm'
                                            : 'bg-slate-900 border border-white/5 text-slate-200 rounded-tl-sm'
                                            }`}>
                                            <div className="prose prose-invert prose-sm max-w-none prose-p:leading-relaxed prose-pre:bg-black/50 prose-pre:border prose-pre:border-white/10">
                                                <ReactMarkdown>
                                                    {msg.content}
                                                </ReactMarkdown>
                                            </div>
                                        </div>
                                    </div>
                                ))}

                                {isAiLoading && (
                                    <div className="flex gap-3">
                                        <div className="h-6 w-6 rounded-full bg-indigo-500/20 flex items-center justify-center shrink-0 mt-1">
                                            <Sparkles className="h-3 w-3 text-indigo-400 animate-pulse" />
                                        </div>
                                        <div className="bg-slate-900 border border-white/5 rounded-2xl rounded-tl-sm p-4 flex items-center gap-2">
                                            <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                            <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                            <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </SheetContent>
        </Sheet>
    );
}
