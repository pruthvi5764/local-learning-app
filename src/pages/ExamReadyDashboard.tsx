import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarClock, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DailyTaskView } from '@/components/ExamCorner/DailyTaskView';
import { useExamStore } from '@/store/useExamStore';
import { toast } from 'sonner';
import type { DailyExecutionView } from '@/types/examTypes';

export default function ExamReadyDashboard() {
    const { examId } = useParams<{ examId: string }>();
    const navigate = useNavigate();
    const {
        getExam,
        getWorkflowStatus,
        generateDailyTasks,
        recordTaskCompletion,
        recordFatigueSignal
    } = useExamStore();

    const exam = examId ? getExam(examId) : undefined;
    const status = examId ? getWorkflowStatus(examId) : 'blocked';
    const [dailyView, setDailyView] = useState<DailyExecutionView | null>(null);

    useEffect(() => {
        if (!examId) {
            setDailyView(null);
            return;
        }

        setDailyView(generateDailyTasks(examId));
    }, [examId, exam?.coachingPlan?.planState.confirmedAt, exam?.executionState?.isPaused, generateDailyTasks]);

    const handleTaskComplete = (taskId: string, timeSpent: number) => {
        if (!examId) return;
        recordTaskCompletion(examId, taskId, timeSpent);
        toast.success('Task completion recorded');
    };

    const handleFatigueReport = (level: 'low' | 'medium' | 'high') => {
        if (!examId) return;
        recordFatigueSignal(examId, level);
        toast.success('Energy check saved');
    };

    if (!exam) {
        return (
            <div className="min-h-screen bg-slate-950 p-6 flex items-center justify-center">
                <Card className="p-8 bg-white/5 border-white/10 text-center">
                    <p className="text-white mb-4">Exam not found</p>
                    <Button variant="outline" onClick={() => navigate('/exam-corner')}>
                        Back to Exam Corner
                    </Button>
                </Card>
            </div>
        );
    }

    if (!dailyView) {
        const actionPath = status === 'plan' ? `/exam/${exam.id}/plan` : `/exam/${exam.id}/confirmation`;
        const actionLabel = status === 'plan' ? 'Open Plan' : 'Review Analysis';

        return (
            <div
                className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 px-6 flex items-center justify-center"
                style={{ paddingTop: 'calc(1.5rem + var(--safe-area-inset-top))' }}
            >
                <Card className="max-w-lg p-8 bg-white/5 border-white/10 text-center">
                    <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-300">
                        <CalendarClock className="h-6 w-6" />
                    </div>
                    <h1 className="text-xl font-semibold text-white mb-3">Daily Prep Is Not Available Yet</h1>
                    <p className="text-sm text-slate-400 mb-6">
                        This exam needs a confirmed analysis and accepted coaching plan before daily tasks can run.
                    </p>
                    <div className="flex justify-center gap-3">
                        <Button onClick={() => navigate(actionPath)}>
                            {actionLabel}
                        </Button>
                        <Button variant="ghost" onClick={() => navigate('/exam-corner')}>
                            Exam Corner
                        </Button>
                    </div>
                </Card>
            </div>
        );
    }

    return (
        <div
            className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 px-4 pb-10"
            style={{ paddingTop: 'calc(1.5rem + var(--safe-area-inset-top))' }}
        >
            <div className="max-w-5xl mx-auto">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                    <Button variant="ghost" onClick={() => navigate('/exam-corner')} className="text-slate-300">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Exam Corner
                    </Button>
                    <div className="flex items-center gap-2 text-sm text-green-300">
                        <CheckCircle2 className="h-4 w-4" />
                        Daily execution active
                    </div>
                </div>

                <Card className="mb-6 p-6 bg-white/5 border-white/10">
                    <h1 className="text-3xl font-bold text-white mb-2">{exam.name}</h1>
                    <p className="text-slate-400">
                        Today's tasks are generated from your accepted coaching plan and recent prep signals.
                    </p>
                </Card>

                <div className="rounded-lg bg-white">
                    <DailyTaskView
                        dailyView={dailyView}
                        onTaskComplete={handleTaskComplete}
                        onFatigueReport={handleFatigueReport}
                    />
                </div>
            </div>
        </div>
    );
}
