import React from 'react';
import { cn } from "@/lib/utils";

interface SegmentedProgressBarProps {
    completed: number; // 0-100
    inProgress: number; // 0-100
    className?: string;
    height?: string;
}

export const SegmentedProgressBar: React.FC<SegmentedProgressBarProps> = ({
    completed,
    inProgress,
    className,
    height = "h-1.5"
}) => {
    // Ensure total doesn't exceed 100%
    const normalizedInProgress = Math.min(inProgress, 100 - completed);

    return (
        <div className={cn("w-full bg-white/5 rounded-full overflow-hidden flex", height, className)}>
            <div 
                className="bg-emerald-500 transition-all duration-1000 ease-out h-full"
                title={`Completed: ${completed}%`}
                style={{ width: `${completed}%` }}
            />
            <div 
                className="bg-indigo-500/60 transition-all duration-1000 ease-out h-full"
                title={`In Progress: ${normalizedInProgress}%`}
                style={{ width: `${normalizedInProgress}%` }}
            />
            <div 
                className="bg-white/5 transition-all duration-1000 ease-out h-full flex-1"
                title="Unstarted"
            />
        </div>
    );
};
