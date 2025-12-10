import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { useAppStore } from "@/store/useAppStore";
import { generateLessonContent, getVideoForTopic } from "@/lib/ai-service";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2, MessageSquare, BookOpen, AlertCircle, ChevronLeft, ChevronRight } from "lucide-react";
import { DoubtSolver } from "@/components/DoubtSolver";
import type { Topic } from "@/types";

export default function LessonView() {
    const { categoryId, topicId } = useParams();
    const navigate = useNavigate();
    const { categories, lessonCache, cacheLesson, markSubTopicCompleted, notes, saveNote } = useAppStore();

    const [content, setContent] = useState<string>("");
    const [videoId, setVideoId] = useState<string>("");
    const [isLoading, setIsLoading] = useState(false);
    const [currentTopic, setCurrentTopic] = useState<Topic | null>(null);
    const [showLeftPanel, setShowLeftPanel] = useState(false);
    const [showRightPanel, setShowRightPanel] = useState(false);

    useEffect(() => {
        if (!categoryId || !topicId) return;

        const category = categories.find(c => c.id === categoryId);
        const topic = category?.topics.find(t => t.id === topicId);

        if (topic) {
            setCurrentTopic(topic);
            const contentKey = `${categoryId}-${topicId}`;

            if (lessonCache[contentKey]) {
                const cachedContent = lessonCache[contentKey];
                setContent(cachedContent.markdown);
                setVideoId(cachedContent.videoId || "");
            } else {
                setIsLoading(true);
                Promise.all([
                    generateLessonContent(topic),
                    getVideoForTopic(topic.title)
                ])
                    .then(([markdown, vId]) => {
                        setContent(markdown);
                        setVideoId(vId);
                        cacheLesson(contentKey, markdown, vId);
                    })
                    .catch(err => console.error("Generation failed", err))
                    .finally(() => setIsLoading(false));
            }
        }
    }, [categoryId, topicId, categories, lessonCache, cacheLesson]);

    const handleComplete = () => {
        if (categoryId && topicId && currentTopic) {
            currentTopic.subtopics.forEach(sub => {
                markSubTopicCompleted(categoryId, topicId, sub.id);
            });
            navigate(`/category/${categoryId}`);
        }
    };

    if (!currentTopic) return <div>Topic not found</div>;

    const uniqueKey = `${categoryId}-${topicId}`;

    return (
        <div className="fixed inset-0 bg-background flex flex-col">
            {/* Top Bar */}
            <div className="h-12 bg-card border-b flex items-center px-4 shrink-0 z-10">
                <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="gap-2">
                    <ArrowLeft className="h-4 w-4" />
                    Back
                </Button>
                <div className="flex-1 text-center font-semibold truncate px-4">
                    {currentTopic.title}
                </div>
                <Button size="sm" onClick={handleComplete} className="bg-green-600 hover:bg-green-700">
                    Complete
                </Button>
            </div>

            {/* Floating Toggle Buttons */}
            {!showLeftPanel && (
                <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShowLeftPanel(true)}
                    className="fixed left-4 top-20 z-50 shadow-lg bg-card"
                >
                    <ChevronRight className="h-4 w-4 mr-2" />
                    Notes
                </Button>
            )}
            {!showRightPanel && (
                <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShowRightPanel(true)}
                    className="fixed right-4 top-20 z-50 shadow-lg bg-card"
                >
                    AI Tutor
                    <ChevronLeft className="h-4 w-4 ml-2" />
                </Button>
            )}

            {/* Main 3-Column Layout */}
            <div className="flex-1 flex overflow-hidden">

                {/* Left Column: Generated Content/Notes - Toggleable */}
                {showLeftPanel && (
                    <div className="w-[350px] border-r bg-gradient-to-b from-card to-card/50 flex flex-col shrink-0 animate-in slide-in-from-left duration-300">
                        <div className="flex items-center justify-between px-4 py-3 border-b bg-primary/10 backdrop-blur-sm">
                            <div className="flex items-center gap-2">
                                <BookOpen className="h-5 w-5 text-primary" />
                                <h3 className="font-semibold text-primary">Lesson Content</h3>
                            </div>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setShowLeftPanel(false)}
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </Button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                            {isLoading ? (
                                <div className="flex flex-col items-center justify-center py-20">
                                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                                    <p className="mt-3 text-sm text-muted-foreground">Generating lesson...</p>
                                </div>
                            ) : (
                                <div className="prose prose-sm dark:prose-invert max-w-none">
                                    <ReactMarkdown
                                        components={{
                                            code({ node, inline, className, children, ...props }: any) {
                                                const match = /language-(\w+)/.exec(className || "");
                                                return !inline && match ? (
                                                    <SyntaxHighlighter
                                                        style={vscDarkPlus}
                                                        language={match[1]}
                                                        PreTag="div"
                                                        className="text-xs"
                                                        {...props}
                                                    >
                                                        {String(children).replace(/\n$/, "")}
                                                    </SyntaxHighlighter>
                                                ) : (
                                                    <code className={className} {...props}>
                                                        {children}
                                                    </code>
                                                );
                                            },
                                            h1: ({ node, ...props }) => <h1 className="text-xl font-bold mb-3 text-primary" {...props} />,
                                            h2: ({ node, ...props }) => <h2 className="text-lg font-semibold mb-2 mt-4 text-primary/90" {...props} />,
                                            h3: ({ node, ...props }) => <h3 className="text-base font-medium mb-2 mt-3" {...props} />,
                                            p: ({ node, ...props }) => <p className="mb-3 leading-relaxed" {...props} />,
                                            ul: ({ node, ...props }) => <ul className="mb-3 space-y-1" {...props} />,
                                            ol: ({ node, ...props }) => <ol className="mb-3 space-y-1" {...props} />,
                                            li: ({ node, ...props }) => <li className="ml-4" {...props} />,
                                        }}
                                    >
                                        {content}
                                    </ReactMarkdown>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Center Column: Video */}
                <div className="flex-1 flex items-center justify-center bg-black p-4">
                    {videoId ? (
                        <div className="w-full max-w-4xl aspect-video">
                            <iframe
                                className="w-full h-full rounded-lg"
                                src={`https://www.youtube.com/embed/${videoId}?rel=0`}
                                title="Topic Video"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                            />
                        </div>
                    ) : (
                        <div className="text-white">No video available</div>
                    )}
                </div>

                {/* Right Column: AI Tutor (top) + My Notes (bottom) - Toggleable */}
                {showRightPanel && (
                    <div className="w-[400px] border-l bg-card flex flex-col shrink-0 animate-in slide-in-from-right duration-300">

                        {/* AI Tutor Section */}
                        <div className="flex-1 flex flex-col border-b overflow-hidden">
                            <div className="flex items-center justify-between px-4 py-3 border-b bg-muted/50">
                                <div className="flex items-center gap-2">
                                    <MessageSquare className="h-5 w-5 text-primary" />
                                    <h3 className="font-semibold">AI Tutor</h3>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setShowRightPanel(false)}
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                            </div>
                            <div className="flex-1 overflow-hidden">
                                <DoubtSolver
                                    topicTitle={currentTopic.title}
                                    contextContent={content}
                                    onClose={() => { }}
                                />
                            </div>
                        </div>

                        {/* My Notes Section */}
                        <div className="h-[300px] flex flex-col">
                            <div className="flex items-center gap-2 px-4 py-3 border-b bg-muted/50">
                                <BookOpen className="h-5 w-5 text-primary" />
                                <h3 className="font-semibold">My Notes</h3>
                            </div>
                            <div className="flex-1 p-4 overflow-hidden flex flex-col">
                                <div className="flex items-center gap-2 mb-2 text-xs text-muted-foreground">
                                    <AlertCircle className="h-3 w-3" />
                                    <span>Auto-saved locally</span>
                                </div>
                                <textarea
                                    className="flex-1 w-full p-3 rounded-md border bg-background resize-none focus:outline-none focus:ring-2 focus:ring-primary font-mono text-sm"
                                    placeholder={`Your notes for ${currentTopic.title}...`}
                                    value={notes[uniqueKey]?.content || ""}
                                    onChange={(e) => saveNote(uniqueKey, e.target.value)}
                                />
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
