import { useParams, Link } from "react-router-dom";
import { useAppStore } from "@/store/useAppStore";
import { ArrowLeft, Clock, CheckCircle2, Download, Loader2 } from "lucide-react";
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
        <div className="min-h-screen bg-[#000000] text-white p-4 md:p-8">
            <div className="space-y-8 animate-in fade-in duration-500 max-w-5xl mx-auto">
                <SEO title={category.title} />

                {/* Hero Header Section */}
                <div className="relative overflow-hidden rounded-[2.5rem] p-8 md:p-12 mb-8 group min-h-[300px] flex flex-col justify-end">
                    {/* Background Image */}
                    <div className="absolute inset-0 z-0">
                        <img
                            src={category.imageUrl || `https://image.pollinations.ai/prompt/${encodeURIComponent(category.title)}%20minimal%20abstract%20technology%20wallpaper%20dark%20theme%20quality%204k?width=1200&height=600&nologo=true`}
                            alt={category.title}
                            className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-[#020617]/80 to-transparent" />
                        <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" />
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
                                    </span>
                                </div>
                            </div>

                            {/* Progress Bar Visual */}
                            <div className="space-y-2">
                                <div className="flex justify-between text-xs font-bold text-white/80 uppercase tracking-widest">
                                    <span>Course Progress</span>
                                    <span>{category.totalProgress || 0}%</span>
                                </div>
                                <div className="h-2 w-full md:w-96 bg-white/10 rounded-full overflow-hidden backdrop-blur-md border border-white/5">
                                    <div
                                        className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full shadow-[0_0_20px_rgba(99,102,241,0.5)]"
                                        style={{ width: `${category.totalProgress || 0}%` }}
                                    />
                                </div>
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
                                        <h2 className="text-xl font-bold text-white mb-2 leading-tight">
                                            {topic.title}
                                        </h2>
                                        <p className="text-slate-400 text-xs leading-relaxed line-clamp-2">
                                            {topic.description || "Master the core concepts and fundamental principles."}
                                        </p>
                                    </div>

                                    {/* Lesson List Preview */}
                                    <div className="space-y-3">
                                        {topic.subtopics?.slice(0, 3).map((sub) => (
                                            <Link
                                                key={sub.id}
                                                to={`/category/${categoryId}/topic/${topic.id}/lesson/${sub.id}`}
                                                className="block"
                                            >
                                                <div className="flex items-center gap-3 p-2 -mx-2 rounded-xl hover:bg-white/5 transition-colors group/link">
                                                    <div className={cn(
                                                        "h-1.5 w-1.5 rounded-full shrink-0",
                                                        sub.isCompleted ? "bg-green-500" : "bg-white/20 group-hover/link:bg-indigo-400"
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
                                            <div className="text-xs text-center text-white/30 pt-2 font-medium">
                                                + {topic.subtopics.length - 3} more lessons
                                            </div>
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
