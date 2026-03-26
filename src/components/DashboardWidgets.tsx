import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import * as Icons from "lucide-react";
import { BookOpen, Plus, Zap, BrainCircuit, ArrowRight, Flame, Play, ChevronRight, BarChart3, History, MoreHorizontal, CheckCircle2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAppStore } from "@/store/useAppStore";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useLoverStore } from "@/store/useLoverStore";

const DynamicIcon = ({ name, className }: { name: string; className?: string }) => {
    if (!name) return <Icons.BookOpen className={className} />;
    if (/[\uD800-\uDBFF][\uDC00-\uDFFF]/.test(name) || name.length <= 2) {
        return <span className={className}>{name}</span>;
    }
    const IconComponent = (Icons as any)[name];
    if (!IconComponent) return <Icons.BookOpen className={className} />;
    return <IconComponent className={className} />;
};

// -----------------------------------------------------------------------------
// VISION UI GRID WIDGETS
// -----------------------------------------------------------------------------

export function WelcomeWidget() {
    const { userProgress, categories, user } = useAppStore();
    const navigate = useNavigate();
    const lastActiveCourse = [...categories]
        .filter(c => c.id !== 'quick-notes-category')
        .sort((a: any, b: any) => (b.lastAccessedAt || 0) - (a.lastAccessedAt || 0))[0] || categories[0];

    const firstName = user?.displayName?.split(' ')[0] || 'Learner';

    return (
        <div className="relative h-full w-full rounded-[20px] overflow-hidden p-6 flex flex-col justify-between shadow-2xl group">
            {/* HER HERO GRADIENT BACKGROUND (Vision UI Style - Jellyfish) */}
            <div className="absolute inset-0 bg-[#060b26]" />
            <div className="absolute top-[-50%] left-[-20%] w-[150%] h-[150%] bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-indigo-600/40 via-[#060b26]/80 to-[#060b26] blur-[60px]" />
            <div className="absolute bottom-[20%] right-[10%] w-[300px] h-[300px] bg-blue-500/20 rounded-full blur-[80px]" />

            <div className="relative z-10">
                <p className="text-slate-300 text-sm font-medium mb-1">Welcome back,</p>
                <h2 className="text-3xl font-bold text-white font-outfit mb-4">{firstName}</h2>
                <p className="text-slate-300 text-sm max-w-sm leading-relaxed">
                    Glad to see you again! <br />
                    Continue your journey in <span className="text-white font-bold">{lastActiveCourse?.title || 'Learning'}</span>.
                </p>
            </div>

            <div className="relative z-10 flex items-center justify-between mt-auto pt-8">
                <div className="flex items-center gap-2">
                    <span className="text-white font-bold text-lg font-outfit">Tap to record</span>
                    <ArrowRight className="h-4 w-4 text-white animate-pulse" />
                </div>

                {lastActiveCourse && (
                    <Button
                        variant="ghost"
                        className="text-white hover:bg-white/20 hover:text-white"
                        onClick={() => navigate(`/category/${lastActiveCourse.id}`)}
                    >
                        Resueme {lastActiveCourse.totalProgress}%
                    </Button>
                )}
            </div>
        </div>
    );
}

export function QuickNoteWidget() {
    const navigate = useNavigate();
    const [topic, setTopic] = useState("");

    return (
        <div className="h-full w-full bg-[#0c1025] rounded-[20px] p-5 flex flex-col justify-between relative overflow-hidden border border-white/5 shadow-xl">
            {/* Header */}
            <div className="flex justify-between items-start mb-2">
                <div>
                    <p className="text-[10px] uppercase text-slate-500 font-bold tracking-widest mb-1">AI Tools</p>
                    <h3 className="text-lg font-bold text-white font-outfit">Quick Lesson</h3>
                </div>
                <div className="h-8 w-8 rounded-[10px] bg-gradient-to-tl from-cyan-400 to-blue-500 flex items-center justify-center shadow-lg shadow-cyan-500/40">
                    <Zap className="h-4 w-4 text-white" />
                </div>
            </div>

            {/* Content */}
            <div className="relative mt-2">
                <p className="text-xs text-slate-400 mb-4 font-light">Generate instant micro-learning modules.</p>
                <div className="relative">
                    <Input
                        placeholder="Topic..."
                        className="bg-[#0f1535] border-transparent text-white placeholder:text-slate-600 text-xs h-9 rounded-xl pr-8"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && topic && navigate(`/quick-notes?topic=${encodeURIComponent(topic)}`)}
                    />
                    <div
                        className="absolute right-2 top-1.5 cursor-pointer text-cyan-400 hover:text-white transition-colors"
                        onClick={() => topic && navigate(`/quick-notes?topic=${encodeURIComponent(topic)}`)}
                    >
                        <ArrowRight className="h-4 w-4" />
                    </div>
                </div>
            </div>

            {/* Background Blob */}
            <div className="absolute -bottom-10 -left-10 w-24 h-24 bg-cyan-500/20 blur-[50px] rounded-full pointer-events-none" />
        </div>
    );
}

