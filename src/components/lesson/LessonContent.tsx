import { cn } from "@/lib/utils";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { Sparkles } from "lucide-react";
import type { LearnerProfile, QuizResult } from "@/types";

interface LessonContentProps {
    content: any;
    theme: 'light' | 'sepia' | 'dark';
    fontSize: number;
    isLoading: boolean;
    desktopTab: 'read' | 'video' | 'notes' | 'understanding';
    learnerProfile?: LearnerProfile;
    quizResults?: QuizResult[];
}

export const LessonContent = ({ content, theme, fontSize, isLoading, desktopTab, learnerProfile, quizResults }: LessonContentProps) => {

    // Optimized Typography for Reading Efficiency
    const typographyClasses = cn(
        "prose max-w-none transition-all duration-300",
        "prose-h1:text-3xl prose-h1:mb-6 prose-h1:leading-tight",
        "prose-h2:text-xl prose-h2:mt-8 prose-h2:mb-4",

        // Content
        "prose-p:leading-relaxed prose-p:mb-6",
        "prose-li:my-1",
        "prose-img:rounded-xl prose-img:shadow-lg",

        // Code
        "prose-pre:bg-[#0f172a] prose-pre:border prose-pre:border-white/10 prose-pre:shadow-xl"
    );

    const renderSection = (section: any, index: number) => {
        const isDark = theme === 'dark';
        const isRightAligned = index % 2 !== 0; // Zig-zag: Even=Left, Odd=Right
        const isVideoMode = desktopTab === 'video';

        // Wrapper for the Zig-Zag positioning vs Linear Video List
        const wrapperClass = isVideoMode
            ? "w-full mb-8 border-b border-white/5 pb-6 last:border-0" // Video Mode: Linear list
            : "flex w-full mb-4 md:mb-8";

        // Card Styles (Minimal vs Boxed)
        const cardClass = isVideoMode
            ? "w-full" // Video Mode: No box, no padding
            : cn(
                "w-full transition-all duration-300",
                // Mobile: Edge-to-edge (rounded-none, border-x-0), Desktop: Rounded-2xl
                "p-5 md:p-10 md:rounded-[2rem] border-y md:border",
                isDark
                    ? "bg-gradient-to-br from-[#0b1021] via-[#0b1021] to-[#050812] border-white/5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.05),inset_0_0_20px_rgba(0,0,0,0.5)] md:hover:border-white/10"
                    : "bg-white border-slate-200 shadow-sm md:hover:shadow-md"
            );

        // 1. INTRO - "Spark"
        if (section.type === 'intro') {
            return (
                <div key={index} className={wrapperClass}>
                    <div className={cn(cardClass, !isVideoMode && "animate-in fade-in slide-in-from-bottom-4 duration-700")}>
                        <div className="flex items-center gap-4 mb-4 md:mb-6 opacity-70">
                            <span className="text-2xl md:text-3xl">{section.icon || '🚀'}</span>
                            <span className={cn("text-xs font-bold uppercase tracking-widest", isDark || isVideoMode ? "text-indigo-300" : "text-indigo-600")}>Introduction</span>
                        </div>
                        <h2 className={cn("text-2xl md:text-3xl font-bold mb-4 md:mb-6", isDark || isVideoMode ? "text-white" : "text-slate-900")}>{section.title}</h2>
                        <div className={typographyClasses} style={{ fontSize: `${fontSize}px` }}>
                            <MarkdownRenderer
                                content={section.content}
                                theme={theme}
                                learnerProfile={learnerProfile}
                                quizResults={quizResults}
                            />
                        </div>
                    </div>
                </div>
            );
        }

        // 2. CONCEPT - "Mental Model"
        if (section.type === 'concept') {
            return (
                <div key={index} className={wrapperClass}>
                    <div className={cardClass}>
                        <div className={cn("flex gap-6 md:gap-8 items-start", isVideoMode ? "flex-col" : "flex-col md:flex-row")}>
                            {/* Icon Anchor */}
                            <div className={cn(
                                "shrink-0 flex items-center justify-center text-3xl border",
                                isVideoMode ? "w-12 h-12 rounded-xl text-2xl bg-transparent border-0 pl-0 justify-start" :
                                    cn("w-16 h-16 rounded-2xl", isDark ? "bg-[#1e293b] border-white/5 text-teal-400" : "bg-white border-slate-100 text-teal-600 shadow-sm")
                            )}>
                                {section.icon || '🧠'}
                            </div>

                            <div className={cn("flex-1 min-w-0", !isVideoMode && "border-l-0")}>
                                <span className={cn("block text-xs font-bold uppercase tracking-widest mb-3 opacity-70", isDark || isVideoMode ? "text-teal-400" : "text-teal-700")}>Core Concept</span>
                                <h3 className={cn("text-xl md:text-2xl font-bold mb-4", isDark || isVideoMode ? "text-white" : "text-slate-900")}>
                                    {section.title}
                                </h3>
                                <div className={typographyClasses} style={{ fontSize: `${fontSize}px` }}>
                                    <MarkdownRenderer
                                        content={section.content}
                                        theme={theme}
                                        learnerProfile={learnerProfile}
                                        quizResults={quizResults}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

        // 3. TECHNICAL - "Deep Dive"
        if (section.type === 'technical' || section.type === 'deep_dive') {
            return (
                <div key={index} className={wrapperClass}>
                    <div className={isVideoMode
                        ? "w-full" // Video Mode: Plain
                        : cn("overflow-hidden w-full md:w-[85%] rounded-[2rem] border transition-all duration-300", isDark ? "bg-[#1e293b]/40 border-white/5" : "bg-white border-slate-200 shadow-sm")
                    }>

                        {/* Header */}
                        <div className={cn(
                            "py-4 flex items-center",
                            !isVideoMode && "px-6 border-b",
                            isDark || isVideoMode ? "bg-transparent border-white/5" : "bg-slate-50 border-slate-100"
                        )}>
                            {!isVideoMode && (
                                <div className="flex gap-2 mr-4">
                                    <div className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                                    <div className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                                    <div className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                                </div>
                            )}
                            <span className="text-xs font-mono font-bold opacity-50 uppercase tracking-wider">
                                {section.title}
                            </span>
                        </div>
                        {/* Content */}
                        <div className={isVideoMode ? "pt-2" : "p-8 md:p-10"}>
                            <div className={typographyClasses} style={{ fontSize: `${fontSize}px` }}>
                                <MarkdownRenderer
                                    content={section.content}
                                    theme={theme}
                                    learnerProfile={learnerProfile}
                                    quizResults={quizResults}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

        // 4. PRACTICE - "The Dojo"
        if (section.type === 'practice') {
            return (
                <div key={index} className={wrapperClass}>
                    <div className={cardClass}>
                        <div className={cn("flex gap-6 md:gap-8 items-start", isVideoMode ? "flex-col" : "flex-col md:flex-row")}>
                            <div className={cn(
                                "shrink-0 flex items-center justify-center text-3xl",
                                isVideoMode ? "w-10 h-10 bg-transparent text-2xl" :
                                    cn("w-16 h-16 rounded-2xl border", isDark ? "bg-[#1e293b] border-white/5 text-orange-400" : "bg-white border-slate-100 text-orange-500 shadow-sm")
                            )}>
                                🛠️
                            </div>

                            <div className={cn("flex-1 min-w-0", !isVideoMode && "border-l-4 border-orange-500/50 pl-6")}>
                                <h3 className={cn("text-xl md:text-2xl font-bold mb-2", isDark || isVideoMode ? "text-white" : "text-slate-900")}>Interactive Practice</h3>
                                <p className="text-sm opacity-60 mb-6 uppercase tracking-wider font-medium">Apply your knowledge</p>
                                <div className={typographyClasses} style={{ fontSize: `${fontSize}px` }}>
                                    <MarkdownRenderer
                                        content={section.content}
                                        theme={theme}
                                        learnerProfile={learnerProfile}
                                        quizResults={quizResults}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

        // 5. DEFAULT
        return (
            <div key={index} className={wrapperClass}>
                <div className={cardClass}>
                    <h3 className={cn("text-xl md:text-2xl font-bold mb-6 flex items-center gap-3", isDark || isVideoMode ? "text-white" : "text-slate-900")}>
                        {section.icon && <span>{section.icon}</span>}
                        {section.title}
                    </h3>
                    <div className={typographyClasses} style={{ fontSize: `${fontSize}px` }}>
                        <MarkdownRenderer content={section.content} theme={theme} />
                    </div>
                </div>
            </div>
        );
    };

    if (isLoading) {
        return (
            <div className="space-y-12 animate-pulse max-w-4xl mx-auto">
                {[1, 2, 3].map(i => (
                    <div key={i} className="h-64 rounded-3xl bg-slate-200 dark:bg-slate-800/50" />
                ))}
            </div>
        );
    }

    return (
        <div className="pb-32 max-w-7xl mx-auto">
            {content?.sections && Array.isArray(content.sections) ? (
                content.sections.map((section: any, idx: number) => renderSection(section, idx))
            ) : (
                <div className={typographyClasses} style={{ fontSize: `${fontSize}px` }}>
                    {content?.sections ? null : (
                        <MarkdownRenderer
                            content={typeof content === 'string' ? content : ''}
                            theme={theme}
                        />
                    )}
                </div>
            )}
        </div>
    );
};
