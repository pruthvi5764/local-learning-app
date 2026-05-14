import { useEffect, useState, useMemo, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { useAppStore } from "@/store/useAppStore";
import { generateLessonContent, generateVisualSketch, analyzeUserSituation, detectAndTranslate, type TranslationTone } from "@/lib/ai-service";
import { generateQuickNotes } from "@/lib/quick-notes-service";
import { searchVideos, getVideoMetadata, generateVideoNotes, fetchVideoComments } from "@/lib/youtube-ai-service";
import { fetchTranscript } from "@/lib/video-transcript-service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { voiceService } from "@/lib/voice-service";
import {
    ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, Clock, Code,
    Edit2, GraduationCap, Layout, Loader2, Maximize, Menu, MessageSquare, Minimize,
    Moon, MoreVertical, Move, PenTool, Play, Search, Settings, Share2, Sparkles,
    Star, Sun, Video, Volume2, VolumeX, X, BookOpen, BrainCircuit, ArrowRight, CheckCircle, Bot, Download,
    Mic, Globe2
} from "lucide-react";
import { motion } from "framer-motion";

import { ModuleQuiz } from "@/components/ModuleQuiz";
import { cn } from "@/lib/utils";
import { SEO } from "@/components/SEO";
import { InteractiveCodeBlock } from "@/components/InteractiveCodeBlock";
import { VisualizerBlock } from "@/components/VisualizerBlock";
import { LessonVoiceAssistant } from "@/components/LessonVoiceAssistant";
import { useVoice } from "@/hooks/useVoice";
import { stripMarkdown } from "@/lib/utils";
import { Slider } from "@/components/ui/slider";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { AICodeEditorSheet } from "@/components/AICodeEditorSheet";
import { HandwrittenNote, type HandwrittenNoteHandle } from "@/components/HandwrittenNote";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { generateHandwrittenLayout } from "@/lib/ai-service";

import { LessonContent } from "@/components/lesson/LessonContent";
import { LessonVideoPlayer } from "@/components/lesson/LessonVideoPlayer";
import { MarkdownRenderer } from "@/components/lesson/MarkdownRenderer";
import { LessonControls, LANGUAGES } from "@/components/lesson/LessonControls";
import { QuickNoteRenderer } from "@/components/lesson/QuickNoteRenderer";
import type { VideoTranscript } from "@/types";


// Custom hook for calculated read time
const extractTextFromContent = (content: any): string => {
    if (!content) return "";
    if (typeof content === 'string') return content;
    if (content?.sections && Array.isArray(content.sections)) {
        return content.sections
            .map((s: any) => `${s.title}. ${s.content}`)
            .join(' ')
            // Remove Markdown syntax for cleaner speech/counting
            .replace(/[#*`_~]/g, '')
            .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
    }
    return "";
};

const useReadTime = (content: any) => {
    return useMemo(() => {
        const text = extractTextFromContent(content);
        if (!text) return "5 min read";
        const words = text.trim().split(/\s+/).length;
        const time = Math.ceil(words / 200); // ~200 wpm
        return `${time} min read`;
    }, [content]);
};

const REGION_MAP: Record<string, string> = {
    'IN': 'Indian',
    'US': 'American',
    'GB': 'British',
    'AU': 'Australian',
    'CA': 'Canadian',
    'ES': 'Spanish',
    'MX': 'Mexican',
    'FR': 'French',
    'DE': 'German',
    'IT': 'Italian',
    'BR': 'Brazilian',
    'PT': 'Portuguese',
    'RU': 'Russian',
    'JP': 'Japanese',
    'KR': 'Korean',
    'CN': 'Chinese',
    'SA': 'Arabic',
    'TR': 'Turkish',
    'NL': 'Dutch',
    'PL': 'Polish',
    'ID': 'Indonesian',
    'VN': 'Vietnamese',
    'TH': 'Thai',
    'GR': 'Greek',
    'IL': 'Hebrew',
    'DEFAULT': 'Standard'
};

const getRegionName = (lang: string) => {
    const countryCode = lang.split('-')[1]?.toUpperCase();
    return REGION_MAP[countryCode] || REGION_MAP['DEFAULT'];
};

const getNoteKey = (cId: string | undefined, tId: string | undefined, sId: string | undefined) => {
    return `${cId || 'none'}-${tId || 'none'}-${sId || 'none'}`;
};

const buildVideoTranscript = (videoId: string, text: string): VideoTranscript => ({
    videoId,
    language: 'en',
    text,
    segments: [],
    fetchedAt: Date.now()
});

export default function LessonView() {
    // ... existing store destructuring ...
    const { categoryId, topicId, subTopicId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const {
        categories,
        lessonCache,
        cacheLesson,
        videoNotesCache,
        cacheVideoNotes,
        updateTopicMode,
        user,
        toggleAssistant,
        isAssistantOpen,
        saveNote: saveUserNote,
        notes: userNotes,
        handwrittenNotes,
        saveHandwrittenNote,
        videoFeedback,
        addVideoFeedback,
        quizResults,
        learnerProfile,
        addXP,
        userProgress,
        markSubTopicCompleted,
        logTime
    } = useAppStore();

    const isQuickNote = categoryId === 'quick-notes-category';

    // Derived State
    const urlTopic = categories?.find(c => c.id === categoryId)?.topics?.find(t => t.id.trim() === topicId?.trim());
    const subTopics = urlTopic?.subtopics || [];
    const urlSubTopic = subTopics.find(s => s.id === subTopicId) || subTopics[0];

    // Handle Mind Map Context Override
    const mindMapContext = location.state?.mindMapContext;

    const currentTopic: any = useMemo(() =>
        mindMapContext ? { title: mindMapContext.topic, id: 'mm-topic' } : urlTopic,
        [mindMapContext, urlTopic]);

    const currentSubTopic: any = useMemo(() =>
        mindMapContext ? { title: mindMapContext.title, id: 'mm-sub' } : urlSubTopic,
        [mindMapContext, urlSubTopic]);

    const isCodingRelated = useMemo(() => {
        const keywords = ['code', 'program', 'dev', 'soft', 'eng', 'tech', 'data', 'web', 'app', 'script', 'react', 'node', 'java', 'python', 'css', 'html', 'sql', 'c++', 'c#', 'rust', 'go', 'swift', 'kotlin', 'ruby', 'php'];
        const textToCheck = `${categoryId || ''} ${currentTopic?.title || ''} ${currentSubTopic?.title || ''}`.toLowerCase();
        return keywords.some(k => textToCheck.includes(k));
    }, [categoryId, currentTopic, currentSubTopic]);

    // -------------------------------------------------------------------------
    // STATE
    // -------------------------------------------------------------------------
    const [content, setContent] = useState<any>(null);
    const [videoContent, setVideoContent] = useState<string | null>(null);
    const [videoTranscript, setVideoTranscript] = useState<VideoTranscript | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    // Voice Hook
    const {
        isPlaying: isSpeaking,
        isPaused,
        speak: voiceSpeak,
        speakSmart,
        pause,
        resume,
        stop: voiceStop,
        voices,
        settings: voiceSettings,
        updateSettings: updateVoiceSettings,
        setLanguage
    } = useVoice();
    const selectedVoice = voiceSettings.selectedVoice;
    const targetLanguage = voiceSettings.language;

    // Translation State
    const [isTranslating, setIsTranslating] = useState(false);
    const [translationTone, setTranslationTone] = useState<TranslationTone>('standard');

    // Comfort Reading Settings
    const [fontSize, setFontSize] = useState(18);
    const [fontSerif, setFontSerif] = useState(false);
    const [theme, setTheme] = useState<'light' | 'sepia' | 'dark'>('dark');

    const [bgColor, setBgColor] = useState('#ffffff');
    const [hudMode, setHudMode] = useState<string>('immersive');
    const [isHudVisible, setIsHudVisible] = useState(true);
    const [showModeSelector, setShowModeSelector] = useState(false);
    const [isCodeEditorOpen, setIsCodeEditorOpen] = useState(false);

    const currentNote = currentSubTopic?.id ? handwrittenNotes[getNoteKey(categoryId, topicId, currentSubTopic.id)] : null;
    const [isGeneratingNote, setIsGeneratingNote] = useState(false);

    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [currentSituation, setCurrentSituation] = useState<any>(null);
    const [isMoodSyncing, setIsMoodSyncing] = useState(false);

    // Pomodoro Timer State
    const [isTimerRunning, setIsTimerRunning] = useState(false);
    const [timerSeconds, setTimerSeconds] = useState(0);
    const [isLessonCompleted, setIsLessonCompleted] = useState(currentSubTopic?.isCompleted || false);

    useEffect(() => {
        let interval: ReturnType<typeof setInterval>;
        if (isTimerRunning) {
            interval = setInterval(() => {
                setTimerSeconds(s => s + 1);
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [isTimerRunning]);

    const handleCompleteLesson = () => {
        if (!categoryId || !topicId || !currentSubTopic?.id) return;
        setIsTimerRunning(false);
        const minutesSpent = Math.max(1, Math.floor(timerSeconds / 60)); // Minimum 1 minute
        logTime(categoryId, topicId, currentSubTopic.id, minutesSpent);
        markSubTopicCompleted(categoryId, topicId, currentSubTopic.id);
        setIsLessonCompleted(true);
        // Reset timer
        setTimerSeconds(0);
    };

    const handleMoodSync = async () => {
        setIsMoodSyncing(true);
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } });
            const video = document.createElement('video');
            video.srcObject = stream;
            await video.play();

            const canvas = document.createElement('canvas');
            canvas.width = 320;
            canvas.height = 240;
            const ctx = canvas.getContext('2d');

            await new Promise(r => setTimeout(r, 500));

            ctx?.drawImage(video, 0, 0, 320, 240);
            const base64 = canvas.toDataURL('image/jpeg');

            stream.getTracks().forEach(track => track.stop());

            const result = await analyzeUserSituation(base64);
            setCurrentSituation(result);
        } catch (err) {
            console.error("Mood Sync Failed:", err);
        } finally {
            setIsMoodSyncing(false);
        }
    };
    const [isSketching, setIsSketching] = useState(false);
    const [mindmapData, setMindmapData] = useState<any>(null);
    const [comicData, setComicData] = useState<any>(null);

    // Synchronized language change handler
    const handleLanguageChange = (lang: string) => {
        // 1. Update core language
        setLanguage(lang);

        // 2. Auto-select best voice for this language
        const bestVoice = voiceService.getBestVoice(lang);
        if (bestVoice) {
            updateVoiceSettings({ selectedVoice: bestVoice.name });
        }

        // 3. Intelligent default for Translation Tone
        const indianLangs = ['hi', 'kn', 'te', 'ta', 'ml', 'mr', 'bn', 'gu', 'pa', 'or', 'ur', 'as', 'sa', 'mai'];
        if (indianLangs.includes(lang.split('-')[0])) {
            setTranslationTone('hinglish' as TranslationTone);
        } else {
            setTranslationTone('standard');
        }
    };

    // Navigation & Content States
    const [videoId, setVideoId] = useState<string | null>(null);
    const [startTime, setStartTime] = useState<number>(0);
    const [isVideoLoading, setIsVideoLoading] = useState(false);
    const [desktopTab, setDesktopTab] = useState<'read' | 'video' | 'notes' | 'sketch'>('read');
    const [activeMobileTab, setActiveMobileTab] = useState<'read' | 'watch' | 'notes' | 'sketch' | 'quiz'>('read');

    // Offline / Connectivity State
    const [isOnline, setIsOnline] = useState(navigator.onLine);

    useEffect(() => {
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    // Notes State
    const [localNote, setLocalNote] = useState("");

    // Sync Notes from Store
    useEffect(() => {
        const noteKey = getNoteKey(categoryId, topicId, currentSubTopic?.id);
        if (currentSubTopic?.id && userNotes[noteKey]) {
            setLocalNote(userNotes[noteKey].content);
        }
    }, [categoryId, topicId, currentSubTopic, userNotes]);

    const handleLocalNoteChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const newVal = e.target.value;
        setLocalNote(newVal);
        if (currentSubTopic?.id) {
            const noteKey = getNoteKey(categoryId, topicId, currentSubTopic.id);
            saveUserNote(noteKey, newVal);
        }
    };

    const handwrittenNoteRef = useRef<HandwrittenNoteHandle>(null);
    const [codeEditorInitialCode, setCodeEditorInitialCode] = useState('');
    const [codeEditorLanguage, setCodeEditorLanguage] = useState('typescript');

    // Overlay States
    const [showQuiz, setShowQuiz] = useState(false);
    const [isSearchOpen, setIsSearchOpen] = useState(false);

    const handleGenerateNote = async () => {
        // Guard: Don't generate handwritten notes for quick notes
        if (isQuickNote) return;

        // If note already exists, just open the tab
        if (currentNote) {
            setActiveMobileTab('notes');
            return;
        }

        setIsGeneratingNote(true);
        // Extract plain text from content
        const textToConvert = typeof content === 'string'
            ? content
            : content?.sections?.map((s: any) => s.content).join('\n') || "";

        try {
            const layout = await generateHandwrittenLayout(textToConvert);
            if (currentSubTopic?.id) {
                const noteKey = getNoteKey(categoryId, topicId, currentSubTopic.id);
                saveHandwrittenNote(noteKey, layout);
            }
            setActiveMobileTab('notes');
        } catch (error) {
            console.error("Failed to generate note:", error);
        } finally {
            setIsGeneratingNote(false);
        }
    };

    // Auto-generate notes, mindmap, and comic when content loads
    useEffect(() => {
        if (content && currentSubTopic?.id && !isQuickNote) {
            const textToConvert = typeof content === 'string'
                ? content
                : content?.sections?.map((s: any) => s.content).join('\n') || "";

            if (!textToConvert) return;

            // 1. Auto-generate Handwritten Notes
            if (!currentNote && !isGeneratingNote) {
                const generateNotesAuto = async () => {
                    setIsGeneratingNote(true);
                    try {
                        const layout = await generateHandwrittenLayout(textToConvert);
                        const noteKey = getNoteKey(categoryId, topicId, currentSubTopic.id);
                        saveHandwrittenNote(noteKey, layout);
                    } catch (error) {
                        console.error("Auto-notes failed:", error);
                    } finally {
                        setIsGeneratingNote(false);
                    }
                };
                generateNotesAuto();
            }
        }
    }, [content, currentSubTopic?.id]);



    const handleBgColorChange = (color: string) => {
        setBgColor(color);
    };

    // Video Search State
    const [videoQuery, setVideoQuery] = useState('');
    const [isSearchingVideo, setIsSearchingVideo] = useState(false);
    const [videoResults, setVideoResults] = useState<any[]>([]);

    const handleVideoSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!videoQuery.trim()) return;

        setIsSearchingVideo(true);
        try {
            const results = await searchVideos(videoQuery);
            setVideoResults(results.videos || []);
        } catch (error) {
            console.error("Video search failed:", error);
        } finally {
            setIsSearchingVideo(false);
        }
    };

    const handleToggleSpeech = async () => {
        if (isSpeaking) {
            pause();
            return;
        }

        if (isPaused) {
            resume();
            return;
        }

        const fullContent = extractTextFromContent(content);
        if (!fullContent) return;

        // Translation Logic
        if (targetLanguage !== 'en' && targetLanguage !== 'en-US') {
            const selection = window.getSelection()?.toString().trim();
            const textToTranslate = selection || fullContent;

            setIsTranslating(true);
            try {
                const currentVoiceObj = voices.find(v => v.name === selectedVoice);
                const accent = currentVoiceObj?.lang;
                const translated = await detectAndTranslate(textToTranslate, targetLanguage, translationTone, accent);
                voiceSpeak(translated, targetLanguage);
            } catch (e) {
                console.error("Translation error", e);
                voiceSpeak(textToTranslate);
            } finally {
                setIsTranslating(false);
            }
        } else {
            // speakSmart handles selection vs full content automatically for English
            speakSmart(fullContent);
        }
    };



    const loadVideo = async (video: any) => {
        setIsSearchOpen(false);
        setVideoId(video.id);

        setIsLoading(true);
        try {
            // Fetch transcript and generate notes in parallel
            const [transcript, notes] = await Promise.all([
                fetchTranscript(video.id),
                generateVideoNotes(video.id, video.title)
            ]);

            setVideoTranscript(buildVideoTranscript(video.id, transcript));
            setVideoContent(notes);

            // Switch to video tab
            setDesktopTab('video');
            setActiveMobileTab('watch');

        } catch (error) {
            console.error("Failed to load video context:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleVideoFeedback = (helpful: boolean) => {
        if (!videoId) return;
        addVideoFeedback({
            videoId,
            helpful,
            rating: helpful ? 5 : 1,
            completed: false,
            watchTime: 0,
            timestamp: Date.now(),
            topicId: currentTopic?.id
        });
    };

    // ... (rest of state)

    // ...


    // -------------------------------------------------------------------------
    // FUNCTIONS & EFFECTS
    // -------------------------------------------------------------------------

    const handleCodeAction = (action: 'explain' | 'fix' | 'debug', code: string) => {
        // Open the AI Code Editor Sheet
        setCodeEditorInitialCode(code);
        // Try to detect language from context if possible, or default to TS/JS
        setCodeEditorLanguage('typescript');
        setIsCodeEditorOpen(true);

        // We could theoretically auto-trigger the action in the sheet, 
        // but letting the user see the code first in the editor is better UX.
        // Or we can pass an 'initialAction' prop to the sheet if we want auto-start.
    };

    // Read time calculation
    const readTime = useReadTime(content);

    useEffect(() => {
        if (!currentTopic || !currentSubTopic) return;

        const currentCategory = categories?.find(c => c.id === categoryId);

        // Reset states on nav
        setVideoId(null);
        setStartTime(0);
        // setContent(null); // REMOVED: Don't clear content immediately to avoid "white flash"

        const contentKey = `${categoryId}-${topicId}-${currentSubTopic.id}`;

        if (lessonCache[contentKey]) {
            const cached = (lessonCache[contentKey] as any).markdown || lessonCache[contentKey];
            // Handle legacy string cache vs new object cache
            if (typeof cached === 'string') {
                setContent({
                    title: currentSubTopic.title,
                    sections: [{ type: 'intro', title: 'Legacy Content', content: cached }]
                });
            } else {
                setContent(cached);
            }

            if ((lessonCache[contentKey] as any).videoId) {
                setVideoId((lessonCache[contentKey] as any).videoId || null);
            }
            if ((lessonCache[contentKey] as any).videoContext) {
                setVideoId((lessonCache[contentKey] as any).videoContext.videoId);
                setStartTime((lessonCache[contentKey] as any).videoContext.startTime || 0);
            }
        } else {
            setIsLoading(true);

            if (categoryId === 'quick-notes-category') {
                // Check if mode is selected
                // Assuming setShowModeSelector is defined elsewhere or will be added
                // For now, commenting out to avoid error if not present
                // if (!(currentTopic as any).mode) {
                //     setIsLoading(false);
                //     setShowModeSelector(true);
                //     return;
                // }

                // Use Quick Notes Service
                generateQuickNotes({
                    mode: (currentTopic as any).mode,
                    topic: currentTopic.title
                })
                    .then((markdown: string) => {
                        const data = {
                            title: currentSubTopic.title,
                            sections: [{ type: 'intro', title: 'Quick Notes', content: markdown, icon: '⚡' }]
                        };
                        setContent(data);
                        cacheLesson(contentKey, {
                            ...data,
                            topicId: topicId || '',
                            generatedAt: Date.now()
                        } as any);
                    })
                    .catch(err => console.error("Quick Notes Error:", err))
                    .finally(() => setIsLoading(false));

            } else if (mindMapContext) {
                // --- MIND MAP GENERATION ---
                // Construct richer context from path
                const pathContext = mindMapContext.path ? `Concept Path: ${mindMapContext.path.join(" -> ")}` : "";
                const parentNode = mindMapContext.path && mindMapContext.path.length > 1
                    ? mindMapContext.path[mindMapContext.path.length - 2]
                    : null;
                const contextInstruction = parentNode
                    ? `Explain '${mindMapContext.topic}' specifically in the context of '${parentNode}'. ${pathContext}`
                    : pathContext;

                generateLessonContent(
                    mindMapContext.topic,
                    mindMapContext.title,
                    currentCategory?.title, // Course Name
                    contextInstruction,
                    undefined,
                    undefined,
                    undefined,
                    undefined,
                    learnerProfile,
                    quizResults,
                    currentSituation,
                    isCodingRelated
                )
                    .then((data: any) => {
                        setContent(data);
                        if (data.videoContext) {
                            setVideoId(data.videoContext.videoId);
                            setStartTime(data.videoContext.startTime || 0);
                        }
                        cacheLesson(`mm-${mindMapContext.title}`, data);
                    })
                    .catch(e => console.error(e))
                    .finally(() => setIsLoading(false));

            } else {
                const currentTopicIdx = currentCategory?.topics?.findIndex(t => t.id === topicId) ?? -1;
                const activeModules = currentCategory?.topics?.slice(
                    Math.max(0, currentTopicIdx - 1),
                    currentTopicIdx + 2
                ) || [];

                const roadmapSkeleton = activeModules.map(t => ({
                    module: t.title,
                    isCurrent: t.id === topicId,
                    lessons: t.subtopics.map(s => s.title)
                }));

                const fullRoadmapContextStr = JSON.stringify(roadmapSkeleton, null, 2);
                let previousLessonBrief = undefined;
                let previousTopicContext = undefined;
                const allLessonsFlat = currentCategory?.topics?.flatMap(t => t.subtopics) || [];
                const currentGlobalIndex = allLessonsFlat.findIndex(s => s.id === subTopicId);

                if (currentGlobalIndex > 0) {
                    const prevLessonShort = allLessonsFlat[currentGlobalIndex - 1];
                    const prevLessonParent = currentCategory?.topics?.find(t => t.subtopics.some(s => s.id === prevLessonShort.id));
                    if (prevLessonParent) {
                        const prevCacheKey = `${categoryId}-${prevLessonParent.id}-${prevLessonShort.id}`;
                        const cachedPrev = lessonCache[prevCacheKey] as any;
                        if (cachedPrev && cachedPrev.nextLessonBrief) {
                            previousLessonBrief = cachedPrev.nextLessonBrief;
                        } else if (cachedPrev) {
                            const summaryContent = cachedPrev?.content?.sections?.[0]?.content || "";
                            previousTopicContext = `Previous Lesson: "${prevLessonShort.title}". Content Summary: ${summaryContent.substring(0, 200)}...`;
                        } else {
                            previousTopicContext = `Previous Topic: ${prevLessonShort.title}`;
                        }
                    }
                } else {
                    previousTopicContext = "ORIENTATION: This is the very first lesson of the entire course. Establish the mission, welcome the user, and set the high-level roadmap expectations.";
                }

                const roadmapContext = currentTopic.subtopics.map((s: any) => s.title).join(" -> ");

                generateLessonContent(
                    currentTopic.title,
                    currentSubTopic.title,
                    currentCategory?.title,
                    `Module: ${currentTopic.title}. Full Roadmap: [${roadmapContext}]`,
                    previousTopicContext,
                    undefined,
                    fullRoadmapContextStr,
                    previousLessonBrief,
                    learnerProfile,
                    quizResults,
                    currentSituation,
                    isCodingRelated
                )
                    .then((data: any) => {
                        setContent(data);
                        if (data.videoContext) {
                            setVideoId(data.videoContext.videoId);
                            setStartTime(data.videoContext.startTime || 0);
                        }
                        cacheLesson(contentKey, {
                            ...data,
                            topicId: topicId || '',
                            generatedAt: Date.now()
                        });
                    })
                    .catch(err => console.error(err))
                    .finally(() => setIsLoading(false));
            }
        }
    }, [categoryId, topicId, subTopicId, currentTopic, currentSubTopic, mindMapContext, learnerProfile, quizResults, currentSituation]);

    const generateVideo = async () => {
        if (!currentTopic || !currentSubTopic) return;
        if (videoId && videoNotesCache[videoId]) {
            const cached = videoNotesCache[videoId];
            setVideoContent(cached.notes);
            setVideoTranscript(buildVideoTranscript(videoId, cached.transcript));
            return;
        }
        setIsVideoLoading(true);
        try {
            let query = `${currentTopic.title} ${currentSubTopic.title} tutorial detailed`;
            if (mindMapContext && mindMapContext.path) {
                const path = mindMapContext.path;
                query = `${path[path.length - 1]} ${path.length > 1 ? path[path.length - 2] : ""} tutorial detailed`;
            }
            const result = await searchVideos(query);
            if (result && result.videos && result.videos.length > 0) {
                const bestVideo = result.videos[0];
                setVideoId(bestVideo.id);
                if (videoNotesCache[bestVideo.id]) {
                    const cached = videoNotesCache[bestVideo.id];
                    setVideoContent(cached.notes);
                    setVideoTranscript(buildVideoTranscript(bestVideo.id, cached.transcript));
                } else {
                    const [meta, comments, transcript] = await Promise.all([
                        getVideoMetadata(bestVideo.id),
                        fetchVideoComments(bestVideo.id),
                        fetchTranscript(bestVideo.id)
                    ]);
                    if (meta) {
                        const notes = await generateVideoNotes(
                            mindMapContext ? mindMapContext.topic : currentTopic.title,
                            meta.title,
                            meta.description,
                            meta.channelTitle,
                            comments,
                            transcript
                        );
                        setVideoContent(notes);
                        setVideoTranscript(buildVideoTranscript(bestVideo.id, transcript));
                        cacheVideoNotes(bestVideo.id, notes, transcript);
                    }
                }
            }
        } catch (e) {
            console.error("Failed to generate video", e);
        } finally {
            setIsVideoLoading(false);
        }
    };

    const handleVisualize = async (forcedStyle?: 'flow' | 'mindmap' | 'process' | 'comic', useFullContent: boolean = false) => {
        const isComic = forcedStyle === 'comic';
        const setData = isComic ? setComicData : setMindmapData;

        // If we just want to initialize empty state (manual trigger case, but we automate now)
        if (!isSketching && (isComic ? !comicData : !mindmapData) && !forcedStyle) {
            setData({
                code: "",
                title: isComic ? "Narrative" : "Visual Analysis",
                description: "Initializing..."
            });
            return;
        }

        if (isSketching) return;

        const selection = window.getSelection()?.toString().trim();
        const fullContent = (typeof content === 'string' ? content : content?.sections?.map((s: any) => s.content).join('\n') || "");
        const textToVisualize = useFullContent ? fullContent : (selection || fullContent);

        if (!textToVisualize || textToVisualize.length < 10) return;

        setIsSketching(true);
        setData(prev => prev ? { ...prev, code: "", description: "Generating insight..." } : {
            code: "",
            title: isComic ? "Narrative" : "Visual Analysis",
            description: "Generating insight..."
        });

        const style = forcedStyle || (textToVisualize.length > 500 ? 'mindmap' : 'flow');
        const finalText = textToVisualize.substring(0, 3000);

        try {
            const data = await generateVisualSketch(finalText, style);
            setData(data);
        } catch (e) {
            console.error(e);
            setData({
                code: "",
                title: "Error",
                description: "Failed to generate. Try again."
            });
        } finally {
            setIsSketching(false);
        }
    };

    const handleStory = () => handleVisualize('comic', true);

    const handleResetStudio = () => {
        setMindmapData(null);
        setComicData(null);
    };

    useEffect(() => {
        return () => stop();
    }, []);


    // -------------------------------------------------------------------------
    // RENDER HELPERS (REFACTORED)
    // -------------------------------------------------------------------------

    if (!currentTopic || !currentSubTopic) return <div className="p-8 text-white">Topic not found</div>;

    // Legacy renderMarkdown removed, handled by LessonContent


    // =========================================================================
    // DESKTOP TABBED VIEW (Visible on MD+)
    // =========================================================================
    return (
        <>
            {/* ========================================================================= */}
            {/* DESKTOP TABBED VIEW (Visible on MD+) */}
            {/* ========================================================================= */}
            <div className="hidden md:flex flex-col h-screen bg-black text-white overflow-hidden font-sans relative">
                <SEO title={`${currentSubTopic?.title} - ${currentTopic?.title}`} />

                {/* ---------------------------------------------------- */}
                {/* GLOBAL HEADER                                        */}
                {/* ---------------------------------------------------- */}
                <div className="h-14 shrink-0 border-b border-white/5 flex items-center justify-between px-6 bg-[#050505]">
                    {/* Left: Navigation & Context */}
                    <div className="flex items-center gap-4 w-1/3">
                        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}
                            className="rounded-full text-slate-400 hover:text-white hover:bg-white/10"
                        >
                            <ArrowLeft className="h-4 w-4" />
                        </Button>

                        <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                                <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest opacity-80">
                                    {currentTopic?.title}
                                </span>
                                {content && (
                                    <span className={cn(
                                        "text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-tighter transition-all",
                                        isOnline ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20" : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                                    )}>
                                        {isOnline ? "● Cloud Sync" : "○ Offline Mode"}
                                    </span>
                                )}
                            </div>
                            <span className="text-sm font-semibold text-slate-200 truncate max-w-[150px]">
                                {currentSubTopic?.title}
                            </span>
                        </div>
                        
                        {/* Desktop Focus Timer */}
                        <div className="ml-4 pl-4 border-l border-white/10 flex items-center gap-2">
                            {!isLessonCompleted ? (
                                <Button 
                                    size="sm" 
                                    variant={isTimerRunning ? "destructive" : "secondary"} 
                                    className={cn("h-7 text-[10px] uppercase font-bold tracking-widest", isTimerRunning && "animate-pulse shadow-[0_0_15px_rgba(244,63,94,0.3)]")}
                                    onClick={() => {
                                        if (isTimerRunning) handleCompleteLesson();
                                        else setIsTimerRunning(true);
                                    }}
                                >
                                    {isTimerRunning ? (
                                        <><Clock className="w-3 h-3 mr-1" /> Log Time ({Math.floor(timerSeconds/60)}m)</>
                                    ) : (
                                        <><Play className="w-3 h-3 mr-1 text-indigo-400" /> Focus Session</>
                                    )}
                                </Button>
                            ) : (
                                <span className="text-[10px] px-2 py-1 rounded-md font-bold uppercase tracking-widest bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                                    <CheckCircle2 className="w-3 h-3" /> Completed
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Center: Minimal Tab Switcher (Filtered for Quick Notes) */}
                    <div className="flex items-center gap-1 bg-white/5 p-1 rounded-lg">
                        {[
                            { id: 'read', icon: BookOpen, label: 'Read' },
                            ...(!isQuickNote ? [
                                { id: 'video', icon: Video, label: 'Watch' },
                                { id: 'notes', icon: Edit2, label: 'Notes' },
                                { id: 'sketch', icon: Sparkles, label: 'Studio' },
                            ] : [])
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setDesktopTab(tab.id as any)}
                                className={cn(
                                    "flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition-all duration-200",
                                    desktopTab === tab.id
                                        ? "bg-indigo-600 text-white shadow-lg"
                                        : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
                                )}
                            >
                                <tab.icon className="h-3.5 w-3.5" />
                                <span>{tab.label}</span>
                            </button>
                        ))}
                    </div>

                    {/* Right: Appearance Settings & Code Studio */}
                    <LessonControls
                        isSketching={isSketching}
                        isCodingRelated={isCodingRelated}
                        onOpenCodeEditor={() => {
                            setCodeEditorInitialCode("// Write your code here...");
                            setCodeEditorLanguage("javascript");
                            setIsCodeEditorOpen(true);
                        }}
                        voices={voices}
                        selectedVoice={selectedVoice}
                        onVoiceChange={(v) => updateVoiceSettings({ selectedVoice: v })}
                        fontSize={fontSize}
                        onFontSizeChange={setFontSize}
                        fontSerif={fontSerif}
                        onFontSerifChange={setFontSerif}
                        bgColor={bgColor}
                        onBgColorChange={handleBgColorChange}
                        onDesktopTabChange={setDesktopTab}
                        theme={theme}
                        onThemeChange={setTheme}
                        activeMobileTab={activeMobileTab}
                        setActiveMobileTab={(tab) => setActiveMobileTab(tab as any)}
                        currentNote={currentNote}
                        onGenerateNote={handleGenerateNote}
                        targetLanguage={targetLanguage}
                        onTargetLanguageChange={handleLanguageChange}
                        isTranslating={isTranslating}
                        translationTone={translationTone}
                        onTranslationToneChange={setTranslationTone}
                        onToggleReadAloud={handleToggleSpeech}
                        isSpeaking={isSpeaking}
                    />
                </div>

                {/* ---------------------------------------------------- */}
                {/* MAIN CONTENT AREA                                    */}
                {/* ---------------------------------------------------- */}
                <div className="flex-1 overflow-hidden relative">

                    {/* 1. READING MODE */}
                    {desktopTab === 'read' && (
                        <div
                            key="read"
                            className={cn(
                                "absolute inset-0 overflow-y-auto transition-all duration-500 animate-in fade-in slide-in-from-bottom-4",
                                bgColor === '#ffffff' && (theme === 'light' ? "bg-white" : theme === 'sepia' ? "bg-[#f4ecd8]" : "bg-[#0f172a]")
                            )}
                            style={{ backgroundColor: bgColor !== '#ffffff' ? bgColor : undefined }}
                        >
                            <div className="w-full px-6 md:px-12 py-16 min-h-full">
                                {isQuickNote ? (
                                    <QuickNoteRenderer
                                        content={typeof content === 'string' ? content : content?.sections?.[0]?.content || ""}
                                        topic={currentTopic?.title || ""}
                                        mode={(currentTopic as any).mode}
                                    />
                                ) : (
                                    <>
                                        {/* Minimal Reading Header */}
                                        <div className="mb-12 text-center border-b border-black/5 pb-8">
                                            <h1 className={cn(
                                                "text-5xl md:text-6xl font-black mb-6 tracking-tight leading-tight",
                                                theme === 'light' ? "text-slate-900" : theme === 'sepia' ? "text-[#433422]" : "text-white"
                                            )}>
                                                {currentSubTopic?.title}
                                            </h1>
                                        </div>

                                        {/* Main Content Area */}
                                        <LessonContent
                                            content={content}
                                            theme={theme}
                                            fontSize={fontSize}
                                            isLoading={isLoading}
                                            desktopTab={desktopTab}
                                            learnerProfile={learnerProfile}
                                            quizResults={quizResults}
                                        />
                                    </>
                                )}

                            </div>
                        </div>
                    )}


                    {/* 2. VIDEO MODE (FLEXIBLE LAYOUT) */}
                    {desktopTab === 'video' && (
                        <LessonVideoPlayer
                            videoId={videoId}
                            startTime={startTime}
                            isVideoLoading={isVideoLoading}
                            generateVideo={generateVideo}
                            isHudVisible={isHudVisible}
                            setIsHudVisible={setIsHudVisible}
                            hudMode={hudMode}
                            setHudMode={setHudMode}
                            setIsSearchOpen={setIsSearchOpen}
                            videoContent={videoContent}
                            videoTranscript={videoTranscript}
                            learnerProfile={learnerProfile}
                            theme={theme}
                            onFeedback={handleVideoFeedback}
                            currentFeedback={videoId ? videoFeedback[videoId] : undefined}
                        />
                    )}

                    {/* 4. AI STUDIO MODE */}
                    {desktopTab === 'sketch' && (
                        <div className="absolute inset-0 bg-[#050505] overflow-y-auto custom-scrollbar p-12">
                            <div className="max-w-5xl mx-auto space-y-12 pb-20">
                                <div className="text-center space-y-4 mb-16">
                                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[10px] font-bold uppercase tracking-[0.2em] animate-in fade-in slide-in-from-top-2">
                                        <Sparkles className="h-3 w-3" />
                                        Neural Synthesis Active
                                    </div>
                                    <h2 className="text-5xl font-black text-white italic tracking-tighter">AI STUDIO</h2>
                                    <p className="text-slate-500 text-sm max-w-lg mx-auto">Automated visual and narrative analysis of your lesson content.</p>

                                    {(mindmapData || comicData || isSketching) && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={handleResetStudio}
                                            className="mt-4 text-slate-500 hover:text-white transition-all gap-2"
                                        >
                                            <ArrowLeft className="h-4 w-4" />
                                            Back to Studio
                                        </Button>
                                    )}
                                </div>

                                {(mindmapData || isSketching) && (
                                    <div className="animate-in slide-in-from-bottom-10 fade-in duration-700">
                                        <VisualizerBlock
                                            code={mindmapData?.code}
                                            title={mindmapData?.title}
                                            description={mindmapData?.description}
                                            onRegenerate={() => handleVisualize('mindmap', true)}
                                            onStyleChange={(style) => handleVisualize(style, true)}
                                            className="shadow-[0_0_50px_rgba(79,70,229,0.1)] border-indigo-500/20"
                                        />
                                    </div>
                                )}

                                {(comicData || isSketching) && (
                                    <div className="animate-in slide-in-from-bottom-20 fade-in duration-1000">
                                        <VisualizerBlock
                                            code={comicData?.code}
                                            title={comicData?.title}
                                            description={comicData?.description}
                                            onRegenerate={() => handleStory()}
                                            className="shadow-[0_0_50px_rgba(244,63,94,0.1)] border-rose-500/20"
                                        />
                                    </div>
                                )}

                                {!mindmapData && !comicData && (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto pt-12 animate-in fade-in zoom-in-95 duration-500">
                                        {/* Mind Map Card */}
                                        <div
                                            onClick={() => handleVisualize('mindmap', true)}
                                            className="group relative bg-slate-900/50 border border-white/5 rounded-[2.5rem] p-10 hover:border-indigo-500/50 hover:bg-indigo-500/5 transition-all cursor-pointer overflow-hidden"
                                        >
                                            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                                            <div className="relative z-10 flex flex-col items-center text-center">
                                                <div className="w-20 h-20 rounded-3xl bg-indigo-500/10 flex items-center justify-center mb-8 text-indigo-400 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-500">
                                                    <BrainCircuit className="h-10 w-10" />
                                                </div>
                                                <h3 className="text-2xl font-black text-white italic tracking-tight mb-3">NEURAL MAP</h3>
                                                <p className="text-slate-500 text-sm leading-relaxed mb-8">Deconstruct complex concepts into an interconnected visual knowledge graph.</p>
                                                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.2em] text-indigo-400 opacity-60 group-hover:opacity-100 transition-all">
                                                    {isSketching ? "Synthesizing..." : "Initialize Map"}
                                                    <ArrowRight className="h-3 w-3 group-hover:translate-x-1 transition-transform" />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Comic Card */}
                                        <div
                                            onClick={() => handleStory()}
                                            className="group relative bg-slate-900/50 border border-white/5 rounded-[2.5rem] p-10 hover:border-rose-500/50 hover:bg-rose-500/5 transition-all cursor-pointer overflow-hidden"
                                        >
                                            <div className="absolute inset-0 bg-gradient-to-br from-rose-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                                            <div className="relative z-10 flex flex-col items-center text-center">
                                                <div className="w-20 h-20 rounded-3xl bg-rose-500/10 flex items-center justify-center mb-8 text-rose-400 group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-500">
                                                    <Sparkles className="h-10 w-10" />
                                                </div>
                                                <h3 className="text-2xl font-black text-white italic tracking-tight mb-3">NARRATIVE COMIC</h3>
                                                <p className="text-slate-500 text-sm leading-relaxed mb-8">Transform technical content into a cinematic real-life analogy comic strip.</p>
                                                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.2em] text-rose-400 opacity-60 group-hover:opacity-100 transition-all">
                                                    {isSketching ? "Drafting..." : "Generate Story"}
                                                    <ArrowRight className="h-3 w-3 group-hover:translate-x-1 transition-transform" />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                    {desktopTab === 'notes' && (
                        <div className="absolute inset-0 bg-[#0f172a] flex flex-col items-center justify-start pt-12">
                            <div className="w-full max-w-3xl h-[85vh] flex flex-col gap-4">
                                <div className="flex items-center gap-4 border-b border-white/10 pb-6">
                                    <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                                        <Edit2 className="h-6 w-6" />
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-bold text-white">Personal Notes</h2>
                                        <p className="text-slate-400 text-sm">Jot down your thoughts. The AI Tutor can see these!</p>
                                    </div>
                                    <div className="ml-auto">
                                        {/* Code Studio accessible from global header */}
                                    </div>
                                </div>
                                <textarea
                                    value={localNote}
                                    onChange={handleLocalNoteChange}
                                    placeholder="Start typing your notes here..."
                                    className="flex-1 w-full bg-[#1e293b]/50 border border-white/10 rounded-2xl p-8 text-lg leading-relaxed text-slate-200 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500/50 overflow-y-auto placeholder:text-slate-600 font-serif [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
                                />
                            </div>
                        </div>
                    )}


                </div>



                {/* MODE SELECTION OVERLAY */}
                {showModeSelector && (
                    <div className="absolute inset-0 z-[60] bg-black/80 backdrop-blur-xl flex items-center justify-center p-6">
                        <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 gap-6 animate-in zoom-in-95 duration-300">
                            {/* Rapid Mode Card */}
                            <div
                                className="bg-[#1e293b] border border-white/5 rounded-3xl p-8 hover:border-orange-500/50 hover:bg-[#1e293b]/80 transition-all cursor-pointer group relative overflow-hidden"
                                onClick={() => {
                                    updateTopicMode(categoryId!, topicId!, 'concise');
                                    setShowModeSelector(false);
                                }}
                            >
                                <div className="absolute top-0 right-0 p-32 bg-orange-500/10 blur-[100px] rounded-full group-hover:bg-orange-500/20 transition-all" />
                                <div className="relative z-10">
                                    <div className="w-16 h-16 rounded-2xl bg-orange-500/10 flex items-center justify-center mb-6 text-3xl group-hover:scale-110 transition-transform">
                                        ⚡
                                    </div>
                                    <h3 className="text-3xl font-bold text-white mb-2">Rapid</h3>
                                    <p className="text-orange-400 font-medium tracking-wide text-sm mb-6 uppercase">Quick & Concise</p>
                                    <p className="text-slate-400 leading-relaxed mb-8">
                                        Perfect for quick reviews and getting the gist. Covers the essentials in about 2 mins.
                                    </p>
                                    <div className="flex items-center gap-2 text-white font-bold group-hover:translate-x-2 transition-transform">
                                        Generate Rapid Note <ArrowRight className="h-4 w-4" />
                                    </div>
                                </div>
                            </div>

                            {/* Deep Dive Mode Card */}
                            <div
                                className="bg-[#1e293b] border border-white/5 rounded-3xl p-8 hover:border-purple-500/50 hover:bg-[#1e293b]/80 transition-all cursor-pointer group relative overflow-hidden"
                                onClick={() => {
                                    updateTopicMode(categoryId!, topicId!, 'deep');
                                    setShowModeSelector(false);
                                }}
                            >
                                <div className="absolute top-0 right-0 p-32 bg-purple-500/10 blur-[100px] rounded-full group-hover:bg-purple-500/20 transition-all" />
                                <div className="relative z-10">
                                    <div className="w-16 h-16 rounded-2xl bg-purple-500/10 flex items-center justify-center mb-6 text-3xl group-hover:scale-110 transition-transform">
                                        📚
                                    </div>
                                    <h3 className="text-3xl font-bold text-white mb-2">Deep Dive</h3>
                                    <p className="text-purple-400 font-medium tracking-wide text-sm mb-6 uppercase">Comprehensive Mastery</p>
                                    <p className="text-slate-400 leading-relaxed mb-8">
                                        A thorough exploration of the topic with detailed examples, history, and deep analysis.
                                    </p>
                                    <div className="flex items-center gap-2 text-white font-bold group-hover:translate-x-2 transition-transform">
                                        Start Deep Dive <ArrowRight className="h-4 w-4" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* ========================================================================= */}
            {/* MOBILE VIEW (Visible on < MD) */}
            {/* ========================================================================= */}
            <div className="md:hidden min-h-screen bg-[#020617] text-slate-100 pb-24 font-sans selection:bg-indigo-500/30 relative overflow-hidden">
                {/* Background Orbs */}
                <div className="fixed top-[-10%] right-[-10%] w-[300px] h-[300px] bg-indigo-600/20 rounded-full blur-[80px] pointer-events-none mix-blend-screen z-0 pointer-events-none" />
                <div className="fixed bottom-[-10%] left-[-10%] w-[300px] h-[300px] bg-purple-600/10 rounded-full blur-[80px] pointer-events-none z-0" />
                {/* Slimmer Header: h-12 instead of h-16 */}
                <header className="fixed top-0 left-0 right-0 h-12 bg-slate-950/95 backdrop-blur-md z-50 flex items-center justify-between px-4 border-b border-white/5">
                    <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="rounded-full hover:bg-white/10 text-white h-8 w-8">
                        <ArrowLeft className="h-4 w-4" />
                    </Button>

                    <div className="flex flex-col items-center flex-1 mx-2 overflow-hidden">
                        <div className="flex items-center gap-1.5">
                            <span className="text-[9px] uppercase tracking-widest text-indigo-400 font-bold truncate">
                                {activeMobileTab === 'notes' ? "Study Roadmap" : "Lesson"}
                            </span>
                            {content && (
                                <div className={cn(
                                    "w-1.5 h-1.5 rounded-full",
                                    isOnline ? "bg-cyan-500 animate-pulse" : "bg-amber-500"
                                )} />
                            )}
                        </div>
                        <span className="text-xs font-semibold truncate w-full text-center">
                            {activeMobileTab === 'notes' ? currentSubTopic?.title : currentTopic?.title}
                        </span>
                        {/* Mobile Focus Timer Mini */}
                        {!isLessonCompleted ? (
                             <button 
                                onClick={() => isTimerRunning ? handleCompleteLesson() : setIsTimerRunning(true)}
                                className={cn("text-[9px] font-bold uppercase tracking-widest mt-0.5 px-2 py-0.5 rounded-full transition-colors", isTimerRunning ? "text-white bg-rose-500 animate-pulse shadow-md" : "text-slate-400 bg-white/10 hover:bg-white/20")}
                             >
                                 {isTimerRunning ? `${Math.floor(timerSeconds/60)}m : Tap to Log` : "▶ Focus Timer"}
                             </button>
                        ) : (
                            <span className="text-[9px] font-bold uppercase tracking-widest mt-0.5 text-emerald-400 flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" /> Done
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-1">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={handleToggleSpeech}
                            className={cn(
                                "h-8 w-8 rounded-full transition-all",
                                isSpeaking || isTranslating
                                    ? "text-white bg-indigo-600 hover:bg-indigo-700 animate-pulse"
                                    : "text-slate-300 hover:bg-white/10"
                            )}
                        >
                            {isTranslating ? (
                                <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
                            ) : isSpeaking ? (
                                <VolumeX className="h-4 w-4" />
                            ) : (
                                <Volume2 className="h-4 w-4" />
                            )}
                        </Button>

                        {activeMobileTab === 'notes' && (
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handwrittenNoteRef.current?.exportPDF()}
                                disabled={handwrittenNoteRef.current?.isExporting}
                                className="h-8 w-8 rounded-full bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400"
                            >
                                {handwrittenNoteRef.current?.isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                            </Button>
                        )}

                        <Sheet>
                            <SheetTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full hover:bg-white/10 text-slate-300">
                                    <Settings className="h-4 w-4" />
                                </Button>
                            </SheetTrigger>
                            <SheetContent side="bottom" className="h-[75vh] bg-[#0F1115] border-white/10 rounded-t-[2.5rem] p-6 text-slate-200 no-scrollbar">
                                <SheetHeader className="pb-6">
                                    <SheetTitle className="text-white text-xl font-bold flex items-center gap-2">
                                        <Settings className="h-5 w-5 text-indigo-400" />
                                        Lesson Settings
                                    </SheetTitle>
                                </SheetHeader>
                                <div className="space-y-6 overflow-y-auto max-h-full pb-10 no-scrollbar">
                                    {/* Language Selector */}
                                    <div className="space-y-3">
                                        <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                                            <Globe2 className="h-3 w-3" />
                                            Read Aloud Language
                                        </label>
                                        <Select value={targetLanguage} onValueChange={handleLanguageChange}>
                                            <SelectTrigger className="w-full h-12 bg-black/40 border-white/10 text-slate-200 rounded-xl px-4 focus:ring-1 focus:ring-indigo-500/50">
                                                <SelectValue>
                                                    {LANGUAGES.find(l => l.code === targetLanguage)?.name || "Select Language"}
                                                </SelectValue>
                                            </SelectTrigger>
                                            <SelectContent className="max-h-[300px] bg-[#0F1115] border-white/10 text-slate-200 no-scrollbar">
                                                {LANGUAGES.map((lang) => (
                                                    <SelectItem key={lang.code} value={lang.code} className="py-3">
                                                        {lang.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    {/* Tone Selector */}
                                    {targetLanguage !== 'en' && (
                                        <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
                                            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                                                Translation Style
                                            </label>
                                            <div className="grid grid-cols-2 gap-2">
                                                {(() => {
                                                    const mixedLabel = (() => {
                                                        if (targetLanguage.startsWith('hi')) return 'Hinglish';
                                                        if (targetLanguage.startsWith('kn')) return 'Kanglish';
                                                        if (targetLanguage.startsWith('ta')) return 'Tanglish';
                                                        if (targetLanguage.startsWith('te')) return 'Tenglish';
                                                        if (targetLanguage.startsWith('ml')) return 'Manglish';
                                                        if (targetLanguage.startsWith('bn')) return 'Benglish';
                                                        if (targetLanguage.startsWith('mr')) return 'Marathlish';
                                                        if (targetLanguage.startsWith('gu')) return 'Gujglish';
                                                        if (targetLanguage.startsWith('pa')) return 'Punjlish';
                                                        return 'Mixed Mode';
                                                    })();

                                                    return [
                                                        { id: 'standard', label: 'Standard' },
                                                        { id: 'formal', label: 'Teacher' },
                                                        { id: 'casual', label: 'Mentor' },
                                                        { id: 'storytelling', label: 'Story' },
                                                        ...(targetLanguage.match(/hi|kn|te|ta|ml|mr|bn|gu|pa|or|ur|as|sa|mai/) ? [{ id: 'hinglish', label: mixedLabel }] : [])
                                                    ].map((t) => (
                                                        <button
                                                            key={t.id}
                                                            onClick={() => setTranslationTone(t.id as any)}
                                                            className={cn(
                                                                "py-2.5 rounded-xl text-[11px] font-bold transition-all border flex items-center justify-center gap-2",
                                                                translationTone === t.id
                                                                    ? "bg-indigo-600 text-white border-indigo-400 shadow-lg shadow-indigo-600/20"
                                                                    : "bg-white/5 text-slate-400 border-white/5 hover:bg-white/10"
                                                            )}
                                                        >
                                                            {t.label}
                                                        </button>
                                                    ));
                                                })()}
                                            </div>
                                        </div>
                                    )}

                                    {/* Voice & Accent Selector */}
                                    <div className="space-y-3">
                                        <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center justify-between">
                                            <span className="flex items-center gap-2">
                                                <Mic className="h-3 w-3" />
                                                Voice & Accent
                                            </span>
                                            <span className="text-[10px] bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded-full font-bold">
                                                {voices.filter(v => v.lang.startsWith(targetLanguage)).length || voices.length} Available
                                            </span>
                                        </label>
                                        <Select
                                            value={selectedVoice}
                                            onValueChange={(val) => updateVoiceSettings({ selectedVoice: val })}
                                        >
                                            <SelectTrigger className="w-full h-16 bg-black/40 border-white/10 text-slate-200 rounded-2xl px-4 text-left focus:ring-1 focus:ring-indigo-500/50">
                                                <div className="flex flex-col">
                                                    <span className="text-[9px] text-indigo-400 font-black uppercase tracking-widest mb-0.5">
                                                        {voices.find(v => v.name === selectedVoice)
                                                            ? getRegionName(voices.find(v => v.name === selectedVoice)!.lang)
                                                            : "Global"} Accent
                                                    </span>
                                                    <div className="text-sm font-bold truncate">
                                                        {selectedVoice ? selectedVoice.replace(/Microsoft |Google /g, '') : "Choose a voice"}
                                                    </div>
                                                </div>
                                            </SelectTrigger>
                                            <SelectContent className="max-h-[40vh] bg-[#0F1115] border-white/10 text-slate-200 no-scrollbar">
                                                {(() => {
                                                    const filteredVoices = voices.filter(v => v.lang.startsWith(targetLanguage)).length > 0
                                                        ? voices.filter(v => v.lang.startsWith(targetLanguage))
                                                        : voices;

                                                    const groups: Record<string, SpeechSynthesisVoice[]> = {};
                                                    filteredVoices.forEach(v => {
                                                        const region = getRegionName(v.lang);
                                                        if (!groups[region]) groups[region] = [];
                                                        groups[region].push(v);
                                                    });

                                                    return Object.entries(groups).map(([region, regionVoices]) => (
                                                        <div key={region} className="mb-2">
                                                            <div className="px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.2em] text-slate-500 bg-white/5 border-y border-white/5 mb-1">{region}</div>
                                                            {regionVoices.map((voice) => (
                                                                <SelectItem key={voice.name} value={voice.name} className="py-3 rounded-lg mx-1 focus:bg-indigo-500/10 focus:text-indigo-400 transition-colors">
                                                                    <div className="flex flex-col text-left w-full">
                                                                        <span className="font-bold text-xs">{voice.name.replace(/Microsoft |Google /g, '')}</span>
                                                                        <div className="text-[10px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                                                                            <span className="px-1 border border-white/10 rounded-sm text-[8px] uppercase font-medium">{voice.lang}</span>
                                                                            <span>•</span>
                                                                            <span className={cn(voice.name.includes("Google") ? "text-indigo-400 font-medium" : "text-slate-500")}>
                                                                                {voice.name.includes("Google") ? "Premium AI" : "Standard"}
                                                                            </span>
                                                                        </div>
                                                                    </div>
                                                                </SelectItem>
                                                            ))}
                                                        </div>
                                                    ));
                                                })()}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    {/* Appearance */}
                                    <div className="space-y-6 pt-4 border-t border-white/5">
                                        <div className="space-y-3">
                                            <div className="flex justify-between items-center">
                                                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Font Size</label>
                                                <span className="text-indigo-400 font-bold text-xs">{fontSize}px</span>
                                            </div>
                                            <Slider
                                                value={[fontSize]}
                                                onValueChange={(v) => setFontSize(v[0])}
                                                min={14}
                                                max={24}
                                                step={1}
                                            />
                                        </div>

                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => setFontSerif(false)}
                                                className={cn(
                                                    "flex-1 py-3.5 rounded-2xl text-[11px] font-bold transition-all border",
                                                    !fontSerif ? "bg-indigo-600 text-white border-indigo-400" : "bg-white/5 text-slate-400 border-white/5"
                                                )}
                                            >
                                                SANS
                                            </button>
                                            <button
                                                onClick={() => setFontSerif(true)}
                                                className={cn(
                                                    "flex-1 py-3.5 rounded-2xl text-[11px] font-serif font-bold transition-all border",
                                                    fontSerif ? "bg-indigo-600 text-white border-indigo-400" : "bg-white/5 text-slate-400 border-white/5"
                                                )}
                                            >
                                                SERIF
                                            </button>
                                        </div>

                                        {/* Themes */}
                                        <div className="space-y-3">
                                            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Page Color</label>
                                            <div className="flex items-center gap-4 p-3.5 bg-black/40 rounded-2xl border border-white/5">
                                                <div className="relative h-9 w-9 rounded-full border border-white/20 overflow-hidden shadow-inner">
                                                    <div className="absolute inset-0" style={{ backgroundColor: bgColor }} />
                                                    <input
                                                        type="color"
                                                        value={bgColor}
                                                        onChange={(e) => handleBgColorChange(e.target.value)}
                                                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full scale-150"
                                                    />
                                                </div>
                                                <div className="flex-1">
                                                    <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider mb-0.5">Custom Tint</p>
                                                    <p className="text-xs text-indigo-400 font-mono leading-none">{bgColor.toUpperCase()}</p>
                                                </div>
                                                <button
                                                    onClick={() => handleBgColorChange('#ffffff')}
                                                    className="px-3 py-1.5 rounded-lg bg-white/5 text-[9px] font-bold text-slate-400 border border-white/10"
                                                >
                                                    RESET
                                                </button>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-3 gap-2">
                                            {(['dark', 'sepia', 'light'] as const).map((t) => (
                                                <button
                                                    key={t}
                                                    onClick={() => setTheme(t)}
                                                    className={cn(
                                                        "py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest border transition-all",
                                                        theme === t
                                                            ? "bg-indigo-600 text-white border-indigo-400"
                                                            : "bg-white/5 text-slate-500 border-white/5"
                                                    )}
                                                >
                                                    {t}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </SheetContent>
                        </Sheet>
                    </div>
                </header>



                <main className="pt-16 pb-24 px-4 h-screen overflow-y-auto scrollbar-none">
                    {activeMobileTab === 'read' && (
                        <div
                            className="min-h-[500px] border-b border-white/5 pb-20"
                            style={{ backgroundColor: bgColor !== '#ffffff' ? bgColor : undefined }}
                        >
                            {isLoading ? (
                                <div className="flex flex-col items-center justify-center py-20 gap-4 text-slate-400">
                                    <Sparkles className="h-8 w-8 animate-pulse text-indigo-500" />
                                    <p className="animate-pulse font-medium">Crafting your lesson...</p>
                                </div>
                            ) : (
                                <LessonContent
                                    content={content}
                                    theme={theme}
                                    fontSize={fontSize}
                                    isLoading={isLoading}
                                    desktopTab="read"
                                    learnerProfile={learnerProfile}
                                    quizResults={quizResults}
                                />
                            )}
                        </div>
                    )}

                    {activeMobileTab === 'watch' && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
                            {/* Video Player Card */}
                            <div className="rounded-[2rem] overflow-hidden border border-white/10 bg-black aspect-video shadow-2xl relative group">
                                {isVideoLoading ? (
                                    <div className="absolute inset-0 flex flex-col items-center justify-center space-y-4 bg-zinc-950">
                                        <div className="relative">
                                            <div className="absolute inset-0 rounded-full bg-cyan-500/20 blur-[30px] animate-pulse" />
                                            <Sparkles className="relative h-10 w-10 text-cyan-400 animate-spin-slow" />
                                        </div>
                                        <p className="text-cyan-200 font-mono text-[10px] tracking-[0.2em] uppercase animate-pulse">Loading Stream...</p>
                                    </div>
                                ) : videoId ? (
                                    <iframe
                                        width="100%" height="100%"
                                        src={`https://www.youtube.com/embed/${videoId}?autoplay=0&rel=0&modestbranding=1&controls=1${startTime > 0 ? `&start=${startTime}` : ''}`}
                                        title="Video player" frameBorder="0"
                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                        allowFullScreen className="w-full h-full"
                                    />
                                ) : (
                                    <div className="absolute inset-0 flex items-center justify-center bg-zinc-950/20">
                                        <Button
                                            size="lg"
                                            className="h-16 px-8 text-lg font-bold rounded-full bg-white/5 hover:bg-cyan-500/10 border border-white/10 hover:border-cyan-500/50 backdrop-blur-md transition-all active:scale-95 shadow-[0_0_30px_rgba(6,182,212,0.2)]"
                                            onClick={generateVideo}
                                        >
                                            <Video className="mr-3 h-6 w-6 text-cyan-400" />
                                            <span className="bg-gradient-to-r from-white to-cyan-200 bg-clip-text text-transparent">Start Video</span>
                                        </Button>
                                    </div>
                                )}
                            </div>

                            {/* Mobile Controls */}
                            <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-none">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setIsSearchOpen(true)}
                                    className="rounded-full border-white/10 bg-slate-900/50 text-slate-300 whitespace-nowrap"
                                >
                                    <Search className="mr-2 h-3.5 w-3.5" /> Change Video
                                </Button>
                            </div>

                            {/* Video Notes Stream */}
                            <div className="bg-slate-900/50 rounded-[2rem] p-6 border border-white/5 shadow-inner">
                                <div className="flex items-center justify-between mb-4 border-b border-white/5 pb-4">
                                    <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Video Analysis</span>
                                    <div className="flex gap-2">
                                        <Button
                                            variant="ghost" size="sm"
                                            className={cn(
                                                "h-8 px-3 rounded-full text-[10px] uppercase tracking-tighter transition-all",
                                                videoId && videoFeedback[videoId]?.helpful === true
                                                    ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30"
                                                    : "bg-white/5 text-slate-400 border border-transparent"
                                            )}
                                            onClick={() => handleVideoFeedback(true)}
                                        >
                                            <Sparkles className="h-3 w-3 mr-1.5" /> Helpful
                                        </Button>
                                        <Button
                                            variant="ghost" size="sm"
                                            className={cn(
                                                "h-8 px-3 rounded-full text-[10px] uppercase tracking-tighter transition-all",
                                                videoId && videoFeedback[videoId]?.helpful === false
                                                    ? "bg-red-500/20 text-red-400 border border-red-500/30"
                                                    : "bg-white/5 text-slate-400 border border-transparent"
                                            )}
                                            onClick={() => handleVideoFeedback(false)}
                                        >
                                            <X className="h-3 w-3 mr-1.5" /> Not Useful
                                        </Button>
                                    </div>
                                </div>
                                <div className="prose prose-invert prose-sm max-w-none">
                                    <MarkdownRenderer content={videoContent || ""} theme={theme} />
                                </div>
                            </div>
                        </div>
                    )}


                    {activeMobileTab === 'notes' && (
                        <div className="fixed top-14 bottom-24 left-0 right-0 z-20 animate-in fade-in zoom-in-95 duration-300 bg-[#fdfbf7]">
                            {currentNote ? (
                                <HandwrittenNote
                                    ref={handwrittenNoteRef}
                                    data={currentNote}
                                    onClose={() => setActiveMobileTab('read')}
                                    variant="embedded"
                                />
                            ) : (
                                <div className="flex flex-col items-center justify-center h-full text-center p-6 bg-slate-900/50 rounded-3xl border border-white/10 backdrop-blur-sm">
                                    <p className="text-slate-400 mb-6">No notes generated yet.</p>
                                    <Button onClick={handleGenerateNote} disabled={isGeneratingNote}>
                                        {isGeneratingNote ? <Loader2 className="animate-spin mr-2" /> : <PenTool className="mr-2" />}
                                        Generate Notes
                                    </Button>
                                </div>
                            )}
                        </div>
                    )}


                    {
                        activeMobileTab === 'sketch' && (
                            <div className="h-full animate-in fade-in zoom-in-95 duration-500 pb-20 px-4 space-y-8 overflow-y-auto no-scrollbar">
                                <div className="pt-8 text-center space-y-2">
                                    <h2 className="text-2xl font-black text-white italic tracking-tighter">AI STUDIO</h2>
                                    <p className="text-slate-500 text-xs uppercase tracking-[0.2em]">Automated Intelligence Output</p>

                                    {(mindmapData || comicData || isSketching) && (
                                        <button
                                            onClick={handleResetStudio}
                                            className="flex items-center gap-1.5 mx-auto text-[10px] font-bold text-indigo-400 uppercase tracking-widest mt-2"
                                        >
                                            <ArrowLeft className="h-3.5 w-3.5" />
                                            Return to Selection
                                        </button>
                                    )}
                                </div>

                                {(mindmapData || isSketching) && (
                                    <div className="animate-in slide-in-from-bottom-10 duration-700">
                                        <VisualizerBlock
                                            code={mindmapData?.code}
                                            title={mindmapData?.title}
                                            description={mindmapData?.description}
                                            onRegenerate={() => handleVisualize('mindmap', true)}
                                            onStyleChange={(style) => handleVisualize(style, true)}
                                            className="min-h-[400px] border-indigo-500/20"
                                        />
                                    </div>
                                )}

                                {(comicData || isSketching) && (
                                    <div className="animate-in slide-in-from-bottom-20 duration-1000 pb-12">
                                        <VisualizerBlock
                                            code={comicData?.code}
                                            title={comicData?.title}
                                            description={comicData?.description}
                                            onRegenerate={() => handleStory()}
                                            className="min-h-[500px] border-rose-500/20"
                                        />
                                    </div>
                                )}

                                {!mindmapData && !comicData && (
                                    <div className="space-y-4 pt-4 animate-in fade-in slide-in-from-bottom-8 duration-500">
                                        <button
                                            onClick={() => handleVisualize('mindmap', true)}
                                            className="w-full relative overflow-hidden bg-indigo-500/10 border border-indigo-500/20 rounded-3xl p-6 text-left active:scale-[0.98] transition-all"
                                        >
                                            <div className="flex items-start gap-4">
                                                <div className="p-3 bg-indigo-500/20 rounded-xl text-indigo-400">
                                                    <BrainCircuit className="h-6 w-6" />
                                                </div>
                                                <div className="flex-1">
                                                    <h3 className="font-black text-white italic tracking-tight">VISUAL MINDMAP</h3>
                                                    <p className="text-slate-400 text-[10px] uppercase tracking-wider mt-1">Conceptual Deconstruction</p>
                                                </div>
                                                <ArrowRight className="h-5 w-5 text-indigo-500/40" />
                                            </div>
                                        </button>

                                        <button
                                            onClick={() => handleStory()}
                                            className="w-full relative overflow-hidden bg-rose-500/10 border border-rose-500/20 rounded-3xl p-6 text-left active:scale-[0.98] transition-all"
                                        >
                                            <div className="flex items-start gap-4">
                                                <div className="p-3 bg-rose-500/20 rounded-xl text-rose-400">
                                                    <Sparkles className="h-6 w-6" />
                                                </div>
                                                <div className="flex-1">
                                                    <h3 className="font-black text-white italic tracking-tight">NARRATIVE STORY</h3>
                                                    <p className="text-slate-400 text-[10px] uppercase tracking-wider mt-1">Analogy Based Comic</p>
                                                </div>
                                                <ArrowRight className="h-5 w-5 text-rose-500/40" />
                                            </div>
                                        </button>

                                        {isSketching && (
                                            <div className="flex items-center justify-center gap-2 py-8 text-slate-500 animate-pulse">
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                                <span className="text-[10px] font-bold uppercase tracking-[0.2em]">Neural Synthesis Active ...</span>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )
                    }

                    {
                        activeMobileTab === 'quiz' && currentTopic && currentSubTopic && (
                            <div className="pb-24 animate-in fade-in slide-in-from-right-8 duration-300">
                                <ModuleQuiz
                                    topic={currentTopic}
                                    subTopic={currentSubTopic}
                                    onComplete={() => setActiveMobileTab('read')}
                                    onCancel={() => setActiveMobileTab('read')}
                                />
                            </div>
                        )
                    }
                </main>

                {/* Mobile Bottom Navigation - 5 Items - Fixed */}
                <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[#020617]/95 backdrop-blur-xl border-t border-white/5 p-2 pb-6 z-[100] grid grid-cols-5 gap-1 shadow-2xl">
                    <button
                        onClick={() => setActiveMobileTab('read')}
                        className={cn(
                            "flex flex-col items-center justify-center p-2 rounded-xl transition-all active:scale-95",
                            activeMobileTab === 'read' ? "bg-indigo-500/20 text-indigo-400" : "text-slate-500 hover:text-slate-300"
                        )}
                    >
                        <BookOpen className="h-4 w-4 mb-1" />
                        <span className="text-[8px] font-bold uppercase tracking-wider">Read</span>
                    </button>

                    <button
                        onClick={() => setActiveMobileTab('watch')}
                        className={cn(
                            "flex flex-col items-center justify-center p-2 rounded-xl transition-all active:scale-95",
                            activeMobileTab === 'watch' ? "bg-indigo-500/20 text-indigo-400" : "text-slate-500 hover:text-slate-300"
                        )}
                    >
                        <Video className="h-4 w-4 mb-1" />
                        <span className="text-[8px] font-bold uppercase tracking-wider">Watch</span>
                    </button>


                    <button
                        onClick={() => {
                            if (!currentNote && !isGeneratingNote) handleGenerateNote();
                            setActiveMobileTab('notes');
                        }}
                        className={cn(
                            "flex flex-col items-center justify-center p-2 rounded-xl transition-all active:scale-95",
                            activeMobileTab === 'notes' ? "bg-pink-500/20 text-pink-400" : "text-slate-500 hover:text-slate-300"
                        )}
                    >
                        {isGeneratingNote ? <Loader2 className="h-4 w-4 mb-1 animate-spin" /> : <PenTool className="h-4 w-4 mb-1" />}
                        <span className="text-[8px] font-bold uppercase tracking-wider">Notes</span>
                    </button>

                    <button
                        onClick={() => setActiveMobileTab('sketch')}
                        className={cn(
                            "flex flex-col items-center justify-center p-2 rounded-xl transition-all active:scale-95",
                            activeMobileTab === 'sketch' ? "bg-blue-500/20 text-blue-400" : "text-slate-500 hover:text-slate-300"
                        )}
                    >
                        {isSketching ? <Loader2 className="h-4 w-4 mb-1 animate-spin" /> : <Sparkles className="h-4 w-4 mb-1" />}
                        <span className="text-[8px] font-bold uppercase tracking-wider">Studio</span>
                    </button>

                    <button
                        onClick={() => setActiveMobileTab('quiz')}
                        className={cn(
                            "flex flex-col items-center justify-center p-2 rounded-xl transition-all active:scale-95",
                            activeMobileTab === 'quiz' ? "bg-green-500/20 text-green-400" : "text-slate-500 hover:text-slate-300"
                        )}
                    >
                        <GraduationCap className="h-4 w-4 mb-1" />
                        <span className="text-[8px] font-bold uppercase tracking-wider">Quiz</span>
                    </button>
                </div>
                <AICodeEditorSheet
                    open={isCodeEditorOpen}
                    onOpenChange={setIsCodeEditorOpen}
                    initialCode={codeEditorInitialCode}
                    initialLanguage={codeEditorLanguage}
                    topicContext={currentSubTopic?.title || "General Programming"}
                />
            </div>
        </>
    );
}
