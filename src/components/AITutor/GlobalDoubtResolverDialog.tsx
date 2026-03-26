
import { DoubtResolver } from "./DoubtResolver";
import { useAppStore } from "@/store/useAppStore";
import { useLoverStore } from "@/store/useLoverStore";
import { X, HelpCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

export function GlobalDoubtResolverDialog() {
    const { isDoubtResolverOpen, closeDoubtResolver } = useAppStore();
    const { lover } = useLoverStore();
    const [isVisible, setIsVisible] = useState(false);

    // Handle animation timing
    useEffect(() => {
        if (isDoubtResolverOpen) {
            setIsVisible(true);
        } else {
            const timer = setTimeout(() => setIsVisible(false), 500); // Wait for exit animation
            return () => clearTimeout(timer);
        }
    }, [isDoubtResolverOpen]);

    if (!isVisible) return null;

    return createPortal(
        <div className={`fixed inset-0 z-[100] flex items-center justify-center p-4 pointer-events-none`}>

            {/* Backdrop with Blur */}
            <div
                className={`absolute inset-0 bg-black/70 backdrop-blur-md transition-opacity duration-500 pointer-events-auto
                ${isDoubtResolverOpen ? 'opacity-100' : 'opacity-0'}`}
                onClick={closeDoubtResolver}
            />

            {/* Container */}
            <div className={`
                relative w-full max-w-3xl max-h-[90vh] 
                bg-slate-900 border border-purple-500/30 
                rounded-2xl shadow-2xl shadow-purple-500/20 overflow-hidden
                transform transition-all duration-500 ease-out pointer-events-auto
                flex flex-col
                ${isDoubtResolverOpen ? 'translate-y-0 opacity-100 scale-100' : 'translate-y-8 opacity-0 scale-95'}
            `}>

                {/* Decorative Top Bar */}
                <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-purple-500 to-transparent opacity-50" />

                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-purple-500/10 bg-gradient-to-b from-purple-500/5 to-transparent">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-purple-500/20">
                            <HelpCircle className="h-5 w-5 text-purple-400" />
                        </div>
                        <span className="font-bold text-white tracking-wide">Doubt Resolver</span>
                    </div>
                    <button
                        onClick={closeDoubtResolver}
                        className="p-2 rounded-full hover:bg-white/5 active:bg-white/10 transition-colors text-slate-400 hover:text-white"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {/* We pass a context here, maybe derived from current page url? For now generalized. */}
                    <DoubtResolver
                        context={{
                            examId: 'global',
                            recentConcepts: [],
                            strugglingAreas: [],
                            studentLevel: 'intermediate',
                            currentTopic: 'General Doubt',
                            companionContext: lover ? `${lover.name} (Stage: ${lover.stage}, Mood: ${lover.mood})` : undefined
                        }}
                        onResolved={() => {
                            // Optional: Close on resolve? Or let user close.
                            // keeping open allows follow up
                        }}
                    />
                </div>
            </div>
        </div>,
        document.body
    );
}
