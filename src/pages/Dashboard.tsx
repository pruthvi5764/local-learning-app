import { useAppStore } from "@/store/useAppStore";
import { WelcomeWidget, QuickNoteWidget, MindMapWidget, MyLearningsWidget, RecentActivityWidget, CompanionWidget } from "@/components/DashboardWidgets";
import { StoriesWidget } from "@/components/Dashboard/StoriesWidget";
import { SEO } from "@/components/SEO";
import { Plus, Bell, Settings } from "lucide-react";
import { CreateCourseDialog } from "@/components/CreateCourseDialog";
import { useState, useEffect } from "react";
import MobileDashboard from "./MobileDashboard";
import { Button } from "@/components/ui/button";
import { RecommendedVideos } from "@/components/Dashboard/RecommendedVideos";

export default function Dashboard() {
    const { categories, user } = useAppStore();
    const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 1024);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    if (categories.length === 0) {
        return (
            <div className="min-h-screen bg-slate-950 p-8 flex flex-col items-center justify-center animate-in fade-in duration-500 overflow-hidden relative">
                <SEO title="Dashboard" />
                <div className="max-w-md w-full text-center space-y-6 relative z-10">
                    <div className="h-24 w-24 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl">
                        <Plus className="h-10 w-10 text-indigo-500" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight mb-2 text-white">
                            Welcome, <span className="text-indigo-400">{user?.displayName || 'Learner'}</span>
                        </h1>
                        <p className="text-slate-400 text-lg">
                            Your personal learning hub is waiting.
                            <br />
                            <span className="text-sm opacity-50">Start a new path below.</span>
                        </p>
                    </div>

                    <div className="pt-4">
                        <CreateCourseDialog className="h-14 px-10 rounded-xl shadow-2xl shadow-indigo-500/20 w-full" />
                    </div>
                </div>
            </div>
        );
    }

    // MOBILE / TABLET VERSION
    if (isMobile) {
        return <MobileDashboard />;
    }

    // DESKTOP VERSION - VISION UI GRID
    return (
        <div className="min-h-screen bg-[#060b26] text-slate-50 font-sans selection:bg-indigo-500/30 p-6 relative overflow-x-hidden overflow-y-auto">
            <SEO title="Dashboard" />

            {/* Vision UI Background - Deep Navy & Subtle Orbs */}
            <div className="absolute top-0 left-0 w-full h-[500px] bg-[#0c1025] -z-10" />
            <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-indigo-600/20 rounded-full blur-[120px] pointer-events-none mix-blend-screen" />

            <div className="relative z-10 w-full max-w-[1600px] mx-auto space-y-6">

                {/* 1. HEADER: Breadcrumbs & Actions */}
                <header className="flex items-center justify-between mb-8 pt-2">
                    <div className="flex flex-col">
                        <div className="text-xs text-slate-400 mb-1 font-medium">Pages / Dashboard</div>
                        <h2 className="text-sm font-bold text-white font-outfit">Main Dashboard</h2>
                    </div>

                    <div className="flex items-center gap-4">
                        {/* Search Mock */}
                        <div className="relative">
                            <div className="h-10 px-4 rounded-[15px] bg-[#0f1535] border border-white/5 flex items-center text-xs text-slate-500 w-48 font-light">
                                Type here...
                            </div>
                        </div>

                        <div className="flex items-center gap-3 text-slate-400">
                            <Button size="icon" variant="ghost" className="rounded-full hover:bg-white/5 hover:text-white transition-colors">
                                <Settings className="w-4 h-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="rounded-full hover:bg-white/5 hover:text-white transition-colors">
                                <Bell className="w-4 h-4" />
                            </Button>
                            <div className="flex items-center gap-2 pl-2 border-l border-white/10">
                                <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 p-[1px]">
                                    <div className="h-full w-full rounded-full bg-[#060b26] flex items-center justify-center text-[10px] font-bold">
                                        {user?.displayName?.[0] || 'U'}
                                    </div>
                                </div>
                                <span className="text-sm font-medium text-white hidden md:block">Sign In</span>
                            </div>
                        </div>
                    </div>
                </header>

                {/* 2. TOP STATS (Stories Row) */}
                <div className="grid grid-cols-1 mb-2">
                    <StoriesWidget />
                </div>

                {/* 3. ROW 1: HERO & TOOLS */}
                <div className="grid grid-cols-12 gap-6 h-[340px]">
                    {/* Welcome Hero - 7 cols */}
                    <div className="col-span-7 h-full">
                        <WelcomeWidget />
                    </div>

                    {/* Tools - 5 cols (Stacked) */}
                    <div className="col-span-5 h-full grid grid-cols-2 gap-6">
                        <div className="col-span-1 h-full">
                            <QuickNoteWidget />
                        </div>
                        <div className="col-span-1 h-full">
                            <CompanionWidget />
                        </div>
                        {/* Action Bar / Create Course filling bottom space */}
                        <div className="col-span-2 bg-[#0c1025] rounded-[20px] p-2 flex items-center justify-between px-6 border border-white/5 shadow-xl relative overflow-hidden group cursor-pointer">
                            <div className="relative z-10 flex items-center gap-4">
                                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
                                    <Plus className="h-5 w-5 text-white" />
                                </div>
                                <div className="text-left">
                                    <div className="text-xs text-slate-400 font-medium">Have a new goal?</div>
                                    <div className="text-sm text-white font-bold font-outfit">Create New Roadmap</div>
                                </div>
                            </div>
                            <CreateCourseDialog className="absolute inset-0 w-full h-full opacity-0 z-20 cursor-pointer" />
                            <div className="absolute right-0 top-0 h-full w-1/3 bg-gradient-to-l from-indigo-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                    </div>
                </div>

                {/* 4. ROW 2: DATA & ACTIVITY */}
                <div className="grid grid-cols-12 gap-6">
                    {/* Progress Chart - 7 cols */}
                    <div className="col-span-7 h-[300px]">
                        <MyLearningsWidget />
                    </div>

                    {/* Activity Feed - 5 cols */}
                    <div className="col-span-5 h-[300px]">
                        <RecentActivityWidget />
                    </div>
                </div>

                {/* 5. RECOMMENDED VIDEOS (NEW) */}
                <div className="mt-8">
                    <RecommendedVideos />
                </div>
            </div>

            {/* DashboardAssistant removed (Moved to AppLayout Bottom Bar) */}
        </div>
    );
}
