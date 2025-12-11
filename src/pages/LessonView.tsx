import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { useAppStore } from "@/store/useAppStore";
import { generateLessonContent } from "@/lib/ai-service";
import { searchVideos } from "@/lib/youtube-ai-service";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2, MessageSquare, BookOpen, ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { DoubtSolver } from "@/components/DoubtSolver";
import type { Topic } from "@/types";

export default function LessonView() {
    const { categoryId, topicId } = useParams();
    const navigate = useNavigate();
    const { categories, lessonCache, cacheLesson, clearLessonCache, markSubTopicCompleted, notes, saveNote } = useAppStore();

    const [content, setContent] = useState<string>("");
    const [videoId, setVideoId] = useState<string>("");
    const [isLoading, setIsLoading] = useState(false);
    const [currentTopic, setCurrentTopic] = useState<Topic | null>(null);
    const [showRightPanel, setShowRightPanel] = useState(true);
    const [customUrl, setCustomUrl] = useState("");
    const [isGeneratingNotes, setIsGeneratingNotes] = useState(false);
    const [leftPanelWidth, setLeftPanelWidth] = useState(350);
    const [showVideoMode, setShowVideoMode] = useState(false);
    const [videoNotes, setVideoNotes] = useState<string>("");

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
                // Only set video if it exists in cache and user manually added it
                if (cachedContent.videoId && !cachedContent.videoId.startsWith('SEARCH:')) {
                    setVideoId(cachedContent.videoId);
                }
            } else {
                setIsLoading(true);
                // Only generate lesson content, no automatic video
                generateLessonContent(topic)
                    .then((markdown) => {
                        setContent(markdown);
                        cacheLesson(contentKey, markdown);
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

    const handlePasteVideo = () => {
        if (!customUrl) return;
        const match = customUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
        if (match) {
            setVideoId(match[1]);
            setCustomUrl("");
        } else {
            alert("Invalid YouTube URL");
        }
    };



    const handleGetAIRecommendation = async () => {
        if (!currentTopic) return;
        setIsGeneratingNotes(true);
        try {
            // Use AI (ChatGPT/Gemini) to find the best video URL
            const { generateWithFallback } = await import("@/lib/ai-service");

            const prompt = `You are a YouTube video recommendation expert. 

Topic: "${currentTopic.title}"

Your task: Find the BEST YouTube tutorial video for this topic.
Consider: high views, good ratings, clear explanations, recent uploads, reputable channels.

Return ONLY the full YouTube URL in this format:
https://www.youtube.com/watch?v=VIDEO_ID

No other text, just the URL.`;

            const aiResponse = await generateWithFallback(prompt);
            const urlMatch = aiResponse.match(/https:\/\/(?:www\.)?youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})/);

            if (urlMatch) {
                const videoUrl = urlMatch[0];
                const videoId = urlMatch[1];
                setCustomUrl(videoUrl);
                setVideoId(videoId);
            } else {
                // Fallback to YouTube search if AI doesn't return valid URL
                const results = await searchVideos(`${currentTopic.title} best tutorial`, 1);
                if (results.videos.length > 0) {
                    const videoUrl = `https://www.youtube.com/watch?v=${results.videos[0].id}`;
                    setCustomUrl(videoUrl);
                    setVideoId(results.videos[0].id);
                } else {
                    alert("Could not find a recommended video.");
                }
            }
        } catch (error) {
            console.error("AI recommendation failed:", error);
            console.error("Error details:", {
                message: error instanceof Error ? error.message : String(error),
                stack: error instanceof Error ? error.stack : undefined
            });
            alert(`AI recommendation failed: ${error instanceof Error ? error.message : 'Unknown error'}. Please check console for details or try manual search.`);
        } finally {
            setIsGeneratingNotes(false);
        }
    };

    const handleGenerateNotes = async () => {
        if (!currentTopic) return;
        setIsGeneratingNotes(true);
        try {
            const { generateVideoNotes } = await import("@/lib/ai-service");
            const videoTitle = videoId.startsWith('SEARCH:') ? currentTopic.title : "Selected Video";
            const newNotes = await generateVideoNotes(currentTopic.title, videoTitle);
            setVideoNotes(newNotes); // Store separately, don't replace lesson content
        } catch (error) {
            console.error("Failed to generate notes", error);
        } finally {
            setIsGeneratingNotes(false);
        }
    };

    const handleDownloadNotes = () => {
        const notesToDownload = videoNotes || content; // Download video notes if available, else lesson notes
        const element = document.createElement("a");
        const file = new Blob([notesToDownload], { type: 'text/plain' });
        element.href = URL.createObjectURL(file);
        element.download = `${currentTopic?.title}-notes.txt`;
        document.body.appendChild(element);
        element.click();
        document.body.removeChild(element);
    };

    if (!currentTopic) return <div>Topic not found</div>;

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
                <Button
                    variant={showVideoMode ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setShowVideoMode(!showVideoMode)}
                    className="mr-2"
                >
                    {showVideoMode ? "Hide Video" : "Watch Video"}
                </Button>
                {showVideoMode && !showRightPanel && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowRightPanel(true)}
                        className="mr-2"
                    >
                        Show AI Tutor
                    </Button>
                )}
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                        const contentKey = `${categoryId}-${topicId}`;
                        clearLessonCache(contentKey);
                        window.location.reload();
                    }}
                    className="mr-2"
                    title="Clear cache and reload"
                >
                    <Loader2 className="h-4 w-4" />
                </Button>
                <Button size="sm" onClick={handleComplete} className="bg-green-600 hover:bg-green-700">
                    Complete
                </Button>
            </div>

            {/* Main Layout - Conditional based on showVideoMode */}
            <div className="flex-1 flex overflow-hidden">
                {!showVideoMode ? (
                    /* Full-Width Notes View (Default) */
                    <div className="flex-1 flex flex-col bg-gradient-to-b from-card to-card/50">
                        <div className="flex items-center justify-between px-4 py-3 border-b bg-primary/10 backdrop-blur-sm">
                            <div className="flex items-center gap-2">
                                <BookOpen className="h-5 w-5 text-primary" />
                                <h3 className="font-semibold text-primary">AI Generated Notes</h3>
                            </div>
                        </div>
                        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                            {isLoading ? (
                                <div className="flex items-center justify-center h-full">
                                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                                </div>
                            ) : (
                                <div className="prose prose-invert max-w-none">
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
                                            }
                                        }}
                                    >
                                        {content}
                                    </ReactMarkdown>
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    /* 3-Column Layout (Video Mode) */
                    <>
                        {/* Left Column: Generated Content/Notes */}
                        <div className="border-r bg-gradient-to-b from-card to-card/50 flex flex-col shrink-0 relative" style={{ width: `${leftPanelWidth}px` }}>
                            <div className="flex items-center justify-between px-4 py-3 border-b bg-primary/10 backdrop-blur-sm">
                                <div className="flex items-center gap-2">
                                    <BookOpen className="h-5 w-5 text-primary" />
                                    <h3 className="font-semibold text-primary">AI Generated Notes</h3>
                                </div>
                                <div className="flex items-center gap-1">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setLeftPanelWidth(Math.max(250, leftPanelWidth - 50))}
                                        className="h-6 w-6 p-0"
                                        title="Decrease width"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setLeftPanelWidth(Math.min(600, leftPanelWidth + 50))}
                                        className="h-6 w-6 p-0"
                                        title="Increase width"
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                                {isLoading || isGeneratingNotes ? (
                                    <div className="flex items-center justify-center h-full">
                                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                                    </div>
                                ) : (
                                    <div className="prose prose-invert max-w-none text-sm">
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
                                                }
                                            }}
                                        >
                                            {content}
                                        </ReactMarkdown>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Center Column: Video & Controls */}
                        <div className="flex-1 flex flex-col bg-black">
                            {/* Video Player */}
                            <div className="flex-1 flex items-center justify-center p-4">
                                {videoId ? (
                                    <div className="w-full max-w-4xl aspect-video relative group">
                                        <iframe
                                            className="w-full h-full rounded-lg shadow-2xl"
                                            src={videoId.startsWith('SEARCH:')
                                                ? `https://www.youtube.com/embed?listType=search&list=${encodeURIComponent(videoId.replace('SEARCH:', ''))}`
                                                : `https://www.youtube.com/embed/${videoId}?rel=0`
                                            }
                                            title="Topic Video"
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                            allowFullScreen
                                        />
                                    </div>
                                ) : (
                                    <div className="text-white">Select a video to play</div>
                                )}
                            </div>

                            {/* Controls Area - Hidden when video is playing */}
                            {(!videoId || videoId.startsWith('SEARCH:')) && (
                                <div className="h-auto bg-card border-t p-4">
                                    <div className="flex flex-col gap-3">
                                        {/* Step 1: Open YouTube */}
                                        <Button
                                            variant="secondary"
                                            onClick={() => window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(currentTopic.title)} tutorial`, '_blank')}
                                            className="w-full"
                                        >
                                            <ExternalLink className="w-4 h-4 mr-2" />
                                            Search on YouTube
                                        </Button>

                                        {/* AI Recommendation Button */}
                                        <Button
                                            variant="default"
                                            onClick={handleGetAIRecommendation}
                                            disabled={isGeneratingNotes}
                                            className="w-full"
                                        >
                                            {isGeneratingNotes ? (
                                                <>
                                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                    Finding Best Video...
                                                </>
                                            ) : (
                                                <>
                                                    <MessageSquare className="w-4 h-4 mr-2" />
                                                    AI Recommend Best Video
                                                </>
                                            )}
                                        </Button>

                                        {/* Paste URL */}
                                        <div className="flex gap-2">
                                            <input
                                                type="text"
                                                placeholder="Or paste YouTube URL here..."
                                                value={customUrl}
                                                onChange={(e) => setCustomUrl(e.target.value)}
                                                onKeyPress={(e) => {
                                                    if (e.key === 'Enter') {
                                                        handlePasteVideo();
                                                    }
                                                }}
                                                className="flex-1 px-3 py-2 rounded-md border text-sm bg-background"
                                            />
                                            <Button
                                                onClick={handlePasteVideo}
                                                disabled={!customUrl}
                                                className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white shadow-md hover:shadow-lg transition-all duration-200 font-medium disabled:opacity-50"
                                            >
                                                ▶️ Play Video
                                            </Button>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex gap-2">
                                            <Button
                                                variant="outline"
                                                onClick={handleGenerateNotes}
                                                disabled={isGeneratingNotes || !videoId || videoId.startsWith('SEARCH:')}
                                                className="flex-1"
                                            >
                                                <MessageSquare className="w-4 h-4 mr-2" />
                                                {isGeneratingNotes ? 'Generating...' : 'Generate Video Notes'}
                                            </Button>
                                            <Button
                                                variant="outline"
                                                onClick={handleDownloadNotes}
                                                className="flex-1"
                                            >
                                                <ArrowLeft className="w-4 h-4 mr-2 rotate-90" />
                                                Download Notes
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Right Column: AI Tutor */}
                        {showRightPanel && (
                            <div className="w-[400px] border-l bg-card flex flex-col shrink-0">
                                {/* AI Tutor Section */}
                                <div className="flex-1 flex flex-col border-b overflow-hidden">
                                    <div className="flex items-center justify-between px-4 py-3 border-b bg-muted/50">
                                        <div className="flex items-center gap-2">
                                            <MessageSquare className="h-5 w-5 text-primary" />
                                            <h3 className="font-semibold">Doubt Solver</h3>
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setShowRightPanel(false)}
                                            className="h-6 w-6 p-0"
                                            title="Close"
                                        >
                                            ×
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
                                <div className="flex-1 flex flex-col overflow-hidden">
                                    <div className="flex items-center gap-2 px-4 py-3 border-b bg-muted/50">
                                        <BookOpen className="h-5 w-5 text-primary" />
                                        <h3 className="font-semibold">My Notes</h3>
                                    </div>
                                    <div className="flex-1 overflow-y-auto p-4">
                                        <textarea
                                            className="w-full h-full bg-transparent border-none outline-none resize-none text-sm"
                                            placeholder="Your personal notes for CSS Basics..."
                                            value={notes[`${categoryId}-${topicId}`]?.content || ""}
                                            onChange={(e) => saveNote(`${categoryId}-${topicId}`, e.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
