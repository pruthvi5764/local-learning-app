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
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Calendar, BookOpen, Target, Trash2, Play, Lock, FileSearch, Map, Users, Bookmark } from 'lucide-react';
import { format } from 'date-fns';
import type { StudentInput, ExamTruth } from '@/types/examTypes';
import type { CommunityExam } from '@/types/community-exams';
import { SEO } from '@/components/SEO';

export default function ExamCorner() {
    const {
        exams,
        createCustomExam,
        deleteExam,
        setActiveExam,
        canModifyExam,
        generateAnalysisReport,
        confirmAnalysisReport,
        rejectAnalysisReport,
        getPendingReport,
        generateCoachingPlan,
        confirmCoachingPlan,
        adjustCoachingPlan,
        cancelCoachingPlan,
        getPendingPlan,
        bookmarkedExams,
        toggleBookmark,
        isBookmarked,
        resetAnalysis,
        getExam,
        getExamProgress,
        createPredefinedExam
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
    const [showCommunityBrowser, setShowCommunityBrowser] = useState(false);
    const [showCommunityExamDetail, setShowCommunityExamDetail] = useState(false);
    const [selectedCommunityExam, setSelectedCommunityExam] = useState<CommunityExam | null>(null);

    // URL Importer state

    // URL Importer state
    const [showURLImporter, setShowURLImporter] = useState(false);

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
            alert('This exam cannot be deleted');
            return;
        }

        if (confirm('Are you sure you want to delete this exam?')) {
            deleteExam(examId);
        }
    };

    // Handle reset analysis (for predefined exams)
    const handleResetAnalysis = (examId: string) => {
        if (confirm('Reset analysis? You will need to provide exam data again.')) {
            resetAnalysis(examId);
        }
    };

    // STEP 2B: Handle analysis flow
    const handleStartAnalysis = (examId: string) => {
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
            alert('Analysis generation failed. Please try again.');
        }
    };

    const handleAnalysisApprove = () => {
        if (!selectedExamForAnalysis) return;
        const examId = selectedExamForAnalysis; // Capture ID
        confirmAnalysisReport(examId);
        setShowAnalysisReportDialog(false);
        setSelectedExamForAnalysis(null);

        // Auto-transition: Prompt for next step (Planning)
        if (confirm('Analysis confirmed! Do you want to create a personalized study plan now?')) {
            handleStartPlanning(examId);
        }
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
        if (confirm('Study plan activated! Take me to my daily dashboard now?')) {
            setActiveExam(examId);
            navigate(`/exam/${examId}/dashboard`);
        }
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

    // Community exam handlers
    // Community exam handlers
    const handleCommunityExamImport = async (examData: CommunityExam) => {
        if (confirm(`Do you want to plan for "${examData.title}"? This will add it to your exams.`)) {
            try {
                // Create exam from community template
                const newExamId = await createCustomExam({
                    name: examData.title,
                    examDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // Default 3 months
                    description: examData.description || 'Imported from Community',
                    subjects: examData.tags || ['General'], // Use tags as subjects for now
                    topics: [], // Empty topics for now
                    markingScheme: {
                        totalMarks: 300, // Default
                        timeLimit: examData.estimatedDuration || 180,
                        sections: []
                    }
                });

                // Auto-transition: Go to setup
                setActiveExam(newExamId);
                navigate(`/exam/${newExamId}/confirmation`);
            } catch (error) {
                console.error('Failed to import community exam:', error);
                alert('Failed to import exam. Please try again.');
            }
        }
    };

    // URL Import handler
    // URL Import handler
    // URL Import handler
    const handleURLImport = (examData: any) => {
        try {
            // Use createPredefinedExam which handles the full config object
            const newExamId = createPredefinedExam(examData);
            navigate(`/exam/${newExamId}/confirmation`);
        } catch (error) {
            console.error('Import failed:', error);
            alert('Failed to import exam. Please try again.');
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
            <div className="max-w-7xl mx-auto space-y-6 pt-6 px-4">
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
                                onClick={() => setShowURLImporter(true)}
                                variant="outline"
                            >
                                <FileSearch className="h-4 w-4 mr-2" />
                                Import from URL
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
                                exams.map((exam) => (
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
                                                {exam.analysis && (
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

                                        {/* Progress Indicator */}
                                        <div className="mb-4">
                                            <div className="flex items-center justify-between text-sm mb-2">
                                                <span className="text-slate-400">Progress</span>
                                                <span className="text-blue-400 font-semibold">
                                                    Step {getExamProgress(exam.id)}/6
                                                </span>
                                            </div>
                                            <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all"
                                                    style={{ width: `${(getExamProgress(exam.id) / 6) * 100}%` }}
                                                />
                                            </div>
                                        </div>

                                        {/* Action Buttons */}
                                        <div className="space-y-2">
                                            {getExamProgress(exam.id) === 1 && (
                                                <Button
                                                    onClick={() => handleStartExam(exam.id)}
                                                    className="w-full bg-blue-600 hover:bg-blue-700"
                                                >
                                                    <Play className="h-4 w-4 mr-2" />
                                                    Start Exam Setup
                                                </Button>
                                            )}

                                            {getExamProgress(exam.id) === 2 && (
                                                <Button
                                                    onClick={() => handleStartAnalysis(exam.id)}
                                                    className="w-full bg-purple-600 hover:bg-purple-700"
                                                >
                                                    <FileSearch className="h-4 w-4 mr-2" />
                                                    Begin Analysis
                                                </Button>
                                            )}

                                            {getExamProgress(exam.id) === 3 && (
                                                <Button
                                                    onClick={() => handleStartPlanning(exam.id)}
                                                    className="w-full bg-green-600 hover:bg-green-700"
                                                >
                                                    <Map className="h-4 w-4 mr-2" />
                                                    Create Study Plan
                                                </Button>
                                            )}

                                            {getExamProgress(exam.id) >= 4 && (
                                                <Button
                                                    onClick={() => navigate(`/exam/${exam.id}/dashboard`)}
                                                    className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                                                >
                                                    <Target className="h-4 w-4 mr-2" />
                                                    Open Dashboard
                                                </Button>
                                            )}
                                        </div>
                                    </Card>
                                ))
                            )}
                        </div>
                    </TabsContent>

                    {/* Community Tab */}
                    <TabsContent value="community">
                        <CommunityExamBrowser
                            onPlanExam={handleCommunityExamImport}
                            onViewDetail={handleCommunityExamSelect}
                            bookmarkedExams={bookmarkedExams || []}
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
                                                onClick={() => navigate(`/exam/${exam.id}/dashboard`)}
                                                className="w-full bg-orange-600 hover:bg-orange-700"
                                            >
                                                <Target className="h-4 w-4 mr-2" />
                                                Open Exam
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
                        onBookmark={(id) => toggleBookmark(id)}
                        isBookmarked={!!selectedCommunityExam && isBookmarked(selectedCommunityExam.id)}
                    />
                )
            }

            <URLExamImporter
                isOpen={showURLImporter}
                onClose={() => setShowURLImporter(false)}
                onImport={handleURLImport}
            />
        </div >
    );
}
