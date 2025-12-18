import { useAppStore, type WidgetType } from "@/store/useAppStore";
import { QuickNoteWidget, MindMapWidget, WelcomeWidget, DailyGoalWidget, CoursesWidget, BadgesWidget, ActionsWidget, MotivationalWidget, MyLearningsWidget } from "@/components/DashboardWidgets";
import { DashboardAssistant } from "@/components/DashboardAssistant";
import { SEO } from "@/components/SEO";
import { LayoutDashboard } from "lucide-react";
import { cn } from "@/lib/utils";
import { CreateCourseDialog } from "@/components/CreateCourseDialog";

export default function Dashboard() {
    const { categories, layoutConfig, user } = useAppStore();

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

    // Compact Grid Layout Logic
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

    return (
        <div className="min-h-screen bg-[#020617] p-4 md:p-8 pt-6 pb-24 md:pb-12 relative overflow-hidden">
            {/* Subtle background glow - intensified for dark bg */}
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
                            key={widgetType}
                            className={cn(
                                "animate-in fade-in slide-in-from-bottom-8 duration-700 fill-mode-backwards",
                                getWidgetSpan(widgetType)
                            )}
                            style={{ animationDelay: `${index * 100}ms`, animationFillMode: 'both' }}
                        >
                            {renderWidget(widgetType)}
                        </div>
                    ))}
                </div>

                <div className="flex justify-center pt-12 items-center gap-2 text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em] opacity-80">
                    <span className="w-1 h-1 rounded-full bg-green-500 animate-pulse" />
                    Neural Hub Active • Real-time Sync
                </div>
            </div>

            <DashboardAssistant />
        </div>
    );
}
