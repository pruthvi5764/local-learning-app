import { useState, useEffect } from "react";
import { Mic, X, Minimize2, Maximize2, Move } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VoiceAssistant } from "./VoiceAssistant";

interface FloatingVoiceButtonProps {
    topicTitle?: string;
    defaultMinimized?: boolean;
}

export function FloatingVoiceButton({
    topicTitle = "Learning Assistant",
    defaultMinimized = true
}: FloatingVoiceButtonProps) {
    const [isOpen, setIsOpen] = useState(!defaultMinimized);
    const [isMinimized, setIsMinimized] = useState(false);
    const [position, setPosition] = useState({ x: window.innerWidth - 500, y: window.innerHeight - 650 });
    const [isDragMode, setIsDragMode] = useState(false);
    const [clickTimer, setClickTimer] = useState<number | null>(null);
    const [currentVoiceState, setCurrentVoiceState] = useState<string>('idle');
    const [isCentered, setIsCentered] = useState(false);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

    // Detect mobile viewport changes
    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth < 768);
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Auto-center when active on desktop
    useEffect(() => {
        if (!isMobile && (currentVoiceState === 'listening' || currentVoiceState === 'processing')) {
            setIsCentered(true);
        }
    }, [currentVoiceState, isMobile]);

    // Desktop drag functionality
    useEffect(() => {
        if (!isDragMode || isMobile) return;

        const handleMouseMove = (e: MouseEvent) => {
            const buttonWidth = isOpen && !isMinimized ? 450 : 80;
            const buttonHeight = isOpen && !isMinimized ? 600 : 80;

            const newX = e.clientX - buttonWidth / 2;
            const newY = e.clientY - buttonHeight / 2;

            const maxX = window.innerWidth - buttonWidth;
            const maxY = window.innerHeight - buttonHeight;

            setPosition({
                x: Math.max(0, Math.min(newX, maxX)),
                y: Math.max(0, Math.min(newY, maxY))
            });
        };

        const handleClick = () => {
            setIsDragMode(false);
        };

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mousedown', handleClick);

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mousedown', handleClick);
        };
    }, [isDragMode, isOpen, isMinimized, isMobile]);

    const handleDoubleClick = (e: React.MouseEvent) => {
        if (isMobile) return; // No drag on mobile

        if (isCentered) setIsCentered(false);
        e.preventDefault();
        e.stopPropagation();
        if (clickTimer) {
            clearTimeout(clickTimer);
            setClickTimer(null);
        }
        setIsDragMode(true);
    };

    const handleSingleClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (isDragMode) return;

        if (clickTimer) {
            clearTimeout(clickTimer);
        }
        const timer = setTimeout(() => {
            setIsOpen(true);
            if (!isMobile) setIsCentered(true);
            setClickTimer(null);
        }, 250);
        setClickTimer(timer);
    };

    // MOBILE VERSION - Bottom Sheet
    if (isMobile) {
        if (!isOpen) {
            return (
                <div className="fixed bottom-6 right-6 z-50">
                    <Button
                        onClick={() => setIsOpen(true)}
                        className="h-16 w-16 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 shadow-2xl hover:shadow-purple-500/50 transition-all duration-300 hover:scale-110 group"
                    >
                        <Mic className="h-8 w-8 text-white group-hover:scale-110 transition-transform" />
                    </Button>
                </div>
            );
        }

        return (
            <>
                {/* Backdrop */}
                <div
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 animate-in fade-in duration-300"
                    onClick={() => setIsOpen(false)}
                />

                {/* Bottom Sheet */}
                <div className="fixed inset-x-0 bottom-0 z-50 animate-in slide-in-from-bottom duration-500">
                    <div className="bg-card border-t-2 border-primary/50 rounded-t-3xl shadow-2xl max-h-[90vh] flex flex-col">
                        {/* Handle Bar */}
                        <div className="flex justify-center py-3 border-b border-white/10">
                            <div className="w-12 h-1.5 bg-gray-400 rounded-full" />
                        </div>

                        {/* Header */}
                        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-gradient-to-r from-purple-500/10 to-blue-500/10">
                            <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                                <span className="text-sm font-medium text-white">AI Voice Tutor</span>
                            </div>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setIsOpen(false)}
                                className="h-8 w-8 p-0"
                            >
                                <X className="h-5 w-5" />
                            </Button>
                        </div>

                        {/* Voice Assistant Content */}
                        <div className="flex-1 overflow-hidden">
                            <VoiceAssistant
                                topicTitle={topicTitle}
                                autoGreeting={true}
                                onStateChange={setCurrentVoiceState}
                            />
                        </div>
                    </div>
                </div>
            </>
        );
    }

    // DESKTOP VERSION - Floating Window (unchanged)
    if (!isOpen) {
        return (
            <div
                className={`fixed z-50 ${isDragMode ? 'cursor-move' : 'cursor-pointer'}`}
                style={{ left: `${position.x}px`, top: `${position.y}px` }}
                onDoubleClick={handleDoubleClick}
                title={isDragMode ? "Click to drop" : "Double-click to move, Single-click to open"}
            >
                <Button
                    onClick={handleSingleClick}
                    className="h-16 w-16 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 shadow-2xl hover:shadow-purple-500/50 transition-all duration-300 hover:scale-110 group"
                >
                    <Mic className="h-8 w-8 text-white group-hover:scale-110 transition-transform" />
                    {isDragMode && (
                        <div className="absolute inset-0 rounded-full border-4 border-yellow-400 animate-pulse" />
                    )}
                </Button>
            </div>
        );
    }

    if (isMinimized) {
        return (
            <div
                className={`fixed z-50 ${isDragMode ? 'cursor-move' : ''}`}
                style={{ left: `${position.x}px`, top: `${position.y}px` }}
                onDoubleClick={handleDoubleClick}
                title={isDragMode ? "Click to drop" : "Double-click to move"}
            >
                <div className={`bg-card border-2 ${isDragMode ? 'border-yellow-400' : 'border-primary'} rounded-lg shadow-2xl p-3 flex items-center gap-3`}>
                    <div className="flex items-center gap-2">
                        <Move className={`h-4 w-4 ${isDragMode ? 'text-yellow-400 animate-pulse' : 'text-muted-foreground'}`} />
                        <span className="text-sm font-medium">AI Tutor Active</span>
                    </div>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                            e.stopPropagation();
                            !isDragMode && setIsMinimized(false);
                        }}
                        className="h-8 w-8 p-0"
                        title="Maximize"
                    >
                        <Maximize2 className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                            e.stopPropagation();
                            !isDragMode && setIsOpen(false);
                        }}
                        className="h-8 w-8 p-0"
                        title="Close"
                    >
                        <X className="h-4 w-4" />
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div
            className={`fixed z-50 w-[450px] h-[600px] rounded-lg shadow-2xl overflow-hidden 
                ${isDragMode ? 'border-4 border-yellow-400' : isCentered ? 'border-4 border-indigo-500/50 shadow-[0_0_50px_rgba(79,70,229,0.3)]' : 'border-2 border-primary/50'} 
                bg-card ${isDragMode ? 'cursor-move' : ''}
                transition-all duration-700 ease-in-out`}
            style={isCentered ? {
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%) scale(1.05)'
            } : {
                left: `${position.x}px`,
                top: `${position.y}px`,
                transform: 'translate(0, 0) scale(1)'
            }}
            onDoubleClick={handleDoubleClick}
            title={isDragMode ? "Click to drop" : "Double-click header to move"}
        >
            {/* Draggable Header */}
            <div
                className={`absolute top-0 left-0 right-0 h-10 ${isDragMode ? 'bg-yellow-400/20' : 'bg-gradient-to-r from-purple-500/10 to-blue-500/10'} border-b border-primary/20 flex items-center justify-between px-3 z-10`}
            >
                <div className="flex items-center gap-2">
                    <Move className={`h-4 w-4 ${isDragMode ? 'text-yellow-400 animate-pulse' : 'text-muted-foreground'}`} />
                    <span className="text-sm font-medium">AI Voice Tutor {isDragMode && '(Moving...)'}</span>
                </div>
                <div className="flex gap-1">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                            e.stopPropagation();
                            !isDragMode && setIsMinimized(true);
                        }}
                        className="h-7 w-7 p-0"
                        title="Minimize"
                    >
                        <Minimize2 className="h-3 w-3" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                            e.stopPropagation();
                            !isDragMode && setIsOpen(false);
                        }}
                        className="h-7 w-7 p-0"
                        title="Close"
                    >
                        <X className="h-3 w-3" />
                    </Button>
                </div>
            </div>

            {/* Voice Assistant with top padding for header */}
            <div className="pt-10 h-full">
                <VoiceAssistant
                    topicTitle={topicTitle}
                    autoGreeting={true}
                    onStateChange={setCurrentVoiceState}
                />
            </div>
        </div>
    );
}
