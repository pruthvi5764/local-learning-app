import { motion, AnimatePresence } from "framer-motion";
import mermaid from "mermaid";
import { useEffect, useState, useMemo, useRef, forwardRef, useImperativeHandle } from "react";
import { cn } from "@/lib/utils";
import { Download, X, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

export interface HandwrittenNoteHandle {
    exportPDF: () => Promise<void>;
    isExporting: boolean;
}

interface HandwrittenNoteProps {
    data: {
        title: string;
        blocks: Block[];
    };
    onClose: () => void;
    variant?: 'overlay' | 'embedded';
}

type Block =
    | { type: 'header'; text: string; style: 'underline' | 'highlight' | 'normal' }
    | { type: 'paragraph'; text: string }
    | { type: 'box'; label: string; content: string; color: 'yellow' | 'green' | 'red' | 'blue'; style: 'solid' | 'dashed' }
    | { type: 'code'; language: string; content: string }
    | { type: 'diagram'; caption: string; mermaidCode: string }
    | { type: 'list'; items: string[] }
    | { type: 'marginalia'; text: string; position: 'top' | 'middle' | 'bottom'; variant: 'sticker' | 'scribble' | 'question' }
    | { type: 'sketch'; element: 'arrow' | 'circle' | 'underline_double' | 'loop'; targetText?: string };

const BLOCKS_PER_PAGE = 5; // Increased slightly for better flow

const Marginalia = ({ block }: { block: any }) => {
    const rotations = [-2, -1, 1, 2, 3];
    const rotation = useMemo(() => rotations[Math.floor(Math.random() * rotations.length)], []);

    const variants = {
        sticker: "bg-yellow-200/80 shadow-sm border-l-2 border-yellow-400 p-2 text-sm rotate-2",
        scribble: "text-indigo-600/70 font-['Caveat'] text-lg -rotate-3",
        question: "text-red-500/60 font-['Gloria_Hallelujah'] text-base rotate-1 border-b border-red-200"
    };

    const positions = {
        top: "top-4 shadow-none",
        middle: "top-1/2 -translate-y-1/2",
        bottom: "bottom-12"
    };

    return (
        <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className={cn(
                "absolute -right-2 md:-right-8 w-24 md:w-32 z-30 pointer-events-none select-none",
                variants[block.variant as keyof typeof variants],
                positions[block.position as keyof typeof positions]
            )}
            style={{ transform: `rotate(${rotation}deg)` }}
        >
            {block.text}
        </motion.div>
    );
};

const SketchOverlay = ({ element }: { element: string }) => {
    const paths: Record<string, string> = {
        arrow: "M10 10 L40 40 M30 40 L40 40 L40 30", // Simplistic arrow path
        circle: "M 50, 50 m -45, 0 a 45,45 0 1,0 90,0 a 45,45 0 1,0 -90,0",
        underline_double: "M0 10 Q50 15 100 10 M0 15 Q50 20 100 15",
        loop: "M10 20 Q30 0 50 20 Q70 40 90 20"
    };

    return (
        <svg
            className="absolute inset-0 w-full h-full pointer-events-none overflow-visible z-20 opacity-40 text-indigo-500"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
        >
            <path
                d={paths[element]}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray="0 0" // Can add randomization here
                className="animate-in fade-in duration-1000"
            />
        </svg>
    );
};

const SanitizedMermaid = ({ code }: { code: string }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [svgContent, setSvgContent] = useState<string>("");

    useEffect(() => {
        const render = async () => {
            try {
                // Client-side sanitization: Ensure node labels with special chars are quoted
                let sanitizedCode = code
                    .replace(/\|>\s*/g, '| ') // Fix illegal characters after label pipe
                    .replace(/-->\s*>\s*/g, '--> ') // Fix illegal double-arrows
                    .replace(/(\]\s*)([^-<\n\r]+?)(\s*-->)/g, '$1$3') // Strip filler text/noise
                    .replace(/(\]\s*)[a-zA-Z0-9]{1,2}(\s*-->)/g, '$1$2') // Strip AI ghost noise
                    .replace(/([\[\(]+)\s*"?([\s\S]*?)"?\s*([\]\)]+)/g, (match, open, content, close) => {
                        if (match.includes('-->') || match.includes('---') || content.trim() === 'graph' || content.trim() === 'mindmap' || content.trim() === 'subgraph') {
                            return match;
                        }
                        let sanitizedContent = content.replace(/"/g, "'").trim();
                        if (sanitizedContent.endsWith(')')) {
                            sanitizedContent = sanitizedContent + ' ';
                        }
                        return `["${sanitizedContent}"]`;
                    });

                const id = 'mermaid-svg-' + Math.random().toString(36).substr(2, 9);
                const { svg } = await mermaid.render(id, sanitizedCode);
                setSvgContent(svg);
            } catch (err) {
                console.error("Mermaid Render Error in HandwrittenNote:", err);
            }
        };
        render();
    }, [code]);

    return (
        <div
            ref={containerRef}
            className="w-full h-full flex items-center justify-center [&>svg]:max-w-full [&>svg]:h-auto transition-all duration-700"
            dangerouslySetInnerHTML={{ __html: svgContent }}
        />
    );
};

