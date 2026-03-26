import { useEffect, useRef, useState } from "react";
import { Activity, GitMerge, Loader2, Maximize2, Network, RefreshCw, X, BookOpen, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { ComicStrip } from "./ComicStrip";

interface VisualizerBlockProps {
    code: string;
    title?: string;
    description?: string;
    onClose?: () => void;
    onRegenerate?: () => void;
    onStyleChange?: (style: 'flow' | 'mindmap' | 'process' | 'comic') => void;
    className?: string;
}

export function VisualizerBlock({ code, title, description, onClose, onRegenerate, onStyleChange, className }: VisualizerBlockProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [svgContent, setSvgContent] = useState<string>("");
    const [error, setError] = useState<string | null>(null);
    const [isFullscreen, setIsFullscreen] = useState(false);

    // Heuristic to detect if it's a comic script (JSON) or Mermaid code (Graph/Mindmap)
    const isComic = code && code.trim().startsWith('{');

    const renderDiagram = async (mermaidInstance: any) => {
        try {
            const id = 'mermaid-svg-' + Math.random().toString(36).substr(2, 9);

            // Client-side sanitization: Ensure node labels with special chars are quoted
            // Client-side sanitization: Normalize all node labels to prevent syntax errors
            let sanitizedCode = code
                .replace(/\|>\s*/g, '| ') // Fix illegal characters after label pipe
                .replace(/-->\s*>\s*/g, '--> ') // Fix illegal double-arrows
                .replace(/(\]\s*)([^-<\n\r]+?)(\s*-->)/g, '$1$3') // Strip filler text/noise
                .replace(/(\]\s*)[a-zA-Z0-9]{1,2}(\s*-->)/g, '$1$2') // Strip AI ghost noise
                .replace(/([\[\(]+)\s*"?([\s\S]*?)"?\s*([\]\)]+)/g, (match, open, content, close) => {
                    // Skip common non-node patterns like arrows or mermaid keywords
                    if (match.includes('-->') || match.includes('---') || content.trim() === 'graph' || content.trim() === 'mindmap' || content.trim() === 'subgraph') {
                        return match;
                    }

                    let sanitizedContent = content.replace(/"/g, "'").trim();
                    // FIX: Add trailing space if it ends in ) to avoid cylinder collision )]
                    if (sanitizedContent.endsWith(')')) {
                        sanitizedContent = sanitizedContent + ' ';
                    }

                    // Normalize to standard square brackets as it's the most stable for complex labels
                    return `["${sanitizedContent}"]`;
                });

            const { svg } = await mermaidInstance.render(id, sanitizedCode);
            setSvgContent(svg);
            setError(null);
        } catch (error) {
            console.error("Mermaid Render Error:", error);
            setError("Syntax Error");
        }
    };

    useEffect(() => {
        const initMermaid = async () => {
            try {
                const { default: mermaid } = await import("mermaid");
                mermaid.initialize({
                    startOnLoad: false,
                    theme: 'dark', // Using dark theme for better defaults
                    securityLevel: 'loose',
                    fontFamily: '"Inter", "Space Grotesk", sans-serif',
                    themeVariables: {
                        lineColor: '#6366f1', // indigo-500
                        edgeLabelBackground: '#0f172a', // slate-900
                        primaryColor: '#818cf8',
                        primaryTextColor: '#fff',
                        primaryBorderColor: '#4f46e5',
                        tertiaryColor: '#1e293b'
                    }
                });
                await renderDiagram(mermaid);
            } catch (e) {
                console.error("Mermaid Init Error:", e);
                setError("Failed to load visualizer engine.");
            }
        };

        if (code && !isComic) {
            initMermaid();
        }
    }, [code, isComic]);

    const handleFullscreen = () => setIsFullscreen(!isFullscreen);



    return (
        <>
            <div className={cn("relative group rounded-3xl overflow-hidden bg-slate-950/40 backdrop-blur-2xl border border-white/10 shadow-2xl transition-all flex flex-col group", className)}>
                {/* Header */}
                <div className="flex items-center justify-end px-6 py-4 border-b border-white/5 shrink-0 bg-white/5">
                    <div className="flex items-center gap-2">
                        {onStyleChange && (
                            <div className="flex bg-white/5 rounded-full p-1 mr-2 border border-white/5">
                                <button onClick={() => onStyleChange('flow')} className="p-1.5 hover:bg-white/10 rounded-full text-slate-500 hover:text-white transition-all" title="Flowchart"><Activity className="h-3.5 w-3.5" /></button>
                                <button onClick={() => onStyleChange('mindmap')} className="p-1.5 hover:bg-white/10 rounded-full text-slate-500 hover:text-white transition-all" title="Mind Map"><Network className="h-3.5 w-3.5" /></button>
                                <button onClick={() => onStyleChange('process')} className="p-1.5 hover:bg-white/10 rounded-full text-slate-500 hover:text-white transition-all" title="Process"><GitMerge className="h-3.5 w-3.5" /></button>
                            </div>
                        )}
                        {onRegenerate && (
                            <button onClick={onRegenerate} className="p-2 hover:bg-white/5 rounded-full text-slate-500 hover:text-green-400 transition-all">
                                <RefreshCw className="h-4 w-4" />
                            </button>
                        )}
                        <button onClick={handleFullscreen} className="p-2 hover:bg-white/5 rounded-full text-slate-500 hover:text-indigo-400 transition-all">
                            <Maximize2 className="h-4 w-4" />
                        </button>
                        {onClose && (
                            <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-full text-slate-500 hover:text-red-400 transition-all">
                                <X className="h-4 w-4" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Content */}
                <div ref={containerRef} className="min-h-[300px] flex items-center justify-center p-6 bg-transparent overflow-hidden relative">
                    {/* Empty / Ready State */}
                    {!code && !isComic && !svgContent && (
                        <div className="flex flex-col items-center gap-4 p-8 text-center animate-in fade-in zoom-in-95">
                            <div className="p-6 bg-indigo-500/10 rounded-full mb-2 relative">
                                <div className="absolute inset-0 bg-indigo-500/20 blur-2xl rounded-full" />
                                <Sparkles className="w-10 h-10 text-indigo-400 relative z-10 animate-pulse" />
                            </div>
                            <div className="space-y-2">
                                <h3 className="font-bold text-white text-lg">Initialize Visualization</h3>
                                <p className="text-sm text-slate-400 max-w-[240px] mx-auto leading-relaxed">
                                    Click below to start generating visual diagrams from your content.
                                </p>
                            </div>
                            {onRegenerate && (
                                <Button
                                    onClick={onRegenerate}
                                    className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl px-8 h-12 shadow-xl shadow-indigo-500/20 mt-4 transition-all active:scale-95"
                                >
                                    <Activity className="h-4 w-4" />
                                    Generate Diagram
                                </Button>
                            )}
                        </div>
                    )}

                    {/* Error State */}
                    {error && !isComic && code && (
                        <div className="text-center p-8 bg-red-500/10 rounded-3xl border border-red-500/20">
                            <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4 text-red-400">
                                <X className="h-6 w-6" />
                            </div>
                            <p className="font-bold text-white">Generation Failed</p>
                            <p className="text-xs mt-2 text-red-400/70 uppercase tracking-widest">Syntax Optimization Required</p>
                        </div>
                    )}

                    {/* Mermaid Content */}
                    {!isComic && svgContent && !error && (
                        <div
                            dangerouslySetInnerHTML={{ __html: svgContent }}
                            className="w-full h-full flex items-center justify-center [&>svg]:max-w-full [&>svg]:h-auto p-4 transition-all duration-700 filter drop-shadow-[0_0_15px_rgba(79,70,229,0.3)] 
                            [&_.edgePath_path]:stroke-indigo-400 [&_.edgePath_path]:stroke-[2]
                            [&_.markerPath]:fill-indigo-400 [&_.markerPath]:stroke-indigo-400
                            [&_.node_rect]:stroke-indigo-500/50 [&_.node_circle]:stroke-indigo-500/50
                            [&_.label]:text-white [&_.label_text]:fill-white"
                        />
                    )}

                    {/* Comic Content */}
                    {isComic && (
                        <ComicStrip scriptJson={code} className="h-[500px] w-full" />
                    )}

                    {/* Loading State */}
                    {code && !svgContent && !error && !isComic && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/60 backdrop-blur-md z-10 gap-4">
                            <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
                            <p className="text-xs font-black uppercase tracking-[0.3em] text-indigo-300 animate-pulse">Computing Matrix...</p>
                        </div>
                    )}
                </div>

                {/* Caption */}
                {(title || description) && (
                    <div className="px-8 pb-8 pt-4 border-t border-white/5 bg-white/5">
                        {title && <h4 className="font-bold text-xl text-white mb-2 tracking-tight">{title}</h4>}
                        {description && <p className="text-sm text-slate-400 leading-relaxed font-normal">{description}</p>}
                    </div>
                )}
            </div>

            <AnimatePresence>
                {isFullscreen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[9999] bg-[#020617] p-0 flex flex-col w-screen h-[100dvh]"
                    >
                        <div className="absolute top-6 right-6 z-[110]">
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setIsFullscreen(false)}
                                className="bg-white/5 hover:bg-white/10 text-white rounded-full h-12 w-12 border border-white/10"
                            >
                                <X className="h-6 w-6" />
                            </Button>
                        </div>
                        {isComic ? (
                            <ComicStrip scriptJson={code} className="h-full border-0 w-full" />
                        ) : (
                            <div
                                className="flex-1 flex items-center justify-center overflow-auto p-12 [&>svg]:max-w-full [&>svg]:h-auto bg-slate-950/50 backdrop-blur-3xl"
                                dangerouslySetInnerHTML={{ __html: svgContent }}
                            />
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
