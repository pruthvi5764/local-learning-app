import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Link, Loader2, CheckCircle, XCircle, AlertCircle, FileText, Calendar, BookOpen, Download, Globe, CheckCircle2 } from 'lucide-react';
import { scrapeEducationalContent, augmentWithBranchData, type ScrapedEducationalContent } from '@/lib/intelligent-scraper';
import { transformToExamConfig } from '@/lib/scraping-transformers';
import type { PredefinedExamConfig } from '@/types/examTypes';

interface URLExamImporterProps {
    isOpen: boolean;
    onClose: () => void;
    onImport: (data: PredefinedExamConfig) => void;
}

export function URLExamImporter({ isOpen, onClose, onImport }: URLExamImporterProps) {
    const [url, setUrl] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [scrapedData, setScrapedData] = useState<ScrapedEducationalContent | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [selectedBranch, setSelectedBranch] = useState('');
    const [augmenting, setAugmenting] = useState(false);

    const handleScrape = async () => {
        if (!url.trim()) {
            setError('Please enter a valid URL');
            return;
        }

        setIsLoading(true);
        setError(null);
        setScrapedData(null);
        setSelectedBranch('');

        try {
            const data = await scrapeEducationalContent(url.trim());

            // Validate basic content presence
            if (data.type === 'unknown' && !data.university && (!data.courses || data.courses.length === 0)) {
                setError('Could not extract meaningful educational content from this URL. Please try a different page.');
            } else {
                setScrapedData(data);
            }

        } catch (err) {
            setError(err instanceof Error ? err.message : 'An error occurred during scraping');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleBranchAugmentation = async () => {
        if (!scrapedData || !selectedBranch) return;

        setAugmenting(true);
        try {
            const augmented = await augmentWithBranchData(scrapedData, selectedBranch);
            setScrapedData(augmented);
        } catch (e) {
            console.error(e);
            setError('Failed to fetch specific branch details.');
        } finally {
            setAugmenting(false);
        }
    };

    const handleImport = () => {
        if (scrapedData) {
            try {
                const config = transformToExamConfig(scrapedData);
                onImport(config);
                handleClose();
            } catch (err) {
                setError('Failed to process data for import.');
            }
        }
    };

    const handleClose = () => {
        setUrl('');
        setScrapedData(null);
        setError(null);
        setIsLoading(false);
        setSelectedBranch('');
        setAugmenting(false);
        onClose();
    };

    return (
        <Dialog open={isOpen} onOpenChange={handleClose}>
            <DialogContent className="w-[95vw] max-w-4xl max-h-[90vh] overflow-y-auto bg-slate-900 border-slate-700 p-4 md:p-6 rounded-xl">
                <DialogHeader className="space-y-2">
                    <DialogTitle className="text-xl md:text-2xl font-bold text-white flex items-center gap-2">
                        <div className="p-2 bg-blue-500/10 rounded-lg">
                            <Link className="h-5 w-5 md:h-6 md:w-6 text-blue-400" />
                        </div>
                        Import Exam from URL
                    </DialogTitle>
                    <p className="text-slate-400 text-xs md:text-sm">
                        Enter a university or board website URL to automatically extract exam details, syllabus, and patterns using AI.
                    </p>
                </DialogHeader>

                <div className="space-y-6 py-4">
                    {/* URL Input */}
                    <div className="space-y-2">
                        <label className="text-xs md:text-sm font-medium text-slate-300 block">
                            Website URL <span className="text-red-400">*</span>
                        </label>
                        <div className="flex flex-col md:flex-row gap-3">
                            <Input
                                value={url}
                                onChange={(e) => setUrl(e.target.value)}
                                placeholder="https://university.edu/syllabus/cse"
                                className="bg-slate-950/50 border-slate-700 text-white placeholder:text-slate-500 h-10 md:h-11"
                                disabled={isLoading}
                            />
                            <Button
                                onClick={handleScrape}
                                disabled={isLoading || !url.trim()}
                                className="h-10 md:h-11 md:w-40 bg-blue-600 hover:bg-blue-700 transition-all shrink-0"
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                        Process
                                    </>
                                ) : (
                                    <>
                                        <Download className="h-4 w-4 mr-2" />
                                        Extract
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>

                    {/* Error Display */}
                    {error && (
                        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg animate-in fade-in slide-in-from-top-2">
                            <div className="flex items-start gap-3">
                                <XCircle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-red-300 font-medium text-sm mb-1">Extraction Failed</p>
                                    <p className="text-red-200/70 text-xs">{error}</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Loading State */}
                    {isLoading && (
                        <div className="py-12 flex flex-col items-center justify-center text-center animate-pulse">
                            <div className="h-12 w-12 rounded-full bg-blue-500/20 flex items-center justify-center mb-4">
                                <Loader2 className="h-6 w-6 text-blue-400 animate-spin" />
                            </div>
                            <p className="text-white font-medium mb-1">Analyzing webpage structure...</p>
                            <p className="text-slate-500 text-xs">Our AI is identifying courses, exams, and topics...</p>
                        </div>
                    )}

                    {/* Scraped Data Preview */}
                    {scrapedData && (
                        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4">

                            {/* Status Card */}
                            <Card className={`p-4 ${scrapedData.requiresBranchSelection ? 'bg-amber-500/10 border-amber-500/50' : 'bg-green-500/10 border-green-500/50'}`}>
                                <div className="flex items-start gap-3">
                                    {scrapedData.requiresBranchSelection ? (
                                        <AlertCircle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
                                    ) : (
                                        <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                                    )}
                                    <div className="flex-1">
                                        <p className={`text-sm font-semibold mb-1 ${scrapedData.requiresBranchSelection ? 'text-amber-400' : 'text-green-400'}`}>
                                            {scrapedData.requiresBranchSelection ? 'University Detected - Select Branch' : 'Data Extracted Successfully'}
                                        </p>
                                        <h3 className="text-lg font-bold text-white mb-2">
                                            {scrapedData.university || 'Educational Content'}
                                        </h3>

                                        {/* Branch Selection UI */}
                                        {scrapedData.requiresBranchSelection ? (
                                            <div className="space-y-3 mt-3">
                                                <p className="text-sm text-slate-300">
                                                    We found multiple courses. Please specify your branch (e.g., "Computer Science") to extract the exact syllabus.
                                                </p>

                                                {/* Suggested Branches */}
                                                {scrapedData.availableBranches && scrapedData.availableBranches.length > 0 && (
                                                    <div className="flex flex-wrap gap-2 mb-2">
                                                        {scrapedData.availableBranches.map((branch) => (
                                                            <button
                                                                key={branch}
                                                                onClick={() => setSelectedBranch(branch)}
                                                                className={`px-2 py-1 text-xs rounded border transition-colors ${selectedBranch === branch
                                                                    ? 'bg-amber-500 text-white border-amber-500'
                                                                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-amber-500'}`}
                                                            >
                                                                {branch}
                                                            </button>
                                                        ))}
                                                    </div>
                                                )}

                                                <div className="flex gap-2 max-w-md">
                                                    <Input
                                                        placeholder="Enter Branch (e.g. Mechanical)"
                                                        value={selectedBranch}
                                                        onChange={(e) => setSelectedBranch(e.target.value)}
                                                        className="h-9 bg-slate-900 border-slate-700 text-white"
                                                    />
                                                    <Button
                                                        size="sm"
                                                        onClick={handleBranchAugmentation}
                                                        disabled={!selectedBranch || augmenting}
                                                        className="bg-amber-600 hover:bg-amber-700"
                                                    >
                                                        {augmenting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Fetch Syllabus'}
                                                    </Button>
                                                </div>
                                            </div>
                                        ) : (
                                            <p className="text-sm text-slate-300">
                                                Found {scrapedData.courses?.length || 0} courses and {scrapedData.exams?.length || 0} exam definitions.
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </Card>

                            {/* Data Summary Grid */}
                            {!scrapedData.requiresBranchSelection && (
                                <div className="grid gap-3 md:grid-cols-2">
                                    {/* Courses */}
                                    {scrapedData.courses && scrapedData.courses.length > 0 && (
                                        <Card className="p-3 md:p-4 bg-slate-800/50 border-slate-700">
                                            <div className="flex items-center gap-2 mb-2">
                                                <div className="p-1.5 bg-blue-500/10 rounded">
                                                    <BookOpen className="h-3.5 w-3.5 text-blue-400" />
                                                </div>
                                                <span className="text-xs font-medium text-slate-400">Courses Found</span>
                                            </div>
                                            <div className="flex flex-wrap gap-2">
                                                {scrapedData.courses.slice(0, 5).map((c, i) => (
                                                    <Badge key={i} variant="outline" className="border-slate-600 text-slate-300">{c.code || c.name}</Badge>
                                                ))}
                                                {scrapedData.courses.length > 5 && <Badge variant="outline" className="border-slate-600 text-slate-400">+{scrapedData.courses.length - 5} more</Badge>}
                                            </div>
                                        </Card>
                                    )}

                                    {/* Exams */}
                                    {scrapedData.exams && scrapedData.exams.length > 0 && (
                                        <Card className="p-3 md:p-4 bg-slate-800/50 border-slate-700">
                                            <div className="flex items-center gap-2 mb-2">
                                                <div className="p-1.5 bg-purple-500/10 rounded">
                                                    <Calendar className="h-3.5 w-3.5 text-purple-400" />
                                                </div>
                                                <span className="text-xs font-medium text-slate-400">Exams</span>
                                            </div>
                                            <div className="space-y-1">
                                                {scrapedData.exams.map((e, i) => (
                                                    <div key={i} className="text-sm text-white">{e.name} <span className="text-slate-500 text-xs">({e.totalMarks || 100} marks)</span></div>
                                                ))}
                                            </div>
                                        </Card>
                                    )}
                                </div>
                            )}

                        </div>
                    )}
                </div>

                {/* Actions */}
                <div className="flex flex-col-reverse md:flex-row gap-3 pt-4 border-t border-slate-800">
                    <Button
                        variant="ghost"
                        onClick={handleClose}
                        className="text-slate-400 hover:text-white hover:bg-slate-800"
                    >
                        Cancel
                    </Button>
                    <div className="flex-1" />
                    {scrapedData && (
                        <>
                            <Button
                                variant="outline"
                                onClick={() => { setScrapedData(null); setUrl(''); setSelectedBranch(''); }}
                                className="border-slate-700 text-slate-300 hover:bg-slate-800"
                            >
                                Reset
                            </Button>
                            {!scrapedData.requiresBranchSelection && (
                                <Button
                                    onClick={handleImport}
                                    className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 shadow-lg shadow-green-900/20"
                                >
                                    <CheckCircle className="h-4 w-4 mr-2" />
                                    Import Exam Data
                                </Button>
                            )}
                        </>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
