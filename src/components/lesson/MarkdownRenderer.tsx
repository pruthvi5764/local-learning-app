import ReactMarkdown from "react-markdown";
import { InteractiveCodeBlock } from "@/components/InteractiveCodeBlock";
import { VisualizerBlock } from "@/components/VisualizerBlock";
import { cn } from "@/lib/utils";
import type { LearnerProfile, QuizResult } from "@/types";

interface MarkdownRendererProps {
    content: string;
    theme: 'light' | 'sepia' | 'dark';
    className?: string;
    fontSize?: number;
    learnerProfile?: LearnerProfile;
    quizResults?: QuizResult[];
}

export const MarkdownRenderer = ({ content, theme, className, fontSize, learnerProfile, quizResults }: MarkdownRendererProps) => {
    const INTERACTIVE_LANGUAGES = ['javascript', 'js', 'typescript', 'ts', 'python', 'py', 'java', 'cpp', 'c', 'csharp', 'cs', 'go', 'rust', 'ruby', 'php', 'swift', 'kotlin'];

    return (
        <ReactMarkdown
            components={{
                code({ node, inline, className, children, ...props }: any) {
                    const match = /language-(\w+)/.exec(className || "");
                    const language = match ? match[1].toLowerCase() : null;
                    const codeContent = String(children).replace(/\n$/, "");
                    const isInteractive = language && INTERACTIVE_LANGUAGES.includes(language);
                    const isMermaid = language === 'mermaid';

                    if (!inline && isMermaid) {
                        return <VisualizerBlock code={codeContent} className="my-6" />;
                    }

                    return !inline && isInteractive ? (
                        <InteractiveCodeBlock
                            language={language!}
                            code={codeContent}
                            learnerProfile={learnerProfile}
                            quizResults={quizResults}
                        />
                    ) : (
                        <code
                            className={cn(
                                "px-1.5 py-0.5 rounded text-sm font-mono border",
                                theme === 'dark' ? "text-indigo-400 border-white/10 bg-slate-800" :
                                    theme === 'sepia' ? "text-[#8f6b4e] border-[#d3c4b1] bg-[#eaddcf]" :
                                        "text-indigo-600 border-slate-200 bg-slate-100",
                                !inline && "block w-full p-4 overflow-x-auto my-6 bg-[#0f172a] text-slate-200 border-x-0 sm:border-x border-white/5 shadow-inner rounded-none sm:rounded-xl leading-relaxed"
                            )}
                            {...props}
                        >
                            {children}
                        </code>
                    );
                }
            }}
        >
            {content}
        </ReactMarkdown>
    );
};