export function MindMapWidget() {
    const navigate = useNavigate();

    return (
        <div
            className="h-full w-full bg-[#0c1025] rounded-[20px] p-5 flex flex-col justify-between relative overflow-hidden border border-white/5 shadow-xl cursor-pointer group hover:border-purple-500/30 transition-colors"
            onClick={() => navigate('/mindmap')}
        >
            {/* Header */}
            <div className="flex justify-between items-start mb-2">
                <div>
                    <p className="text-[10px] uppercase text-slate-500 font-bold tracking-widest mb-1">Visuals</p>
                    <h3 className="text-lg font-bold text-white font-outfit">Mind Map</h3>
                </div>
                <div className="h-8 w-8 rounded-[10px] bg-gradient-to-tl from-purple-500 to-pink-600 flex items-center justify-center shadow-lg shadow-purple-500/40">
                    <BrainCircuit className="h-4 w-4 text-white" />
                </div>
            </div>

            {/* Content */}
            <div className="relative mt-auto">
                <div className="flex items-center gap-2 mb-1">
                    <h4 className="text-xl font-bold text-white font-outfit">Canvas</h4>
                </div>
                <p className="text-xs text-slate-400 font-light">
                    Visualize your knowledge graph.
                </p>
            </div>

            {/* Background Blob */}
            <div className="absolute -bottom-10 -right-10 w-24 h-24 bg-purple-500/20 blur-[50px] rounded-full pointer-events-none" />
        </div>
    );
}

