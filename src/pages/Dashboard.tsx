import { useAppStore, type WidgetType } from "@/store/useAppStore";
import { CreatePathDialog } from "@/components/CreatePathDialog";
import { QuickNoteWidget, MindMapWidget, WelcomeWidget, DailyGoalWidget, CoursesWidget, BadgesWidget, ActionsWidget } from "@/components/DashboardWidgets";
import { Button } from "@/components/ui/button";
import { LayoutDashboard, BrainCircuit, Sparkles, ArrowRight } from "lucide-react";
import { Dialog, DialogTrigger, DialogContent } from "@/components/ui/dialog";
import { DashboardAssistant } from "@/components/DashboardAssistant";
import { SEO } from "@/components/SEO";

export default function Dashboard() {
    const { categories, layoutConfig } = useAppStore();

    // Map widget strings to components
    const renderWidget = (type: WidgetType) => {
        switch (type) {
            case 'welcome': return <WelcomeWidget key="welcome" />;
            case 'actions': return <ActionsWidget key="actions" />;
            case 'quick_note': return <QuickNoteWidget key="quick_note" />;
            case 'mind_map': return <MindMapWidget key="mind_map" />;
            case 'courses': return <CoursesWidget key="courses" />;
            case 'daily_goal': return <DailyGoalWidget key="daily_goal" />;
            case 'badges': return <BadgesWidget key="badges" />;
            default: return null;
        }
    };

    // Apply layout specific styles
    const getLayoutClasses = () => {
        switch (layoutConfig.mode) {
            case 'stack':
                return "flex flex-col gap-8 max-w-3xl mx-auto";
            case 'minimal':
                return "flex flex-col gap-12 max-w-2xl mx-auto text-center";
            case 'dense':
                return "grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-4";
            case 'grid':
            default:
                return "grid grid-cols-1 md:grid-cols-2 gap-6";
        }
    };

    const getWidgetSpan = (type: WidgetType) => {
        if (layoutConfig.mode !== 'grid') return "";

        switch (type) {
            case 'welcome': return "md:col-span-2";
            case 'courses': return "md:col-span-2";
            case 'actions': return "md:col-span-2";
            // Compact widgets
            case 'quick_note': return "md:col-span-1";
            case 'mind_map': return "md:col-span-1";
            case 'daily_goal': return "md:col-span-1";
            case 'badges': return "md:col-span-1";
            default: return "md:col-span-2";
        }
    };

    // Apply theme specific styles to container
    const getThemeClasses = () => {
        switch (layoutConfig.theme) {
            case 'educational':
                return "bg-[#fdfbf7] text-slate-800 font-serif";
            case 'hacker':
                return "bg-black text-green-500 font-mono";
            case 'minimalist':
                return "bg-white text-slate-900";
            case 'sunset':
                return "bg-gradient-to-br from-indigo-900 to-purple-800 text-white";
            default: // default
                return "bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50";
        }
    };

    if (categories.length === 0) {
        return (
            <div className="h-full w-full overflow-hidden relative flex flex-col items-center justify-center p-6">
                {/* Ambient Background */}
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/20 via-slate-950 to-slate-950 -z-10" />
                <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse-slow" />
                <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse-slow delay-1000" />

                {/* Hero Content */}
                <div className="text-center space-y-6 mb-12 animate-in fade-in slide-in-from-top-10 duration-700">
                    <h1 className="text-5xl md:text-7xl font-bold tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-400 to-sky-400 drop-shadow-sm">
                        LearnEng AI
                    </h1>
                    <p className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto font-light leading-relaxed">
                        Your personal neural network for mastering any subject.
                        <span className="block mt-2 text-slate-500">Choose a tool to begin initialization.</span>
                    </p>
                </div>

                {/* Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-5xl px-4">

                    {/* 1. Roadmap Generator (Primary) */}
                    <div className="md:col-span-1 h-64 group relative animate-in fade-in slide-in-from-bottom-8 duration-700 delay-100">
                        <div className="absolute -inset-0.5 bg-gradient-to-r from-pink-600 to-purple-600 rounded-2xl opacity-75 group-hover:opacity-100 blur transition duration-500" />
                        <div className="relative h-full bg-slate-950/90 backdrop-blur-xl rounded-2xl border border-white/10 p-6 flex flex-col justify-between overflow-hidden">
                            <div>
                                <div className="h-12 w-12 bg-purple-500/20 rounded-xl flex items-center justify-center mb-4 text-purple-400 group-hover:scale-110 transition-transform">
                                    <LayoutDashboard className="h-6 w-6" />
                                </div>
                                <h3 className="text-xl font-bold text-white mb-2">Start Learning</h3>
                                <p className="text-sm text-slate-400">Generate a complete, AI-structured curriculum for any topic.</p>
                            </div>
                            <CreatePathDialog trigger={
                                <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white shadow-lg shadow-purple-900/20 group-hover:shadow-purple-700/40 transition-all">
                                    Generate Course <ArrowRight className="ml-2 h-4 w-4" />
                                </Button>
                            } />
                        </div>
                    </div>

                    {/* 2. Quick Notes (Integrated Widget) */}
                    <div className="md:col-span-1 h-64 group relative animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200">
                        <div className="absolute -inset-0.5 bg-gradient-to-r from-sky-600 to-cyan-600 rounded-2xl opacity-50 group-hover:opacity-100 blur transition duration-500" />
                        <div className="relative h-full bg-slate-950/90 backdrop-blur-xl rounded-2xl border border-white/10 p-0 overflow-hidden">
                            <QuickNoteWidget /> {/* Reusing the widget logic directly */}
                        </div>
                    </div>

                    {/* 3. Mind Map Studio */}
                    <div className="md:col-span-1 h-64 group relative animate-in fade-in slide-in-from-bottom-8 duration-700 delay-300">
                        <div className="absolute -inset-0.5 bg-gradient-to-r from-emerald-600 to-green-600 rounded-2xl opacity-50 group-hover:opacity-100 blur transition duration-500" />
                        <div className="relative h-full bg-slate-950/90 backdrop-blur-xl rounded-2xl border border-white/10 p-6 flex flex-col justify-between">
                            <div>
                                <div className="h-12 w-12 bg-emerald-500/20 rounded-xl flex items-center justify-center mb-4 text-emerald-400 group-hover:scale-110 transition-transform">
                                    <BrainCircuit className="h-6 w-6" />
                                </div>
                                <h3 className="text-xl font-bold text-white mb-2">Mind Map Studio</h3>
                                <p className="text-sm text-slate-400">Brainstorm ideas visually with our infinite canvas node editor.</p>
                            </div>
                            <Dialog>
                                <DialogTrigger asChild>
                                    <Button variant="outline" className="w-full border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 hover:text-emerald-300 backdrop-blur-sm">
                                        Open Studio <Sparkles className="ml-2 h-4 w-4" />
                                    </Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-6xl h-[80vh] p-0 border-0 bg-slate-950 text-white overflow-hidden">
                                    <MindMapWidget />
                                </DialogContent>
                            </Dialog>
                        </div>
                    </div>

                    {/* 4. Setup Companion (New) */}
                    <div className="md:col-span-1 h-64 group relative animate-in fade-in slide-in-from-bottom-8 duration-700 delay-400">
                        <div className="absolute -inset-0.5 bg-gradient-to-r from-amber-600 to-orange-600 rounded-2xl opacity-50 group-hover:opacity-100 blur transition duration-500" />
                        <div className="relative h-full bg-slate-950/90 backdrop-blur-xl rounded-2xl border border-white/10 p-6 flex flex-col justify-between">
                            <div>
                                <div className="h-12 w-12 bg-amber-500/20 rounded-xl flex items-center justify-center mb-4 text-amber-400 group-hover:scale-110 transition-transform">
                                    <Sparkles className="h-6 w-6" />
                                </div>
                                <h3 className="text-xl font-bold text-white mb-2">Setup Assistant</h3>
                                <p className="text-sm text-slate-400">Generate API keys and configure your AI tutor step-by-step.</p>
                            </div>
                            <Button
                                variant="outline"
                                className="w-full border-amber-500/30 text-amber-400 hover:bg-amber-500/10 hover:text-amber-300 backdrop-blur-sm"
                                onClick={() => useAppStore.getState().openSetupCompanion('groq')}
                            >
                                Start Setup <ArrowRight className="ml-2 h-4 w-4" />
                            </Button>
                        </div>
                    </div>

                </div>

                {/* Footer Status */}
                <div className="absolute bottom-6 left-0 right-0 text-center animate-in fade-in duration-1000 delay-500">
                    <span className="text-[10px] font-mono text-slate-600 uppercase tracking-[0.2em] border border-slate-800 px-3 py-1 rounded-full bg-slate-950/50">
                        System Ready • Awaiting Input
                    </span>
                </div>

                {/* Still allow assistant even when empty */}
                <DashboardAssistant />
            </div>
        );
    }

    return (
        <div id="dashboard-container" className={`h-full overflow-y-auto p-4 md:p-8 pt-16 md:pt-12 scroll-smooth transition-colors duration-700 ease-in-out [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] ${getThemeClasses()}`}>
            <SEO title="Dashboard" />
            <div className={`mx-auto max-w-6xl ${getLayoutClasses()}`}>
                {/* Always render widgets in the configured order with stagger effect */}
                {layoutConfig.widgets.map((widgetType, index) => (
                    <div
                        key={widgetType}
                        className={`animate-in fade-in slide-in-from-bottom-8 duration-700 fill-mode-backwards ${getWidgetSpan(widgetType)}`}
                        style={{ animationDelay: `${index * 150}ms`, animationFillMode: 'both' }}
                    >
                        {renderWidget(widgetType)}
                    </div>
                ))}
            </div>
            <DashboardAssistant />
        </div>
    );
}
