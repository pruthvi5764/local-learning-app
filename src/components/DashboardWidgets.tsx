import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { ArrowRight, Code, Layout, Atom, Footprints, Flame, Sword, Server, Database, Smartphone, Trophy, Target, Sparkles, Plus, Trash2, Zap } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { CreatePathDialog } from "@/components/CreatePathDialog";
import { useAppStore, AVAILABLE_BADGES, type LayoutTheme } from "@/store/useAppStore";
import { useState } from "react";
import { Input } from "@/components/ui/input";

const iconMap: Record<string, any> = {
    Layout, Atom, Code, Footprints, Flame, Sword, Server, Database, Smartphone
};

// Helper utility to get styles based on current theme, not hardcoded
const getWidgetTheme = (theme: LayoutTheme) => {
    switch (theme) {
        case 'educational':
            return {
                cardBase: "bg-[#fffdf5] border-stone-200 shadow-sm hover:border-stone-300",
                highlight: "text-stone-800",
                subtext: "text-stone-500",
                iconBg: "bg-stone-100 text-stone-600",
                progressIndicator: "bg-stone-600"
            };
        case 'hacker':
            return {
                cardBase: "bg-black border border-green-500/30 font-mono shadow-[0_0_20px_rgba(0,255,0,0.05)] hover:shadow-[0_0_25px_rgba(0,255,0,0.15)] hover:border-green-500/50 p-6",
                highlight: "text-green-400 tracking-wider",
                subtext: "text-green-700",
                iconBg: "bg-green-900/10 text-green-500 border border-green-500/20",
                progressIndicator: "bg-green-500 shadow-[0_0_10px_rgba(0,255,0,0.5)]"
            };
        case 'sunset': // The "Colorful" one, kept for option
            return {
                cardBase: "bg-white/10 backdrop-blur-md border-white/20 shadow-lg hover:shadow-purple-500/20",
                highlight: "text-white",
                subtext: "text-indigo-200",
                iconBg: "bg-white/20 text-white",
                progressIndicator: "bg-gradient-to-r from-pink-500 to-purple-500"
            };
        case 'minimalist':
            return {
                cardBase: "bg-transparent border-0 shadow-none",
                highlight: "text-slate-900",
                subtext: "text-slate-400",
                iconBg: "bg-slate-50 text-slate-900",
                progressIndicator: "bg-slate-900"
            };
        default: // Modern / Default (Less Colorful now)
            return {
                cardBase: "bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all",
                highlight: "text-slate-900 dark:text-slate-100",
                subtext: "text-slate-500 dark:text-slate-400",
                iconBg: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300",
                progressIndicator: "bg-blue-600 dark:bg-blue-500"
            };
    }
};

