// Exam Confirmation View
// Canonical Step 2 review: ExamAnalysisReport -> confirmed analysis -> plan

import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useExamStore } from '@/store/useExamStore';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
    AlertTriangle,
    ArrowLeft,
    Calendar,
    CheckCircle2,
    FileSearch,
    Loader2,
    Target,
    X
} from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import type { ExamAnalysisReport, ExamTruth } from '@/types/examTypes';

function buildSyllabusText(exam: ExamTruth): string {
    if (exam.syllabusText?.trim()) return exam.syllabusText;

    return exam.syllabus.subjects
        .map((subject) => {
            const topics = subject.topics.map((topic) => {
                const subtopics = topic.subtopics.map((subtopic) => subtopic.name).join(', ');
                return subtopics ? `- ${topic.name}: ${subtopics}` : `- ${topic.name}`;
            });
            return [subject.name, ...topics].join('\n');
        })
        .join('\n\n');
}

function confidenceClass(report: ExamAnalysisReport): string {
    const level = report.confidence.interpretation.level;
    if (level === 'reasonable') return 'bg-green-500/10 text-green-300 border-green-500/30';
    if (level === 'partial') return 'bg-yellow-500/10 text-yellow-300 border-yellow-500/30';
    return 'bg-red-500/10 text-red-300 border-red-500/30';
}

