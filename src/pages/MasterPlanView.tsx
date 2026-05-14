// Master Plan View
// Canonical Step 3: collect StudentInput -> pending MasterCoachingPlan -> confirmed plan

import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { format } from 'date-fns';
import { ArrowLeft, ArrowRight, Calendar, CheckCircle2, Loader2, ShieldCheck, Target } from 'lucide-react';
import { useExamStore } from '@/store/useExamStore';
import { StudentInputDialog } from '@/components/ExamCorner/StudentInputDialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import type { MasterCoachingPlan, StudentInput } from '@/types/examTypes';

function PlanSummary({ plan }: { plan: MasterCoachingPlan }) {
    return (
        <div className="space-y-6">
            <Card className="p-6 bg-white/5 border-white/10">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h2 className="text-2xl font-bold text-white mb-2">{plan.examSummary.examName}</h2>
                        <div className="flex flex-wrap items-center gap-4 text-sm text-slate-400">
                            <span className="flex items-center gap-2">
                                <Calendar className="h-4 w-4" />
                                Exam date: {format(new Date(plan.examSummary.examDate), 'PPP')}
                            </span>
                            <span className="flex items-center gap-2">
                                <Target className="h-4 w-4" />
                                {plan.totalWeeks} weeks total, {plan.bufferWeeks} buffer
                            </span>
                        </div>
                    </div>
                    <Badge variant="outline" className="border-blue-500/30 text-blue-300">
                        {plan.confidenceContext.reliabilityLevel}
                    </Badge>
                </div>
            </Card>

            <div>
                <h3 className="text-xl font-semibold text-white mb-4">Preparation Phases</h3>
                <div className="space-y-4">
                    {plan.phases.map((phase) => (
                        <Card key={phase.phaseNumber} className="p-6 bg-white/5 border-white/10">
                            <div className="flex items-start gap-4">
                                <div className="w-11 h-11 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-300 font-semibold">
                                    {phase.phaseNumber}
                                </div>
                                <div className="flex-1">
                                    <div className="flex flex-wrap items-center gap-3 mb-2">
                                        <h4 className="text-lg font-semibold text-white">{phase.phaseName}</h4>
                                        <Badge variant="outline" className="border-blue-500/30 text-blue-300">
                                            {phase.durationWeeks} weeks
                                        </Badge>
                                    </div>
                                    <p className="text-sm text-slate-300 mb-3">{phase.intent}</p>
                                    <p className="text-sm text-slate-400 mb-4">{phase.focusDescription}</p>
                                    <div className="space-y-2">
                                        {phase.successCriteria.slice(0, 4).map((criterion) => (
                                            <div key={criterion} className="flex items-start gap-2 text-sm text-slate-400">
                                                <CheckCircle2 className="h-3.5 w-3.5 text-green-400 mt-0.5" />
                                                <span>{criterion}</span>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="mt-4 pt-4 border-t border-white/5 text-xs text-slate-500">
                                        {format(new Date(phase.startDate), 'MMM d')} - {format(new Date(phase.endDate), 'MMM d, yyyy')}
                                    </div>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                <Card className="p-6 bg-green-500/5 border-green-500/20">
                    <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-green-400" />
                        Expectations
                    </h3>
                    <div className="space-y-2">
                        {plan.expectationCalibration.map((note) => (
                            <p key={note} className="text-sm text-slate-300">{note}</p>
                        ))}
                    </div>
                </Card>

                <Card className="p-6 bg-yellow-500/5 border-yellow-500/20">
                    <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-yellow-400" />
                        Risk Notes
                    </h3>
                    <div className="space-y-2">
                        {plan.riskNotes.slice(0, 6).map((note) => (
                            <p key={note} className="text-sm text-slate-300">{note}</p>
                        ))}
                    </div>
                </Card>
            </div>
        </div>
    );
}

export default function MasterPlanView() {
    const { examId } = useParams<{ examId: string }>();
    const navigate = useNavigate();
    const {
        getExam,
        getPendingPlan,
        generateCoachingPlan,
        confirmCoachingPlan,
        cancelCoachingPlan
    } = useExamStore();

    const exam = examId ? getExam(examId) : undefined;
    const pendingPlan = examId ? getPendingPlan(examId) : undefined;
    const plan = pendingPlan || exam?.coachingPlan;
    const [showStudentInputDialog, setShowStudentInputDialog] = useState(false);
    const [hasPromptedForInput, setHasPromptedForInput] = useState(false);
    const [generating, setGenerating] = useState(false);

    useEffect(() => {
        if (exam?.analysisReport && !plan && !hasPromptedForInput) {
            setShowStudentInputDialog(true);
            setHasPromptedForInput(true);
        }
    }, [exam?.analysisReport, hasPromptedForInput, plan]);

    const handleStudentInputSubmit = async (studentInput: StudentInput) => {
        if (!examId) return;

        setGenerating(true);
        try {
            await generateCoachingPlan(examId, studentInput);
            setShowStudentInputDialog(false);
            toast.success('Study plan generated');
        } catch (error) {
            console.error('Failed to generate plan:', error);
            toast.error(error instanceof Error ? error.message : 'Could not generate study plan');
        } finally {
            setGenerating(false);
        }
    };

    const handleStartPreparation = () => {
        if (!examId || !pendingPlan) {
            navigate(`/exam/${examId}/dashboard`);
            return;
        }

        try {
            confirmCoachingPlan(examId, 'Student confirmed plan after reviewing timeline');
            toast.success('Study plan activated');
            navigate(`/exam/${examId}/dashboard`);
        } catch (error) {
            console.error('Failed to confirm plan:', error);
            toast.error(error instanceof Error ? error.message : 'Could not activate study plan');
        }
    };

    const handleCancelPendingPlan = () => {
        if (!examId) return;
        cancelCoachingPlan(examId);
        toast.info('Pending plan discarded');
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

    if (!exam.analysisReport) {
        return (
            <div className="min-h-screen bg-slate-950 p-6 flex items-center justify-center">
                <Card className="max-w-lg p-8 bg-white/5 border-white/10 text-center">
                    <h1 className="text-xl font-semibold text-white mb-3">Analysis Required</h1>
                    <p className="text-sm text-slate-400 mb-6">
                        Confirm the forensic analysis before creating a coaching plan.
                    </p>
                    <Button onClick={() => navigate(`/exam/${exam.id}/confirmation`)}>
                        Go to Analysis
                    </Button>
                </Card>
            </div>
        );
    }

    return (
        <div
            className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 px-6 pb-10"
            style={{ paddingTop: 'calc(1.5rem + var(--safe-area-inset-top))' }}
        >
            <div className="max-w-6xl mx-auto space-y-6">
                <Button variant="ghost" onClick={() => navigate(`/exam/${exam.id}/confirmation`)} className="text-slate-300">
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Analysis
                </Button>

                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-white mb-2">Master Coaching Plan</h1>
                        <p className="text-slate-400">Built from the confirmed analysis and your availability.</p>
                    </div>
                    <Button
                        variant="outline"
                        onClick={() => setShowStudentInputDialog(true)}
                        disabled={generating}
                    >
                        Adjust Inputs
                    </Button>
                </div>

                {!plan && (
                    <Card className="p-8 bg-white/5 border-white/10 text-center">
                        <h2 className="text-xl font-semibold text-white mb-3">Student Inputs Needed</h2>
                        <p className="text-sm text-slate-400 mb-6">
                            Tell the planner your weekly availability, pace, stress tolerance, and goal framing before a plan is generated.
                        </p>
                        <Button onClick={() => setShowStudentInputDialog(true)} disabled={generating}>
                            {generating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Target className="h-4 w-4 mr-2" />}
                            Add Student Inputs
                        </Button>
                    </Card>
                )}

                {plan && <PlanSummary plan={plan} />}

                {plan && (
                    <Card className="p-6 bg-blue-500/5 border-blue-500/20">
                        <h3 className="text-lg font-semibold text-white mb-2">
                            {pendingPlan ? 'Ready to activate?' : 'Plan is active'}
                        </h3>
                        <p className="text-sm text-slate-400 mb-5">
                            Daily prep starts from this plan and adapts using completion and fatigue signals.
                        </p>
                        <div className="flex flex-wrap gap-3">
                            <Button onClick={handleStartPreparation} className="bg-green-600 hover:bg-green-700">
                                <CheckCircle2 className="h-4 w-4 mr-2" />
                                {pendingPlan ? 'Confirm And Start Day 1' : 'Open Daily Prep'}
                                <ArrowRight className="h-4 w-4 ml-2" />
                            </Button>
                            {pendingPlan && (
                                <Button variant="outline" onClick={() => setShowStudentInputDialog(true)}>
                                    Adjust Plan Inputs
                                </Button>
                            )}
                            {pendingPlan && (
                                <Button variant="ghost" onClick={handleCancelPendingPlan}>
                                    Cancel Pending Plan
                                </Button>
                            )}
                        </div>
                    </Card>
                )}
            </div>

            <StudentInputDialog
                isOpen={showStudentInputDialog}
                onClose={() => setShowStudentInputDialog(false)}
                onSubmit={handleStudentInputSubmit}
                examName={exam.name}
            />
        </div>
    );
}
