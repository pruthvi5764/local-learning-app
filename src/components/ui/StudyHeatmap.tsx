
import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useAppStore } from '@/store/useAppStore';
import { format, subDays, isSameDay, startOfMonth, eachDayOfInterval, endOfMonth } from 'date-fns';
import { cn } from '@/lib/utils';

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

    // Generate last 30 days
    const days = useMemo(() => {
        const result = [];
        for (let i = 29; i >= 0; i--) {
            result.push(subDays(new Date(), i));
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
        'bg-indigo-400'         // 4: Ultra
    ];

    return (
        <div className="p-6 rounded-[2.5rem] bg-[#0d0d0d] border border-white/5 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h3 className="text-xl font-black text-white tracking-tighter uppercase">Productivity <span className="text-indigo-500">Heatmap</span></h3>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Consistency over last 30 days</p>
                </div>
                <div className="flex items-center gap-1">
                    <span className="text-[8px] text-slate-600 font-bold uppercase">Less</span>
                    <div className="flex gap-1">
                        {colors.map((c, i) => (
                            <div key={i} className={cn("w-2 h-2 rounded-sm", c)} />
                        ))}
                    </div>
                    <span className="text-[8px] text-slate-600 font-bold uppercase">More</span>
                </div>
            </div>

            <div className="grid grid-cols-10 gap-2">
                {days.map((day, idx) => {
                    const dateKey = format(day, 'yyyy-MM-dd');
                    const minutes = dailyData[dateKey] || 0;
                    const intensity = getIntensity(minutes);

                    return (
                        <motion.div
                            key={idx}
                            title={`${format(day, 'MMM dd')}: ${minutes} mins focused`}
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ delay: idx * 0.02 }}
                            className={cn(
                                "aspect-square rounded-md transition-all cursor-pointer hover:ring-2 hover:ring-indigo-500/50",
                                colors[intensity]
                            )}
                        />
                    );
                })}
            </div>

            <div className="mt-6 pt-6 border-t border-white/5 flex items-center justify-between">
                <div className="flex flex-col">
                    <span className="text-[8px] text-slate-500 font-black uppercase tracking-widest">Total Focused Sessions</span>
                    <span className="text-lg font-black text-white">{Object.keys(dailyData).length} Days</span>
                </div>
                <div className="text-right">
                    <span className="text-[8px] text-slate-500 font-black uppercase tracking-widest">Current Momentum</span>
                    <div className="flex items-center gap-1 justify-end">
                        <div className="h-1 w-1 rounded-full bg-green-500 animate-pulse" />
                        <span className="text-sm font-black text-green-400">High Velocity</span>
                    </div>
                </div>
            </div>
        </div>
    );
};
