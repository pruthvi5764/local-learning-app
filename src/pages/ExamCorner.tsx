// Exam Corner - Main Page
// Entry point for exam preparation system

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useExamStore } from '@/store/useExamStore';
import { CustomExamEntryDialog } from '@/components/ExamCorner/CustomExamEntryDialog';
import { PredefinedExamSelector } from '@/components/ExamCorner/PredefinedExamSelector';
import { AnalysisInputDialog } from '@/components/ExamCorner/AnalysisInputDialog';
import { AnalysisReportViewer } from '@/components/ExamCorner/AnalysisReportViewer';
import { StudentInputDialog } from '@/components/ExamCorner/StudentInputDialog';
import { CoachingPlanViewer } from '@/components/ExamCorner/CoachingPlanViewer';
import { CommunityExamBrowser } from '@/components/ExamCorner/CommunityExamBrowser';
import { CommunityExamDetail } from '@/components/ExamCorner/CommunityExamDetail';
import { URLExamImporter } from '@/components/ExamCorner/URLExamImporter';
import { SmartExamHunterDialog } from '@/components/ExamCorner/SmartExamHunterDialog';
import { type ForensicDrillMeta } from '@/lib/scraping-transformers';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Calendar, BookOpen, Target, Trash2, Play, FileSearch, Map, Users, Bookmark, Search, Link2 } from 'lucide-react';
import { format } from 'date-fns';
import type { StudentInput, ExamWorkflowStatus, PredefinedExamConfig } from '@/types/examTypes';
import type { CommunityExam } from '@/types/community-exams';
import { SEO } from '@/components/SEO';
import { toast } from 'sonner';

