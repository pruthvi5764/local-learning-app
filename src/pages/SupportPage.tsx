import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Phone, Mail, Instagram, MessageSquare, Send, ArrowLeft, Cpu, ShieldCheck, Zap, Activity } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAppStore } from "@/store/useAppStore";

export default function SupportPage() {
    const navigate = useNavigate();
    const { aiSettings, userProgress, addFeedback } = useAppStore();
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Diagnostics Data
    const activeProvider = aiSettings.provider ? (aiSettings.provider.charAt(0).toUpperCase() + aiSettings.provider.slice(1)) : "Unknown";
    const activeModel = aiSettings.model || "Default Model";

    // Check if *any* relevant key is present
    const hasKey = !!(
        (aiSettings.provider === 'openai' && (aiSettings.openaiApiKey || aiSettings.apiKey)) ||
        (aiSettings.provider === 'groq' && aiSettings.groqApiKey) ||
        (aiSettings.provider === 'gemini' && aiSettings.apiKey)
    );
    const userLevel = userProgress.level;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        console.log("Submit clicked - starting local submission");
        setIsSubmitting(true);

        try {
            const formErrors = [];
            const form = e.target as any;

            const submission = {
                id: `feedback-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                name: form.elements[0]?.value || "Anonymous",
                email: form.elements[1]?.value || "no-email",
                category: form.elements[2]?.value || 'general',
                message: form.elements[3]?.value || "",
                diagnostics: {
                    provider: activeProvider,
                    model: activeModel,
                    level: userLevel,
                    hasKey: hasKey
                },
                status: 'open' as const,
                timestamp: Date.now()
            };

            console.log("Prepared submission object:", submission);

            // Use the passed action from store
            addFeedback(submission);
            console.log("ACTION DISPATCHED: addFeedback");

            alert("Feedback saved locally! Redirecting to Admin Dashboard.");
            setIsSubmitting(false);
            navigate('/admin');

        } catch (error) {
            console.error("CRITICAL ERROR in handleSubmit:", error);
            alert("Error submitting form: " + (error as any).message);
            setIsSubmitting(false);
        }
    };

    return (
        <div 
            className="flex flex-col h-full bg-[#060b26] text-white p-6 md:p-12 font-sans relative overflow-hidden"
            style={{ paddingTop: 'calc(1.5rem + var(--safe-area-inset-top))' }}
        >
            {/* Ambient Background */}
            <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none" />
            <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-purple-600/10 rounded-full blur-[100px] pointer-events-none" />

            {/* Header */}
            <div className="relative z-10 mb-8 flex flex-col items-start gap-4">
                <Button
                    variant="ghost"
                    onClick={() => navigate('/')}
                    className="pl-0 text-indigo-300 hover:text-white hover:bg-transparent transition-colors group"
                >
                    <ArrowLeft className="mr-2 h-4 w-4 group-hover:-translate-x-1 transition-transform" />
                    Back to Dashboard
                </Button>
                <div>
                    <h1 className="text-4xl font-bold font-outfit mb-2 text-white">
                        Support & Diagnostics
                    </h1>
                    <p className="text-slate-400 text-lg">
                        System-aware support to resolve your issues faster.
                    </p>
                </div>
            </div>

            <ScrollArea className="flex-1 -mx-6 px-6 relative z-10 custom-scrollbar">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 pb-24">

                    {/* Feedback Form Section */}
                    <div className="space-y-6">
                        <div className="p-6 rounded-[24px] bg-[#0c1025] border border-white/5 shadow-xl relative overflow-hidden">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="h-10 w-10 rounded-xl bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                                    <MessageSquare className="h-5 w-5" />
                                </div>
                                <h2 className="text-xl font-bold font-outfit">Submit Feedback</h2>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-1">Name</label>
                                        <Input
                                            placeholder="Your Name"
                                            className="bg-[#1a1f37] border-white/5 focus:border-indigo-500 rounded-xl py-6 text-white placeholder:text-slate-600"
                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-1">Email</label>
                                        <Input
                                            type="email"
                                            placeholder="name@example.com"
                                            className="bg-[#1a1f37] border-white/5 focus:border-indigo-500 rounded-xl py-6 text-white placeholder:text-slate-600"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-1">Issue Category</label>
                                    <Select>
                                        <SelectTrigger className="bg-[#1a1f37] border-white/5 focus:border-indigo-500 rounded-xl py-6 text-white">
                                            <SelectValue placeholder="Select component..." />
                                        </SelectTrigger>
                                        <SelectContent className="bg-[#1a1f37] border-indigo-500/20 text-white">
                                            <SelectItem value="course_gen">AI Course Generation</SelectItem>
                                            <SelectItem value="mindmap">Mind Map & Visuals</SelectItem>
                                            <SelectItem value="quiz">Exam & Quizzes</SelectItem>
                                            <SelectItem value="tutor">AI Tutor (Chat)</SelectItem>
                                            <SelectItem value="bug">General Bug</SelectItem>
                                            <SelectItem value="feature">Feature Request</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-1">Message</label>
                                    <Textarea
                                        placeholder="Describe the issue. System diagnostics will be automatically attached."
                                        className="min-h-[150px] bg-[#1a1f37] border-white/5 focus:border-indigo-500 rounded-xl p-4 text-white placeholder:text-slate-600 resize-none"
                                        required
                                    />
                                </div>

                                <Button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-6 rounded-xl transition-all shadow-lg shadow-indigo-500/25 mt-2"
                                >
                                    {isSubmitting ? "Sending..." : (
                                        <span className="flex items-center gap-2">
                                            Send with Diagnostics <Send className="h-4 w-4" />
                                        </span>
                                    )}
                                </Button>
                            </form>
                        </div>
                    </div>

                    {/* Right Column: Diagnostics & Contact */}
                    <div className="space-y-6">

                        {/* System Status Card */}
                        <div className="p-6 rounded-[24px] bg-[#0c1025] border border-white/5 shadow-inner">
                            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <Activity className="h-4 w-4 text-emerald-400" /> System Diagnostics
                            </h3>

                            <div className="space-y-3">
                                {/* Provider */}
                                <div className="flex items-center justify-between p-3 rounded-xl bg-[#1a1f37] border border-white/5">
                                    <div className="flex items-center gap-3">
                                        <div className="h-8 w-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
                                            <Cpu className="h-4 w-4 text-blue-400" />
                                        </div>
                                        <div>
                                            <div className="text-xs text-slate-400">AI Engine</div>
                                            <div className="text-sm font-bold text-white">{activeProvider}</div>
                                        </div>
                                    </div>
                                    <div className={`h-2 w-2 rounded-full ${hasKey ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]' : 'bg-red-500'}`} title={hasKey ? "API Key Present" : "API Key Missing"} />
                                </div>

                                {/* Model */}
                                <div className="flex items-center justify-between p-3 rounded-xl bg-[#1a1f37] border border-white/5">
                                    <div className="flex items-center gap-3">
                                        <div className="h-8 w-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
                                            <Zap className="h-4 w-4 text-purple-400" />
                                        </div>
                                        <div>
                                            <div className="text-xs text-slate-400">Active Model</div>
                                            <div className="text-sm font-bold text-white truncate max-w-[150px]">{activeModel}</div>
                                        </div>
                                    </div>
                                </div>

                                {/* User Level */}
                                <div className="flex items-center justify-between p-3 rounded-xl bg-[#1a1f37] border border-white/5">
                                    <div className="flex items-center gap-3">
                                        <div className="h-8 w-8 rounded-lg bg-orange-500/20 flex items-center justify-center">
                                            <ShieldCheck className="h-4 w-4 text-orange-400" />
                                        </div>
                                        <div>
                                            <div className="text-xs text-slate-400">User Context</div>
                                            <div className="text-sm font-bold text-white">Level {userLevel} Architect</div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-4 p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-300">
                                <span className="font-bold">Note:</span> This data is automatically attached to your feedback to help us debug faster.
                            </div>
                        </div>


                        {/* Direct Contact (Re-added as per layout balance) */}
                        <div className="p-6 rounded-[24px] bg-gradient-to-br from-indigo-900/40 to-purple-900/40 border border-indigo-500/20">
                            <h2 className="text-xl font-bold font-outfit mb-6">Direct Support</h2>

                            <div className="space-y-4">
                                {/* Phone */}
                                <a href="tel:9353489736" className="flex items-center gap-4 p-4 rounded-xl bg-[#060b26]/50 border border-white/5 hover:bg-indigo-500/10 transition-colors group">
                                    <div className="h-12 w-12 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-400 group-hover:bg-indigo-500 group-hover:text-white transition-all">
                                        <Phone className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <div className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-1">Phone</div>
                                        <div className="text-lg text-white font-bold">9353489736</div>
                                    </div>
                                </a>

                                {/* Email */}
                                <a href="mailto:pruthvirajsajjan57@gmail.com" className="flex items-center gap-4 p-4 rounded-xl bg-[#060b26]/50 border border-white/5 hover:bg-pink-500/10 transition-colors group">
                                    <div className="h-12 w-12 rounded-full bg-pink-500/10 flex items-center justify-center text-pink-400 group-hover:bg-pink-500 group-hover:text-white transition-all">
                                        <Mail className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <div className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-1">Email</div>
                                        <div className="text-lg text-white font-bold break-all">pruthvirajsajjan57@gmail.com</div>
                                    </div>
                                </a>

                                {/* Instagram */}
                                <a href="https://instagram.com/pruth.r_5764" target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 p-4 rounded-xl bg-[#060b26]/50 border border-white/5 hover:bg-orange-500/10 transition-colors group">
                                    <div className="h-12 w-12 rounded-full bg-orange-500/10 flex items-center justify-center text-orange-400 group-hover:bg-orange-500 group-hover:text-white transition-all">
                                        <Instagram className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <div className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-1">Instagram</div>
                                        <div className="text-lg text-white font-bold">pruth.r_5764</div>
                                    </div>
                                </a>
                            </div>
                        </div>

                    </div>
                </div>
            </ScrollArea>
        </div>
    );
}
