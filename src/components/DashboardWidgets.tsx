import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import * as Icons from "lucide-react";
import { BookOpen, Trophy, Plus, GraduationCap, Zap, Code, Sparkles, History, Bookmark, BrainCircuit, ArrowRight, Flame, Target } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAppStore, AVAILABLE_BADGES, type LayoutTheme } from "@/store/useAppStore";
import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { MindMapGenerator } from "@/components/Dashboard/MindMapGenerator";
import { cn } from "@/lib/utils";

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

// Helper utility to get styles based on current theme, not hardcoded
const getWidgetTheme = (theme: LayoutTheme) => {
    switch (theme) {
        case 'hacker':
            return {
                cardBase: "bg-black border border-green-500/30 font-mono shadow-[0_0_20px_rgba(0,255,0,0.05)]",
                highlight: "text-green-500",
                subtext: "text-green-800",
                iconBg: "bg-green-500/10 text-green-500",
                progressIndicator: "bg-green-500"
            };
        case 'minimalist':
            return {
                cardBase: "bg-background border shadow-none hover:border-foreground/20",
                highlight: "text-foreground",
                subtext: "text-muted-foreground",
                iconBg: "bg-secondary text-foreground",
                progressIndicator: "bg-foreground"
            };
        default: // Standard "Modern" Light/Dark - Enhanced Glassmorphism
            return {
                cardBase: "bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border border-white/40 dark:border-slate-800/40 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-300 hover:shadow-[0_20px_40px_rgb(0,0,0,0.06)] hover:-translate-y-1",
                highlight: "text-slate-900 dark:text-slate-50 font-bold",
                subtext: "text-slate-500/80 dark:text-slate-400/80",
                iconBg: "bg-indigo-600/10 dark:bg-indigo-400/10 text-indigo-600 dark:text-indigo-400",
                progressIndicator: "bg-indigo-600 shadow-[0_0_12px_rgba(79,70,229,0.4)]"
            };
    }
};

export function WelcomeWidget() {
    const { userProgress, layoutConfig } = useAppStore();

    // Determine card background - Premium Gradient
    const bgClass = layoutConfig.theme === 'hacker'
        ? "bg-black border border-green-500 text-green-500"
        : "bg-gradient-to-br from-indigo-600 via-indigo-700 to-purple-800 text-white shadow-[0_20px_50px_rgba(79,70,229,0.3)]";

    return (
        <div className={`relative overflow-hidden rounded-2xl p-8 h-full flex flex-col justify-between ${bgClass} transition-all duration-300 hover:scale-[1.01]`}>
            {/* Decorative elements */}
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-white/10 rounded-full blur-3xl" />
            <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-purple-500/20 rounded-full blur-2xl" />

            <div className="relative z-10 space-y-4">
                <div className="flex items-center gap-3">
                    <div className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-[10px] font-bold uppercase tracking-wider flex items-center gap-2">
                        <Trophy className="h-3 w-3" />
                        <span>Level {userProgress.level}</span>
                    </div>
                    <div className="px-3 py-1 rounded-full bg-indigo-400/20 backdrop-blur-md text-[10px] font-bold uppercase tracking-wider flex items-center gap-2 border border-white/10">
                        <Flame className="h-3 w-3 text-orange-400" />
                        <span>{userProgress.streak} Day Streak</span>
                    </div>
                </div>

                <div>
                    <h2 className="text-4xl font-black tracking-tight mb-3">
                        Keep it up!
                    </h2>
                    <p className="text-indigo-50/90 leading-relaxed max-w-lg text-lg font-medium">
                        You've reached <span className="text-white font-bold underline decoration-indigo-300 underline-offset-4">{userProgress.minutesLearnedToday} minutes</span> of focus today.
                        Consistency is your superpower.
                    </p>
                </div>
            </div>

            <div className="relative z-10 mt-8">
                <div className="text-indigo-100/60 text-xs font-semibold animate-pulse flex items-center gap-2">
                    <Sparkles className="h-4 w-4" />
                    Vortex Assistant Synchronized
                </div>
            </div>
        </div>
    );
}



