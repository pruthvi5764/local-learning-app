
import { motion, useAnimation } from "framer-motion";
import { useEffect, useState, useRef } from "react";
import { cn } from "@/lib/utils";

interface LiveAvatarProps {
    src?: string;
    alt: string;
    isSpeaking: boolean;
    mood: string; // 'happy', 'sad', 'angry' etc
    isFocusing?: boolean; // NEW: Focus Mode
    initial?: string; // NEW: Initial for fallback
    className?: string;
}

export function LiveAvatar({ src, alt, isSpeaking, mood, isFocusing = false, initial, className }: LiveAvatarProps) {
    // Refs for gaze tracking
    const containerRef = useRef<HTMLDivElement>(null);
    const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

    // Blink State
    const [isBlinking, setIsBlinking] = useState(false);
    const [imageError, setImageError] = useState(false);

    // Gaze Effect
    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (!containerRef.current) return;

            // Calculate relative position (-1 to 1)
            const { left, top, width, height } = containerRef.current.getBoundingClientRect();
            const centerX = left + width / 2;
            const centerY = top + height / 2;

            // Damping factor (0.1 means subtle movement)
            const x = (e.clientX - centerX) / (window.innerWidth / 2) * 10;
            const y = (e.clientY - centerY) / (window.innerHeight / 2) * 10;

            setMousePos({ x, y });
        };

        window.addEventListener('mousemove', handleMouseMove);
        return () => window.removeEventListener('mousemove', handleMouseMove);
    }, []);

    // Random Blink Engine
    useEffect(() => {
        const blinkLoop = () => {
            setIsBlinking(true);
            setTimeout(() => setIsBlinking(false), 200); // 150ms blink duration

            // Next blink in 2s to 6s
            const nextBlink = Math.random() * 4000 + 2000;
            setTimeout(blinkLoop, nextBlink);
        };

        const timer = setTimeout(blinkLoop, 3000);
        return () => clearTimeout(timer);
    }, []);

    const moodColor = {
        'happy': 'from-pink-500/20 to-purple-500/20',
        'angry': 'from-red-500/20 to-orange-500/20',
        'sad': 'from-blue-500/20 to-cyan-500/20',
        'calm': 'from-indigo-500/20 to-violet-500/20',
    }[mood] || 'from-indigo-500/20 to-violet-500/20';

    return (
        <div ref={containerRef} className={cn("relative w-full h-full", className)}>

            {/* Breathing & Tracking Wrapper */}
            <motion.div
                animate={{
                    y: isSpeaking ? [0, -2, 0] : [0, -3, 0], // Faster hop when speaking
                    x: mousePos.x,
                    // y: mousePos.y + (breathing) // Combine? Framer handles array keyframes separate from x/y value
                }}
                transition={{
                    y: {
                        duration: isSpeaking ? 0.3 : 4, // Fast bounce vs slow breath
                        repeat: Infinity,
                        ease: "easeInOut"
                    },
                    x: { type: "spring", stiffness: 100, damping: 20 }
                }}
                style={{ y: mousePos.y }} // Apply direct mouse Y offset, let animate handle breathing
                className="w-full h-full rounded-full overflow-hidden bg-black"
            >
                {/* The Image */}
                {src && !imageError ? (
                    <img
                        src={src}
                        alt={alt}
                        onError={() => setImageError(true)}
                        className={cn(
                            "w-full h-full object-cover transition-transform duration-500",
                            isSpeaking && "scale-105" // Subtle zoom when talking
                        )}
                    />
                ) : (
                    <div className="w-full h-full bg-black flex items-center justify-center border-none">
                        {initial && (
                            <span className="text-white font-black text-xl uppercase tracking-tighter">
                                {initial[0]}
                            </span>
                        )}
                    </div>
                )}

                {/* Eyelid Overlay (Blinking) */}
                <motion.div
                    className="absolute inset-x-0 top-0 bg-[#030712]"
                    initial={{ height: "0%" }}
                    animate={{ height: isBlinking ? "50%" : "0%" }} // Top lid
                    transition={{ duration: 0.1 }}
                />
                <motion.div
                    className="absolute inset-x-0 bottom-0 bg-[#030712]"
                    initial={{ height: "0%" }}
                    animate={{ height: isBlinking ? "50%" : "0%" }} // Bottom lid
                    transition={{ duration: 0.1 }}
                />

                {/* FOCUS MODE: Virtual Glasses Overlay */}
                {isFocusing && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{
                            opacity: 1,
                            y: [0, -2, 0] // Gentle bobbing sync with breath
                        }}
                        transition={{
                            opacity: { duration: 0.5 },
                            y: { duration: 4, repeat: Infinity, ease: "easeInOut" } // Match breath cycle
                        }}
                        exit={{ opacity: 0, y: -20 }}
                        className="absolute inset-x-0 top-[30%] flex justify-center pointer-events-none"
                    >
                        {/* CSS-only minimal glasses or SVG */}
                        <div className="w-[70%] h-8 border-2 border-indigo-400/80 rounded-full flex items-center justify-center bg-indigo-500/10 backdrop-blur-[1px] shadow-[0_4px_10px_rgba(99,102,241,0.3)]">
                            <div className="w-4 h-1 bg-indigo-400/50 rounded-full" /> {/* Bridge */}
                        </div>
                    </motion.div>
                )}
            </motion.div>

            {/* Speaking Aura - Refined Vision UI Glow */}
            {isSpeaking && (
                <motion.div
                    className={cn(
                        "absolute inset-0 rounded-full bg-gradient-to-tr opacity-20 blur-xl -z-10",
                        moodColor
                    )}
                    animate={{
                        scale: [1, 1.15, 1],
                        opacity: [0.1, 0.3, 0.1]
                    }}
                    transition={{
                        duration: 2,
                        repeat: Infinity,
                        ease: "easeInOut"
                    }}
                />
            )}
        </div>
    );
}

