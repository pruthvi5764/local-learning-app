
import React from 'react';
import type { Category } from '@/types';
import { cn } from '@/lib/utils';
import { BrainCircuit, Zap, TrendingDown } from 'lucide-react';
import { motion } from 'framer-motion';

interface ResistanceAnalysisProps {
    category: Category;
    className?: string;
}

export const ResistanceAnalysis: React.FC<ResistanceAnalysisProps> = ({ category, className }) => {
    // Calculate efficiency for each topic that has progress > 5%
    const resistanceData = category.topics
        .filter(t => t.progress > 5 && (t.totalTimeSpent || 0) > 0)
        .map(t => {
            const estimated = t.subtopics.reduce((acc, s) => acc + (s.estimatedMinutes || 15), 0);
            const actual = t.totalTimeSpent || 0;
            const efficiency = actual > 0 ? (estimated / actual) : 1;
            return {
                ...t,
                efficiency,
                actual,
                estimated
            };
        })
        .sort((a, b) => a.efficiency - b.efficiency); // Lowest efficiency first (highest resistance)

    if (resistanceData.length === 0) return null;

    return (
        <div className={cn("space-y-6", className)}>
            <div className="flex items-center justify-between">
                <div className="flex flex-col">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">Resistance Analysis</span>
                    <span className="text-[8px] font-black text-rose-400 uppercase tracking-widest">Identifying Cognitive Friction</span>
                </div>
                <motion.div
                    animate={{ rotate: [0, 10, -10, 0] }}
                    transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                >
                    <BrainCircuit className="h-4 w-4 text-rose-500" />
                </motion.div>
            </div>

            <div className="space-y-4">
                {resistanceData.slice(0, 3).map((topic, idx) => (
                    <motion.div 
                        key={topic.id} 
                        initial={{ opacity: 0, x: -20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: idx * 0.1, duration: 0.5, ease: "easeOut" }}
                        className="p-4 rounded-2xl bg-rose-500/5 border border-rose-500/10 space-y-3 relative group overflow-hidden"
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-rose-500/0 via-rose-500/[0.03] to-rose-500/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
                        
                        <div className="flex justify-between items-start relative z-10">
                            <div className="flex items-center gap-2">
                                <TrendingDown className="h-3.5 w-3.5 text-rose-500" />
                                <h4 className="text-xs font-black text-white uppercase tracking-tight">{topic.title}</h4>
                            </div>
                            <span className="text-[10px] font-black text-rose-400">{(topic.efficiency * 100).toFixed(0)}% Efficiency</span>
                        </div>
                        
                        <p className="text-[10px] text-slate-400 font-bold leading-relaxed relative z-10">
                            Requires {topic.actual} mins for unit progress vs {topic.estimated} mins estimated. This is a high-resistance node.
                        </p>

                        <div className="flex items-center gap-2 relative z-10">
                            <motion.div
                                animate={{ scale: [1, 1.2, 1] }}
                                transition={{ repeat: Infinity, duration: 2 }}
                            >
                                <Zap className="h-3 w-3 text-indigo-400" />
                            </motion.div>
                            <span className="text-[8px] font-black text-indigo-400 uppercase tracking-widest">Recommendation: Switch to Deep Learning mode for this module.</span>
                        </div>
                    </motion.div>
                ))}
            </div>
        </div>
    );
};
