
import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useAppStore } from '@/store/useAppStore';
import { format, subDays, startOfWeek, addDays, isSameDay } from 'date-fns';
import { cn } from '@/lib/utils';
import { 
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";

export const StudyHeatmap: React.FC = () => {
    const { categories } = useAppStore();

    // Aggregate sessions by date
    const dailyData = useMemo(() => {
        const data: Record<string, number> = {};
        
        categories.forEach(cat => {
            cat.studySessions?.forEach(session => {
                const dateKey = format(new Date(session.timestamp), 'yyyy-MM-dd');
                data[dateKey] = (data[dateKey] || 0) + session.durationMinutes;
            });
        });
        
        return data;
    }, [categories]);

    // Generate last 28 days (4 weeks) for a perfect 7x4 or 7x5 grid
    // To match GitHub style, we want columns of weeks
    const weeks = useMemo(() => {
        const result = [];
        const today = new Date();
        const startOfThisWeek = startOfWeek(today, { weekStartsOn: 1 }); // Monday start
        
        // Let's show 5 weeks
        for (let w = 4; w >= 0; w--) {
            const weekStart = subDays(startOfThisWeek, w * 7);
            const weekDays = [];
            for (let d = 0; d < 7; d++) {
                weekDays.push(addDays(weekStart, d));
            }
            result.push(weekDays);
        }
        return result;
    }, []);

    const getIntensity = (minutes: number) => {
        if (minutes === 0) return 0;
        if (minutes < 15) return 1;
        if (minutes < 45) return 2;
        if (minutes < 90) return 3;
        return 4;
    };

    const colors = [
        'bg-white/5',           // 0: None
        'bg-indigo-500/20',     // 1: Low
        'bg-indigo-500/40',     // 2: Med
        'bg-indigo-500/70',     // 3: High
        'bg-indigo-400 shadow-[0_0_10px_rgba(129,140,248,0.4)]' // 4: Ultra
    ];

    const dayLabels = ['M', '', 'W', '', 'F', '', 'S'];

    const streak = useMemo(() => {
        let count = 0;
        const today = new Date();
        for (let i = 0; i < 365; i++) {
            const dateKey = format(subDays(today, i), 'yyyy-MM-dd');
            if (dailyData[dateKey]) {
                count++;
            } else if (i > 0) {
                break;
            }
        }
        return count;
    }, [dailyData]);

    const totalMinutes = useMemo(() => {
        return Object.values(dailyData).reduce((acc, val) => acc + val, 0);
    }, [dailyData]);

    return (
        <div className="p-6 rounded-[2.5rem] bg-[#0d0d0d] border border-white/5 shadow-2xl overflow-hidden relative group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 blur-[60px] rounded-full pointer-events-none" />
            
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h3 className="text-xl font-black text-white tracking-tighter uppercase">Productivity <span className="text-indigo-500">Heatmap</span></h3>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">GitHub-Style Intensity Grid</p>
                </div>
                <div className="flex items-center gap-1.5 bg-white/5 p-2 rounded-xl border border-white/5">
                    <span className="text-[7px] text-slate-600 font-black uppercase tracking-tight mr-1">Less</span>
                    <div className="flex gap-1">
                        {colors.map((c, i) => (
                            <div key={i} className={cn("w-2 h-2 rounded-sm", c)} />
                        ))}
                    </div>
                    <span className="text-[7px] text-slate-600 font-black uppercase tracking-tight ml-1">More</span>
                </div>
            </div>

            <div className="flex gap-3">
                {/* Y-Axis Labels */}
                <div className="flex flex-col justify-between py-1">
                    {dayLabels.map((label, i) => (
                        <span key={i} className="text-[8px] font-black text-slate-600 h-3 flex items-center">{label}</span>
                    ))}
                </div>

                {/* The Grid */}
                <TooltipProvider>
                    <div className="flex-1 flex gap-1.5">
                        {weeks.map((week, weekIdx) => (
                            <div key={weekIdx} className="flex flex-col gap-1.5">
                                {week.map((day, dayIdx) => {
                                    const dateKey = format(day, 'yyyy-MM-dd');
                                    const minutes = dailyData[dateKey] || 0;
                                    const intensity = getIntensity(minutes);
                                    const isToday = isSameDay(day, new Date());

                                    return (
                                        <Tooltip key={dayIdx}>
                                            <TooltipTrigger asChild>
                                                <motion.div
                                                    initial={{ scale: 0, opacity: 0 }}
                                                    animate={{ scale: 1, opacity: 1 }}
                                                    transition={{ 
                                                        delay: (weekIdx * 7 + dayIdx) * 0.01,
                                                        type: "spring",
                                                        stiffness: 260,
                                                        damping: 20 
                                                    }}
                                                    className={cn(
                                                        "w-3 h-3 md:w-4 md:h-4 rounded-sm transition-all cursor-crosshair relative",
                                                        colors[intensity],
                                                        isToday && "ring-1 ring-indigo-300 ring-offset-1 ring-offset-black",
                                                        intensity > 0 && "hover:scale-125 hover:z-10"
                                                    )}
                                                />
                                            </TooltipTrigger>
                                            <TooltipContent className="bg-black/90 border-white/10 backdrop-blur-md text-white text-[10px] p-2 rounded-lg shadow-2xl">
                                                <div className="flex flex-col gap-1">
                                                    <span className="font-black uppercase tracking-widest text-indigo-400">{format(day, 'EEEE, MMM do')}</span>
                                                    <span className="font-bold">{minutes} Minutes Focused</span>
                                                </div>
                                            </TooltipContent>
                                        </Tooltip>
                                    );
                                })}
                            </div>
                        ))}
                    </div>
                </TooltipProvider>
            </div>

            <div className="mt-8 pt-6 border-t border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="flex flex-col">
                        <span className="text-[8px] text-slate-500 font-black uppercase tracking-widest mb-1">Active Streak</span>
                        <div className="flex items-baseline gap-1">
                            <span className="text-xl font-black text-white italic">{streak.toString().padStart(2, '0')}</span>
                            <span className="text-[8px] text-indigo-400 font-black uppercase tracking-tighter">Days</span>
                        </div>
                    </div>
                    <div className="h-8 w-px bg-white/5" />
                    <div className="flex flex-col">
                        <span className="text-[8px] text-slate-500 font-black uppercase tracking-widest mb-1">Total Focus</span>
                        <div className="flex items-baseline gap-1">
                            <span className="text-xl font-black text-white italic">{(totalMinutes / 60).toFixed(1)}</span>
                            <span className="text-[8px] text-indigo-400 font-black uppercase tracking-tighter">Hours</span>
                        </div>
                    </div>
                </div>

                
                <div className="flex -space-x-2">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="h-6 w-6 rounded-full border-2 border-[#0d0d0d] bg-indigo-500/20 flex items-center justify-center">
                            <div className="h-1 w-1 rounded-full bg-indigo-400" />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};
