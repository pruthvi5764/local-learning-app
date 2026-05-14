import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { HandwritingAnalysisModal } from '@/components/lesson/HandwritingAnalysisModal';
import { useAppStore } from "@/store/useAppStore";
import { generateLessonContent, generateVisualSketch } from "@/lib/ai-service";
import { generateQuickNotes } from "@/lib/quick-notes-service";
import { voiceService } from "@/lib/voice-service";
import { searchVideos } from "@/lib/youtube-ai-service";
import { Button } from "@/components/ui/button";
import {
    ArrowLeft, Loader2, Sparkles, Volume2, VolumeX,
    Play, BookOpen, Clock, CheckCircle, Video,
    ChevronRight, ChevronLeft, BrainCircuit, X, PenTool
} from "lucide-react";
import type { Topic, SubTopic } from "@/types";
import { motion, AnimatePresence } from "framer-motion";
import { cn, stripMarkdown } from "@/lib/utils";
import { InteractiveCodeBlock } from "@/components/InteractiveCodeBlock";
import { VisualizerBlock } from "@/components/VisualizerBlock";
import { ModuleQuiz } from "@/components/ModuleQuiz";
import { LessonVoiceAssistant } from "@/components/LessonVoiceAssistant";
import { SEO } from "@/components/SEO";
import { QuickNoteRenderer } from "@/components/lesson/QuickNoteRenderer";

