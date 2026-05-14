import { useEffect, useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { SEO } from '@/components/SEO';
import { 
    Cpu, 
    History, 
    Activity, 
    Plus, 
    ChevronRight, 
    Zap,
    Hexagon,
    ArrowUpRight,
    Terminal,
    BarChart3,
    Compass
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { CreateCourseDialog } from '@/components/CreateCourseDialog';
import { RecentActivityWidget, GoalStatusWidget } from '@/components/DashboardWidgets';
import { StoriesWidget } from '@/components/Dashboard/StoriesWidget';
import { RecommendedVideos } from '@/components/Dashboard/RecommendedVideos';
import { QuickActionGrid } from '@/components/Dashboard/QuickActionGrid';
import { SparklesCore } from '@/components/ui/sparkles';

export default function Dashboard() {
    const { userProgress, categories, activeCategory, activeTopic } = useAppStore();
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    // Layout locking and scrollbar removal
    useEffect(() => {
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = 'auto'; };
    }, []);

    return (
        <div className="h-screen bg-black text-slate-100 font-sans selection:bg-indigo-500/30 relative overflow-hidden flex w-full">
            <SEO title="CORE" />

            {/* --- ADVANCED HOLOGRAPHIC BACKGROUND (Minimal) --- */}
            <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
                <div className="absolute inset-0 bg-black" />
                
                {/* Minimal Grid Overlay */}
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:100px_100px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
                
                {/* Subtle Ambient Glows */}
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-500/5 blur-[120px] rounded-full animate-pulse" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[30%] bg-blue-500/5 blur-[100px] rounded-full" />
            </div>

            {/* --- MAIN INTERFACE ENGINE --- */}
            <main className="flex-1 flex flex-col h-screen relative z-10 overflow-hidden">
                
                {/* 1. SECTOR HEADER (Advanced Minimal) */}
                <header className="h-24 px-0 flex items-center justify-between border-b border-white/5 bg-black/40 backdrop-blur-3xl sticky top-0 z-50">
                    <div className="flex items-center gap-3">
                        <div className="flex flex-col">
                            <h2 className="text-3xl font-black text-white tracking-tighter uppercase font-outfit">Dashboard</h2>
                        </div>
                    </div>
                </header>

                {/* 2. DYNAMIC WORKSPACE (Scrollable within main) */}
                <div className="flex-1 overflow-y-auto no-scrollbar scroll-smooth">
                    <div className="w-full mx-auto px-0 py-3 space-y-5">
                        
                        {/* STORIES */}
                        <section className="px-0">
                            <StoriesWidget />
                        </section>

                        {/* QUICK ACCESS (Tools) */}
                        <section className="space-y-4 px-0">
                             <div className="flex items-center gap-4">
                                <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-widest">Core Tools</h3>
                                <div className="h-px flex-1 bg-white/5" />
                             </div>
                             <QuickActionGrid />
                        </section>

                        {/* RECOMMENDED CONTENT */}
                        <section className="space-y-6 px-0 pb-12">
                            <div className="flex items-center justify-between">
                                <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-widest">Recommended</h3>
                            </div>
                            <RecommendedVideos />
                        </section>

                        {/* FOOTER */}
                        <footer className="pt-20 pb-12 border-t border-white/5 flex items-center justify-between opacity-20 group cursor-default">
                            <div className="flex items-center gap-4">
                                <span className="text-[10px] font-black uppercase tracking-[0.4em] group-hover:text-indigo-400 transition-colors">CORE</span>
                                <div className="h-px w-20 bg-white/20" />
                                
                            </div>
                        </footer>
                    </div>
                </div>
            </main>

            {/* 3. PROGRESS SIDEBAR */}
            <aside className="w-[380px] border-l border-white/5 flex flex-col bg-black sticky top-0 h-screen z-50 overflow-hidden">
                <div className="flex-1 overflow-y-auto no-scrollbar p-6 space-y-12">
                    
                    {/* CURRENT GOAL */}
                    <div className="space-y-6">
                         <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
                                <span className="text-[11px] font-black uppercase tracking-widest text-slate-400">Current Progress</span>
                            </div>
                            <span className="text-[9px] font-black text-white px-2 py-1 bg-white/5 rounded-md border border-white/5 uppercase tracking-widest">Level 0{userProgress.level}</span>
                        </div>
                        <div className="p-1 rounded-[2.5rem] bg-indigo-500/5 border border-white/5 shadow-2xl">
                            <GoalStatusWidget />
                        </div>
                    </div>

                    {/* ACTIVITY HISTORY */}
                    <div className="space-y-6">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Terminal className="w-4 h-4 text-slate-600" />
                                <span className="text-[11px] font-black uppercase tracking-widest text-slate-400">Activity History</span>
                            </div>
                            <div className="w-8 h-px bg-white/5" />
                        </div>
                        <div className="space-y-3 opacity-80 hover:opacity-100 transition-opacity">
                            <RecentActivityWidget />
                        </div>
                    </div>

                    
                </div>

                {/* STATUS BAR (Fixed Bottom) */}
                <div className="h-20 border-t border-white/5 px-8 flex items-center justify-between bg-black">
                    <div className="flex items-center gap-3">
                        <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.4)]" />
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">System Live</span>
                    </div>
                    <div className="text-[11px] font-black text-white font-mono opacity-80">
                        {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
                    </div>
                </div>
            </aside>
        </div>
    );
}
