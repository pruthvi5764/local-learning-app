
import React from 'react';
import type { Badge } from '@/types';
import { MASTER_BADGES } from '@/lib/badge-engine';
import { cn } from '@/lib/utils';
import * as Icons from 'lucide-react';
import { motion } from 'framer-motion';

interface BadgeVaultProps {
    unlockedBadgeIds: string[];
    className?: string;
}

export const BadgeVault: React.FC<BadgeVaultProps> = ({ unlockedBadgeIds, className }) => {
    return (
        <div className={cn("space-y-6", className)}>
            <div className="flex items-center justify-between">
                <div className="flex flex-col">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">Achievement Vault</span>
                    <span className="text-[8px] font-black text-amber-400 uppercase tracking-widest">Your Learning Milestones</span>
                </div>
                <Icons.Trophy className="h-4 w-4 text-amber-500" />
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                {MASTER_BADGES.map((badge, idx) => {
                    const isUnlocked = unlockedBadgeIds.includes(badge.id);
                    // @ts-ignore
                    const Icon = Icons[badge.icon] || Icons.Award;

                    return (
                        <motion.div
                            key={badge.id}
                            initial={{ scale: 0.8, opacity: 0 }}
                            whileInView={{ scale: 1, opacity: 1 }}
                            viewport={{ once: true }}
                            transition={{ delay: idx * 0.05 }}
                            className="group relative flex flex-col items-center"
                        >
                            <div className={cn(
                                "h-12 w-12 rounded-2xl flex items-center justify-center transition-all duration-500 border relative overflow-hidden",
                                isUnlocked 
                                    ? "bg-amber-500/10 border-amber-500/30 text-amber-500 shadow-lg shadow-amber-500/10" 
                                    : "bg-white/5 border-white/5 text-slate-700 grayscale opacity-40"
                            )}>
                                {isUnlocked && (
                                    <motion.div 
                                        animate={{ rotate: 360 }}
                                        transition={{ repeat: Infinity, duration: 10, ease: "linear" }}
                                        className="absolute inset-0 bg-[conic-gradient(from_0deg,transparent,rgba(245,158,11,0.1),transparent)]" 
                                    />
                                )}
                                <Icon className="h-6 w-6 relative z-10" />
                            </div>
                            
                            {/* Tooltip on hover */}
                            <div className="absolute bottom-full mb-2 w-32 hidden group-hover:block z-50 animate-in fade-in zoom-in-95 duration-200">
                                <div className="bg-slate-900 border border-white/10 p-2 rounded-xl shadow-2xl">
                                    <p className="text-[9px] font-black text-white uppercase tracking-tight leading-none mb-1">{badge.name}</p>
                                    <p className="text-[8px] text-slate-400 leading-tight">{isUnlocked ? badge.description : `Locked: ${badge.condition}`}</p>
                                </div>
                            </div>
                        </motion.div>
                    );
                })}
            </div>
        </div>
    );
};
