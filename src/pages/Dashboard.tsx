import { useAppStore, type WidgetType } from "@/store/useAppStore";
import { CreatePathDialog } from "@/components/CreatePathDialog";
import { Code, Atom, Layout } from "lucide-react";
import { WelcomeWidget, ActionsWidget, CoursesWidget, DailyGoalWidget, BadgesWidget } from "@/components/DashboardWidgets";
import { DashboardAssistant } from "@/components/DashboardAssistant";

export default function Dashboard() {
    const { categories, layoutConfig } = useAppStore();

    // Map widget strings to components
    const renderWidget = (type: WidgetType) => {
        switch (type) {
            case 'welcome': return <WelcomeWidget key="welcome" />;
            case 'actions': return <ActionsWidget key="actions" />;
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
                return "grid gap-2 grid-cols-1 md:grid-cols-2 lg:grid-cols-4";
            case 'grid':
            default:
                return "space-y-8";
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
                return "";
        }
    };

    if (categories.length === 0) {
        return (
            <div className="h-full overflow-y-auto w-full p-4 md:p-8 pt-16 md:pt-8 flex flex-col items-center justify-center text-center space-y-8 animate-in fade-in zoom-in duration-500">
                <div className="space-y-4 max-w-lg">
                    <h1 className="text-4xl font-bold tracking-tight">Start Your Learning Journey</h1>
                    <p className="text-muted-foreground text-lg">
                        You don't have any learning paths yet. Tell our AI what you want to learn, and we'll build a custom roadmap for you.
                    </p>
                </div>
                <CreatePathDialog />

                <div className="grid grid-cols-3 gap-4 mt-12 opacity-50">
                    <div className="p-4 border rounded-lg bg-card/50">
                        <Code className="h-8 w-8 mx-auto mb-2 text-primary" />
                        <span className="text-xs">Programming</span>
                    </div>
                    <div className="p-4 border rounded-lg bg-card/50">
                        <Atom className="h-8 w-8 mx-auto mb-2 text-primary" />
                        <span className="text-xs">Science</span>
                    </div>
                    <div className="p-4 border rounded-lg bg-card/50">
                        <Layout className="h-8 w-8 mx-auto mb-2 text-primary" />
                        <span className="text-xs">Design</span>
                    </div>
                </div>
                {/* Still allow assistant even when empty */}
                <DashboardAssistant />
            </div>
        );
    }

    return (
        <div id="dashboard-container" className={`h-full overflow-y-auto p-4 md:p-8 pt-16 md:pt-12 scroll-smooth transition-colors duration-700 ease-in-out [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] ${getThemeClasses()}`}>
            <div className={`mx-auto max-w-6xl ${getLayoutClasses()}`}>
                {/* Always render widgets in the configured order with stagger effect */}
                {layoutConfig.widgets.map((widgetType, index) => (
                    <div
                        key={widgetType}
                        className="animate-in fade-in slide-in-from-bottom-8 duration-700 fill-mode-backwards"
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