function AnalysisReportPanel({ report }: { report: ExamAnalysisReport }) {
    const topEvidence = [...report.topicEvidence]
        .sort((a, b) => b.appearances - a.appearances)
        .slice(0, 12);

    return (
        <div className="space-y-6">
            <Card className="p-6 bg-white/5 border-white/10">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h2 className="text-2xl font-bold text-white mb-2">Forensic Analysis Report</h2>
                        <p className="text-sm text-slate-400">
                            Generated {format(new Date(report.generatedAt), 'PPp')}
                        </p>
                    </div>
                    <Badge variant="outline" className={confidenceClass(report)}>
                        {Math.round(report.confidence.overall * 100)}% confidence
                    </Badge>
                </div>
                <p className="mt-4 text-sm text-slate-300">
                    {report.confidence.interpretation.description}
                </p>
            </Card>

            <Card className="p-6 bg-white/5 border-white/10">
                <h3 className="text-lg font-semibold text-white mb-4">Observed Structure</h3>
                <div className="space-y-4">
                    {report.observedStructure.subjects.length === 0 ? (
                        <p className="text-sm text-slate-400">No reliable subject structure was extracted.</p>
                    ) : (
                        report.observedStructure.subjects.map((subject) => (
                            <div key={subject.name} className="border border-slate-800 rounded-lg p-4">
                                <div className="flex items-center justify-between gap-3 mb-3">
                                    <h4 className="font-medium text-white">{subject.name}</h4>
                                    <span className="text-xs text-slate-500">{subject.topics.length} topics</span>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {subject.topics.slice(0, 18).map((topic) => (
                                        <Badge key={`${subject.name}-${topic.name}`} variant="outline" className="border-slate-700 text-slate-300">
                                            {topic.name}
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </Card>

            <Card className="p-6 bg-white/5 border-white/10">
                <h3 className="text-lg font-semibold text-white mb-4">Evidence Counts</h3>
                <p className="text-xs text-slate-500 mb-4">
                    Counts show observed appearances only. They are not priority or weightage.
                </p>
                <div className="grid gap-3 md:grid-cols-2">
                    {topEvidence.length === 0 ? (
                        <p className="text-sm text-slate-400">No repeated topic evidence was detected.</p>
                    ) : (
                        topEvidence.map((item) => (
                            <div key={item.topicName} className="rounded-lg border border-slate-800 p-3">
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-sm font-medium text-white">{item.topicName}</span>
                                    <Badge className="bg-blue-500/10 text-blue-300 border-blue-500/20">
                                        {item.appearances}
                                    </Badge>
                                </div>
                                <p className="mt-2 text-xs text-slate-500">
                                    {item.papers.length} source{item.papers.length === 1 ? '' : 's'}
                                </p>
                            </div>
                        ))
                    )}
                </div>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
                <Card className="p-6 bg-white/5 border-white/10">
                    <h3 className="text-lg font-semibold text-white mb-4">Question Patterns</h3>
                    <div className="space-y-3">
                        {report.questionPatterns.length === 0 ? (
                            <p className="text-sm text-slate-400">No stable question patterns were detected.</p>
                        ) : (
                            report.questionPatterns.slice(0, 8).map((pattern) => (
                                <div key={pattern.patternType} className="rounded-lg border border-slate-800 p-3">
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="text-sm font-medium text-white">{pattern.patternType}</span>
                                        <span className="text-xs text-slate-400">{pattern.frequency}x</span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </Card>

                <Card className="p-6 bg-white/5 border-white/10">
                    <h3 className="text-lg font-semibold text-white mb-4">Exam Signals</h3>
                    <div className="space-y-3 text-sm text-slate-300">
                        <p>Difficulty profile: {report.examSignals.difficultyProfile}</p>
                        <p>Time pressure: {report.examSignals.timePressureSignal}</p>
                        <p>Negative marking sensitivity: {report.examSignals.negativeMarkingSensitivity}</p>
                    </div>
                </Card>
            </div>

            <Card className="p-6 bg-white/5 border-white/10">
                <h3 className="text-lg font-semibold text-white mb-4">Limits And Gaps</h3>
                <div className="grid gap-4 md:grid-cols-2">
                    {[
                        ['Assumptions', report.limits.assumptions],
                        ['Unknowns', report.limits.unknowns],
                        ['Data gaps', report.limits.dataGaps],
                        ['Weak signals', report.limits.weakSignals]
                    ].map(([label, values]) => (
                        <div key={label as string}>
                            <p className="text-sm font-medium text-slate-300 mb-2">{label as string}</p>
                            {(values as string[]).length === 0 ? (
                                <p className="text-xs text-slate-500">None reported.</p>
                            ) : (
                                <ul className="space-y-1">
                                    {(values as string[]).slice(0, 5).map((value) => (
                                        <li key={value} className="text-xs text-slate-400">{value}</li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    ))}
                </div>

                {report.limits.evidenceConflicts.length > 0 && (
                    <div className="mt-6 rounded-lg border border-orange-500/20 bg-orange-500/5 p-4">
                        <div className="flex items-center gap-2 text-orange-300 mb-3">
                            <AlertTriangle className="h-4 w-4" />
                            <span className="text-sm font-medium">Evidence conflicts</span>
                        </div>
                        <div className="space-y-2">
                            {report.limits.evidenceConflicts.map((conflict) => (
                                <p key={`${conflict.topic}-${conflict.type}`} className="text-xs text-slate-300">
                                    {conflict.topic}: {conflict.description}
                                </p>
                            ))}
                        </div>
                    </div>
                )}
            </Card>
        </div>
    );
}

export default function ExamConfirmationView() {
    const { examId } = useParams<{ examId: string }>();
    const navigate = useNavigate();
    const {
        getExam,
        getPendingReport,
        generateAnalysisReport,
        confirmExamTruth,
        confirmAnalysisReport,
        rejectAnalysisReport
    } = useExamStore();

    const exam = examId ? getExam(examId) : undefined;
    const pendingReport = examId ? getPendingReport(examId) : undefined;
    const report = pendingReport || exam?.analysisReport;
    const [syllabusText, setSyllabusText] = useState('');
    const [modelPapers, setModelPapers] = useState<File[]>([]);
    const [analyzing, setAnalyzing] = useState(false);
    const [confirming, setConfirming] = useState(false);

    const defaultInput = useMemo(() => (exam ? buildSyllabusText(exam) : ''), [exam]);
    const hasAnalysisInput = Boolean(syllabusText.trim() || defaultInput.trim() || modelPapers.length > 0);
    const hasPendingReport = Boolean(pendingReport);

    useEffect(() => {
        if (!syllabusText && defaultInput) {
            setSyllabusText(defaultInput);
        }
    }, [defaultInput, syllabusText]);

    const handleRunAnalysis = async () => {
        if (!examId || !hasAnalysisInput) return;

        setAnalyzing(true);
        try {
            await generateAnalysisReport(
                examId,
                syllabusText.trim() || defaultInput || undefined,
                modelPapers.length > 0 ? modelPapers : undefined
            );
            toast.success('Analysis report generated');
        } catch (error) {
            console.error('Analysis failed:', error);
            toast.error('Analysis failed. Add more syllabus or paper text and try again.');
        } finally {
            setAnalyzing(false);
        }
    };

    const handleConfirm = () => {
        if (!examId || !report) return;

        setConfirming(true);
        try {
            confirmExamTruth(examId);
            if (pendingReport) {
                confirmAnalysisReport(examId);
            }
            toast.success('Analysis confirmed');
            navigate(`/exam/${examId}/plan`);
        } catch (error) {
            console.error('Failed to confirm analysis:', error);
            toast.error(error instanceof Error ? error.message : 'Could not confirm analysis');
            setConfirming(false);
        }
    };

    const handleReject = () => {
        if (!examId || !pendingReport) return;
        rejectAnalysisReport(examId);
        toast.info('Analysis discarded. You can generate it again with better data.');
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

    return (
        <div
            className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 px-6 pb-10"
            style={{ paddingTop: 'calc(1.5rem + var(--safe-area-inset-top))' }}
        >
            <div className="max-w-5xl mx-auto space-y-6">
                <Button variant="ghost" onClick={() => navigate('/exam-corner')} className="text-slate-300">
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Exam Corner
                </Button>

                <Card className="p-6 bg-white/5 border-white/10">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-bold text-white mb-2">{exam.name}</h1>
                            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-400">
                                <span className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4" />
                                    {format(new Date(exam.examDate), 'PPP')}
                                </span>
                                <span className="flex items-center gap-2">
                                    <Target className="h-4 w-4" />
                                    {exam.syllabus.subjects.length} subjects, {exam.syllabus.totalTopics} topics
                                </span>
                            </div>
                        </div>
                        <Badge variant="outline" className="border-blue-500/30 text-blue-300">
                            {report ? (hasPendingReport ? 'Pending review' : 'Confirmed') : 'Analysis required'}
                        </Badge>
                    </div>
                </Card>

                {!report && (
                    <Card className="p-6 bg-white/5 border-white/10">
                        <div className="flex items-center gap-3 mb-5">
                            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-300">
                                <FileSearch className="h-5 w-5" />
                            </div>
                            <div>
                                <h2 className="text-xl font-semibold text-white">Generate Analysis</h2>
                                <p className="text-sm text-slate-400">
                                    Use syllabus text, official topics, or model papers to create the forensic report.
                                </p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <Textarea
                                value={syllabusText}
                                onChange={(event) => setSyllabusText(event.target.value)}
                                rows={12}
                                className="bg-slate-950 border-slate-800 text-white"
                                placeholder="Paste syllabus, exam pattern notes, or paper text here."
                            />
                            <input
                                type="file"
                                multiple
                                accept=".pdf,.txt"
                                onChange={(event) => setModelPapers(Array.from(event.target.files || []))}
                                className="block w-full text-sm text-slate-300 file:mr-4 file:rounded-md file:border-0 file:bg-blue-600 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-blue-700"
                            />
                            <div className="flex flex-wrap gap-3">
                                <Button
                                    onClick={handleRunAnalysis}
                                    disabled={!hasAnalysisInput || analyzing}
                                    className="bg-blue-600 hover:bg-blue-700"
                                >
                                    {analyzing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <FileSearch className="h-4 w-4 mr-2" />}
                                    Generate Analysis
                                </Button>
                                <Button variant="ghost" onClick={() => navigate('/exam-corner')}>
                                    <X className="h-4 w-4 mr-2" />
                                    Cancel
                                </Button>
                            </div>
                        </div>
                    </Card>
                )}

                {report && <AnalysisReportPanel report={report} />}

                {report && (
                    <Card className="p-6 bg-blue-500/5 border-blue-500/20">
                        <h3 className="text-lg font-semibold text-white mb-2">
                            {hasPendingReport ? 'Confirm this analysis?' : 'Analysis confirmed'}
                        </h3>
                        <p className="text-sm text-slate-400 mb-5">
                            The coaching plan will use this frozen report as its only analysis source.
                        </p>
                        <div className="flex flex-wrap gap-3">
                            <Button
                                onClick={handleConfirm}
                                disabled={confirming}
                                className="bg-green-600 hover:bg-green-700"
                            >
                                <CheckCircle2 className="h-4 w-4 mr-2" />
                                {hasPendingReport ? 'Confirm And Create Plan' : 'Create Study Plan'}
                            </Button>
                            {hasPendingReport && (
                                <Button variant="outline" onClick={handleReject} disabled={confirming}>
                                    Regenerate With More Data
                                </Button>
                            )}
                            <Button variant="ghost" onClick={() => navigate('/exam-corner')} disabled={confirming}>
                                Back
                            </Button>
                        </div>
                    </Card>
                )}
            </div>
        </div>
    );
}
