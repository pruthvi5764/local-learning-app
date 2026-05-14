import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import {
    Book,
    Zap,
    Brain,
    LayoutDashboard,
    Users,
    GraduationCap,
    Phone,
    Mail,
    Instagram,
    ArrowLeft
} from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Documentation() {
    const navigate = useNavigate();

    const sections = [
        {
            title: "Getting Started",
            icon: Book,
            content: "Welcome to your AI Learning Platform. To begin, navigate to the Dashboard and use the 'Create New Roadmap' tool to generate a personalized learning path for any topic."
        },
        {
            title: "AI Tools Overview",
            icon: Zap,
            content: "Explore our suite of AI-powered tools: 'Quick Notes' for instant summaries, 'Mind Map' for visual knowledge graphs, and 'Canvas' for infinite whiteboard brainstorming."
        },
        {
            title: "Community & Squads",
            icon: Users,
            content: "Join or create 'Squads' to collaborate with peers. Share resources, chat in real-time, and track group progress on shared objectives."
        },
        {
            title: "Exam Corner",
            icon: GraduationCap,
            content: "Test your knowledge with AI-generated quizzes. Track your performance and identify areas for improvement in the dedicated Exam Corner."
        },
        {
            title: "Dashboard Navigation",
            icon: LayoutDashboard,
            content: "Your central hub. Customise widgets, view your 'Satisfaction Rate', and track daily activity. The sidebar creates a seamless navigation experience across all modules."
        }
    ];

    return (
        <div 
            className="flex flex-col h-full bg-[#060b26] text-white px-6 md:px-12 font-sans relative overflow-hidden"
            style={{ paddingTop: 'calc(1.5rem + var(--safe-area-inset-top))' }}
        >
            {/* Ambient Background */}
            <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-purple-600/10 rounded-full blur-[100px] pointer-events-none" />

            {/* Header */}
            <div className="relative z-10 mb-12 flex flex-col items-start gap-4">
                <Button
                    variant="ghost"
                    onClick={() => navigate('/')}
                    className="pl-0 text-indigo-300 hover:text-white hover:bg-transparent transition-colors group"
                >
                    <ArrowLeft className="mr-2 h-4 w-4 group-hover:-translate-x-1 transition-transform" />
                    Back to Dashboard
                </Button>
                <div>
                    <h1 className="text-4xl md:text-5xl font-bold font-outfit mb-2 bg-gradient-to-r from-white via-indigo-100 to-indigo-200 bg-clip-text text-transparent">
                        Platform Documentation
                    </h1>
                    <p className="text-slate-400 text-lg max-w-2xl">
                        Master your learning environment with our comprehensive guide to features and tools.
                    </p>
                </div>
            </div>

            <ScrollArea className="flex-1 -mx-6 px-6 relative z-10 custom-scrollbar">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-24">
                    {/* Feature Cards */}
                    {sections.map((section, idx) => (
                        <div
                            key={idx}
                            className="group p-6 rounded-[24px] bg-[#0c1025] border border-white/5 hover:border-indigo-500/30 transition-all duration-300 hover:shadow-2xl hover:shadow-indigo-500/10"
                        >
                            <div className="h-12 w-12 rounded-2xl bg-[#1a1f37] flex items-center justify-center mb-6 group-hover:bg-indigo-600 transition-colors duration-300">
                                <section.icon className="h-6 w-6 text-indigo-400 group-hover:text-white transition-colors" />
                            </div>
                            <h3 className="text-xl font-bold font-outfit mb-3 text-white">
                                {section.title}
                            </h3>
                            <p className="text-slate-400 leading-relaxed text-sm">
                                {section.content}
                            </p>
                        </div>
                    ))}

                    {/* Check Docs Card */}
                    <div className="p-6 rounded-[24px] bg-gradient-to-br from-indigo-900/50 to-purple-900/50 border border-indigo-500/20 col-span-1 md:col-span-2 lg:col-span-1 flex flex-col justify-center relative overflow-hidden">
                        <div className="absolute inset-0 bg-indigo-600/10 blur-xl" />
                        <div className="relative z-10">
                            <h3 className="text-xl font-bold font-outfit mb-2 text-white flex items-center gap-2">
                                <Brain className="h-5 w-5 text-indigo-300" />
                                Pro Tip
                            </h3>
                            <p className="text-indigo-200 text-sm">
                                Use the <strong>Global Assistant</strong> (Cmd+K) from anywhere to instantly create new paths or ask questions about your coursework.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Contact Section */}
                <div className="mt-8 mb-24 border-t border-white/5 pt-12">
                    <h2 className="text-2xl font-bold font-outfit mb-8 text-white">Contact Support</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="flex items-center gap-4 p-4 rounded-xl bg-[#0c1025] border border-white/5">
                            <div className="h-10 w-10 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                                <Phone className="h-5 w-5" />
                            </div>
                            <div>
                                <div className="text-xs text-slate-500 uppercase tracking-wider font-bold">Phone</div>
                                <div className="text-white font-medium">9353489736</div>
                            </div>
                        </div>

                        <div className="flex items-center gap-4 p-4 rounded-xl bg-[#0c1025] border border-white/5">
                            <div className="h-10 w-10 rounded-full bg-pink-500/10 flex items-center justify-center text-pink-400">
                                <Mail className="h-5 w-5" />
                            </div>
                            <div>
                                <div className="text-xs text-slate-500 uppercase tracking-wider font-bold">Email</div>
                                <div className="text-white font-medium text-sm">pruthvirajsajjan57@gmail.com</div>
                            </div>
                        </div>

                        <div className="flex items-center gap-4 p-4 rounded-xl bg-[#0c1025] border border-white/5">
                            <div className="h-10 w-10 rounded-full bg-orange-500/10 flex items-center justify-center text-orange-400">
                                <Instagram className="h-5 w-5" />
                            </div>
                            <div>
                                <div className="text-xs text-slate-500 uppercase tracking-wider font-bold">Instagram</div>
                                <div className="text-white font-medium">pruth.r_5764</div>
                            </div>
                        </div>
                    </div>
                </div>
            </ScrollArea>
        </div>
    );
}