export default function MobileLessonView() {
    const { categoryId, topicId, subTopicId } = useParams();
    const navigate = useNavigate();
    const { user, categories, lessonCache, cacheLesson, markSubTopicCompleted, setMobileViewPreference, mobileViewPreference } = useAppStore();

    const isQuickNote = categoryId === 'quick-notes-category';

    const viewMode = mobileViewPreference;
    const setViewMode = setMobileViewPreference;
    const [showAiTutor, setShowAiTutor] = useState(false);
    const [showQuiz, setShowQuiz] = useState(false);
    const [showHandwritingScanner, setShowHandwritingScanner] = useState(false);

    const [isSketching, setIsSketching] = useState(false);
    const [sketchData, setSketchData] = useState<{ code: string; title: string; description: string } | null>(null);
    const [showSketchMenu, setShowSketchMenu] = useState(false);

    const [content, setContent] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [currentTopic, setCurrentTopic] = useState<Topic | null>(null);
    const [currentSubTopic, setCurrentSubTopic] = useState<SubTopic | null>(null);

    const [nextSub, setNextSub] = useState<SubTopic | null>(null);
    const [prevSub, setPrevSub] = useState<SubTopic | null>(null);

    const [videoId, setVideoId] = useState<string | null>(null);
    const [startTime, setStartTime] = useState<number>(0);
    const [isVideoLoading, setIsVideoLoading] = useState(false);
    const [hasAttemptedFetch, setHasAttemptedFetch] = useState(false);

    useEffect(() => {
        setVideoId(null);
        setStartTime(0);
        setHasAttemptedFetch(false);
        setIsVideoLoading(false);
    }, [categoryId, topicId, subTopicId]);

    useEffect(() => {
        if (currentTopic && subTopicId) {
            const idx = currentTopic.subtopics.findIndex(s => s.id === subTopicId);
            if (idx !== -1) {
                setPrevSub(idx > 0 ? currentTopic.subtopics[idx - 1] : null);
                setNextSub(idx < currentTopic.subtopics.length - 1 ? currentTopic.subtopics[idx + 1] : null);
            }
        }
    }, [currentTopic, subTopicId]);

    useEffect(() => {
        if (!categoryId || !topicId) return;

        const category = categories.find(c => c.id === categoryId);
        const topic = category?.topics.find(t => t.id === topicId);
        const subTopic = topic?.subtopics.find(s => s.id === subTopicId) || null;

        if (topic) {
            setCurrentTopic(topic);
            setCurrentSubTopic(subTopic);

            const contentKey = `${categoryId}-${topicId}-${subTopicId || 'overview'}`;

            if (lessonCache[contentKey]) {
                const cached = lessonCache[contentKey].markdown;
                if (typeof cached === 'string') {
                    setContent({
                        title: subTopic?.title || topic.title,
                        sections: [{ type: 'intro', title: 'Legacy Content', content: cached }]
                    });
                } else {
                    setContent(cached);
                }

                if (lessonCache[contentKey].videoId) {
                    setVideoId(lessonCache[contentKey].videoId || null);
                }
                if ((lessonCache[contentKey] as any).videoContext) {
                    setVideoId((lessonCache[contentKey] as any).videoContext.videoId);
                    setStartTime((lessonCache[contentKey] as any).videoContext.startTime || 0);
                }
            } else {
                setIsLoading(true);
                const lessonTitle = subTopic ? subTopic.title : "Topic Overview";

                if (isQuickNote) {
                    generateQuickNotes({
                        mode: (topic as any).mode || 'concise',
                        topic: topic.title
                    })
                        .then((markdown: string) => {
                            const data = {
                                title: lessonTitle,
                                sections: [{ type: 'intro', title: 'Quick Notes', content: markdown, icon: '⚡' }],
                                topicId: topicId || '',
                                generatedAt: Date.now(),
                                markdown: ''
                            };
                            setContent(data);
                            cacheLesson(contentKey, data as any);
                        })
                        .catch(err => console.error("Quick Notes Error:", err))
                        .finally(() => setIsLoading(false));
                } else {
                    const roadmapContext = topic.subtopics.map(s => s.title).join(" -> ");
                    const currentIndex = topic.subtopics.findIndex(s => s.id === subTopicId);
                    const previousTopicContext = currentIndex > 0 ? `Previous Topic: ${topic.subtopics[currentIndex - 1].title}` : undefined;

                    generateLessonContent(
                        topic.title,
                        lessonTitle,
                        `Module: ${topic.title}. Full Roadmap: [${roadmapContext}]`,
                        previousTopicContext
                    )
                        .then((data: any) => {
                            const lessonData = {
                                ...data,
                                topicId: topicId || '',
                                generatedAt: Date.now(),
                                markdown: ''
                            };
                            setContent(lessonData);
                            if (lessonData.videoContext) {
                                setVideoId(lessonData.videoContext.videoId);
                                setStartTime(lessonData.videoContext.startTime || 0);
                            }
                            cacheLesson(contentKey, lessonData);
                        })
                        .catch(err => console.error(err))
                        .finally(() => setIsLoading(false));
                }
            }
        }
    }, [categoryId, topicId, subTopicId, categories, lessonCache, cacheLesson]);

    useEffect(() => {
        if (viewMode === 'watch' && !videoId && !hasAttemptedFetch && currentTopic && !isVideoLoading) {
            const fetchVideo = async () => {
                setIsVideoLoading(true);
                try {
                    const query = currentSubTopic
                        ? `${currentTopic.title} ${currentSubTopic.title} tutorial`
                        : `${currentTopic.title} overview`;

                    const result = await searchVideos(query);
                    if (result && result.videos && result.videos.length > 0) {
                        setVideoId(result.videos[0].id);
                    } else {
                        setVideoId(null);
                    }
                } catch (e) {
                    console.error("Video fetch failed", e);
                } finally {
                    setIsVideoLoading(false);
                    setHasAttemptedFetch(true);
                }
            };
            fetchVideo();
        }
    }, [viewMode, videoId, hasAttemptedFetch, currentTopic, currentSubTopic, isVideoLoading]);

    const handleComplete = () => {
        if (categoryId && topicId && subTopicId) {
            markSubTopicCompleted(categoryId, topicId, subTopicId);

            if (nextSub) {
                navigate(`/category/${categoryId}/topic/${topicId}/sub/${nextSub.id}`);
            } else {
                navigate(`/category/${categoryId}`);
            }
        }
    };

    const handleNext = () => {
        if (categoryId && topicId && nextSub) {
            navigate(`/category/${categoryId}/topic/${topicId}/sub/${nextSub.id}`);
        }
    };

    const handlePrev = () => {
        if (categoryId && topicId && prevSub) {
            navigate(`/category/${categoryId}/topic/${topicId}/sub/${prevSub.id}`);
        }
    };

    const startSketching = async (selectedStyle: 'flow' | 'mindmap' | 'process' | 'comic') => {
        if (isSketching) return;
        setShowSketchMenu(false);
        setSketchData({
            code: "",
            title: selectedStyle === 'comic' ? "Story Mode" : "Visual Diagram",
            description: "Tap generate to visualize this lesson."
        });
    };

    const runGeneration = async () => {
        const textToVisualize = typeof content === 'string' ? content : content?.sections?.map((s: any) => s.content).join('\n') || "";
        if (!textToVisualize || textToVisualize.length < 10) return;

        setIsSketching(true);
        const style = sketchData?.title.includes("Story") ? 'comic' : (textToVisualize.length > 500 ? 'mindmap' : 'flow');
        setSketchData(prev => prev ? { ...prev, code: "", description: "Creating your visualization..." } : null);

        try {
            const data = await generateVisualSketch(textToVisualize.substring(0, 2000), style);
            setSketchData(data);
        } catch (e) {
            console.error(e);
            setSketchData({
                code: "",
                title: "Error",
                description: "Failed. Tap to retry."
            });
        } finally {
            setIsSketching(false);
        }
    };

    const [isReading, setIsReading] = useState(false);

    useEffect(() => {
        const checkState = () => setIsReading(voiceService.isSpeaking());
        checkState();
        const interval = setInterval(checkState, 500);
        return () => {
            clearInterval(interval);
            voiceService.stopSpeaking();
        };
    }, []);

    const handleReadAloud = () => {
        if (isReading) {
            voiceService.stopSpeaking();
            setIsReading(false);
        } else {
            const textToRead = typeof content === 'string'
                ? content
                : content?.sections?.map((s: any) => s.content).join('\n\n') || "No content to read.";

            voiceService.speak(stripMarkdown(textToRead));
            setIsReading(true);
        }
    };

    if (!currentTopic) return <div className="min-h-screen bg-black flex items-center justify-center text-white">Loading...</div>;

    const typographyClasses = cn(
        "prose prose-invert max-w-none",
        "prose-headings:font-bold prose-headings:tracking-tight prose-headings:text-white",
        "prose-p:text-slate-300 prose-p:leading-relaxed prose-p:text-base",
        "prose-strong:text-indigo-400 prose-strong:font-semibold",
        "prose-ul:text-slate-300 prose-ul:my-4",
        "prose-li:marker:text-indigo-500",
        "prose-pre:bg-[#1e293b] prose-pre:border prose-pre:border-slate-700 prose-pre:shadow-lg"
    );

    return (
        <div className="h-full bg-[#020617] text-white flex flex-col font-sans overflow-hidden relative">
            <div className="fixed top-[-10%] right-[-10%] w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[100px] pointer-events-none mix-blend-screen z-0 animate-pulse duration-[5000ms]" />
            <div className="fixed bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-purple-600/10 rounded-full blur-[100px] pointer-events-none z-0 animate-pulse duration-[7000ms]" />

            <SEO title={`${currentSubTopic?.title}`} />

            <div 
                className="px-4 border-b border-white/5 bg-[#020617]/80 backdrop-blur-xl flex items-center justify-between z-40 shrink-0 relative"
                style={{ 
                    height: 'calc(64px + var(--safe-area-inset-top))',
                    paddingTop: 'var(--safe-area-inset-top)' 
                }}
            >
                <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="text-slate-400 hover:text-white">
                    <ArrowLeft className="w-5 h-5" />
                </Button>
                <div className="flex-1 text-center mx-2 truncate">
                    <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider block">{currentTopic?.title}</span>
                </div>
                <div className="flex gap-1 items-center">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleReadAloud}
                        className={cn(
                            "flex items-center gap-1.5 px-3 h-10 rounded-2xl transition-all backdrop-blur-md shadow-sm",
                            isReading
                                ? "text-white bg-emerald-500/20 border border-emerald-500/40 animate-pulse shadow-emerald-500/20"
                                : "text-emerald-400 bg-emerald-500/5 border border-white/5 hover:bg-emerald-500/10 hover:border-emerald-500/20"
                        )}
                    >
                        {isReading
                            ? <VolumeX className="w-4 h-4 shrink-0" />
                            : <Volume2 className="w-4 h-4 shrink-0" />}
                        <span className="text-[11px] font-black uppercase tracking-wider">
                            {isReading ? "Stop" : "Listen"}
                        </span>
                    </Button>

                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setShowSketchMenu(true)}
                        disabled={isSketching}
                        className={cn(
                            "w-10 h-10 rounded-2xl border border-white/5 bg-white/5 backdrop-blur-md transition-all",
                            isSketching && "animate-pulse",
                            sketchData ? "text-pink-400 border-pink-500/30 bg-pink-500/10" : "text-slate-400 hover:text-white hover:bg-white/10"
                        )}
                    >
                        <PenTool className="w-5 h-5" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setShowAiTutor(!showAiTutor)}
                        className={cn(
                            "w-10 h-10 rounded-2xl border border-white/5 backdrop-blur-md transition-all",
                            showAiTutor ? "text-indigo-400 bg-indigo-500/20 border-indigo-500/30 shadow-lg shadow-indigo-500/20" : "text-slate-400 bg-white/5 hover:text-white hover:bg-white/10"
                        )}
                    >
                        <Sparkles className="w-5 h-5" />
                    </Button>
                </div>
            </div>

            <main className="flex-1 overflow-y-auto no-scrollbar scroll-smooth px-5 pt-6 animate-in fade-in slide-in-from-bottom-4 duration-700 relative z-10 pb-32">
                {viewMode === 'read' && (
                    <>
                        {isLoading ? (
                            <div className="flex flex-col items-center justify-center h-[60vh] gap-6">
                                <div className="relative">
                                    <div className="absolute inset-0 bg-indigo-500 blur-xl opacity-20 animate-pulse"></div>
                                    <Loader2 className="relative h-12 w-12 text-indigo-500 animate-spin" />
                                </div>
                                <p className="text-slate-400 text-sm font-medium animate-pulse tracking-wide">
                                    Crafting your lesson...
                                </p>
                            </div>
                        ) : currentSubTopic?.type === 'quiz' ? (
                            <ModuleQuiz
                                topic={currentTopic}
                                subTopic={currentSubTopic}
                                mode="module"
                                courseTitle="Mobile Quiz"
                                onComplete={() => {
                                    markSubTopicCompleted(categoryId!, topicId!, currentSubTopic.id);
                                    if (nextSub) handleNext();
                                    else navigate(`/category/${categoryId}`);
                                }}
                                onCancel={() => navigate(-1)}
                            />
                        ) : (
                            <>
                                <div className="mb-8 p-6 rounded-[2.5rem] bg-gradient-to-br from-indigo-600/20 via-blue-600/10 to-purple-600/20 border border-white/10 backdrop-blur-xl relative overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.3)] group">
                                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform duration-700">
                                        <Sparkles className="h-32 w-32 text-indigo-400" />
                                    </div>
                                    <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-indigo-500/10 rounded-full blur-[60px] pointer-events-none" />

                                    <div className="relative z-10">
                                        <div className="flex items-center gap-3 mb-4">
                                            <span className="px-2.5 py-1 rounded-lg bg-indigo-400/10 border border-indigo-400/20 text-[10px] font-bold text-indigo-300 uppercase tracking-wider backdrop-blur-md">
                                                {isQuickNote ? "Quick Capture" : "AI Generated"}
                                            </span>
                                            <span className="flex items-center gap-1.5 text-[10px] font-medium text-indigo-200/70">
                                                <Clock className="h-3 w-3" /> 5 min read
                                            </span>
                                        </div>
                                        <h2 className="text-2xl font-bold text-white leading-tight mb-2 tracking-tight">
                                            {isQuickNote ? currentTopic?.title : currentSubTopic?.title}
                                        </h2>
                                        <p className="text-indigo-200/70 text-sm leading-relaxed line-clamp-2 font-medium">
                                            {isQuickNote ? "AI-synthesized notes for quick review." : (currentSubTopic?.description || "Master this concept with our interactive guide custom tailored for you.")}
                                        </p>
                                    </div>
                                </div>

                                {isQuickNote ? (
                                    <div className="px-2 pb-12">
                                        <QuickNoteRenderer
                                            content={typeof content === 'string' ? content : content?.sections?.[0]?.content || ""}
                                            topic={currentTopic?.title || ""}
                                            mode={(currentTopic as any).mode}
                                            className="space-y-6"
                                        />
                                    </div>
                                ) : (
                                    <div className="space-y-8 pb-12">
                                        {content?.sections?.map((section: any, idx: number) => (
                                            <div key={idx} className={cn(
                                                "rounded-3xl p-6 border transition-all",
                                                section.type === 'intro' ? "bg-indigo-500/10 border-indigo-500/20" :
                                                    section.type === 'concept' ? "bg-teal-500/5 border-teal-500/10" :
                                                        section.type === 'technical' ? "bg-slate-900 border-slate-800" :
                                                            "bg-white/5 border-white/5"
                                            )}>
                                                <div className="flex items-center gap-3 mb-5">
                                                    <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-xl shadow-inner">
                                                        {section.icon || (section.type === 'intro' ? '🚀' : '📝')}
                                                    </div>
                                                    <h3 className="text-lg font-black text-white tracking-tight">{section.title}</h3>
                                                </div>
                                                <div className={typographyClasses}>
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

                                                                if (!inline && match) {
                                                                    return <InteractiveCodeBlock language={match[1]} code={codeString} />;
                                                                }
                                                                return <code className="bg-indigo-950/50 px-1.5 py-0.5 rounded-md text-indigo-300 text-sm font-mono border border-indigo-500/20" {...props}>{children}</code>;
                                                            }
                                                        }}
                                                    >
                                                        {section.content}
                                                    </ReactMarkdown>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {!isLoading && (
                                    <>
                                        <div className="fixed top-24 right-4 z-40 flex flex-col gap-3">
                                            <button
                                                onClick={() => setShowHandwritingScanner(true)}
                                                className="w-12 h-12 rounded-2xl bg-indigo-600 shadow-lg shadow-indigo-950/40 flex items-center justify-center text-white active:scale-90 transition-all border border-indigo-400/20 group relative border-l-4 border-l-indigo-300"
                                            >
                                                <PenTool className="w-5 h-5" />
                                                <span className="absolute right-full mr-3 px-2 py-1 rounded-md bg-slate-800 text-[10px] text-white font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap border border-white/5 pointer-events-none">
                                                    Scan Notes
                                                </span>
                                            </button>
                                        </div>

                                        <div className="mb-12 pt-8 border-t border-white/5 flex flex-col items-center">
                                            <h3 className="text-xl font-bold mb-2 text-center text-white">Visual Learner?</h3>
                                            <p className="text-slate-400 text-sm mb-6 max-w-xs text-center">
                                                Turn this entire lesson into a hand-drawn mind map.
                                            </p>
                                            <Button
                                                size="lg"
                                                onClick={() => setShowSketchMenu(true)}
                                                disabled={isSketching}
                                                className="w-full h-14 rounded-2xl bg-pink-600 hover:bg-pink-700 shadow-lg shadow-pink-900/20 text-white font-semibold text-lg disabled:opacity-50"
                                            >
                                                {isSketching ? (
                                                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                                ) : (
                                                    <PenTool className="mr-2 h-5 w-5" />
                                                )}
                                                {isSketching ? "Sketching..." : "Sketch This Lesson"}
                                            </Button>
                                        </div>

                                        <div className="mb-12 pt-8 border-t border-white/5 flex flex-col items-center">
                                            <h3 className="text-xl font-bold mb-2 text-center text-white">Mastery Check</h3>
                                            <p className="text-slate-400 text-sm mb-6 max-w-xs text-center">
                                                Test your understanding of {currentSubTopic?.title} with a quick quiz.
                                            </p>
                                            <Button
                                                size="lg"
                                                onClick={() => setShowQuiz(true)}
                                                className="w-full h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-900/20 text-white font-semibold text-lg"
                                            >
                                                <BrainCircuit className="mr-2 h-5 w-5" />
                                                Take Module Quiz
                                            </Button>
                                        </div>
                                    </>
                                )}

                                <div className="mt-4 mb-32 flex flex-col gap-4">
                                    <Button
                                        onClick={handleComplete}
                                        className="w-full h-14 text-lg font-semibold rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-xl shadow-indigo-600/20 transition-all hover:scale-[1.02] active:scale-95 border border-white/10"
                                    >
                                        <CheckCircle className="mr-2 h-5 w-5" />
                                        {nextSub ? "Complete & Continue" : "Complete Lesson"}
                                    </Button>

                                    <div className="flex gap-3">
                                        {prevSub && (
                                            <Button
                                                variant="outline"
                                                onClick={handlePrev}
                                                className="flex-1 h-12 rounded-xl border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
                                            >
                                                <ChevronLeft className="mr-1 h-4 w-4" /> Previous
                                            </Button>
                                        )}
                                        {nextSub ? (
                                            <Button
                                                variant="outline"
                                                onClick={handleNext}
                                                className="flex-1 h-12 rounded-xl border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
                                            >
                                                Next <ChevronRight className="ml-1 h-4 w-4" />
                                            </Button>
                                        ) : (
                                            <Button
                                                variant="outline"
                                                onClick={() => navigate(`/category/${categoryId}`)}
                                                className="flex-1 h-12 rounded-xl border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
                                            >
                                                Back to Topic
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </>
                        )}

                        <AnimatePresence>
                            {showQuiz && currentTopic && currentSubTopic && (
                                <motion.div
                                    initial={{ opacity: 0, y: "100%" }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: "100%" }}
                                    className="fixed inset-0 z-[100] bg-[#020617]"
                                >
                                    <div className="absolute top-4 right-4 z-50">
                                        <Button variant="ghost" size="icon" onClick={() => setShowQuiz(false)} className="rounded-full bg-white/10 text-white">
                                            <X className="w-6 h-6" />
                                        </Button>
                                    </div>
                                    <ModuleQuiz
                                        topic={currentTopic}
                                        subTopic={currentSubTopic}
                                        mode="module"
                                        courseTitle={currentTopic.title}
                                        onComplete={() => setShowQuiz(false)}
                                        onCancel={() => setShowQuiz(false)}
                                    />
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <AnimatePresence>
                            {sketchData && (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.9 }}
                                    className="fixed inset-0 z-[100] bg-white/95 backdrop-blur-xl p-4 flex flex-col"
                                >
                                    <div className="flex justify-end p-2">
                                        <Button variant="ghost" size="icon" onClick={() => setSketchData(null)} className="bg-black/10 rounded-full">
                                            <X className="w-6 h-6 text-black" />
                                        </Button>
                                    </div>
                                    <div className="flex-1 overflow-hidden relative border-4 border-black rounded-xl">
                                        <VisualizerBlock
                                            code={sketchData.code}
                                            title={sketchData.title}
                                            description={sketchData.description}
                                            className="h-full border-0 shadow-none"
                                            onRegenerate={runGeneration}
                                        />
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <AnimatePresence>
                            {showSketchMenu && (
                                <>
                                    <motion.div
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        onClick={() => setShowSketchMenu(false)}
                                        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]"
                                    />
                                    <motion.div
                                        initial={{ y: "100%" }}
                                        animate={{ y: 0 }}
                                        exit={{ y: "100%" }}
                                        className="fixed bottom-0 left-0 right-0 bg-[#0f172a] border-t border-white/10 rounded-t-[2rem] p-6 z-[101] pb-10"
                                    >
                                        <div className="w-12 h-1.5 bg-slate-700 rounded-full mx-auto mb-6" />
                                        <h3 className="text-xl font-bold text-center text-white mb-2">Choose Visual Style</h3>
                                        <p className="text-center text-slate-400 text-sm mb-8">How would you like to visualize this lesson?</p>

                                        <div className="grid grid-cols-2 gap-4">
                                            <button
                                                onClick={() => startSketching('flow')}
                                                className="flex flex-col items-center justify-center gap-3 p-6 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 hover:bg-indigo-500/20 active:scale-95 transition-all group"
                                            >
                                                <div className="p-4 rounded-full bg-indigo-500/20 text-indigo-400 group-hover:bg-indigo-500 group-hover:text-white transition-colors">
                                                    <BrainCircuit className="w-8 h-8" />
                                                </div>
                                                <span className="font-bold text-indigo-100">Diagram</span>
                                            </button>

                                            <button
                                                onClick={() => startSketching('comic')}
                                                className="flex flex-col items-center justify-center gap-3 p-6 rounded-2xl bg-yellow-500/10 border border-yellow-500/20 hover:bg-yellow-500/20 active:scale-95 transition-all group"
                                            >
                                                <div className="p-4 rounded-full bg-yellow-500/20 text-yellow-400 group-hover:bg-yellow-500 group-hover:text-black transition-colors">
                                                    <BookOpen className="w-8 h-8" />
                                                </div>
                                                <span className="font-bold text-yellow-100">Story Mode</span>
                                            </button>
                                        </div>
                                    </motion.div>
                                </>
                            )}
                        </AnimatePresence>
                    </>
                )}

                {viewMode === 'watch' && (
                    <div className="flex flex-col h-[75vh] justify-center animate-in zoom-in-95 duration-500">
                        {isVideoLoading ? (
                            <div className="flex flex-col items-center gap-5">
                                <Loader2 className="h-10 w-10 animate-spin text-red-500" />
                                <p className="text-slate-400 text-sm font-medium">Curating the best video content...</p>
                            </div>
                        ) : videoId ? (
                            <div className="w-full aspect-video rounded-3xl overflow-hidden shadow-2xl shadow-black/50 border border-white/10 relative group">
                                <iframe
                                    className="w-full h-full"
                                    src={`https://www.youtube.com/embed/${videoId}?autoplay=0&rel=0${startTime > 0 ? `&start=${startTime}` : ''}`}
                                    title="Lesson Video"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                />
                            </div>
                        ) : (
                            <div className="text-center text-slate-400 p-8 border border-dashed border-white/10 rounded-3xl bg-white/5">
                                <Video className="h-12 w-12 mx-auto mb-4 opacity-50" />
                                <p>No specific video found for this lesson.</p>
                                <Button
                                    className="mt-4"
                                    variant="ghost"
                                    onClick={() => window.open(`https://www.youtube.com/results?search_query=${currentTopic?.title} ${currentSubTopic?.title}`, '_blank')}
                                >
                                    Search on YouTube
                                </Button>
                            </div>
                        )}
                        {videoId && (
                            <div className="mt-8 text-center px-4">
                                <h3 className="text-xl font-bold text-white mb-2">{currentSubTopic?.title || currentTopic.title}</h3>
                                <p className="text-sm text-slate-400 leading-relaxed max-w-sm mx-auto">
                                    Watch this selected video to get a different perspective on the topic.
                                </p>
                            </div>
                        )}
                    </div>
                )}
            </main>

            <HandwritingAnalysisModal
                isOpen={showHandwritingScanner}
                onClose={() => setShowHandwritingScanner(false)}
                lessonContext={currentSubTopic?.title || ""}
            />

            <div 
                className="fixed left-1/2 -translate-x-1/2 w-[85%] max-w-sm h-16 rounded-[2rem] bg-slate-900/80 backdrop-blur-2xl border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex items-center justify-between p-1.5 z-40"
                style={{ bottom: 'calc(2rem + var(--safe-area-inset-bottom))' }}
            >
                {[
                    { id: 'read', icon: BookOpen, label: 'ReadContent', activeColor: 'text-blue-400' },
                    { id: 'watch', icon: Play, label: 'VideoWatch', activeColor: 'text-red-400' }
                ].map((mode) => (
                    <button
                        key={mode.id}
                        onClick={() => setViewMode(mode.id as any)}
                        className={cn(
                            "flex-1 h-full rounded-[1.5rem] flex items-center justify-center gap-2.5 transition-all duration-500 group",
                            viewMode === mode.id
                                ? "bg-white/10 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)] scale-[1.02]"
                                : "text-slate-500 hover:text-slate-300 hover:bg-white/5"
                        )}
                    >
                        <div className={cn(
                            "p-2 rounded-xl transition-all duration-500",
                            viewMode === mode.id ? "bg-white/10 shadow-lg" : "bg-transparent"
                        )}>
                            <mode.icon className={cn(
                                "h-5 w-5 transition-all duration-500",
                                viewMode === mode.id ? mode.activeColor : "opacity-50"
                            )} />
                        </div>
                        <span className={cn(
                            "text-[10px] font-black uppercase tracking-[0.1em] transition-all duration-500",
                            viewMode === mode.id ? "opacity-100" : "opacity-0 w-0 overflow-hidden"
                        )}>
                            {mode.label}
                        </span>
                    </button>
                ))}
            </div>

            <AnimatePresence>
                {!showAiTutor && (
                    <motion.button
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => setShowAiTutor(true)}
                        className="fixed right-5 h-14 w-14 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 shadow-[0_0_20px_rgba(79,70,229,0.5)] border border-white/20 flex items-center justify-center z-40"
                        style={{ bottom: 'calc(6rem + var(--safe-area-inset-bottom))' }}
                    >
                        <Sparkles className="h-6 w-6 text-white animate-pulse" />
                    </motion.button>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {showAiTutor && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowAiTutor(false)}
                            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]"
                        />
                        <motion.div
                            initial={{ y: "100%" }}
                            animate={{ y: 0 }}
                            exit={{ y: "100%" }}
                            className="fixed bottom-0 left-0 right-0 h-[85vh] z-[101] bg-slate-950 rounded-t-[2.5rem] border-t border-white/10 flex flex-col overflow-hidden"
                        >
                            <div className="flex items-center justify-between p-4 border-b border-white/5">
                                <div className="flex items-center gap-2">
                                    <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
                                        <Sparkles className="h-5 w-5" />
                                    </div>
                                    <span className="font-bold text-white tracking-tight">AI Study Buddy</span>
                                </div>
                                <Button variant="ghost" size="icon" onClick={() => setShowAiTutor(false)} className="rounded-full bg-white/5">
                                    <X className="h-5 w-5" />
                                </Button>
                            </div>
                            <div 
                                className="h-[100dvh] w-full flex flex-col overflow-hidden"
                                style={{ 
                                    paddingTop: 'var(--safe-area-inset-top)',
                                    paddingBottom: 'var(--safe-area-inset-bottom)'
                                }}
                            >
                                <LessonVoiceAssistant
                                    lessonTitle={currentTopic.title}
                                    lessonContent={typeof content === 'string' ? stripMarkdown(content) : content?.sections?.map((s: any) => `${s.title}: ${s.content}`).join('\n\n') || "Loading..."}
                                    onClose={() => setShowAiTutor(false)}
                                    userName={user?.displayName || "Student"}
                                />
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
}
