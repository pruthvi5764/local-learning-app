// Custom Exam Entry Dialog
// Multi-step form for collecting exam truth

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useExamStore } from '@/store/useExamStore';
import { Plus, X, AlertCircle, CheckCircle2, ChevronRight, ChevronLeft } from 'lucide-react';
import type { CustomExamInput } from '@/types/examTypes';
import { motion, AnimatePresence } from 'framer-motion';
import { useIsMobile } from '@/hooks/useIsMobile';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { cn } from '@/lib/utils';

interface CustomExamEntryDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess?: (examId: string) => void;
}

export function CustomExamEntryDialog({ open, onOpenChange, onSuccess }: CustomExamEntryDialogProps) {
    const { createCustomExam } = useExamStore();
    const isMobile = useIsMobile();

    const triggerHaptic = async (style: ImpactStyle = ImpactStyle.Light) => {
        try {
            await Haptics.impact({ style });
        } catch (e) {
            // Fallback for non-capacitor environments
        }
    };

    // Multi-step state
    const [step, setStep] = useState(1);
    const totalSteps = 4;

    // Form data
    const [examName, setExamName] = useState('');
    const [examDate, setExamDate] = useState('');
    const [description, setDescription] = useState('');
    const [subjects, setSubjects] = useState<string[]>(['']);
    const [topics, setTopics] = useState<string[]>([]);
    const [syllabusText, setSyllabusText] = useState('');
    const [totalMarks, setTotalMarks] = useState('100');
    const [timeLimit, setTimeLimit] = useState('180');
    const [negativeMarking, setNegativeMarking] = useState(false);
    const [deduction, setDeduction] = useState('0.25');

    // UI state
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleAddSubject = () => {
        setSubjects([...subjects, '']);
    };

    const handleRemoveSubject = (index: number) => {
        setSubjects(subjects.filter((_, i) => i !== index));
    };

    const handleSubjectChange = (index: number, value: string) => {
        const newSubjects = [...subjects];
        newSubjects[index] = value;
        setSubjects(newSubjects);
    };

    const handleAddTopic = () => {
        setTopics([...topics, '']);
    };

    const handleRemoveTopic = (index: number) => {
        setTopics(topics.filter((_, i) => i !== index));
    };

    const handleTopicChange = (index: number, value: string) => {
        const newTopics = [...topics];
        newTopics[index] = value;
        setTopics(newTopics);
    };

    const validateStep = (currentStep: number): boolean => {
        setError('');

        switch (currentStep) {
            case 1:
                if (!examName.trim()) {
                    setError('Please enter an exam name');
                    return false;
                }
                if (!examDate) {
                    setError('Please select an exam date');
                    return false;
                }
                return true;

            case 2:
                const validSubjects = subjects.filter(s => s.trim());
                if (validSubjects.length === 0) {
                    setError('Please add at least one subject');
                    return false;
                }
                return true;

            case 3:
                // Topics are optional
                return true;

            case 4:
                // Marking scheme is optional
                return true;

            default:
                return true;
        }
    };

    const handleNext = () => {
        if (validateStep(step)) {
            triggerHaptic(ImpactStyle.Medium);
            setStep(step + 1);
        } else {
            triggerHaptic(ImpactStyle.Heavy);
        }
    };

    const handleBack = () => {
        setError('');
        triggerHaptic(ImpactStyle.Light);
        setStep(step - 1);
    };

    const handleSubmit = async () => {
        if (!validateStep(step)) return;

        setLoading(true);
        setError('');

        try {
            const validSubjects = subjects.filter(s => s.trim());
            const validTopics = topics.filter(t => t.trim());

            const input: CustomExamInput = {
                name: examName.trim(),
                examDate: new Date(examDate),
                description: description.trim() || undefined,
                syllabusText: syllabusText.trim() || undefined,
                subjects: validSubjects,
                topics: validTopics.length > 0 ? validTopics : undefined,
                markingScheme: {
                    totalMarks: parseInt(totalMarks) || 100,
                    timeLimit: parseInt(timeLimit) || undefined,
                    negativeMarking: negativeMarking ? {
                        enabled: true,
                        deduction: parseFloat(deduction) || 0.25
                    } : undefined,
                    sections: []
                }
            };

            const examId = await createCustomExam(input);
            triggerHaptic(ImpactStyle.Heavy);
            await Haptics.notification({ type: 'success' as any });

            // Reset form
            setExamName('');
            setExamDate('');
            setDescription('');
            setSubjects(['']);
            setTopics([]);
            setSyllabusText('');
            setStep(1);

            onOpenChange(false);
            onSuccess?.(examId);

        } catch (err) {
            console.error('Failed to create exam:', err);
            setError('Failed to create exam. Please try again.');
            triggerHaptic(ImpactStyle.Heavy);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className={cn(
                "bg-white dark:bg-slate-950 p-0 overflow-hidden flex flex-col transition-all duration-300",
                isMobile
                    ? "w-full h-full max-w-none m-0 rounded-none border-none"
                    : "w-[95vw] sm:max-w-2xl max-h-[90vh] rounded-2xl border"
            )}>
                {/* Custom Header with Mobile Support */}
                <div className={cn(
                    "flex flex-col px-6 pt-6 pb-2 border-b border-slate-100 dark:border-slate-800 shrink-0 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md sticky top-0 z-20",
                    isMobile && "pt-12"
                )}>
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h2 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white">Create Custom Exam</h2>
                            <p className="text-xs md:text-sm text-slate-500 font-medium">
                                Step {step} of {totalSteps}: {
                                    step === 1 ? 'Basic Information' :
                                        step === 2 ? 'Subjects' :
                                            step === 3 ? 'Topics' :
                                                'Marking Scheme'
                                }
                            </p>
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

                    {/* Premium Progress Bar */}
                    <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${(step / totalSteps) * 100}%` }}
                            className="h-full bg-gradient-to-r from-blue-600 to-indigo-600"
                        />
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto px-6 py-6 custom-scrollbar">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={step}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            transition={{ duration: 0.2 }}
                            className="space-y-6"
                        >
                            {/* Step 1: Basic Info */}
                            {step === 1 && (
                                <div className="space-y-6">
                                    <div className="space-y-2">
                                        <Label htmlFor="examName" className="text-sm md:text-base font-semibold">Exam Name <span className="text-red-500">*</span></Label>
                                        <Input
                                            id="examName"
                                            placeholder="e.g., University Finals"
                                            value={examName}
                                            onChange={(e) => setExamName(e.target.value)}
                                            className="h-12 md:h-14 text-lg bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 rounded-xl"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="examDate" className="text-sm font-semibold">Exam Date <span className="text-red-500">*</span></Label>
                                        <Input
                                            id="examDate"
                                            type="date"
                                            value={examDate}
                                            onChange={(e) => setExamDate(e.target.value)}
                                            className="h-12 cursor-pointer bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 rounded-xl"
                                            min={new Date().toISOString().split('T')[0]}
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="description" className="text-sm font-semibold">Description <span className="text-slate-400 font-normal">(Optional)</span></Label>
                                        <Textarea
                                            id="description"
                                            placeholder="Brief description of the exam..."
                                            value={description}
                                            onChange={(e) => setDescription(e.target.value)}
                                            rows={4}
                                            className="resize-none bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 rounded-xl"
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Step 2: Subjects */}
                            {step === 2 && (
                                <div className="space-y-6">
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between">
                                            <Label className="text-base font-semibold">Syllabus Subjects <span className="text-red-500">*</span></Label>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={handleAddSubject}
                                                className="h-9 px-4 rounded-full border-blue-200 dark:border-blue-900 hover:bg-blue-50 dark:hover:bg-blue-950/30 text-blue-600 dark:text-blue-400"
                                            >
                                                <Plus className="h-4 w-4 mr-1.5" />
                                                Add Subject
                                            </Button>
                                        </div>

                                        <div className="space-y-3">
                                            {subjects.map((subject, index) => (
                                                <motion.div
                                                    layout
                                                    key={index}
                                                    initial={{ opacity: 0, scale: 0.95 }}
                                                    animate={{ opacity: 1, scale: 1 }}
                                                    className="flex gap-2"
                                                >
                                                    <Input
                                                        placeholder={`Subject Name (e.g., Mathematics)`}
                                                        value={subject}
                                                        onChange={(e) => handleSubjectChange(index, e.target.value)}
                                                        className="h-12 bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 rounded-xl"
                                                    />
                                                    {subjects.length > 1 && (
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => handleRemoveSubject(index)}
                                                            className="h-12 w-12 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                                                        >
                                                            <X className="h-5 w-5" />
                                                        </Button>
                                                    )}
                                                </motion.div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                                        <Label htmlFor="syllabus" className="mb-2 block font-semibold text-sm">Paste Syllabus Text <span className="text-slate-400 font-normal">(Optional)</span></Label>
                                        <div className="relative group">
                                            <Textarea
                                                id="syllabus"
                                                placeholder="Paste your full syllabus here. Our AI will extract the structure for your coaching plan."
                                                value={syllabusText}
                                                onChange={(e) => setSyllabusText(e.target.value)}
                                                className="min-h-[160px] font-mono text-sm bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 rounded-xl p-4 transition-all focus:ring-2 focus:ring-blue-500/20"
                                            />
                                            <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <AlertCircle className="h-5 w-5 text-blue-500" />
                                            </div>
                                        </div>
                                        <div className="mt-3 p-3 bg-blue-50/50 dark:bg-blue-900/20 rounded-lg flex gap-3 items-start">
                                            <div className="h-5 w-5 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center shrink-0 mt-0.5">
                                                <AlertCircle className="h-3 w-3 text-blue-600 dark:text-blue-400" />
                                            </div>
                                            <p className="text-xs text-blue-700 dark:text-blue-300 leading-relaxed">
                                                Providing syllabus text now will significantly improve the accuracy of your Daily Execution tasks later.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Step 3: Topics */}
                            {step === 3 && (
                                <div className="space-y-6">
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between">
                                            <Label className="text-base font-semibold">Detailed Topics <span className="text-slate-400 font-normal">(Optional)</span></Label>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={handleAddTopic}
                                                className="h-9 px-4 rounded-full border-blue-200 dark:border-blue-900 hover:bg-blue-50 dark:hover:bg-blue-950/30 text-blue-600 dark:text-blue-400"
                                            >
                                                <Plus className="h-4 w-4 mr-1.5" />
                                                Add Topic
                                            </Button>
                                        </div>
                                        <p className="text-sm text-slate-500">
                                            Manually add critical topics you want to prioritize. AI can also extract these from your syllabus text.
                                        </p>

                                        <div className="space-y-3">
                                            <AnimatePresence>
                                                {topics.map((topic, index) => (
                                                    <motion.div
                                                        key={index}
                                                        initial={{ opacity: 0, y: 10 }}
                                                        animate={{ opacity: 1, y: 0 }}
                                                        exit={{ opacity: 0, scale: 0.95 }}
                                                        className="flex gap-2"
                                                    >
                                                        <Input
                                                            placeholder={`Focus Topic (e.g., Quantum Mechanics)`}
                                                            value={topic}
                                                            onChange={(e) => handleTopicChange(index, e.target.value)}
                                                            className="h-12 bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 rounded-xl"
                                                        />
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => handleRemoveTopic(index)}
                                                            className="h-12 w-12 rounded-xl text-slate-400 hover:text-red-500"
                                                        >
                                                            <X className="h-5 w-5" />
                                                        </Button>
                                                    </motion.div>
                                                ))}
                                            </AnimatePresence>

                                            {topics.length === 0 && (
                                                <div className="py-12 flex flex-col items-center justify-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50/50 dark:bg-slate-900/20">
                                                    <div className="h-12 w-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                                                        <Plus className="h-6 w-6 text-slate-400" />
                                                    </div>
                                                    <p className="text-sm font-medium text-slate-500 mb-4 text-center px-6">
                                                        No specific topics added yet.<br />Analysis will use syllabus text if provided.
                                                    </p>
                                                    <Button
                                                        variant="secondary"
                                                        size="sm"
                                                        onClick={handleAddTopic}
                                                        className="rounded-full h-10 px-6"
                                                    >
                                                        Add First Topic
                                                    </Button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Step 4: Marking Scheme */}
                            {step === 4 && (
                                <div className="space-y-8">
                                    <div className="grid grid-cols-2 gap-6">
                                        <div className="space-y-3">
                                            <Label htmlFor="totalMarks" className="font-semibold text-sm">Total Marks</Label>
                                            <div className="relative">
                                                <Input
                                                    id="totalMarks"
                                                    type="number"
                                                    placeholder="100"
                                                    value={totalMarks}
                                                    onChange={(e) => setTotalMarks(e.target.value)}
                                                    className="h-14 pl-4 text-lg bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 rounded-xl"
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-3">
                                            <Label htmlFor="timeLimit" className="font-semibold text-sm">Total Duration (mins)</Label>
                                            <div className="relative">
                                                <Input
                                                    id="timeLimit"
                                                    type="number"
                                                    placeholder="180"
                                                    value={timeLimit}
                                                    onChange={(e) => setTimeLimit(e.target.value)}
                                                    className="h-14 pl-4 text-lg bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 rounded-xl"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-5 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-5">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <Label htmlFor="negativeMarking" className="font-semibold cursor-pointer text-base">Negative Marking</Label>
                                                <p className="text-xs text-slate-500">Enable if the exam penalizes wrong answers</p>
                                            </div>
                                            <button
                                                onClick={() => setNegativeMarking(!negativeMarking)}
                                                className={cn(
                                                    "w-14 h-8 rounded-full transition-all duration-300 relative",
                                                    negativeMarking ? "bg-blue-600" : "bg-slate-200 dark:bg-slate-700"
                                                )}
                                            >
                                                <motion.div
                                                    className="absolute top-1 left-1 bg-white h-6 w-6 rounded-full shadow-sm"
                                                    animate={{ x: negativeMarking ? 24 : 0 }}
                                                />
                                            </button>
                                        </div>

                                        <AnimatePresence>
                                            {negativeMarking && (
                                                <motion.div
                                                    initial={{ height: 0, opacity: 0 }}
                                                    animate={{ height: 'auto', opacity: 1 }}
                                                    exit={{ height: 0, opacity: 0 }}
                                                    className="overflow-hidden pl-1"
                                                >
                                                    <div className="pt-2 space-y-3">
                                                        <Label htmlFor="deduction" className="text-xs font-medium text-slate-600 dark:text-slate-400">Deduction per incorrect answer</Label>
                                                        <div className="flex items-center gap-3">
                                                            <Input
                                                                id="deduction"
                                                                type="number"
                                                                step="0.25"
                                                                placeholder="0.25"
                                                                value={deduction}
                                                                onChange={(e) => setDeduction(e.target.value)}
                                                                className="h-12 w-32 text-center text-lg font-bold bg-white dark:bg-slate-800 rounded-xl"
                                                            />
                                                            <span className="text-sm font-semibold text-slate-400">marks / answer</span>
                                                        </div>
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>

                                    <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-6 rounded-2xl shadow-lg shadow-blue-500/20 text-white relative overflow-hidden">
                                        {/* Background Decoration */}
                                        <div className="absolute -right-4 -bottom-4 h-24 w-24 bg-white/10 rounded-full blur-2xl" />

                                        <div className="flex gap-4 items-center">
                                            <div className="h-12 w-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0">
                                                <CheckCircle2 className="h-7 w-7 text-white" />
                                            </div>
                                            <div>
                                                <h4 className="text-lg font-bold mb-1">Architecture Ready</h4>
                                                <p className="text-sm text-blue-50/80 leading-snug">
                                                    We've prepped your forensic containers. Create the exam Truth to start analysis.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Error Display */}
                            <AnimatePresence>
                                {error && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.95 }}
                                        className="bg-red-50 dark:bg-red-950/50 p-4 rounded-xl flex gap-3 border border-red-100 dark:border-red-900"
                                    >
                                        <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                                        <p className="text-sm font-medium text-red-700 dark:text-red-300">{error}</p>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    </AnimatePresence>
                </div>

                <div className={cn(
                    "px-6 py-6 border-t border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between gap-4",
                    isMobile && "pb-10 pt-4"
                )}>
                    {step > 1 ? (
                        <Button
                            variant="outline"
                            onClick={handleBack}
                            disabled={loading}
                            className="h-12 px-6 rounded-xl border-slate-200 dark:border-slate-800 font-bold"
                        >
                            <ChevronLeft className="h-4 w-4 mr-2" />
                            Back
                        </Button>
                    ) : (
                        <Button
                            variant="ghost"
                            onClick={() => onOpenChange(false)}
                            disabled={loading}
                            className="h-12 px-6 rounded-xl text-slate-500 font-bold"
                        >
                            Cancel
                        </Button>
                    )}

                    <div className="flex gap-3 items-center">
                        {step < totalSteps ? (
                            <Button
                                onClick={handleNext}
                                disabled={loading}
                                className="h-12 min-w-[120px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-lg shadow-blue-500/25"
                            >
                                Next Step
                                <ChevronRight className="h-4 w-4 ml-2" />
                            </Button>
                        ) : (
                            <Button
                                onClick={handleSubmit}
                                disabled={loading}
                                className="h-12 min-w-[140px] rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold shadow-lg shadow-green-500/25"
                            >
                                {loading ? (
                                    <>
                                        <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                                        Creating...
                                    </>
                                ) : (
                                    <>
                                        Create Exam
                                        <Plus className="h-4 w-4 ml-2" />
                                    </>
                                )}
                            </Button>
                        )}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
