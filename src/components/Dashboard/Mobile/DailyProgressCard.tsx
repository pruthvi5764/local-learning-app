import { useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import { motion } from "framer-motion";
import { Target, Zap, Trophy, ChevronRight, Clock } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";

export function DailyProgressCard() {
    const { userProgress, setDailyGoal } = useAppStore();
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [tempGoal, setTempGoal] = useState(userProgress.dailyGoalMinutes);

    // Calculate progress
    const percentage = Math.min(100, Math.round((userProgress.minutesLearnedToday / userProgress.dailyGoalMinutes) * 100));

    // Circular progress calculations
    const radius = 32;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (percentage / 100) * circumference;

    const handleSaveGoal = () => {
        setDailyGoal(tempGoal);
        setIsDialogOpen(false);
    };

    return (
        <>
            <motion.div
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                    setTempGoal(userProgress.dailyGoalMinutes);
                    setIsDialogOpen(true);
                }}
                id="daily-progress-card"
                className="relative overflow-hidden rounded-[2.5rem] p-6 mb-6 mx-4 cursor-pointer"
            >
                {/* Dynamic Background */}
                <div className="absolute inset-0 bg-slate-900 dark:bg-black">
                    {/* Static safe background */}
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-900/20 to-purple-900/20" />
                </div>

                {/* Content Overlay */}
                <div className="relative z-10 text-white">
                    <div className="flex items-start justify-between mb-4">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <div className="p-1.5 rounded-full bg-white/10 backdrop-blur-md">
                                    <Target className="h-3.5 w-3.5 text-blue-400" />
                                </div>
                                <span className="text-xs font-bold tracking-wider text-blue-300 uppercase">Daily Goal</span>
                            </div>
                            <h3 className="text-3xl font-bold tracking-tight">
                                {percentage}% <span className="text-lg text-slate-400 font-medium">Done</span>
                            </h3>
                        </div>

                        {/* Circular Progress Indicator */}
                        <div className="relative h-16 w-16">
                            {/* Background Circle */}
                            <svg className="h-full w-full transform -rotate-90">
                                <circle
                                    cx="32"
                                    cy="32"
                                    r={radius}
                                    stroke="currentColor"
                                    strokeWidth="6"
                                    fill="transparent"
                                    className="text-slate-800"
                                />
                                {/* Animated Progress Circle */}
                                <motion.circle
                                    initial={{ strokeDashoffset: circumference }}
                                    animate={{ strokeDashoffset }}
                                    transition={{ duration: 1.5, ease: "easeOut", delay: 0.5 }}
                                    cx="32"
                                    cy="32"
                                    r={radius}
                                    stroke="url(#gradient)"
                                    strokeWidth="6"
                                    strokeLinecap="round"
                                    fill="transparent"
                                    strokeDasharray={circumference}
                                />
                                {/* Gradient Definition */}
                                <defs>
                                    <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                        <stop offset="0%" stopColor="#3b82f6" />
                                        <stop offset="100%" stopColor="#a855f7" />
                                    </linearGradient>
                                </defs>
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <Zap className="h-5 w-5 text-white fill-white" />
                            </div>
                        </div>
                    </div>

                    {/* Bottom Stats */}
                    <div className="flex items-center gap-3 mt-4 pt-4 border-t border-white/5">
                        <div className="flex-1">
                            <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold mb-0.5">Time Spent</p>
                            <p className="text-sm font-bold">{userProgress.minutesLearnedToday} / {userProgress.dailyGoalMinutes} min</p>
                        </div>

                        <div className="w-px h-8 bg-white/10" />

                        <div className="flex-1 pl-2">
                            <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold mb-0.5">Current Streak</p>
                            <div className="flex items-center gap-1.5">
                                <Trophy className="h-3.5 w-3.5 text-purple-400" />
                                <p className="text-sm font-bold text-purple-100">{userProgress.streak} Days</p>
                            </div>
                        </div>

                        <button className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors">
                            <ChevronRight className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            </motion.div>

            {/* Set Goal Dialog */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="w-[90%] rounded-3xl bg-slate-900 border-slate-800 text-white">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Target className="h-5 w-5 text-blue-400" />
                            Set Daily Goal
                        </DialogTitle>
                        <DialogDescription className="text-slate-400">
                            How many minutes do you want to learn today?
                        </DialogDescription>
                    </DialogHeader>

                    <div className="py-6">
                        <div className="flex items-center justify-between mb-6">
                            <span className="text-4xl font-bold text-blue-400">{tempGoal}</span>
                            <span className="text-sm text-slate-400 font-medium uppercase tracking-wider">Minutes</span>
                        </div>

                        <Slider
                            value={[tempGoal]}
                            onValueChange={(vals) => setTempGoal(vals[0])}
                            max={120}
                            min={5}
                            step={5}
                            className="py-4"
                        />

                        <div className="flex justify-between text-xs text-slate-500 mt-2 font-medium">
                            <span>5 min</span>
                            <span>60 min</span>
                            <span>120 min</span>
                        </div>
                    </div>

                    <DialogFooter className="flex-row gap-2">
                        <Button
                            variant="ghost"
                            onClick={() => setIsDialogOpen(false)}
                            className="flex-1 text-slate-400 hover:text-white hover:bg-white/10"
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSaveGoal}
                            className="flex-1 bg-blue-600 hover:bg-blue-500 text-white"
                        >
                            Save Goal
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
