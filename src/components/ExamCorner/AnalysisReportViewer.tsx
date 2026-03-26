// Step 2B: Analysis Report Viewer
// Calm, neutral, non-actionable UI for displaying forensic analysis
// CRITICAL: No charts implying importance, no priority language, explicit uncertainty

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, CheckCircle2, XCircle, FileText, TrendingUp, AlertTriangle } from 'lucide-react';
import type { ExamAnalysisReport } from '@/types/examTypes';

interface AnalysisReportViewerProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    report: ExamAnalysisReport;
    onConfirm: () => void;
    onReject: () => void;
    onEditInputs: () => void;
}

export function AnalysisReportViewer({
    open,
    onOpenChange,
    report,
    onConfirm,
    onReject,
    onEditInputs
}: AnalysisReportViewerProps) {
    const confidenceColor =
        report.confidence.interpretation.level === 'unreliable' ? 'text-red-600' :
            report.confidence.interpretation.level === 'partial' ? 'text-yellow-600' :
                'text-green-600';

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Forensic Analysis Report</DialogTitle>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Badge variant="outline">{report.analysisVersion}</Badge>
                        <Badge variant="outline">{report.analysisScope}</Badge>
                        <span>Generated: {new Date(report.generatedAt).toLocaleString()}</span>
                    </div>
                </DialogHeader>

                <div className="space-y-6 py-4">
                    {/* Confidence & Reliability (PROMINENT) */}
                    <Card className="p-6 border-2">
                        <div className="flex items-start gap-4">
                            <AlertCircle className={`h-6 w-6 ${confidenceColor} flex-shrink-0`} />
                            <div className="flex-1">
                                <h3 className="font-semibold mb-2">Analysis Reliability</h3>
                                <div className="space-y-2">
                                    <div>
                                        <span className="text-sm font-medium">Level: </span>
                                        <span className={`text-sm font-bold ${confidenceColor}`}>
                                            {report.confidence.interpretation.level.toUpperCase()}
                                        </span>
                                        <span className="text-sm text-muted-foreground ml-2">
                                            ({Math.round(report.confidence.overall * 100)}%)
                                        </span>
                                    </div>
                                    <p className="text-sm text-muted-foreground">
                                        {report.confidence.interpretation.description}
                                    </p>
                                    <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
                                        <div>Syllabus Clarity: {Math.round(report.confidence.breakdown.syllabusClarity * 100)}%</div>
                                        <div>Paper Count: {Math.round(report.confidence.breakdown.paperCount * 100)}%</div>
                                        <div>Pattern Consistency: {Math.round(report.confidence.breakdown.patternConsistency * 100)}%</div>
                                        <div>Parsing Quality: {Math.round(report.confidence.breakdown.parsingQuality * 100)}%</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </Card>

                    {/* Observed Syllabus Structure */}
                    <Card className="p-6">
                        <h3 className="font-semibold mb-3 flex items-center gap-2">
                            <FileText className="h-5 w-5" />
                            Observed Syllabus Structure
                        </h3>
                        <div className="bg-slate-50 dark:bg-slate-900 p-3 rounded text-xs mb-2">
                            <span className="font-medium">Source: </span>
                            <span className="text-muted-foreground">{report.observedStructure.authority}</span>
                            <span className="mx-2">•</span>
                            <span className="font-medium">Type: </span>
                            <span className="text-muted-foreground">{report.observedStructure.structureType}</span>
                        </div>
                        {report.observedStructure.subjects.length > 0 ? (
                            <div className="space-y-3">
                                {report.observedStructure.subjects.map((subject, idx) => (
                                    <div key={idx} className="border-l-2 border-slate-300 pl-4">
                                        <div className="font-medium">{subject.name}</div>
                                        {subject.topics.length > 0 ? (
                                            <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                                                {subject.topics.map((topic, topicIdx) => (
                                                    <li key={topicIdx} className="flex items-start gap-2">
                                                        <span className="text-slate-400">•</span>
                                                        <span>{topic.name}</span>
                                                        <span className="text-xs">
                                                            (confidence: {Math.round(topic.sourceConfidence * 100)}%)
                                                        </span>
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : (
                                            <p className="text-sm text-muted-foreground mt-1">No topics extracted</p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground">No syllabus structure provided</p>
                        )}
                    </Card>

                    {/* Topic Evidence (Counts Only - NO Priority) */}
                    <Card className="p-6">
                        <h3 className="font-semibold mb-3 flex items-center gap-2">
                            <TrendingUp className="h-5 w-5" />
                            Topic Evidence (Appearance Counts)
                        </h3>
                        <div className="bg-yellow-50 dark:bg-yellow-950 border border-yellow-200 dark:border-yellow-800 p-3 rounded mb-3">
                            <p className="text-sm text-yellow-900 dark:text-yellow-100">
                                ⚠️ <strong>Important:</strong> These are observed counts only, NOT priorities or importance rankings.
                            </p>
                        </div>
                        {report.topicEvidence.length > 0 ? (
                            <div className="space-y-2">
                                {report.topicEvidence.map((evidence, idx) => (
                                    <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-900 rounded">
                                        <div className="flex-1">
                                            <div className="font-medium">{evidence.topicName}</div>
                                            <div className="text-xs text-muted-foreground mt-1">
                                                {evidence.interpretationGuard.description}
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-lg font-bold">{evidence.appearances}</div>
                                            <div className="text-xs text-muted-foreground">appearances</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground">No topic evidence available</p>
                        )}
                    </Card>

                    {/* Question Patterns (Descriptive Only) */}
                    <Card className="p-6">
                        <h3 className="font-semibold mb-3">Question Patterns (Descriptive)</h3>
                        {report.questionPatterns.length > 0 ? (
                            <div className="space-y-2">
                                {report.questionPatterns.map((pattern, idx) => (
                                    <div key={idx} className="p-3 bg-slate-50 dark:bg-slate-900 rounded">
                                        <div className="font-medium">{pattern.patternType}</div>
                                        <div className="text-sm text-muted-foreground">
                                            Frequency: {pattern.frequency}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground">No patterns detected</p>
                        )}
                    </Card>

                    {/* Exam Signals (Labels Only) */}
                    <Card className="p-6">
                        <h3 className="font-semibold mb-3">Exam Signals</h3>
                        <div className="grid grid-cols-3 gap-4">
                            <div>
                                <div className="text-xs text-muted-foreground">Difficulty Profile</div>
                                <div className="font-medium">{report.examSignals.difficultyProfile}</div>
                            </div>
                            <div>
                                <div className="text-xs text-muted-foreground">Time Pressure</div>
                                <div className="font-medium">{report.examSignals.timePressureSignal}</div>
                            </div>
                            <div>
                                <div className="text-xs text-muted-foreground">Negative Marking Sensitivity</div>
                                <div className="font-medium">{report.examSignals.negativeMarkingSensitivity}</div>
                            </div>
                        </div>
                    </Card>

                    {/* Limits & Unknowns (CRITICAL - HIGHLIGHTED) */}
                    <Card className="p-6 border-2 border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-950">
                        <h3 className="font-semibold mb-3 flex items-center gap-2 text-orange-900 dark:text-orange-100">
                            <AlertTriangle className="h-5 w-5" />
                            Limits, Unknowns & Gaps
                        </h3>
                        <div className="space-y-4">
                            {report.limits.assumptions.length > 0 && (
                                <div>
                                    <div className="text-sm font-medium mb-1">Assumptions Made:</div>
                                    <ul className="text-sm text-muted-foreground space-y-1">
                                        {report.limits.assumptions.map((assumption, idx) => (
                                            <li key={idx}>• {assumption}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                            {report.limits.dataGaps.length > 0 && (
                                <div>
                                    <div className="text-sm font-medium mb-1">Data Gaps:</div>
                                    <ul className="text-sm text-muted-foreground space-y-1">
                                        {report.limits.dataGaps.map((gap, idx) => (
                                            <li key={idx}>• {gap}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                            {report.limits.evidenceConflicts.length > 0 && (
                                <div>
                                    <div className="text-sm font-medium mb-1">Evidence Conflicts:</div>
                                    <ul className="text-sm text-muted-foreground space-y-1">
                                        {report.limits.evidenceConflicts.map((conflict, idx) => (
                                            <li key={idx} className="flex items-start gap-2">
                                                <Badge variant={conflict.severity === 'high' ? 'destructive' : 'outline'} className="text-xs">
                                                    {conflict.severity}
                                                </Badge>
                                                <span>{conflict.description}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    </Card>

                    {/* Confirmation Gate */}
                    <Card className="p-6 bg-slate-100 dark:bg-slate-900">
                        <h3 className="font-semibold mb-3">Review This Analysis</h3>
                        <p className="text-sm text-muted-foreground mb-4">
                            This analysis is a proposal. Review the limits and confidence before proceeding.
                        </p>
                        <div className="flex gap-3">
                            <Button
                                onClick={onConfirm}
                                className="flex-1"
                                variant="default"
                            >
                                <CheckCircle2 className="h-4 w-4 mr-2" />
                                Confirm Analysis
                            </Button>
                            <Button
                                onClick={onEditInputs}
                                className="flex-1"
                                variant="outline"
                            >
                                <FileText className="h-4 w-4 mr-2" />
                                Edit Inputs
                            </Button>
                            <Button
                                onClick={onReject}
                                className="flex-1"
                                variant="outline"
                            >
                                <XCircle className="h-4 w-4 mr-2" />
                                Reject & Discard
                            </Button>
                        </div>
                    </Card>
                </div>
            </DialogContent>
        </Dialog>
    );
}
