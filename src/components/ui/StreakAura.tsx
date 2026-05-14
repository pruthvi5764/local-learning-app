
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, Snowflake, Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StreakAuraProps {
    streak: number;
    minutesLearned: number;
    dailyGoal: number;
    className?: string;
}

export const StreakAura: React.FC<StreakAuraProps> = ({ streak, minutesLearned, dailyGoal, className }) => {
    const percentage = (minutesLearned / dailyGoal) * 100;
    const isFire = streak > 0 && percentage >= 100;
    const isIce = streak > 0 && percentage < 100 && minutesLearned > 0;
    
    return (
        <div className={cn("relative flex items-center gap-2", className)}>
            <div className="relative">
                {/* Aura Background */}
                <AnimatePresence>
                    {isFire && (
                        <motion.div
                            initial={{ scale: 0.5, opacity: 0 }}
                            animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
                            exit={{ opacity: 0 }}
                            transition={{ repeat: Infinity, duration: 2 }}
                            className="absolute inset-0 bg-orange-500 blur-xl rounded-full"
                        />
                    )}
                    {isIce && (
                        <motion.div
                            initial={{ scale: 0.5, opacity: 0 }}
                            animate={{ scale: [1, 1.1, 1], opacity: [0.2, 0.4, 0.2] }}
                            exit={{ opacity: 0 }}
                            transition={{ repeat: Infinity, duration: 3 }}
                            className="absolute inset-0 bg-blue-400 blur-xl rounded-full"
                        />
                    )}
                </AnimatePresence>

                {/* Main Icon with Animation */}
                <motion.div
                    animate={isFire ? {
                        y: [0, -4, 0],
                        scale: [1, 1.1, 1]
                    } : isIce ? {
                        rotate: [0, 5, -5, 0]
                    } : {}}
                    transition={{ repeat: Infinity, duration: 2 }}
                    className={cn(
                        "relative z-10 h-8 w-8 rounded-xl flex items-center justify-center border",
                        isFire ? "bg-orange-500/20 border-orange-500/40 text-orange-500" :
                        isIce ? "bg-blue-500/20 border-blue-500/40 text-blue-400" :
                        "bg-white/5 border-white/5 text-slate-500"
                    )}
                >
                    {isFire ? <Flame className="h-5 w-5 fill-current" /> :
                     isIce ? <Snowflake className="h-5 w-5" /> :
                     <Trophy className="h-5 w-5" />}
                </motion.div>

                {/* Particles for Fire */}
                {isFire && (
                    <div className="absolute inset-0 pointer-events-none">
                        {[1, 2, 3].map((p) => (
                            <motion.div
                                key={p}
                                initial={{ y: 0, opacity: 0 }}
                                animate={{ y: -20, opacity: [0, 1, 0], x: (Math.random() - 0.5) * 10 }}
                                transition={{ repeat: Infinity, duration: 1 + Math.random(), delay: p * 0.3 }}
                                className="absolute top-0 left-1/2 h-1 w-1 bg-orange-400 rounded-full"
                            />
                        ))}
                    </div>
                )}
            </div>

            <div className="flex flex-col">
                <div className="flex items-center gap-1">
                    <span className={cn(
                        "text-lg font-black tracking-tighter leading-none",
                        isFire ? "text-orange-500" : isIce ? "text-blue-400" : "text-white"
                    )}>
                        {streak}
                    </span>
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Days</span>
                </div>
                <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest leading-none">
                    {isFire ? "Focus On Fire" : isIce ? "Steady Pacing" : "Build Streak"}
                </span>
            </div>
        </div>
    );
};