const BlockWrapper = ({ children, hasSketch }: { children: React.ReactNode, hasSketch?: string }) => {
    const rotation = useMemo(() => (Math.random() - 0.5) * 1.5, []); // Subtle rotation
    const offsetX = useMemo(() => (Math.random() - 0.5) * 4, []); // Suble offset

    return (
        <div className="relative group">
            <div
                style={{
                    transform: `rotate(${rotation}deg) translateX(${offsetX}px)`,
                }}
                className="transition-transform duration-300"
            >
                {children}
            </div>
            {hasSketch && <SketchOverlay element={hasSketch} />}
        </div>
    );
};

export const HandwrittenNote = forwardRef<HandwrittenNoteHandle, HandwrittenNoteProps>(
    ({ data, onClose, variant = 'overlay' }, ref) => {
        const [page, setPage] = useState(0);
        const [direction, setDirection] = useState(0);
        const [isExporting, setIsExporting] = useState(false);
        const [exportProgress, setExportProgress] = useState({ current: 0, total: 0 });
        const notebookRef = useRef<HTMLDivElement>(null);

        useImperativeHandle(ref, () => ({
            exportPDF: handleExportPDF,
            isExporting
        }));

        // Split blocks into pages - ignoring marginalia and sketch for chunking
        const pages = useMemo(() => {
            const chunks = [];
            let currentChunk: Block[] = [];
            let mainBlockCount = 0;

            data.blocks.forEach((block) => {
                if (block.type !== 'marginalia' && block.type !== 'sketch') {
                    mainBlockCount++;
                }
                currentChunk.push(block);

                if (mainBlockCount >= BLOCKS_PER_PAGE) {
                    chunks.push(currentChunk);
                    currentChunk = [];
                    mainBlockCount = 0;
                }
            });

            if (currentChunk.length > 0) {
                chunks.push(currentChunk);
            }
            return chunks;
        }, [data]);

        const [currentBlocks, setCurrentBlocks] = useState<Block[]>([]);
        const totalPages = pages.length;

        const fonts = [
            { name: 'Patrick Hand', family: '"Patrick Hand", cursive' },
            { name: 'Caveat', family: '"Caveat", cursive' },
            { name: 'Indie Flower', family: '"Indie Flower", cursive' },
            { name: 'Shadows Into Light', family: '"Shadows Into Light", cursive' },
            { name: 'Kalam', family: '"Kalam", cursive' },
            { name: 'Gloria Hallelujah', family: '"Gloria Hallelujah", cursive' },
            { name: 'Dancing Script', family: '"Dancing Script", cursive' },
            { name: 'Architects Daughter', family: '"Architects Daughter", cursive' },
        ];
        const [currentFont, setCurrentFont] = useState(fonts[0]);
        const [showFontMenu, setShowFontMenu] = useState(false);

        const changeFont = (font: typeof fonts[0]) => {
            setCurrentFont(font);
            setShowFontMenu(false);
        };

        useEffect(() => {
            setCurrentBlocks(pages[page] || []);
        }, [page, pages]);

        const pageTurnAudio = useMemo(() => {
            const audio = new Audio('https://www.soundjay.com/misc/sounds/page-flip-02.mp3');
            audio.preload = 'auto';
            audio.volume = 0.6;
            return audio;
        }, []);

        const paginate = (newDirection: number) => {
            const newPage = page + newDirection;
            if (newPage >= 0 && newPage < totalPages) {
                pageTurnAudio.currentTime = 0;
                pageTurnAudio.play().catch(e => console.log("Audio play failed", e));
                setDirection(newDirection);
                setPage(newPage);
            }
        };

        const handleExportPDF = async () => {
            if (!notebookRef.current) return;
            const originalPage = page;
            setIsExporting(true);
            setExportProgress({ current: 0, total: totalPages });

            try {
                const pdf = new jsPDF({
                    orientation: 'portrait',
                    unit: 'px',
                    format: [1200, 1600]
                });

                for (let i = 0; i < totalPages; i++) {
                    setExportProgress({ current: i + 1, total: totalPages });
                    setPage(i);
                    await new Promise(resolve => setTimeout(resolve, 800));

                    const canvas = await html2canvas(notebookRef.current, {
                        scale: 2,
                        useCORS: true,
                        backgroundColor: '#fdfbf7',
                        windowWidth: 1200,
                        onclone: (clonedDoc) => {
                            const uiElements = clonedDoc.querySelectorAll('.export-hide');
                            uiElements.forEach((el: any) => el.style.display = 'none');
                        }
                    });

                    const imgData = canvas.toDataURL('image/png');
                    const imgWidth = 1200;
                    const imgHeight = (canvas.height * imgWidth) / canvas.width;

                    if (i > 0) pdf.addPage([imgWidth, imgHeight]);
                    else {
                        pdf.deletePage(1);
                        pdf.addPage([imgWidth, imgHeight]);
                    }

                    pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
                }

                pdf.save(`${data.title.replace(/\s+/g, '_')}_Study_Note.pdf`);
            } catch (error) {
                console.error("PDF Export failed", error);
            } finally {
                setPage(originalPage);
                setIsExporting(false);
                setExportProgress({ current: 0, total: 0 });
            }
        };

        const onDragEnd = (e: any, { offset, velocity }: any) => {
            const swipe = offset.x;
            const swipeThreshold = 50;
            if (swipe < -swipeThreshold && page < totalPages - 1) {
                paginate(1);
            } else if (swipe > swipeThreshold && page > 0) {
                paginate(-1);
            }
        };

        const variants = {
            enter: (direction: number) => ({
                rotateY: direction > 0 ? 90 : -90,
                opacity: 0,
                transformOrigin: "left center",
            }),
            center: {
                zIndex: 1,
                rotateY: 0,
                opacity: 1,
                transformOrigin: "left center",
                transition: {
                    duration: 0.6,
                    ease: "easeInOut" as const,
                }
            },
            exit: (direction: number) => ({
                zIndex: 0,
                rotateY: direction < 0 ? 90 : -90,
                opacity: 0,
                transformOrigin: "left center",
                transition: {
                    duration: 0.6,
                    ease: "easeInOut" as const,
                }
            })
        };

        useEffect(() => {
            mermaid.initialize({
                startOnLoad: false,
                theme: 'base',
                themeVariables: {
                    fontFamily: currentFont.family,
                    primaryColor: '#ffffff',
                    edgeLabelBackground: '#ffffff',
                    tertiaryColor: '#fdfbf7',
                    lineColor: '#6366f1',
                    fontSize: '14px',
                },
                securityLevel: 'loose',
                flowchart: {
                    curve: 'basis',
                    htmlLabels: true,
                }
            });

            // renderMermaid removed as we use SanitizedMermaid component now
        }, [page, data, currentFont]);

        // Find sketch for a specific block index
        const getSketchForIdx = (idx: number) => {
            const nextBlock = currentBlocks[idx + 1];
            if (nextBlock?.type === 'sketch') return nextBlock.element;
            return undefined;
        };

        return (
            <div className={cn(
                "flex flex-col items-center justify-start overflow-hidden perspective-[2000px]",
                variant === 'overlay'
                    ? "fixed inset-0 z-[200] bg-black/80 backdrop-blur-md pb-8"
                    : "w-full h-full bg-transparent p-0"
            )}
            style={{ 
                paddingTop: variant === 'overlay' ? 'calc(1rem + var(--safe-area-inset-top))' : undefined 
            }}
            >
                {/* Export Progress Overlay */}
                <AnimatePresence>
                    {isExporting && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 z-[250] bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center text-white"
                        >
                            <div className="bg-slate-900/80 p-8 rounded-3xl border border-white/10 shadow-2xl flex flex-col items-center gap-4 max-w-xs w-full">
                                <Loader2 className="h-10 w-10 text-indigo-400 animate-spin" />
                                <div className="text-center">
                                    <h3 className="text-lg font-bold mb-1">Generating PDF</h3>
                                    <p className="text-slate-400 text-sm">
                                        Page {exportProgress.current} of {exportProgress.total}
                                    </p>
                                </div>
                                <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                                    <motion.div
                                        className="h-full bg-indigo-500"
                                        initial={{ width: 0 }}
                                        animate={{ width: `${(exportProgress.current / exportProgress.total) * 100}%` }}
                                    />
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
                {/* Close Button & Font Selector (Overlay Only) */}
                {variant === 'overlay' && (
                    <div 
                        className="absolute right-4 z-50 flex gap-2 export-hide"
                        style={{ top: 'calc(1rem + var(--safe-area-inset-top))' }}
                    >
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={handleExportPDF}
                            disabled={isExporting}
                            className="rounded-full bg-white/10 hover:bg-white/20 text-white"
                        >
                            {isExporting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Download className="h-5 w-5" />}
                        </Button>
                        <div className="relative">
                            <Button variant="ghost" size="icon" onClick={() => setShowFontMenu(!showFontMenu)} className="rounded-full bg-white/10 hover:bg-white/20 text-white">
                                <span className="font-serif italic text-lg">A</span>
                            </Button>
                            {showFontMenu && (
                                <div className="absolute right-0 top-12 bg-white text-slate-800 p-2 rounded-xl shadow-xl w-48 z-50 animate-in fade-in zoom-in-95 duration-200">
                                    <div className="text-xs font-bold text-slate-400 mb-2 px-2 uppercase tracking-wider">Choose Handwriting</div>
                                    {fonts.map(font => (
                                        <button
                                            key={font.name}
                                            onClick={() => changeFont(font)}
                                            className={cn(
                                                "w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 transition-colors text-lg",
                                                currentFont.name === font.name && "bg-slate-100 text-indigo-600 font-bold"
                                            )}
                                            style={{ fontFamily: font.family }}
                                        >
                                            {font.name}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                        <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full bg-white/10 hover:bg-white/20 text-white">
                            <X className="h-6 w-6" />
                        </Button>
                    </div>
                )}

                {/* Mobile Font Selector (Embedded Mode) */}
                {variant === 'embedded' && (
                    <div className="absolute top-4 right-4 z-50 flex gap-2 export-hide">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={handleExportPDF}
                            disabled={isExporting}
                            className="rounded-full bg-black/5 hover:bg-black/10 text-slate-600"
                        >
                            {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                        </Button>
                        <div className="relative">
                            <Button variant="ghost" size="icon" onClick={() => setShowFontMenu(!showFontMenu)} className="rounded-full bg-black/5 hover:bg-black/10 text-slate-600">
                                <span className="font-serif italic text-lg">A</span>
                            </Button>
                            {showFontMenu && (
                                <div className="absolute right-0 top-12 bg-white text-slate-800 p-2 rounded-xl shadow-xl w-48 z-50 border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
                                    <div className="text-xs font-bold text-slate-400 mb-2 px-2 uppercase tracking-wider">Choose Handwriting</div>
                                    {fonts.map(font => (
                                        <button
                                            key={font.name}
                                            onClick={() => changeFont(font)}
                                            className={cn(
                                                "w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 transition-colors text-lg",
                                                currentFont.name === font.name && "bg-slate-100 text-indigo-600 font-bold"
                                            )}
                                            style={{ fontFamily: font.family }}
                                        >
                                            {font.name}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                <div
                    ref={notebookRef}
                    className={cn(
                        "relative w-full bg-[#fdfbf7] text-slate-800 rounded-lg overflow-hidden flex flex-col transition-all duration-300 transform-style-3d",
                        variant === 'overlay' && "",
                        variant === 'embedded' ? "h-full shadow-none border-x-4 border-slate-300/20" : "max-w-[95%] md:max-w-2xl min-h-[60vh] md:min-h-[80vh] shadow-2xl"
                    )} style={{ fontFamily: currentFont.family }}>

                    {/* Spine Shadow for Depth */}
                    <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-black/10 to-transparent pointer-events-none z-20" />

                    {/* Content Area with AnimatePresence */}
                    <div className="relative flex-1 w-full h-full overflow-hidden">
                        <AnimatePresence initial={false} custom={direction} mode="popLayout">
                            <motion.div
                                key={page}
                                custom={direction}
                                variants={variants}
                                initial="enter"
                                animate="center"
                                exit="exit"
                                transition={{
                                    x: { type: "spring", stiffness: 300, damping: 30 },
                                    opacity: { duration: 0.2 },
                                    rotateY: { duration: 0.4 }
                                }}
                                drag="x"
                                dragConstraints={{ left: 0, right: 0 }}
                                dragElastic={1}
                                onDragEnd={onDragEnd}
                                className="absolute inset-0 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] cursor-grab active:cursor-grabbing bg-[#fdfbf7]"
                                style={{ backfaceVisibility: 'hidden' }}
                            >
                                {/* Paper Texture & Lines */}
                                <div className="absolute inset-0 pointer-events-none opacity-10 bg-[url('https://www.transparenttextures.com/patterns/paper-fibers.png')] mix-blend-multiply z-0" />
                                <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(to_bottom,#d1d5db_1px,transparent_1px)] bg-[size:100%_35px] mt-[30px] z-0 opacity-50" />
                                <div className="absolute left-6 md:left-12 top-0 bottom-0 w-[2px] bg-red-400/20 pointer-events-none z-0" />

                                <div className="relative z-10 p-6 md:p-12 md:pl-20 min-h-full max-w-full">
                                    {/* Page Title (First Page Only) */}
                                    {page === 0 && (
                                        <div className="text-center mb-8 relative">
                                            <h1 className="text-3xl md:text-4xl font-bold text-slate-900 border-b-4 border-slate-800/80 inline-block pb-2 px-8 handwriting-title transform -rotate-1 relative z-10">
                                                {data.title}
                                            </h1>
                                            {/* Scribble behind title */}
                                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-12 bg-indigo-500/5 -rotate-2 rounded-full blur-xl z-0" />
                                        </div>
                                    )}

                                    <div className="space-y-10 pb-24 relative">
                                        {currentBlocks.length === 0 && (
                                            <div className="flex flex-col items-center justify-center py-20 opacity-50">
                                                <p>No content on this page.</p>
                                            </div>
                                        )}
                                        {currentBlocks.map((block, idx) => {
                                            if (block.type === 'marginalia') return <Marginalia key={idx} block={block} />;
                                            if (block.type === 'sketch') return null; // Handled by BlockWrapper lookahead

                                            const sketchElement = getSketchForIdx(idx);

                                            switch (block.type) {
                                                case 'header':
                                                    return (
                                                        <BlockWrapper key={idx} hasSketch={sketchElement}>
                                                            <h2 className={cn(
                                                                "text-2xl font-bold mt-4 mb-2 inline-block",
                                                                block.style === 'underline' && "border-b-2 border-slate-600",
                                                                block.style === 'highlight' && "bg-yellow-200/50 px-2 -rotate-1"
                                                            )}>
                                                                {block.text}
                                                            </h2>
                                                        </BlockWrapper>
                                                    );

                                                case 'paragraph':
                                                    return (
                                                        <BlockWrapper key={idx} hasSketch={sketchElement}>
                                                            <p className="text-xl leading-loose font-medium">{block.text}</p>
                                                        </BlockWrapper>
                                                    );

                                                case 'box':
                                                    const colors = {
                                                        yellow: "bg-yellow-50/50 border-yellow-400/30 text-yellow-900",
                                                        green: "bg-green-50/50 border-green-400/30 text-green-900",
                                                        red: "bg-red-50/50 border-red-400/30 text-red-900",
                                                        blue: "bg-blue-50/50 border-blue-400/30 text-blue-900"
                                                    };
                                                    return (
                                                        <BlockWrapper key={idx} hasSketch={sketchElement}>
                                                            <div className={cn("p-6 border-2 rounded-lg my-6 transform rotate-1 shadow-sm", colors[block.color], block.style === 'dashed' && "border-dashed")}>
                                                                <span className="block font-bold text-lg mb-2 uppercase tracking-wider opacity-80">{block.label}</span>
                                                                <p className="text-lg">{block.content}</p>
                                                            </div>
                                                        </BlockWrapper>
                                                    );

                                                case 'code':
                                                    return (
                                                        <BlockWrapper key={idx} hasSketch={sketchElement}>
                                                            <div className="bg-slate-800 text-slate-100 p-4 rounded-md my-4 font-mono text-sm relative overflow-hidden transform -rotate-1 shadow-lg max-w-full">
                                                                <pre className="overflow-x-auto"><code>{block.content}</code></pre>
                                                            </div>
                                                        </BlockWrapper>
                                                    );
                                                case 'diagram':
                                                    return (
                                                        <BlockWrapper key={`${idx}-${page}`} hasSketch={sketchElement}>
                                                            <div className="my-8 border-2 border-indigo-400/20 p-4 bg-white/50 rounded-lg shadow-inner min-h-[200px] flex flex-col items-center justify-center">
                                                                <SanitizedMermaid code={block.mermaidCode} />
                                                                <p className="text-center text-sm font-bold mt-2 text-slate-400 font-sans uppercase tracking-widest">{block.caption}</p>
                                                            </div>
                                                        </BlockWrapper>
                                                    );
                                                case 'list':
                                                    return (
                                                        <BlockWrapper key={idx} hasSketch={sketchElement}>
                                                            <ul className="list-disc pl-6 space-y-3 my-4">
                                                                {block.items.map((item, i) => (
                                                                    <li key={i} className="text-xl pl-2 marker:text-slate-500">{item}</li>
                                                                ))}
                                                            </ul>
                                                        </BlockWrapper>
                                                    );
                                                default:
                                                    return null;
                                            }
                                        })}
                                    </div>
                                </div>
                            </motion.div>
                        </AnimatePresence>
                    </div>

                    {/* Minimal Page Indicator */}
                    <div className="absolute bottom-4 right-6 z-10 text-slate-400 font-['Patrick_Hand'] text-lg pointer-events-none">
                        Page {page + 1} / {totalPages}
                    </div>

                    {/* Swipe Hint (First Page Only) */}
                    {page === 0 && totalPages > 1 && (
                        <div className="absolute bottom-4 left-0 right-0 text-center animate-pulse pointer-events-none">
                            <span className="text-slate-400 text-sm font-sans tracking-widest uppercase opacity-50">Swipe to turn</span>
                        </div>
                    )}

                </div>
            </div>
        );
    }
);

