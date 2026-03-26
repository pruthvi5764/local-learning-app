// Predefined Exam Selector Dialog
// STEP 1: Minimal UI for selecting locked, predefined exams

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { useExamStore } from '@/store/useExamStore';
import { getAllPredefinedExams } from '@/lib/predefined-exams';
import { Lock, Clock, BookOpen, Award, CheckCircle2, List, ChevronRight } from 'lucide-react';
import type { PredefinedExamConfig } from '@/types/examTypes';

interface PredefinedExamSelectorProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess?: (examId: string) => void;
}

export function PredefinedExamSelector({ open, onOpenChange, onSuccess }: PredefinedExamSelectorProps) {
    const { loadPredefinedExam } = useExamStore();
    const [loading, setLoading] = useState(false);
    const [selectedExamId, setSelectedExamId] = useState<string | null>(null);
    const [previewSyllabus, setPreviewSyllabus] = useState<PredefinedExamConfig | null>(null);

    const predefinedExams = getAllPredefinedExams();
    const selectedExam = predefinedExams.find(e => e.id === selectedExamId);

    const handleSelectExam = async (examConfig: PredefinedExamConfig) => {
        setLoading(true);
        try {
            const examId = loadPredefinedExam(examConfig.id);
            onOpenChange(false);
            onSuccess?.(examId);
        } catch (error) {
            console.error('Failed to load predefined exam:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-5xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden bg-slate-950 border-slate-800">
                <div className="p-6 border-b border-slate-800">
                    <DialogHeader>
                        <DialogTitle className="text-2xl font-bold text-white">Select Predefined Exam</DialogTitle>
                        <DialogDescription className="text-slate-400">
                            Choose from pre-configured competitive exams with official syllabus and structure
                        </DialogDescription>
                    </DialogHeader>
                </div>

                <ScrollArea className="flex-1 p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {predefinedExams.map((exam) => (
                            <Card
                                key={exam.id}
                                className={`flex flex-col relative group overflow-hidden transition-all duration-300 border-2 cursor-pointer
                                    ${selectedExamId === exam.id
                                        ? 'border-blue-500 bg-blue-500/5 shadow-2xl shadow-blue-500/10'
                                        : 'border-slate-800 bg-slate-900/50 hover:border-slate-600 hover:bg-slate-900'
                                    }`}
                                onClick={() => setSelectedExamId(exam.id)}
                            >
                                {/* Active Indicator */}
                                {selectedExamId === exam.id && (
                                    <div className="absolute top-0 right-0 p-2">
                                        <div className="bg-blue-500 rounded-full p-1">
                                            <CheckCircle2 className="h-4 w-4 text-white" />
                                        </div>
                                    </div>
                                )}

                                <div className="p-6 flex-1 space-y-4">
                                    {/* Header */}
                                    <div>
                                        <div className="flex items-center gap-2 mb-2">
                                            <Badge variant="secondary" className="bg-purple-500/10 text-purple-400 border-purple-500/20">
                                                <Lock className="h-3 w-3 mr-1" />
                                                Official
                                            </Badge>
                                            <Badge variant="outline" className="text-slate-400 border-slate-700">
                                                {exam.year}
                                            </Badge>
                                        </div>
                                        <h3 className="text-xl font-bold text-white mb-1 group-hover:text-blue-400 transition-colors">
                                            {exam.name}
                                        </h3>
                                        <p className="text-sm text-slate-400 line-clamp-2">
                                            {exam.description || `Official ${exam.name} examination structure`}
                                        </p>
                                    </div>

                                    {/* Stats Grid */}
                                    <div className="grid grid-cols-2 gap-3 text-sm">
                                        <div className="bg-slate-950/50 p-2.5 rounded-lg border border-slate-800">
                                            <span className="text-slate-500 text-xs block mb-0.5">Mode</span>
                                            <span className="text-slate-200 font-medium capitalize truncate block">
                                                {exam.mode === 'computer-based' ? 'CBT' : exam.mode}
                                            </span>
                                        </div>
                                        <div className="bg-slate-950/50 p-2.5 rounded-lg border border-slate-800">
                                            <span className="text-slate-500 text-xs block mb-0.5">Duration</span>
                                            <span className="text-slate-200 font-medium block">
                                                {exam.durationMinutes}m
                                            </span>
                                        </div>
                                        <div className="bg-slate-950/50 p-2.5 rounded-lg border border-slate-800">
                                            <span className="text-slate-500 text-xs block mb-0.5">Subjects</span>
                                            <span className="text-slate-200 font-medium block">
                                                {exam.subjects.length}
                                            </span>
                                        </div>
                                        <div className="bg-slate-950/50 p-2.5 rounded-lg border border-slate-800">
                                            <span className="text-slate-500 text-xs block mb-0.5">Marks</span>
                                            <span className="text-slate-200 font-medium block">
                                                {exam.markingScheme.totalMarks}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Subjects List */}
                                    <div className="flex flex-wrap gap-1.5">
                                        {exam.subjects.map((subject) => (
                                            <span
                                                key={subject.id}
                                                className="px-2 py-1 rounded text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700"
                                            >
                                                {subject.name}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                {/* Actions */}
                                <div className="p-6 pt-0 mt-auto flex gap-3">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="flex-1 border-slate-700 hover:bg-slate-800"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setPreviewSyllabus(exam);
                                        }}
                                    >
                                        <List className="h-4 w-4 mr-2" />
                                        Syllabus
                                    </Button>
                                    <Button
                                        size="sm"
                                        className={`flex-1 ${selectedExamId === exam.id ? 'bg-blue-600 hover:bg-blue-700' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedExamId(exam.id);
                                        }}
                                    >
                                        Select
                                    </Button>
                                </div>
                            </Card>
                        ))}
                    </div>

                    {/* Empty State */}
                    {predefinedExams.length === 0 && (
                        <div className="text-center py-20">
                            <div className="w-16 h-16 bg-slate-900 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Lock className="h-8 w-8 text-slate-600" />
                            </div>
                            <h3 className="text-lg font-medium text-white mb-2">No Exams Available</h3>
                            <p className="text-slate-400 max-w-sm mx-auto">
                                Predefined exams are being curated. Please check back later or use Web Import.
                            </p>
                        </div>
                    )}
                </ScrollArea>

                {/* Footer */}
                <div className="p-6 border-t border-slate-800 bg-slate-900/50 flex justify-end gap-3">
                    <Button variant="ghost" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button
                        onClick={() => selectedExam && handleSelectExam(selectedExam)}
                        disabled={!selectedExam || loading}
                        className="bg-blue-600 hover:bg-blue-700 min-w-[150px]"
                    >
                        {loading ? 'Importing...' : 'Import Selected Exam'}
                    </Button>
                </div>
            </DialogContent>

            {/* SYLLABUS PREVIEW DIALOG */}
            {previewSyllabus && (
                <Dialog open={!!previewSyllabus} onOpenChange={(open) => !open && setPreviewSyllabus(null)}>
                    <DialogContent className="max-w-3xl max-h-[85vh] flex flex-col bg-slate-950 border-slate-800">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-3">
                                {previewSyllabus.name} Syllabus
                                <Badge variant="secondary" className="bg-blue-500/10 text-blue-400">
                                    Official
                                </Badge>
                            </DialogTitle>
                            <DialogDescription>
                                Detailed topic list for {previewSyllabus.name} ({previewSyllabus.year})
                            </DialogDescription>
                        </DialogHeader>

                        <ScrollArea className="flex-1 pr-4">
                            <div className="space-y-6 py-4">
                                {previewSyllabus.subjects.map((subject) => (
                                    <div key={subject.id} className="space-y-3">
                                        <div className="flex items-center justify-between sticky top-0 bg-slate-950/95 backdrop-blur py-2 z-10 border-b border-slate-800">
                                            <h4 className="text-lg font-semibold text-white flex items-center gap-2">
                                                <div className="w-1 h-6 bg-blue-500 rounded-full" />
                                                {subject.name}
                                            </h4>
                                            <span className="text-xs font-mono text-slate-500">
                                                {subject.topics.length} TOPICS
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                            {subject.topics.length > 0 ? (
                                                subject.topics.map((topic, i) => (
                                                    <div
                                                        key={topic.id}
                                                        className="flex items-start gap-3 p-3 rounded-lg bg-slate-900/50 border border-slate-800/50 hover:border-slate-700 transition-colors"
                                                    >
                                                        <span className="text-xs font-mono text-slate-600 mt-0.5">
                                                            {String(i + 1).padStart(2, '0')}
                                                        </span>
                                                        <span className="text-sm text-slate-300 font-medium">
                                                            {topic.name}
                                                        </span>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="col-span-full py-8 text-center border border-dashed border-slate-800 rounded-lg">
                                                    <p className="text-sm text-slate-500">No topics listed for this subject.</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </ScrollArea>

                        <DialogFooter className="border-t border-slate-800 pt-4">
                            <Button variant="outline" onClick={() => setPreviewSyllabus(null)}>
                                Close Preview
                            </Button>
                            <Button
                                onClick={() => {
                                    setSelectedExamId(previewSyllabus.id);
                                    setPreviewSyllabus(null);
                                }}
                                className="bg-blue-600 hover:bg-blue-700"
                            >
                                Select This Exam
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </Dialog>
    );
}
