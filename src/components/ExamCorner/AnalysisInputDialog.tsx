// Step 2B: Analysis Input Dialog
// Calm, neutral UI for collecting syllabus text and model papers

import { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { FileText, Upload, X, ShieldAlert, Zap, Database, CheckCircle2, ChevronRight, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useIsMobile } from '@/hooks/useIsMobile';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { cn } from '@/lib/utils';

interface PreloadedAnalysisData {
    syllabusText?: string;
    modelPapers?: File[];
    source?: string;        // e.g., 'url-import'
}

interface AnalysisInputDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    examId: string;
    examName: string;
    onGenerate: (syllabusText?: string, modelPapers?: File[]) => void;
    preloadedData?: PreloadedAnalysisData;  // NEW: pre-filled from URL import
}

export function AnalysisInputDialog({
    open,
    onOpenChange,
    examId,
    examName,
    onGenerate,
    preloadedData
}: AnalysisInputDialogProps) {
    const isMobile = useIsMobile();
    const [syllabusText, setSyllabusText] = useState('');
    const [modelPapers, setModelPapers] = useState<File[]>([]);
    const [loading, setLoading] = useState(false);

    // Tracks whether we have already injected preloadedData for this dialog open session.
    // Without this, every re-render while the dialog is open (e.g. after user edits) would
    // re-inject the URL-import data and wipe the user's manual changes.
    const injectedRef = useRef(false);

    useEffect(() => {
        if (open) {
            // First time this dialog opens in this session: inject preloaded data once only
            if (!injectedRef.current && preloadedData) {
                if (preloadedData.syllabusText) setSyllabusText(preloadedData.syllabusText);
                if (preloadedData.modelPapers?.length) setModelPapers(preloadedData.modelPapers);
                injectedRef.current = true;
            }
        } else {
            // Dialog closed — reset the guard and the form for next open
            injectedRef.current = false;
            setSyllabusText('');
            setModelPapers([]);
        }
    }, [open, preloadedData]);

    const triggerHaptic = async (style: ImpactStyle = ImpactStyle.Light) => {
        try {
            await Haptics.impact({ style });
        } catch (e) { }
    };

    const triggerSuccessHaptic = async () => {
        try {
            await Haptics.notification({ type: 'success' as any });
        } catch (e) { }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setModelPapers(Array.from(e.target.files));
        }
    };

    const handleGenerate = async () => {
        if (!syllabusText.trim() && modelPapers.length === 0) {
            triggerHaptic(ImpactStyle.Heavy);
            alert('Please provide either syllabus text or model papers');
            return;
        }

        triggerHaptic(ImpactStyle.Medium);
        setLoading(true);
        try {
            await onGenerate(syllabusText.trim() || undefined, modelPapers.length > 0 ? modelPapers : undefined);
            await triggerSuccessHaptic();
            onOpenChange(false);
            // Reset form
            setSyllabusText('');
            setModelPapers([]);
        } catch (error) {
            console.error('Analysis generation failed:', error);
            triggerHaptic(ImpactStyle.Heavy);
            alert('Failed to generate analysis. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const hasInput = syllabusText.trim().length > 0 || modelPapers.length > 0;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className={cn(
                "bg-slate-50 dark:bg-slate-950 p-0 overflow-hidden flex flex-col transition-all duration-300",
                isMobile
                    ? "w-full h-full max-w-none m-0 rounded-none border-none"
                    : "w-[95vw] sm:max-w-2xl max-h-[90vh] rounded-2xl border border-slate-200 dark:border-slate-800"
            )}>
                {/* Lab Header */}
                <div className={cn(
                    "flex flex-col px-6 pt-6 pb-4 border-b border-slate-200 dark:border-slate-800 shrink-0 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md sticky top-0 z-20",
                    isMobile && "pt-12"
                )}>
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-xl bg-purple-100 dark:bg-purple-900/50 flex items-center justify-center">
                                <Zap className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                    Forensic Lab
                                    <span className="text-[10px] uppercase tracking-widest bg-purple-100 dark:bg-purple-900 text-purple-600 dark:text-purple-400 px-2 py-0.5 rounded">Analysis</span>
                                </h2>
                                <p className="text-xs text-slate-500 font-medium truncate max-w-[200px] md:max-w-xs transition-colors group-hover:text-blue-500">
                                    Analyzing: <span className="text-blue-600 dark:text-blue-400">{examName}</span>
                                </p>
                            </div>
                        </div>
                        {isMobile && (
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => onOpenChange(false)}
                                className="h-10 w-10 rounded-full bg-slate-100 dark:bg-slate-800"
                            >
                                <X className="h-5 w-5" />
                            </Button>
                        )}
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto px-6 py-6 custom-scrollbar space-y-6">
                    {/* Pre-loaded data banner */}
                    {preloadedData && (preloadedData.syllabusText || preloadedData.modelPapers?.length) && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex items-start gap-3 p-3.5 bg-blue-500/10 border border-blue-500/20 rounded-xl"
                        >
                            <Globe className="h-4 w-4 text-blue-400 shrink-0 mt-0.5" />
                            <div>
                                <p className="text-sm font-medium text-blue-300">Pre-loaded from URL Import</p>
                                <p className="text-xs text-blue-400/70 mt-0.5">
                                    {preloadedData.syllabusText
                                        ? `Syllabus: ${Math.round(preloadedData.syllabusText.length / 100) * 100} chars · `
                                        : ''}
                                    {preloadedData.modelPapers?.length
                                        ? `${preloadedData.modelPapers.length} paper(s) attached`
                                        : ''}
                                    {' '}— You can edit or supplement below.
                                </p>
                            </div>
                        </motion.div>
                    )}

                    {/* Data Ingestion Zone - Syllabus */}
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-3"
                    >
                        <label className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                            <Database className="h-4 w-4 text-purple-500" />
                            Syllabus Metadata <span className="text-[10px] text-slate-400 font-normal ml-auto">(Required if no papers)</span>
                        </label>
                        <div className="relative group">
                            <Textarea
                                placeholder="Paste the official syllabus content here... Our engine will map out the knowledge hierarchy."
                                value={syllabusText}
                                onChange={(e) => setSyllabusText(e.target.value)}
                                className="font-mono text-sm h-40 md:h-52 resize-none bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 rounded-xl p-4 focus:ring-2 focus:ring-purple-500/20 shadow-inner"
                            />
                            {syllabusText.length > 0 && (
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="absolute top-3 right-3 h-6 w-6 rounded-full bg-green-100 dark:bg-green-900/50 flex items-center justify-center"
                                >
                                    <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                                </motion.div>
                            )}
                        </div>
                    </motion.div>

                    {/* Paper Ingestion Zone */}
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="space-y-3"
                    >
                        <label className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                            <Upload className="h-4 w-4 text-purple-500" />
                            Model Paper Ingestion
                        </label>

                        <div className="relative">
                            <input
                                type="file"
                                accept=".pdf,.txt,.doc,.docx"
                                multiple
                                onChange={handleFileChange}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                            />
                            <div className={cn(
                                "border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center gap-3 transition-all",
                                modelPapers.length > 0
                                    ? "bg-purple-50/50 dark:bg-purple-900/10 border-purple-300 dark:border-purple-800"
                                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-purple-500 dark:hover:border-purple-500"
                            )}>
                                <div className="h-14 w-14 rounded-2xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center shadow-sm">
                                    <Upload className="h-8 w-8 text-slate-400" />
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-slate-900 dark:text-white">Tap to Load Papers</p>
                                    <p className="text-xs text-slate-500 mt-1">PDF, Word, or Text Files</p>
                                </div>
                            </div>
                        </div>

                        <AnimatePresence>
                            {modelPapers.length > 0 && (
                                <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    className="pt-2 grid grid-cols-1 gap-2"
                                >
                                    {modelPapers.map((file, index) => (
                                        <motion.div
                                            key={index}
                                            initial={{ x: -10, opacity: 0 }}
                                            animate={{ x: 0, opacity: 1 }}
                                            transition={{ delay: index * 0.05 }}
                                            className="flex items-center gap-3 p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm"
                                        >
                                            <div className="h-10 w-10 rounded-lg bg-red-50 dark:bg-red-950/30 flex items-center justify-center">
                                                <FileText className="h-5 w-5 text-red-500" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-bold truncate dark:text-slate-200">{file.name}</p>
                                                <p className="text-[10px] text-slate-400 uppercase font-bold tracking-tight">Ready for Ingestion • {(file.size / 1024).toFixed(1)} KB</p>
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => setModelPapers(modelPapers.filter((_, i) => i !== index))}
                                                className="h-8 w-8 text-slate-300 hover:text-red-500"
                                            >
                                                <X className="h-4 w-4" />
                                            </Button>
                                        </motion.div>
                                    ))}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </motion.div>

                    {/* Operational Limits */}
                    <div className="bg-slate-900 dark:bg-slate-900 rounded-2xl p-5 text-white shadow-xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-3 opacity-20">
                            <ShieldAlert className="h-12 w-12" />
                        </div>
                        <h4 className="text-sm font-bold mb-3 flex items-center gap-2">
                            Forensic Process
                        </h4>
                        <div className="space-y-3">
                            <div className="flex justify-between items-center text-xs">
                                <span className="text-slate-400 font-medium">Structure Extraction</span>
                                <span className="text-blue-400 font-bold uppercase tracking-widest text-[10px]">Activated</span>
                            </div>
                            <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                                <div className="h-full w-full bg-blue-500" />
                            </div>
                            <div className="flex justify-between items-center text-xs">
                                <span className="text-slate-400 font-medium">Difficulty Discovery</span>
                                <span className="text-blue-400 font-bold uppercase tracking-widest text-[10px]">Activated</span>
                            </div>
                            <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                                <div className="h-full w-[85%] bg-blue-500" />
                            </div>
                        </div>
                    </div>
                </div>

                <div className={cn(
                    "px-6 py-6 border-t border-slate-200 dark:border-slate-800 shrink-0 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md flex flex-col md:flex-row gap-3",
                    isMobile && "pb-10 pt-4"
                )}>
                    <Button
                        variant="ghost"
                        onClick={() => onOpenChange(false)}
                        disabled={loading}
                        className="h-12 order-2 md:order-1 font-bold text-slate-500"
                    >
                        Abort Protocol
                    </Button>
                    <Button
                        onClick={handleGenerate}
                        disabled={!hasInput || loading}
                        className="h-12 flex-1 md:flex-none md:min-w-[200px] order-1 md:order-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-lg shadow-purple-500/20"
                    >
                        {loading ? (
                            <>
                                <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                                Analyzing...
                            </>
                        ) : (
                            <>
                                Begin Analysis
                                <ChevronRight className="h-4 w-4 ml-2" />
                            </>
                        )}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
