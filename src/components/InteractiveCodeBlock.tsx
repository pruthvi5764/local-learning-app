import { useState, useEffect } from 'react';
import { Play, RotateCcw, Terminal, Check, Copy, Loader2, Bug, BookOpen, Wrench, X, Sparkles, PenTool } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { simulateCodeExecution, analyzeCode } from '@/lib/ai-service';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import ReactMarkdown from 'react-markdown';

import type { LearnerProfile, QuizResult } from '@/types';

interface InteractiveCodeBlockProps {
    language: string;
    code: string;
    onExplain?: (code: string) => void;
    learnerProfile?: LearnerProfile;
    quizResults?: QuizResult[];
}

export function InteractiveCodeBlock({ language, code: initialCode, onExplain, learnerProfile, quizResults }: InteractiveCodeBlockProps) {
    const [code, setCode] = useState(initialCode);
    const [output, setOutput] = useState<string | null>(null);

    // Sync state with props if prop changes (fixes blank code issue if re-rendered)
    useEffect(() => {
        if (initialCode) {
            setCode(initialCode);
        }
    }, [initialCode]);
    const [isRunning, setIsRunning] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [copied, setCopied] = useState(false);



    // AI Analysis State
    const [analysis, setAnalysis] = useState<{ type: string, content: string } | null>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    const handleRun = async () => {
        setIsRunning(true);
        setOutput(null);
        setAnalysis(null); // Clear analysis on run
        try {
            const result = await simulateCodeExecution(code, language);
            setOutput(result);
        } catch (error) {
            setOutput("Error: Execution failed.");
        } finally {
            setIsRunning(false);
        }
    };

    const handleAIAction = async (task: 'explain' | 'debug' | 'fix') => {
        if (task === 'explain' && onExplain) {
            onExplain(code);
            return;
        }

        setIsAnalyzing(true);
        setAnalysis(null);
        // Special UI handling for 'fix' - we might just want to apply it? 
        // For now, let's treat it as "Show me the fix" so the user can learn.

        try {
            const result = await analyzeCode(code, language, task, learnerProfile, quizResults);
            setAnalysis({ type: task, content: result });
        } catch (error) {
            setAnalysis({ type: 'error', content: "Failed to reach AI Tutor." });
        } finally {
            setIsAnalyzing(false);
        }
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="my-8 w-full rounded-2xl overflow-hidden border border-white/5 bg-[#0d0d0d] shadow-[0_20px_50px_rgba(0,0,0,0.5)] group/block relative">
            {/* Header / Toolbar */}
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
                    {output && <span className="text-[10px] text-green-400 flex items-center gap-1 font-bold"><Check className="h-3 w-3" /> SUCCESS</span>}
                </div>

                {/* AI Tools Area */}
                {!isEditing && (
                    <div className="flex items-center justify-around sm:justify-start px-2 py-2 sm:py-0 bg-white/[0.02] sm:bg-transparent">
                        <Button variant="ghost" size="sm" onClick={() => handleAIAction('explain')} disabled={isAnalyzing} className="flex-1 sm:flex-none h-9 sm:h-8 text-[10px] text-slate-400 hover:text-white px-3 hover:bg-white/5 rounded-none sm:rounded-md">
                            <BookOpen className="h-3.5 w-3.5 sm:mr-1.5 text-blue-400" />
                            <span className="hidden sm:inline">Explain</span>
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleAIAction('debug')} disabled={isAnalyzing} className="flex-1 sm:flex-none h-9 sm:h-8 text-[10px] text-slate-400 hover:text-white px-3 hover:bg-white/5 rounded-none sm:rounded-md">
                            <Bug className="h-3.5 w-3.5 sm:mr-1.5 text-orange-400" />
                            <span className="hidden sm:inline">Debug</span>
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleAIAction('fix')} disabled={isAnalyzing} className="flex-1 sm:flex-none h-9 sm:h-8 text-[10px] text-slate-400 hover:text-white px-3 hover:bg-white/5 rounded-none sm:rounded-md">
                            <Wrench className="h-3.5 w-3.5 sm:mr-1.5 text-green-400" />
                            <span className="hidden sm:inline">Fix</span>
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)} className="flex-1 sm:flex-none h-9 sm:h-8 text-[10px] text-slate-400 hover:text-white px-3 hover:bg-white/5 rounded-none sm:rounded-md">
                            <PenTool className="h-3.5 w-3.5 sm:mr-1.5 text-purple-400" />
                            <span className="hidden sm:inline">Edit</span>
                        </Button>
                        {isAnalyzing && <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-400 ml-2" />}
                    </div>
                )}

                <div className="flex items-center justify-end gap-1 px-3 py-2 sm:py-1">
                    <button onClick={handleCopy} className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-all" title="Copy Code">
                        {copied ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
                    </button>
                    <button onClick={() => setCode(initialCode)} className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-all" title="Reset Code">
                        <RotateCcw className="h-4 w-4" />
                    </button>
                    <Button
                        size="sm"
                        onClick={handleRun}
                        disabled={isRunning}
                        className={cn(
                            "bg-green-600 hover:bg-green-700 text-white border-none h-8 text-[11px] font-black px-4 ml-2 rounded-xl shadow-lg shadow-green-900/20",
                            isRunning && "opacity-70 cursor-not-allowed"
                        )}
                    >
                        {isRunning ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-2" /> : <Play className="h-3.5 w-3.5 mr-2 fill-current" />}
                        RUN
                    </Button>
                </div>
            </div>

            <div className="flex flex-col lg:flex-row min-h-[200px] max-w-full overflow-hidden">
                {/* Editor Area */}
                <div className="relative group flex-1 min-w-0 overflow-hidden">
                    {isEditing ? (
                        <textarea
                            value={code}
                            onChange={(e) => setCode(e.target.value)}
                            className="w-full h-full min-h-[250px] p-6 font-mono text-sm sm:text-base bg-transparent text-[#d4d4d4] outline-none resize-y border-none leading-relaxed"
                            spellCheck={false}
                            autoFocus
                            onBlur={() => setIsEditing(false)}
                        />
                    ) : (
                        <div
                            onDoubleClick={() => onExplain?.(code)}
                            className="relative h-full min-h-[150px] cursor-text overflow-x-auto scrollbar-thin scrollbar-thumb-white/10"
                        >
                            <SyntaxHighlighter
                                style={vscDarkPlus}
                                language={language}
                                PreTag="div"
                                customStyle={{
                                    margin: 0,
                                    padding: '1.5rem',
                                    borderRadius: 0,
                                    background: 'transparent',
                                    fontSize: '14px',
                                    lineHeight: '1.6',
                                    fontFamily: '"Fira Code", "Fira Mono", monospace',
                                    height: '100%',
                                    overflowX: 'auto'
                                }}
                                codeTagProps={{ style: { fontFamily: 'inherit' } }}
                            >
                                {code}
                            </SyntaxHighlighter>
                            <div className="absolute top-4 right-4 opacity-0 group-hover/block:opacity-100 transition-opacity bg-indigo-600/90 text-white text-[10px] font-bold px-3 py-1.5 rounded-full shadow-lg pointer-events-none hidden sm:block">
                                Double-click to Explain
                            </div>
                        </div>
                    )}
                </div>

                {/* Pointed Analysis Side Panel */}
                <AnimatePresence>
                    {analysis && (
                        <motion.div
                            initial={{ opacity: 0, x: 20, width: 0 }}
                            animate={{ opacity: 1, x: 0, width: 'auto' }}
                            exit={{ opacity: 0, x: 20, width: 0 }}
                            className="w-full lg:max-w-[320px] bg-[#161617] border-t lg:border-t-0 lg:border-l border-white/5 flex flex-col overflow-hidden shrink-0"
                        >
                            <div className="flex items-center justify-between p-3 border-b border-white/5 bg-indigo-500/5">
                                <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest flex items-center gap-2">
                                    <Sparkles className="h-3.5 w-3.5" />
                                    AI Insight
                                </h4>
                                <button onClick={() => setAnalysis(null)} className="text-slate-500 hover:text-white transition-colors p-1">
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                            <div className="flex-1 p-5 overflow-y-auto custom-scrollbar">
                                <div className="prose prose-invert prose-xs max-w-none prose-p:my-1.5 prose-ul:my-1.5 prose-li:my-1 prose-p:leading-relaxed">
                                    <ReactMarkdown>{analysis.content}</ReactMarkdown>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Console Output */}
            {output && (
                <div className="border-t border-[#333] bg-[#0c0c0c] p-4 font-mono text-sm">
                    <div className="flex items-center gap-2 text-slate-500 mb-2 select-none">
                        <Terminal className="h-4 w-4" />
                        <span className="text-xs font-bold uppercase">Console Output</span>
                    </div>
                    <pre className="text-green-400 whitespace-pre-wrap font-mono text-sm">{output}</pre>
                </div>
            )}
        </div>
    );
}
