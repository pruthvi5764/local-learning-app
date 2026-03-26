import { useState } from "react";
import { Play, RotateCcw, MessageSquare, Loader2, Terminal, Bug, Wrench, FileQuestion, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { simulateCodeExecution } from "@/lib/ai-service";
import Editor from "react-simple-code-editor";

import Prism from "prismjs";
import "prismjs/components/prism-javascript";
import "prismjs/components/prism-typescript";
import "prismjs/components/prism-python";
import "prismjs/components/prism-css";
import "prismjs/components/prism-json";
import "prismjs/components/prism-markup"; // HTML
import "prismjs/components/prism-java";
import "prismjs/components/prism-c";
import "prismjs/components/prism-cpp";
import "prismjs/components/prism-csharp";
import "prismjs/components/prism-go";
import "prismjs/components/prism-rust";
import "prismjs/components/prism-sql";
import "prismjs/components/prism-bash";
import "prismjs/components/prism-yaml";

interface InteractiveCodeBlockProps {
    language: string;
    initialCode: string;
    onAction?: (action: 'explain' | 'fix' | 'debug', code: string) => void;
}

export function InteractiveCodeBlock({ language, initialCode, onAction }: InteractiveCodeBlockProps) {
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

    // Prism Highlighting
    const highlight = (code: string) => {
        // Dynamic lookup or fallback
        const grammar = Prism.languages[language] || Prism.languages.javascript;
        return Prism.highlight(code, grammar, language);
    };

    return (
        <div className="my-8 w-full rounded-2xl overflow-hidden border border-white/5 bg-[#0d0d0d] shadow-2xl relative group/block">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between bg-[#1a1a1b] border-b border-white/5 divide-y sm:divide-y-0 sm:divide-x divide-white/5">
                <div className="flex items-center justify-between px-4 py-3 sm:py-2 flex-1">
                    <div className="flex items-center gap-3">
                        <div className="flex gap-1.5 px-1">
                            <div className="w-2.5 h-2.5 rounded-full bg-[#ff5f56]" />
                            <div className="w-2.5 h-2.5 rounded-full bg-[#ffbd2e]" />
                            <div className="w-2.5 h-2.5 rounded-full bg-[#27c93f]" />
                        </div>
                        <span className="text-[10px] sm:text-xs font-black text-slate-500 uppercase tracking-[0.2em] ml-2">{language}</span>
                    </div>
                    {output !== null && <span className="text-[10px] text-green-400 flex items-center gap-1 font-bold"><Check className="h-3 w-3" /> SUCCESS</span>}
                </div>

                <div className="flex items-center justify-around sm:justify-start px-2 py-2 sm:py-0 bg-white/[0.02] sm:bg-transparent">
                    {onAction && (
                        <>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="flex-1 sm:flex-none h-9 sm:h-8 text-[10px] text-slate-400 hover:text-white px-3 hover:bg-white/5 rounded-none sm:rounded-md"
                                onClick={() => onAction('explain', code)}
                            >
                                <FileQuestion className="w-3.5 h-3.5 sm:mr-1.5 text-blue-400" />
                                <span className="hidden sm:inline">Explain</span>
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="flex-1 sm:flex-none h-9 sm:h-8 text-[10px] text-slate-400 hover:text-white px-3 hover:bg-white/5 rounded-none sm:rounded-md"
                                onClick={() => onAction('fix', code)}
                            >
                                <Wrench className="w-3.5 h-3.5 sm:mr-1.5 text-amber-400" />
                                <span className="hidden sm:inline">Fix</span>
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="flex-1 sm:flex-none h-9 sm:h-8 text-[10px] text-slate-400 hover:text-white px-3 hover:bg-white/5 rounded-none sm:rounded-md"
                                onClick={() => onAction('debug', code)}
                            >
                                <Bug className="w-3.5 h-3.5 sm:mr-1.5 text-rose-400" />
                                <span className="hidden sm:inline">Debug</span>
                            </Button>
                        </>
                    )}
                </div>

                <div className="flex items-center justify-end gap-1 px-3 py-2 sm:py-1">
                    <Button
                        variant="ghost"
                        size="sm"
                        className="p-2 h-8 w-8 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-all"
                        onClick={() => { setCode(initialCode); setOutput(null); }}
                    >
                        <RotateCcw className="w-4 h-4" />
                    </Button>
                    <Button
                        size="sm"
                        className="bg-green-600 hover:bg-green-700 text-white border-none h-8 text-[11px] font-black px-4 ml-2 rounded-xl shadow-lg shadow-green-900/20"
                        onClick={handleRun}
                        disabled={isRunning}
                    >
                        {isRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 mr-2 fill-current" />}
                        {isRunning ? "Running" : "RUN"}
                    </Button>
                </div>
            </div>

            {/* Code Editor Area */}
            <div className="relative group min-h-[150px] bg-[#1e1e1e] cursor-text" onClick={(e) => {
                // Hack to focus editor when clicking anywhere in the container
                const textarea = e.currentTarget.querySelector('textarea');
                textarea?.focus();
            }}>
                <style>{`
                    /* Custom Prism Theme for Dark Mode */
                    .token.comment, .token.prolog, .token.doctype, .token.cdata { color: #6a9955; font-style: italic; }
                    .token.punctuation { color: #d4d4d4; }
                    .token.namespace { opacity: .7; }
                    .token.property, .token.tag, .token.boolean, .token.number, .token.constant, .token.symbol, .token.deleted { color: #b5cea8; }
                    .token.selector, .token.attr-name, .token.string, .token.char, .token.builtin, .token.inserted { color: #ce9178; }
                    .token.operator, .token.entity, .token.url, .language-css .token.string, .style .token.string { color: #d4d4d4; }
                    .token.atrule, .token.attr-value, .token.keyword { color: #c586c0; }
                    .token.function, .token.class-name { color: #dcdcaa; }
                    .token.regex, .token.important, .token.variable { color: #d16969; }
                    .token.important, .token.bold { font-weight: bold; }
                    .token.italic { font-style: italic; }
                `}</style>
                <Editor
                    value={code}
                    onValueChange={code => setCode(code)}
                    highlight={code => highlight(code)}
                    padding={24}
                    className="font-mono text-sm"
                    style={{
                        fontFamily: '"Fira Code", "Fira Mono", monospace',
                        fontSize: 14,
                        backgroundColor: "transparent",
                        minHeight: "150px",
                    }}
                    textareaClassName="focus:outline-none"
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
