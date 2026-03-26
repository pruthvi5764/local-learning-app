// Performance Analyzer Component
// Visualize and analyze student performance data

import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    TrendingUp,
    TrendingDown,
    Target,
    Brain,
    Clock,
    Award,
    AlertCircle,
    CheckCircle,
    BarChart3
} from 'lucide-react';
import {
    analyzePerformance,
    predictExamReadiness,
    type PerformanceSnapshot,
    type PerformanceInsights,
    type ConceptMastery
} from '@/lib/performance-analytics';

interface PerformanceAnalyzerProps {
    examId: string;
    snapshots: PerformanceSnapshot[];
    daysUntilExam?: number;
}

export function PerformanceAnalyzer({ examId, snapshots, daysUntilExam = 30 }: PerformanceAnalyzerProps) {
    const [insights, setInsights] = useState<PerformanceInsights | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [timeframe, setTimeframe] = useState<'daily' | 'weekly' | 'overall'>('weekly');

    const latestSnapshot = snapshots[snapshots.length - 1];
    const readiness = latestSnapshot ? predictExamReadiness(latestSnapshot, daysUntilExam) : null;

    useEffect(() => {
        loadInsights();
    }, [timeframe, snapshots]);

    const loadInsights = async () => {
        if (snapshots.length === 0) return;

        setIsLoading(true);
        try {
            const result = await analyzePerformance(examId, snapshots, timeframe);
            setInsights(result);
        } catch (error) {
            console.error('Failed to load insights:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const getMasteryColor = (level: number) => {
        if (level >= 80) return 'text-green-400';
        if (level >= 60) return 'text-yellow-400';
        return 'text-red-400';
    };

    const getReadinessColor = (score: number) => {
        if (score >= 80) return 'bg-green-500';
        if (score >= 60) return 'bg-yellow-500';
        return 'bg-red-500';
    };

    if (!latestSnapshot) {
        return (
            <Card className="bg-slate-900 border-slate-700 p-8 text-center">
                <BarChart3 className="h-16 w-16 text-slate-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No Performance Data Yet</h3>
                <p className="text-slate-400">
                    Start practicing to see your performance analytics here!
                </p>
            </Card>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header with Exam Readiness */}
            <Card className="bg-gradient-to-br from-blue-900/50 to-purple-900/50 border-blue-700 p-6">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h2 className="text-2xl font-bold text-white mb-1">Performance Analytics</h2>
                        <p className="text-blue-200">Track your progress and identify areas for improvement</p>
                    </div>
                    <div className="text-right">
                        <p className="text-sm text-blue-200 mb-1">Days Until Exam</p>
                        <p className="text-3xl font-bold text-white">{daysUntilExam}</p>
                    </div>
                </div>

                {readiness && (
                    <div className="bg-slate-900/50 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-white font-medium">Exam Readiness</span>
                            <span className={`text-2xl font-bold ${getMasteryColor(readiness.readinessScore)}`}>
                                {readiness.readinessScore}%
                            </span>
                        </div>
                        <Progress value={readiness.readinessScore} className="h-3 mb-2" />
                        <div className="flex items-center gap-2">
                            <span className={`px-2 py-1 rounded text-xs font-medium ${readiness.confidence === 'high' ? 'bg-green-500/20 text-green-300' :
                                    readiness.confidence === 'medium' ? 'bg-yellow-500/20 text-yellow-300' :
                                        'bg-red-500/20 text-red-300'
                                }`}>
                                {readiness.confidence.toUpperCase()} CONFIDENCE
                            </span>
                        </div>
                    </div>
                )}
            </Card>

            {/* Timeframe Selector */}
            <div className="flex gap-2">
                {(['daily', 'weekly', 'overall'] as const).map((tf) => (
                    <Button
                        key={tf}
                        variant={timeframe === tf ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setTimeframe(tf)}
                    >
                        {tf.charAt(0).toUpperCase() + tf.slice(1)}
                    </Button>
                ))}
            </div>

            {/* Tabs */}
            <Tabs defaultValue="overview" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="concepts">Concepts</TabsTrigger>
                    <TabsTrigger value="patterns">Patterns</TabsTrigger>
                    <TabsTrigger value="insights">Insights</TabsTrigger>
                </TabsList>

                {/* Overview Tab */}
                <TabsContent value="overview" className="space-y-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <Card className="bg-slate-900 border-slate-700 p-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-lg bg-blue-500/20">
                                    <Brain className="h-5 w-5 text-blue-400" />
                                </div>
                                <div>
                                    <p className="text-2xl font-bold text-white">
                                        {latestSnapshot.overallScore}%
                                    </p>
                                    <p className="text-xs text-slate-400">Overall Score</p>
                                </div>
                            </div>
                        </Card>

                        <Card className="bg-slate-900 border-slate-700 p-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-lg bg-green-500/20">
                                    <Target className="h-5 w-5 text-green-400" />
                                </div>
                                <div>
                                    <p className="text-2xl font-bold text-white">
                                        {(latestSnapshot.problemSolving.accuracyRate * 100).toFixed(0)}%
                                    </p>
                                    <p className="text-xs text-slate-400">Accuracy</p>
                                </div>
                            </div>
                        </Card>

                        <Card className="bg-slate-900 border-slate-700 p-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-lg bg-purple-500/20">
                                    <Award className="h-5 w-5 text-purple-400" />
                                </div>
                                <div>
                                    <p className="text-2xl font-bold text-white">
                                        {latestSnapshot.conceptMastery.filter(c => c.masteryLevel >= 80).length}
                                    </p>
                                    <p className="text-xs text-slate-400">Mastered</p>
                                </div>
                            </div>
                        </Card>

                        <Card className="bg-slate-900 border-slate-700 p-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-lg bg-yellow-500/20">
                                    <Clock className="h-5 w-5 text-yellow-400" />
                                </div>
                                <div>
                                    <p className="text-2xl font-bold text-white">
                                        {latestSnapshot.behavioral.studyPatterns.consistencyScore}%
                                    </p>
                                    <p className="text-xs text-slate-400">Consistency</p>
                                </div>
                            </div>
                        </Card>
                    </div>

                    {/* Study Patterns */}
                    <Card className="bg-slate-900 border-slate-700 p-6">
                        <h3 className="text-lg font-semibold text-white mb-4">Study Patterns</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-slate-400 mb-1">Preferred Time</p>
                                <p className="text-white font-medium capitalize">
                                    {latestSnapshot.behavioral.studyPatterns.preferredTimeOfDay}
                                </p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-400 mb-1">Avg Session</p>
                                <p className="text-white font-medium">
                                    {Math.round(latestSnapshot.behavioral.studyPatterns.averageSessionDuration)} min
                                </p>
                            </div>
                        </div>
                    </Card>
                </TabsContent>

                {/* Concepts Tab */}
                <TabsContent value="concepts" className="space-y-3">
                    {latestSnapshot.conceptMastery.slice(0, 10).map((concept) => (
                        <Card key={concept.conceptId} className="bg-slate-900 border-slate-700 p-4">
                            <div className="flex items-center justify-between mb-2">
                                <h4 className="font-medium text-white">{concept.conceptName}</h4>
                                <div className="flex items-center gap-2">
                                    {concept.trend === 'improving' && <TrendingUp className="h-4 w-4 text-green-400" />}
                                    {concept.trend === 'declining' && <TrendingDown className="h-4 w-4 text-red-400" />}
                                    <span className={`font-bold ${getMasteryColor(concept.masteryLevel)}`}>
                                        {concept.masteryLevel}%
                                    </span>
                                </div>
                            </div>
                            <Progress value={concept.masteryLevel} className="h-2 mb-2" />
                            <div className="flex justify-between text-xs text-slate-400">
                                <span>{concept.correctAnswers}/{concept.totalAnswers} correct</span>
                                <span>{concept.practiceCount} practices</span>
                            </div>
                        </Card>
                    ))}
                </TabsContent>

                {/* Patterns Tab */}
                <TabsContent value="patterns" className="space-y-4">
                    <Card className="bg-slate-900 border-slate-700 p-6">
                        <h3 className="text-lg font-semibold text-white mb-4">Strength Areas</h3>
                        <div className="space-y-2">
                            {latestSnapshot.problemSolving.strengthAreas.map((area, idx) => (
                                <div key={idx} className="flex items-center gap-2">
                                    <CheckCircle className="h-4 w-4 text-green-400" />
                                    <span className="text-slate-300">{area}</span>
                                </div>
                            ))}
                        </div>
                    </Card>

                    <Card className="bg-slate-900 border-slate-700 p-6">
                        <h3 className="text-lg font-semibold text-white mb-4">Areas for Improvement</h3>
                        <div className="space-y-2">
                            {latestSnapshot.problemSolving.weakAreas.map((area, idx) => (
                                <div key={idx} className="flex items-center gap-2">
                                    <AlertCircle className="h-4 w-4 text-yellow-400" />
                                    <span className="text-slate-300">{area}</span>
                                </div>
                            ))}
                        </div>
                    </Card>
                </TabsContent>

                {/* Insights Tab */}
                <TabsContent value="insights" className="space-y-4">
                    {isLoading ? (
                        <Card className="bg-slate-900 border-slate-700 p-8 text-center">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400 mx-auto mb-4" />
                            <p className="text-slate-400">Analyzing your performance...</p>
                        </Card>
                    ) : insights ? (
                        <>
                            <Card className="bg-slate-900 border-slate-700 p-6">
                                <h3 className="text-lg font-semibold text-white mb-3">Summary</h3>
                                <p className="text-slate-300">{insights.summary}</p>
                            </Card>

                            <Card className="bg-slate-900 border-slate-700 p-6">
                                <h3 className="text-lg font-semibold text-white mb-3">Your Strengths</h3>
                                <ul className="space-y-2">
                                    {insights.strengths.map((strength, idx) => (
                                        <li key={idx} className="flex items-start gap-2 text-slate-300">
                                            <CheckCircle className="h-5 w-5 text-green-400 shrink-0 mt-0.5" />
                                            <span>{strength}</span>
                                        </li>
                                    ))}
                                </ul>
                            </Card>

                            <Card className="bg-slate-900 border-slate-700 p-6">
                                <h3 className="text-lg font-semibold text-white mb-3">Recommendations</h3>
                                <ul className="space-y-2">
                                    {insights.recommendations.map((rec, idx) => (
                                        <li key={idx} className="flex items-start gap-2 text-slate-300">
                                            <Target className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
                                            <span>{rec}</span>
                                        </li>
                                    ))}
                                </ul>
                            </Card>

                            <Card className="bg-gradient-to-br from-purple-900/50 to-blue-900/50 border-purple-700 p-6">
                                <h3 className="text-lg font-semibold text-white mb-3">Exam Prediction</h3>
                                <div className="space-y-3">
                                    <div>
                                        <p className="text-sm text-purple-200 mb-1">Estimated Score</p>
                                        <p className="text-2xl font-bold text-white">{insights.predictions.estimatedScore}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-purple-200 mb-1">Readiness</p>
                                        <div className="flex items-center gap-2">
                                            <Progress value={insights.predictions.examReadiness} className="flex-1 h-2" />
                                            <span className="text-white font-medium">{insights.predictions.examReadiness}%</span>
                                        </div>
                                    </div>
                                </div>
                            </Card>
                        </>
                    ) : null}
                </TabsContent>
            </Tabs>
        </div>
    );
}
