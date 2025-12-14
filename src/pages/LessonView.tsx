import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { Badge } from "@/components/ui/badge";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { useAppStore } from "@/store/useAppStore";
import { generateLessonContent, generateQuiz, evaluateQuiz, type QuizQuestion, type QuizEvaluation } from "@/lib/ai-service";
import { searchVideos } from "@/lib/youtube-ai-service";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2, MessageSquare, BookOpen, ChevronLeft, ChevronRight, ExternalLink, Video, Layout, Sparkles, Download, Edit3, Star, Bold, Italic, List, BrainCircuit, Volume2 } from "lucide-react";
import { DoubtSolver } from "@/components/DoubtSolver";
import { FloatingVoiceButton } from "@/components/FloatingVoiceButton";
import type { Topic, SubTopic } from "@/types";

export default function LessonView() {
    const { categoryId, topicId, subTopicId } = useParams();
    const navigate = useNavigate();
    const { categories, lessonCache, cacheLesson, clearLessonCache, markSubTopicCompleted } = useAppStore();

    const [content, setContent] = useState<string>("");
    const [videoId, setVideoId] = useState<string>("");
    const [isLoading, setIsLoading] = useState(false);
    const [currentTopic, setCurrentTopic] = useState<Topic | null>(null);
    const [currentSubTopic, setCurrentSubTopic] = useState<SubTopic | null>(null);
    const [customUrl, setCustomUrl] = useState("");
    const [videoNotes, setVideoNotes] = useState<string>("");
    const [isGeneratingNotes, setIsGeneratingNotes] = useState(false);

    // Panel Visibility
    const [showNotes, setShowNotes] = useState(true);
    const [showVideo, setShowVideo] = useState(false);
    const [showTutor, setShowTutor] = useState(false);
    const [showPersonalNotes, setShowPersonalNotes] = useState(false);
    const [showQuiz, setShowQuiz] = useState(false); // New Quiz Panel
    const [showAllPanels, setShowAllPanels] = useState(false);
    const [showUrlInput, setShowUrlInput] = useState(true);
    const [showHighlights, setShowHighlights] = useState(false);

    // Panel Widths
    const [notesPanelWidth, setNotesPanelWidth] = useState(350);
    const [tutorPanelWidth, setTutorPanelWidth] = useState(400);
    const [personalNotesPanelWidth, setPersonalNotesPanelWidth] = useState(350);

    // Notes Features
    const [personalNotes, setPersonalNotes] = useState<string>("");
    const [highlights, setHighlights] = useState<Array<{ id: string, text: string, context: string }>>([]);
    const [isEditingAINotes, setIsEditingAINotes] = useState(false);
    const [editedContent, setEditedContent] = useState<string>("");

    // QUIZ STATE
    const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
    const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
    const [quizResult, setQuizResult] = useState<QuizEvaluation | null>(null);
    const [isQuizLoading, setIsQuizLoading] = useState(false);
    const [isSubmittingQuiz, setIsSubmittingQuiz] = useState(false);

    useEffect(() => {
        if (!categoryId || !topicId) return;

        const category = categories.find(c => c.id === categoryId);
        const topic = category?.topics.find(t => t.id === topicId);

        if (topic) {
            setCurrentTopic(topic);

            // Find specific subtopic
            const subTopic = subTopicId
                ? topic.subtopics.find(s => s.id === subTopicId)
                : topic.subtopics[0];

            if (subTopic) {
                setCurrentSubTopic(subTopic);

                // CHECK FOR QUIZ TYPE
                if (subTopic.type === 'quiz' || subTopic.title.includes('Quiz') || subTopic.title.includes('Exam')) {
                    setShowNotes(false);
                    setShowVideo(false);
                    setShowTutor(false);
                    setShowPersonalNotes(false);
                    setShowQuiz(true); // Auto-show quiz
                    handleLoadQuiz(topic, subTopic);
                } else {
                    // Normal Lesson Loading
                    const contentKey = `${categoryId}-${topicId}-${subTopic.id}`;
                    if (lessonCache[contentKey]) {
                        // ... (keep existing cache logic)
                        setContent(lessonCache[contentKey].markdown);
                        if (lessonCache[contentKey].videoId && !lessonCache[contentKey].videoId.startsWith('SEARCH:')) {
                            setVideoId(lessonCache[contentKey].videoId);
                        }
                    } else {
                        setIsLoading(true);
                        generateLessonContent(topic, subTopic)
                            .then((markdown) => {
                                setContent(markdown);
                                cacheLesson(contentKey, markdown);
                            })
                            .catch(err => console.error("Generation failed", err))
                            .finally(() => setIsLoading(false));
                    }
                }
            }
        }
    }, [categoryId, topicId, subTopicId, categories, lessonCache, cacheLesson]);

    const handleLoadQuiz = async (topic: Topic, subTopic: SubTopic) => {
        if (quizQuestions.length > 0) return; // Already loaded

        setIsQuizLoading(true);
        try {
            const scope = subTopic.title.includes('Grand') ? 'course'
                : subTopic.title.includes('Module') ? 'module'
                    : 'lesson';

            const questions = await generateQuiz(topic, subTopic, scope);
            setQuizQuestions(questions);
        } catch (error) {
            console.error("Failed to load quiz", error);
        } finally {
            setIsQuizLoading(false);
        }
    };

    const handleSubmitQuiz = async () => {
        if (!currentTopic || !currentSubTopic) return;
        setIsSubmittingQuiz(true);
        try {
            const result = await evaluateQuiz(currentTopic, currentSubTopic, quizQuestions, userAnswers);
            setQuizResult(result);
        } catch (error) {
            console.error("Quiz submission failed", error);
        } finally {
            setIsSubmittingQuiz(false);
        }
    };

    // Load personal notes, highlights, and edited content from localStorage
    useEffect(() => {
        if (!categoryId || !topicId) return;

        const storageKey = `${categoryId}-${topicId}`;

        // Load personal notes
        const savedPersonalNotes = localStorage.getItem(`personal-notes-${storageKey}`);
        if (savedPersonalNotes) {
            setPersonalNotes(savedPersonalNotes);
        }

        // Load highlights
        const savedHighlights = localStorage.getItem(`highlights-${storageKey}`);
        if (savedHighlights) {
            setHighlights(JSON.parse(savedHighlights));
        }

        // Load edited AI notes
        const savedEditedContent = localStorage.getItem(`edited-ai-notes-${storageKey}`);
        if (savedEditedContent) {
            setEditedContent(savedEditedContent);
        }
    }, [categoryId, topicId]);

    // Auto-save personal notes
    useEffect(() => {
        if (!categoryId || !topicId || !personalNotes) return;

        const timer = setTimeout(() => {
            const storageKey = `${categoryId}-${topicId}`;
            localStorage.setItem(`personal-notes-${storageKey}`, personalNotes);
        }, 2000); // Auto-save after 2 seconds of inactivity

        return () => clearTimeout(timer);
    }, [personalNotes, categoryId, topicId]);

    const handleComplete = () => {
        if (categoryId && topicId && currentTopic) {
            currentTopic.subtopics.forEach(sub => {
                markSubTopicCompleted(categoryId, topicId, sub.id);
            });
            navigate(`/category/${categoryId}`);
        }
    };

    // Handler functions for notes features
    // useEffect for Ctrl+H shortcut
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'h') {
                e.preventDefault();
                handleAddHighlight();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [categoryId, topicId, highlights]); // Dependencies for handleAddHighlight

    const personalNotesRef = useRef<HTMLTextAreaElement>(null);

    const insertMarkdown = (syntax: string, placeholder: string = "") => {
        if (!personalNotesRef.current) return;

        const textarea = personalNotesRef.current;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const text = textarea.value;
        const selectedText = text.substring(start, end) || placeholder;

        const newText = text.substring(0, start) + syntax + selectedText + (syntax === '-' ? '' : syntax) + text.substring(end);

        setPersonalNotes(newText);

        // Restore focus and cursor
        setTimeout(() => {
            textarea.focus();
            const newCursorPos = start + syntax.length + selectedText.length + (syntax === '-' ? 0 : syntax.length);
            textarea.setSelectionRange(newCursorPos, newCursorPos);
        }, 0);
    };

    const handleAddHighlight = () => {
        const selection = window.getSelection();
        if (!selection || selection.toString().trim().length === 0) return;

        const text = selection.toString().trim();
        const range = selection.getRangeAt(0);
        const context = range.startContainer.textContent?.substring(0, 100) || "";

        const newHighlight = {
            id: Date.now().toString(),
            text,
            context
        };

        const updatedHighlights = [...highlights, newHighlight];
        setHighlights(updatedHighlights);

        // Save to localStorage
        if (categoryId && topicId) {
            const storageKey = `${categoryId}-${topicId}`;
            localStorage.setItem(`highlights-${storageKey}`, JSON.stringify(updatedHighlights));
        }

        // Clear selection
        selection.removeAllRanges();
    };

    const handleDeleteHighlight = (id: string) => {
        const updatedHighlights = highlights.filter(h => h.id !== id);
        setHighlights(updatedHighlights);

        // Save to localStorage
        if (categoryId && topicId) {
            const storageKey = `${categoryId}-${topicId}`;
            localStorage.setItem(`highlights-${storageKey}`, JSON.stringify(updatedHighlights));
        }
    };

    const handleSaveEditedNotes = () => {
        if (!categoryId || !topicId) return;

        const storageKey = `${categoryId}-${topicId}`;
        localStorage.setItem(`edited-ai-notes-${storageKey}`, editedContent);
        setContent(editedContent);
        setIsEditingAINotes(false);
    };

    const handleRestoreOriginalNotes = () => {
        if (!categoryId || !topicId) return;

        const storageKey = `${categoryId}-${topicId}`;
        localStorage.removeItem(`edited-ai-notes-${storageKey}`);
        setEditedContent("");
        setIsEditingAINotes(false);

        // Reload original content from cache
        const contentKey = `${categoryId}-${topicId}`;
        if (lessonCache[contentKey]) {
            setContent(lessonCache[contentKey].markdown);
        }
    };

    const handleToggleEditMode = () => {
        if (!isEditingAINotes) {
            // Entering edit mode - use edited content if exists, otherwise use current content
            setEditedContent(editedContent || content);
        }
        setIsEditingAINotes(!isEditingAINotes);
    };

    const handleGetAIRecommendation = async () => {
        if (!currentTopic) return;
        setIsGeneratingNotes(true);
        try {
            const { generateWithFallback } = await import("@/lib/ai-service");
            const prompt = `Find the BEST YouTube tutorial video for: "${currentTopic.title}". Return ONLY the full YouTube URL.`;
            const aiResponse = await generateWithFallback(prompt);
            const urlMatch = aiResponse.match(/https:\/\/(?:www\.)?youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})/);

            if (urlMatch) {
                setCustomUrl(urlMatch[0]);
                setVideoId(urlMatch[1]);
                setShowUrlInput(false);
            } else {
                const results = await searchVideos(`${currentTopic.title} tutorial`, 1);
                if (results.videos.length > 0) {
                    const videoUrl = `https://www.youtube.com/watch?v=${results.videos[0].id}`;
                    setCustomUrl(videoUrl);
                    setVideoId(results.videos[0].id);
                    setShowUrlInput(false);
                }
            }
        } catch (error) {
            console.error("AI recommendation failed:", error);
        } finally {
            setIsGeneratingNotes(false);
        }
    };

    const handleGenerateNotes = async () => {
        if (!currentTopic || !videoId) return;
        setIsGeneratingNotes(true);
        try {
            const { generateVideoNotes } = await import("@/lib/ai-service");
            const newNotes = await generateVideoNotes(currentTopic.title, "Selected Video");
            setVideoNotes(newNotes);
        } catch (error) {
            console.error("Failed to generate notes", error);
        } finally {
            setIsGeneratingNotes(false);
        }
    };

    const handleDownloadNotes = () => {
        const aiNotes = videoNotes || content || "No AI Notes generated.";
        const personal = personalNotes || "No personal notes.";
        const highlightsList = highlights.length > 0
            ? highlights.map(h => `- ${h.text}${h.context ? ` (Context: ${h.context})` : ''}`).join('\n')
            : "No highlights saved.";

        const fullContent = `
# ${currentTopic?.title} - Complete Notes

## AI Notes
${aiNotes}

---

## Personal Notes
${personal}

---

## Highlights
${highlightsList}
        `.trim();

        const element = document.createElement("a");
        const file = new Blob([fullContent], { type: 'text/markdown' });
        element.href = URL.createObjectURL(file);
        element.download = `${currentTopic?.title}-notes.md`;
        document.body.appendChild(element);
        element.click();
        document.body.removeChild(element);
    };

    if (!currentTopic) return <div>Topic not found</div>;

    return (
        <div className="fixed inset-0 bg-background flex flex-col">
            {/* Top Bar */}
            <div className="h-12 bg-card border-b flex items-center gap-2 px-4 shrink-0 z-10">
                <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="gap-2">
                    <ArrowLeft className="h-4 w-4" />
                    Back
                </Button>
                <div className="flex-1 text-center font-semibold truncate px-4">
                    {currentTopic.title}
                </div>
                <Button
                    variant={showNotes && !showVideo && !showTutor ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                        setShowNotes(true);
                        setShowVideo(false);
                        setShowTutor(false);
                        setShowAllPanels(false);
                    }}
                    className="gap-2"
                >
                    <BookOpen className="h-4 w-4" />
                    Notes
                </Button>
                <Button
                    variant={showVideo && !showNotes && !showTutor ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                        setShowNotes(false);
                        setShowVideo(true);
                        setShowTutor(false);
                        setShowAllPanels(false);
                    }}
                    className="gap-2"
                >
                    <Video className="h-4 w-4" />
                    Video
                </Button>
                <Button
                    variant={showTutor && !showNotes && !showVideo && !showQuiz ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                        setShowNotes(false);
                        setShowVideo(false);
                        setShowTutor(true);
                        setShowPersonalNotes(false);
                        setShowQuiz(false);
                        setShowAllPanels(false);
                    }}
                    className="gap-2"
                >
                    <MessageSquare className="h-4 w-4" />
                    AI Tutor
                </Button>
                <Button
                    variant={showQuiz && !showNotes && !showVideo && !showTutor ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                        // Load quiz if empty
                        if (quizQuestions.length === 0 && currentTopic && currentSubTopic) {
                            handleLoadQuiz(currentTopic, currentSubTopic);
                        }
                        setShowNotes(false);
                        setShowVideo(false);
                        setShowTutor(false);
                        setShowPersonalNotes(false);
                        setShowQuiz(true);
                        setShowAllPanels(false);
                    }}
                    className="gap-2"
                >
                    <BrainCircuit className="h-4 w-4" />
                    Quiz
                </Button>
                <Button
                    variant={showPersonalNotes && !showNotes && !showVideo && !showTutor && !showQuiz ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                        setShowNotes(false);
                        setShowVideo(false);
                        setShowTutor(false);
                        setShowQuiz(false);
                        setShowPersonalNotes(true);
                        setShowAllPanels(false);
                    }}
                    className="gap-2"
                >
                    <BookOpen className="h-4 w-4" />
                    Personal Notes
                </Button>
                <Button
                    variant={showAllPanels ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                        setShowNotes(true);
                        setShowVideo(true);
                        setShowTutor(true);
                        setShowQuiz(false);
                        setShowPersonalNotes(true);
                        setShowAllPanels(true);
                    }}
                    className="gap-2 mr-2"
                >
                    <Layout className="h-4 w-4" />
                    All Panels
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                        // Clear specific subtopic content
                        const subId = subTopicId || (currentTopic?.subtopics[0]?.id);
                        if (subId) {
                            const contentKey = `${categoryId}-${topicId}-${subId}`;
                            clearLessonCache(contentKey);
                            window.location.reload();
                        }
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

            {/* Main Layout */}
            <div className="flex-1 flex overflow-hidden">
                {/* AI Notes Panel */}
                {showNotes && (
                    <div className={`notes-panel ${showAllPanels || (showNotes && showVideo) || (showNotes && showPersonalNotes) ? 'border-r' : 'flex-1'} bg-gradient-to-b from-card to-card/50 flex flex-col shrink-0`} style={(showAllPanels || (showNotes && showVideo) || (showNotes && showPersonalNotes)) ? { width: `${notesPanelWidth}px` } : {}}>
                        <div className="flex items-center justify-between px-4 py-3 border-b bg-primary/10 backdrop-blur-sm">
                            <div className="flex items-center gap-2">
                                <BookOpen className="h-5 w-5 text-primary" />
                                <h3 className="font-semibold text-primary text-lg">AI Notes</h3>
                            </div>
                            {(showAllPanels || (showNotes && showVideo) || (showNotes && showPersonalNotes) || (showNotes && showTutor)) && (
                                <div className="flex items-center gap-1">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 w-7 p-0"
                                        onClick={() => setNotesPanelWidth(Math.max(250, notesPanelWidth - 50))}
                                        title="Decrease width"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 w-7 p-0"
                                        onClick={() => setNotesPanelWidth(Math.min(600, notesPanelWidth + 50))}
                                        title="Increase width"
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 w-7 p-0 ml-1 text-muted-foreground hover:text-foreground"
                                        onClick={() => setShowNotes(false)}
                                        title="Close Notes Panel"
                                    >
                                        ✕
                                    </Button>
                                </div>
                            )}
                        </div>

                        {/* Edit Controls */}
                        <div className="px-4 py-2 border-b flex items-center gap-2 bg-muted/30">
                            <Button
                                variant={isEditingAINotes ? 'default' : 'outline'}
                                size="sm"
                                onClick={handleToggleEditMode}
                            >
                                {isEditingAINotes ? 'Cancel' : 'Edit'}
                            </Button>
                            {!isEditingAINotes && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onMouseDown={(e) => {
                                        e.preventDefault(); // Prevent focus loss
                                        handleAddHighlight();
                                    }}
                                    title="Select text and click to highlight (or Ctrl+H)"
                                >
                                    Highlight Selected
                                </Button>
                            )}
                            {isEditingAINotes && (
                                <>
                                    <Button
                                        variant="default"
                                        size="sm"
                                        onClick={handleSaveEditedNotes}
                                    >
                                        Save
                                    </Button>
                                    {editedContent && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={handleRestoreOriginalNotes}
                                        >
                                            Restore Original
                                        </Button>
                                    )}
                                </>
                            )}
                        </div>

                        {/* Content Area */}
                        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-card/50">
                            {isLoading ? (
                                <div className="flex flex-col items-center justify-center h-full gap-4">
                                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                                    <p className="text-muted-foreground">Generating your notes...</p>
                                </div>
                            ) : isEditingAINotes ? (
                                <textarea
                                    value={editedContent}
                                    onChange={(e) => setEditedContent(e.target.value)}
                                    className="w-full h-full p-4 bg-background border rounded-lg resize-none font-mono text-sm"
                                    placeholder="Edit your notes here (Markdown supported)..."
                                />
                            ) : content ? (
                                <div className={`prose prose-invert max-w-none ${showAllPanels ? 'prose-sm' : 'prose-lg'}`}>
                                    <ReactMarkdown
                                        components={{
                                            code({ node, inline, className, children, ...props }: any) {
                                                const match = /language-(\w+)/.exec(className || "");
                                                return !inline && match ? (
                                                    <SyntaxHighlighter
                                                        style={vscDarkPlus}
                                                        language={match[1]}
                                                        PreTag="div"
                                                        className="text-sm rounded-lg"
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
                            ) : (
                                <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-4">
                                    <BookOpen className="h-20 w-20 opacity-30" />
                                    <div className="text-center max-w-md">
                                        <h4 className="text-lg font-semibold mb-2">No Notes Yet</h4>
                                        <p className="text-sm">Click the refresh button (🔄) in the top bar to generate AI notes for this topic.</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Video Panel */}
                {showVideo && (
                    <div className={`${showAllPanels ? 'flex-1' : 'flex-1'} flex flex-col bg-card`}>
                        <div className="p-4 border-b space-y-3 relative">
                            {showAllPanels && (
                                <div className="absolute top-2 right-2">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                                        onClick={() => setShowVideo(false)}
                                        title="Close Video Panel"
                                    >
                                        ✕
                                    </Button>
                                </div>
                            )}
                            {(!videoId || showUrlInput) ? (
                                <div className="flex items-center gap-2">
                                    <input
                                        type="text"
                                        value={customUrl}
                                        onChange={(e) => setCustomUrl(e.target.value)}
                                        placeholder="Paste YouTube URL here..."
                                        className="flex-1 px-4 py-2 rounded-lg border bg-background"
                                    />
                                    <Button
                                        onClick={() => {
                                            const match = customUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/);
                                            if (match) {
                                                setVideoId(match[1]);
                                                setShowUrlInput(false);
                                            }
                                        }}
                                        disabled={!customUrl}
                                    >
                                        Load Video
                                    </Button>
                                    {videoId && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setShowUrlInput(false)}
                                        >
                                            Cancel
                                        </Button>
                                    )}
                                </div>
                            ) : (
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-muted-foreground">Video loaded</span>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                            setShowUrlInput(true);
                                            setCustomUrl("");
                                        }}
                                        className="gap-2"
                                    >
                                        <Video className="h-4 w-4" />
                                        Change Video
                                    </Button>
                                </div>
                            )}
                            <div className="flex items-center gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleGetAIRecommendation}
                                    disabled={isGeneratingNotes}
                                    className="gap-2"
                                >
                                    <Sparkles className="h-4 w-4" />
                                    {isGeneratingNotes ? "Finding..." : "AI Recommend"}
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        const searchQuery = encodeURIComponent(`${currentTopic.title} tutorial`);
                                        window.open(`https://www.youtube.com/results?search_query=${searchQuery}`, '_blank');
                                    }}
                                    className="gap-2"
                                >
                                    <ExternalLink className="h-4 w-4" />
                                    Search YouTube
                                </Button>
                                {videoId && (
                                    <>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={handleGenerateNotes}
                                            disabled={isGeneratingNotes}
                                            className="gap-2"
                                        >
                                            <Loader2 className={`h-4 w-4 ${isGeneratingNotes ? 'animate-spin' : ''}`} />
                                            Generate Notes
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={handleDownloadNotes}
                                            className="gap-2"
                                        >
                                            <Download className="h-4 w-4" />
                                            Download
                                        </Button>
                                    </>
                                )}
                            </div>
                        </div>
                        <div className="flex-1 flex items-center justify-center p-6">
                            {videoId ? (
                                <div className="w-full h-full">
                                    <iframe
                                        width="100%"
                                        height="100%"
                                        src={`https://www.youtube.com/embed/${videoId}`}
                                        title="YouTube video player"
                                        frameBorder="0"
                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                        allowFullScreen
                                        className="rounded-lg"
                                    />
                                </div>
                            ) : (
                                <div className="text-center text-muted-foreground">
                                    <Video className="h-16 w-16 mx-auto mb-4 opacity-50" />
                                    <p className="mb-2">Paste a YouTube URL or use AI to find the best video</p>
                                    <Button
                                        variant="outline"
                                        onClick={handleGetAIRecommendation}
                                        disabled={isGeneratingNotes}
                                        className="gap-2 mt-4"
                                    >
                                        <Sparkles className="h-4 w-4" />
                                        Get AI Recommendation
                                    </Button>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Personal Notes Panel */}
                {showPersonalNotes && (
                    <div className={`notes-panel ${showAllPanels || (showPersonalNotes && showVideo) || (showPersonalNotes && showTutor) ? 'border-r' : 'flex-1'} bg-gradient-to-b from-card to-card/50 flex flex-col shrink-0`} style={(showAllPanels || (showPersonalNotes && showVideo)) ? { width: `${personalNotesPanelWidth}px` } : {}}>
                        <div className="flex items-center justify-between px-4 py-3 border-b bg-primary/10 backdrop-blur-sm">
                            <div className="flex items-center gap-2">
                                <BookOpen className="h-5 w-5 text-primary" />
                                <h3 className="font-semibold text-primary text-lg">Personal Notes</h3>
                            </div>
                            {(showAllPanels || (showPersonalNotes && showVideo)) && (
                                <div className="flex items-center gap-1">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 w-7 p-0"
                                        onClick={() => setPersonalNotesPanelWidth(Math.max(250, personalNotesPanelWidth - 50))}
                                        title="Decrease width"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 w-7 p-0"
                                        onClick={() => setPersonalNotesPanelWidth(Math.min(600, personalNotesPanelWidth + 50))}
                                        title="Increase width"
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 w-7 p-0 ml-1 text-muted-foreground hover:text-foreground"
                                        onClick={() => setShowPersonalNotes(false)}
                                        title="Close Personal Notes"
                                    >
                                        ✕
                                    </Button>
                                </div>
                            )}
                        </div>

                        <div className="flex-1 overflow-y-auto custom-scrollbar bg-card/50 p-4 flex flex-col gap-6">
                            {/* Highlights Section (Moved to Top) */}
                            <div className="flex flex-col shrink-0">
                                <Button
                                    variant="ghost"
                                    onClick={() => setShowHighlights(!showHighlights)}
                                    className="justify-between w-full font-semibold text-sm text-muted-foreground mb-2 flex items-center gap-2 hover:bg-muted/50 p-2 h-auto"
                                >
                                    <div className="flex items-center gap-2">
                                        <Star className="h-4 w-4 text-yellow-400" />
                                        HIGHLIGHTS ({highlights.length})
                                    </div>
                                    <ChevronRight className={`h-4 w-4 transition-transform duration-200 ${showHighlights ? 'rotate-90' : ''}`} />
                                </Button>

                                {showHighlights && (
                                    highlights.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center h-40 text-muted-foreground gap-2 p-6 border-2 border-dashed rounded-lg bg-muted/20 animate-in fade-in slide-in-from-top-2 duration-200 mb-4">
                                            <Star className="h-8 w-8 opacity-30" />
                                            <p className="text-xs text-center">Select text in AI Notes and click "Highlight Selected" to save here.</p>
                                        </div>
                                    ) : (
                                        <div className="h-64 overflow-y-auto pr-2 custom-scrollbar border rounded-lg bg-card/30 mb-4 animate-in fade-in slide-in-from-top-2 duration-200">
                                            <div className="space-y-3 p-2">
                                                {highlights.map((highlight) => (
                                                    <div key={highlight.id} className="p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg group relative hover:shadow-md transition-all">
                                                        <div className="flex items-start justify-between gap-2">
                                                            <div className="flex-1">
                                                                <p className="text-sm font-medium text-yellow-200 line-clamp-3 group-hover:line-clamp-none transition-all">{highlight.text}</p>
                                                                {highlight.context && (
                                                                    <p className="text-xs text-muted-foreground mt-1 truncate border-l-2 border-primary/20 pl-2">
                                                                        {highlight.context}
                                                                    </p>
                                                                )}
                                                            </div>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() => handleDeleteHighlight(highlight.id)}
                                                                className="h-6 w-6 p-0 text-red-400 hover:text-red-300 opacity-0 group-hover:opacity-100 transition-opacity absolute top-2 right-2 bg-background/80 shadow-sm"
                                                                title="Delete highlight"
                                                            >
                                                                ✕
                                                            </Button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )
                                )}
                            </div>

                            {/* Personal Notes Section (Fills remaining space) */}
                            <div className="flex flex-col flex-1 min-h-0">
                                <div className="flex items-center justify-between mb-2">
                                    <h4 className="font-semibold text-sm text-muted-foreground flex items-center gap-2">
                                        <Edit3 className="h-4 w-4" /> YOUR NOTES
                                    </h4>
                                    <div className="text-xs text-muted-foreground">
                                        Auto-saves every 2s • {personalNotes.length} chars
                                    </div>
                                </div>

                                <div className="flex gap-1 bg-muted/50 p-1 rounded-md mb-2 w-fit">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 w-6 p-0 hover:bg-background"
                                        onClick={() => insertMarkdown('**', 'bold text')}
                                        title="Bold (Ctrl+B)"
                                    >
                                        <Bold className="h-3 w-3" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 w-6 p-0 hover:bg-background"
                                        onClick={() => insertMarkdown('*', 'italic text')}
                                        title="Italic (Ctrl+I)"
                                    >
                                        <Italic className="h-3 w-3" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 w-6 p-0 hover:bg-background"
                                        onClick={() => insertMarkdown('- ', 'list item')}
                                        title="List"
                                    >
                                        <List className="h-3 w-3" />
                                    </Button>
                                </div>

                                <textarea
                                    ref={personalNotesRef}
                                    value={personalNotes}
                                    onChange={(e) => setPersonalNotes(e.target.value)}
                                    className="flex-1 p-4 bg-background border rounded-lg resize-none focus:ring-2 focus:ring-primary/50 transition-all font-mono text-sm"
                                    placeholder="Write your personal notes here... (Markdown supported)"
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* Quiz Panel */}
                {showQuiz && (
                    <div className={`quiz-panel ${showAllPanels ? 'border-r' : 'flex-1'} bg-card flex flex-col shrink-0`} style={showAllPanels ? { width: '400px' } : {}}>
                        <div className="flex items-center justify-between px-4 py-3 border-b bg-primary/5">
                            <div className="flex items-center gap-2">
                                <BrainCircuit className="h-5 w-5 text-primary" />
                                <h3 className="font-semibold text-primary text-lg">
                                    {quizResult ? "Quiz Results" : "Mastery Quiz"}
                                </h3>
                            </div>
                            {quizQuestions.length > 0 && !quizResult && (
                                <Badge variant="secondary">
                                    {Object.keys(userAnswers).length}/{quizQuestions.length} Answered
                                </Badge>
                            )}
                            {showAllPanels && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 w-7 p-0 ml-2 text-muted-foreground hover:text-foreground"
                                    onClick={() => setShowQuiz(false)}
                                    title="Close Quiz Panel"
                                >
                                    ✕
                                </Button>
                            )}
                        </div>

                        <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
                            {isQuizLoading ? (
                                <div className="flex flex-col items-center justify-center h-full gap-4">
                                    <Loader2 className="h-10 w-10 animate-spin text-primary" />
                                    <p className="text-muted-foreground">Generating unique questions for your level...</p>
                                </div>
                            ) : quizResult ? (
                                <div className="space-y-6">
                                    {/* Result Header */}
                                    <div className={`p-6 rounded-xl border-2 text-center ${(quizResult.score / quizResult.maxScore) > 0.7
                                        ? "border-green-500 bg-green-500/10"
                                        : "border-orange-500 bg-orange-500/10"
                                        }`}>
                                        <h2 className="text-3xl font-bold mb-2">
                                            {quizResult.score} / {quizResult.maxScore}
                                        </h2>
                                        <p className="text-lg font-medium opacity-90">
                                            {(quizResult.score / quizResult.maxScore) > 0.7 ? "Excellent Mastery! 🌟" : "Needs Review 📚"}
                                        </p>
                                    </div>

                                    {/* Feedback & Suggestions */}
                                    <div className="space-y-4">
                                        <h4 className="font-semibold flex items-center gap-2">
                                            <MessageSquare className="h-4 w-4" /> AI Feedback
                                        </h4>
                                        <div className="prose prose-sm dark:prose-invert bg-muted/30 p-4 rounded-lg">
                                            <ReactMarkdown>{quizResult.feedback}</ReactMarkdown>
                                        </div>

                                        <div className="grid gap-2">
                                            {quizResult.suggestions.map((tip, idx) => (
                                                <div key={idx} className="flex gap-2 text-sm text-muted-foreground p-2 bg-muted/20 rounded">
                                                    <Sparkles className="h-4 w-4 text-yellow-500 shrink-0" />
                                                    {tip}
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Productive Notes */}
                                    <div className="border-t pt-6">
                                        <div className="flex items-center justify-between mb-4">
                                            <h4 className="font-semibold text-lg flex items-center gap-2 text-primary">
                                                <BookOpen className="h-5 w-5" /> Productive Notes
                                            </h4>
                                            <Button variant="outline" size="sm" onClick={() => {
                                                const blob = new Blob([quizResult.productiveNotes], { type: 'text/markdown' });
                                                const url = URL.createObjectURL(blob);
                                                const a = document.createElement('a');
                                                a.href = url;
                                                a.download = `Review-Notes-${new Date().toISOString()}.md`;
                                                a.click();
                                            }}>
                                                <Download className="h-4 w-4 mr-2" /> Save Notes
                                            </Button>
                                        </div>
                                        <div className="prose prose-invert max-w-none bg-card/50 p-6 rounded-xl border shadow-sm">
                                            <ReactMarkdown components={{
                                                code({ node, inline, className, children, ...props }: any) {
                                                    const match = /language-(\w+)/.exec(className || "");
                                                    return !inline && match ? (
                                                        <SyntaxHighlighter
                                                            style={vscDarkPlus}
                                                            language={match[1]}
                                                            PreTag="div"
                                                            className="text-sm rounded-lg"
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
                                            }}>
                                                {quizResult.productiveNotes}
                                            </ReactMarkdown>
                                        </div>
                                    </div>

                                    <Button
                                        variant="outline"
                                        onClick={() => {
                                            setQuizResult(null);
                                            setQuizQuestions([]);
                                            setUserAnswers({});
                                            handleLoadQuiz(currentTopic!, currentSubTopic!);
                                        }}
                                        className="w-full h-11 border-dashed hover:border-solid hover:bg-muted/50 transition-all font-medium"
                                    >
                                        Retake Quiz (New Questions)
                                    </Button>
                                </div>
                            ) : (
                                <div className="space-y-8">
                                    {quizQuestions.map((q, idx) => (
                                        <div key={q.id} className="space-y-3 p-4 border rounded-xl bg-card/50">
                                            <div className="flex gap-3">
                                                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary text-sm font-bold shrink-0">
                                                    {idx + 1}
                                                </span>
                                                <div className="space-y-3 flex-1">

                                                    {/* Question Header & Type Badge */}
                                                    <div className="flex items-center justify-between">
                                                        <Badge variant="outline" className="capitalize text-xs">
                                                            {q.type.replace('_', ' ')}
                                                        </Badge>
                                                        {q.type === 'listening' && (
                                                            <Button
                                                                size="sm"
                                                                variant="ghost"
                                                                onClick={() => {
                                                                    const utterance = new SpeechSynthesisUtterance(q.audioScript || q.question);
                                                                    utterance.rate = 0.9;
                                                                    window.speechSynthesis.speak(utterance);
                                                                }}
                                                                className="h-8 px-2 gap-1.5 text-primary hover:bg-primary/10 hover:text-primary transition-colors"
                                                            >
                                                                <Volume2 className="h-3.5 w-3.5" />
                                                                <span className="text-xs font-medium">Listen</span>
                                                            </Button>
                                                        )}
                                                    </div>

                                                    <label className="font-medium block text-base leading-relaxed">
                                                        {q.question}
                                                    </label>

                                                    {/* Render Input Based on Type */}
                                                    {q.type === 'mcq' ? (
                                                        <div className="grid gap-2 mt-3">
                                                            {q.options?.map((option, optIdx) => (
                                                                <div
                                                                    key={optIdx}
                                                                    className={`group flex items-center px-4 py-3 rounded-xl border transition-all duration-200 cursor-pointer ${userAnswers[q.id] === option
                                                                        ? 'border-primary bg-primary/5 ring-1 ring-primary/10'
                                                                        : 'border-border/60 hover:border-primary/30 hover:bg-muted/30'
                                                                        }`}
                                                                    onClick={() => setUserAnswers(prev => ({ ...prev, [q.id]: option }))}
                                                                >
                                                                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center mr-3 transition-colors ${userAnswers[q.id] === option
                                                                        ? 'border-primary bg-primary text-primary-foreground'
                                                                        : 'border-muted-foreground/30 group-hover:border-primary/50'
                                                                        }`}>
                                                                        {userAnswers[q.id] === option && <div className="w-1.5 h-1.5 rounded-full bg-background" />}
                                                                    </div>
                                                                    <span className={`text-sm ${userAnswers[q.id] === option ? 'font-medium text-foreground' : 'text-muted-foreground group-hover:text-foreground'}`}>
                                                                        {option}
                                                                    </span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    ) : q.type === 'listening' ? (
                                                        <div className="space-y-2">
                                                            <p className="text-xs text-muted-foreground italic">Listen to the audio and type your answer/summary below.</p>
                                                            <textarea
                                                                value={userAnswers[q.id] || ''}
                                                                onChange={(e) => setUserAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                                                                className="w-full min-h-[100px] p-4 bg-background border rounded-lg resize-y focus:ring-2 ring-primary/20"
                                                                placeholder="Type what you heard or answer the question..."
                                                            />
                                                        </div>
                                                    ) : q.type === 'code' ? (
                                                        <textarea
                                                            value={userAnswers[q.id] || ''}
                                                            onChange={(e) => setUserAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                                                            className="w-full min-h-[150px] font-mono text-sm p-4 bg-background border rounded-lg resize-y focus:ring-2 ring-primary/20"
                                                            placeholder="// Write your code here..."
                                                        />
                                                    ) : (
                                                        <textarea
                                                            value={userAnswers[q.id] || ''}
                                                            onChange={(e) => setUserAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                                                            className="w-full min-h-[100px] p-4 bg-background border rounded-lg resize-y focus:ring-2 ring-primary/20 placeholder:text-muted-foreground/50"
                                                            placeholder="Type your answer explanation..."
                                                        />
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))}

                                    <div className="pt-4 border-t sticky bottom-0 bg-card/95 backdrop-blur-sm pb-4">
                                        <Button
                                            size="lg"
                                            className="w-full h-11 text-base font-medium shadow-sm hover:shadow-md transition-all active:scale-[0.99]"
                                            onClick={handleSubmitQuiz}
                                            disabled={isSubmittingQuiz || Object.keys(userAnswers).length < quizQuestions.length}
                                        >
                                            {isSubmittingQuiz ? (
                                                <>
                                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                                    Evaluating...
                                                </>
                                            ) : (
                                                `Submit Answers (${Object.keys(userAnswers).length}/${quizQuestions.length})`
                                            )}
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* AI Tutor Panel */}
                {showTutor && (
                    <div className={`tutor-panel ${showAllPanels ? 'border-l' : 'flex-1'} bg-card flex flex-col shrink-0`} style={showAllPanels ? { width: `${tutorPanelWidth}px` } : {}}>
                        <div className="flex items-center justify-between px-4 py-3 border-b bg-muted/50">
                            <div className="flex items-center gap-2">
                                <MessageSquare className="h-5 w-5 text-primary" />
                                <h3 className="font-semibold">AI Tutor</h3>
                            </div>
                            <div className="flex items-center gap-1">
                                {showAllPanels && (
                                    <>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="h-7 w-7 p-0"
                                            onClick={() => setTutorPanelWidth(Math.max(300, tutorPanelWidth - 50))}
                                            title="Decrease width"
                                        >
                                            <ChevronLeft className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="h-7 w-7 p-0"
                                            onClick={() => setTutorPanelWidth(Math.min(600, tutorPanelWidth + 50))}
                                            title="Increase width"
                                        >
                                            <ChevronRight className="h-4 w-4" />
                                        </Button>
                                    </>
                                )}
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                        setShowTutor(false);
                                        if (showAllPanels) {
                                            setShowNotes(true);
                                            setShowVideo(true);
                                            setShowAllPanels(false);
                                        } else {
                                            setShowNotes(true);
                                            setShowVideo(false);
                                            setShowAllPanels(false);
                                        }
                                    }}
                                    title="Close AI Tutor"
                                >
                                    ✕
                                </Button>
                            </div>
                        </div>
                        <div className="flex-1 overflow-hidden">
                            <DoubtSolver
                                topicTitle={currentTopic.title}
                                contextContent={content}
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* Floating Voice Button */}
            <FloatingVoiceButton
                topicTitle={currentTopic.title}
                contextContent={content}
                defaultMinimized={true}
            />
        </div>
    );
}