export function QuickNoteWidget() {
    const { createQuickNote } = useAppStore();
    const navigate = useNavigate();
    const [topic, setTopic] = useState("");

    const handleCreate = () => {
        if (!topic.trim()) return;
        const { categoryId, topicId, subTopicId } = createQuickNote(topic);
        navigate(`/category/${categoryId}/topic/${topicId}/lesson/${subTopicId}`);
    };

    return (
        <div className="relative overflow-hidden rounded-2xl p-6 h-full flex flex-col justify-between bg-white/[0.04] backdrop-blur-md border border-white/5 shadow-xl transition-all hover:bg-white/[0.06] group">
            <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-orange-500/10 text-orange-400 border border-orange-500/10">
                    <Zap className="h-4 w-4" />
                </div>
                <h3 className="font-bold text-sm text-white tracking-tight">Quick Capture</h3>
            </div>

            <div className="flex-1 flex flex-col justify-center py-4">
                <p className="text-[10px] text-slate-500 font-medium mb-3">Snap ideas directly to your library</p>
                <div className="relative group/input">
                    <Input
                        placeholder="Type something..."
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        className="h-10 bg-white/5 border-white/5 focus-visible:ring-orange-500/20 text-xs rounded-xl pr-10 transition-all hover:bg-white/[0.08]"
                        onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                    />
                    <Button
                        onClick={handleCreate}
                        disabled={!topic.trim()}
                        size="icon"
                        className="absolute right-1 top-1 h-8 w-8 bg-orange-500 shadow-lg shadow-orange-500/20 hover:bg-orange-600 text-white rounded-lg transition-all active:scale-95 disabled:opacity-0"
                    >
                        <Plus className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            <div className="flex items-center gap-2 opacity-50">
                <div className="h-1 w-1 rounded-full bg-orange-500 animate-pulse" />
                <span className="text-[8px] text-slate-500 font-bold uppercase tracking-widest">Neural Direct</span>
            </div>
        </div>
    );
}

