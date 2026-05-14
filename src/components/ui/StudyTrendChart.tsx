
import React, { useMemo } from 'react';
import type { StudySession } from '@/types';
import { cn } from '@/lib/utils';

interface StudyTrendChartProps {
    sessions: StudySession[];
    className?: string;
}

export const StudyTrendChart: React.FC<StudyTrendChartProps> = ({ sessions, className }) => {
    const data = useMemo(() => {
        if (!sessions || sessions.length === 0) return [];

        // Group by day for the last 7 days
        const now = Date.now();
        const oneDay = 24 * 60 * 60 * 1000;
        const last7Days = Array.from({ length: 7 }, (_, i) => {
            const date = new Date(now - (6 - i) * oneDay);
            date.setHours(0, 0, 0, 0);
            return {
                timestamp: date.getTime(),
                label: date.toLocaleDateString(undefined, { weekday: 'short' }),
                totalMinutes: 0
            };
        });

        sessions.forEach(s => {
            const sDate = new Date(s.timestamp);
            sDate.setHours(0, 0, 0, 0);
            const day = last7Days.find(d => d.timestamp === sDate.getTime());
            if (day) {
                day.totalMinutes += s.durationMinutes;
            }
        });

        return last7Days;
    }, [sessions]);

    const maxMinutes = Math.max(...data.map(d => d.totalMinutes), 60); // min 60 for scale
    
    const points = data.map((d, i) => {
        const x = (i / (data.length - 1)) * 100;
        const y = 100 - (d.totalMinutes / maxMinutes) * 100;
        return `${x},${y}`;
    }).join(' ');

    return (
        <div className={cn("flex flex-col gap-4", className)}>
            <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Focus Velocity (Last 7d)</span>
                <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">{Math.round(data.reduce((a, b) => a + b.totalMinutes, 0))} Total Mins</span>
            </div>
            
            <div className="relative h-24 w-full bg-white/[0.02] rounded-2xl border border-white/5 p-4 overflow-hidden">
                {/* Grid Lines */}
                <div className="absolute inset-x-4 inset-y-4 flex flex-col justify-between opacity-20 pointer-events-none">
                    <div className="border-t border-white/10 w-full" />
                    <div className="border-t border-white/10 w-full" />
                    <div className="border-t border-white/10 w-full border-dashed" />
                </div>

                <svg 
                    viewBox="0 0 100 100" 
                    preserveAspectRatio="none" 
                    className="w-full h-full overflow-visible"
                >
                    {/* Area fill */}
                    <path
                        d={`M 0,100 L ${points} L 100,100 Z`}
                        fill="url(#gradient)"
                        className="opacity-30"
                    />
                    {/* Line */}
                    <polyline
                        points={points}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="text-indigo-500"
                    />
                    
                    {/* Data Points */}
                    {data.map((d, i) => {
                        const x = (i / (data.length - 1)) * 100;
                        const y = 100 - (d.totalMinutes / maxMinutes) * 100;
                        return (
                            <circle 
                                key={i}
                                cx={x} cy={y} r="2"
                                className="fill-indigo-400"
                            />
                        );
                    })}

                    <defs>
                        <linearGradient id="gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stopColor="rgb(99, 102, 241)" />
                            <stop offset="100%" stopColor="transparent" />
                        </linearGradient>
                    </defs>
                </svg>

                {/* X-Axis Labels */}
                <div className="absolute bottom-1 inset-x-4 flex justify-between">
                    {data.map((d, i) => (
                        <span key={i} className="text-[7px] font-black text-slate-600 uppercase tracking-tighter">
                            {d.label}
                        </span>
                    ))}
                </div>
            </div>
        </div>
    );
};
