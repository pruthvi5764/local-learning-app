// Step 2B: Advanced Analysis Report Viewer — v2
// Forensic intelligence made visual. No priorities, no rankings — just evidence.

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    AlertCircle, CheckCircle2, XCircle, FileText,
    BarChart2, AlertTriangle, Shield, Layers, Link2,
    ChevronDown, ChevronUp, Activity, Sparkles, BrainCircuit, Target, Clock, AlertOctagon
} from 'lucide-react';
import type { ExamAnalysisReport } from '@/types/examTypes';

interface AnalysisReportViewerProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    report: ExamAnalysisReport;
    onConfirm: () => void;
    onReject: () => void;
    onEditInputs: () => void;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function ConfidenceMeter({ value, label }: { value: number; label: string }) {
    const pct = Math.round(value * 100);
    const color = pct >= 60 ? 'bg-emerald-500' : pct >= 35 ? 'bg-amber-400' : 'bg-rose-500';
    return (
        <div className="space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
                <span>{label}</span>
                <span className="font-medium">{pct}%</span>
            </div>
            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                    className={`h-full rounded-full transition-all duration-700 ${color}`}
                    style={{ width: `${pct}%` }}
                />
            </div>
        </div>
    );
}

function EvidenceBar({ appearances, max }: { appearances: number; max: number }) {
    const pct = max > 0 ? (appearances / max) * 100 : 0;
    return (
        <div className="flex items-center gap-2 min-w-[80px]">
            <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                    className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                    style={{ width: `${pct}%` }}
                />
            </div>
            <span className="text-xs font-bold text-muted-foreground w-5 text-right">{appearances}</span>
        </div>
    );
}

function SectionHeader({ icon, title, badge }: { icon: React.ReactNode; title: string; badge?: string }) {
    return (
        <div className="flex items-center gap-2 mb-4">
            <div className="p-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-300">
                {icon}
            </div>
            <h3 className="font-semibold text-base">{title}</h3>
            {badge && <Badge variant="outline" className="ml-auto text-xs">{badge}</Badge>}
        </div>
    );
}

// ── Main Component ────────────────────────────────────────────────────────────