export function MindMapWidget() {
    return (
        <div className="relative overflow-hidden rounded-2xl p-6 h-full flex flex-col justify-between bg-white/[0.04] backdrop-blur-md border border-white/5 shadow-xl transition-all hover:bg-white/[0.06] group">
            <div className="flex items-center gap-3 mb-6">
                <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
                    <BrainCircuit className="h-4 w-4" />
                </div>
                <h3 className="font-bold text-sm text-white tracking-tight">Mind Map</h3>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center text-center py-4">
                <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/5 mb-4 group-hover:scale-105 transition-transform">
                    <Sparkles className="h-5 w-5 text-indigo-400/50" />
                </div>
                <p className="text-[10px] text-slate-500 font-medium">Neural Visualization</p>
            </div>

            <Dialog>
                <DialogTrigger asChild>
                    <Button variant="ghost" className="w-full h-9 bg-white/5 hover:bg-white/10 text-white text-xs font-bold rounded-xl border border-white/5">
                        Open Studio
                    </Button>
                </DialogTrigger>
                <DialogContent className="max-w-6xl h-[85vh] p-0 border-white/10 bg-[#020617] overflow-hidden flex flex-col shadow-2xl">
                    <div className="p-4 border-b border-white/10 flex items-center justify-between bg-white/[0.02] backdrop-blur-xl">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-indigo-500/20 text-indigo-400">
                                <BrainCircuit className="h-5 w-5" />
                            </div>
                            <h3 className="font-bold text-white tracking-tight text-sm">Mind Map Studio</h3>
                        </div>
                    </div>
                    <div className="flex-1 bg-slate-950/50 relative overflow-hidden">
                        <MindMapGenerator />
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}

export function DailyGoalWidget() {
    const { userProgress, setDailyGoal } = useAppStore();
    const [isEditing, setIsEditing] = useState(false);
    const [tempGoal, setTempGoal] = useState(userProgress.dailyGoalMinutes.toString());
    const percentage = Math.min(100, (userProgress.minutesLearnedToday / userProgress.dailyGoalMinutes) * 100);

    const handleSaveGoal = () => {
        const val = parseInt(tempGoal);
        if (!isNaN(val) && val > 0) {
            setDailyGoal(val);
        }
        setIsEditing(false);
    };

    return (
        <div className={`relative overflow-hidden rounded-2xl p-6 h-full flex flex-col justify-between bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border border-white/40 dark:border-slate-800/40 shadow-sm transition-all duration-300 hover:-translate-y-1`}>
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2.5">
                    <div className={`p-2 rounded-lg bg-indigo-600/10 text-indigo-600`}>
                        <Target className="h-4 w-4" />
                    </div>
                    <h3 className={`font-bold text-slate-900 dark:text-slate-50`}>Daily Goal</h3>
                </div>
                {!isEditing ? (
                    <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400 hover:text-slate-600" onClick={() => setIsEditing(true)}>
                        <Plus className="h-3 w-3" />
                    </Button>
                ) : (
                    <div className="flex gap-1">
                        <Input
                            className="h-6 w-12 text-[10px] p-1"
                            value={tempGoal}
                            onChange={(e) => setTempGoal(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSaveGoal()}
                            autoFocus
                        />
                        <Button variant="ghost" size="icon" className="h-6 w-6 text-green-500" onClick={handleSaveGoal}>
                            <ArrowRight className="h-3 w-3" />
                        </Button>
                    </div>
                )}
            </div>

            <div className="space-y-4">
                <div className="flex items-end justify-between">
                    <span className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                        {userProgress.minutesLearnedToday}<span className="text-sm font-medium text-slate-500 ml-1">/ {userProgress.dailyGoalMinutes} min</span>
                    </span>
                    <span className={`text-xs font-bold px-2 py-1 rounded-full ${percentage >= 100 ? 'bg-green-100 text-green-700 dark:bg-green-900/30' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'} `}>
                        {Math.round(percentage)}%
                    </span>
                </div>

                <div className="h-2 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                        className={`h-full bg-indigo-600 rounded-full transition-all duration-1000 ease-out shadow-[0_0_8px_rgba(79,70,229,0.3)]`}
                        style={{ width: `${percentage}%` }}
                    />
                </div>
            </div>
        </div>
    );
}




export function CoursesWidget() {
    const { categories } = useAppStore();
    const navigate = useNavigate();

    // Flatten and sort by createdAt to show most recent first
    // Flatten and sort by createdAt to show most recent first (Quick Notes Only)
    const allCourses = categories
        .filter(cat => cat.id === 'quick-notes-category') // Filter for Quick Notes category only
        .flatMap((cat: any) =>
            (cat.topics || []).map((topic: any) => ({
                ...topic,
                categoryId: cat.id,
                icon: cat.icon
            }))
        )
        .sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0))
        .slice(0, 3);

    return (
        <div className={`relative overflow-hidden rounded-2xl p-6 h-full bg-white/5 dark:bg-slate-950/40 backdrop-blur-md border border-white/10 dark:border-slate-800/40 shadow-xl transition-all duration-300 hover:shadow-indigo-500/10`}>
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2.5">
                    <div className={`p-2 rounded-lg bg-indigo-500/20 text-indigo-400 border border-indigo-500/20`}>
                        <BookOpen className="h-4 w-4" />
                    </div>
                    <h3 className={`font-bold text-white tracking-tight`}>Recently Added</h3>
                </div>
                <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs text-slate-400 hover:text-white hover:bg-white/10"
                    onClick={() => navigate('/library')}
                >
                    View Library
                </Button>
            </div>

            <div className="space-y-3">
                {allCourses.length > 0 ? (
                    allCourses.map(course => (
                        <div
                            key={course.id}
                            onClick={() => navigate(`/category/${course.categoryId}/topic/${course.id}`)}
                            className="group flex items-center gap-4 p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/5 hover:border-white/10 cursor-pointer transition-all"
                        >
                            <div className="h-10 w-10 shrink-0 rounded-lg bg-white/5 flex items-center justify-center border border-white/10 group-hover:scale-105 transition-transform">
                                <DynamicIcon name={course.icon} className="h-5 w-5 text-indigo-400" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <h4 className="font-bold text-sm text-slate-200 truncate group-hover:text-indigo-400 transition-colors">{course.title}</h4>
                                <div className="flex items-center gap-2 mt-1">
                                    <div className="h-1.5 flex-1 bg-white/5 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                                            style={{ width: `${course.progress || 0}%` }}
                                        />
                                    </div>
                                    <span className="text-[10px] font-bold text-slate-500">{course.progress || 0}%</span>
                                </div>
                            </div>
                            <Button size="icon" variant="ghost" className="h-8 w-8 text-slate-600 group-hover:text-indigo-400 opacity-0 group-hover:opacity-100 transition-all">
                                <ArrowRight className="h-4 w-4" />
                            </Button>
                        </div>
                    ))
                ) : (
                    <div className="text-center py-10 text-slate-500 text-sm italic">
                        No recent activity. Start exploring!
                    </div>
                )}
            </div>
        </div>
    );
}



