
import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';
import { Sparkles, Target, Zap } from 'lucide-react';

export const SkillRadarChart: React.FC = () => {
    const { categories } = useAppStore();

    // Prepare data (Top 6 categories for best visual)
    const chartData = useMemo(() => {
        return categories
            .filter(c => c.id !== 'quick-notes-category')
            .slice(0, 6)
            .map(cat => ({
                subject: cat.title.length > 12 ? cat.title.substring(0, 10) + '..' : cat.title,
                value: cat.totalProgress || 10,
                fullTitle: cat.title,
                priority: cat.priority
            }));
    }, [categories]);

    const numAxes = chartData.length;
    const radius = 75;
    const centerX = 100;
    const centerY = 100;

    // Helper to get coordinates
    const getCoords = (index: number, val: number, total: number) => {
        const angle = (Math.PI * 2 * index) / total - Math.PI / 2;
        const dist = (val / 100) * radius;
        return {
            x: centerX + Math.cos(angle) * dist,
            y: centerY + Math.sin(angle) * dist
        };
    };

    // Background polygons (grid)
    const gridLevels = [25, 50, 75, 100];
    const gridPaths = gridLevels.map(level => {
        return chartData.map((_, i) => {
            const { x, y } = getCoords(i, level, numAxes);
            return `${x},${y}`;
        }).join(' ');
    });

    // Data path
    const dataPath = chartData.map((d, i) => {
        const { x, y } = getCoords(i, d.value, numAxes);
        return `${x},${y}`;
    }).join(' ');

    if (numAxes < 3) {
        return (
            <div className="p-8 rounded-[2.5rem] bg-[#0d0d0d] border border-white/5 shadow-2xl flex flex-col items-center justify-center min-h-[300px]">
                <Target className="h-12 w-12 text-slate-700 mb-4" />
                <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em] text-center">Add more roadmaps to<br/>activate radar analysis</p>
            </div>
        );
    }

    return (
        <div className="p-6 rounded-[2.5rem] bg-[#0d0d0d] border border-white/5 shadow-2xl overflow-hidden relative group">
            <div className="absolute top-0 left-0 w-32 h-32 bg-indigo-500/5 blur-[60px] rounded-full pointer-events-none" />
            
            <div className="flex items-center justify-between mb-4">
                <div>
                    <h3 className="text-xl font-black text-white tracking-tighter uppercase">Mastery <span className="text-indigo-500">Radar</span></h3>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Cross-Domain Competency</p>
                </div>
                <div className="h-8 w-8 rounded-xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
                    <Zap className="h-4 w-4 text-indigo-400" />
                </div>
            </div>

            <div className="relative w-full aspect-square flex items-center justify-center">
                <svg viewBox="0 0 200 200" className="w-full h-full overflow-visible drop-shadow-[0_0_20px_rgba(99,102,241,0.1)]">
                    <defs>
                        <linearGradient id="radarGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.4" />
                            <stop offset="100%" stopColor="#818cf8" stopOpacity="0.1" />
                        </linearGradient>
                    </defs>

                    {/* Grid Levels */}
                    {gridPaths.map((path, i) => (
                        <polygon
                            key={i}
                            points={path}
                            className="fill-none stroke-white/5 stroke-[0.5]"
                        />
                    ))}

                    {/* Axes */}
                    {chartData.map((_, i) => {
                        const { x, y } = getCoords(i, 100, numAxes);
                        return (
                            <line
                                key={i}
                                x1={centerX}
                                y1={centerY}
                                x2={x}
                                y2={y}
                                className="stroke-white/5 stroke-[0.5] stroke-dasharray-[2,2]"
                            />
                        );
                    })}

                    {/* Data Polygon */}
                    <motion.polygon
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 1.2, ease: "circOut" }}
                        points={dataPath}
                        className="fill-[url(#radarGradient)] stroke-indigo-500 stroke-[1.5] drop-shadow-[0_0_15px_rgba(99,102,241,0.4)]"
                    />

                    {/* Data Points */}
                    {chartData.map((d, i) => {
                        const { x, y } = getCoords(i, d.value, numAxes);
                        return (
                            <g key={i}>
                                <motion.circle
                                    initial={{ r: 0 }}
                                    animate={{ r: 3 }}
                                    transition={{ delay: 1 + i * 0.1 }}
                                    cx={x}
                                    cy={y}
                                    className="fill-indigo-400 stroke-black stroke-1"
                                />
                                <motion.circle
                                    initial={{ r: 0, opacity: 0 }}
                                    animate={{ r: 6, opacity: [0, 0.5, 0] }}
                                    transition={{ delay: 1 + i * 0.1, duration: 2, repeat: Infinity }}
                                    cx={x}
                                    cy={y}
                                    className="fill-indigo-400"
                                />
                            </g>
                        );
                    })}

                    {/* Labels */}
                    {chartData.map((d, i) => {
                        const { x, y } = getCoords(i, 118, numAxes);
                        const angle = (Math.PI * 2 * i) / numAxes - Math.PI / 2;
                        const isRight = Math.abs(angle) < Math.PI / 2;
                        
                        return (
                            <text
                                key={i}
                                x={x}
                                y={y}
                                textAnchor={Math.abs(Math.cos(angle)) < 0.1 ? "middle" : (Math.cos(angle) > 0 ? "start" : "end")}
                                className="fill-slate-400 text-[6px] font-black uppercase tracking-tighter"
                            >
                                {d.subject}
                            </text>
                        );
                    })}
                </svg>
            </div>

            <div className="mt-6 space-y-2">
                <div className="flex items-center justify-between">
                    <span className="text-[8px] text-slate-500 font-black uppercase tracking-widest">Balanced Mastery</span>
                    <span className="text-[10px] text-indigo-400 font-black italic">OPTIMAL</span>
                </div>
                <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                    <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: "85%" }}
                        className="h-full bg-gradient-to-r from-indigo-600 to-indigo-400"
                    />
                </div>
            </div>
        </div>
    );
};