export default function ExamCorner() {
    const {
        exams,
        createCustomExam,
        deleteExam,
        setActiveExam,
        generateAnalysisReport,
        confirmAnalysisReport,
        rejectAnalysisReport,
        getPendingReport,
        generateCoachingPlan,
        confirmCoachingPlan,
        cancelCoachingPlan,
        getPendingPlan,
        bookmarkedExams,
        toggleBookmark,
        isBookmarked,
        resetAnalysis,
        getExam,
        getWorkflowStatus,
        createImportedExam
    } = useExamStore();
    const navigate = useNavigate();

    const [showCustomExamDialog, setShowCustomExamDialog] = useState(false);
    const [showPredefinedExamDialog, setShowPredefinedExamDialog] = useState(false);

    // STEP 2B: Analysis UI state
    const [showAnalysisInputDialog, setShowAnalysisInputDialog] = useState(false);
    const [showAnalysisReportDialog, setShowAnalysisReportDialog] = useState(false);
    const [selectedExamForAnalysis, setSelectedExamForAnalysis] = useState<string | null>(null);

    // STEP 3B: Coaching Plan UI state
    const [showStudentInputDialog, setShowStudentInputDialog] = useState(false);
    const [showCoachingPlanDialog, setShowCoachingPlanDialog] = useState(false);
    const [selectedExamForPlan, setSelectedExamForPlan] = useState<string | null>(null);

    // Community Exam state
    const [showCommunityExamDetail, setShowCommunityExamDetail] = useState(false);
    const [selectedCommunityExam, setSelectedCommunityExam] = useState<CommunityExam | null>(null);
    const [communityBookmarkedExams, setCommunityBookmarkedExams] = useState<string[]>(() => {
        try {
            return JSON.parse(localStorage.getItem('exam-corner-community-bookmarks') || '[]');
        } catch {
            return [];
        }
    });

    // URL Importer state
    const [showURLImporter, setShowURLImporter] = useState(false);
    const [urlImporterInitialUrls, setUrlImporterInitialUrls] = useState<string[] | undefined>(undefined);
    
    // Smart Exam Hunter state
    const [showSmartHunter, setShowSmartHunter] = useState(false);

    const [preloadedAnalysisData, setPreloadedAnalysisData] = useState<{
        syllabusText?: string;
        modelPapers?: File[];
        source?: string;
    } | undefined>(undefined);

    const [confirmDialog, setConfirmDialog] = useState<{
        title: string;
        description: string;
        confirmLabel: string;
        tone?: 'default' | 'danger';
        onConfirm: () => void | Promise<void>;
    } | null>(null);

    const requestConfirm = (dialog: NonNullable<typeof confirmDialog>) => {
        setConfirmDialog(dialog);
    };

    const runConfirmedAction = async () => {
        const action = confirmDialog?.onConfirm;
        setConfirmDialog(null);
        await action?.();
    };

    const getStatusLabel = (status: ExamWorkflowStatus) => {
        switch (status) {
            case 'setup': return 'Setup required';
            case 'analysis': return 'Analysis required';
            case 'plan': return 'Plan required';
            case 'daily': return 'Daily prep ready';
            case 'blocked': return 'Needs attention';
        }
    };

    const getStatusActionLabel = (status: ExamWorkflowStatus) => {
        switch (status) {
            case 'setup': return 'Review exam setup';
            case 'analysis': return 'Generate analysis';
            case 'plan': return 'Create study plan';
            case 'daily': return 'Open daily prep';
            case 'blocked': return 'Review status';
        }
    };

    const getStatusProgress = (status: ExamWorkflowStatus) => {
        switch (status) {
            case 'setup': return 20;
            case 'analysis': return 40;
            case 'plan': return 65;
            case 'daily': return 100;
            case 'blocked': return 15;
        }
    };

    const getStatusBadgeClass = (status: ExamWorkflowStatus) => {
        switch (status) {
            case 'setup': return 'bg-slate-500/10 text-slate-300 border-slate-500/30';
            case 'analysis': return 'bg-purple-500/10 text-purple-300 border-purple-500/30';
            case 'plan': return 'bg-green-500/10 text-green-300 border-green-500/30';
            case 'daily': return 'bg-blue-500/10 text-blue-300 border-blue-500/30';
            case 'blocked': return 'bg-red-500/10 text-red-300 border-red-500/30';
        }
    };

    const getStatusIcon = (status: ExamWorkflowStatus) => {
        switch (status) {
            case 'setup': return <Play className="h-4 w-4 mr-2" />;
            case 'analysis': return <FileSearch className="h-4 w-4 mr-2" />;
            case 'plan': return <Map className="h-4 w-4 mr-2" />;
            case 'daily': return <Target className="h-4 w-4 mr-2" />;
            case 'blocked': return <FileSearch className="h-4 w-4 mr-2" />;
        }
    };

    const openExamByStatus = (examId: string) => {
        const status = getWorkflowStatus(examId);
        if (status === 'setup') {
            handleStartExam(examId);
        } else if (status === 'analysis') {
            handleStartAnalysis(examId);
        } else if (status === 'plan') {
            handleStartPlanning(examId);
        } else if (status === 'daily') {
            setActiveExam(examId);
            navigate(`/exam/${examId}/dashboard`);
        } else {
            toast.error('This exam needs setup, analysis, or plan repair before daily prep can open.');
        }
    };

    // Handle exam start
    const handleStartExam = (examId: string) => {
        const exam = exams.find(e => e.id === examId);
        if (!exam) return;

        setActiveExam(examId);
        navigate(`/exam/${examId}/confirmation`);
    };

    // Handle exam deletion
    const handleDeleteExam = (examId: string) => {
        const exam = getExam(examId);

        // Check if exam can be deleted
        if (exam?.permissions?.canDelete === false) {
            toast.error('This exam cannot be deleted');
            return;
        }

        requestConfirm({
            title: 'Delete exam?',
            description: `This will remove "${exam?.name || 'this exam'}" and its local prep data.`,
            confirmLabel: 'Delete',
            tone: 'danger',
            onConfirm: () => {
                deleteExam(examId);
                toast.success('Exam deleted');
            }
        });
    };

    // Handle reset analysis (for predefined exams)
    const handleResetAnalysis = (examId: string) => {
        requestConfirm({
            title: 'Reset analysis?',
            description: 'This clears the confirmed analysis and plan for this exam so you can provide fresh data.',
            confirmLabel: 'Reset',
            tone: 'danger',
            onConfirm: () => {
                resetAnalysis(examId);
                toast.success('Analysis reset');
            }
        });
    };

    // STEP 2B: Handle analysis flow
    const handleStartAnalysis = (examId: string) => {
        // Always clear URL-import preloaded data on a generic analysis open.
        // Without this, stale forensic material from a previous URL import bleeds
        // into every subsequent AnalysisInputDialog open.
        setPreloadedAnalysisData(undefined);
        setSelectedExamForAnalysis(examId);
        setShowAnalysisInputDialog(true);
    };

    const handleAnalysisSubmit = async (syllabusText?: string, modelPapers?: File[]) => {
        if (!selectedExamForAnalysis) return;

        try {
            await generateAnalysisReport(selectedExamForAnalysis, syllabusText, modelPapers);
            setShowAnalysisInputDialog(false);
            setShowAnalysisReportDialog(true);
        } catch (error) {
            console.error('Analysis failed:', error);
            toast.error('Analysis generation failed. Please try again.');
        }
    };

    const handleAnalysisApprove = () => {
        if (!selectedExamForAnalysis) return;
        const examId = selectedExamForAnalysis; // Capture ID
        confirmAnalysisReport(examId);
        setShowAnalysisReportDialog(false);
        setSelectedExamForAnalysis(null);

        // Auto-transition: Prompt for next step (Planning)
        toast.success('Analysis confirmed');
        handleStartPlanning(examId);
    };

    const handleAnalysisReject = () => {
        if (!selectedExamForAnalysis) return;
        rejectAnalysisReport(selectedExamForAnalysis);
        setShowAnalysisReportDialog(false);
        setSelectedExamForAnalysis(null);
    };

    // STEP 3B: Handle coaching plan flow
    const handleStartPlanning = (examId: string) => {
        setSelectedExamForPlan(examId);
        setShowStudentInputDialog(true);
    };

    const handleStudentInputSubmit = async (studentInput: StudentInput) => {
        if (!selectedExamForPlan) return;

        await generateCoachingPlan(selectedExamForPlan, studentInput);
        setShowStudentInputDialog(false);
        setShowCoachingPlanDialog(true);
    };

    const handlePlanApprove = (reason: string = 'User approved') => {
        if (!selectedExamForPlan) return;
        const examId = selectedExamForPlan; // Capture ID
        confirmCoachingPlan(examId, reason);
        setShowCoachingPlanDialog(false);
        setSelectedExamForPlan(null);

        // Auto-transition: Go to Dashboard
        toast.success('Study plan activated');
        setActiveExam(examId);
        navigate(`/exam/${examId}/dashboard`);
    };

    const handlePlanAdjust = () => {
        setShowCoachingPlanDialog(false);
        setShowStudentInputDialog(true);
    };

    const handlePlanCancel = () => {
        if (!selectedExamForPlan) return;
        cancelCoachingPlan(selectedExamForPlan);
        setShowCoachingPlanDialog(false);
        setSelectedExamForPlan(null);
    };

    const handleCloseAnalysisReport = () => {
        setShowAnalysisReportDialog(false);
        setShowAnalysisInputDialog(false);
    };

    // Get pending reports and plans
    const pendingReport = selectedExamForAnalysis ? getPendingReport(selectedExamForAnalysis) : null;
    const pendingPlan = selectedExamForPlan ? getPendingPlan(selectedExamForPlan) : null;

    // Community exam handlers
    // Community exam handlers
    const handleCommunityExamSelect = (exam: CommunityExam) => {
        setSelectedCommunityExam(exam);
        setShowCommunityExamDetail(true);
    };

    const toggleCommunityBookmark = (examId: string) => {
        setCommunityBookmarkedExams((current) => {
            const next = current.includes(examId)
                ? current.filter((id) => id !== examId)
                : [...current, examId];
            localStorage.setItem('exam-corner-community-bookmarks', JSON.stringify(next));
            return next;
        });
    };

    // Community exam handlers
    // Community exam handlers
    const handleCommunityExamImport = async (examData: CommunityExam) => {
        requestConfirm({
            title: 'Add community demo exam?',
            description: `This will add "${examData.title}" as a local exam. Community sharing remains demo-only for now.`,
            confirmLabel: 'Add exam',
            onConfirm: async () => {
                try {
                    const newExamId = await createCustomExam({
                        name: examData.title,
                        examDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
                        description: examData.description || 'Imported from Community demo data',
                        subjects: examData.tags || ['General'],
                        topics: [],
                        markingScheme: {
                            totalMarks: 300,
                            timeLimit: examData.estimatedDuration || 180,
                            sections: []
                        }
                    });

                    setActiveExam(newExamId);
                    toast.success('Community demo exam added locally');
                    navigate(`/exam/${newExamId}/confirmation`);
                } catch (error) {
                    console.error('Failed to import community exam:', error);
                    toast.error('Failed to import exam. Please try again.');
                }
            }
        });
    };

    // URL Import handler receives ForensicDrillMeta alongside the exam config
    const handleURLImport = (examData: PredefinedExamConfig, drillMeta?: ForensicDrillMeta) => {
        try {
            const newExamId = createImportedExam(examData, drillMeta);

            // If we have forensic data, pre-load the analysis dialog
            if (drillMeta && drillMeta.analysisReadiness !== 'manual-needed') {
                setSelectedExamForAnalysis(newExamId);
                setPreloadedAnalysisData({
                    syllabusText: drillMeta.syllabusText,
                    modelPapers: drillMeta.downloadedFiles,
                    source: 'url-import'
                });
                // Open dialog after a brief settle delay
                setTimeout(() => {
                    setShowAnalysisInputDialog(true);
                    // Auto-clear preloaded state once injected so later opens are blank
                    setTimeout(() => setPreloadedAnalysisData(undefined), 1500);
                }, 300);
            } else {
                // Partial or no data goes to the confirmation page
                navigate(`/exam/${newExamId}/confirmation`);
            }
        } catch (error) {
            console.error('Import failed:', error);
            toast.error('Failed to import exam. Please try again.');
        }
    };

    const handleCustomExamSuccess = (examId: string) => {
        setShowCustomExamDialog(false);
        // Navigate directly to the confirmation pipeline
        navigate(`/exam/${examId}/confirmation`);
    };

    return (
        <div className="min-h-screen bg-transparent md:bg-gradient-to-br md:from-slate-950 md:via-slate-900 md:to-slate-950 p-0 md:p-8">
            <SEO title="Exam Corner" description="Create custom exams, analyze past papers, and generate AI coaching plans." />
            <div 
                className="max-w-7xl mx-auto space-y-6 px-4"
                style={{ paddingTop: 'calc(1.5rem + var(--safe-area-inset-top))' }}
            >
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
                            Exam Corner
                        </h1>
                        <p className="text-slate-400">
                            Your complete exam preparation system
                        </p>
                    </div>
                </div>

                {/* Tabs for different sections */}
                <Tabs defaultValue="my-exams" className="w-full">
                    <TabsList className="grid w-full grid-cols-3 lg:grid-cols-4 bg-slate-900/50 border border-slate-800">
                        <TabsTrigger value="my-exams" className="data-[state=active]:bg-blue-600">
                            <BookOpen className="h-4 w-4 mr-2" />
                            My Exams
                        </TabsTrigger>
                        <TabsTrigger value="community" className="data-[state=active]:bg-purple-600">
                            <Users className="h-4 w-4 mr-2" />
                            Community
                        </TabsTrigger>
                        <TabsTrigger value="bookmarked" className="data-[state=active]:bg-orange-600">
                            <Bookmark className="h-4 w-4 mr-2" />
                            Bookmarked
                        </TabsTrigger>

                    </TabsList>

                    {/* My Exams Tab */}
                    <TabsContent value="my-exams" className="space-y-4">
                        {/* Action Buttons */}
                        <div className="flex flex-wrap gap-3">
                            <Button
                                onClick={() => setShowCustomExamDialog(true)}
                                className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800"
                            >
                                <Plus className="h-4 w-4 mr-2" />
                                Create Custom Exam
                            </Button>
                            <Button
                                onClick={() => setShowPredefinedExamDialog(true)}
                                variant="outline"
                                className="border-blue-500/50 hover:bg-blue-500/10"
                            >
                                <Target className="h-4 w-4 mr-2" />
                                Predefined Exams
                            </Button>
                            <Button
                                onClick={() => setShowSmartHunter(true)}
                                variant="outline"
                                className="border-blue-500/50 hover:bg-blue-500/10 text-blue-400"
                            >
                                <Search className="h-4 w-4 mr-2" />
                                Smart AI Exam Search
                            </Button>
                            <Button
                                onClick={() => {
                                    setUrlImporterInitialUrls([]);
                                    setShowURLImporter(true);
                                }}
                                variant="outline"
                                className="text-slate-400"
                            >
                                <Link2 className="h-4 w-4 mr-2" />
                                Direct URL Import
                            </Button>
                        </div>

                        {/* Exams List */}
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {exams.length === 0 ? (
                                <Card className="col-span-full p-12 text-center bg-slate-900/50 border-slate-800">
                                    <BookOpen className="h-16 w-16 mx-auto mb-4 text-slate-600" />
                                    <h3 className="text-xl font-semibold text-slate-400 mb-2">
                                        No exams yet
                                    </h3>
                                    <p className="text-slate-500 mb-4">
                                        Create your first exam to get started
                                    </p>
                                    <Button
                                        onClick={() => setShowCustomExamDialog(true)}
                                        className="bg-blue-600 hover:bg-blue-700"
                                    >
                                        <Plus className="h-4 w-4 mr-2" />
                                        Create Exam
                                    </Button>
                                </Card>
                            ) : (
                                exams.map((exam) => {
                                    const status = getWorkflowStatus(exam.id);
                                    const progress = getStatusProgress(status);

                                    return (
                                    <Card
                                        key={exam.id}
                                        className="p-6 bg-slate-900/50 border-slate-800 hover:border-blue-500/50 transition-all"
                                    >
                                        <div className="flex items-start justify-between mb-4">
                                            <div className="flex-1">
                                                <h3 className="text-lg font-semibold text-white mb-1">
                                                    {exam.name}
                                                </h3>
                                                <div className="flex items-center gap-2 text-sm text-slate-400">
                                                    <Calendar className="h-4 w-4" />
                                                    {exam.examDate ? format(new Date(exam.examDate), 'PPP') : 'Date not set'}
                                                </div>
                                            </div>
                                            <div className="flex gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => toggleBookmark(exam.id)}
                                                    className={isBookmarked(exam.id) ? 'text-orange-500' : 'text-slate-400'}
                                                >
                                                    <Bookmark className={`h-4 w-4 ${isBookmarked(exam.id) ? 'fill-current' : ''}`} />
                                                </Button>
                                                {(exam.analysisReport || exam.analysis || getPendingReport(exam.id)) && (
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleResetAnalysis(exam.id)}
                                                        className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/10"
                                                        title="Reset analysis to provide new exam data"
                                                    >
                                                        <FileSearch className="h-4 w-4" />
                                                    </Button>
                                                )}
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => handleDeleteExam(exam.id)}
                                                    className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </div>

                                        {/* Workflow Status */}
                                        <div className="mb-4">
                                            <div className="flex items-center justify-between text-sm mb-2">
                                                <span className="text-slate-400">Workflow</span>
                                                <Badge variant="outline" className={getStatusBadgeClass(status)}>
                                                    {getStatusLabel(status)}
                                                </Badge>
                                            </div>
                                            <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all"
                                                    style={{ width: `${progress}%` }}
                                                />
                                            </div>
                                        </div>

                                        <Button
                                            onClick={() => openExamByStatus(exam.id)}
                                            className="w-full bg-blue-600 hover:bg-blue-700"
                                        >
                                            {getStatusIcon(status)}
                                            {getStatusActionLabel(status)}
                                        </Button>
                                    </Card>
                                    );
                                })
                            )}
                        </div>
                    </TabsContent>

                    {/* Community Tab */}
                    <TabsContent value="community">
                        <CommunityExamBrowser
                            onPlanExam={handleCommunityExamImport}
                            onBookmark={toggleCommunityBookmark}
                            onViewDetail={handleCommunityExamSelect}
                            bookmarkedExams={communityBookmarkedExams}
                        />
                    </TabsContent>

                    {/* Bookmarked Tab */}
                    <TabsContent value="bookmarked" className="space-y-4">
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {bookmarkedExams.length === 0 ? (
                                <Card className="col-span-full p-12 text-center bg-slate-900/50 border-slate-800">
                                    <Bookmark className="h-16 w-16 mx-auto mb-4 text-slate-600" />
                                    <h3 className="text-xl font-semibold text-slate-400 mb-2">
                                        No bookmarked exams
                                    </h3>
                                    <p className="text-slate-500">
                                        Bookmark exams to access them quickly
                                    </p>
                                </Card>
                            ) : (
                                bookmarkedExams.map((examId) => {
                                    const exam = exams.find(e => e.id === examId);
                                    if (!exam) return null;
                                    const status = getWorkflowStatus(exam.id);

                                    return (
                                        <Card
                                            key={exam.id}
                                            className="p-6 bg-slate-900/50 border-slate-800 hover:border-orange-500/50 transition-all"
                                        >
                                            <div className="flex items-start justify-between mb-4">
                                                <div className="flex-1">
                                                    <h3 className="text-lg font-semibold text-white mb-1">
                                                        {exam.name}
                                                    </h3>
                                                    <div className="flex items-center gap-2 text-sm text-slate-400">
                                                        <Calendar className="h-4 w-4" />
                                                        {exam.examDate ? format(new Date(exam.examDate), 'PPP') : 'Date not set'}
                                                    </div>
                                                    <Badge variant="outline" className={`mt-3 ${getStatusBadgeClass(status)}`}>
                                                        {getStatusLabel(status)}
                                                    </Badge>
                                                </div>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => toggleBookmark(exam.id)}
                                                    className="text-orange-500"
                                                >
                                                    <Bookmark className="h-4 w-4 fill-current" />
                                                </Button>
                                            </div>

                                            <Button
                                                onClick={() => openExamByStatus(exam.id)}
                                                className="w-full bg-orange-600 hover:bg-orange-700"
                                            >
                                                {getStatusIcon(status)}
                                                {getStatusActionLabel(status)}
                                            </Button>
                                        </Card>
                                    );
                                })
                            )}
                        </div>
                    </TabsContent>

                    {/* Import Tab */}

                </Tabs>
            </div>

            {/* Dialogs */}
            <CustomExamEntryDialog
                open={showCustomExamDialog}
                onOpenChange={setShowCustomExamDialog}
                onSuccess={handleCustomExamSuccess}
            />

            <PredefinedExamSelector
                open={showPredefinedExamDialog}
                onOpenChange={setShowPredefinedExamDialog}
                onSuccess={(examId) => {
                    navigate(`/exam/${examId}/confirmation`);
                    setShowPredefinedExamDialog(false);
                }}
            />

            {
                selectedExamForAnalysis && (
                    <AnalysisInputDialog
                        open={showAnalysisInputDialog}
                        onOpenChange={setShowAnalysisInputDialog}
                        examId={selectedExamForAnalysis}
                        examName={getExam(selectedExamForAnalysis)?.name || ''}
                        onGenerate={handleAnalysisSubmit}
                        preloadedData={preloadedAnalysisData}
                    />
                )
            }

            {
                selectedExamForAnalysis && pendingReport && (
                    <AnalysisReportViewer
                        open={showAnalysisReportDialog}
                        onOpenChange={handleCloseAnalysisReport}
                        report={pendingReport}
                        onConfirm={handleAnalysisApprove}
                        onReject={handleAnalysisReject}
                        onEditInputs={() => {
                            setShowAnalysisReportDialog(false);
                            setShowAnalysisInputDialog(true);
                        }}
                    />
                )
            }

            <StudentInputDialog
                isOpen={showStudentInputDialog}
                onClose={() => setShowStudentInputDialog(false)}
                onSubmit={handleStudentInputSubmit}
                examName={selectedExamForPlan ? (getExam(selectedExamForPlan)?.name || 'Exam') : 'Exam'}
            />

            {
                selectedExamForPlan && pendingPlan && (
                    <CoachingPlanViewer
                        isOpen={showCoachingPlanDialog}
                        onClose={() => setShowCoachingPlanDialog(false)}
                        plan={pendingPlan}
                        onConfirm={(reason) => handlePlanApprove(reason)}
                        onAdjust={handlePlanAdjust}
                        onCancel={handlePlanCancel}
                    />
                )
            }

            {
                selectedCommunityExam && (
                    <CommunityExamDetail
                        isOpen={showCommunityExamDetail}
                        onClose={() => setShowCommunityExamDetail(false)}
                        exam={selectedCommunityExam}
                        onPlanExam={handleCommunityExamImport}
                        onBookmark={toggleCommunityBookmark}
                        isBookmarked={communityBookmarkedExams.includes(selectedCommunityExam.id)}
                    />
                )
            }

            <SmartExamHunterDialog
                isOpen={showSmartHunter}
                onClose={() => setShowSmartHunter(false)}
                onSelectSource={(urls) => {
                    setUrlImporterInitialUrls(urls);
                    setShowURLImporter(true);
                }}
            />

            <URLExamImporter
                isOpen={showURLImporter}
                onClose={() => {
                    setShowURLImporter(false);
                    setUrlImporterInitialUrls(undefined);
                }}
                onImport={handleURLImport}
                initialUrls={urlImporterInitialUrls}
                autoStart={!!urlImporterInitialUrls && urlImporterInitialUrls.length > 0}
            />

            <Dialog open={!!confirmDialog} onOpenChange={(open) => !open && setConfirmDialog(null)}>
                <DialogContent className="bg-slate-950 border-slate-800 text-white">
                    <DialogHeader>
                        <DialogTitle>{confirmDialog?.title}</DialogTitle>
                    </DialogHeader>
                    <p className="text-sm text-slate-300">{confirmDialog?.description}</p>
                    <div className="flex justify-end gap-2 pt-4">
                        <Button variant="ghost" onClick={() => setConfirmDialog(null)}>
                            Cancel
                        </Button>
                        <Button
                            onClick={runConfirmedAction}
                            className={confirmDialog?.tone === 'danger' ? 'bg-red-600 hover:bg-red-700' : undefined}
                        >
                            {confirmDialog?.confirmLabel}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </div >
    );
}