export function BadgesWidget() {
    const { userProgress, layoutConfig } = useAppStore();
    const style = getWidgetTheme(layoutConfig.theme);

    return (
        <div className={`relative overflow-hidden rounded-2xl p-6 transition-all h-full ${style.cardBase} `}>
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${style.iconBg} `}>
                        <Sparkles className="h-5 w-5" />
                    </div>
                    <h3 className={`text-lg font-bold ${style.highlight} `}>Badges</h3>
                </div>
                <span className={`text-xs font-semibold px-2 py-1 rounded-md bg-black/5 dark:bg-white/5 ${style.subtext} `}>
                    {userProgress.badges.length}/{AVAILABLE_BADGES.length}
                </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
                {AVAILABLE_BADGES.map((badge) => {
                    const isEarned = userProgress.badges.includes(badge.id);
                    const Icon = (Icons as any)[badge.icon] || Code;

                    return (
                        <div
                            key={badge.id}
                            className={`flex flex-col items-center justify-center p-3 rounded-lg border transition-all duration-300 ${isEarned
                                ? `${style.iconBg} border-transparent shadow-sm hover:scale-105`
                                : `bg-transparent border-dashed border-slate-200 dark:border-slate-800 opacity-40 grayscale`
                                } `}
                            title={badge.description}
                        >
                            <Icon className="h-5 w-5 mb-2" />
                            <span className="text-[10px] font-bold text-center leading-tight line-clamp-2">{badge.name}</span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export function ActionsWidget() {
    const { layoutConfig } = useAppStore();
    const style = getWidgetTheme(layoutConfig.theme);
    const navigate = useNavigate();

    return (
        <div className={`grid grid-cols-2 gap-4 h-full`}>
            <div
                onClick={() => navigate('/history')}
                className={`flex flex-col items-center justify-center p-4 rounded-xl cursor-pointer ${style.cardBase} hover:border-primary/50 group`}
            >
                <div className={`p-3 rounded-full mb-3 ${style.iconBg} group-hover:scale-110 transition-transform`}>
                    <History className="h-5 w-5" />
                </div>
                <span className={`text-xs font-bold ${style.highlight} `}>History</span>
            </div>

            <div
                onClick={() => navigate('/saved')}
                className={`flex flex-col items-center justify-center p-4 rounded-xl cursor-pointer ${style.cardBase} hover:border-primary/50 group`}
            >
                <div className={`p-3 rounded-full mb-3 ${style.iconBg} group-hover:scale-110 transition-transform`}>
                    <Bookmark className="h-5 w-5" />
                </div>
                <span className={`text-xs font-bold ${style.highlight} `}>Saved</span>
            </div>
        </div>
    );
}

export function MotivationalWidget() {
    const { dailyQuote, refreshDailyQuote } = useAppStore();
    const [isRefreshing, setIsRefreshing] = useState(false);

    useEffect(() => {
        refreshDailyQuote();
    }, []);

    const handleRefresh = async () => {
        setIsRefreshing(true);
        await refreshDailyQuote();
        setTimeout(() => setIsRefreshing(false), 1000);
    };

    return (
        <div className="relative overflow-hidden rounded-[2rem] p-5 h-full flex flex-col justify-between transition-all duration-500 group/quote border border-white/10 hover:border-purple-500/30">
            {/* Animated Mesh Gradient Background */}
            <div className="absolute inset-0 -z-10 bg-[#0a0a0f]" />
            <div className="absolute inset-0 -z-10 opacity-30 group-hover/quote:opacity-50 transition-opacity duration-700">
                <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[70%] bg-purple-600/20 rounded-full blur-[100px] animate-pulse" />
                <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[70%] bg-blue-600/10 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: '1s' }} />
                <div className="absolute top-[20%] right-[10%] w-[40%] h-[50%] bg-indigo-600/15 rounded-full blur-[80px] animate-pulse" style={{ animationDelay: '2s' }} />
            </div>

            {/* Content Overlay */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/[0.03] to-transparent pointer-events-none" />

            <div className="flex items-center justify-between mb-3 relative z-10">
                <div className="flex items-center gap-2.5">
                    <div className="relative scale-90">
                        <div className="absolute inset-0 bg-purple-500/40 blur-md rounded-full animate-pulse" />
                        <div className="relative p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 backdrop-blur-sm">
                            <Sparkles className="h-4 w-4" />
                        </div>
                    </div>
                    <div>
                        <h3 className="font-black text-[9px] text-white/70 uppercase tracking-[0.2em]">Vortex Intelligence</h3>
                    </div>
                </div>
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 rounded-full bg-white/5 border border-white/5 text-slate-400 hover:text-white hover:bg-white/10 hover:border-purple-500/30 transition-all duration-300 group/btn"
                    onClick={handleRefresh}
                    disabled={isRefreshing}
                >
                    <ArrowRight className={cn("h-4 w-4 transition-transform duration-500", isRefreshing && "animate-spin", "group-hover/btn:translate-x-0.5")} />
                </Button>
            </div>

            <div className="flex-1 flex flex-col justify-center relative z-10 px-2 lg:px-4 py-1">
                <div className="relative">
                    {/* artistic quote mark */}
                    <div className="absolute -top-6 -left-4 text-5xl text-purple-500/10 font-serif select-none group-hover/quote:text-purple-500/20 transition-colors duration-500 italic">"</div>

                    <p className="text-base md:text-lg font-semibold text-white leading-tight tracking-tight drop-shadow-sm group-hover/quote:scale-[1.005] transition-transform duration-500 italic">
                        {dailyQuote.text}
                    </p>

                    <div className="absolute -bottom-4 -right-2 text-5xl text-purple-500/5 font-serif select-none rotate-180 italic">"</div>
                </div>
            </div>

            <div className="mt-2 flex items-center justify-between relative z-10">
                <div className="flex items-center gap-3">
                    <div className="flex -space-x-1">
                        {[1, 2, 3].map(i => (
                            <div key={i}
                                className="h-1.5 w-1.5 rounded-full bg-purple-500/30 border border-white/5"
                                style={{ animationDelay: `${i * 0.2}s` }}
                            />
                        ))}
                    </div>
                    <div className="h-[1px] w-8 bg-gradient-to-r from-purple-500/40 to-transparent" />
                </div>

                <div className="flex items-center gap-3">
                    <span className="text-[8px] text-slate-400 font-bold uppercase tracking-[0.15em] group-hover/quote:text-purple-300 transition-colors">Daily Insight</span>
                    <span className="h-1 w-1 rounded-full bg-purple-500/40" />
                    <span className="text-[7px] text-slate-600 font-medium uppercase tracking-widest leading-none">Vortex Hub</span>
                </div>
            </div>

            {/* Bottom Glow Sweep */}
            <div className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-purple-500/30 to-transparent opacity-0 group-hover/quote:opacity-100 transition-opacity duration-700" />
        </div>
    );
}

export function MyLearningsWidget() {
    const { categories } = useAppStore();
    const navigate = useNavigate();

    // Filter for ROADMAPS (Categories) not individual topics
    const activeRoadmaps = categories
        .filter(cat => cat.id !== 'quick-notes-category')
        .map(cat => ({
            id: cat.id,
            title: cat.title,
            icon: cat.icon,
            level: cat.level,
            progress: cat.totalProgress || 0
        }))
        .slice(0, 3);

    return (
        <div className="relative overflow-hidden rounded-2xl p-6 h-full bg-white/5 dark:bg-slate-950/40 backdrop-blur-md border border-white/10 dark:border-slate-800/40 shadow-xl transition-all duration-300 hover:shadow-indigo-500/10">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-green-500/20 text-green-400 border border-green-500/20">
                        <GraduationCap className="h-4 w-4" />
                    </div>
                    <h3 className="font-bold text-white tracking-tight">My Learnings</h3>
                </div>
                <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs text-slate-400 hover:text-white hover:bg-white/10"
                    onClick={() => navigate('/library')}
                >
                    View All
                </Button>
            </div>

            {activeRoadmaps.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-[140px] text-center space-y-3 opacity-60">
                    <BookOpen className="h-8 w-8 text-slate-600 mb-1" />
                    <p className="text-xs text-slate-500 font-medium">No roadmaps started yet.</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {activeRoadmaps.map((course) => (
                        <div
                            key={course.id}
                            onClick={() => navigate(`/category/${course.id}`)}
                            className="group flex items-center gap-4 p-3 rounded-xl bg-white/[0.03] border border-white/5 hover:bg-white/[0.08] hover:border-white/10 transition-all cursor-pointer"
                        >
                            <div className="h-10 w-10 shrink-0 rounded-lg bg-indigo-500/10 flex items-center justify-center border border-indigo-500/10 group-hover:scale-105 transition-transform">
                                <DynamicIcon name={course.icon} className="h-5 w-5 text-indigo-400" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                    <h4 className="font-bold text-sm text-slate-200 truncate group-hover:text-white transition-colors">
                                        {course.title}
                                    </h4>
                                    {course.level && (
                                        <Badge variant="outline" className="h-4 px-1.5 text-[9px] uppercase tracking-wider bg-white/5 border-white/10 text-slate-400 font-bold group-hover:border-indigo-500/30 group-hover:text-indigo-400 transition-all">
                                            {course.level}
                                        </Badge>
                                    )}
                                </div>
                                <div className="flex items-center gap-2 mt-1">
                                    <div className="h-1 flex-1 bg-white/5 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-green-500 rounded-full"
                                            style={{ width: `${course.progress || 0}%` }}
                                        />
                                    </div>
                                    <span className="text-[10px] text-slate-400 font-mono">{course.progress || 0}%</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
