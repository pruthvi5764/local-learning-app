import { useState, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
    Link2, Loader2, CheckCircle2, XCircle, AlertCircle, FileText,
    ChevronRight, Globe, BookOpen, FileQuestion, Calendar, AlertTriangle,
    ExternalLink, ArrowLeft, Search, Download, Zap
} from 'lucide-react';
import { discoverExamsOnPage, type ExamListing } from '@/lib/intelligent-scraper';
import { drillExamForensics, drillMultipleExamForensics, type ForensicDrillResult, type DrillProgress } from '@/lib/exam-forensic-driller';
import { transformForensicDrillToExamConfig, type ForensicDrillMeta } from '@/lib/scraping-transformers';
import type { PredefinedExamConfig } from '@/types/examTypes';

// ─── Types ────────────────────────────────────────────────────────────────────

type WizardStep = 'input' | 'discovery' | 'drilling' | 'done';

interface URLExamImporterProps {
    isOpen: boolean;
    onClose: () => void;
    onImport: (data: PredefinedExamConfig, drillMeta?: ForensicDrillMeta) => void;
    initialUrls?: string[];
    autoStart?: boolean;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StepIndicator({ step }: { step: WizardStep }) {
    const steps: { id: WizardStep; label: string }[] = [
        { id: 'input', label: 'URL' },
        { id: 'discovery', label: 'Discover' },
        { id: 'drilling', label: 'Extract' }
    ];
    const activeIdx = steps.findIndex(s => s.id === step);

    return (
        <div className="flex items-center gap-2 mb-6">
            {steps.map((s, i) => (
                <div key={s.id} className="flex items-center gap-2">
                    <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all ${
                        i === activeIdx
                            ? 'bg-blue-600 text-white'
                            : i < activeIdx
                                ? 'bg-green-600/20 text-green-400 border border-green-600/30'
                                : 'bg-slate-800 text-slate-500'
                    }`}>
                        {i < activeIdx
                            ? <CheckCircle2 className="h-3 w-3" />
                            : <span className="w-3 h-3 flex items-center justify-center text-[10px]">{i + 1}</span>
                        }
                        {s.label}
                    </div>
                    {i < steps.length - 1 && (
                        <ChevronRight className="h-3 w-3 text-slate-600" />
                    )}
                </div>
            ))}
        </div>
    );
}

function ProgressLog({ logs }: { logs: DrillProgress[] }) {
    return (
        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {logs.map((log, i) => (
                <div key={i} className={`flex items-start gap-2.5 py-2 px-3 rounded-lg text-sm border transition-all ${
                    !log.done
                        ? 'bg-blue-500/5 border-blue-500/20'
                        : log.success
                            ? 'bg-green-500/5 border-green-500/20'
                            : 'bg-slate-800/50 border-slate-700/50'
                }`}>
                    <div className="mt-0.5 shrink-0">
                        {!log.done
                            ? <Loader2 className="h-4 w-4 text-blue-400 animate-spin" />
                            : log.success
                                ? <CheckCircle2 className="h-4 w-4 text-green-400" />
                                : <AlertCircle className="h-4 w-4 text-slate-500" />
                        }
                    </div>
                    <div className="flex-1 min-w-0">
                        <span className={`font-medium ${
                            !log.done ? 'text-blue-300' : log.success ? 'text-green-300' : 'text-slate-400'
                        }`}>{log.stage}</span>
                        <p className="text-slate-500 text-xs mt-0.5 truncate">{log.detail}</p>
                    </div>
                </div>
            ))}
        </div>
    );
}

import { useEffect } from 'react';

// ─── Main Component ───────────────────────────────────────────────────────────

export function URLExamImporter({ isOpen, onClose, onImport, initialUrls, autoStart }: URLExamImporterProps) {
    const defaultUrl = initialUrls && initialUrls.length > 0 ? initialUrls[0] : '';
    const [url, setUrl] = useState(defaultUrl);
    const [step, setStep] = useState<WizardStep>('input');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Step 2 state
    const [discoveredExams, setDiscoveredExams] = useState<ExamListing[]>([]);
    const [selectedExam, setSelectedExam] = useState<ExamListing | null>(null);

    // Step 3 state
    const [drillLogs, setDrillLogs] = useState<DrillProgress[]>([]);
    const [drillResult, setDrillResult] = useState<ForensicDrillResult | null>(null);

    const resetState = () => {
        setUrl('');
        setStep('input');
        setIsLoading(false);
        setError(null);
        setDiscoveredExams([]);
        setSelectedExam(null);
        setDrillLogs([]);
        setDrillResult(null);
    };

    const handleClose = () => { resetState(); onClose(); };

    useEffect(() => {
        if (isOpen && initialUrls && initialUrls.length > 0) {
            setUrl(initialUrls[0]);
            if (autoStart) {
                // Short delay to allow modal animation
                if (initialUrls.length > 1) {
                    setTimeout(() => handleMultiDrill(initialUrls), 100);
                } else {
                    setTimeout(() => handleDiscover(initialUrls[0], true), 100);
                }
            }
        }
    }, [isOpen, initialUrls, autoStart]);

    useEffect(() => {
        if (!isOpen) {
            resetState();
        }
    }, [isOpen]);

    // ── Phase 1: Discover exams on the page ──────────────────────────────────
    
    // ── Phase 2b: Multi-Drill ────────────────────────────────────────────────
    const handleMultiDrill = async (urls: string[]) => {
        setStep('drilling');
        setDrillLogs([]);
        setDrillResult(null);
        setIsLoading(true);

        const onProgress = (p: DrillProgress) => {
            setDrillLogs(prev => {
                const idx = prev.findIndex(l => l.stage === p.stage && !l.done);
                if (idx !== -1) {
                    const next = [...prev];
                    next[idx] = p;
                    return next;
                }
                return [...prev, p];
            });
        };

        try {
            const domainName = new URL(urls[0]).hostname;
            const result = await drillMultipleExamForensics(urls, domainName, onProgress);
            setDrillResult(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Multi-Forensic drill failed');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDiscover = async (overrideUrl?: string, pipeToDrill?: boolean) => {
        const targetUrl = overrideUrl || url;
        if (!targetUrl.trim()) { setError('Please enter a URL'); return; }
        const trimmed = targetUrl.trim().startsWith('http') ? targetUrl.trim() : `https://${targetUrl.trim()}`;

        setIsLoading(true);
        setError(null);
        setDiscoveredExams([]);
        setSelectedExam(null);

        try {
            const exams = await discoverExamsOnPage(trimmed);
            let finalExams = exams;

            if (exams.length === 0) {
                // No exam listings found — treat the URL itself as a direct exam page
                finalExams = [{
                    name: new URL(trimmed).hostname,
                    description: 'No specific exam listings detected. This URL will be analyzed directly.',
                    examUrl: trimmed,
                    tags: ['Direct'],
                    confidence: 0.4,
                    rawLink: { text: trimmed, href: trimmed, context: '', isLikelyExam: true }
                }];
            }
            
            setDiscoveredExams(finalExams);

            if (pipeToDrill && finalExams.length > 0) {
                // Automatically pipe to drill
                setSelectedExam(finalExams[0]);
                handleDrill(finalExams[0]);
            } else {
                setStep('discovery');
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load the page. Please check the URL.');
        } finally {
            setIsLoading(false);
        }
    };

    // ── Phase 2: Deep drill selected exam ────────────────────────────────────
    const handleDrill = async (overrideExam?: ExamListing) => {
        const targetExam = overrideExam || selectedExam;
        if (!targetExam) return;
        setStep('drilling');
        setSelectedExam(targetExam);
        setDrillLogs([]);
        setDrillResult(null);
        setIsLoading(true);

        const onProgress = (p: DrillProgress) => {
            setDrillLogs(prev => {
                // Update running stage or append new
                const idx = prev.findIndex(l => l.stage === p.stage && !l.done);
                if (idx !== -1) {
                    const next = [...prev];
                    next[idx] = p;
                    return next;
                }
                return [...prev, p];
            });
        };

        try {
            const result = await drillExamForensics(targetExam.examUrl, targetExam.name, onProgress);
            setDrillResult(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Forensic drill failed');
        } finally {
            setIsLoading(false);
        }
    };

    // ── Phase 3: Import ───────────────────────────────────────────────────────
    const handleImport = () => {
        if (!drillResult) return;
        const [config, meta] = transformForensicDrillToExamConfig(drillResult);
        onImport(config, meta);
        handleClose();
    };

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <Dialog open={isOpen} onOpenChange={handleClose}>
            <DialogContent className="w-[95vw] max-w-2xl max-h-[90vh] overflow-y-auto bg-slate-950 border-slate-800 p-0 rounded-2xl">

                {/* Header */}
                <div className="p-5 border-b border-slate-800 bg-gradient-to-r from-slate-900 to-slate-950">
                    <DialogHeader className="space-y-0">
                        <DialogTitle className="text-lg font-bold text-white flex items-center gap-2.5">
                            <div className="p-1.5 bg-blue-500/15 rounded-lg border border-blue-500/20">
                                <Globe className="h-4 w-4 text-blue-400" />
                            </div>
                            Import Exam from URL
                        </DialogTitle>
                        <p className="text-slate-500 text-xs mt-1.5">
                            Paste any exam website — we'll discover all listed exams, drill into yours, and download syllabus + papers.
                        </p>
                    </DialogHeader>

                    {/* Step Indicator */}
                    {step !== 'input' && (
                        <div className="mt-4">
                            <StepIndicator step={step} />
                        </div>
                    )}
                </div>

                <div className="p-5 space-y-5">

                    {/* ─── STEP 1: URL Input ─────────────────────────────────────── */}
                    {step === 'input' && (
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
                                    <Link2 className="h-3 w-3" /> Website URL
                                </label>
                                <div className="flex gap-2">
                                    <Input
                                        value={url}
                                        onChange={e => setUrl(e.target.value)}
                                        onKeyDown={e => e.key === 'Enter' && !isLoading && handleDiscover()}
                                        placeholder="https://nta.ac.in or https://bhu.ac.in/syllabus"
                                        className="bg-slate-900 border-slate-700 text-white placeholder:text-slate-600 h-11 text-sm focus:border-blue-500/50"
                                        disabled={isLoading}
                                    />
                                    <Button
                                        onClick={() => handleDiscover()}
                                        disabled={isLoading || !url.trim()}
                                        className="h-11 px-5 bg-blue-600 hover:bg-blue-700 font-medium shrink-0"
                                    >
                                        {isLoading
                                            ? <Loader2 className="h-4 w-4 animate-spin" />
                                            : <><Search className="h-4 w-4 mr-1.5" />Analyze</>
                                        }
                                    </Button>
                                </div>
                            </div>

                            {/* Example URLs */}
                            <div className="space-y-1.5">
                                <p className="text-xs text-slate-600">Try these:</p>
                                <div className="flex flex-wrap gap-1.5">
                                    {[
                                        'nta.ac.in', 'upsc.gov.in', 'ssc.nic.in',
                                        'bhu.ac.in', 'du.ac.in/syllabus'
                                    ].map(site => (
                                        <button
                                            key={site}
                                            onClick={() => setUrl(`https://${site}`)}
                                            className="text-xs px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 border border-slate-700 transition-colors"
                                        >
                                            {site}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Features */}
                            <div className="grid grid-cols-3 gap-3 pt-2">
                                {[
                                    { icon: Search, label: 'Discovers all exams on the page', color: 'text-blue-400', bg: 'bg-blue-500/10' },
                                    { icon: FileText, label: 'Downloads syllabus & past papers', color: 'text-purple-400', bg: 'bg-purple-500/10' },
                                    { icon: Zap, label: 'Pre-fills forensic analysis', color: 'text-amber-400', bg: 'bg-amber-500/10' }
                                ].map(({ icon: Icon, label, color, bg }) => (
                                    <div key={label} className="bg-slate-900 rounded-xl p-3 border border-slate-800 text-center">
                                        <div className={`${bg} w-8 h-8 rounded-lg flex items-center justify-center mx-auto mb-2`}>
                                            <Icon className={`h-4 w-4 ${color}`} />
                                        </div>
                                        <p className="text-xs text-slate-400 leading-snug">{label}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* ─── STEP 2: Exam Discovery ────────────────────────────────── */}
                    {step === 'discovery' && (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="text-sm font-semibold text-white">
                                        {discoveredExams.length} exam{discoveredExams.length !== 1 ? 's' : ''} found
                                    </h3>
                                    <p className="text-xs text-slate-500 mt-0.5">Select one to deep-analyze</p>
                                </div>
                                <button
                                    onClick={() => { setStep('input'); setDiscoveredExams([]); setSelectedExam(null); }}
                                    className="text-xs text-slate-500 hover:text-slate-300 flex items-center gap-1 transition-colors"
                                >
                                    <ArrowLeft className="h-3 w-3" /> Different URL
                                </button>
                            </div>

                            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                                {discoveredExams.map((exam, i) => (
                                    <button
                                        key={i}
                                        onClick={() => setSelectedExam(exam)}
                                        className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                                            selectedExam?.examUrl === exam.examUrl
                                                ? 'border-blue-500/60 bg-blue-500/10 ring-1 ring-blue-500/30'
                                                : 'border-slate-800 bg-slate-900/60 hover:border-slate-600'
                                        }`}
                                    >
                                        <div className="flex items-start gap-3">
                                            <div className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                                selectedExam?.examUrl === exam.examUrl
                                                    ? 'border-blue-500 bg-blue-500'
                                                    : 'border-slate-600'
                                            }`}>
                                                {selectedExam?.examUrl === exam.examUrl && (
                                                    <div className="w-1.5 h-1.5 rounded-full bg-white" />
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="text-sm font-medium text-white">{exam.name}</span>
                                                    <div className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                                                        exam.confidence > 0.7
                                                            ? 'bg-green-500/15 text-green-400'
                                                            : exam.confidence > 0.4
                                                                ? 'bg-amber-500/15 text-amber-400'
                                                                : 'bg-slate-700 text-slate-400'
                                                    }`}>
                                                        {Math.round(exam.confidence * 100)}% match
                                                    </div>
                                                </div>
                                                {exam.description && (
                                                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{exam.description}</p>
                                                )}
                                                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                                                    {exam.tags.slice(0, 3).map(tag => (
                                                        <Badge key={tag} variant="outline" className="text-[10px] py-0 px-1.5 border-slate-700 text-slate-500">
                                                            {tag}
                                                        </Badge>
                                                    ))}
                                                    <a
                                                        href={exam.examUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        onClick={e => e.stopPropagation()}
                                                        className="ml-auto text-[10px] text-slate-600 hover:text-blue-400 flex items-center gap-0.5 transition-colors"
                                                    >
                                                        <ExternalLink className="h-2.5 w-2.5" />
                                                    </a>
                                                </div>
                                            </div>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* ─── STEP 3: Drilling Progress ────────────────────────────── */}
                    {(step === 'drilling' || step === 'done') && (
                        <div className="space-y-4">
                            <div className="flex items-start gap-3">
                                <div className="p-2 bg-purple-500/10 rounded-lg border border-purple-500/20 shrink-0">
                                    <FileText className="h-4 w-4 text-purple-400" />
                                </div>
                                <div>
                                    <h3 className="text-sm font-semibold text-white">{selectedExam?.name}</h3>
                                    <p className="text-xs text-slate-500">Forensic extraction in progress…</p>
                                </div>
                            </div>

                            <ProgressLog logs={drillLogs} />

                            {/* Result Summary */}
                            {drillResult && !isLoading && (
                                <div className={`p-4 rounded-xl border ${
                                    drillResult.analysisReadiness === 'full'
                                        ? 'bg-green-500/5 border-green-500/20'
                                        : drillResult.analysisReadiness === 'partial'
                                            ? 'bg-amber-500/5 border-amber-500/20'
                                            : 'bg-slate-800/50 border-slate-700'
                                }`}>
                                    <div className="flex items-center gap-2 mb-3">
                                        {drillResult.analysisReadiness === 'full'
                                            ? <CheckCircle2 className="h-4 w-4 text-green-400" />
                                            : drillResult.analysisReadiness === 'partial'
                                                ? <AlertCircle className="h-4 w-4 text-amber-400" />
                                                : <AlertTriangle className="h-4 w-4 text-slate-400" />
                                        }
                                        <span className={`text-sm font-medium ${
                                            drillResult.analysisReadiness === 'full' ? 'text-green-300' :
                                            drillResult.analysisReadiness === 'partial' ? 'text-amber-300' : 'text-slate-300'
                                        }`}>
                                            {drillResult.analysisReadiness === 'full' && 'Full Data Extracted — Ready for Analysis'}
                                            {drillResult.analysisReadiness === 'partial' && 'Partial Data — You Can Supplement Manually'}
                                            {drillResult.analysisReadiness === 'manual-needed' && 'Limited Data — Manual Input Required'}
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2 text-xs">
                                        <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${
                                            drillResult.syllabusText ? 'bg-green-500/10 text-green-300' : 'bg-slate-800 text-slate-500'
                                        }`}>
                                            <BookOpen className="h-3 w-3 shrink-0" />
                                            <span>Syllabus: {drillResult.syllabusText
                                                ? `${Math.round(drillResult.syllabusText.length / 100) * 100} chars`
                                                : '—'
                                            }</span>
                                        </div>
                                        <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${
                                            drillResult.questionPapers.filter(p => p.status === 'downloaded').length > 0
                                                ? 'bg-green-500/10 text-green-300'
                                                : drillResult.questionPapers.length > 0
                                                    ? 'bg-amber-500/10 text-amber-300'
                                                    : 'bg-slate-800 text-slate-500'
                                        }`}>
                                            <FileQuestion className="h-3 w-3 shrink-0" />
                                            <span>{drillResult.questionPapers.length} paper(s) found</span>
                                        </div>
                                        <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${
                                            drillResult.examPattern.totalMarks ? 'bg-blue-500/10 text-blue-300' : 'bg-slate-800 text-slate-500'
                                        }`}>
                                            <Calendar className="h-3 w-3 shrink-0" />
                                            <span>Marks: {drillResult.examPattern.totalMarks || '—'}</span>
                                        </div>
                                        <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${
                                            drillResult.importantDates.examDate ? 'bg-blue-500/10 text-blue-300' : 'bg-slate-800 text-slate-500'
                                        }`}>
                                            <Calendar className="h-3 w-3 shrink-0" />
                                            <span>{drillResult.importantDates.examDate
                                                ? `Exam: ${drillResult.importantDates.examDate}`
                                                : 'Date: —'
                                            }</span>
                                        </div>
                                    </div>

                                    {/* Failed downloads */}
                                    {drillResult.failedDownloads.length > 0 && (
                                        <div className="mt-3 p-3 bg-slate-900 rounded-lg border border-slate-700">
                                            <p className="text-xs text-slate-500 mb-1.5 font-medium">
                                                {drillResult.failedDownloads.length} file(s) blocked by CORS — access manually:
                                            </p>
                                            {drillResult.failedDownloads.slice(0, 3).map(url => (
                                                <a
                                                    key={url}
                                                    href={url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 mb-1 truncate transition-colors"
                                                >
                                                    <ExternalLink className="h-3 w-3 shrink-0" />
                                                    <span className="truncate">{url}</span>
                                                </a>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Error */}
                    {error && (
                        <div className="p-3.5 bg-red-500/8 border border-red-500/20 rounded-xl flex items-start gap-3">
                            <XCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                            <div>
                                <p className="text-red-300 font-medium text-sm">Error</p>
                                <p className="text-red-400/70 text-xs mt-0.5">{error}</p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-5 border-t border-slate-800 flex items-center gap-3">
                    {step !== 'input' && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                                if (step === 'discovery') setStep('input');
                                else if (step === 'drilling') setStep('discovery');
                            }}
                            className="text-slate-500 hover:text-slate-300"
                            disabled={isLoading}
                        >
                            <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Back
                        </Button>
                    )}

                    <div className="flex-1" />

                    <Button
                        variant="ghost"
                        onClick={handleClose}
                        className="text-slate-500 hover:text-slate-300 text-sm"
                    >
                        Cancel
                    </Button>

                    {/* Discovery → Drill CTA */}
                    {step === 'discovery' && (
                        <Button
                            onClick={() => handleDrill()}
                            disabled={!selectedExam || isLoading}
                            className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 font-medium"
                        >
                            <Download className="h-4 w-4 mr-2" />
                            Deep Analyze
                        </Button>
                    )}

                    {/* Drilling: show loading state */}
                    {step === 'drilling' && isLoading && (
                        <Button disabled className="bg-slate-700 text-slate-400">
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Extracting…
                        </Button>
                    )}

                    {/* Done: import button */}
                    {step === 'drilling' && !isLoading && drillResult && (
                        <Button
                            onClick={handleImport}
                            className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 font-medium"
                        >
                            <CheckCircle2 className="h-4 w-4 mr-2" />
                            Import to Exam Corner
                        </Button>
                    )}
                </div>

            </DialogContent>
        </Dialog>
    );
}
