import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Camera, Upload, Loader2, Sparkles, CheckCircle2, AlertCircle, ChevronRight, PenTool } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { analyzeHandwrittenNotes } from '@/lib/ai-service';
import type { HandwritingAnalysisReport } from '@/types';
import { cn } from '@/lib/utils';

interface HandwritingAnalysisModalProps {
    isOpen: boolean;
    onClose: () => void;
    lessonContext: string;
}

export function HandwritingAnalysisModal({ isOpen, onClose, lessonContext }: HandwritingAnalysisModalProps) {
    const [step, setStep] = useState<'upload' | 'analyzing' | 'report'>('upload');
    const [image, setImage] = useState<string | null>(null);
    const [report, setReport] = useState<HandwritingAnalysisReport | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setImage(reader.result as string);
                startAnalysis(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const startAnalysis = async (base64: string) => {
        setStep('analyzing');
        try {
            const result = await analyzeHandwrittenNotes(base64, lessonContext);
            setReport(result);
            setStep('report');
        } catch (error) {
            console.error(error);
            setStep('upload');
        }
    };

    const reset = () => {
        setStep('upload');
        setImage(null);
        setReport(null);
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100]"
                    />
                    <motion.div
                        initial={{ y: "100%" }}
                        animate={{ y: 0 }}
                        exit={{ y: "100%" }}
                        className="fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-white/10 rounded-t-[2.5rem] z-[101] overflow-hidden max-h-[95vh] flex flex-col"
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between p-6 border-b border-white/5 bg-slate-900/50 backdrop-blur-xl shrink-0">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
                                    <PenTool className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-white">Handwriting Analysis</h3>
                                    <p className="text-xs text-slate-400">Detect mistakes in your notes</p>
                                </div>
                            </div>
                            <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full bg-white/5">
                                <X className="h-5 w-5 text-slate-400" />
                            </Button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar pb-12">
                            {step === 'upload' && (
                                <div className="space-y-6 py-8">
                                    <div
                                        onClick={() => fileInputRef.current?.click()}
                                        className="border-2 border-dashed border-white/10 rounded-[2rem] p-12 flex flex-col items-center justify-center gap-4 hover:border-indigo-500/50 hover:bg-indigo-500/5 transition-all cursor-pointer group"
                                    >
                                        <div className="p-6 rounded-full bg-indigo-500/10 text-indigo-400 group-hover:scale-110 transition-transform">
                                            <Upload className="h-10 w-10" />
                                        </div>
                                        <div className="text-center">
                                            <p className="text-lg font-bold text-white">Upload or Capture</p>
                                            <p className="text-sm text-slate-400">Scan your handwritten notes</p>
                                        </div>
                                        <input
                                            type="file"
                                            ref={fileInputRef}
                                            onChange={handleFileSelect}
                                            accept="image/*"
                                            className="hidden"
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 gap-4">
                                        <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-start gap-3">
                                            <Sparkles className="h-5 w-5 text-indigo-400 shrink-0" />
                                            <p className="text-xs text-slate-300">Our Vision AI will extract text even from messy handwriting and compare it with the lesson content.</p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {step === 'analyzing' && (
                                <div className="flex flex-col items-center justify-center py-20 gap-6 text-center">
                                    <div className="relative">
                                        <div className="absolute inset-0 bg-indigo-500/20 blur-3xl rounded-full" />
                                        <Loader2 className="h-16 w-16 text-indigo-500 animate-spin relative z-10" />
                                    </div>
                                    <div className="space-y-2">
                                        <h4 className="text-xl font-bold text-white">Extracting & Analyzing</h4>
                                        <p className="text-sm text-slate-400">Comparing your notes with the teacher's script...</p>
                                    </div>
                                </div>
                            )}

                            {step === 'report' && report && (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className="space-y-8 pb-8"
                                >
                                    {/* Overall Score Card */}
                                    <div className="p-8 rounded-[2rem] bg-gradient-to-br from-indigo-600 to-violet-700 text-white relative overflow-hidden shadow-2xl">
                                        <div className="absolute top-0 right-0 p-8 opacity-20">
                                            <Sparkles className="h-24 w-24" />
                                        </div>
                                        <div className="relative z-10">
                                            <p className="text-xs font-black uppercase tracking-widest opacity-70 mb-2">Mastery Score</p>
                                            <h2 className="text-6xl font-black mb-4">{report.accuracyScore}%</h2>
                                            <p className="text-indigo-100 font-medium leading-relaxed">{report.feedback}</p>
                                        </div>
                                    </div>

                                    {/* Mistakes Section */}
                                    <div className="space-y-4">
                                        <h4 className="text-sm font-black uppercase tracking-widest text-slate-500 flex items-center gap-2 px-2">
                                            <AlertCircle className="h-4 w-4" />
                                            Mistakes Detected
                                        </h4>
                                        {report.mistakes.length > 0 ? (
                                            <div className="space-y-3">
                                                {report.mistakes.map((m, i) => (
                                                    <div key={i} className="p-5 rounded-2xl bg-red-500/5 border border-red-500/10 space-y-3 transition-all">
                                                        <div className="flex items-start gap-3">
                                                            <div className="text-red-400 font-mono text-sm shrink-0 mt-1">
                                                                -
                                                            </div>
                                                            <p className="text-slate-400 text-sm line-through decoration-red-500/50">{m.original}</p>
                                                        </div>
                                                        <div className="flex items-start gap-3">
                                                            <div className="text-green-400 font-mono text-sm shrink-0 mt-1">
                                                                +
                                                            </div>
                                                            <p className="text-white text-sm font-bold bg-green-500/10 px-2 py-0.5 rounded">{m.correction}</p>
                                                        </div>
                                                        <p className="text-xs text-slate-500 italic pl-6 border-l border-white/5">{m.explanation}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="p-6 rounded-2xl bg-green-500/5 border border-green-500/10 flex items-center gap-4">
                                                <CheckCircle2 className="h-8 w-8 text-green-400" />
                                                <p className="text-sm text-slate-300 font-medium">No factual mistakes found! Your notes are perfectly aligned with the lesson.</p>
                                            </div>
                                        )}
                                    </div>

                                    {/* Missing Concepts */}
                                    {report.missingConcepts.length > 0 && (
                                        <div className="space-y-4">
                                            <h4 className="text-sm font-black uppercase tracking-widest text-slate-500 flex items-center gap-2 px-2">
                                                <ChevronRight className="h-4 w-4" />
                                                Concepts to Add
                                            </h4>
                                            <div className="flex flex-wrap gap-2">
                                                {report.missingConcepts.map((c, i) => (
                                                    <span key={i} className="px-3 py-1.5 rounded-xl bg-slate-800 border border-white/5 text-xs text-slate-300">
                                                        {c}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <Button
                                        onClick={reset}
                                        className="w-full h-14 rounded-2xl bg-white/5 hover:bg-white/10 text-white font-bold transition-all"
                                    >
                                        Scan Another Page
                                    </Button>
                                </motion.div>
                            )}
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}
