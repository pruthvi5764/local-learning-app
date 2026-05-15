
import React, { useState } from 'react';
import { StudyHeatmap } from './StudyHeatmap';
import { SkillRadarChart } from './SkillRadarChart';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { BarChart3, X, Zap, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const ProductivityAnalyticsModal: React.FC<{ trigger?: React.ReactNode }> = ({ trigger }) => {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                {trigger || (
                    <Button 
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 hover:border-indigo-500/50 transition-all group"
                    >
                        <BarChart3 className="h-3.5 w-3.5 text-indigo-400 group-hover:scale-110 transition-transform" />
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="max-w-4xl bg-black/95 border-white/10 backdrop-blur-2xl rounded-[3rem] p-0 overflow-hidden shadow-2xl">
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-transparent to-rose-500/5 pointer-events-none" />
                
                <DialogHeader className="p-8 border-b border-white/5 bg-white/5 flex flex-row items-center justify-between space-y-0">
                    <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                            <Sparkles className="h-6 w-6 text-indigo-400" />
                        </div>
                        <div>
                            <DialogTitle className="text-2xl font-black text-white tracking-tighter uppercase">Productivity <span className="text-indigo-500">Analytics</span></DialogTitle>
                            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Real-time Performance Metrics</p>
                        </div>
                    </div>
                </DialogHeader>

                <div className="p-8 max-h-[80vh] overflow-y-auto scrollbar-hide">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-4">
                            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-2">Intensity Grid</h4>
                            <StudyHeatmap />
                        </div>
                        <div className="space-y-4">
                            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-2">Competency Radar</h4>
                            <SkillRadarChart />
                        </div>
                    </div>

                    <div className="mt-8 p-6 rounded-3xl bg-indigo-500/5 border border-indigo-500/10 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="h-10 w-10 rounded-xl bg-indigo-500/20 flex items-center justify-center">
                                <Zap className="h-5 w-5 text-indigo-400" />
                            </div>
                            <div>
                                <p className="text-xs font-black text-white uppercase tracking-widest">Automatic Tracking Active</p>
                                <p className="text-[10px] text-slate-500 font-bold uppercase">Focus time is analyzed based on active learning sessions.</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20">
                            <div className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-pulse" />
                            <span className="text-[8px] font-black text-indigo-400 uppercase tracking-widest">Live Syncing</span>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};
