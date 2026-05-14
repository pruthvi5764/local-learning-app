import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAppStore } from "@/store/useAppStore";
import { Target, Calendar, Clock, Sparkles } from "lucide-react";
import { toast } from "sonner";

interface SetGoalDialogProps {
    categoryId: string;
    categoryTitle: string;
    currentTargetDate?: number;
    currentDailyMinutes?: number;
    children: React.ReactNode;
}

export function SetGoalDialog({ categoryId, categoryTitle, currentTargetDate, currentDailyMinutes, children }: SetGoalDialogProps) {
    const { setCourseGoal } = useAppStore();
    const [open, setOpen] = useState(false);
    
    // Format initial date for input (YYYY-MM-DD)
    const initialDate = currentTargetDate 
        ? new Date(currentTargetDate).toISOString().split('T')[0] 
        : "";
        
    const [date, setDate] = useState(initialDate);
    const [minutes, setMinutes] = useState(currentDailyMinutes || 60);

    const handleSave = () => {
        if (!date) {
            toast.error("Please select a target date");
            return;
        }
        
        const timestamp = new Date(date).getTime();
        setCourseGoal(categoryId, timestamp, minutes);
        toast.success(`Goal set for ${categoryTitle}!`);
        setOpen(false);
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {children}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[400px] bg-[#0c1025] border-white/10 text-white">
                <DialogHeader>
                    <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center mb-4 border border-indigo-500/20">
                        <Target className="h-6 w-6 text-indigo-400" />
                    </div>
                    <DialogTitle className="text-xl font-bold font-outfit">Set Study Goal</DialogTitle>
                    <p className="text-sm text-slate-400">Define your target for <span className="text-indigo-400 font-bold">{categoryTitle}</span></p>
                </DialogHeader>

                <div className="space-y-6 py-4">
                    <div className="space-y-3">
                        <Label htmlFor="date" className="text-xs font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
                            <Calendar className="h-3 w-3" />
                            Target Completion Date
                        </Label>
                        <Input
                            id="date"
                            type="date"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            className="bg-[#0f1535] border-white/5 text-white focus:border-indigo-500/50 h-11 rounded-xl"
                            min={new Date().toISOString().split('T')[0]}
                        />
                    </div>

                    <div className="space-y-3">
                        <Label htmlFor="minutes" className="text-xs font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
                            <Clock className="h-3 w-3" />
                            Daily Minutes Commitment
                        </Label>
                        <div className="flex items-center gap-4">
                            <Input
                                id="minutes"
                                type="number"
                                value={minutes}
                                onChange={(e) => setMinutes(parseInt(e.target.value) || 0)}
                                className="bg-[#0f1535] border-white/5 text-white focus:border-indigo-500/50 h-11 rounded-xl flex-1"
                                min={5}
                                max={480}
                            />
                            <div className="text-sm text-slate-400 font-medium">min/day</div>
                        </div>
                    </div>

                    <div className="p-4 bg-indigo-500/5 border border-indigo-500/10 rounded-2xl flex items-start gap-4">
                        <Sparkles className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
                        <p className="text-[10px] text-slate-400 leading-relaxed">
                            Our AI will monitor your pace and alert you if you fall behind. Setting a goal increases your commitment score!
                        </p>
                    </div>
                </div>

                <DialogFooter className="pt-2">
                    <Button variant="ghost" onClick={() => setOpen(false)} className="rounded-xl text-slate-400 hover:text-white hover:bg-white/5">
                        Cancel
                    </Button>
                    <Button onClick={handleSave} className="bg-indigo-600 hover:bg-indigo-700 rounded-xl px-8 font-bold shadow-lg shadow-indigo-600/20">
                        Set Target
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
