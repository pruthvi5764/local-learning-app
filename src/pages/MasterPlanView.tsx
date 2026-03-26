// Master Plan View
// Shows the full journey at a glance - commitment phase

import { format } from 'date-fns';
import { Calendar, Target, CheckCircle2, ArrowRight, ShieldCheck } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useExamStore } from '@/store/useExamStore';
import type { MasterCoachingPlan } from '@/types/examTypes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function MasterPlanView() {
    const { examId } = useParams<{ examId: string }>();
    const navigate = useNavigate();
    const { getExam, generateCoachingPlan: generatePlanAction, confirmCoachingPlan, getPendingPlan } = useExamStore();
    const exam = getExam(examId!);

    const [masterPlan, setMasterPlan] = useState<MasterCoachingPlan | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadPlan = async () => {
            if (exam && exam.isConfirmed) {
                // Check if already pending
                const existingPending = getPendingPlan(examId!);
                if (existingPending) {
                    setMasterPlan(existingPending);
                    setLoading(false);
                    return;
                }

                // Generate new master plan via store
                try {
                    const plan = await generatePlanAction(examId!, {
                        availableDaysPerWeek: 6,
                        dailyTimeRange: { min: 120, max: 240 }, // Default 2-4 hours
                        pacePreference: 'medium',
                        stressTolerance: 'medium',
                        goalFraming: 'rank-optimization'
                    });
                    setMasterPlan(plan);
                } catch (err) {
                    console.error("Failed to generate plan:", err);
                } finally {
                    setLoading(false);
                }
            }
        };
        loadPlan();
    }, [exam, examId, generatePlanAction, getPendingPlan]);

    if (!exam) return <div className="text-white p-10">Exam not found</div>;
    if (!exam.isConfirmed) return <div className="text-white p-10">Please confirm exam analysis first</div>;
    if (loading || !masterPlan) return <div className="text-white p-10">Generating master plan...</div>;

    const handleStartPreparation = () => {
        if (masterPlan) {
            confirmCoachingPlan(examId!, "Student confirmed initial plan");
            navigate(`/exam/${examId}/dashboard`);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-white mb-2">
                        🎓 Master Coaching Plan
                    </h1>
                    <p className="text-slate-400">
                        Your complete journey from Day 1 to Exam Ready
                    </p>
                </div>

                {/* Exam Overview */}
                <Card className="p-6 bg-white/5 border-white/10 mb-8">
                    <div className="flex justify-between items-start">
                        <div>
                            <h2 className="text-2xl font-bold text-white mb-2">{exam.name}</h2>
                            <div className="flex items-center gap-4 text-sm text-slate-400">
                                <div className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4" />
                                    Exam Date: {format(new Date(exam.examDate), 'PPP')}
                                </div>
                                <div className="flex items-center gap-2">
                                    <Target className="h-4 w-4" />
                                    {masterPlan.totalWeeks} weeks total ({masterPlan.bufferWeeks} buffer)
                                </div>
                            </div>
                        </div>
                    </div>
                </Card>

                {/* Phases Timeline */}
                <div className="mb-8">
                    <h3 className="text-xl font-semibold text-white mb-4">Preparation Phases</h3>

                    <div className="space-y-4">
                        {masterPlan.phases.map((phase) => (
                            <Card key={phase.phaseNumber} className="p-6 bg-white/5 border-white/10 hover:bg-white/10 transition-all">
                                <div className="flex items-start gap-4">
                                    <div className="flex-shrink-0">
                                        <div className="w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-400 font-bold">
                                            {phase.phaseNumber}
                                        </div>
                                    </div>

                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-2">
                                            <h4 className="text-lg font-semibold text-white">{phase.phaseName}</h4>
                                            <Badge variant="outline" className="border-blue-500/30 text-blue-400">
                                                {phase.durationWeeks} weeks
                                            </Badge>
                                        </div>

                                        <p className="text-slate-300 text-sm mb-3 italic">
                                            "{phase.intent}"
                                        </p>

                                        <div className="space-y-1 mb-3">
                                            <p className="text-xs text-slate-500 font-semibold uppercase">Key Focus:</p>
                                            <p className="text-sm text-slate-300">{phase.focusDescription}</p>
                                        </div>

                                        <div className="space-y-2">
                                            <p className="text-xs text-slate-500 font-semibold uppercase">Success Criteria:</p>
                                            {phase.successCriteria.map((obj, i) => (
                                                <div key={i} className="flex items-start gap-2 text-sm text-slate-400">
                                                    <CheckCircle2 className="h-3 w-3 text-green-500/70 flex-shrink-0 mt-1" />
                                                    {obj}
                                                </div>
                                            ))}
                                        </div>

                                        <div className="mt-4 pt-4 border-t border-white/5 flex items-center gap-2 text-xs text-slate-500">
                                            <Calendar className="h-3 w-3" />
                                            {format(new Date(phase.startDate), 'MMM d')} - {format(new Date(phase.endDate), 'MMM d, yyyy')}
                                        </div>
                                    </div>
                                </div>
                            </Card>
                        ))}
                    </div>
                </div>

                {/* Expectations & Risk */}
                <div className="mb-8 grid md:grid-cols-2 gap-6">
                    <Card className="p-6 bg-green-500/5 border-green-500/20">
                        <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                            <ShieldCheck className="h-4 w-4 text-green-400" />
                            Expectations
                        </h3>
                        <ul className="space-y-2">
                            {masterPlan.expectationCalibration.map((note, i) => (
                                <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                                    <span className="text-green-500 mr-2">•</span> {note}
                                </li>
                            ))}
                        </ul>
                    </Card>

                    <Card className="p-6 bg-yellow-500/5 border-yellow-500/20">
                        <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                            <ShieldCheck className="h-4 w-4 text-yellow-500" />
                            Risk Factors
                        </h3>
                        <ul className="space-y-2">
                            {masterPlan.riskNotes.slice(0, 5).map((note, i) => (
                                <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                                    <span className="text-yellow-500 mr-2">•</span> {note}
                                </li>
                            ))}
                        </ul>
                    </Card>
                </div>

                {/* Commitment */}
                <Card className="p-6 bg-blue-500/5 border-blue-500/20">
                    <h3 className="text-lg font-semibold text-white mb-3">
                        Ready to begin?
                    </h3>
                    <p className="text-sm text-slate-300 mb-6">
                        By confirming this plan, your Daily Task Engine will initialize Day 1 immediately.
                    </p>

                    <div className="flex gap-3">
                        <Button
                            onClick={handleStartPreparation}
                            className="bg-green-600 hover:bg-green-700"
                        >
                            <CheckCircle2 className="h-4 w-4 mr-2" />
                            Confirm & Start Day 1
                            <ArrowRight className="h-4 w-4 ml-2" />
                        </Button>

                        <Button
                            variant="outline"
                            onClick={() => navigate(`/exam/${examId}/analysis`)}
                        >
                            Back to Analysis
                        </Button>
                    </div>
                </Card>
            </div>
        </div>
    );
}