export function WelcomeWidget() {
    const { userProgress, layoutConfig } = useAppStore();

    // Special logic for Welcome Widget background to keep it distinct but theme-aware
    const getContainerClass = () => {
        switch (layoutConfig.theme) {
            case 'hacker': return "bg-black border border-green-500 text-green-500 font-mono";
            case 'educational': return "bg-[#f4f1ea] border-b-4 border-stone-300 text-stone-800";
            case 'sunset': return "bg-gradient-to-br from-indigo-600 to-purple-700 text-white shadow-xl";
            case 'minimalist': return "bg-white text-slate-900 border-b";
            default: return "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white";
        }
    };

    return (
        <div className={`relative overflow-hidden rounded-2xl p-8 mb-8 transition-colors duration-500 ${getContainerClass()}`}>
            <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div>
                    <div className="flex items-center gap-2 mb-2 opacity-80">
                        <span className="text-xs font-bold uppercase tracking-wider">Level {userProgress.level}</span>
                        <span>•</span>
                        <span className="text-xs font-bold">{userProgress.streak} Day Streak</span>
                    </div>
                    <h1 className="text-4xl font-bold tracking-tight mb-2">
                        Welcome back!
                    </h1>
                    <p className="text-lg opacity-90 max-w-xl mb-6 md:mb-0">
                        You've learned for <span className="font-bold">{userProgress.minutesLearnedToday} minutes</span> today.
                    </p>
                </div>

                <div className="flex items-center gap-4">
                    <CreatePathDialog trigger={
                        <Button className="bg-white text-slate-900 hover:bg-slate-100 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 border-0 shadow-lg hover:shadow-xl hover:scale-105 transition-all rounded-xl px-6 h-12 font-bold">
                            <Plus className="mr-2 h-4 w-4" /> Start Learning
                        </Button>
                    } />

                    {layoutConfig.theme !== 'minimalist' && (
                        <div className="hidden lg:block">
                            <Trophy className={`h-24 w-24 opacity-20 ${layoutConfig.theme === 'hacker' ? 'text-green-500' : 'text-current'}`} />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}



export function QuickNoteWidget() {
    const { createQuickNote, categories } = useAppStore();
    const navigate = useNavigate();
    const [topic, setTopic] = useState("");

    const quickCategory = categories.find(c => c.id === 'quick-notes-category');
    const recentTopic = quickCategory?.topics[0]; // Get most recent

    const handleCreate = () => {
        if (!topic.trim()) return;
        const { categoryId, topicId, subTopicId } = createQuickNote(topic);
        navigate(`/category/${categoryId}/topic/${topicId}/lesson/${subTopicId}`);
    };

    const handleOpenRecent = () => {
        if (quickCategory && recentTopic) {
            const subId = recentTopic.subtopics[0]?.id;
            if (subId) navigate(`/category/${quickCategory.id}/topic/${recentTopic.id}/lesson/${subId}`);
        }
    };

    return (
        <div className="relative overflow-hidden rounded-2xl p-6 h-full min-h-[180px] flex flex-col justify-between transition-all duration-300 group hover:-translate-y-1 hover:shadow-lg bg-gradient-to-br from-sky-50 to-blue-50 dark:from-slate-900 dark:to-slate-800 border border-sky-100 dark:border-slate-800">
            {/* Background Decor */}
            <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
                <Zap className="w-24 h-24 text-sky-500 rotate-12" />
            </div>

            <div className="relative z-10 flex-1">
                <div className="flex items-center gap-2 mb-2">
                    <div className="p-1.5 rounded-md bg-sky-500/10 text-sky-600 dark:text-sky-400">
                        <Zap className="h-4 w-4" />
                    </div>
                    <h3 className="font-bold text-slate-800 dark:text-slate-100">Quick Note</h3>
                </div>

                {recentTopic ? (
                    <div onClick={handleOpenRecent} className="cursor-pointer group/note mt-2 bg-white/50 dark:bg-black/20 p-3 rounded-lg border border-sky-100 dark:border-white/5 hover:bg-white/80 transition-all">
                        <div className="font-semibold text-sm text-slate-800 dark:text-slate-200 mb-1 flex items-center gap-2">
                            {recentTopic.title}
                            <ArrowRight className="h-3 w-3 opacity-0 group-hover/note:opacity-100 -translate-x-2 group-hover/note:translate-x-0 transition-all" />
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 font-mono">
                            Click to open your notes...
                        </p>
                    </div>
                ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 line-clamp-2">
                        Instantly create a minimal note card. No AI credits used.
                    </p>
                )}
            </div>

            <div className="relative z-10 flex gap-2 mt-4">
                <Input
                    placeholder="New Topic..."
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="bg-white/80 dark:bg-black/50 border-0 shadow-sm focus-visible:ring-1 focus-visible:ring-sky-500 backdrop-blur-sm h-9 text-xs"
                    onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                />
                <Button
                    onClick={handleCreate}
                    disabled={!topic.trim()}
                    size="icon"
                    className="shrink-0 h-9 w-9 bg-sky-500 hover:bg-sky-600 shadow-sm text-white"
                >
                    <Plus className="h-4 w-4" />
                </Button>
            </div>
        </div>
    );
}

export function ActionsWidget() {
    return (
        <div className="flex justify-end mb-6">
            <CreatePathDialog />
        </div>
    );
}



// ... inside CoursesWidget ...

export function CoursesWidget() {
    const { categories, layoutConfig, removeCategory } = useAppStore();
    const style = getWidgetTheme(layoutConfig.theme);

    const handleDelete = (e: React.MouseEvent, id: string, title: string) => {
        e.preventDefault(); // Prevent link navigation
        if (confirm(`Are you sure you want to delete the "${title}" roadmap?`)) {
            removeCategory(id);
        }
    };

    return (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => {
                const Icon = iconMap[category.icon] || Code;
                return (
                    <div key={category.id} className="relative group">
                        <Link to={`/category/${category.id}`} className="block h-full">
                            <div className={`relative h-full overflow-hidden rounded-xl p-0 transition-all duration-300 ${style.cardBase}`}>
                                <CardHeader className="flex flex-row items-center justify-between pb-2">
                                    <div className={`p-2.5 rounded-lg transition-colors ${style.iconBg} group-hover:scale-110 duration-300`}>
                                        <Icon className="h-5 w-5" />
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className={`text-xs font-medium px-2 py-1 rounded-md ${style.subtext} bg-black/5 dark:bg-white/5`}>
                                            {category.topics.length} Topics
                                        </span>
                                    </div>
                                </CardHeader>

                                <CardContent className="pt-4">
                                    <CardTitle className={`text-lg font-semibold mb-3 ${style.highlight}`}>
                                        {category.title}
                                    </CardTitle>

                                    <div className="space-y-2">
                                        <div className={`flex justify-between text-xs font-medium opacity-80 ${style.subtext}`}>
                                            <span>Progress</span>
                                            <span>{category.totalProgress}%</span>
                                        </div>
                                        <Progress
                                            value={category.totalProgress}
                                            className="h-1.5 bg-black/5 dark:bg-white/10"
                                            indicatorClassName={style.progressIndicator}
                                        />
                                    </div>
                                </CardContent>
                            </div>
                        </Link>
                        <button
                            onClick={(e) => handleDelete(e, category.id, category.title)}
                            className="absolute top-4 right-4 p-2 rounded-full bg-red-500/10 text-red-500 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 hover:text-white z-10"
                            title="Delete Roadmap"
                        >
                            <Trash2 className="h-4 w-4" />
                        </button>
                    </div>
                );
            })}
        </div>
    );
}

export function DailyGoalWidget() {
    const { userProgress, layoutConfig } = useAppStore();
    const percent = Math.min(100, (userProgress.minutesLearnedToday / userProgress.dailyGoalMinutes) * 100);
    const style = getWidgetTheme(layoutConfig.theme);

    return (
        <div className={`relative overflow-hidden rounded-xl p-6 transition-all ${style.cardBase}`}>
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${style.iconBg}`}>
                        <Target className="h-5 w-5" />
                    </div>
                    <div>
                        <h3 className={`text-lg font-bold ${style.highlight}`}>Daily Goal</h3>
                    </div>
                </div>
                {layoutConfig.theme !== 'minimalist' && (
                    <Button variant="ghost" className="hidden sm:flex h-8 text-xs" size="sm">
                        Continue <ArrowRight className="ml-2 h-3 w-3" />
                    </Button>
                )}
            </div>

            <div className="space-y-3">
                <div className={`flex justify-between items-end ${style.highlight}`}>
                    <span className="text-3xl font-bold">{userProgress.minutesLearnedToday}</span>
                    <span className={`text-sm mb-1 opacity-70`}>/ {userProgress.dailyGoalMinutes} min</span>
                </div>
                <Progress
                    value={percent}
                    className="h-2 bg-black/5 dark:bg-white/10"
                    indicatorClassName={`${style.progressIndicator} ${percent >= 100 ? 'brightness-125' : ''}`}
                />
            </div>
        </div>
    );
}

// ... existing imports ...
import { MindMapGenerator } from "@/components/Dashboard/MindMapGenerator";

export function MindMapWidget() {
    return <MindMapGenerator />;
}

export function BadgesWidget() {
    const { userProgress, layoutConfig } = useAppStore();
    const style = getWidgetTheme(layoutConfig.theme);

    return (
        <div className={`relative overflow-hidden rounded-xl p-6 transition-all h-full ${style.cardBase}`}>
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${style.iconBg}`}>
                        <Sparkles className="h-5 w-5" />
                    </div>
                    <h3 className={`text-lg font-bold ${style.highlight}`}>Badges</h3>
                </div>
                <span className={`text-xs font-semibold px-2 py-1 rounded-md bg-black/5 dark:bg-white/5 ${style.subtext}`}>
                    {userProgress.badges.length}/{AVAILABLE_BADGES.length}
                </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
                {AVAILABLE_BADGES.map((badge) => {
                    const isEarned = userProgress.badges.includes(badge.id);
                    const Icon = iconMap[badge.icon] || Code;

                    return (
                        <div
                            key={badge.id}
                            className={`flex flex-col items-center justify-center p-3 rounded-lg border transition-all duration-300 ${isEarned
                                ? `${style.iconBg} border-transparent shadow-sm hover:scale-105`
                                : `bg-transparent border-dashed border-slate-200 dark:border-slate-800 opacity-40 grayscale`}`}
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
