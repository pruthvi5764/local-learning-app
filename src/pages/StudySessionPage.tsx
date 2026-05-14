import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { UnderstandingTool } from '../components/UnderstandingEngine/UnderstandingTool';
import { Button } from '../components/ui/button';
import { Textarea } from '../components/ui/textarea';
import { ArrowLeft, BookOpen, Upload, FileText, Loader2 } from 'lucide-react';
import { extractTextFromPDF } from '../lib/pdf-processor';
import { toast } from 'sonner';

export default function StudySessionPage() {
    const navigate = useNavigate();
    const [inputText, setInputText] = useState("");
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [analyzedContent, setAnalyzedContent] = useState<string | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleStartAnalysis = () => {
        if (!inputText.trim()) return;
        setIsAnalyzing(true);
        // Simulate a brief "processing" or just switch views
        // In reality, we just pass the text to the tool.
        setAnalyzedContent(inputText);
    };

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (file.type !== 'application/pdf') {
            toast.error('Please upload a valid PDF file');
            return;
        }

        setIsUploading(true);
        const toastId = toast.loading('Reading PDF...');

        try {
            const result = await extractTextFromPDF(file);

            if (result.success && result.text) {
                setInputText(result.text);
                toast.success(`Extracted text from ${result.pageCount} pages`, { id: toastId });
            } else {
                toast.error(result.error || 'Failed to extract text', { id: toastId });
            }
        } catch (error) {
            console.error(error);
            toast.error('An unexpected error occurred', { id: toastId });
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = ''; // Reset input
            }
        }
    };

    return (
        <div className="min-h-screen bg-[#020617] text-slate-100 font-sans flex flex-col">
            {/* Header */}
            <header 
                className="px-6 py-4 flex items-center justify-between border-b border-white/10 bg-black/50 backdrop-blur-md sticky top-0 z-50"
                style={{ paddingTop: 'calc(1rem + var(--safe-area-inset-top))' }}
            >
                <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="rounded-full hover:bg-white/10 text-white">
                    <ArrowLeft className="h-5 w-5" />
                </Button>
                <h1 className="text-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-500">
                    Deep Study Session
                </h1>
                <div className="w-10" /> {/* Spacer */}
            </header>

            <main className="flex-1 flex flex-col max-w-5xl mx-auto w-full p-4 md:p-8">

                {!analyzedContent ? (
                    <div className="flex-1 flex flex-col justify-center animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <div className="text-center mb-10 space-y-4">
                            <div className="w-20 h-20 bg-purple-500/10 rounded-3xl flex items-center justify-center mx-auto mb-6 border border-purple-500/20 shadow-[0_0_30px_rgba(168,85,247,0.2)]">
                                <BookOpen className="h-10 w-10 text-purple-400" />
                            </div>
                            <h2 className="text-3xl md:text-4xl font-bold text-white">What are we studying?</h2>
                            <p className="text-slate-400 max-w-md mx-auto">
                                Paste your notes, an essay, or book excerpt below. <br />
                                The AI will help you understand it deeply.
                            </p>
                        </div>

                        <div className="bg-[#1e293b]/50 border border-white/10 rounded-2xl p-6 shadow-xl max-w-3xl w-full mx-auto space-y-4">
                            <Textarea
                                placeholder="Paste text here to analyze..."
                                className="min-h-[200px] bg-black/50 border-white/10 text-lg resize-none focus:ring-purple-500/50"
                                value={inputText}
                                onChange={(e) => setInputText(e.target.value)}
                            />

                            <div className="flex gap-4">
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    className="hidden"
                                    accept=".pdf"
                                    onChange={handleFileChange}
                                />
                                <Button
                                    onClick={handleUploadClick}
                                    disabled={isUploading}
                                    className="flex-1 h-12 text-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 gap-2"
                                >
                                    {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                                    {isUploading ? 'Reading...' : 'Upload PDF'}
                                </Button>
                                <Button
                                    className="flex-[2] h-12 text-lg bg-purple-600 hover:bg-purple-700 text-white gap-2 shadow-[0_0_20px_rgba(168,85,247,0.4)]"
                                    onClick={handleStartAnalysis}
                                    disabled={!inputText.trim()}
                                >
                                    <Sparkles className="h-4 w-4" /> Start Session
                                </Button>
                            </div>
                        </div>

                        <div className="mt-12 grid grid-cols-3 gap-4 text-center opacity-50 max-w-lg mx-auto w-full">
                            <div className="flex flex-col items-center gap-2">
                                <FileText className="h-6 w-6 text-slate-500" />
                                <span className="text-xs font-mono uppercase">Context Analysis</span>
                            </div>
                            <div className="flex flex-col items-center gap-2">
                                <BrainCircuit className="h-6 w-6 text-slate-500" />
                                <span className="text-xs font-mono uppercase">Mind Mapping</span>
                            </div>
                            <div className="flex flex-col items-center gap-2">
                                <Zap className="h-6 w-6 text-slate-500" />
                                <span className="text-xs font-mono uppercase">Instant Visuals</span>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="flex-1 flex flex-col animate-in fade-in duration-500 h-[80vh]">
                        <div className="flex items-center justify-between mb-4 px-2">
                            <div className="flex items-center gap-2 text-sm text-slate-400">
                                <FileText className="h-4 w-4" />
                                <span className="truncate max-w-[200px]">Custom Text Analysis</span>
                            </div>
                            <Button variant="ghost" size="sm" onClick={() => setAnalyzedContent(null)} className="text-slate-500 hover:text-white">
                                Change Text
                            </Button>
                        </div>

                        <div className="flex-1 border border-white/10 rounded-2xl overflow-hidden bg-[#0f172a]/50 backdrop-blur-sm relative">
                            <UnderstandingTool
                                textContent={analyzedContent}
                                pageId="custom-study-session"
                                pageCount={1}
                            />
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}

// Icons
import { Sparkles, BrainCircuit, Zap } from 'lucide-react';
