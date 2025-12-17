import { useState } from "react";
import { Play, RotateCcw, MessageSquare, Loader2, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { simulateCodeExecution } from "@/lib/ai-service";

interface InteractiveCodeBlockProps {
    language: string;
    initialCode: string;
    onAskAI?: (code: string) => void;
}

export function InteractiveCodeBlock({ language, initialCode, onAskAI }: InteractiveCodeBlockProps) {
    const [code, setCode] = useState(initialCode);
    const [output, setOutput] = useState<string | null>(null);
    const [isRunning, setIsRunning] = useState(false);

    const handleRun = async () => {
        setIsRunning(true);
        try {
            const result = await simulateCodeExecution(code, language);
            setOutput(result);
        } catch (error) {
            setOutput("Error running code.");
        } finally {
            setIsRunning(false);
        }
    };

    return (
        <div className="my-4 rounded-xl overflow-hidden border bg-[#1e1e1e] shadow-lg">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-2 bg-[#2d2d2d] border-b border-white/10">
                <span className="text-xs font-mono text-muted-foreground uppercase">{language}</span>
                <div className="flex items-center gap-2">
                    {onAskAI && (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs text-blue-400 hover:text-blue-300 hover:bg-white/5"
                            onClick={() => onAskAI(code)}
                        >
                            <MessageSquare className="w-3.5 h-3.5 mr-1" />
                            Ask AI
                        </Button>
                    )}
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs text-muted-foreground hover:text-white hover:bg-white/5"
                        onClick={() => { setCode(initialCode); setOutput(null); }}
                    >
                        <RotateCcw className="w-3.5 h-3.5 mr-1" />
                        Reset
                    </Button>
                    <Button
                        size="sm"
                        className="h-7 px-3 text-xs bg-green-600 hover:bg-green-700 text-white border-0"
                        onClick={handleRun}
                        disabled={isRunning}
                    >
                        {isRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 mr-1 fill-current" />}
                        {isRunning ? "Running..." : "Run Code"}
                    </Button>
                </div>
            </div>

            {/* Code Editor Area */}
            <div className="relative group">
                <textarea
                    value={code}
                    spellCheck={false}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full min-h-[150px] p-4 font-mono text-sm bg-[#1e1e1e] text-[#d4d4d4] resize-y outline-none border-none focus:ring-0 leading-relaxed"
                    style={{
                        tabSize: 2,
                        fontFamily: "Consolas, Monaco, 'Andale Mono', 'Ubuntu Mono', monospace"
                    }}
                />
            </div>

            {/* Console Output */}
            {output !== null && (
                <div className="border-t border-white/10 bg-black/30 animate-in slide-in-from-top-2 duration-200">
                    <div className="flex items-center px-4 py-1.5 bg-black/20 border-b border-white/5">
                        <Terminal className="w-3 h-3 text-muted-foreground mr-2" />
                        <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Console Output</span>
                    </div>
                    <pre className="p-4 font-mono text-sm text-green-400 overflow-x-auto whitespace-pre-wrap">
                        {output}
                    </pre>
                </div>
            )}
        </div>
    );
}
