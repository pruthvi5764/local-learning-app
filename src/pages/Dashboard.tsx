import { useAppStore, type WidgetType } from "@/store/useAppStore";
import { QuickNoteWidget, MindMapWidget, WelcomeWidget, DailyGoalWidget, CoursesWidget, BadgesWidget, ActionsWidget, MotivationalWidget, MyLearningsWidget } from "@/components/DashboardWidgets";
import { DashboardAssistant } from "@/components/DashboardAssistant";
import { SEO } from "@/components/SEO";
import { LayoutDashboard, Zap, Target, Award, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { CreateCourseDialog } from "@/components/CreateCourseDialog";
import { useState, useEffect } from "react";

export default function Dashboard() {
    const { categories, layoutConfig, user, userProgress } = useAppStore();
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Map widget strings to components
    const renderWidget = (type: WidgetType) => {
        switch (type) {
            case 'welcome': return <WelcomeWidget key="welcome" />;
            case 'actions': return <ActionsWidget key="actions" />;
            case 'quick_note': return <QuickNoteWidget key="quick_note" />;
            case 'mind_map': return <MindMapWidget key="mind_map" />;
            case 'courses': return <CoursesWidget key="courses" />;
            case 'my_learnings': return <MyLearningsWidget key="my_learnings" />;
            case 'daily_goal': return <DailyGoalWidget key="daily_goal" />;
            case 'badges': return <BadgesWidget key="badges" />;
            case 'motivation': return <MotivationalWidget key="motivation" />;
            default: return null;
        }
    };

    // Desktop grid layout logic
    const getWidgetSpan = (type: WidgetType) => {
        switch (type) {
            case 'welcome': return "col-span-full xl:col-span-2";
            case 'courses': return "col-span-full";
            case 'my_learnings': return "col-span-full";
            case 'daily_goal': return "col-span-1 md:col-span-1";
            case 'quick_note': return "col-span-1 md:col-span-1";
            case 'mind_map': return "col-span-1 md:col-span-1";
            case 'badges': return "col-span-1 md:col-span-1";
            case 'motivation': return "col-span-full md:col-span-full xl:col-span-2";
            default: return "col-span-full";
        }
    };

    // Calculate stats for mobile hero (with safety checks)
    const totalTopics = (categories || []).reduce((acc, cat) => acc + (cat?.topics?.length || 0), 0);
    const completedTopics = Object.values(userProgress || {}).filter(p => p?.completed).length;
    const overallProgress = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

    if (categories.length === 0) {
        return (
            <div className="min-h-screen bg-[#020617] p-4 md:p-8 flex flex-col items-center justify-center animate-in fade-in duration-500 overflow-hidden relative">
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-[120px] -z-10 animate-pulse" />
                <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-purple-500/10 rounded-full blur-[120px] -z-10" />

                <SEO title="Dashboard" />
                <div className="max-w-md w-full text-center space-y-6 relative z-10">
                    <div className="h-24 w-24 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center mx-auto mb-6 backdrop-blur-sm">
                        <LayoutDashboard className="h-10 w-10 text-indigo-400" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight mb-2 text-white">
                            Welcome, <span className="text-indigo-400">{user?.displayName || 'Learner'}</span>
                        </h1>
                        <p className="text-slate-400 text-lg">
                            Your personal learning hub is waiting.
                            <br />
                            <span className="text-sm opacity-50">Speak to Vortex or start a new path below.</span>
                        </p>
                    </div>

                    <div className="pt-4">
                        <CreateCourseDialog className="h-14 px-10 rounded-[2rem] shadow-2xl shadow-indigo-500/20" />
                    </div>
                </div>
                <DashboardAssistant />
            </div>
        );
    }

    // MOBILE VERSION - App-like design
    if (isMobile) {
        return (
            <div className="min-h-screen bg-gradient-to-b from-[#020617] via-[#0f172a] to-[#020617] pb-24">
                <SEO title="Dashboard" />

                {/* Mobile Hero Section */}
                <div className="relative overflow-hidden">
                    {/* Gradient Background */}
                    <div className="absolute inset-0 bg-gradient-to-br from-purple-600/20 via-blue-600/20 to-indigo-600/20" />
                    <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/30 rounded-full blur-3xl" />

                    <div className="relative px-4 pt-8 pb-6 space-y-4">
                        {/* Welcome Text */}
                        <div className="space-y-1">
                            <p className="text-sm text-gray-400">Good Morning 👋</p>
                            <h1 className="text-3xl font-bold text-white">
                                {user?.displayName?.split(' ')[0] || 'Learner'}
                            </h1>
                        </div>

                        {/* Stats Cards - Horizontal Scroll */}
                        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide snap-x snap-mandatory">
                            {/* Progress Card */}
                            <div className="min-w-[140px] bg-gradient-to-br from-purple-500/20 to-blue-500/20 backdrop-blur-sm border border-white/10 rounded-2xl p-4 snap-start">
                                <div className="flex items-center gap-2 mb-2">
                                    <TrendingUp className="w-4 h-4 text-purple-400" />
                                    <span className="text-xs text-gray-400">Progress</span>
                                </div>
                                <p className="text-2xl font-bold text-white">{overallProgress}%</p>
                            </div>

                            {/* Courses Card */}
                            <div className="min-w-[140px] bg-gradient-to-br from-blue-500/20 to-cyan-500/20 backdrop-blur-sm border border-white/10 rounded-2xl p-4 snap-start">
                                <div className="flex items-center gap-2 mb-2">
                                    <Target className="w-4 h-4 text-blue-400" />
                                    <span className="text-xs text-gray-400">Roadmaps</span>
                                </div>
                                <p className="text-2xl font-bold text-white">{categories.length}</p>
                            </div>

                            {/* Topics Card */}
                            <div className="min-w-[140px] bg-gradient-to-br from-green-500/20 to-emerald-500/20 backdrop-blur-sm border border-white/10 rounded-2xl p-4 snap-start">
                                <div className="flex items-center gap-2 mb-2">
                                    <Zap className="w-4 h-4 text-green-400" />
                                    <span className="text-xs text-gray-400">Topics</span>
                                </div>
                                <p className="text-2xl font-bold text-white">{totalTopics}</p>
                            </div>

                            {/* Completed Card */}
                            <div className="min-w-[140px] bg-gradient-to-br from-orange-500/20 to-red-500/20 backdrop-blur-sm border border-white/10 rounded-2xl p-4 snap-start">
                                <div className="flex items-center gap-2 mb-2">
                                    <Award className="w-4 h-4 text-orange-400" />
                                    <span className="text-xs text-gray-400">Done</span>
                                </div>
                                <p className="text-2xl font-bold text-white">{completedTopics}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Mobile Content Sections */}
                <div className="px-4 space-y-6 mt-6">
                    {/* Quick Actions */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-semibold text-white">Quick Actions</h2>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <CreateCourseDialog
                                className="h-20 bg-gradient-to-br from-purple-500/20 to-blue-500/20 border border-white/10 hover:border-purple-500/50 rounded-2xl flex flex-col items-center justify-center gap-2 transition-all"
                            />
                            <button className="h-20 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 border border-white/10 hover:border-blue-500/50 rounded-2xl flex flex-col items-center justify-center gap-2 transition-all">
                                <Zap className="w-5 h-5 text-blue-400" />
                                <span className="text-xs text-gray-300">Quick Note</span>
                            </button>
                        </div>
                    </div>

                    {/* My Learnings - Mobile Optimized */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-semibold text-white">My Learnings</h2>
                            <span className="text-xs text-gray-400">{categories.length} roadmaps</span>
                        </div>
                        <MyLearningsWidget />
                    </div>

                    {/* Daily Quote */}
                    <div className="space-y-3">
                        <h2 className="text-lg font-semibold text-white">Daily Inspiration</h2>
                        <MotivationalWidget />
                    </div>

                    {/* Other Widgets */}
                    <div className="space-y-4">
                        {layoutConfig.widgets
                            .filter(w => !['my_learnings', 'motivation', 'welcome'].includes(w))
                            .map((widgetType) => (
                                <div key={widgetType} className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                                    {renderWidget(widgetType)}
                                </div>
                            ))}
                    </div>
                </div>

                <DashboardAssistant />
            </div>
        );
    }

    // DESKTOP VERSION - Keep existing grid layout
    return (
        <div className="min-h-screen bg-[#020617] p-4 md:p-8 pt-6 pb-24 md:pb-12 relative overflow-hidden">
            {/* Subtle background glow */}
            <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-indigo-500/10 rounded-full blur-[140px] -z-10 animate-pulse" />
            <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-purple-500/10 rounded-full blur-[140px] -z-10" />

            <SEO title="Dashboard" />

            <div className="max-w-7xl mx-auto space-y-8 relative">
                {/* Header Section */}
                <div className="flex flex-row items-center justify-between gap-4 md:gap-6">
                    <div className="space-y-0.5 md:space-y-1">
                        <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight">
                            Good Morning, <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-purple-400">{user?.displayName?.split(' ')[0] || 'Learner'}</span>
                        </h1>
                        <p className="text-slate-400 text-xs sm:text-sm md:text-lg font-medium">
                            Ready to continue?
                        </p>
                    </div>

                    <CreateCourseDialog />
                </div>

                {/* Main Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-8">
                    {layoutConfig.widgets.map((widgetType, index) => (
                        <div
                            key={`${widgetType}-${index}`}
                            className={cn(
                                "animate-in fade-in slide-in-from-bottom-4 duration-500",
                                getWidgetSpan(widgetType)
                            )}
                            style={{ animationDelay: `${index * 50}ms` }}
                        >
                            {renderWidget(widgetType)}
                        </div>
                    ))}
                </div>
            </div>

            <DashboardAssistant />
        </div>
    );
}
