import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { useAppStore } from "@/store/useAppStore";
import { generateLessonContent, generateQuiz, evaluateQuiz, type QuizQuestion, type QuizEvaluation } from "@/lib/ai-service";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2, MessageSquare, BookOpen, ChevronLeft, ChevronRight, ExternalLink, Video, Layout, Sparkles, Download, Edit3, Star, Bold, Italic, List, BrainCircuit, Clock, Play, Pause, Users } from "lucide-react";
import { DoubtSolver } from "@/components/DoubtSolver";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { InteractiveCodeBlock } from "@/components/ui/InteractiveCodeBlock";
import type { Topic, SubTopic } from "@/types";
import { cn } from "@/lib/utils";
import { SEO } from "@/components/SEO";

// Simple hook to detect mobile breakpoint
const useIsMobile = () => {
    const [isMobile, setIsMobile] = useState(false);
    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);
    return isMobile;
};

export default function LessonView() {
    const { categoryId, topicId, subTopicId } = useParams();
    const navigate = useNavigate();
    const isMobile = useIsMobile();

    const { categories, lessonCache, cacheLesson, clearLessonCache, markSubTopicCompleted, logTime } = useAppStore();

    // Timer State
    const [elapsedSeconds, setElapsedSeconds] = useState(0);
    const [isTimerRunning, setIsTimerRunning] = useState(true); // Auto-start
    const [showTimeLogDialog, setShowTimeLogDialog] = useState(false);
    const [manualTimeInput, setManualTimeInput] = useState("0");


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

    // Force disable "All Panels" on mobile
    useEffect(() => {
        if (isMobile && showAllPanels) {
            setShowAllPanels(false);
            // Default to Notes view if we were in all panels mode
            setShowNotes(true);
            setShowVideo(false);
            setShowTutor(false);
            setShowPersonalNotes(false);
            setShowQuiz(false);
        }
    }, [isMobile, showAllPanels]);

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

    // AI Context State
    const [focusedCode, setFocusedCode] = useState<string | undefined>(undefined);


    // Timer Effect
    useEffect(() => {
        let interval: any;
        if (isTimerRunning) {
            interval = setInterval(() => {
                setElapsedSeconds(prev => prev + 1);
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [isTimerRunning]);

    // Format helper
    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };



    const handleManualLogOnly = () => {
        if (!categoryId || !topicId || !currentSubTopic) return;
        const minutes = parseInt(manualTimeInput) || 0;
        if (minutes > 0) {
            logTime(categoryId, topicId, currentSubTopic.id, minutes);
        }
        markSubTopicCompleted(categoryId, topicId, currentSubTopic.id);
        setShowTimeLogDialog(false);
        navigate(`/category/${categoryId}`);
    };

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
        // Pause timer on complete click
        setIsTimerRunning(false);
        setManualTimeInput(Math.ceil(elapsedSeconds / 60).toString());
        setShowTimeLogDialog(true);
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
            const { getVideoForTopic } = await import("@/lib/youtube-ai-service");
            const recommendedId = await getVideoForTopic(currentTopic.title);

            if (recommendedId) {
                setVideoId(recommendedId);
                if (!recommendedId.startsWith('SEARCH:')) {
                    setCustomUrl(`https://www.youtube.com/watch?v=${recommendedId}`);
                }
                setShowUrlInput(false);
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

    const switchPanel = (panel: 'notes' | 'video' | 'tutor' | 'quiz' | 'personal') => {
        setShowNotes(panel === 'notes');
        setShowVideo(panel === 'video');
        setShowTutor(panel === 'tutor');
        setShowQuiz(panel === 'quiz');
        setShowPersonalNotes(panel === 'personal');
        setShowAllPanels(false);
    };

    if (!currentTopic) return <div>Topic not found</div>;

    return (
        <div className="fixed inset-0 bg-background flex flex-col">
            <SEO
                title={currentTopic ? `${currentTopic.title} | ${currentSubTopic?.title || 'Lesson'}` : "Lesson View"}
                description={currentSubTopic?.title ? `Learn about ${currentSubTopic.title} in our comprehensive ${currentTopic?.title} course.` : "Deep dive into your personalized learning path."}
            />
            {/* Top Bar - Responsive split: Mobile vs Desktop */}
            <div className="h-14 md:h-12 bg-card border-b flex items-center gap-2 px-3 md:px-4 shrink-0 z-10 transition-all">
                <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="gap-2 shrink-0">
                    <ArrowLeft className="h-4 w-4" />
                    <span className="hidden md:inline">Back</span>
                </Button>

                {/* Mobile Header Title Area */}
                <div className="flex-1 min-w-0 md:hidden flex flex-col px-2">
                    <span className="font-semibold text-sm truncate">{currentTopic.title}</span>
                    <span className="text-xs text-muted-foreground truncate">{currentSubTopic?.title}</span>
                </div>

                {/* Desktop Header Title Area */}
                <div className="flex-1 text-center font-semibold truncate px-4 hidden md:flex items-center justify-center gap-4">
                    <span>{currentTopic.title}</span>
                    {/* Timer Badge */}
                    <div className="flex items-center gap-2 bg-muted/50 px-2 py-1 rounded-md text-xs font-normal border">
                        <Clock className="h-3 w-3 text-blue-500" />
                        <span className="font-mono w-[36px] text-center">{formatTime(elapsedSeconds)}</span>
                        <button onClick={() => setIsTimerRunning(!isTimerRunning)} className="hover:text-primary">
                            {isTimerRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                        </button>
                    </div>
                </div>

                {/* Mobile Timer Compact */}
                <div className="md:hidden flex items-center gap-2 mr-2">
                    <div className="bg-muted/50 px-2 py-1 rounded-md text-xs font-mono border">
                        {formatTime(elapsedSeconds)}
                    </div>
                </div>

                {/* Community Link (Resolves "Where is video meeting in study?") */}
                <Button
                    variant="ghost"
                    size="sm"
                    className="hidden lg:flex items-center gap-2 text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 mr-2"
                    onClick={() => navigate('/groups')}
                    title="Find a Study Group or Video Meeting"
                >
                    <Users className="h-4 w-4" />
                    <span>Study Groups</span>
                </Button>

                {/* Desktop Navigation Buttons */}
                <div className="hidden md:flex items-center gap-2">
                    <Button
                        variant={showNotes && !showVideo && !showTutor ? "default" : "outline"}
                        size="sm"
                        onClick={() => switchPanel('notes')}
                        className="gap-2"
                    >
                        <BookOpen className="h-4 w-4" />
                        Notes
                    </Button>
                    <Button
                        variant={showVideo && !showNotes && !showTutor ? "default" : "outline"}
                        size="sm"
                        onClick={() => switchPanel('video')}
                        className="gap-2"
                    >
                        <Video className="h-4 w-4" />
                        Video
                    </Button>
                    <Button
                        variant={showTutor && !showNotes && !showVideo && !showQuiz ? "default" : "outline"}
                        size="sm"
                        onClick={() => switchPanel('tutor')}
                        className="gap-2"
                    >
                        <MessageSquare className="h-4 w-4" />
                        AI Tutor
                    </Button>
                    <Button
                        variant={showQuiz && !showNotes && !showVideo && !showTutor ? "default" : "outline"}
                        size="sm"
                        onClick={() => {
                            if (quizQuestions.length === 0 && currentTopic && currentSubTopic) {
                                handleLoadQuiz(currentTopic, currentSubTopic);
                            }
                            switchPanel('quiz');
                        }}
                        className="gap-2"
                    >
                        <BrainCircuit className="h-4 w-4" />
                        Quiz
                    </Button>
                    <Button
                        variant={showPersonalNotes && !showNotes && !showVideo && !showTutor && !showQuiz ? "default" : "outline"}
                        size="sm"
                        onClick={() => switchPanel('personal')}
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
                </div>

                <Button size="sm" onClick={handleComplete} className="bg-green-600 hover:bg-green-700 whitespace-nowrap">
                    {isMobile ? <span className="text-xs">Done</span> : "Complete"}
                </Button>
            </div>

            {/* Main Layout */}
            <div className="flex-1 flex overflow-hidden relative pb-16 md:pb-0">
                {/* AI Notes Panel */}
                {showNotes && (
                    <div
                        className={cn(
                            "notes-panel bg-gradient-to-b from-card to-card/50 flex flex-col shrink-0 transition-all",
                            (showAllPanels || (showNotes && showVideo) || (showNotes && showPersonalNotes)) ? 'border-r' : 'flex-1',
                            isMobile ? 'w-full absolute inset-0 z-0' : ''
                        )}
                        style={(showAllPanels || (showNotes && showVideo) || (showNotes && showPersonalNotes)) && !isMobile ? { width: `${notesPanelWidth}px` } : {}}
                    >
                        <div className="flex items-center justify-between px-4 py-3 border-b bg-primary/10 backdrop-blur-sm">
                            <div className="flex items-center gap-2">
                                <BookOpen className="h-5 w-5 text-primary" />
                                <h3 className="font-semibold text-primary text-lg">AI Notes</h3>
                            </div>
                            {(showAllPanels || (showNotes && showVideo) || (showNotes && showPersonalNotes) || (showNotes && showTutor)) && !isMobile && (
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
                        <div className="px-4 py-2 border-b flex items-center gap-2 bg-muted/30 overflow-x-auto">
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
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                    const subId = subTopicId || (currentTopic?.subtopics[0]?.id);
                                    if (subId) {
                                        const contentKey = `${categoryId}-${topicId}-${subId}`;
                                        clearLessonCache(contentKey);
                                        window.location.reload();
                                    }
                                }}
                                title="Regenerate"
                            >
                                <Loader2 className="h-4 w-4" />
                            </Button>
                        </div>

                        {/* Content Area */}
                        <div className="flex-1 overflow-y-auto p-4 md:p-6 custom-scrollbar bg-card/50">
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
                                                const language = match ? match[1] : 'text';

                                                if (!inline && match) {
                                                    return (
                                                        <InteractiveCodeBlock
                                                            language={language}
                                                            initialCode={String(children).replace(/\n$/, "")}
                                                            onAskAI={(code) => {
                                                                setFocusedCode(code);
                                                                setShowTutor(true);
                                                                if (!showAllPanels && isMobile) {
                                                                    switchPanel('tutor');
                                                                }
                                                            }}
                                                        />
                                                    );
                                                }
                                                return (
                                                    <code className={className} {...props}>
                                                        {children}
                                                    </code>
                                                );
                                            },
                                            blockquote: ({ children }) => {
                                                // Check content to determine type (Tip, Warning, Note)
                                                // We can't easily parse children here if it's complex, so we'll default to a generic "Callout" style
                                                // The prompt uses > **Tip:** which renders as blockquote > strong.
                                                // We can use CSS to style this nicely.
                                                return (
                                                    <blockquote className="border-l-4 border-primary/50 bg-primary/5 p-4 my-4 rounded-r-lg italic text-muted-foreground shadow-sm">
                                                        {children}
                                                    </blockquote>
                                                );
                                            },
                                            h1: ({ children }) => (
                                                <h1 className="scroll-m-20 text-4xl font-extrabold tracking-tight lg:text-5xl border-b pb-4 mb-8 mt-2 text-primary">
                                                    {children}
                                                </h1>
                                            ),
                                            h2: ({ children }) => (
                                                <h2 className="scroll-m-20 border-b pb-2 text-3xl font-semibold tracking-tight first:mt-0 mb-4 mt-8 text-foreground/90 flex items-center gap-2">
                                                    <span className="w-1.5 h-8 bg-primary rounded-full inline-block"></span>
                                                    {children}
                                                </h2>
                                            ),
                                            h3: ({ children }) => (
                                                <h3 className="scroll-m-20 text-2xl font-semibold tracking-tight mb-3 mt-6 text-foreground/80">
                                                    {children}
                                                </h3>
                                            ),
                                            ul: ({ children }) => (
                                                <ul className="my-6 ml-6 list-none space-y-2">
                                                    {children}
                                                </ul>
                                            ),
                                            li: ({ children }) => (
                                                <li className="flex gap-2 items-start">
                                                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                                                    <span>{children}</span>
                                                </li>
                                            ),
                                            strong: ({ children }) => (
                                                <strong className="font-bold text-primary bg-primary/10 px-1 py-0.5 rounded-md">
                                                    {children}
                                                </strong>
                                            )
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
                    <div className={cn(
                        "flex flex-col bg-card",
                        isMobile ? 'w-full absolute inset-0 z-0' : (showAllPanels ? 'flex-1' : 'flex-1')
                    )}>
                        <div className="p-4 border-b space-y-3 relative">
                            {showAllPanels && !isMobile && (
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
                                <div className="flex flex-col md:flex-row items-center gap-2">
                                    <div className="flex w-full gap-2">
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
                                            Load
                                        </Button>
                                    </div>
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
                                        Change
                                    </Button>
                                </div>
                            )}
                            <div className="flex flex-wrap items-center gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleGetAIRecommendation}
                                    disabled={isGeneratingNotes}
                                    className="gap-2"
                                >
                                    <Sparkles className="h-4 w-4" />
                                    {isGeneratingNotes ? "Finding..." : (isMobile ? "Recommend" : "Recommend Best Video")}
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
                                    Search
                                </Button>
                                {videoId && !videoId.startsWith('SEARCH:') && (
                                    <>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={handleGenerateNotes}
                                            disabled={isGeneratingNotes}
                                            className="gap-2"
                                        >
                                            <Loader2 className={`h-4 w-4 ${isGeneratingNotes ? 'animate-spin' : ''}`} />
                                            Notes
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
                        <div className="flex-1 flex items-center justify-center p-2 md:p-6 bg-black/5">
                            {videoId ? (
                                videoId.startsWith('SEARCH:') ? (
                                    <div className="text-center text-muted-foreground p-4">
                                        <ExternalLink className="h-12 w-12 md:h-16 md:w-16 mx-auto mb-4 opacity-50" />
                                        <h3 className="text-lg font-semibold mb-2">Video Selection Required</h3>
                                        <p className="mb-4 max-w-md mx-auto">
                                            We couldn't automatically verify a single best video for "<strong>{currentTopic.title}</strong>".
                                        </p>
                                        <Button
                                            onClick={() => {
                                                const searchQuery = encodeURIComponent(`${currentTopic.title} tutorial`);
                                                window.open(`https://www.youtube.com/results?search_query=${searchQuery}`, '_blank');
                                            }}
                                        >
                                            Find on YouTube
                                        </Button>
                                    </div>
                                ) : (
                                    <div className="w-full h-full flex flex-col items-center">
                                        <div className="w-full aspect-video rounded-xl overflow-hidden shadow-2xl">
                                            <iframe
                                                width="100%"
                                                height="100%"
                                                src={`https://www.youtube.com/embed/${videoId}`}
                                                title="YouTube video player"
                                                frameBorder="0"
                                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                allowFullScreen
                                            />
                                        </div>
                                        {videoNotes && (
                                            <div className="w-full mt-4 p-4 bg-muted/50 rounded-xl overflow-y-auto max-h-[300px]">
                                                <h4 className="font-semibold mb-2 flex items-center gap-2">
                                                    <Sparkles className="h-4 w-4 text-primary" />
                                                    AI-Generated Video Notes
                                                </h4>
                                                <div className="prose prose-sm prose-invert">
                                                    <ReactMarkdown>{videoNotes}</ReactMarkdown>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )
                            ) : (
                                <div className="text-center text-muted-foreground p-4">
                                    <Video className="h-16 w-16 mx-auto mb-4 opacity-20" />
                                    <p>Load a video to start learning</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* AI Tutor Panel */}
                {showTutor && (
                    <div
                        className={cn(
                            "flex flex-col shrink-0 border-l bg-card",
                            isMobile ? 'w-full absolute inset-0 z-0' : (showAllPanels ? '' : 'flex-1')
                        )}
                        style={(showAllPanels && !isMobile) ? { width: `${tutorPanelWidth}px` } : {}}
                    >
                        <div className="flex items-center justify-between px-4 py-3 border-b bg-card">
                            <h3 className="font-semibold flex items-center gap-2">
                                <MessageSquare className="h-4 w-4 text-purple-500" />
                                AI Tutor
                            </h3>
                            {showAllPanels && !isMobile && (
                                <div className="flex items-center gap-1">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 w-7 p-0"
                                        onClick={() => setTutorPanelWidth(Math.max(300, tutorPanelWidth - 50))}
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 w-7 p-0"
                                        onClick={() => setTutorPanelWidth(Math.min(600, tutorPanelWidth + 50))}
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 w-7 p-0"
                                        onClick={() => setShowTutor(false)}
                                    >
                                        ✕
                                    </Button>
                                </div>
                            )}
                        </div>
                        <div className="flex-1 overflow-hidden">
                            <DoubtSolver
                                topicId={topicId}
                                subTopicId={subTopicId}
                                contextContent={content} // Pass full markdown content as context
                                topicTitle={currentTopic?.title || "Topic"}
                                personalNotes={personalNotes}
                                codeContext={focusedCode}
                            />
                        </div>
                    </div>
                )}

                {/* Personal Notes Panel */}
                {showPersonalNotes && (
                    <div
                        className={cn(
                            "flex flex-col shrink-0 border-l bg-card",
                            isMobile ? 'w-full absolute inset-0 z-0' : 'flex-1'
                        )}
                        style={(showAllPanels && !isMobile) ? { width: `${personalNotesPanelWidth}px` } : {}}
                    >
                        <div className="flex items-center justify-between px-4 py-3 border-b bg-card">
                            <h3 className="font-semibold flex items-center gap-2">
                                <Edit3 className="h-4 w-4 text-orange-500" />
                                Personal Notes
                            </h3>
                            {showAllPanels && !isMobile && (
                                <div className="flex items-center gap-1">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 w-7 p-0"
                                        onClick={() => setPersonalNotesPanelWidth(Math.max(250, personalNotesPanelWidth - 50))}
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 w-7 p-0"
                                        onClick={() => setPersonalNotesPanelWidth(Math.min(600, personalNotesPanelWidth + 50))}
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 w-7 p-0"
                                        onClick={() => setShowPersonalNotes(false)}
                                    >
                                        ✕
                                    </Button>
                                </div>
                            )}
                        </div>

                        {/* Formatting Toolbar */}
                        <div className="flex items-center gap-1 p-2 border-b bg-muted/30 overflow-x-auto">
                            <Button variant="ghost" size="sm" onClick={() => insertMarkdown('**', 'bold')} title="Bold">
                                <Bold className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => insertMarkdown('*', 'italic')} title="Italic">
                                <Italic className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => insertMarkdown('\n- ', 'item')} title="List">
                                <List className="h-4 w-4" />
                            </Button>
                            <div className="w-px h-4 bg-border mx-1" />
                            <Button variant="ghost" size="sm" onClick={() => setShowHighlights(!showHighlights)} className={showHighlights ? "bg-accent" : ""}>
                                <Star className={cn("h-4 w-4 mr-2", showHighlights ? "fill-yellow-400 text-yellow-400" : "")} />
                                Highlights
                            </Button>
                        </div>

                        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
                            {/* Text Area */}
                            <div className="flex-1 relative">
                                <textarea
                                    ref={personalNotesRef}
                                    className="w-full h-full p-4 resize-none bg-transparent focus:outline-none font-mono text-sm leading-relaxed"
                                    placeholder="Type your notes here... (Markdown supported)"
                                    value={personalNotes}
                                    onChange={(e) => setPersonalNotes(e.target.value)}
                                />
                            </div>

                            {/* Highlights Sidebar */}
                            {showHighlights && (
                                <div className="w-full md:w-64 border-t md:border-t-0 md:border-l bg-muted/10 flex flex-col">
                                    <div className="p-3 border-b text-xs font-semibold uppercase text-muted-foreground">
                                        Saved Highlights
                                    </div>
                                    <div className="flex-1 overflow-y-auto p-2 space-y-2">
                                        {highlights.length === 0 ? (
                                            <div className="text-center text-xs text-muted-foreground p-4">
                                                Select text in AI Notes and click "Highlight" to save here.
                                            </div>
                                        ) : (
                                            highlights.map(h => (
                                                <div key={h.id} className="group relative p-3 rounded-lg bg-card border hover:shadow-sm transition-all text-sm">
                                                    <div className="font-medium text-foreground/90 mb-1 line-clamp-3">"{h.text}"</div>
                                                    {h.context && (
                                                        <div className="text-xs text-muted-foreground line-clamp-2 italic border-l-2 pl-2 my-1">
                                                            ...{h.context}...
                                                        </div>
                                                    )}
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="absolute top-1 right-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:bg-destructive/10"
                                                        onClick={() => handleDeleteHighlight(h.id)}
                                                    >
                                                        ✕
                                                    </Button>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Quiz Panel */}
                {showQuiz && (
                    <div className={cn(
                        "flex flex-col shrink-0 border-l bg-card",
                        isMobile ? 'w-full absolute inset-0 z-0' : 'flex-1'
                    )}>
                        <div className="flex items-center justify-between px-4 py-3 border-b bg-card">
                            <h3 className="font-semibold flex items-center gap-2">
                                <BrainCircuit className="h-4 w-4 text-pink-500" />
                                Knowledge Check
                            </h3>
                            {!isMobile && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setShowQuiz(false)}
                                >
                                    ✕
                                </Button>
                            )}
                        </div>
                        <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-muted/5">
                            {isQuizLoading ? (
                                <div className="flex flex-col items-center justify-center h-full gap-4">
                                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                                    <p>Generating your quiz...</p>
                                </div>
                            ) : quizQuestions.length > 0 ? (
                                <div className="max-w-3xl mx-auto space-y-8">
                                    {/* Quiz content same as before ... */}
                                    {quizQuestions.map((q, idx) => (
                                        <div key={idx} className="bg-card border rounded-xl p-6 shadow-sm">
                                            <h4 className="font-medium text-lg mb-4 flex gap-3">
                                                <span className="text-muted-foreground font-mono">0{idx + 1}</span>
                                                {q.question}
                                            </h4>
                                            <div className="grid gap-3">
                                                {q.options?.map((opt, oIdx) => (
                                                    <label
                                                        key={oIdx}
                                                        className={cn(
                                                            "flex items-center gap-3 p-4 rounded-lg border cursor-pointer transition-all hover:bg-accent",
                                                            userAnswers[idx] === opt ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-transparent bg-muted/30"
                                                        )}
                                                    >
                                                        <input
                                                            type="radio"
                                                            name={`q-${idx}`}
                                                            className="w-4 h-4 text-primary"
                                                            checked={userAnswers[idx] === opt}
                                                            onChange={() => setUserAnswers(prev => ({ ...prev, [idx]: opt }))}
                                                            disabled={!!quizResult}
                                                        />
                                                        <span className="text-sm">{opt}</span>
                                                    </label>
                                                ))}
                                            </div>
                                            {/* Results Feedback */}

                                        </div>
                                    ))}

                                    <div className="flex justify-end pt-4 pb-12">
                                        {!quizResult ? (
                                            <Button
                                                size="lg"
                                                onClick={handleSubmitQuiz}
                                                disabled={isSubmittingQuiz || Object.keys(userAnswers).length !== quizQuestions.length}
                                            >
                                                {isSubmittingQuiz && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                                Submit Answers
                                            </Button>
                                        ) : (
                                            <div className="w-full bg-card border rounded-xl p-6 text-center">
                                                <div className="text-4xl font-bold mb-2 text-primary">{quizResult.score}%</div>
                                                <p className="text-muted-foreground mb-4">Quiz Completed</p>
                                                <div className="flex justify-center gap-4">
                                                    <Button variant="outline" onClick={() => {
                                                        setUserAnswers({});
                                                        setQuizResult(null);
                                                    }}>
                                                        Retake Quiz
                                                    </Button>
                                                    <Button onClick={() => {
                                                        markSubTopicCompleted(categoryId!, topicId!, subTopicId!);
                                                        navigate(`/category/${categoryId}`);
                                                    }}>
                                                        Finish Lesson
                                                    </Button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <div className="text-center p-8">
                                    <p>No questions generated.</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Mobile Bottom Navigation */}
            <div className="md:hidden h-16 bg-card border-t shrink-0 flex items-center justify-around px-2 z-20 pb-safe">
                <button
                    onClick={() => switchPanel('notes')}
                    className={cn(
                        "flex flex-col items-center gap-1 p-2 rounded-lg transition-colors",
                        showNotes ? "text-primary bg-primary/10" : "text-muted-foreground hover:bg-muted"
                    )}
                >
                    <BookOpen className="h-5 w-5" />
                    <span className="text-[10px] font-medium">Notes</span>
                </button>
                <button
                    onClick={() => switchPanel('video')}
                    className={cn(
                        "flex flex-col items-center gap-1 p-2 rounded-lg transition-colors",
                        showVideo ? "text-primary bg-primary/10" : "text-muted-foreground hover:bg-muted"
                    )}
                >
                    <Video className="h-5 w-5" />
                    <span className="text-[10px] font-medium">Video</span>
                </button>
                <button
                    onClick={() => switchPanel('tutor')}
                    className={cn(
                        "flex flex-col items-center gap-1 p-2 rounded-lg transition-colors",
                        showTutor ? "text-primary bg-primary/10" : "text-muted-foreground hover:bg-muted"
                    )}
                >
                    <MessageSquare className="h-5 w-5" />
                    <span className="text-[10px] font-medium">Tutor</span>
                </button>
                <button
                    onClick={() => {
                        if (quizQuestions.length === 0 && currentTopic && currentSubTopic) {
                            handleLoadQuiz(currentTopic, currentSubTopic);
                        }
                        switchPanel('quiz');
                    }}
                    className={cn(
                        "flex flex-col items-center gap-1 p-2 rounded-lg transition-colors",
                        showQuiz ? "text-primary bg-primary/10" : "text-muted-foreground hover:bg-muted"
                    )}
                >
                    <BrainCircuit className="h-5 w-5" />
                    <span className="text-[10px] font-medium">Quiz</span>
                </button>
                <button
                    onClick={() => switchPanel('personal')}
                    className={cn(
                        "flex flex-col items-center gap-1 p-2 rounded-lg transition-colors",
                        showPersonalNotes ? "text-primary bg-primary/10" : "text-muted-foreground hover:bg-muted"
                    )}
                >
                    <Edit3 className="h-5 w-5" />
                    <span className="text-[10px] font-medium">My Notes</span>
                </button>
            </div>


            {/* Dialogs */}
            <Dialog open={showTimeLogDialog} onOpenChange={setShowTimeLogDialog}>
                {/* ... existing dialog ... */}
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Session Complete!</DialogTitle>
                        <DialogDescription>
                            Confirm the time you spent learning this topic.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="time" className="text-right">Time (min)</Label>
                            <Input
                                id="time"
                                value={manualTimeInput}
                                onChange={(e) => setManualTimeInput(e.target.value)}
                                className="col-span-3"
                                type="number"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button onClick={handleManualLogOnly}>Save & Exit</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

        </div>
    );
}
