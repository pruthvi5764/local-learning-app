import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useAppStore } from '../store/useAppStore';
import { aggregateQuizResults, generateCoachPrompt } from '../lib/quizAnalytics';
import type { AnalysisSummary } from '../lib/quizAnalytics';
import { generatePerformanceAnalysis } from '../lib/ai-service';
import type { AnalysisReport } from '../lib/ai-service';
import {
    Brain,
    Target,
    TrendingUp,
    AlertTriangle,
    CheckCircle,
    Award,
    BarChart3,
    ArrowRight,
    Loader2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export function AnalysisReportView() {
    const navigate = useNavigate();
    const quizResults = useAppStore(state => state.quizResults);
    const [summary, setSummary] = useState<AnalysisSummary | null>(null);
    const [report, setReport] = useState<AnalysisReport | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const analyze = async () => {
            // 1. Get History
            const allAttempts = quizResults;

            if (allAttempts.length === 0) {
                setLoading(false);
                return;
            }

            // 2. Aggregate Data
            const results = aggregateQuizResults(allAttempts);
            setSummary(results);

            // 3. Generate AI Report
            const promptContext = generateCoachPrompt(results);
            const aiReport = await generatePerformanceAnalysis(promptContext);
            setReport(aiReport);

            setLoading(false);
        };

        analyze();
    }, [quizResults]);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center h-screen bg-[#0a0a0a] text-white space-y-4">
                <Loader2 className="w-12 h-12 animate-spin text-purple-500" />
                <h2 className="text-xl font-medium animate-pulse">Consulting AI Guidance Counselor...</h2>
                <p className="text-gray-400 text-sm">Analyzing your performance patterns</p>
            </div>
        );
    }

    if (!summary || summary.totalQuizzesTaken === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-screen bg-[#0a0a0a] text-white p-6 text-center">
                <Brain className="w-16 h-16 text-gray-600 mb-4" />
                <h1 className="text-2xl font-bold mb-2">No Data Available</h1>
                <p className="text-gray-400 max-w-md">
                    Complete some quizzes to unlock your personalized AI performance analysis.
                </p>
                <button
                    onClick={() => navigate('/')}
                    className="mt-6 px-6 py-2 bg-purple-600 rounded-lg hover:bg-purple-700 transition"
                >
                    Back to Dashboard
                </button>
            </div>
        );
    }

    return (
        <div 
            className="min-h-screen bg-[#0a0a0a] text-white px-6 md:px-12 overflow-y-auto"
            style={{ paddingTop: 'calc(1.5rem + var(--safe-area-inset-top))' }}
        >
            <div className="max-w-6xl mx-auto space-y-8">

                {/* Header */}
                <header className="flex items-center justify-between pb-6 border-b border-white/10">
                    <div>
                        <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent">
                            Performance Forensics
                        </h1>
                        <p className="text-gray-400 mt-1">
                            AI-Powered Deep Dive into your Learning Architecture
                        </p>
                    </div>
                    <button
                        onClick={() => navigate('/')}
                        className="p-2 hover:bg-white/5 rounded-full transition"
                    >
                        <ArrowRight className="w-6 h-6 text-gray-400" />
                    </button>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Key Metrics Cards */}
                    <MetricCard
                        icon={Target}
                        label="Overall Mastery"
                        value={`${summary.overallMastery}%`}
                        subtext="Across all modules"
                        color="text-blue-400"
                    />
                    <MetricCard
                        icon={Brain}
                        label="Quizzes Taken"
                        value={summary.totalQuizzesTaken}
                        subtext="Total attempts"
                        color="text-purple-400"
                    />
                    <MetricCard
                        icon={TrendingUp}
                        label="Active Trend"
                        value={summary.recentActivity.length > 0 ? "Active" : "Stable"}
                        subtext="Last 7 Days"
                        color="text-green-400"
                    />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Left Column: AI Analysis */}
                    <div className="space-y-6">
                        <section className="bg-white/5 border border-white/10 rounded-2xl p-6 relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition">
                                <Brain className="w-32 h-32" />
                            </div>
                            <h2 className="text-xl font-semibold mb-4 flex items-center">
                                <Award className="w-5 h-5 mr-2 text-yellow-500" />
                                Counselor's Verdict
                            </h2>
                            {report ? (
                                <div className="space-y-4 relative z-10">
                                    <p className="text-lg leading-relaxed text-gray-200 indent-0">
                                        "{report.summary}"
                                    </p>

                                    <div className="pt-4 space-y-3">
                                        <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider">Top Strengths</h3>
                                        <div className="flex flex-wrap gap-2">
                                            {report.strengths.map((s, i) => (
                                                <span key={i} className="px-3 py-1 bg-green-500/20 text-green-300 rounded-full text-sm border border-green-500/30">
                                                    {s}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="h-40 flex items-center justify-center text-gray-500">
                                    Generating insights...
                                </div>
                            )}
                        </section>

                        {/* Weakness Analysis */}
                        <section className="bg-white/5 border border-white/10 rounded-2xl p-6">
                            <h2 className="text-xl font-semibold mb-4 flex items-center text-red-400">
                                <AlertTriangle className="w-5 h-5 mr-2" />
                                Critical Focus Areas
                            </h2>
                            <div className="space-y-4">
                                {report?.weaknesses.length === 0 ? (
                                    <p className="text-gray-400 italic">No critical weaknesses detected. Outstanding work!</p>
                                ) : (
                                    report?.weaknesses.map((w, i) => (
                                        <div key={i} className="bg-black/40 p-4 rounded-xl border-l-4 border-red-500">
                                            <div className="flex justify-between items-start mb-1">
                                                <h4 className="font-medium text-red-200">{w.topic}</h4>
                                            </div>
                                            <p className="text-sm text-gray-400 mt-1">{w.advice}</p>
                                        </div>
                                    ))
                                )}
                            </div>
                        </section>
                    </div>

                    {/* Right Column: Tactical Plan & Stats */}
                    <div className="space-y-6">
                        {/* Topic Performance List (Mini Graph) */}
                        <section className="bg-white/5 border border-white/10 rounded-2xl p-6">
                            <h2 className="text-xl font-semibold mb-6 flex items-center">
                                <BarChart3 className="w-5 h-5 mr-2 text-blue-400" />
                                Topic Velocity
                            </h2>

                            <div className="space-y-5">
                                {[...summary.strongestTopics, ...summary.weakestTopics].map((topic, i) => (
                                    <div key={i} className="space-y-2">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-gray-300">{topic.topicName || topic.topicId}</span>
                                            <span className={topic.averageScore >= 80 ? "text-green-400" : "text-orange-400"}>
                                                {topic.averageScore}%
                                            </span>
                                        </div>
                                        <div className="h-2 w-full bg-gray-800 rounded-full overflow-hidden">
                                            <motion.div
                                                initial={{ width: 0 }}
                                                animate={{ width: `${topic.averageScore}%` }}
                                                transition={{ duration: 1, delay: i * 0.1 }}
                                                className={`h-full rounded-full ${topic.averageScore >= 80 ? 'bg-gradient-to-r from-green-500 to-emerald-400' :
                                                    topic.averageScore >= 50 ? 'bg-gradient-to-r from-yellow-500 to-orange-400' :
                                                        'bg-gradient-to-r from-red-500 to-pink-500'
                                                    }`}
                                            />
                                        </div>
                                    </div>
                                ))}
                                {summary.strongestTopics.length === 0 && summary.weakestTopics.length === 0 && (
                                    <p className="text-gray-400 text-center py-4">Not enough topic data yet.</p>
                                )}
                            </div>
                        </section>

                        {/* Action Plan */}
                        <section className="bg-gradient-to-br from-purple-900/20 to-blue-900/20 border border-purple-500/20 rounded-2xl p-6">
                            <h2 className="text-xl font-semibold mb-4 flex items-center text-purple-300">
                                <CheckCircle className="w-5 h-5 mr-2" />
                                Tactical Improvement Plan
                            </h2>
                            <ul className="space-y-3">
                                {report?.recommendedFocus.map((item, i) => (
                                    <motion.li
                                        key={i}
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: 0.5 + (i * 0.1) }}
                                        className="flex items-start"
                                    >
                                        <span className="flex-shrink-0 w-6 h-6 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center text-xs border border-purple-500/30 mr-3 mt-0.5">
                                            {i + 1}
                                        </span>
                                        <span className="text-gray-300 text-sm leading-relaxed">{item}</span>
                                    </motion.li>
                                ))}
                                {(!report || report.recommendedFocus.length === 0) && (
                                    <p className="text-gray-500 text-sm italic">Analysis in progress...</p>
                                )}
                            </ul>
                        </section>
                    </div>
                </div>

            </div>
        </div>
    );
}

function MetricCard({ icon: Icon, label, value, subtext, color }: any) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 border border-white/10 p-6 rounded-2xl flex items-center space-x-4"
        >
            <div className={`p-3 rounded-xl bg-white/5 ${color}`}>
                <Icon className="w-8 h-8" />
            </div>
            <div>
                <p className="text-gray-400 text-sm uppercase tracking-wider">{label}</p>
                <h3 className="text-2xl font-bold text-white">{value}</h3>
                <p className="text-xs text-gray-500 mt-0.5">{subtext}</p>
            </div>
        </motion.div>
    );
}
