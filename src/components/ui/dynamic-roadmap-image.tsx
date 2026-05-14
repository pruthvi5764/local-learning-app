
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { ImageIcon } from "lucide-react";

interface DynamicRoadmapImageProps {
    src?: string;
    alt: string;
    className?: string;
}

export function DynamicRoadmapImage({ src, alt, className }: DynamicRoadmapImageProps) {
    const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
    const [displaySrc, setDisplaySrc] = useState<string | undefined>(src);

    useEffect(() => {
        if (!src) {
            setStatus('error');
            return;
        }

        const img = new Image();
        img.src = src;
        img.onload = () => setStatus('loaded');
        img.onerror = () => setStatus('error');
        setDisplaySrc(src);
    }, [src]);

    // Generate a consistent gradient based on the alt text (topic)
    const getFallbackGradient = (text: string) => {
        const colors = [
            'from-indigo-600 to-purple-800',
            'from-blue-600 to-indigo-900',
            'from-violet-600 to-fuchsia-900',
            'from-slate-700 to-slate-900',
            'from-cyan-600 to-blue-800'
        ];
        let hash = 0;
        for (let i = 0; i < text.length; i++) {
            hash = text.charCodeAt(i) + ((hash << 5) - hash);
        }
        return colors[Math.abs(hash) % colors.length];
    };

    return (
        <div className={cn("relative overflow-hidden w-full h-full", className)}>
            {/* 1. Loading Shimmer */}
            {status === 'loading' && (
                <div className="absolute inset-0 bg-slate-900 animate-pulse flex items-center justify-center">
                    <div className="w-full h-full bg-gradient-to-r from-transparent via-white/5 to-transparent skew-x-12 animate-shimmer" />
                </div>
            )}

            {/* 2. Error / Fallback State */}
            {status === 'error' && (
                <div className={cn(
                    "absolute inset-0 bg-gradient-to-br flex items-center justify-center p-12 overflow-hidden",
                    getFallbackGradient(alt)
                )}>
                    {/* Animated Grain/Noise Layer */}
                    <div className="absolute inset-0 opacity-20 pointer-events-none mix-blend-overlay">
                        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20" />
                    </div>
                    
                    {/* Abstract Shapes for Depth */}
                    <div className="absolute -top-1/4 -right-1/4 w-full h-full bg-white/5 blur-[100px] rounded-full" />
                    <div className="absolute -bottom-1/4 -left-1/4 w-full h-full bg-black/20 blur-[100px] rounded-full" />
                    
                    <div className="relative z-10 flex flex-col items-center gap-4 text-white/20">
                        <ImageIcon className="h-20 w-20 stroke-[0.5]" />
                        <span className="text-4xl font-black uppercase tracking-[0.2em] opacity-10">{alt}</span>
                    </div>
                </div>
            )}

            {/* 3. The Actual Image */}
            {displaySrc && (
                <img
                    src={displaySrc}
                    alt={alt}
                    className={cn(
                        "w-full h-full object-cover transition-all duration-1000",
                        status === 'loaded' ? 'opacity-100 scale-100' : 'opacity-0 scale-105'
                    )}
                />
            )}
            
            {/* Global Overlays (Always Present) */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-[#020617]/80 to-transparent" />
            <div className="absolute inset-0 bg-black/20 backdrop-blur-[1px]" />
        </div>
    );
}
