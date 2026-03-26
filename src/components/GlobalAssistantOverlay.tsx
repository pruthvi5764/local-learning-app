
import { VortexChat } from "./VortexChat";
import { useAppStore } from "@/store/useAppStore";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

export function GlobalAssistantOverlay() {
    const { isAssistantOpen, toggleAssistant } = useAppStore();
    const [isVisible, setIsVisible] = useState(false);

    // Handle animation timing
    useEffect(() => {
        if (isAssistantOpen) {
            setIsVisible(true);
        } else {
            const timer = setTimeout(() => setIsVisible(false), 500); // Wait for exit animation
            return () => clearTimeout(timer);
        }
    }, [isAssistantOpen]);

    if (!isVisible) return null;

    return createPortal(
        <div className={`fixed inset-0 z-[100] flex items-end md:items-center justify-center pointer-events-none`}>

            {/* Backdrop with Blur */}
            <div
                className={`absolute inset-0 bg-black/60 backdrop-blur-md transition-opacity duration-500 pointer-events-auto
                ${isAssistantOpen ? 'opacity-100' : 'opacity-0'}`}
                onClick={toggleAssistant}
            />

            {/* Futuristic Container - Full Page */}
            <div className={`
                relative w-full h-full
                bg-black/60 backdrop-blur-xl 
                overflow-hidden
                transform transition-all duration-500 ease-out pointer-events-auto
                flex flex-col
                ${isAssistantOpen ? 'translate-y-0 opacity-100 scale-100' : 'translate-y-10 opacity-0 scale-95'}
            `}>

                {/* Decorative Top Bar */}
                <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-indigo-500 to-transparent opacity-50" />
                <div className="absolute top-0 inset-x-0 flex justify-center -mt-px">
                    <div className="w-24 h-1 bg-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.8)] rounded-full" />
                </div>

                {/* Content */}
                <div className="flex-1 overflow-hidden relative">
                    <VortexChat onClose={toggleAssistant} />
                </div>
            </div>
        </div>,
        document.body
    );
}
