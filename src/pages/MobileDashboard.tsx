
import { useAppStore } from "@/store/useAppStore";
import { StoriesWidget } from "@/components/Dashboard/StoriesWidget";
import { RecommendedVideos } from "@/components/Dashboard/RecommendedVideos";
import { SEO } from "@/components/SEO";
import { Zap, Sparkles, BrainCircuit, Brain, BookOpen, ArrowRight, Headphones, User as UserIcon, LogOut, Heart, PlayCircle, ChevronRight, Headset, Target } from "lucide-react";
import { motion } from "framer-motion";
import { LiveAvatar } from "@/components/AITutor/LiveAvatar";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { useState, useMemo } from "react";
import { useLoverStore } from "@/store/useLoverStore";
import { GoalStatusWidget } from "@/components/DashboardWidgets";
import { cn } from "@/lib/utils";

import { SegmentedProgressBar } from "@/components/ui/segmented-progress-bar";

export default function MobileDashboard() {
    const { user, categories, setUser, toggleAssistant, userProgress } = useAppStore();
    const { lover, isChatOpen, setChatOpen } = useLoverStore();
    const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
    const navigate = useNavigate();

    // Get active learning - Find the most recently accessed category that isn't quick notes
    const currentCourse = useMemo(() => {
        const validCategories = categories.filter(c => c.id !== 'quick-notes-category' && c.topics.length > 0);
        if (validCategories.length === 0) return categories[0];
        return [...validCategories].sort((a, b) => (b.lastAccessedAt || 0) - (a.lastAccessedAt || 0))[0];
    }, [categories]);

    // Find the specific sub-topic to resume
    const nextSubTopic = useMemo(() => {
        if (!currentCourse) return null;
        for (const topic of currentCourse.topics) {
            if (topic.progress < 100) {
                const sub = topic.subtopics.find(s => !s.isCompleted);
                if (sub) return { topicId: topic.id, subTopicId: sub.id, title: sub.title };
            }
        }
        return null;
    }, [currentCourse]);

    // Recent activity
    const recentTopics = useMemo(() => {
        return categories
            .filter(cat => cat.topics && Array.isArray(cat.topics))
            .flatMap(cat => cat.topics.map(t => ({ ...t, categoryId: cat.id, icon: cat.icon })))
            .sort((a: any, b: any) => (b.lastAccessedAt || 0) - (a.lastAccessedAt || 0))
            .slice(0, 3);
    }, [categories]);

    const greeting = useMemo(() => {
        const hour = new Date().getHours();
        return hour < 12 ? "Good Morning" : hour < 18 ? "Good Afternoon" : "Good Evening";
    }, []);

    return (
        <div 
            className="min-h-screen vibrant-black grainy-texture-dark text-white pb-32 relative overflow-x-hidden"
            style={{ paddingTop: 'calc(70px + var(--safe-area-inset-top))' }}
        >
            <SEO title="Home" />

            {/* 1. FIXED VIBRANT BLACK HEADER */}
            <header 
                className="fixed top-0 left-0 right-0 z-50 bg-black/95 backdrop-blur-xl border-b border-white/5 px-6 flex items-center justify-between"
                style={{ 
                    height: 'calc(70px + var(--safe-area-inset-top))',
                    paddingTop: 'var(--safe-area-inset-top)' 
                }}
            >
                <div className="flex items-center gap-3">
                    <div 
                        onClick={() => navigate('/profile')}
                        className="h-10 w-10 rounded-full border-2 border-white/10 overflow-hidden active:scale-95 transition-all shadow-lg shadow-black/40 relative group bg-black"
                    >
                        <LiveAvatar 
                            src={user?.photoURL || undefined} 
                            alt={user?.displayName || 'User'} 
                            initial={user?.displayName || 'Scholar'}
                            isSpeaking={false}
                            mood="calm"
                            className="w-full h-full"
                        />
                    </div>
                    <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{greeting},</span>
                            <span className="text-sm font-black text-white tracking-tight">{user?.displayName?.split(' ')[0] || 'Scholar'}</span>
                        </div>
                    </div>
                </div>
                
                <div className="flex items-center gap-3">
                    <div 
                        onClick={() => navigate('/goals')}
                        className="h-9 w-9 rounded-xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 hover:text-white hover:bg-indigo-600/20 hover:border-indigo-500/40 transition-all cursor-pointer shadow-lg shadow-indigo-500/5 active:scale-90"
                        title="Study Goals"
                    >
                        <Target className="h-5 w-5" />
                    </div>
                    <div 
                        onClick={() => navigate('/support')}
                        className="h-9 w-9 rounded-xl bg-violet-600/10 border border-violet-500/20 flex items-center justify-center text-violet-400 hover:text-white hover:bg-violet-600/20 hover:border-violet-500/40 transition-all cursor-pointer shadow-lg shadow-violet-500/5 active:scale-90"
                        title="Support & Feedback"
                    >
                        <Headset className="h-5 w-5" />
                    </div>
                </div>
            </header>

            {/* 2. STORIES (Fixed position below header) */}
            <div className="bg-black/10">
                <StoriesWidget />
            </div>

            {/* 3. CURRENT FOCUS (Increased gap as before) */}
            <main className="flex-1 px-6 space-y-10 pb-24 mt-6">
                {currentCourse && (
                    <section>
                        <div
                            onClick={() => {
                                if (nextSubTopic) {
                                    navigate(`/category/${currentCourse.id}/topic/${nextSubTopic.topicId}/lesson/${nextSubTopic.subTopicId}`);
                                } else {
                                    navigate(`/category/${currentCourse.id}`);
                                }
                            }}
                            className="relative overflow-hidden min-h-[160px] bg-[#0d0d0d] border border-white/5 rounded-3xl shadow-[0_20px_40px_-10px_rgba(0,0,0,0.5)] active:scale-[0.98] transition-all cursor-pointer neo-card-dark group p-8 flex flex-col justify-between"
                        >
                            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 blur-[50px] rounded-full -translate-y-1/2 translate-x-1/2 group-hover:bg-blue-500/10 transition-colors" />
                            
                            <div className="relative z-10 flex flex-col gap-3">
                                <div>
                                    <div className="flex items-center gap-2 mb-2">
                                        <div className={cn("h-1 w-1 rounded-full", currentCourse.scheduleStatus === 'delayed' ? "bg-rose-500" : currentCourse.scheduleStatus === 'at-risk' ? "bg-orange-500" : "bg-blue-500")} />
                                        <span className={cn(
                                            "text-[9px] font-black uppercase tracking-[0.2em]",
                                            currentCourse.scheduleStatus === 'delayed' ? "text-rose-400" : currentCourse.scheduleStatus === 'at-risk' ? "text-orange-400" : "text-blue-400"
                                        )}>
                                            {currentCourse.scheduleStatus ? `${currentCourse.scheduleStatus.replace('-', ' ')} pacing` : currentCourse.title}
                                        </span>
                                    </div>
                                    <h2 className="text-lg font-black text-white leading-tight tracking-tighter">
                                        {nextSubTopic?.title || "Topic Overview"}
                                    </h2>
                                </div>

                                {currentCourse.scheduleStatus && currentCourse.scheduleStatus !== 'healthy' && (
                                    <div className={cn(
                                        "absolute top-8 right-8 px-2 py-0.5 rounded-sm border text-[7px] font-black uppercase tracking-widest animate-pulse",
                                        currentCourse.scheduleStatus === 'at-risk' ? "text-orange-400 border-orange-500/30 bg-orange-500/10" : "text-rose-400 border-rose-500/30 bg-rose-500/10"
                                    )}>
                                        Action Required
                                    </div>
                                )}

                                {/* Mini Progress Bar */}
                                <div className="space-y-2 mt-1">
                                    <div className="flex justify-between items-end mb-1">
                                        <div className="flex flex-col">
                                            <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest leading-none">Course Progress</span>
                                            {currentCourse.aiMetrics && (
                                                <div className="flex items-center gap-1.5 mt-1">
                                                    <div className="h-1 w-1 rounded-full bg-blue-500 animate-pulse" />
                                                    <span className="text-[8px] font-black text-blue-400/80 uppercase tracking-widest">
                                                        {(currentCourse.aiMetrics.efficiencyIndex / 100).toFixed(1)}x Speed
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                        <span className="text-sm font-black text-white tracking-tighter leading-none">{(currentCourse?.totalProgress || 0)}%</span>
                                    </div>
                                    <SegmentedProgressBar 
                                        completed={currentCourse.aiMetrics?.progressSegments.completed || currentCourse.totalProgress}
                                        inProgress={currentCourse.aiMetrics?.progressSegments.inProgress || 0}
                                        height="h-1.5"
                                    />
                                </div>
                            </div>
                        </div>
                    </section>
                )}

                <section>
                    <GoalStatusWidget />
                </section>

                {/* 4. PREMIUM STUDY TOOLKIT (Bento-Stack) */}
                <section className="space-y-6">
                    <div className="flex items-center justify-between">
                        <h3 className="text-2xl font-black text-white tracking-tighter">Study Toolkit</h3>
                        <Sparkles className="h-5 w-5 text-blue-400 animate-pulse" />
                    </div>

                    <div className="flex flex-col gap-5">
                        {/* Quick Lesson */}
                        <div 
                            onClick={() => navigate('/quick-notes')} 
                            className="relative bg-[#0d0d0d] border border-white/5 rounded-[2rem] p-6 shadow-2xl flex items-center justify-between min-h-[110px] cursor-pointer group active:scale-[0.98] transition-all"
                        >
                            <div className="flex-1 z-10">
                                <div className="flex items-center gap-2 mb-1.5">
                                    <div className="h-1.5 w-1.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]" />
                                    <span className="text-[10px] text-blue-400 font-black uppercase tracking-widest text-opacity-80">Speed Learning</span>
                                </div>
                                <h3 className="font-black text-white text-xl leading-tight">Quick Lesson</h3>
                                <p className="text-xs text-slate-500 font-bold leading-tight mt-1.5 max-w-[200px]">Instant AI micro-learning slices.</p>
                            </div>
                            
                            <div className="relative shrink-0 w-20 h-20 flex items-center justify-center">
                                <div className="absolute inset-0 bg-blue-500/5 blur-2xl rounded-full" />
                                <Zap className="h-10 w-10 text-blue-500" strokeWidth={1.5} fill="currentColor" fillOpacity={0.15} />
                            </div>
                        </div>

                        {/* Mind Maps */}
                        <div 
                            onClick={() => navigate('/mindmap')} 
                            className="relative bg-[#0d0d0d] border border-white/5 rounded-[2rem] p-6 shadow-2xl flex items-center justify-between min-h-[110px] cursor-pointer group active:scale-[0.98] transition-all"
                        >
                            <div className="flex-1 z-10">
                                <div className="flex items-center gap-2 mb-1.5">
                                    <div className="h-1.5 w-1.5 rounded-full bg-violet-500 shadow-[0_0_8px_rgba(139,92,246,0.6)]" />
                                    <span className="text-[10px] text-violet-400 font-black uppercase tracking-widest text-opacity-80">Structural</span>
                                </div>
                                <h3 className="font-black text-white text-xl leading-tight">Mind Maps</h3>
                                <p className="text-xs text-slate-500 font-bold leading-tight mt-1.5 max-w-[200px]">Visualize complex concepts.</p>
                            </div>
                            
                            <div className="relative shrink-0 w-20 h-20 flex items-center justify-center">
                                <div className="absolute inset-0 bg-violet-500/5 blur-2xl rounded-full" />
                                <Brain className="h-10 w-10 text-violet-500" strokeWidth={1.5} fill="currentColor" fillOpacity={0.15} />
                            </div>
                        </div>

                        {/* Analysis Hub */}
                        <div 
                            onClick={() => navigate('/study')} 
                            className="relative bg-[#0d0d0d] border border-white/5 rounded-[2rem] p-6 shadow-2xl flex items-center justify-between min-h-[110px] cursor-pointer group active:scale-[0.98] transition-all"
                        >
                            <div className="flex-1 z-10">
                                <div className="flex items-center gap-2 mb-1.5">
                                    <div className="h-1.5 w-1.5 rounded-full bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.6)]" />
                                    <span className="text-[10px] text-blue-300 font-black uppercase tracking-widest text-opacity-80">Deep Intelligence</span>
                                </div>
                                <h3 className="font-black text-white text-xl leading-tight">Study Analysis</h3>
                                <p className="text-xs text-slate-500 font-bold leading-tight mt-1.5 max-w-[200px]">Deep dive into any topic.</p>
                            </div>
                            
                            <div className="relative shrink-0 w-20 h-20 flex items-center justify-center">
                                <div className="absolute inset-0 bg-blue-400/5 blur-2xl rounded-full" />
                                <Sparkles className="h-10 w-10 text-blue-400" strokeWidth={1.5} fill="currentColor" fillOpacity={0.15} />
                            </div>
                        </div>

                        {/* Course Library */}
                        <div 
                            onClick={() => navigate('/library')} 
                            className="relative bg-[#0d0d0d] border border-white/5 rounded-[2rem] p-6 shadow-2xl flex items-center justify-between min-h-[110px] cursor-pointer group active:scale-[0.98] transition-all"
                        >
                            <div className="flex-1 z-10">
                                <div className="flex items-center gap-2 mb-1.5">
                                    <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]" />
                                    <span className="text-[10px] text-emerald-400 font-black uppercase tracking-widest text-opacity-80">Knowledge Hub</span>
                                </div>
                                <h3 className="font-black text-white text-xl leading-tight">Course Library</h3>
                                <p className="text-xs text-slate-500 font-bold leading-tight mt-1.5 max-w-[200px]">Browse all pathways & deep dives.</p>
                            </div>
                            
                            <div className="relative shrink-0 w-20 h-20 flex items-center justify-center">
                                <div className="absolute inset-0 bg-emerald-500/5 blur-2xl rounded-full" />
                                <BookOpen className="h-10 w-10 text-emerald-500" strokeWidth={1.5} fill="currentColor" fillOpacity={0.15} />
                            </div>
                        </div>

                        {/* AI Partner */}
                        <div 
                            onClick={() => setChatOpen(true)} 
                            className="relative bg-gradient-to-br from-[#1a0a0a] to-[#0d0d0d] border border-white/5 rounded-[2rem] p-6 shadow-2xl flex items-center justify-between min-h-[120px] cursor-pointer group active:scale-[0.98] transition-all"
                        >
                            <div className="flex-1 z-10">
                                <div className="flex items-center gap-2 mb-1.5">
                                    <div className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                                    <span className="text-[10px] text-rose-400 font-black uppercase tracking-widest text-opacity-80">Personal AI</span>
                                </div>
                                <h3 className="font-black text-white text-xl leading-tight">{lover?.name || 'AI Partner'}</h3>
                                <p className="text-xs text-rose-300/60 font-bold leading-tight mt-1.5 max-w-[200px]">Your dedicated study companion.</p>
                            </div>
                            
                            <div className="relative shrink-0 w-20 h-20 flex items-center justify-center overflow-visible">
                                <div className="absolute inset-0 bg-rose-500/5 blur-2xl rounded-full" />
                                <Heart className="h-10 w-10 text-rose-500" strokeWidth={1.5} fill="currentColor" fillOpacity={0.2} />
                            </div>
                        </div>
                    </div>
                </section>

                {/* 5. RECENT ACTIVITY (Dark Mode Progress) */}
                <section className="space-y-6">
                    <div className="flex items-center justify-between">
                        <h3 className="text-2xl font-black text-white tracking-tighter">Your Progress</h3>
                        <div className="h-8 w-8 rounded-full bg-white/5 flex items-center justify-center border border-white/5">
                            <ArrowRight className="h-4 w-4 text-slate-400" />
                        </div>
                    </div>

                    <div className="space-y-4">
                        {recentTopics.map((topic, idx) => (
                            <div
                                key={idx}
                                onClick={() => navigate(`/category/${topic.categoryId}/topic/${topic.id}`)}
                                className="group flex items-center gap-5 p-5 rounded-[2.5rem] bg-white/5 border border-white/5 active:scale-[0.99] transition-all shadow-black/20 shadow-2xl"
                            >
                                <div className="h-14 w-14 rounded-2xl bg-black border border-white/5 flex items-center justify-center text-white/40 group-hover:text-blue-500 transition-colors">
                                    <BookOpen className="h-7 w-7" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="text-sm font-black text-white truncate tracking-tight">{topic.title}</h4>
                                    <div className="flex items-center gap-1.5 mt-1">
                                        <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
                                            <div className="h-full bg-blue-500 w-1/2" />
                                        </div>
                                        <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">64% Mastery</p>
                                    </div>
                                </div>
                                <div className="h-10 w-10 rounded-full bg-white/5 flex items-center justify-center text-slate-500">
                                    <ChevronRight className="h-6 w-6" />
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* 6. RECOMMENDED VIDEOS */}
                <RecommendedVideos />

                <div className="h-14" />
            </main>
        </div>
    );
}
