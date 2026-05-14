import { useParams, Link } from "react-router-dom";
import { useAppStore } from "@/store/useAppStore";
import { ArrowLeft, Clock, CheckCircle2, Download, Loader2, Sparkles, TrendingUp, AlertCircle } from "lucide-react";
import { SegmentedProgressBar } from "@/components/ui/segmented-progress-bar";
import { StudyTrendChart } from "@/components/ui/StudyTrendChart";
import { TimeDistributionChart } from "@/components/ui/TimeDistributionChart";
import { DynamicRoadmapImage } from "@/components/ui/dynamic-roadmap-image";
import { cn } from "@/lib/utils";
import { SEO } from "@/components/SEO";
import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { generateLessonContent, generateHandwrittenLayout } from "@/lib/ai-service";
import { createPDFDoc, addPageToPDF, savePDF } from "@/lib/pdf-service";
import { HandwrittenNote } from "@/components/HandwrittenNote";
import { createRoot } from "react-dom/client"; // For off-screen rendering trick

export default function CategoryView() {
    const { categoryId } = useParams();
    const { categories } = useAppStore();

    const category = categories.find((c) => c.id === categoryId);

    // PDF Generation State
    const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
    const [pdfProgress, setPdfProgress] = useState("");
    const pdfContainerRef = useRef<HTMLDivElement>(null);
    const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());

    const toggleModule = (moduleId: string) => {
        setExpandedModules(prev => {
            const next = new Set(prev);
            if (next.has(moduleId)) next.delete(moduleId);
            else next.add(moduleId);
            return next;
        });
    };

    if (!category) return <div className="p-8 text-center text-slate-500">Category not found</div>;

    const handleDownloadNotebook = async () => {
        if (!category || !pdfContainerRef.current) return;

        try {
            setIsGeneratingPDF(true);
            const doc = createPDFDoc();
            let pageCount = 0;

            // Collect all lessons
            const allLessons: { topic: string; subtopic: any }[] = [];
            category.topics.forEach(t => {
                t.subtopics?.forEach(s => {
                    allLessons.push({ topic: t.title, subtopic: s });
                });
            });

            for (let i = 0; i < allLessons.length; i++) {
                const { topic, subtopic } = allLessons[i];
                setPdfProgress(`Generating note for: ${subtopic.title} (${i + 1}/${allLessons.length})...`);

                // 1. Get Content (Mock check or generate)
                // ideally we check cache, but for now we regenerate to ensure fresh layout or just pass title if simple
                // optimizing: generate content only if needed. 
                // leveraging existing generateLessonContent logic which is fast-ish.
                const lessonContent = await generateLessonContent(topic, subtopic.title, category.level || 'Intermediate');

                // 2. Generate Layout
                const layout = await generateHandwrittenLayout(
                    typeof lessonContent === 'string' ? lessonContent : (lessonContent.sections?.map((s: any) => s.content).join('\n') || "")
                );

                // 3. Render off-screen (React 18 way or just simple portal)
                // We use a temporary mount point in our hidden ref
                // Setting state here causes re-renders of the whole page which is slow.
                // Instead, we manually render into the hidden div using createRoot for this isolated task

                const mountPoint = document.createElement('div');
                pdfContainerRef.current.appendChild(mountPoint);
                const root = createRoot(mountPoint);

                // Wrap in a promise to wait for "rendering" (especially Mermaid)
                await new Promise<void>((resolve) => {
                    root.render(
                        <HandwrittenNote
                            data={layout}
                            onClose={() => { }}
                        // Prop to tell component it's in "PDF Mode" if needed (scrolling fix already applied helps)
                        />
                    );
                    // Wait for Mermaid + DOM
                    setTimeout(resolve, 2000);
                });

                // 4. Capture
                // The HandwrittenNote has 'fixed inset-0'. For PDF capture we need it static.
                // We might need to override classNames in HandwrittenNote or wrap it.
                // Hack: We capture looking for the specific inner div class .bg-[#fdfbf7]
                const noteElement = mountPoint.querySelector('.bg-\\[\\#fdfbf7\\]') as HTMLElement;

                if (noteElement) {
                    await addPageToPDF(doc, noteElement, pageCount === 0);
                    pageCount++;
                }

                // Cleanup
                root.unmount();
                mountPoint.remove();
            }

            setPdfProgress("Finalizing PDF...");
            savePDF(doc, `${category.title}_Digital_Notebook.pdf`);

        } catch (error) {
            console.error("PDF Gen Failed", error);
            alert("Failed to generate PDF. Please try again.");
        } finally {
            setIsGeneratingPDF(false);
            setPdfProgress("");
        }
    };

    return (
        <div 
            className="min-h-screen bg-[#000000] text-white p-4 md:p-8"
            style={{ paddingTop: 'calc(1rem + var(--safe-area-inset-top))' }}
        >
            <div className="space-y-8 animate-in fade-in duration-500 max-w-5xl mx-auto">
                <SEO title={category.title} />

                {/* Hero Header Section */}
                <div className="relative overflow-hidden rounded-[2.5rem] p-8 md:p-12 mb-8 group min-h-[300px] flex flex-col justify-end">
                    {/* Background Image */}
                    <div className="absolute inset-0 z-0">
                        <DynamicRoadmapImage 
                            src={category.imageUrl}
                            alt={category.title}
                            className="w-full h-full transition-transform duration-1000 group-hover:scale-105"
                        />
                    </div>

                    {/* Content */}
                    <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-end justify-between">
                        <div className="space-y-4 max-w-2xl">
                            <Link
                                to="/"
                                className="inline-flex items-center text-xs font-bold text-white/70 hover:text-white transition-colors bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/5 hover:bg-white/20"
                            >
                                <ArrowLeft className="mr-1 h-3 w-3" /> Dashboard
                            </Link>

                            <div className="space-y-1">
                                <h1 className="text-5xl md:text-7xl font-black tracking-tighter text-white drop-shadow-2xl">
                                    {category.title.toLowerCase()}
                                </h1>
                                <div className="flex items-center gap-3">
                                    <span className="bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-bold px-3 py-1 rounded-full capitalize backdrop-blur-md">
                                        {category.level || 'Intermediate'}
                                    </span>
                                    <span className="flex items-center gap-1.5 text-white/60 text-xs font-mono bg-black/20 px-3 py-1 rounded-full backdrop-blur-md border border-white/5">
                                        <Clock className="h-3 w-3" />
                                        {Math.floor((category.totalTimeSpent || 0) / 60)}h {(category.totalTimeSpent || 0) % 60}m Learned
                                        {category.aiMetrics?.estimatedRemainingMinutes !== undefined && (
                                            <>
                                                <span className="mx-1 opacity-50">|</span>
                                                <span className="text-orange-400">
                                                    ETA: {Math.floor(category.aiMetrics.estimatedRemainingMinutes / 60)}h {category.aiMetrics.estimatedRemainingMinutes % 60}m
                                                </span>
                                            </>
                                        )}
                                    </span>
                                </div>
                            </div>

                            {/* Progress Bar Visual */}
                            <div className="space-y-3 pt-2">
                                <div className="flex justify-between items-end">
                                    <div className="flex flex-col">
                                        <span className="text-[10px] font-black text-white/50 uppercase tracking-[0.2em] leading-none mb-1.5">Interactive Roadmap Progress</span>
                                        {category.aiMetrics && (
                                            <div className="flex items-center gap-4 mt-2">
                                                <div className="flex items-center gap-1.5">
                                                    <TrendingUp className="h-3 w-3 text-indigo-400" />
                                                    <span className="text-[9px] font-black text-indigo-400/80 uppercase tracking-widest">
                                                        {(category.aiMetrics.efficiencyIndex / 100).toFixed(1)}x Learning Velocity
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-1.5">
                                                    <span className={cn(
                                                        "text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-sm border",
                                                        category.scheduleStatus === 'healthy' ? "text-green-400 border-green-500/20 bg-green-500/10" :
                                                        category.scheduleStatus === 'at-risk' ? "text-yellow-400 border-yellow-500/20 bg-yellow-500/10" :
                                                        "text-red-400 border-red-500/20 bg-red-500/10"
                                                    )}>
                                                        {category.scheduleStatus || 'healthy'} PACING
                                                    </span>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex flex-col items-end">
                                        <span className="text-3xl font-black text-white tracking-tighter leading-none">{category.totalProgress || 0}%</span>
                                        <span className="text-[8px] font-black text-white/30 uppercase tracking-tighter">Total Mastery</span>
                                    </div>
                                </div>
                                <SegmentedProgressBar 
                                    completed={category.aiMetrics?.progressSegments.completed || category.totalProgress || 0}
                                    inProgress={category.aiMetrics?.progressSegments.inProgress || 0}
                                    height="h-2.5"
                                    className="md:w-full border border-white/5 shadow-2xl"
                                />

                                {category.scheduleStatus && category.scheduleStatus !== 'healthy' && (
                                    <div className={cn(
                                        "mt-4 p-4 rounded-2xl border animate-pulse flex items-start gap-3",
                                        category.scheduleStatus === 'at-risk' ? "bg-orange-500/10 border-orange-500/20 text-orange-400" : "bg-rose-500/10 border-rose-500/20 text-rose-400"
                                    )}>
                                        <AlertCircle className="h-5 w-5 mt-0.5" />
                                        <div className="flex flex-col gap-1.5">
                                            <span className="text-[10px] font-black uppercase tracking-widest leading-none">Velocity Critical Warning</span>
                                            <span className="text-xs font-bold leading-tight">
                                                {category.scheduleStatus === 'at-risk' 
                                                    ? "Study pacing is slowing down. Target velocity is falling behind schedule." 
                                                    : "Critical schedule delay. AI projects a missed deadline at current velocity."}
                                            </span>
                                            {category.aiMetrics?.bottlenecks && category.aiMetrics.bottlenecks.length > 0 && (
                                                <div className="pt-2 border-t border-white/5 mt-1">
                                                    <span className="text-[8px] font-black uppercase tracking-tighter opacity-60">Primary Bottlenecks:</span>
                                                    <div className="flex flex-wrap gap-1 mt-1">
                                                        {category.aiMetrics.bottlenecks.map((b, i) => (
                                                            <span key={i} className="text-[9px] font-bold bg-white/5 px-2 py-0.5 rounded-sm">
                                                                {b}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {category.studySessions && category.studySessions.length > 0 && (
                                    <StudyTrendChart 
                                        sessions={category.studySessions} 
                                        className="mt-10 pt-8 border-t border-white/5"
                                    />
                                )}

                                <TimeDistributionChart 
                                    category={category} 
                                    className="mt-10 pt-8 border-t border-white/5"
                                />
                            </div>
                        </div>

                        <div className="hidden md:block text-right">
                            <div className="h-24 w-24 rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10 flex flex-col items-center justify-center gap-1 shadow-2xl">
                                <span className="text-3xl font-black text-white">{category.totalProgress || 0}%</span>
                                <span className="text-[10px] font-bold text-white/50 uppercase tracking-widest">Mastery</span>
                            </div>

                            <Button
                                onClick={handleDownloadNotebook}
                                disabled={isGeneratingPDF}
                                className="mt-4 w-full bg-orange-500 hover:bg-orange-600 text-white border-0 font-bold tracking-wide shadow-lg shadow-orange-500/20"
                            >
                                {isGeneratingPDF ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                    <Download className="mr-2 h-4 w-4" />
                                )}
                                {isGeneratingPDF ? "Compiling..." : "PDF Notebook"}
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Modules / Topics Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {category.topics.map((topic, index) => {
                        const isCompleted = topic.progress === 100;

                        return (
                            <div
                                key={topic.id}
                                id={`topic-${topic.id}`}
                                className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-[2.5rem] p-8 relative overflow-hidden group hover:bg-white/10 transition-all duration-300 hover:scale-[1.01]"
                            >
                                <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                                {/* Decorative background blob */}
                                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />

                                <div className="relative z-10">
                                    <div className="flex items-center justify-between mb-6">
                                        <div className="h-10 w-10 rounded-2xl bg-white/5 flex items-center justify-center text-white/50 font-bold text-sm border border-white/5 group-hover:bg-indigo-500/20 group-hover:text-indigo-300 transition-colors">
                                            {isCompleted ? <CheckCircle2 className="h-5 w-5 text-green-400" /> : index + 1}
                                        </div>
                                        <div className="bg-black/20 backdrop-blur-md px-3 py-1 rounded-full border border-white/5 text-[10px] uppercase font-bold text-slate-400">
                                            {topic.subtopics?.length || 0} Lessons
                                        </div>
                                    </div>

                                    <div className="mb-6">
                                        <div className="flex justify-between items-start mb-2">
                                            <h2 className="text-xl font-bold text-white leading-tight flex-1">
                                                {topic.title}
                                            </h2>
                                            <div className="flex flex-col items-end shrink-0">
                                                <div className="flex items-center gap-1.5 text-indigo-400 font-bold">
                                                    <Clock className="h-3 w-3" />
                                                    <span className="text-sm font-black tracking-tighter">{topic.totalTimeSpent || 0}m</span>
                                                </div>
                                                <span className="text-[8px] text-slate-500 uppercase font-black tracking-widest">Invested</span>
                                            </div>
                                        </div>
                                        <p className="text-slate-400 text-[11px] leading-relaxed line-clamp-2 mb-4">
                                            {topic.description || "Master the core concepts and fundamental principles."}
                                        </p>

                                        {/* TOPIC LEVEL PROGRESS SEGMENTS */}
                                        <div className="space-y-1.5">
                                            <div className="flex justify-between items-center text-[8px] font-black uppercase tracking-widest text-slate-500">
                                                <div className="flex items-center gap-2">
                                                    <span>Mastery Depth</span>
                                                    {topic.mastery && (
                                                        <span className="text-indigo-400/80">{(topic.mastery.score || 0)}% score</span>
                                                    )}
                                                </div>
                                                <span className="text-white/60">{topic.progress}%</span>
                                            </div>
                                            <SegmentedProgressBar 
                                                completed={topic.progress === 100 ? 100 : (topic.progress > 0 ? topic.progress * 0.8 : 0)} // Mocking segments for topics if logic doesn't exist yet
                                                inProgress={topic.progress < 100 && topic.progress > 0 ? 20 : 0}
                                                height="h-1"
                                                className="bg-white/5 opacity-80"
                                            />
                                        </div>
                                    </div>

                                    {/* Lesson List Preview */}
                                    <div className="space-y-3">
                                        {(expandedModules.has(topic.id) ? topic.subtopics : topic.subtopics?.slice(0, 3)).map((sub) => (
                                            <Link
                                                key={sub.id}
                                                to={`/category/${categoryId}/topic/${topic.id}/lesson/${sub.id}`}
                                                className="block"
                                            >
                                                <div className="flex items-center gap-3 p-2 -mx-2 rounded-xl hover:bg-white/5 transition-colors group/link">
                                                    <div className={cn(
                                                        "h-1.5 w-1.5 rounded-full shrink-0",
                                                        sub.isCompleted ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]" : "bg-white/20 group-hover/link:bg-indigo-400"
                                                    )} />
                                                    <span className={cn(
                                                        "text-sm font-medium truncate flex-1 transition-colors",
                                                        sub.isCompleted ? "text-slate-500" : "text-slate-300 group-hover/link:text-white"
                                                    )}>
                                                        {sub.title}
                                                    </span>
                                                </div>
                                            </Link>
                                        ))}
                                        
                                        {topic.subtopics && topic.subtopics.length > 3 && (
                                            <button 
                                                onClick={() => toggleModule(topic.id)}
                                                className="w-full py-2 bg-white/5 hover:bg-white/10 rounded-xl text-[10px] font-black uppercase tracking-widest text-indigo-400/70 hover:text-indigo-400 transition-all border border-white/5 mt-2"
                                            >
                                                {expandedModules.has(topic.id) ? "Show Less" : `View all ${topic.subtopics.length} Lessons`}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Hidden Container for PDF Rendering */}
            <div ref={pdfContainerRef} className="absolute top-0 left-0 w-[1000px] opacity-0 pointer-events-none z-[-1]" />

            {/* PDF Generation Overlay */}
            {isGeneratingPDF && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center text-white">
                    <Loader2 className="h-12 w-12 text-orange-500 animate-spin mb-4" />
                    <h2 className="text-2xl font-bold mb-2">Creating Your Digital Notebook</h2>
                    <p className="text-slate-400 animate-pulse">{pdfProgress}</p>
                </div>
            )}
        </div>
    );
}
