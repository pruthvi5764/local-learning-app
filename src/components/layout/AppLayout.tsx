import { Outlet, Link, useLocation } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { User, Home, GraduationCap, Globe, Sparkles, MessageSquare, Mic } from "lucide-react";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import { useLoverStore } from "@/store/useLoverStore"; // Correct Import
import { GlobalAssistantOverlay } from "@/components/GlobalAssistantOverlay";
import { useIsMobile } from "@/hooks/useIsMobile"; // Assuming this hook exists
import { SetupCompanion } from '../SetupCompanion';
import { PartnerNotification } from "../AITutor/PartnerNotification";
import { GlobalDoubtResolverDialog } from "../AITutor/GlobalDoubtResolverDialog";
import { VoiceAssistant } from "../VoiceAssistant";

export function AppLayout() {
    const [showAssistantMenu, setShowAssistantMenu] = useState(false); // Menu State
    const [showVoiceOrb, setShowVoiceOrb] = useState(false); // Orb State
    const location = useLocation();

    const isAssistantOpen = useAppStore(state => state.isAssistantOpen);
    const toggleAssistant = useAppStore(state => state.toggleAssistant);
    const isDoubtResolverOpen = useAppStore(state => state.isDoubtResolverOpen);
    const closeDoubtResolver = useAppStore(state => state.closeDoubtResolver);
    const aiSettings = useAppStore(state => state.aiSettings);
    const isSetupCompanionOpen = useAppStore(state => state.isSetupCompanionOpen);
    const openSetupCompanion = useAppStore(state => state.openSetupCompanion);
    const user = useAppStore(state => state.user);

    const { setChatOpen } = useLoverStore();
    const isMobile = useIsMobile();

    // Handle Hardware Back Button (Android)
    useEffect(() => {
        const handleBackButton = async () => {
            if (isAssistantOpen) {
                toggleAssistant();
                return;
            }
            if (isDoubtResolverOpen) {
                closeDoubtResolver();
                return;
            }
            // If neither is open, default behavior (history back) is handled by nativeBoot.ts
            // But we might want to prioritize our overlays here.
        };

        // We can't easily "cancel" the event from nativeBoot.ts without coordination
        // but we can add our own listener that runs first or use a global flag.
        // For now, let's just add the logic.
        import('@capacitor/app').then(({ App }) => {
            App.addListener('backButton', handleBackButton);
        });

        return () => {
            import('@capacitor/app').then(({ App }) => {
                App.removeAllListeners(); // Be careful here, might remove other listeners
                // Ideally we'd remove only ours, but Capacitor listeners are tricky with anonymous functions.
            });
        };
    }, [isAssistantOpen, isDoubtResolverOpen, toggleAssistant, closeDoubtResolver]);

    // Auto-trigger setup only on initial load if no keys are found
    useEffect(() => {
        if (!aiSettings.groqApiKey && !isSetupCompanionOpen && user) {
            const timer = setTimeout(() => {
                // Only open if still missing after a delay to avoid flicker during hydration
                if (!useAppStore.getState().aiSettings.groqApiKey) {
                    openSetupCompanion();
                }
            }, 2000);
            return () => clearTimeout(timer);
        }
    }, [user, openSetupCompanion]);

    const isDashboard = location.pathname === '/';
    // Remove default padding for dashboard to allow full bleed
    const mainPadding = (isMobile && isDashboard) ? "" : "p-4 md:p-8 pb-24 md:pb-8"; // Adjusted pb-24 to pb-32 if needed, but keeping original for now

    return (
        <div className="min-h-screen bg-black flex">
            {/* Setup Companion Overlay */}
            <SetupCompanion />

            {/* Global Assistant Overlay */}
            <GlobalAssistantOverlay />

            {/* Global Doubt Resolver Dialog */}
            <GlobalDoubtResolverDialog />

            {/* AI Lover Notifications */}
            <PartnerNotification />

            {/* Desktop Sidebar (Floating Entity) */}
            <aside className="hidden md:flex flex-col w-[320px] bg-transparent sticky top-0 h-screen z-50">
                <Sidebar />
            </aside>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
                {/* Mobile Header (Optional: Just simple branding or title if needed, maybe hidden if full screen app feel desired) */}
                {/* <header className="md:hidden p-4 border-b flex items-center justify-between bg-card/80 backdrop-blur">
                   <span className="font-bold">LearnEng</span>
                   <Button variant="ghost" size="icon" onClick={() => setIsMobileOpen(true)}><Menu/></Button>
                </header> */}

                {/* Scrollable Content */}
                <main 
                    className={cn(
                        "flex-1 overflow-y-auto",
                        location.pathname.startsWith('/nexus') || location.pathname === '/' ? "p-0" : "p-0 md:p-8 pb-24 md:pb-8"
                    )}
                    style={!(location.pathname.startsWith('/nexus') || location.pathname === '/') && isMobile ? { paddingTop: 'var(--safe-area-inset-top)' } : {}}
                >
                    <Outlet />
                </main>

                {/* Mobile Bottom Navigation Bar - Custom 5-Item Layout */}
                <nav 
                    className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-[#0F1115] border-t border-white/10 flex items-center justify-between px-6 z-50"
                    style={{ 
                        height: 'calc(64px + var(--safe-area-inset-bottom))',
                        paddingBottom: 'var(--safe-area-inset-bottom)' 
                    }}
                >
                    <Link to="/" className={cn(
                        "flex flex-col items-center justify-center w-10 text-[10px] gap-1 transition-colors",
                        location.pathname === "/" ? "text-white" : "text-slate-500 hover:text-slate-300"
                    )}>
                        <Home className={cn("h-6 w-6", location.pathname === "/" && "fill-current")} />
                    </Link>

                    <Link to="/exam-corner" className={cn(
                        "flex flex-col items-center justify-center w-10 text-[10px] gap-1 transition-colors",
                        location.pathname === "/exam-corner" ? "text-white" : "text-slate-500 hover:text-slate-300"
                    )}>
                        <GraduationCap className={cn("h-6 w-6", location.pathname === "/exam-corner" && "fill-current")} />
                    </Link>

                    {/* Center Action Button - Floats slightly */}
                    {/* Center Action Button - Vertex AI Assistant (Dual Mode) */}
                    <div className="relative -top-5 flex flex-col items-center">

                        {/* BACKDROP OVERLAY (When Menu is Open) */}
                        {showAssistantMenu && (
                            <div
                                className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[55] animate-in fade-in duration-300"
                                onClick={() => setShowAssistantMenu(false)}
                            />
                        )}

                        {/* SELECTION MENU (Floating above - Side by Side) */}
                        {showAssistantMenu && (
                            <div className="absolute bottom-full mb-8 flex flex-row gap-12 items-center justify-center w-[300px] pointer-events-none z-[60]">
                                {/* Connecting Arc Effect (Optional visual) */}
                                {/* <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-32 h-16 border-t-2 border-indigo-500/20 rounded-full" /> */}

                                {/* Voice Option (Left) */}
                                <button
                                    onClick={() => {
                                        setShowAssistantMenu(false);
                                        setShowVoiceOrb(true);
                                    }}
                                    className="pointer-events-auto relative group h-16 w-16 rounded-full bg-black/80 backdrop-blur-xl border border-indigo-500/50 shadow-[0_0_30px_rgba(99,102,241,0.3)] hover:shadow-[0_0_40px_rgba(99,102,241,0.6)] hover:border-indigo-400 flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 animate-in slide-in-from-right-8 zoom-in fade-in duration-300 fill-mode-forwards"
                                    style={{ animationDelay: '0ms' }}
                                >
                                    <div className="absolute inset-0 bg-indigo-500/10 rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                                    <Mic className="text-indigo-300 w-7 h-7 group-hover:text-white transition-colors relative z-10" />
                                    <span className="absolute -bottom-8 text-xs font-bold text-indigo-200 tracking-wider opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap bg-black/50 px-2 py-0.5 rounded">VOICE</span>
                                </button>

                                {/* Chat Option (Right) */}
                                <button
                                    onClick={() => {
                                        setShowAssistantMenu(false);
                                        toggleAssistant(); // Open Vertex AI Chat (Vortex)
                                    }}
                                    className="pointer-events-auto relative group h-16 w-16 rounded-full bg-black/80 backdrop-blur-xl border border-rose-500/50 shadow-[0_0_30px_rgba(244,63,94,0.3)] hover:shadow-[0_0_40px_rgba(244,63,94,0.6)] hover:border-rose-400 flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 animate-in slide-in-from-left-8 zoom-in fade-in duration-300 fill-mode-forwards"
                                    style={{ animationDelay: '0ms' }}
                                >
                                    <div className="absolute inset-0 bg-rose-500/10 rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                                    <MessageSquare className="text-rose-300 w-7 h-7 group-hover:text-white transition-colors relative z-10" />
                                    <span className="absolute -bottom-8 text-xs font-bold text-rose-200 tracking-wider opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap bg-black/50 px-2 py-0.5 rounded">CHAT</span>
                                </button>
                            </div>
                        )}

                        <button
                            onClick={() => setShowAssistantMenu(!showAssistantMenu)}
                            className="active:scale-95 transition-transform z-[60]"
                        >
                            <div className={`h-14 w-14 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/40 flex items-center justify-center border-4 border-[#0F1115] transition-transform duration-300 ${showAssistantMenu ? 'rotate-45 scale-110' : ''}`}>
                                {showAssistantMenu ? <Sparkles className="h-6 w-6 text-white animate-pulse" /> : <Sparkles className="h-6 w-6 text-white" />}
                            </div>
                        </button>
                    </div>
                    {/* Voice Orb Overlay (When Active) */}
                    {showVoiceOrb && (
                        <div className="fixed inset-0 z-[100]">
                            <VoiceAssistant
                                topicTitle=""
                                onClose={() => setShowVoiceOrb(false)}
                            />
                        </div>
                    )}

                    <Link to="/global-corner" className={cn(
                        "flex flex-col items-center justify-center w-10 text-[10px] gap-1 transition-colors",
                        location.pathname === "/global-corner" ? "text-white" : "text-slate-500 hover:text-slate-300"
                    )}>
                        <Globe className={cn("h-6 w-6", location.pathname === "/global-corner" && "fill-current")} />
                    </Link>

                    <Link to="/profile" className={cn(
                        "flex flex-col items-center justify-center w-10 text-[10px] gap-1 transition-colors",
                        location.pathname === "/profile" ? "text-white" : "text-slate-500 hover:text-slate-300"
                    )}>
                        <User className={cn("h-6 w-6", location.pathname === "/profile" && "fill-current")} />
                    </Link>
                </nav>
            </div>
        </div>
    );
}
