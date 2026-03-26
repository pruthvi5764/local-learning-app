import { useState } from "react";
import { Button } from "@/components/ui/button";
import { VoiceAssistant } from "./VoiceAssistant";
import { useLoverStore } from "@/store/useLoverStore";
import { MessageSquare, Mic } from "lucide-react";

export function DashboardAssistant() {
    // UI State
    const [mode, setMode] = useState<'idle' | 'selecting' | 'voice'>('idle');
    const { setChatOpen } = useLoverStore();

    // If Voice Mode is active, render the full screen Orb Overlay
    if (mode === 'voice') {
        return (
            <VoiceAssistant
                topicTitle="General Knowledge"
                onClose={() => setMode('idle')}
            />
        );
    }

    return (
        <div className="fixed bottom-24 right-6 md:bottom-8 md:right-8 z-50 flex flex-col items-end items-center gap-4">

            {/* SELECTION MENU (Visible when 'selecting') */}
            {mode === 'selecting' && (
                <div className="flex flex-col gap-3 mb-4 animate-in fade-in slide-in-from-bottom-4">
                    {/* Voice Option */}
                    <Button
                        onClick={() => setMode('voice')}
                        className="h-12 w-12 rounded-full bg-indigo-600 hover:bg-indigo-500 border border-indigo-400 shadow-lg shadow-indigo-500/30 flex items-center justify-center transition-all hover:scale-110"
                        title="Voice Mode"
                    >
                        <Mic className="text-white w-5 h-5" />
                    </Button>

                    {/* Chat Option */}
                    <Button
                        onClick={() => {
                            setChatOpen(true);
                            setMode('idle');
                        }}
                        className="h-12 w-12 rounded-full bg-rose-600 hover:bg-rose-500 border border-rose-400 shadow-lg shadow-rose-500/30 flex items-center justify-center transition-all hover:scale-110"
                        title="Chat Mode"
                    >
                        <MessageSquare className="text-white w-5 h-5" />
                    </Button>
                </div>
            )}

            {/* Minimized "Black Hole" Trigger Button */}
            <div className="relative group w-16 h-16 md:w-20 md:h-20 transition-all duration-300 hover:scale-105 active:scale-95">
                {/* Radiation / Event Horizon Effect (Hover) */}
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full w-24 h-24 bg-indigo-500/20 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 animate-pulse" />

                {/* Accretion Disk */}
                <div className="absolute inset-0 rounded-full border border-white/10 animate-[spin_10s_linear_infinite] group-hover:border-indigo-400/30" />

                {/* Main Orb Button */}
                <Button
                    onClick={() => setMode(mode === 'selecting' ? 'idle' : 'selecting')}
                    className="w-full h-full rounded-full bg-black border-2 border-indigo-500/30 overflow-hidden relative p-0 hover:border-indigo-400/50 transition-colors shadow-2xl"
                >
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-black via-slate-950 to-indigo-950/40" />

                    {/* Core */}
                    <div className="absolute inset-[25%] rounded-full bg-black border border-white/10 shadow-[0_0_15px_rgba(99,102,241,0.3)] group-hover:shadow-[0_0_25px_rgba(99,102,241,0.6)] transition-all" />

                    {/* Inner Ring */}
                    <div className="absolute inset-[15%] rounded-full border-t border-indigo-500/40 rotate-45 animate-[spin_3s_linear_infinite]" />

                    {/* Singularity */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full shadow-[0_0_20px_white] animate-pulse" />
                </Button>
            </div>
        </div>
    );
}
