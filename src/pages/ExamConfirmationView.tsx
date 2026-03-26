// Exam Confirmation View
// MANDATORY - Phase 2 endpoint
// No coaching plan without confirmation

import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useExamStore } from '@/store/useExamStore';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
    CheckCircle2,
    Edit3,
    Plus,
    X,
    AlertTriangle,
    Info,
    TrendingUp,
    TrendingDown,
    Minus,
    Calendar,
    Target,
    Loader2,
    FileSearch
} from 'lucide-react';
import { format } from 'date-fns';

export default function ExamConfirmationView() {
    const { examId } = useParams<{ examId: string }>();
    const navigate = useNavigate();
    const { getExam, updateExamTruth, getPendingReport, generateAnalysisReport, confirmExamTruth, confirmAnalysisReport } = useExamStore();
    const exam = getExam(examId!);
    const pendingReport = getPendingReport(examId!);

    const [loading, setLoading] = useState(false);
    const [analyzing, setAnalyzing] = useState(false);
    const [examPaperUrl, setExamPaperUrl] = useState('');
    const [syllabusText, setSyllabusText] = useState('');

    // Use pending report if available, otherwise fall back to exam.analysis
    // This allows the UI to update immediately after generation
    const rawAnalysis = (pendingReport || exam?.analysis) as any;

    // SAFE LAYERING: Ensure all required fields exist to prevent rendering crashes
    const effectiveAnalysis = rawAnalysis ? {
        ...rawAnalysis,
        confidence: typeof rawAnalysis.confidence === 'number'
            ? { overall: rawAnalysis.confidence, sectionConfidence: {} }
            : (rawAnalysis.confidence || { overall: 0, sectionConfidence: {} }),
        overview: rawAnalysis.overview || 'No overview available.',
        topicPriority: {
            high: rawAnalysis.topicPriority?.high || [],
            medium: rawAnalysis.topicPriority?.medium || [],
            low: rawAnalysis.topicPriority?.low || []
        },
        patterns: {
            questionTypes: rawAnalysis.patterns?.questionTypes || [],
            difficultyCurve: rawAnalysis.patterns?.difficultyCurve || 'Unknown',
            timeManagementTips: rawAnalysis.patterns?.timeManagementTips || []
        },
        riskAreas: rawAnalysis.riskAreas || [],
        assumptions: rawAnalysis.assumptions || []
    } : null;

    // Check if exam needs user input (predefined exams with empty topics)
    const needsUserInput = exam && !effectiveAnalysis && exam.syllabus.totalTopics === 0;

    // Check if exam is ready for analysis (predefined exams with topics but no analysis)
    const readyForAnalysis = exam && !effectiveAnalysis && exam.syllabus.totalTopics > 0;

    const handleRunAnalysis = async () => {
        if (!exam || (!examPaperUrl && !syllabusText)) return;

        setAnalyzing(true);

        try {
            // Use store action to generate refined analysis report
            await generateAnalysisReport(examId!, syllabusText || undefined);
            console.log('✅ Analysis complete! Check pending report.');
        } catch (error) {
            console.error('Analysis failed:', error);
        } finally {
            setAnalyzing(false);
        }
    };

    if (!exam) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6 flex items-center justify-center">
                <p className="text-white">Exam not found</p>
            </div>
        );
    }

    if (analyzing) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6 flex items-center justify-center">
                <div className="text-center">
                    <Loader2 className="h-12 w-12 text-blue-400 animate-spin mx-auto mb-4" />
                    <h2 className="text-2xl font-bold text-white mb-2">Analyzing Your Exam...</h2>
                    <p className="text-slate-400">Running advanced forensics - this may take a moment</p>
                </div>
            </div>
        );
    }

    // Show input form if exam needs user data (predefined exams with empty topics)
    if (needsUserInput) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6">
                <div className="max-w-3xl mx-auto">
                    <div className="mb-8">
                        <h1 className="text-3xl font-bold text-white mb-2">
                            📋 Provide Exam Details
                        </h1>
                        <p className="text-slate-400">
                            Please provide your exam paper or syllabus for AI analysis
                        </p>
                    </div>

                    <Card className="p-6 bg-white/5 border-white/10 mb-6">
                        <h2 className="text-2xl font-bold text-white mb-4">{exam.name}</h2>
                        <p className="text-slate-300 mb-6">
                            To analyze this exam, please provide either an exam paper URL or paste the syllabus text below.
                        </p>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-white mb-2">
                                    Exam Paper URL (Optional)
                                </label>
                                <input
                                    type="url"
                                    value={examPaperUrl}
                                    onChange={(e) => setExamPaperUrl(e.target.value)}
                                    placeholder="https://example.com/exam-paper.pdf"
                                    className="w-full px-4 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-white mb-2">
                                    Syllabus Text (Optional)
                                </label>
                                <textarea
                                    value={syllabusText}
                                    onChange={(e) => setSyllabusText(e.target.value)}
                                    placeholder="Paste your exam syllabus here..."
                                    rows={10}
                                    className="w-full px-4 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div className="flex gap-3">
                                <Button
                                    onClick={handleRunAnalysis}
                                    disabled={!examPaperUrl && !syllabusText}
                                    className="bg-blue-600 hover:bg-blue-700"
                                >
                                    <CheckCircle2 className="h-4 w-4 mr-2" />
                                    Analyze Exam
                                </Button>
                                <Button
                                    variant="ghost"
                                    onClick={() => navigate('/exam-corner')}
                                >
                                    Cancel
                                </Button>
                            </div>
                        </div>
                    </Card>
                </div>
            </div>
        );
    }

    const handleRunPredefinedAnalysis = async () => {
        if (!exam) return;
        setAnalyzing(true);
        try {
            console.log('🔍 Running analysis on predefined syllabus...');
            // Use store action to generate proper ExamAnalysisReport
            await generateAnalysisReport(examId!);
            console.log('✅ Analysis complete! Report is pending.');
        } catch (error) {
            console.error('Analysis failed:', error);
        } finally {
            setAnalyzing(false);
        }
    };

    if (readyForAnalysis) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6">
                <div className="max-w-3xl mx-auto">
                    <div className="mb-8">
                        <h1 className="text-3xl font-bold text-white mb-2">
                            🔍 Analysis Required
                        </h1>
                        <p className="text-slate-400">
                            We need to process the official syllabus to generate your coaching plan.
                        </p>
                    </div>

                    <Card className="p-6 bg-white/5 border-white/10 mb-6">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="p-3 bg-blue-500/10 rounded-lg">
                                <FileSearch className="h-8 w-8 text-blue-400" />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-white">{exam.name}</h2>
                                <p className="text-slate-400">
                                    Official syllabus loaded: {exam.syllabus.totalTopics} topics found.
                                </p>
                            </div>
                        </div>

                        <div className="p-4 bg-slate-900/50 rounded-lg border border-slate-800 mb-6">
                            <h3 className="text-sm font-medium text-white mb-2">What we will analyze:</h3>
                            <ul className="space-y-2">
                                {exam.syllabus.subjects.map(subject => (
                                    <li key={subject.id} className="text-sm text-slate-300 flex justify-between">
                                        <span>{subject.name}</span>
                                        <span className="text-slate-500">{subject.topics.length} topics</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="flex gap-3">
                            <Button
                                onClick={handleRunPredefinedAnalysis}
                                className="bg-blue-600 hover:bg-blue-700 w-full md:w-auto"
                            >
                                <TrendingUp className="h-4 w-4 mr-2" />
                                Generate Exam Analysis
                            </Button>
                        </div>
                    </Card>
                </div>
            </div>
        );
    }

    if (!effectiveAnalysis) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6 flex items-center justify-center">
                <div className="text-center">
                    <AlertTriangle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
                    <h2 className="text-xl font-bold text-white mb-2">Analysis Missing</h2>
                    <p className="text-slate-400 mb-4">This exam has no analysis data and no syllabus to analyze.</p>
                    <Button variant="outline" onClick={() => navigate('/exam-corner')}>
                        Return to Exam Corner
                    </Button>
                </div>
            </div>
        );
    }

    const handleConfirm = () => {
        setLoading(true);
        // Confirm Step 1 (Setup)
        confirmExamTruth(examId!);

        // Confirm Step 2 (Analysis) - Critical for Master Plan generation
        try {
            confirmAnalysisReport(examId!);
        } catch (e) {
            // Ignore if no pending report (e.g. legacy exams or if confirmed already)
            console.log('No pending analysis to confirm');
        }

        // Navigate to Phase 3 (Master Plan)
        navigate(`/exam/${examId}/plan`);
    };

    const handleCancel = () => {
        navigate('/exam-corner');
    };

    const getPriorityIcon = (priority: 'high' | 'medium' | 'low') => {
        switch (priority) {
            case 'high':
                return <TrendingUp className="h-4 w-4 text-red-400" />;
            case 'medium':
                return <Minus className="h-4 w-4 text-yellow-400" />;
            case 'low':
                return <TrendingDown className="h-4 w-4 text-green-400" />;
        }
    };

    const getPriorityColor = (priority: 'high' | 'medium' | 'low') => {
        switch (priority) {
            case 'high':
                return 'bg-red-500/10 text-red-400 border-red-500/20';
            case 'medium':
                return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
            case 'low':
                return 'bg-green-500/10 text-green-400 border-green-500/20';
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6">
            <div className="max-w-5xl mx-auto">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-white mb-2">
                        📋 Exam Analysis Complete
                    </h1>
                    <p className="text-slate-400">
                        Review the analysis below and confirm to proceed with coaching plan
                    </p>
                </div>

                {/* Exam Info */}
                <Card className="p-6 bg-white/5 border-white/10 mb-6">
                    <div className="flex justify-between items-start">
                        <div>
                            <h2 className="text-2xl font-bold text-white mb-2">{exam.name}</h2>
                            <div className="flex items-center gap-4 text-sm text-slate-400">
                                <div className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4" />
                                    {format(new Date(exam.examDate), 'PPP')}
                                </div>
                                <div className="flex items-center gap-2">
                                    <Target className="h-4 w-4" />
                                    {exam.syllabus.subjects.length} subjects, {exam.syllabus.totalTopics} topics
                                </div>
                            </div>
                        </div>
                        <Badge variant="outline" className="bg-blue-500/10 text-blue-400 border-blue-500/20">
                            Confidence: {typeof effectiveAnalysis.confidence === 'object'
                                ? Math.round(effectiveAnalysis.confidence.overall * 100)
                                : Math.round(effectiveAnalysis.confidence * 100)}%
                        </Badge>
                    </div>
                </Card>

                {/* Exam Overview */}
                <Card className="p-6 bg-white/5 border-white/10 mb-6">
                    <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                        <Info className="h-5 w-5 text-blue-400" />
                        Exam Overview
                    </h3>
                    <p className="text-slate-300 leading-relaxed">{effectiveAnalysis.overview}</p>
                </Card>

                {/* Topic Priority */}
                <Card className="p-6 bg-white/5 border-white/10 mb-6">
                    <h3 className="text-lg font-semibold text-white mb-4">Topic Priority (Inferred)</h3>

                    <div className="space-y-4">
                        {/* High Priority */}
                        {effectiveAnalysis.topicPriority.high.length > 0 && (
                            <div>
                                <div className="flex items-center gap-2 mb-2">
                                    {getPriorityIcon('high')}
                                    <span className="text-sm font-medium text-red-400">High Priority</span>
                                    <span className="text-xs text-slate-500">({effectiveAnalysis.topicPriority.high.length} topics)</span>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {effectiveAnalysis.topicPriority.high.map((topic) => (
                                        <Badge key={topic.id} className={getPriorityColor('high')}>
                                            {topic.name}
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Medium Priority */}
                        {effectiveAnalysis.topicPriority.medium.length > 0 && (
                            <div>
                                <div className="flex items-center gap-2 mb-2">
                                    {getPriorityIcon('medium')}
                                    <span className="text-sm font-medium text-yellow-400">Medium Priority</span>
                                    <span className="text-xs text-slate-500">({effectiveAnalysis.topicPriority.medium.length} topics)</span>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {effectiveAnalysis.topicPriority.medium.map((topic) => (
                                        <Badge key={topic.id} className={getPriorityColor('medium')}>
                                            {topic.name}
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Low Priority */}
                        {effectiveAnalysis.topicPriority.low.length > 0 && (
                            <div>
                                <div className="flex items-center gap-2 mb-2">
                                    {getPriorityIcon('low')}
                                    <span className="text-sm font-medium text-green-400">Low Priority</span>
                                    <span className="text-xs text-slate-500">({effectiveAnalysis.topicPriority.low.length} topics)</span>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {effectiveAnalysis.topicPriority.low.map((topic) => (
                                        <Badge key={topic.id} className={getPriorityColor('low')}>
                                            {topic.name}
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </Card>

                {/* Pattern Insights */}
                {effectiveAnalysis.patterns && (
                    <Card className="p-6 bg-white/5 border-white/10 mb-6">
                        <h3 className="text-lg font-semibold text-white mb-4">Pattern Insights</h3>

                        <div className="grid md:grid-cols-2 gap-4">
                            {/* Question Types */}
                            {effectiveAnalysis.patterns.questionTypes.length > 0 && (
                                <div>
                                    <p className="text-sm font-medium text-slate-400 mb-2">Question Types</p>
                                    <div className="flex flex-wrap gap-2">
                                        {effectiveAnalysis.patterns.questionTypes.map((type, i) => (
                                            <Badge key={i} variant="outline" className="bg-purple-500/10 text-purple-300 border-purple-500/20">
                                                {type}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Difficulty Curve */}
                            <div>
                                <p className="text-sm font-medium text-slate-400 mb-2">Difficulty Curve</p>
                                <p className="text-sm text-slate-300">{effectiveAnalysis.patterns.difficultyCurve}</p>
                            </div>

                            {/* Time Management */}
                            {effectiveAnalysis.patterns.timeManagementTips.length > 0 && (
                                <div className="md:col-span-2">
                                    <p className="text-sm font-medium text-slate-400 mb-2">Time Management Tips</p>
                                    <ul className="space-y-1">
                                        {effectiveAnalysis.patterns.timeManagementTips.map((tip, i) => (
                                            <li key={i} className="text-sm text-slate-300 flex items-start gap-2">
                                                <span className="text-blue-400 mt-1">•</span>
                                                {tip}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    </Card>
                )}

                {/* Risk Areas */}
                {effectiveAnalysis.riskAreas.length > 0 && (
                    <Card className="p-6 bg-white/5 border-white/10 mb-6">
                        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                            <AlertTriangle className="h-5 w-5 text-orange-400" />
                            Risk Areas
                        </h3>
                        <div className="space-y-3">
                            {effectiveAnalysis.riskAreas.map((risk, i) => (
                                <div key={i} className="bg-orange-500/5 border border-orange-500/20 rounded-lg p-3">
                                    <p className="text-sm font-medium text-orange-300 mb-1">{risk.topic}</p>
                                    <p className="text-xs text-slate-400">{risk.reason}</p>
                                </div>
                            ))}
                        </div>
                    </Card>
                )}

                {/* Assumptions */}
                {effectiveAnalysis.assumptions.length > 0 && (
                    <Card className="p-6 bg-white/5 border-white/10 mb-8">
                        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                            <Info className="h-5 w-5 text-blue-400" />
                            Explicit Assumptions
                        </h3>
                        <ul className="space-y-2">
                            {effectiveAnalysis.assumptions.map((assumption, i) => (
                                <li key={i} className="text-sm text-slate-300 flex items-start gap-2">
                                    <span className="text-blue-400 mt-1">•</span>
                                    {assumption}
                                </li>
                            ))}
                        </ul>
                    </Card>
                )}

                {/* Confirmation Actions */}
                <Card className="p-6 bg-blue-500/5 border-blue-500/20">
                    <h3 className="text-lg font-semibold text-white mb-3">
                        Does this exam breakdown look correct?
                    </h3>
                    <p className="text-sm text-slate-400 mb-6">
                        Review the analysis above. You can confirm to proceed, edit the exam details, add more data, or cancel.
                    </p>

                    <div className="flex flex-wrap gap-3">
                        <Button
                            onClick={handleConfirm}
                            disabled={loading}
                            className="bg-green-600 hover:bg-green-700"
                        >
                            <CheckCircle2 className="h-4 w-4 mr-2" />
                            ✅ Confirm & Proceed
                        </Button>

                        <Button
                            variant="ghost"
                            onClick={handleCancel}
                            disabled={loading}
                        >
                            <X className="h-4 w-4 mr-2" />
                            ❌ Cancel
                        </Button>
                    </div>
                </Card>
            </div>
        </div>
    );
}