export function MyLearningsWidget() {
    const { userProgress } = useAppStore();
    const navigate = useNavigate();

    // Calculate level progress
    const currentLevel = userProgress.level;
    const currentXP = userProgress.xp;
    const nextLevelXP = currentLevel * 100; // Simplified logic matching store mostly
    const progressPercent = Math.min(100, Math.round((currentXP % 100) / 100 * 100)); // Assuming 100 XP per level based on store logic

    return (
        <div className="h-full w-full bg-[#0c1025] rounded-[20px] p-6 border border-white/5 shadow-xl flex flex-col relative overflow-hidden">
            {/* Background glow */}
            <div className="absolute top-0 right-0 w-[200px] h-[200px] bg-blue-600/10 rounded-full blur-[80px] pointer-events-none" />

            <div className="flex items-center justify-between mb-6 relative z-10">
                <div>
                    <h3 className="text-lg font-bold text-white font-outfit">Level {currentLevel}</h3>
                    <p className="text-xs text-slate-400">Keep growing!</p>
                </div>
                <div className="h-8 w-8 rounded-lg bg-blue-500/20 flex items-center justify-center text-blue-400">
                    <Icons.Trophy className="h-4 w-4" />
                </div>
            </div>

            {/* Main Stats Area */}
            <div className="flex-1 flex flex-col justify-center relative z-10">
                <div className="mb-4">
                    <div className="flex justify-between items-end mb-2">
                        <span className="text-3xl font-bold text-white font-outfit">{currentXP} <span className="text-sm text-slate-500 font-normal">XP</span></span>
                        <span className="text-xs text-blue-400 font-bold">{progressPercent}% to Lvl {currentLevel + 1}</span>
                    </div>
                    <div className="h-3 w-full bg-[#0f1535] rounded-full overflow-hidden border border-white/5">
                        <div
                            className="h-full bg-gradient-to-r from-blue-600 to-indigo-500 transition-all duration-1000 ease-out"
                            style={{ width: `${progressPercent}%` }}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-2">
                    <div className="bg-[#0f1535] rounded-xl p-3 border border-white/5">
                        <div className="text-xs text-slate-500 mb-1">Daily Streak</div>
                        <div className="flex items-center gap-2">
                            <Icons.Flame className="h-4 w-4 text-orange-500" />
                            <span className="text-lg font-bold text-white">{userProgress.streak} <span className="text-xs font-normal text-slate-500">days</span></span>
                        </div>
                    </div>
                    <div className="bg-[#0f1535] rounded-xl p-3 border border-white/5">
                        <div className="text-xs text-slate-500 mb-1">Badges Earned</div>
                        <div className="flex items-center gap-2">
                            <Icons.Award className="h-4 w-4 text-purple-500" />
                            <span className="text-lg font-bold text-white">{userProgress.badges.length}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export function RecentActivityWidget() {
    const { categories } = useAppStore();
    const navigate = useNavigate();

    const recentTopics = categories
        .filter(cat => cat.topics && Array.isArray(cat.topics))
        .flatMap(cat => cat.topics.map(t => ({ ...t, categoryId: cat.id, icon: cat.icon })))
        .sort((a: any, b: any) => (b.lastAccessedAt || 0) - (a.lastAccessedAt || 0))
        .slice(0, 4);

    return (
        <div className="h-full w-full bg-[#0c1025] rounded-[20px] p-6 border border-white/5 shadow-xl flex flex-col">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h3 className="text-lg font-bold text-white font-outfit">Jump Back In</h3>
                    <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-indigo-400 font-bold flex items-center gap-1">
                            <Icons.Sparkles className="h-3 w-3" />
                            Keep going
                        </span>
                        <span className="text-xs text-slate-500">where you left off</span>
                    </div>
                </div>
                <div className="h-10 w-10 rounded-[12px] bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                    <History className="h-5 w-5" />
                </div>
            </div>

            <div className="flex-1 space-y-5 pr-2 custom-scrollbar overflow-y-auto">
                {recentTopics.map((topic) => (
                    <div
                        key={topic.id}
                        onClick={() => navigate(`/category/${topic.categoryId}/topic/${topic.id}`)}
                        className="flex items-start gap-4 cursor-pointer group"
                    >
                        <div className="flex flex-col items-center">
                            <div className="h-2 w-2 rounded-full bg-slate-600 group-hover:bg-indigo-500 transition-colors" />
                            <div className="w-[1px] h-full bg-slate-800 my-1 group-last:hidden" />
                        </div>
                        <div className="pb-2">
                            <p className="text-sm font-bold text-white mb-0.5 group-hover:text-indigo-400 transition-colors">{topic.title}</p>
                            <p className="text-xs text-slate-500 font-medium">Recently Viewed</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}

export function CompanionWidget() {
    const { lover, setChatOpen } = useLoverStore();
    const { user } = useAppStore();

    if (!user) return null;

    return (
        <div
            onClick={() => setChatOpen(true)}
            className="h-full w-full bg-gradient-to-br from-rose-950/40 via-[#0c1025] to-[#0c1025] rounded-[20px] p-5 flex flex-col justify-between relative overflow-hidden border border-rose-500/20 shadow-xl cursor-pointer group hover:border-rose-500/40 transition-all"
        >
            {/* Header */}
            <div className="flex justify-between items-start mb-2">
                <div>
                    <p className="text-[10px] uppercase text-rose-500 font-bold tracking-widest mb-1">Companion</p>
                    <h3 className="text-lg font-bold text-white font-outfit">{lover?.name || 'AI Assistant'}</h3>
                </div>
                <div className="h-8 w-8 rounded-[10px] bg-gradient-to-tl from-rose-500 to-pink-600 flex items-center justify-center shadow-lg shadow-rose-500/40 group-hover:scale-110 transition-transform">
                    <Icons.Heart className="h-4 w-4 text-white fill-white/20" />
                </div>
            </div>

            {/* Content */}
            <div className="relative mt-auto">
                <div className="flex items-center gap-2 mb-1">
                    <h4 className="text-xl font-bold text-white font-outfit">
                        {lover ? 'Ready to Talk' : 'Find Your Match'}
                    </h4>
                </div>
                <p className="text-xs text-slate-400 font-light">
                    {lover ? 'Your study partner is waiting...' : 'Choose a companion to grow with.'}
                </p>
            </div>

            {/* Background Blob */}
            <div className="absolute -bottom-10 -right-10 w-24 h-24 bg-rose-500/10 blur-[50px] rounded-full pointer-events-none group-hover:bg-rose-500/20 transition-colors" />
        </div>
    );
}

// Unused exports
export function DailyGoalWidget() { return null; }
export function CoursesWidget() { return null; }
export function BadgesWidget() { return null; }
export function ActionsWidget() { return null; }
export function MotivationalWidget() { return null; }
