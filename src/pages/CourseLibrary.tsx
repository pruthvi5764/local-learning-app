import * as Icons from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { cn } from "@/lib/utils";
import { SEO } from "@/components/SEO";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Layout, ArrowRight, Trash2 } from "lucide-react";
import type { Category, Topic } from "@/types";
import { CreateCourseDialog } from "@/components/CreateCourseDialog";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const DynamicIcon = ({ name, className }: { name: string; className?: string }) => {
    if (!name) return <Icons.BookOpen className={className} />;

    // If it's an emoji (single character or special range), render as span
    if (/[\uD800-\uDBFF][\uDC00-\uDFFF]/.test(name) || name.length <= 2) {
        return <span className={className}>{name}</span>;
    }

    // Map string name to Lucide Icon
    const IconComponent = (Icons as any)[name];
    if (!IconComponent) return <Icons.BookOpen className={className} />;

    return <IconComponent className={className} />;
};

export default function CourseLibrary() {
    const { categories } = useAppStore();
    const navigate = useNavigate();

    // Flatten all topics for a detailed view (kept for Quick Notes or internal logic)
    const allCourses = categories.flatMap((cat: Category) =>
        (cat.topics || []).map((topic: Topic) => ({
            ...topic,
            categoryId: cat.id,
            categoryName: cat.title,
            icon: cat.icon
        }))
    ).sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0));

    // Separate roadmaps (Categories) from quick notes (Topics)
    // For My Learnings, we want to show the top-level Category (Roadmap), not every single subtopic.
    const roadmapCategories = categories
        .filter(c => c.id !== 'quick-notes-category')
        .map(cat => {
            return {
                id: cat.id,
                title: cat.title, // Roadmap Name
                categoryId: cat.id, // Self reference for navigation logic compatibility
                categoryName: "Learning Roadmap", // Subtitle
                icon: cat.icon,
                progress: cat.totalProgress || 0, // Using totalProgress from Category type
                navigatePath: `/category/${cat.id}`, // Navigate to Roadmap Overview (CategoryView) instead of first topic
                isRoadmap: true,
                level: cat.level,
                totalTopics: cat.topics?.length || 0,
                estimatedRemainingMinutes: cat.aiMetrics?.estimatedRemainingMinutes
            };
        });

    const quickNotes = allCourses.filter(c => c.categoryId === 'quick-notes-category');

    const renderCourseGrid = (items: any[], title: string, subtitle: string, hideProgress = false) => (
        <div className="space-y-6">
            <div className="flex items-center justify-between border-l-2 border-indigo-500/50 pl-4 py-0.5">
                <div>
                    <h2 className="text-xl font-bold tracking-tight text-slate-200">{title}</h2>
                    <p className="text-slate-500 text-xs">{subtitle}</p>
                </div>
                {title === 'Quick Notes' && (
                    <Button
                        variant="destructive"
                        size="sm"
                        className="h-7 text-xs px-3 bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20"
                        onClick={(e) => {
                            e.stopPropagation();
                            if (confirm("Delete all quick notes?")) useAppStore.getState().clearQuickNotes();
                        }}
                    >
                        Delete All
                    </Button>
                )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map((item) => (
                    <div
                        key={item.id}
                        onClick={() => navigate(item.navigatePath || `/category/${item.categoryId}/topic/${item.id}`)}
                        className="group relative bg-white/[0.03] border border-white/5 rounded-xl p-5 hover:bg-white/[0.06] hover:border-white/10 transition-all cursor-pointer overflow-hidden shadow-sm"
                    >
                        {/* Status Badge */}
                        <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-2">
                            {item.isRoadmap && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-6 w-6 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-full"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        if (confirm(`Are you sure you want to delete the "${item.title}" roadmap?`)) {
                                            useAppStore.getState().removeCategory(item.id);
                                        }
                                    }}
                                >
                                    <Trash2 className="h-3 w-3" />
                                </Button>
                            )}
                            <div className="bg-indigo-500/10 text-indigo-400 text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border border-indigo-500/20 backdrop-blur-sm">
                                {item.isRoadmap ? `${item.totalTopics} MODULES` : 'OPEN PATH'}
                            </div>
                        </div>

                        <div className="flex items-center gap-4 mb-4">
                            <div className="h-11 w-11 rounded-[0.9rem] bg-indigo-500/10 flex items-center justify-center text-xl border border-indigo-500/10 group-hover:scale-105 transition-transform duration-300">
                                <DynamicIcon name={item.icon} className="h-5 w-5 text-indigo-400" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <h3 className="font-bold text-sm truncate group-hover:text-indigo-400 transition-colors leading-tight mb-1">
                                    {item.title}
                                </h3>
                                <div className="flex items-center gap-2 mb-1">
                                    {item.level && (
                                        <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-full px-2 py-0.5">
                                            <span className="text-[8px] text-indigo-400 font-black uppercase tracking-widest">
                                                {item.level}
                                            </span>
                                        </div>
                                    )}
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="bg-white/5 border border-white/5 rounded-full px-2 py-0.5">
                                        <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                                            {item.categoryName}
                                        </span>
                                    </div>
                                    {!hideProgress && (
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-[9px] text-indigo-400 font-black">•</span>
                                            <span className="text-[9px] text-indigo-400/80 font-black tracking-tighter">{item.progress || 0}%</span>
                                            {item.estimatedRemainingMinutes !== undefined && (
                                                <>
                                                    <span className="text-[9px] text-indigo-400 font-black">•</span>
                                                    <span className="text-[9px] text-orange-400/80 font-black tracking-tighter">
                                                        ETA {Math.floor(item.estimatedRemainingMinutes / 60)}h
                                                    </span>
                                                </>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {!hideProgress && (
                            <div className="mt-4 flex items-center gap-3">
                                <div className="h-1.5 flex-1 bg-white/5 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-indigo-500 rounded-full transition-all duration-700 ease-out"
                                        style={{ width: `${item.progress || 0}%` }}
                                    />
                                </div>
                                <ArrowRight className="h-3.5 w-3.5 text-slate-600 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all duration-300" />
                            </div>
                        )}

                        {hideProgress && (
                            <div className="mt-4 flex items-center justify-end">
                                <ArrowRight className="h-3.5 w-3.5 text-slate-600 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all duration-300" />
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#060b26] text-slate-100 p-0 md:p-8 relative overflow-hidden selection:bg-indigo-500/30">
            {/* Background Glows */}
            <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-indigo-500/5 rounded-full blur-[140px] -z-10 animate-pulse" />
            <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-purple-500/5 rounded-full blur-[140px] -z-10" />

            <SEO title="Course Library" />

            <div 
                className="max-w-7xl mx-auto space-y-8 relative z-10 pb-20 px-4"
                style={{ paddingTop: 'calc(1.5rem + var(--safe-area-inset-top))' }}
            >
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-8">
                    <div className="flex items-center gap-4 md:gap-6">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-10 w-10 md:h-12 md:w-12 rounded-xl md:rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all shrink-0"
                            onClick={() => navigate("/")}
                        >
                            <ArrowLeft className="h-4 w-4 md:h-5 md:w-5" />
                        </Button>
                        <div>
                            <h1 className="text-2xl md:text-4xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400 leading-tight">
                                Knowledge Library
                            </h1>
                            <p className="text-slate-400 font-medium text-[10px] md:text-base">Manage your personalized learning journey.</p>
                        </div>
                    </div>
                    <CreateCourseDialog className="w-full md:w-auto" />
                </div>

                {(categories.length > 0 || quickNotes.length > 0) ? (
                    <Tabs defaultValue="quick-notes" className="w-full space-y-8">
                        <TabsList className="bg-white/5 border border-white/10 p-1 rounded-xl h-auto w-full md:w-auto flex overflow-x-auto">
                            <TabsTrigger
                                value="quick-notes"
                                className="flex-1 md:flex-none px-6 py-2.5 rounded-lg data-[state=active]:bg-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all"
                            >
                                Quick Notes
                            </TabsTrigger>
                            <TabsTrigger
                                value="my-learnings"
                                className="flex-1 md:flex-none px-6 py-2.5 rounded-lg data-[state=active]:bg-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all"
                            >
                                My Learnings
                            </TabsTrigger>
                        </TabsList>

                        <TabsContent value="quick-notes" className="space-y-6 focus-visible:outline-none">
                            {/* Quick Notes Section */}
                            {renderCourseGrid(quickNotes, "Quick Notes", "Your captured ideas and AI-generated snippets", true)}
                        </TabsContent>

                        <TabsContent value="my-learnings" className="space-y-6 focus-visible:outline-none">
                            {/* My Learnings (Roadmaps) Section */}
                            {roadmapCategories.length > 0 ? (
                                renderCourseGrid(roadmapCategories, "My Learnings", "Your comprehensive AI-generated course roadmaps.")
                            ) : (
                                <div className="text-center py-20 opacity-50">
                                    <p>No roadmaps created yet. Start a new learning journey!</p>
                                </div>
                            )}
                        </TabsContent>
                    </Tabs>
                ) : (
                    <div className="h-[60vh] flex flex-col items-center justify-center text-center space-y-6">
                        <div className="relative">
                            <div className="absolute inset-0 bg-indigo-500/20 blur-3xl rounded-full" />
                            <div className="relative h-24 w-24 bg-white/5 border border-white/10 rounded-[2.5rem] flex items-center justify-center mb-6 backdrop-blur-md">
                                <Layout className="h-10 w-10 text-slate-400" />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <h2 className="text-2xl font-bold">Your library is empty</h2>
                            <p className="text-slate-500 max-w-sm mx-auto">
                                Start your first deep learning session or capture a quick note to see it here.
                            </p>
                        </div>
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                            <Button onClick={() => navigate("/")} size="lg" variant="outline" className="w-full sm:w-auto border-white/10 bg-white/5 hover:bg-white/10 rounded-2xl font-bold px-8">
                                Explore Dashboard
                            </Button>
                            <CreateCourseDialog className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 h-11 px-8 rounded-2xl shadow-lg shadow-indigo-600/20" />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
