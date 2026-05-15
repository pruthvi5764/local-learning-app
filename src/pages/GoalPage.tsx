import { useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import { SEO } from "@/components/SEO";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Target, Calendar, Clock, Sparkles, ChevronRight, CheckCircle2, TrendingUp, AlertCircle, Bookmark, BrainCircuit } from "lucide-react";
import { SegmentedProgressBar } from "@/components/ui/segmented-progress-bar";
import { StudyTrendChart } from "@/components/ui/StudyTrendChart";
import { ProductivityAnalyticsModal } from "@/components/ui/ProductivityAnalyticsModal";
import { BarChart3 } from "lucide-react";
import { ResistanceAnalysis } from "@/components/ui/ResistanceAnalysis";
import { BadgeVault } from "@/components/ui/BadgeVault";
import { PerformanceReportModal } from "@/components/ui/PerformanceReportModal";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function GoalPage() {
    const { categories, setCourseGoal, userProgress } = useAppStore();
    const navigate = useNavigate();
    
    // Sort roadmaps by priority
    const priorityWeight = { high: 3, medium: 2, low: 1, undefined: 0 };
    const roadmaps = [...categories]
        .filter(c => c.id !== 'quick-notes-category')
        .sort((a, b) => (priorityWeight[b.priority || 'medium'] || 0) - (priorityWeight[a.priority || 'medium'] || 0));

    const [editingGoal, setEditingGoal] = useState<{
        id: string;
        title: string;
        date: string;
        minutes: number;
        priority: 'low' | 'medium' | 'high';
    } | null>(null);

    const handleSave = () => {
        if (!editingGoal) return;
        
        if (!editingGoal.date) {
            toast.error("Please select a target date");
            return;
        }
        
        const timestamp = new Date(editingGoal.date).getTime();
        setCourseGoal(editingGoal.id, timestamp, editingGoal.minutes, editingGoal.priority);
        toast.success(`Goal updated for ${editingGoal.title}!`);
        setEditingGoal(null);
    };

    return (
        <div 
            className="min-h-screen bg-black text-white px-6 md:px-12 relative overflow-x-hidden"
            style={{ paddingTop: 'calc(110px + var(--safe-area-inset-top))' }}
        >
            {/* 1. FIXED PREMIUM HEADER */}
            <header 
                className="fixed top-0 left-0 right-0 z-50 bg-black/95 backdrop-blur-xl border-b border-white/5 px-6 flex items-center justify-between"
                style={{ 
                    height: 'calc(80px + var(--safe-area-inset-top))',
                    paddingTop: 'var(--safe-area-inset-top)'
                }}
            >
                <div className="flex items-center gap-6">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-10 w-10 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all shrink-0"
                        onClick={() => navigate("/")}
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div className="flex flex-col">
                        <h1 className="text-2xl md:text-3xl font-black text-white tracking-tighter uppercase">Roadmap <span className="text-indigo-500">Core</span></h1>
                        <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest leading-none">Predictive Completion Strategy</p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <PerformanceReportModal />
                    <Button 
                        variant="outline"
                        className="h-10 w-10 p-0 rounded-2xl bg-white/5 border-white/10 hover:bg-white/10 hidden md:flex"
                    >
                        <Bookmark className="h-4 w-4 text-indigo-400" />
                    </Button>
                </div>
            </header>

            <SEO title="Study Goals" />

            {/* Achievement Showcase */}
            <div className="mb-12 p-6 rounded-[2.5rem] bg-gradient-to-br from-white/5 to-transparent border border-white/5">
                <BadgeVault unlockedBadgeIds={userProgress?.badges || []} />
            </div>

            <div className="max-w-4xl mx-auto space-y-12 relative z-10 pb-24">
                {/* Hero section with Analytics Trigger */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 px-2">
                    <div>
                        <h1 className="text-2xl font-black text-white leading-tight tracking-tighter mb-2">
                            Intelligent Prioritization
                        </h1>
                        <p className="text-sm text-slate-500 font-bold max-w-md">Assign importance to your pathways to focus your daily commitment where it matters most.</p>
                    </div>
                    <ProductivityAnalyticsModal 
                        trigger={
                            <Button className="h-12 px-8 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black uppercase tracking-widest text-[10px] gap-3 shadow-xl shadow-indigo-600/20 active:scale-95 transition-all">
                                <BarChart3 className="h-4 w-4" />
                                View Productivity Insights
                            </Button>
                        }
                    />
                </div>

                {/* Main Content */}
                <div className="grid grid-cols-1 gap-8">
                    {roadmaps.map((category) => {
                        const isEditing = editingGoal?.id === category.id;
                        const hasGoal = category.targetDate && category.dailyGoalMinutes;
                        const priority = category.priority || 'medium';
                        
                        const statusColors = {
                            healthy: "text-emerald-400",
                            "at-risk": "text-orange-400",
                            delayed: "text-rose-400"
                        };

                        const priorityStyles = {
                            high: "text-rose-400 bg-rose-400/10 border-rose-400/20 shadow-[0_0_10px_rgba(244,63,94,0.2)]",
                            medium: "text-indigo-400 bg-indigo-400/10 border-indigo-400/20 shadow-[0_0_10px_rgba(99,102,241,0.2)]",
                            low: "text-slate-400 bg-slate-400/10 border-slate-400/20"
                        };

                        return (
                            <div 
                                key={category.id} 
                                className={cn(
                                    "relative overflow-hidden bg-[#0d0d0d] border border-white/5 rounded-[2rem] shadow-[0_20px_40px_-10px_rgba(0,0,0,0.5)] transition-all duration-500 p-8 flex flex-col gap-6",
                                    isEditing ? "ring-2 ring-indigo-500/30 bg-[#121212]" : ""
                                )}
                            >
                                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 blur-[50px] rounded-full -translate-y-1/2 translate-x-1/2" />
                                
                                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                                    <div className="flex items-center gap-5">
                                        <div className="h-14 w-14 rounded-2xl bg-black border border-white/10 flex items-center justify-center text-3xl shadow-2xl relative">
                                            {category.icon && category.icon.length <= 2 ? (
                                                <span>{category.icon}</span>
                                            ) : (
                                                <Target className="h-7 w-7 text-indigo-400" />
                                            )}
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2 mb-1.5">
                                                <div className={cn("h-1.5 w-1.5 rounded-full", 
                                                    priority === 'high' ? "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.6)]" : 
                                                    priority === 'medium' ? "bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.6)]" : "bg-slate-500"
                                                )} />
                                                <span className="text-[10px] text-slate-500 font-black uppercase tracking-[0.2em]">{priority} Priority</span>
                                            </div>
                                            <h3 className="text-xl font-black text-white leading-tight tracking-tighter">{category.title}</h3>
                                        </div>
                                    </div>

                                    {!isEditing && (
                                        <Button 
                                            variant="outline" 
                                            className={cn(
                                                "rounded-[1.2rem] h-11 px-6 border-white/10 bg-white/5 hover:bg-white/10 font-black uppercase tracking-widest text-[10px] gap-2 transition-all active:scale-95",
                                                hasGoal ? "text-indigo-400" : "text-white"
                                            )}
                                            onClick={() => setEditingGoal({
                                                id: category.id,
                                                title: category.title,
                                                date: category.targetDate ? new Date(category.targetDate).toISOString().split('T')[0] : "",
                                                minutes: category.dailyGoalMinutes || 60,
                                                priority: category.priority || 'medium'
                                            })}
                                        >
                                            {hasGoal ? "Change Goal" : "Initialize Goal"}
                                            <Bookmark className="h-3.5 w-3.5" />
                                        </Button>
                                    )}
                                </div>

                                {isEditing ? (
                                    <div className="relative z-10 space-y-8 pt-2 animate-in fade-in slide-in-from-top-2 duration-300">
                                        {/* Priority Selector */}
                                        <div className="space-y-3">
                                            <Label className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-500 ml-1">Importance Level</Label>
                                            <div className="grid grid-cols-3 gap-3 p-1.5 bg-black border border-white/5 rounded-2xl">
                                                {(['low', 'medium', 'high'] as const).map((p) => (
                                                    <button
                                                        key={p}
                                                        onClick={() => setEditingGoal({ ...editingGoal, priority: p })}
                                                        className={cn(
                                                            "h-10 rounded-[0.8rem] text-[9px] font-black uppercase tracking-widest transition-all",
                                                            editingGoal.priority === p 
                                                                ? p === 'high' ? "bg-rose-500 text-white shadow-xl shadow-rose-500/20" :
                                                                  p === 'medium' ? "bg-indigo-600 text-white shadow-xl shadow-indigo-600/20" :
                                                                  "bg-slate-700 text-white"
                                                                : "bg-transparent text-slate-500 hover:bg-white/5"
                                                        )}
                                                    >
                                                        {p}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div className="space-y-3">
                                                <Label className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-500 ml-1">Target Deadline</Label>
                                                <Input
                                                    type="date"
                                                    value={editingGoal.date}
                                                    onChange={(e) => setEditingGoal({ ...editingGoal, date: e.target.value })}
                                                    className="bg-black border-white/10 focus:border-indigo-500/50 rounded-2xl h-12 font-bold"
                                                    min={new Date().toISOString().split('T')[0]}
                                                />
                                            </div>
                                            <div className="space-y-3">
                                                <Label className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-500 ml-1">Daily Minutes</Label>
                                                <div className="relative">
                                                    <Input
                                                        type="number"
                                                        value={editingGoal.minutes}
                                                        onChange={(e) => setEditingGoal({ ...editingGoal, minutes: parseInt(e.target.value) || 0 })}
                                                        className="bg-black border-white/10 focus:border-indigo-500/50 rounded-2xl h-12 pr-12 font-black"
                                                        min={5}
                                                        max={480}
                                                    />
                                                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-500">M</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex justify-end gap-3">
                                            <Button variant="ghost" onClick={() => setEditingGoal(null)} className="rounded-xl font-bold text-slate-400">Cancel</Button>
                                            <Button onClick={handleSave} className="bg-indigo-600 hover:bg-indigo-700 rounded-xl px-10 font-black uppercase tracking-widest text-[10px] shadow-xl shadow-indigo-600/20 active:scale-95 transition-all">Prioritize Goal</Button>
                                        </div>
                                    </div>
                                ) : hasGoal ? (
                                    <div className="space-y-6">
                                        <div className="relative z-10 flex flex-col gap-2 p-1">
                                            <div className="flex justify-between items-end mb-1">
                                                <div className="flex flex-col">
                                                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none">High-Fidelity Progress</span>
                                                    {category.aiMetrics && (
                                                        <div className="flex items-center gap-2 mt-1">
                                                            <div className="h-1 w-1 rounded-full bg-indigo-500 animate-pulse" />
                                                            <span className="text-[8px] font-black text-indigo-400/80 uppercase tracking-widest underline decoration-indigo-500/30 underline-offset-2">
                                                                {(category.aiMetrics.efficiencyIndex / 100).toFixed(1)}x Learning Velocity
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="flex flex-col items-end">
                                                    <span className="text-xl font-black text-white tracking-tighter leading-none">{category.totalProgress}%</span>
                                                    <span className="text-[8px] font-black text-slate-600 uppercase tracking-tighter">Total</span>
                                                </div>
                                            </div>
                                            <SegmentedProgressBar 
                                                completed={category.aiMetrics?.progressSegments.completed || category.totalProgress}
                                                inProgress={category.aiMetrics?.progressSegments.inProgress || 0}
                                                height="h-2"
                                            />
                                            {category.studySessions && category.studySessions.length > 0 && (
                                                <StudyTrendChart 
                                                    sessions={category.studySessions} 
                                                    className="mt-6 pt-6 border-t border-white/5"
                                                />
                                            )}
                                        </div>
                                        <div className="relative z-10 grid grid-cols-2 md:grid-cols-4 gap-4 pt-6 border-t border-white/5">
                                            <div className="flex flex-col gap-1">
                                                <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest text-opacity-70 text-indigo-400/60">Commitment</span>
                                                <span className="text-xl font-black text-white">{category.dailyGoalMinutes}<span className="text-xs text-slate-500 ml-1">min/d</span></span>
                                            </div>
                                            <div className="flex flex-col gap-1">
                                                <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest text-opacity-70 text-indigo-400/60">Deadline</span>
                                                <span className="text-sm font-black text-white">{new Date(category.targetDate!).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: '2-digit' })}</span>
                                            </div>
                                            <div className="flex flex-col gap-1">
                                                <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest text-opacity-70 text-indigo-400/60">Status</span>
                                                <span className={cn("text-xs font-black uppercase tracking-widest", statusColors[category.scheduleStatus || 'healthy'])}>
                                                    {category.scheduleStatus || 'Healthy'}
                                                </span>
                                            </div>
                                            <div className="flex flex-col gap-1 items-end justify-center">
                                                <div className={cn("px-3 py-1.5 rounded-xl border text-[9px] font-black uppercase tracking-widest flex items-center gap-2", priorityStyles[priority])}>
                                                    <div className={cn("h-1 w-1 rounded-full", 
                                                        priority === 'high' ? "bg-rose-500" : 
                                                        priority === 'medium' ? "bg-indigo-500" : "bg-slate-500"
                                                    )} />
                                                    {priority}
                                                </div>
                                            </div>
                                        </div>

                                        {/* AI MONITOR INSIGHTS */}
                                        {category.aiMetrics && (
                                            <div className="relative z-10 bg-white/5 rounded-3xl p-5 border border-white/5 overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-700">
                                                <div className="absolute top-0 right-0 p-4 opacity-10">
                                                    <BrainCircuit className="h-24 w-24 text-indigo-400" />
                                                </div>
                                                
                                                <div className="flex items-start gap-4 mb-4">
                                                    <div className="h-10 w-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
                                                        <Sparkles className="h-5 w-5 text-indigo-400" />
                                                    </div>
                                                    <div className="flex-1">
                                                        <div className="flex items-center justify-between mb-1">
                                                            <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Strategic Analysis</span>
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Confidence</span>
                                                                <span className="text-[10px] font-black text-white">{Math.round(category.aiMetrics.confidenceScore)}%</span>
                                                            </div>
                                                        </div>
                                                        <p className="text-[11px] font-bold text-slate-300 leading-relaxed italic">
                                                            "{category.aiMetrics.insight}"
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-2 gap-6 pt-4 border-t border-white/5">
                                                    <div className="space-y-1.5">
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest">Real-World Velocity</span>
                                                            <TrendingUp className="h-3 w-3 text-emerald-400/50" />
                                                        </div>
                                                        <div className="flex items-baseline gap-1.5">
                                                            <span className="text-sm font-black text-white">{category.aiMetrics.realVelocity.toFixed(1)}</span>
                                                            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tighter">min per 1%</span>
                                                        </div>
                                                    </div>
                                                    <div className="space-y-1.5">
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest">AI Projected Finish</span>
                                                            <Clock className="h-3 w-3 text-indigo-400/50" />
                                                        </div>
                                                        <span className="text-sm font-black text-indigo-400">
                                                            {new Date(category.aiMetrics.predictedFinishDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {category.topics && category.topics.length > 0 && (
                                            <ResistanceAnalysis 
                                                category={category} 
                                                className="relative z-10 pt-6 border-t border-white/5"
                                            />
                                        )}

                                        {/* TOPIC MASTERY MINI-GRID */}
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                                            <div className="col-span-1 md:col-span-2 flex items-center justify-between mb-1">
                                                <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Learning Mastery Breakdown</span>
                                                <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest mr-1">Top 4 Modules</span>
                                            </div>
                                            {category.topics.filter(t => t.mastery).slice(0, 4).map(topic => (
                                                <div key={topic.id} className="group flex items-center justify-between p-3 bg-white/[0.02] hover:bg-white/[0.05] rounded-2xl border border-white/5 transition-all">
                                                    <div className="flex flex-col gap-0.5">
                                                        <span className="text-[10px] font-black text-white line-clamp-1 group-hover:text-indigo-400 transition-colors uppercase tracking-tight">{topic.title}</span>
                                                        <div className="flex items-center gap-1.5">
                                                            <div className={cn("h-1 w-1 rounded-full", 
                                                                topic.mastery?.strength === 'mastered' ? "bg-emerald-500" : 
                                                                topic.mastery?.strength === 'stable' ? "bg-indigo-500" : "bg-rose-500"
                                                            )} />
                                                            <span className="text-[7px] text-slate-500 uppercase font-black tracking-widest">{topic.mastery?.strength}</span>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-4">
                                                        <div className="flex flex-col items-end">
                                                            <div className="flex items-center gap-1">
                                                                <Clock className="h-2 w-2 text-slate-600" />
                                                                <span className={cn("text-[9px] font-black tracking-tighter", 
                                                                    (topic.mastery?.retention || 0) < 60 ? "text-rose-400" : "text-emerald-400"
                                                                )}>{topic.mastery?.retention}%</span>
                                                            </div>
                                                            <span className="text-[6px] text-slate-600 uppercase font-black tracking-tighter">Retention</span>
                                                        </div>
                                                        <div className="h-7 w-1 rounded-full bg-white/5 overflow-hidden flex flex-col-reverse">
                                                            <div 
                                                                className={cn("w-full transition-all duration-700", 
                                                                    (topic.mastery?.score || 0) > 80 ? "bg-emerald-500" : 
                                                                    (topic.mastery?.score || 0) > 50 ? "bg-indigo-500" : "bg-rose-500"
                                                                )}
                                                                style={{ height: `${topic.mastery?.score}%` }}
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="relative z-10 flex items-center justify-between py-2 bg-white/5 rounded-2xl px-6 border border-dashed border-white/10">
                                        <div className="flex items-center gap-3">
                                            <AlertCircle className="h-4 w-4 text-slate-500" />
                                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.1em]">Target strategy not initialized.</p>
                                        </div>
                                        <Sparkles className="h-4 w-4 text-slate-700" />
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                {/* Priority Legend */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="p-6 bg-[#0a0a1a] border border-indigo-500/10 rounded-3xl space-y-3">
                        <div className="flex items-center gap-3 mb-2">
                             <div className="h-6 w-6 rounded-lg bg-rose-500/20 flex items-center justify-center">
                                <Bookmark className="h-3 w-3 text-rose-500" />
                             </div>
                             <h4 className="text-xs font-black uppercase tracking-widest text-white">High Priority</h4>
                        </div>
                        <p className="text-[10px] text-slate-500 font-bold leading-relaxed">
                            Primary academic objectives. Guaranteed dashboard prominence and aggressive health monitoring.
                        </p>
                    </div>
                    <div className="p-6 bg-[#0d0d0d] border border-white/5 rounded-3xl space-y-3">
                        <div className="flex items-center gap-3 mb-2">
                             <div className="h-6 w-6 rounded-lg bg-indigo-500/20 flex items-center justify-center">
                                <Bookmark className="h-3 w-3 text-indigo-500" />
                             </div>
                             <h4 className="text-xs font-black uppercase tracking-widest text-white">Standard</h4>
                        </div>
                        <p className="text-[10px] text-slate-500 font-bold leading-relaxed">
                            Consistent learning goals. Shown on dashboard when high-priority targets are in healthy status.
                        </p>
                    </div>
                    <div className="p-6 bg-[#0d0d0d] border border-white/5 rounded-3xl space-y-3">
                        <div className="flex items-center gap-3 mb-2">
                             <div className="h-6 w-6 rounded-lg bg-slate-500/20 flex items-center justify-center">
                                <Bookmark className="h-3 w-3 text-slate-500" />
                             </div>
                             <h4 className="text-xs font-black uppercase tracking-widest text-white">Secondary</h4>
                        </div>
                        <p className="text-[10px] text-slate-500 font-bold leading-relaxed">
                            Passive skill building. Managed primarily via the dedicated planning hub.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
