
import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';

export const SkillRadarChart: React.FC = () => {
    const { categories } = useAppStore();

    // Prepare data (Top 5-6 categories for best visual)
    const chartData = useMemo(() => {
        return categories.slice(0, 6).map(cat => ({
            subject: cat.title.length > 12 ? cat.title.substring(0, 10) + '..' : cat.title,
            value: cat.totalProgress || 10, // Min 10% for visibility
            color: cat.priority === 'high' ? '#f43f5e' : '#6366f1'
        }));
    }, [categories]);

    const numAxes = chartData.length;
    const radius = 80;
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

    if (numAxes < 3) return null; // Radar needs at least 3 points

    return (
        <div className="p-8 rounded-[2.5rem] bg-[#0d0d0d] border border-white/5 shadow-2xl flex flex-col items-center">
            <div className="w-full mb-6">
                <h3 className="text-xl font-black text-white tracking-tighter uppercase">Mastery <span className="text-indigo-500">Radar</span></h3>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Skill distribution across domains</p>
            </div>

            <div className="relative w-full max-w-[240px] aspect-square">
                <svg viewBox="0 0 200 200" className="w-full h-full overflow-visible">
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
                                className="stroke-white/5 stroke-[0.5]"
                            />
                        );
                    })}

                    {/* Data Polygon */}
                    <motion.polygon
                        initial={{ opacity: 0, scale: 0 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 1, ease: "easeOut" }}
                        points={dataPath}
                        className="fill-indigo-500/20 stroke-indigo-500 stroke-[2] drop-shadow-[0_0_10px_rgba(99,102,241,0.3)]"
                    />

                    {/* Data Points */}
                    {chartData.map((d, i) => {
                        const { x, y } = getCoords(i, d.value, numAxes);
                        return (
                            <motion.circle
                                key={i}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.5 + i * 0.1 }}
                                cx={x}
                                cy={y}
                                r="3"
                                className="fill-white stroke-indigo-500 stroke-1"
                            />
                        );
                    })}

                    {/* Labels */}
                    {chartData.map((d, i) => {
                        const { x, y } = getCoords(i, 115, numAxes);
                        return (
                            <text
                                key={i}
                                x={x}
                                y={y}
                                textAnchor="middle"
                                className="fill-slate-500 text-[6px] font-black uppercase tracking-tighter"
                            >
                                {d.subject}
                            </text>
                        );
                    })}
                </svg>
            </div>

            <div className="w-full mt-8 grid grid-cols-2 gap-3">
                {chartData.slice(0, 4).map((d, i) => (
                    <div key={i} className="flex items-center gap-2 bg-white/5 p-2 rounded-xl border border-white/5">
                        <div className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                        <div className="flex flex-col">
                            <span className="text-[7px] text-slate-500 font-black uppercase leading-none">{d.subject}</span>
                            <span className="text-[10px] text-white font-black">{d.value}%</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};
