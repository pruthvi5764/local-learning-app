import React from 'react';
import { useStudyStore } from '../../store/useStudyStore';
import type { StudyMode } from '../../types';
import { BookOpen, Map, Zap, Image, HelpCircle } from 'lucide-react';
import { cn } from '../../lib/utils';

export const ModeSelector: React.FC = () => {
    const { currentMode, setMode } = useStudyStore();

    const modes: { id: StudyMode, label: string, icon: React.ReactNode }[] = [
        { id: 'COMIC', label: 'Comic', icon: <BookOpen className="w-4 h-4" /> },
        { id: 'MIND_MAP', label: 'Mind Map', icon: <Map className="w-4 h-4" /> },
        { id: 'NOTES', label: 'Notes', icon: <Zap className="w-4 h-4" /> },
        { id: 'SKETCH', label: 'Sketch', icon: <Image className="w-4 h-4" /> },
        { id: 'QUIZ', label: 'Quiz', icon: <HelpCircle className="w-4 h-4" /> },
    ];

    return (
        <div className="flex items-center gap-2 bg-secondary/30 p-1 rounded-lg w-fit">
            {modes.map((mode) => (
                <button
                    key={mode.id}
                    onClick={() => setMode(mode.id)}
                    className={cn(
                        "flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all",
                        currentMode === mode.id
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "text-muted-foreground hover:bg-background/50 hover:text-foreground"
                    )}
                >
                    {mode.icon}
                    {mode.label}
                </button>
            ))}
        </div>
    );
};
