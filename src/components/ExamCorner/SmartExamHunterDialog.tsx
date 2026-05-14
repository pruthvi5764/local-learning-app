import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
    Search, Radar, Globe, CheckCircle2, ChevronRight, BookOpen, AlertCircle, ExternalLink, Loader2
} from 'lucide-react';
import { performWebSearch, analyzeSearchResultsWithAI, type ComprehensiveExamProfile, type RankedSource } from '@/lib/web-searcher';

type HunterStep = 'input' | 'hunting' | 'results';

interface SmartExamHunterDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onSelectSource: (urls: string[]) => void;
}

export function SmartExamHunterDialog({ isOpen, onClose, onSelectSource }: SmartExamHunterDialogProps) {
    const [step, setStep] = useState<HunterStep>('input');
    const [examName, setExamName] = useState('');
    const [examYear, setExamYear] = useState(new Date().getFullYear().toString());
    const [conductor, setConductor] = useState('');
    
    const [statusText, setStatusText] = useState('Initializing search...');
    const [profile, setProfile] = useState<ComprehensiveExamProfile | null>(null);
    const [error, setError] = useState<string | null>(null);

    const resetState = () => {
        setStep('input');
        setExamName('');
        setExamYear(new Date().getFullYear().toString());
        setConductor('');
        setStatusText('');
        setProfile(null);
        setError(null);
    };

    const handleClose = () => {
        resetState();
        onClose();
    };

    const handleHunt = async () => {
        if (!examName.trim()) {
            setError('Please provide an exam name to search for.');
            return;
        }

        setError(null);
        setStep('hunting');
        
        try {
            // Build the query
            const parts = [examName, examYear];
            if (conductor) parts.push(conductor);
            parts.push('official syllabus previous year papers');
            const query = parts.join(' ');
            
            setStatusText('Scouring the web for official sources...');
            
            // Phase 1: Search the web
            const searchResults = await performWebSearch(query);
            
            if (searchResults.length === 0) {
                setError("Couldn't find any relevant web results. Please try broadening your search or use standard URL Import.");
                setStep('input');
                return;
            }
            
            setStatusText(`Found ${searchResults.length} candidate sites. Analyzing for forensic validity...`);
            
            // Phase 2: AI Analysis
            const aiProcessed = await analyzeSearchResultsWithAI(
                { name: examName, year: examYear, conductor }, 
                searchResults
            );
            
            if (!aiProcessed) {
                setError("The AI couldn't confidently identify an official or reliable profile from the search results.");
                setStep('input');
                return;
            }
            
            setProfile(aiProcessed);
            setStep('results');
            
        } catch (err) {
            console.error('Hunt failed:', err);
            setError('An error occurred during the web hunt. Please try again.');
            setStep('input');
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
            <DialogContent className="sm:max-w-[600px] bg-slate-900 border-slate-800 text-slate-100 p-0 overflow-hidden flex flex-col max-h-[90vh]">
                <div className="bg-gradient-to-r from-blue-900/40 to-slate-900 p-6 border-b border-slate-800 shrink-0">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-xl">
                            <Radar className="h-6 w-6 text-blue-400" />
                            Smart AI Exam Hunter
                        </DialogTitle>
                        <DialogDescription className="text-slate-400 text-sm mt-1">
                            Provide exam details and the AI will locate the official syllabus and past papers automatically.
                        </DialogDescription>
                    </DialogHeader>
                </div>

                <div className="p-6 overflow-y-auto">
                    {/* Step 1: Input */}
                    {step === 'input' && (
                        <div className="space-y-4">
                            {error && (
                                <div className="p-3 bg-red-900/20 border border-red-900/50 rounded-lg text-red-400 text-sm flex items-center gap-2">
                                    <AlertCircle className="h-4 w-4 shrink-0" />
                                    {error}
                                </div>
                            )}
                            
                            <div className="space-y-4">
                                <div className="space-y-1.5">
                                    <Label>Exam Name <span className="text-red-400">*</span></Label>
                                    <Input 
                                        placeholder="e.g. JEE Main, NEET UG, UPSC" 
                                        value={examName}
                                        onChange={(e) => setExamName(e.target.value)}
                                        className="bg-slate-800 border-slate-700"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <Label>Target Year</Label>
                                        <Input 
                                            placeholder="e.g. 2025" 
                                            value={examYear}
                                            onChange={(e) => setExamYear(e.target.value)}
                                            className="bg-slate-800 border-slate-700"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label>Conductor (Optional)</Label>
                                        <Input 
                                            placeholder="e.g. NTA, CBSE" 
                                            value={conductor}
                                            onChange={(e) => setConductor(e.target.value)}
                                            className="bg-slate-800 border-slate-700"
                                        />
                                    </div>
                                </div>
                            </div>

                            <Button 
                                onClick={handleHunt} 
                                className="w-full mt-4 bg-blue-600 hover:bg-blue-700"
                            >
                                <Search className="h-4 w-4 mr-2" />
                                Hunt for Official Sources
                            </Button>
                        </div>
                    )}

                    {/* Step 2: Hunting Loading State */}
                    {step === 'hunting' && (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                            <div className="relative mb-6">
                                <div className="absolute inset-0 bg-blue-500/20 rounded-full blur-xl animate-pulse"></div>
                                <Radar className="h-16 w-16 text-blue-400 animate-spin-slow relative z-10" />
                            </div>
                            <h3 className="text-lg font-medium text-white mb-2">{statusText}</h3>
                            <p className="text-slate-400 text-sm max-w-sm mx-auto">
                                The AI intelligence engine is bypassing generic aggregators to locate direct, authoritative PDFs and syllabus structures.
                            </p>
                        </div>
                    )}

                    {/* Step 3: Results Selection */}
                    {step === 'results' && profile && (
                        <div className="space-y-4">
                            <div className="bg-blue-900/20 border border-blue-900/50 p-4 rounded-lg mb-6">
                                <h3 className="text-blue-300 font-medium flex items-center gap-2 mb-1">
                                    <CheckCircle2 className="h-4 w-4" />
                                    AI Search Complete: Comprehensive Profile Built
                                </h3>
                                <p className="text-sm text-blue-200/70">
                                    The AI has assembled fragments from different sources into a single forensic profile.
                                </p>
                            </div>

                            <div className="p-5 border border-slate-700 rounded-xl bg-slate-800/20 space-y-5">
                                <div>
                                    <h4 className="text-white font-medium mb-3">Discovered Sources</h4>
                                    <div className="space-y-3">
                                        {[
                                            { label: 'Syllabus Source', source: profile.syllabusSource, icon: BookOpen },
                                            { label: 'Papers Source', source: profile.papersSource, icon: Search },
                                            { label: 'Info Source', source: profile.infoSource, icon: Globe },
                                        ].map((item, idx) => item.source && (
                                            <div key={idx} className="flex items-start gap-3 p-3 bg-slate-900 rounded-lg border border-slate-800">
                                                <div className="p-2 bg-slate-800 rounded-md shrink-0">
                                                    <item.icon className="h-4 w-4 text-slate-400" />
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-2 mb-1 text-sm">
                                                        <span className="font-medium text-slate-200">{item.label}</span>
                                                        {item.source.isOfficial && (
                                                            <Badge className="bg-green-600/20 text-green-400 border-none px-1.5 py-0 text-[10px]">Official</Badge>
                                                        )}
                                                    </div>
                                                    <p className="text-xs text-blue-400 truncate hover:underline hover:cursor-pointer mb-1" title={item.source.url}>
                                                        {new URL(item.source.url).hostname}
                                                    </p>
                                                    <p className="text-xs text-slate-500 line-clamp-1">{item.source.reason}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="text-sm font-medium text-blue-300">Overall AI Confidence</span>
                                        <span className="text-sm font-bold text-blue-400">{(profile.confidence * 100).toFixed(0)}%</span>
                                    </div>
                                    <p className="text-xs text-slate-400">{profile.reasoning}</p>
                                </div>

                                <Button 
                                    className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 font-medium"
                                    onClick={() => {
                                        onClose();
                                        const urls = [
                                            profile.syllabusSource?.url,
                                            profile.papersSource?.url,
                                            profile.infoSource?.url
                                        ].filter(Boolean) as string[];
                                        // Deduplicate
                                        const uniqueUrls = Array.from(new Set(urls));
                                        onSelectSource(uniqueUrls);
                                    }}
                                >
                                    <AlertCircle className="h-4 w-4 mr-2" />
                                    Extract Entire Profile Context
                                </Button>
                            </div>
                            
                            <Button 
                                variant="outline" 
                                onClick={() => setStep('input')} 
                                className="w-full mt-4"
                            >
                                Re-run Search
                            </Button>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