export function AnalysisReportViewer({
    open,
    onOpenChange,
    report,
    onConfirm,
    onReject,
    onEditInputs
}: AnalysisReportViewerProps) {
    const [expandedSubject, setExpandedSubject] = useState<number | null>(0);
    const [showAllEvidence, setShowAllEvidence] = useState(false);

    const level = report.confidence.interpretation.level;
    const overall = report.confidence.overall;

    const levelConfig = {
        unreliable: { color: 'text-rose-600', bg: 'bg-rose-50 dark:bg-rose-950', border: 'border-rose-200 dark:border-rose-800', icon: '🔴', label: 'Unreliable' },
        partial:    { color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-950', border: 'border-amber-200 dark:border-amber-800', icon: '🟡', label: 'Partial' },
        reasonable: { color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-950', border: 'border-emerald-200 dark:border-emerald-800', icon: '🟢', label: 'Reasonable' },
    }[level];

    const maxAppearances = Math.max(...report.topicEvidence.map(e => e.appearances), 1);
    const sortedEvidence = [...report.topicEvidence].sort((a, b) => b.appearances - a.appearances);
    const visibleEvidence = showAllEvidence ? sortedEvidence : sortedEvidence.slice(0, 8);

    const totalConflicts = report.limits.evidenceConflicts.length;
    const highConflicts = report.limits.evidenceConflicts.filter(c => c.severity === 'high').length;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-5xl max-h-[92vh] overflow-y-auto p-0">
                {/* ── Sticky Header ── */}
                <div className="sticky top-0 z-10 bg-background border-b px-6 py-4">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-lg">
                            <Shield className="h-5 w-5 text-indigo-500" />
                            Forensic Analysis Report
                        </DialogTitle>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                            <Badge variant="outline">{report.analysisVersion}</Badge>
                            <Badge variant="outline">{report.analysisScope}</Badge>
                            <span className="ml-auto">{new Date(report.generatedAt).toLocaleString()}</span>
                        </div>
                    </DialogHeader>
                </div>

                <div className="px-6 py-5 space-y-6">

                    {/* ── 1. Confidence Overview ── */}
                    <div className={`rounded-xl border-2 p-5 ${levelConfig.bg} ${levelConfig.border}`}>
                        <div className="flex items-start gap-4">
                            <div className="text-3xl">{levelConfig.icon}</div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-baseline gap-2 mb-1">
                                    <span className={`text-xl font-bold ${levelConfig.color}`}>
                                        {levelConfig.label} Confidence
                                    </span>
                                    <span className="text-sm text-muted-foreground">
                                        ({Math.round(overall * 100)}% overall)
                                    </span>
                                </div>
                                <p className="text-sm text-muted-foreground mb-4">
                                    {report.confidence.interpretation.description}
                                </p>
                                <div className="grid grid-cols-2 gap-3">
                                    <ConfidenceMeter value={report.confidence.breakdown.syllabusClarity} label="Syllabus Clarity" />
                                    <ConfidenceMeter value={report.confidence.breakdown.paperCount} label="Paper Data" />
                                    <ConfidenceMeter value={report.confidence.breakdown.patternConsistency} label="Pattern Consistency" />
                                    <ConfidenceMeter value={report.confidence.breakdown.parsingQuality} label="Parsing Quality" />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* ── 1.5. Advanced AI Insights (If Available) ── */}
                    {report.advancedInsights && (
                        <div className="rounded-xl border-2 border-indigo-500/30 bg-gradient-to-br from-indigo-500/10 to-purple-500/5 p-1">
                            <div className="bg-card rounded-lg p-5">
                                <div className="flex items-center gap-2 mb-4">
                                    <div className="p-2 bg-indigo-500 rounded-lg text-white">
                                        <BrainCircuit className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-lg text-indigo-600 dark:text-indigo-400">Advanced AI Intelligence</h3>
                                        <p className="text-xs text-muted-foreground">Deep patterned analysis from RAW papers data.</p>
                                    </div>
                                </div>
                                
                                <p className="text-sm text-foreground mb-6 leading-relaxed italic border-l-2 border-indigo-300 pl-3">
                                    "{report.advancedInsights.overallSummary}"
                                </p>

                                <div className="space-y-6">
                                    <div className="space-y-4">
                                        <h4 className="flex items-center gap-2 text-md font-semibold text-foreground"><Layers className="h-4 w-4 text-indigo-500"/> Category-Wise Intelligence</h4>
                                        {report.advancedInsights.subjects.map((subject, idx) => (
                                            <div key={idx} className="bg-card border border-border/50 p-4 rounded-xl shadow-sm">
                                                <h5 className="font-bold text-base mb-3 text-indigo-600 dark:text-indigo-400">{subject.subjectName}</h5>
                                                
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    {/* High Weightage */}
                                                    <div className="space-y-2">
                                                        <span className="text-xs font-semibold text-muted-foreground uppercase">High Weightage Targets</span>
                                                        {subject.highWeightageTopics.map((topic, tIdx) => (
                                                            <div key={tIdx} className="bg-muted/40 p-2.5 rounded-md border border-border/40">
                                                                <div className="flex justify-between items-center mb-1">
                                                                    <span className="font-semibold text-sm">{topic.topic}</span>
                                                                    <Badge className="bg-rose-500 hover:bg-rose-600 text-[10px]">{topic.weightageScore}/100</Badge>
                                                                </div>
                                                                <p className="text-[11px] text-muted-foreground"><strong>{topic.frequency}:</strong> {topic.reasoning}</p>
                                                            </div>
                                                        ))}
                                                    </div>

                                                    {/* Repeated Patterns */}
                                                    <div className="space-y-2">
                                                        <span className="text-xs font-semibold text-muted-foreground uppercase">Tested Patterns</span>
                                                        {subject.repeatedPatterns.map((pat, pIdx) => (
                                                            <div key={pIdx} className="bg-muted/40 p-2.5 rounded-md border border-border/40">
                                                                <p className="text-sm font-medium mb-1">{pat.patternDescription}</p>
                                                                <p className="text-[11px] text-muted-foreground italic">e.g. {pat.examplesFound}</p>
                                                            </div>
                                                        ))}
                                                        <div className="mt-2 text-xs flex items-center gap-1.5 p-2 bg-amber-50/50 dark:bg-amber-950/20 text-amber-600 rounded-md">
                                                            <Target className="h-3.5 w-3.5 shrink-0" />
                                                            <span>Difficulty Trend: <strong>{subject.difficultyTrend}</strong></span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="space-y-3 pt-4 border-t border-border/50">
                                        <h4 className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="h-4 w-4 text-amber-500"/> Global Predictive Trends</h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            {report.advancedInsights.predictiveTrends.map((trend, i) => (
                                                <div key={i} className="bg-muted/40 p-3 rounded-md text-sm border border-border/50">
                                                    <span className="font-medium text-foreground block mb-1">{trend.trend}</span>
                                                    <p className="text-xs text-muted-foreground mb-2">{trend.explanation}</p>
                                                    <div className="flex flex-wrap gap-1">
                                                        {trend.relatedTopics.map(t => <Badge key={t} variant="outline" className="text-[10px]">{t}</Badge>)}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    
                                    <div className="md:col-span-2 mt-2 pt-4 border-t border-border/50">
                                        <h4 className="mb-3 text-sm font-semibold">Strategic Vectors</h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div className="flex gap-3 items-start">
                                                <Clock className="h-5 w-5 text-indigo-400 mt-0.5 shrink-0" />
                                                <div>
                                                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">Time Management</span>
                                                    <span className="text-sm">{report.advancedInsights.examStrategy.timeManagement}</span>
                                                </div>
                                            </div>
                                            <div className="flex gap-3 items-start">
                                                <AlertOctagon className="h-5 w-5 text-rose-400 mt-0.5 shrink-0" />
                                                <div>
                                                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">Tactics</span>
                                                    <span className="text-sm">{report.advancedInsights.examStrategy.negativeMarkingTactics}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                            </div>
                        </div>
                    )}

                    {/* ── 2. Observed Syllabus Structure ── */}
                    <div className="rounded-xl border bg-card p-5">
                        <SectionHeader
                            icon={<FileText className="h-4 w-4" />}
                            title="Observed Syllabus Structure"
                            badge={`${report.observedStructure.subjects.length} subjects`}
                        />

                        {report.observedStructure.subjects.length > 0 ? (
                            <div className="space-y-2">
                                {report.observedStructure.subjects.map((subject, idx) => (
                                    <div key={idx} className="border rounded-lg overflow-hidden">
                                        <button
                                            className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted/50 transition-colors text-left"
                                            onClick={() => setExpandedSubject(expandedSubject === idx ? null : idx)}
                                        >
                                            <div className="flex items-center gap-2">
                                                <span className="font-medium text-sm">{subject.name}</span>
                                                <Badge variant="secondary" className="text-xs">
                                                    {subject.topics.length} topics
                                                </Badge>
                                            </div>
                                            {expandedSubject === idx
                                                ? <ChevronUp className="h-4 w-4 text-muted-foreground" />
                                                : <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                            }
                                        </button>

                                        {expandedSubject === idx && (
                                            <div className="border-t bg-muted/20 px-4 py-3">
                                                {subject.topics.length > 0 ? (
                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                                        {subject.topics.map((topic, tIdx) => (
                                                            <div
                                                                key={tIdx}
                                                                className="flex items-center justify-between text-sm bg-background rounded-md px-3 py-1.5 border"
                                                            >
                                                                <span className="text-foreground truncate">{topic.name}</span>
                                                                <span className="text-xs text-muted-foreground ml-2 shrink-0">
                                                                    {Math.round(topic.sourceConfidence * 100)}% confidence
                                                                </span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <p className="text-sm text-muted-foreground">No topics extracted from this subject</p>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-8 text-muted-foreground">
                                <FileText className="h-8 w-8 mx-auto mb-2 opacity-40" />
                                <p className="text-sm">No syllabus structure extracted</p>
                                <p className="text-xs mt-1">Paste a syllabus or upload a PDF to improve extraction</p>
                            </div>
                        )}
                    </div>

                    {/* ── 3. Topic Evidence (Visual Bars) ── */}
                    <div className="rounded-xl border bg-card p-5">
                        <SectionHeader
                            icon={<BarChart2 className="h-4 w-4" />}
                            title="Topic Evidence (Appearance Counts)"
                            badge={`${report.topicEvidence.length} topics`}
                        />

                        <div className="bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg p-3 mb-4 text-xs text-amber-900 dark:text-amber-100 flex items-start gap-2">
                            <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                            <span><strong>Note:</strong> These are observed paper appearances only — not importance rankings or study priorities.</span>
                        </div>

                        {report.topicEvidence.length > 0 ? (
                            <>
                                <div className="space-y-2">
                                    {visibleEvidence.map((ev, idx) => (
                                        <div
                                            key={idx}
                                            className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-muted/30 transition-colors group"
                                        >
                                            <div className="w-6 text-xs text-muted-foreground text-center font-mono">{idx + 1}</div>
                                            <div className="flex-1 min-w-0">
                                                <div className="text-sm font-medium truncate">{ev.topicName}</div>
                                                <div className="text-xs text-muted-foreground">{ev.interpretationGuard.description}</div>
                                            </div>
                                            <EvidenceBar appearances={ev.appearances} max={maxAppearances} />
                                        </div>
                                    ))}
                                </div>
                                {sortedEvidence.length > 8 && (
                                    <button
                                        onClick={() => setShowAllEvidence(!showAllEvidence)}
                                        className="mt-3 w-full text-center text-xs text-indigo-600 hover:text-indigo-700 font-medium py-2"
                                    >
                                        {showAllEvidence
                                            ? `Show less ↑`
                                            : `Show ${sortedEvidence.length - 8} more topics ↓`}
                                    </button>
                                )}
                            </>
                        ) : (
                            <div className="text-center py-6 text-muted-foreground">
                                <BarChart2 className="h-8 w-8 mx-auto mb-2 opacity-40" />
                                <p className="text-sm">No topic evidence — upload model papers to enable this</p>
                            </div>
                        )}
                    </div>

                    {/* ── 4. Question Patterns + Exam Signals — side by side ── */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="rounded-xl border bg-card p-5">
                            <SectionHeader icon={<Activity className="h-4 w-4" />} title="Question Patterns" />
                            {report.questionPatterns.length > 0 ? (
                                <div className="space-y-2">
                                    {report.questionPatterns.map((pattern, idx) => (
                                        <div key={idx} className="flex justify-between items-center text-sm py-1.5 border-b border-dashed last:border-0">
                                            <span className="text-foreground">{pattern.patternType}</span>
                                            <Badge variant="outline">{pattern.frequency}×</Badge>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-sm text-muted-foreground">No patterns detected</p>
                            )}
                        </div>

                        <div className="rounded-xl border bg-card p-5">
                            <SectionHeader icon={<Layers className="h-4 w-4" />} title="Exam Signals" />
                            <div className="space-y-3">
                                {[
                                    { label: 'Difficulty Profile', value: report.examSignals.difficultyProfile },
                                    { label: 'Time Pressure', value: report.examSignals.timePressureSignal },
                                    { label: 'Negative Marking', value: report.examSignals.negativeMarkingSensitivity },
                                ].map(({ label, value }) => (
                                    <div key={label} className="flex justify-between items-center">
                                        <span className="text-sm text-muted-foreground">{label}</span>
                                        <Badge variant="secondary" className="capitalize">{value}</Badge>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* ── 5. Topic Couplings ── */}
                    {report.topicCouplings && report.topicCouplings.length > 0 && (
                        <div className="rounded-xl border bg-card p-5">
                            <SectionHeader
                                icon={<Link2 className="h-4 w-4" />}
                                title="Topic Co-occurrences"
                                badge={`${report.topicCouplings.length} pairs`}
                            />
                            <p className="text-xs text-muted-foreground mb-3">
                                Topics that frequently appear together in the same question.
                            </p>
                            <div className="space-y-2">
                                {report.topicCouplings.slice(0, 5).map((c, idx) => (
                                    <div key={idx} className="flex items-center gap-2 text-sm p-2 rounded-lg bg-muted/30">
                                        <span className="font-medium text-indigo-600 dark:text-indigo-400 truncate max-w-[35%]">{c.primaryTopic}</span>
                                        <Link2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                        <span className="text-muted-foreground truncate">{c.secondaryTopics.slice(0, 2).join(', ')}</span>
                                        <Badge variant="outline" className="ml-auto shrink-0 text-xs">{c.evidenceCount} q's</Badge>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* ── 6. Limits & Gaps (Critical — highlighted) ── */}
                    <div className="rounded-xl border-2 border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-950 p-5">
                        <SectionHeader
                            icon={<AlertTriangle className="h-4 w-4 text-orange-600" />}
                            title="Limits, Unknowns & Gaps"
                            badge={totalConflicts > 0 ? `${totalConflicts} conflicts` : undefined}
                        />

                        <div className="space-y-4 text-sm">
                            {report.limits.assumptions.length > 0 && (
                                <div>
                                    <div className="font-medium text-orange-900 dark:text-orange-100 mb-1">Assumptions Made</div>
                                    <ul className="space-y-1 text-orange-800 dark:text-orange-200">
                                        {report.limits.assumptions.map((a, i) => <li key={i}>• {a}</li>)}
                                    </ul>
                                </div>
                            )}
                            {report.limits.dataGaps.length > 0 && (
                                <div>
                                    <div className="font-medium text-orange-900 dark:text-orange-100 mb-1">Data Gaps</div>
                                    <ul className="space-y-1 text-orange-800 dark:text-orange-200">
                                        {report.limits.dataGaps.map((g, i) => <li key={i}>• {g}</li>)}
                                    </ul>
                                </div>
                            )}
                            {report.limits.weakSignals && report.limits.weakSignals.length > 0 && (
                                <div>
                                    <div className="font-medium text-orange-900 dark:text-orange-100 mb-1">Weak Signals</div>
                                    <ul className="space-y-1 text-orange-800 dark:text-orange-200">
                                        {report.limits.weakSignals.map((s, i) => <li key={i}>• {s}</li>)}
                                    </ul>
                                </div>
                            )}
                            {report.limits.evidenceConflicts.length > 0 && (
                                <div>
                                    <div className="font-medium text-orange-900 dark:text-orange-100 mb-2">
                                        Evidence Conflicts
                                        {highConflicts > 0 && (
                                            <Badge variant="destructive" className="ml-2 text-xs">{highConflicts} blocking</Badge>
                                        )}
                                    </div>
                                    <ul className="space-y-1.5">
                                        {report.limits.evidenceConflicts.map((c, i) => (
                                            <li key={i} className="flex items-start gap-2">
                                                <Badge
                                                    variant={c.severity === 'high' ? 'destructive' : 'outline'}
                                                    className="text-xs shrink-0 mt-0.5"
                                                >
                                                    {c.severity}
                                                </Badge>
                                                <span className="text-orange-800 dark:text-orange-200 text-xs">{c.description}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                            {report.limits.assumptions.length === 0 && report.limits.dataGaps.length === 0 && report.limits.evidenceConflicts.length === 0 && (
                                <p className="text-orange-700 dark:text-orange-300 text-sm">No major limits detected with available data.</p>
                            )}
                        </div>
                    </div>

                    {/* ── 7. Confirmation Gate ── */}
                    <div className="rounded-xl border-2 border-dashed border-muted p-5 bg-muted/30">
                        <h3 className="font-semibold mb-1">Review This Analysis</h3>
                        <p className="text-sm text-muted-foreground mb-4">
                            This is a forensic proposal only. Review the confidence, limits, and gaps before proceeding.
                            Confirming locks this report and enables the Coaching Plan.
                        </p>
                        <div className="flex flex-wrap gap-3">
                            <Button onClick={onConfirm} className="gap-2">
                                <CheckCircle2 className="h-4 w-4" />
                                Confirm Analysis
                            </Button>
                            <Button onClick={onEditInputs} variant="outline" className="gap-2">
                                <FileText className="h-4 w-4" />
                                Edit Inputs
                            </Button>
                            <Button onClick={onReject} variant="ghost" className="gap-2 text-destructive hover:text-destructive">
                                <XCircle className="h-4 w-4" />
                                Reject & Discard
                            </Button>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
