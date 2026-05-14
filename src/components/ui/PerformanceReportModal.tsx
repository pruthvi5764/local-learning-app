
import React, { useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { generateLearningReport } from '@/lib/report-generator';
import { Button } from '@/components/ui/button';
import { FileText, Download, X, ClipboardCheck, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

export const PerformanceReportModal: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const { categories, userProgress } = useAppStore();
    
    const report = generateLearningReport(categories, userProgress);

    const downloadReport = () => {
        const element = document.createElement("a");
        const file = new Blob([report], { type: 'text/markdown' });
        element.href = URL.createObjectURL(file);
        element.download = `Learning_Report_${new Date().toISOString().split('T')[0]}.md`;
        document.body.appendChild(element);
        element.click();
        toast.success("Report downloaded successfully");
    };

    const copyToClipboard = () => {
        navigator.clipboard.writeText(report);
        toast.success("Report copied to clipboard");
    };

    return (
        <>
            <Button 
                onClick={() => setIsOpen(true)}
                className="bg-white/5 hover:bg-white/10 text-white border-white/10 gap-2 rounded-2xl"
            >
                <FileText className="h-4 w-4 text-indigo-400" />
                <span className="text-xs font-black uppercase tracking-widest">Generate Transcript</span>
            </Button>

            <AnimatePresence>
                {isOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsOpen(false)}
                            className="absolute inset-0 bg-black/80 backdrop-blur-sm" 
                        />
                        
                        <motion.div 
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            className="relative w-full max-w-2xl max-h-[80vh] bg-slate-900 border border-white/10 rounded-[2.5rem] overflow-hidden flex flex-col shadow-2xl"
                        >
                            {/* Header */}
                            <div className="p-6 border-b border-white/5 flex items-center justify-between bg-white/5">
                                <div className="flex items-center gap-3">
                                    <div className="h-10 w-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                                        <Sparkles className="h-5 w-5 text-indigo-400" />
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-black text-white uppercase tracking-widest">Learning Transcript</h3>
                                        <p className="text-[10px] text-slate-500 font-bold uppercase">AI-Generated Performance Analysis</p>
                                    </div>
                                </div>
                                <button 
                                    onClick={() => setIsOpen(false)}
                                    className="h-8 w-8 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors"
                                >
                                    <X className="h-4 w-4 text-slate-500" />
                                </button>
                            </div>

                            {/* Content */}
                            <div className="flex-1 overflow-y-auto p-8 font-mono text-[11px] leading-relaxed text-slate-300 whitespace-pre-wrap selection:bg-indigo-500/30">
                                {report}
                            </div>

                            {/* Footer */}
                            <div className="p-6 border-t border-white/5 flex items-center gap-3 bg-white/5">
                                <Button 
                                    onClick={downloadReport}
                                    className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl gap-2 h-12"
                                >
                                    <Download className="h-4 w-4" />
                                    <span className="font-black uppercase tracking-widest text-xs">Download MD</span>
                                </Button>
                                <Button 
                                    onClick={copyToClipboard}
                                    variant="outline"
                                    className="flex-1 border-white/10 bg-white/5 hover:bg-white/10 text-white rounded-xl gap-2 h-12"
                                >
                                    <ClipboardCheck className="h-4 w-4" />
                                    <span className="font-black uppercase tracking-widest text-xs">Copy Text</span>
                                </Button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </>
    );
};
