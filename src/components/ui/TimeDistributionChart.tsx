
import React from 'react';
import type { Category } from '@/types';
import { cn } from '@/lib/utils';
import { Clock, AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';

interface TimeDistributionChartProps {
    category: Category;
    className?: string;
}

export const TimeDistributionChart: React.FC<TimeDistributionChartProps> = ({ category, className }) => {
    const topics = [...category.topics]
        .filter(t => (t.totalTimeSpent || 0) > 0 || t.progress > 0)
        .sort((a, b) => (b.totalTimeSpent || 0) - (a.totalTimeSpent || 0))
        .slice(0, 5);

    if (topics.length === 0) return null;

    const maxTime = Math.max(...topics.map(t => {
        const est = t.subtopics.reduce((acc, s) => acc + (s.estimatedMinutes || 15), 0);
        return Math.max(t.totalTimeSpent || 0, est);
    }), 30);

    return (
        <div className={cn("space-y-6", className)}>
            <div className="flex items-center justify-between">
                <div className="flex flex-col">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">Time Distribution</span>
                    <span className="text-[8px] font-black text-indigo-400 uppercase tracking-widest">Actual vs Estimated (Mins)</span>
                </div>
                <motion.div
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                >
                    <Clock className="h-4 w-4 text-slate-600" />
                </motion.div>
            </div>

            <div className="space-y-4">
                {topics.map((topic, idx) => {
                    const actual = topic.totalTimeSpent || 0;
                    const estimated = topic.subtopics.reduce((acc, s) => acc + (s.estimatedMinutes || 15), 0);
                    const actualWidth = (actual / maxTime) * 100;
                    const estimatedWidth = (estimated / maxTime) * 100;
                    const isBottleneck = category.aiMetrics?.bottlenecks.includes(topic.title);

                    return (
                        <div key={topic.id} className="space-y-1.5">
                            <div className="flex justify-between items-center px-1">
                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] font-black text-white truncate max-w-[150px] uppercase tracking-tight">{topic.title}</span>
                                    {isBottleneck && (
                                        <motion.div 
                                            initial={{ scale: 0.8, opacity: 0 }}
                                            animate={{ scale: 1, opacity: 1 }}
                                            className="flex items-center gap-1 bg-rose-500/10 border border-rose-500/20 px-1.5 py-0.5 rounded-sm"
                                        >
                                            <AlertTriangle className="h-2 w-2 text-rose-500" />
                                            <span className="text-[6px] font-black text-rose-400 uppercase">Bottleneck</span>
                                        </motion.div>
                                    )}
                                </div>
                                <span className="text-[9px] font-black text-slate-500">{actual}m / {estimated}m</span>
                            </div>
                            
                            <div className="relative h-2 w-full bg-white/5 rounded-full overflow-hidden">
                                {/* Estimated Bar (Ghostly Background) */}
                                <motion.div 
                                    initial={{ width: 0 }}
                                    whileInView={{ width: `${estimatedWidth}%` }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.8, ease: "easeOut" }}
                                    className="absolute inset-y-0 left-0 bg-white/10 border-r border-white/20"
                                />
                                {/* Actual Bar */}
                                <motion.div 
                                    initial={{ width: 0 }}
                                    whileInView={{ width: `${actualWidth}%` }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 1, ease: "circOut", delay: 0.2 }}
                                    className={cn(
                                        "absolute inset-y-0 left-0 rounded-full overflow-hidden",
                                        actual > estimated * 1.5 ? "bg-rose-500" : "bg-indigo-500",
                                        actual > estimated * 1.2 && actual <= estimated * 1.5 ? "bg-orange-500" : ""
                                    )}
                                >
                                    {/* Shimmer Effect */}
                                    <motion.div 
                                        animate={{ x: ['-100%', '200%'] }}
                                        transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                                        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent w-1/2"
                                    />
                                </motion.div>
                            </div>
                        </div>
                    );
                })}
            </div>
            
            <div className="flex items-center gap-4 pt-2">
                <div className="flex items-center gap-1.5">
                    <div className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                    <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Actual Time</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <div className="h-1.5 w-1.5 rounded-full bg-white/10" />
                    <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Estimated</span>
                </div>
            </div>
        </div>
    );
};
