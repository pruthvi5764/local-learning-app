import React from 'react';
import ReactMarkdown from 'react-markdown';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { Sparkles, Clock, BookOpen } from 'lucide-react';
import { VisualizerBlock } from '@/components/VisualizerBlock';

interface QuickNoteRendererProps {
    content: string;
    topic: string;
    mode?: 'concise' | 'deep';
    className?: string;
}

export function QuickNoteRenderer({ content, topic, mode = 'concise', className }: QuickNoteRendererProps) {
    const readingTime = Math.ceil(content.split(/\s+/).length / 200);

    return (
        <div className={cn("max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700", className)}>
            {/* Quick Note Header */}
            <div className="relative p-8 rounded-[2rem] bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 border border-indigo-500/20 overflow-hidden shadow-2xl">
                <div className="absolute top-0 right-0 p-6 opacity-10">
                    <Sparkles className="h-24 w-24 text-indigo-400" />
                </div>

                <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-4">
                        <span className="px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-[10px] font-bold text-indigo-300 uppercase tracking-widest">
                            Quick Capture
                        </span>
                        <span className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
                            <Clock className="h-3.5 w-3.5" /> {readingTime} min read
                        </span>
                    </div>

                    <h1 className="text-3xl md:text-4xl font-black text-white mb-3 tracking-tight">
                        {topic}
                    </h1>
                    <p className="text-slate-400 font-medium max-w-2xl">
                        AI-synthesized {mode} notes captured on {new Date().toLocaleDateString()}.
                    </p>
                </div>
            </div>

            {/* Content Area */}
            <Card className="p-8 md:p-12 bg-slate-900/50 backdrop-blur-sm border-white/5 rounded-[2.5rem] shadow-xl">
                <article className={cn(
                    "prose prose-invert max-w-none",
                    "prose-headings:font-black prose-headings:tracking-tight prose-headings:text-white",
                    "prose-h2:text-2xl prose-h2:border-b prose-h2:border-white/10 prose-h2:pb-2 prose-h2:mt-12 first:prose-h2:mt-0",
                    "prose-p:text-slate-300 prose-p:leading-relaxed prose-p:text-lg",
                    "prose-strong:text-indigo-400 prose-strong:font-bold",
                    "prose-ul:text-slate-300 prose-ul:space-y-2",
                    "prose-li:marker:text-indigo-500",
                    "prose-blockquote:border-l-indigo-500 prose-blockquote:bg-indigo-500/5 prose-blockquote:py-2 prose-blockquote:px-6 prose-blockquote:rounded-r-xl",
                    "prose-code:text-pink-400 prose-code:bg-pink-400/10 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded-md prose-code:before:content-none prose-code:after:content-none"
                )}>
                    <ReactMarkdown
                        components={{
                            code({ node, inline, className, children, ...props }: any) {
                                const match = /language-(\w+)/.exec(className || "");
                                const codeString = String(children).replace(/\n$/, "");
                                if (!inline && match && match[1] === 'mermaid') {
                                    return (
                                        <div className="my-8">
                                            <VisualizerBlock
                                                code={codeString}
                                                className="w-full border-indigo-500/20"
                                            />
                                        </div>
                                    );
                                }
                                return <code className={className} {...props}>{children}</code>;
                            }
                        }}
                    >
                        {content}
                    </ReactMarkdown>
                </article>
            </Card>

            {/* Expert Tip / Footer */}
            <div className="p-6 rounded-3xl bg-indigo-500/5 border border-indigo-500/10 flex items-start gap-4">
                <div className="p-3 rounded-2xl bg-indigo-500/10 text-indigo-400">
                    <BookOpen className="h-6 w-6" />
                </div>
                <div>
                    <h4 className="font-bold text-white mb-1">Knowledge Retained</h4>
                    <p className="text-sm text-slate-400">
                        These notes are optimized for rapid recall. Review them once more in 24 hours to cement the concepts in your long-term memory.
                    </p>
                </div>
            </div>
        </div>
    );
}
