// Exam Corner Store
// Manages exam truth, validation, and state

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
    ExamTruth,
    ExamState,
    CustomExamInput,
    ExamValidationResult,
    ExamSubject,
    ExamTopic,
    ExamAnalysisReport,
    StudentInput,
    MasterCoachingPlan,
    DailyExecutionView,
    PredefinedExamConfig
} from '@/types/examTypes';
import type { ForensicDrillMeta } from '@/lib/scraping-transformers';
import { getPredefinedExam } from '@/lib/predefined-exams';
import { performForensicAnalysis } from '@/lib/examForensics';
import { deepFreeze } from '@/lib/deepFreeze';
import { validateEntryGate, generateMasterCoachingPlan } from '@/lib/masterCoachingPlan';
import { validateExecutionGate, generateDailyExecutionView } from '@/lib/dailyExecutionEngine';
import {
    updateMemorySignal as updateMemory,
    initializeConceptMemory,
    performDailyMemoryScan,
    syncSyllabusFromAnalysis,
    initializeMemoryFromSyllabus
} from '@/lib/retentionEngine';

// Helper function to find concept name from ID
function findConceptName(conceptId: string, exam: ExamTruth): string {
    for (const subject of exam.syllabus.subjects) {
        const topic = subject.topics.find(t => t.id === conceptId);
        if (topic) {
            return topic.name;
        }
    }
    return 'Unknown Concept';
}

function toDate(value: unknown): Date | undefined {
    if (!value) return undefined;
    if (value instanceof Date) return value;
    const parsed = new Date(value as string | number);
    return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

function rehydrateExam(exam: any): ExamTruth {
    return {
        ...exam,
        examDate: toDate(exam.examDate) || new Date(),
        createdAt: toDate(exam.createdAt) || new Date(),
        lastModified: toDate(exam.lastModified) || new Date(),
        importMetadata: exam.importMetadata ? {
            ...exam.importMetadata,
            importedAt: toDate(exam.importMetadata.importedAt)
        } : undefined,
        analysisReport: exam.analysisReport ? {
            ...exam.analysisReport,
            generatedAt: toDate(exam.analysisReport.generatedAt) || new Date(),
            analysisState: {
                ...exam.analysisReport.analysisState,
                reviewedAt: toDate(exam.analysisReport.analysisState?.reviewedAt)
            }
        } : undefined,
        coachingPlan: exam.coachingPlan ? {
            ...exam.coachingPlan,
            generatedAt: toDate(exam.coachingPlan.generatedAt) || new Date(),
            examSummary: {
                ...exam.coachingPlan.examSummary,
                examDate: toDate(exam.coachingPlan.examSummary?.examDate) || new Date()
            },
            phases: (exam.coachingPlan.phases || []).map((phase: any) => ({
                ...phase,
                startDate: toDate(phase.startDate) || new Date(),
                endDate: toDate(phase.endDate) || new Date()
            })),
            planState: {
                ...exam.coachingPlan.planState,
                confirmedAt: toDate(exam.coachingPlan.planState?.confirmedAt)
            }
        } : undefined,
        executionState: exam.executionState ? {
            ...exam.executionState,
            pausedAt: toDate(exam.executionState.pausedAt),
            signals: (exam.executionState.signals || []).map((signal: any) => ({
                ...signal,
                date: toDate(signal.date) || new Date()
            }))
        } : undefined,
        memoryStore: exam.memoryStore ? {
            ...exam.memoryStore,
            lastScanAt: toDate(exam.memoryStore.lastScanAt),
            concepts: (exam.memoryStore.concepts || []).map((concept: any) => ({
                ...concept,
                lastSeenAt: toDate(concept.lastSeenAt) || new Date()
            }))
        } : undefined,
        finalModeState: exam.finalModeState ? {
            ...exam.finalModeState,
            activatedAt: toDate(exam.finalModeState.activatedAt),
            mockTests: (exam.finalModeState.mockTests || []).map((mock: any) => ({
                ...mock,
                date: toDate(mock.date) || new Date()
            })),
            readinessSignals: exam.finalModeState.readinessSignals?.lastMockTest ? {
                ...exam.finalModeState.readinessSignals,
                lastMockTest: {
                    ...exam.finalModeState.readinessSignals.lastMockTest,
                    date: toDate(exam.finalModeState.readinessSignals.lastMockTest.date) || new Date()
                }
            } : exam.finalModeState.readinessSignals
        } : undefined
    };
}

function rehydrateReport(report: any): ExamAnalysisReport {
    return {
        ...report,
        generatedAt: toDate(report.generatedAt) || new Date(),
        analysisState: {
            ...report.analysisState,
            reviewedAt: toDate(report.analysisState?.reviewedAt)
        }
    };
}

function rehydratePlan(plan: any): MasterCoachingPlan {
    return {
        ...plan,
        generatedAt: toDate(plan.generatedAt) || new Date(),
        examSummary: {
            ...plan.examSummary,
            examDate: toDate(plan.examSummary?.examDate) || new Date()
        },
        phases: (plan.phases || []).map((phase: any) => ({
            ...phase,
            startDate: toDate(phase.startDate) || new Date(),
            endDate: toDate(phase.endDate) || new Date()
        })),
        planState: {
            ...plan.planState,
            confirmedAt: toDate(plan.planState?.confirmedAt)
        }
    };
}

export function rehydrateExamCornerPersistedState(persisted: any) {
    if (!persisted) return persisted;
    return {
        ...persisted,
        exams: (persisted.exams || []).map(rehydrateExam),
        pendingReports: Object.fromEntries(
            Object.entries(persisted.pendingReports || {}).map(([id, report]) => [id, rehydrateReport(report)])
        ),
        pendingPlans: Object.fromEntries(
            Object.entries(persisted.pendingPlans || {}).map(([id, plan]) => [id, rehydratePlan(plan)])
        ),
        bookmarkedExams: persisted.bookmarkedExams || []
    };
}

export const useExamStore = create<ExamState>()(
    persist(
        (set, get) => ({
            exams: [],
            activeExamId: null,

            // STEP 2A: Pending analysis reports (not yet confirmed)
            pendingReports: {},

            // STEP 3: Pending coaching plans (not yet confirmed)
            pendingPlans: {},

            // Community Exams: Bookmarked exam IDs
            bookmarkedExams: [],

            // Create custom exam from user input
            createCustomExam: async (input: CustomExamInput): Promise<string> => {
                const examId = `exam-${Date.now()}`;

                // Parse subjects and topics from input
                const subjects: ExamSubject[] = input.subjects.map((subjectName, index) => ({
                    id: `subject-${examId}-${index}`,
                    name: subjectName,
                    topics: [],
                    weightage: undefined
                }));

                // If topics provided, distribute them across subjects
                if (input.topics && input.topics.length > 0) {
                    const topicsPerSubject = Math.ceil(input.topics.length / subjects.length);

                    input.topics.forEach((topicName, index) => {
                        const subjectIndex = Math.floor(index / topicsPerSubject);
                        const subject = subjects[subjectIndex];

                        if (subject) {
                            const topic: ExamTopic = {
                                id: `topic-${examId}-${index}`,
                                subjectId: subject.id,
                                name: topicName,
                                subtopics: [],
                                priority: 'medium'
                            };
                            subject.topics.push(topic);
                        }
                    });
                }

                // Create exam truth (custom exams have full permissions)
                const examTruth: ExamTruth = {
                    id: examId,
                    type: 'custom',
                    name: input.name,
                    examDate: input.examDate,
                    createdAt: new Date(),
                    syllabus: {
                        subjects,
                        totalTopics: input.topics?.length || 0,
                        totalSubtopics: 0
                    },
                    syllabusText: input.syllabusText, // Store syllabus text for AI analysis
                    markingScheme: {
                        totalMarks: input.markingScheme?.totalMarks || 100,
                        sections: input.markingScheme?.sections || [],
                        negativeMarking: input.markingScheme?.negativeMarking,
                        passingMarks: input.markingScheme?.passingMarks,
                        timeLimit: input.markingScheme?.timeLimit
                    },
                    modelPapers: [],
                    isConfirmed: false,
                    lastModified: new Date(),
                    source: 'user-input',
                    // Custom exams have full permissions
                    permissions: {
                        canEdit: true,
                        canDelete: true,
                        canAnalyze: true
                    }
                };

                set((state) => ({
                    exams: [...state.exams, examTruth],
                    activeExamId: examId
                }));

                return examId;
            },

            // Update exam truth (with permission check)
            updateExamTruth: (examId: string, updates: Partial<ExamTruth>) => {
                const exam = get().getExam(examId);

                // STEP 1: Permission enforcement
                // Allow analysis updates if canAnalyze is true, even if canEdit is false
                const isAnalysisUpdate = 'analysis' in updates && Object.keys(updates).length === 1;
                const canUpdate = exam?.permissions?.canEdit !== false ||
                    (isAnalysisUpdate && exam?.permissions?.canAnalyze === true);

                if (!canUpdate) {
                    console.error('Cannot modify predefined exam:', examId);
                    throw new Error('Cannot modify predefined exam. This exam is locked.');
                }

                set((state) => ({
                    exams: state.exams.map((exam) =>
                        exam.id === examId
                            ? { ...exam, ...updates, lastModified: new Date() }
                            : exam
                    )
                }));
            },

            // Confirm exam truth (user approval)
            confirmExamTruth: (examId: string) => {
                set((state) => ({
                    exams: state.exams.map((exam) =>
                        exam.id === examId
                            ? { ...exam, isConfirmed: true, lastModified: new Date() }
                            : exam
                    )
                }));
            },

            // Reset analysis (for predefined exams to re-analyze)
            resetAnalysis: (examId: string) => {
                set((state) => ({
                    exams: state.exams.map((exam) =>
                        exam.id === examId
                            ? {
                                ...exam,
                                analysis: undefined,
                                analysisReport: undefined,
                                coachingPlan: undefined,
                                memoryStore: undefined,
                                lastModified: new Date()
                            }
                            : exam
                    ),
                    pendingReports: Object.fromEntries(
                        Object.entries(state.pendingReports).filter(([id]) => id !== examId)
                    ),
                    pendingPlans: Object.fromEntries(
                        Object.entries(state.pendingPlans).filter(([id]) => id !== examId)
                    )
                }));
            },

            // Delete exam (with permission check)
            deleteExam: (examId: string) => {
                const exam = get().getExam(examId);

                // STEP 1: Permission enforcement
                if (exam?.permissions?.canDelete === false) {
                    console.error('Cannot delete predefined exam:', examId);
                    throw new Error('Cannot delete predefined exam. This exam is locked.');
                }

                set((state) => ({
                    exams: state.exams.filter((exam) => exam.id !== examId),
                    activeExamId: state.activeExamId === examId ? null : state.activeExamId
                }));
            },

            // STEP 1: Load predefined exam into user's exam list
            loadPredefinedExam: (examId: string) => {
                const predefinedConfig = getPredefinedExam(examId);

                if (!predefinedConfig) {
                    throw new Error(`Predefined exam not found: ${examId}`);
                }

                // Check if already loaded
                const existing = get().exams.find(e => e.id === examId);
                if (existing) {
                    console.log('Predefined exam already loaded, updating definition:', examId);

                    // Force update the definition to match latest code (sync syllabus/rules)
                    const updatedExam: ExamTruth = {
                        ...existing,
                        // Update core structural fields from fresh config
                        name: predefinedConfig.name,
                        examDate: predefinedConfig.examDate || existing.examDate, // Prefer fresh date if available
                        syllabus: {
                            subjects: predefinedConfig.subjects,
                            totalTopics: predefinedConfig.subjects.reduce((sum, s) => sum + s.topics.length, 0),
                            totalSubtopics: 0
                        },
                        markingScheme: predefinedConfig.markingScheme,
                        permissions: predefinedConfig.permissions,
                        version: predefinedConfig.version,
                        conductingBody: predefinedConfig.conductingBody,
                        mode: predefinedConfig.mode,
                        durationMinutes: predefinedConfig.durationMinutes,
                        questionRule: predefinedConfig.questionRule,
                        // Preserve user state (analysis, plans, etc.)
                        analysis: existing.analysis,
                        analysisReport: existing.analysisReport,
                        coachingPlan: existing.coachingPlan,
                        executionState: existing.executionState
                    };

                    set((state) => ({
                        exams: state.exams.map(e => e.id === examId ? updatedExam : e),
                        activeExamId: examId
                    }));
                    return examId;
                }

                // Convert PredefinedExamConfig to ExamTruth
                const examTruth: ExamTruth = {
                    id: predefinedConfig.id,
                    type: 'predefined',
                    name: predefinedConfig.name,
                    examDate: predefinedConfig.examDate || new Date(predefinedConfig.year, 0, 1), // Default to Jan 1st of exam year
                    createdAt: predefinedConfig.createdAt,
                    syllabus: {
                        subjects: predefinedConfig.subjects,
                        totalTopics: predefinedConfig.subjects.reduce((sum, s) => sum + s.topics.length, 0),
                        totalSubtopics: 0
                    },
                    markingScheme: predefinedConfig.markingScheme,
                    modelPapers: [],
                    isConfirmed: true, // Predefined exams are pre-confirmed
                    lastModified: predefinedConfig.createdAt,
                    source: 'predefined',

                    // STEP 1: Copy locked permissions
                    permissions: predefinedConfig.permissions,
                    version: predefinedConfig.version,
                    conductingBody: predefinedConfig.conductingBody,
                    mode: predefinedConfig.mode,
                    durationMinutes: predefinedConfig.durationMinutes,
                    questionRule: predefinedConfig.questionRule
                };

                set((state) => ({
                    exams: [...state.exams, examTruth],
                    activeExamId: examId
                }));

                return examId;
            },

            // Create exam from imported config (for URL scraping and trusted external sources)
            createImportedExam: (config: PredefinedExamConfig, drillMeta?: ForensicDrillMeta): string => {
                const examId = config.id || `exam-${Date.now()}`;

                // Check if already exists
                const existing = get().exams.find(e => e.id === examId);
                if (existing) {
                    console.log('Exam already exists:', examId);
                    set({ activeExamId: examId });
                    return examId;
                }

                const subjects = config.subjects || [];

                // Convert config to ExamTruth
                const examTruth: ExamTruth = {
                    id: examId,
                    type: 'custom',
                    name: config.name,
                    examDate: config.examDate || new Date(config.year, 0, 1),
                    createdAt: config.createdAt || new Date(),
                    syllabus: {
                        subjects,
                        totalTopics: subjects.reduce((sum, s) => sum + (s.topics?.length || 0), 0),
                        totalSubtopics: subjects.reduce(
                            (sum, s) => sum + s.topics.reduce((topicSum, t) => topicSum + (t.subtopics?.length || 0), 0),
                            0
                        )
                    },
                    markingScheme: config.markingScheme,
                    syllabusText: drillMeta?.syllabusText,
                    modelPapers: [],
                    isConfirmed: true,
                    lastModified: new Date(),
                    source: 'web-import',
                    permissions: {
                        ...config.permissions,
                        canEdit: true,
                        canDelete: true,
                        canAnalyze: true
                    },
                    version: config.version || 'v1',
                    conductingBody: config.conductingBody,
                    mode: config.mode || 'computer-based',
                    durationMinutes: config.durationMinutes || 180,
                    questionRule: config.questionRule || {
                        totalQuestionsShown: 100,
                        questionsToAttempt: 100,
                        isOptional: false
                    },
                    importMetadata: drillMeta ? {
                        syllabusUrl: drillMeta.syllabusUrl,
                        sourceUrls: drillMeta.syllabusUrl ? [drillMeta.syllabusUrl] : [],
                        importantDates: drillMeta.importantDates,
                        analysisReadiness: drillMeta.analysisReadiness,
                        failedDownloads: drillMeta.failedDownloads,
                        downloadedFileNames: drillMeta.downloadedFiles.map(file => file.name),
                        importedAt: new Date()
                    } : undefined
                };

                set((state) => ({
                    exams: [...state.exams, examTruth],
                    activeExamId: examId
                }));

                return examId;
            },

            // Set active exam
            setActiveExam: (examId: string) => {
                set({ activeExamId: examId });
            },

            // Get exam by ID
            getExam: (examId: string) => {
                return get().exams.find((exam) => exam.id === examId);
            },

            // Get active exam
            getActiveExam: () => {
                const { activeExamId, exams } = get();
                if (!activeExamId) return undefined;
                return exams.find((exam) => exam.id === activeExamId);
            },

            // Validate exam completeness
            validateExam: (examId: string): ExamValidationResult => {
                const exam = get().getExam(examId);

                if (!exam) {
                    return {
                        isValid: false,
                        errors: ['Exam not found'],
                        warnings: [],
                        suggestions: [],
                        completeness: 0
                    };
                }

                const errors: string[] = [];
                const warnings: string[] = [];
                const suggestions: string[] = [];

                // Required fields
                if (!exam.name) errors.push('Exam name is required');
                if (!exam.examDate) errors.push('Exam date is required');
                if (exam.syllabus.subjects.length === 0) {
                    errors.push('At least one subject is required');
                }

                // Warnings
                if (exam.syllabus.totalTopics === 0) {
                    warnings.push('No topics defined - AI analysis will be limited');
                }
                if (!exam.markingScheme.totalMarks) {
                    warnings.push('Total marks not specified');
                }
                if (exam.modelPapers.length === 0) {
                    warnings.push('No model papers provided - pattern analysis unavailable');
                }

                if (!exam.memoryStore || exam.memoryStore.concepts.length === 0) {
                    warnings.push('Memory tracking not initialized - required for Step 4');
                }

                // Suggestions
                if (exam.syllabus.subjects.length > 0 && exam.syllabus.totalTopics === 0) {
                    suggestions.push('Add topics for each subject to enable better planning');
                }
                if (!exam.markingScheme.negativeMarking) {
                    suggestions.push('Specify negative marking scheme if applicable');
                }

                // Calculate completeness
                let completeness = 0;
                if (exam.name) completeness += 20;
                if (exam.examDate) completeness += 20;
                if (exam.syllabus.subjects.length > 0) completeness += 20;
                if (exam.syllabus.totalTopics > 0) completeness += 20;
                if (exam.markingScheme.totalMarks) completeness += 10;
                if (exam.modelPapers.length > 0) completeness += 10;

                return {
                    isValid: errors.length === 0,
                    errors,
                    warnings,
                    suggestions,
                    completeness
                };
            },

            // Get numeric progress step (1-6)
            getExamProgress: (examId: string): number => {
                const exam = get().getExam(examId);
                if (!exam) return 1;

                // Step 1: Basic Setup (Default)
                if (!exam.isConfirmed) return 1;

                // Step 2: Analysis
                // If we have an analysis report (confirmed) -> Step 3 is next
                // If we don't -> Step 2 is next
                if (!exam.analysisReport) return 2;

                // Step 3: Coaching Plan
                // If we have a coaching plan (confirmed) AND memory store -> Step 4 is next
                // If we don't -> Step 3 is next
                if (!exam.coachingPlan || !exam.memoryStore) return 3;

                // Step 4: Execution Dashboard
                return 4;
            },

            getWorkflowStatus: (examId: string) => {
                const exam = get().getExam(examId);
                if (!exam) return 'blocked';
                if (!exam.isConfirmed) return 'setup';
                if (!exam.analysisReport) return 'analysis';
                if (!exam.coachingPlan || exam.coachingPlan.planState.userDecision !== 'accepted') return 'plan';
                if (validateExecutionGate(exam).allowed) return 'daily';
                return 'blocked';
            },

            // ================================================================
            // STEP 2A: FORENSIC ANALYSIS ACTIONS (Store → UI → AI order)
            // ================================================================

            // Generate analysis report (does NOT auto-save)
            generateAnalysisReport: async (
                examId: string,
                syllabusText?: string,
                modelPaperFiles?: File[]
            ): Promise<ExamAnalysisReport> => {
                const exam = get().getExam(examId);
                if (!exam) {
                    throw new Error('Exam not found');
                }

                // Perform forensic analysis
                const report = await performForensicAnalysis(exam, syllabusText, modelPaperFiles);

                // Store in pending (NOT in ExamTruth.analysis)
                set((state) => ({
                    pendingReports: {
                        ...state.pendingReports,
                        [examId]: report
                    }
                }));

                return report;
            },

            // Confirm analysis report (deep freeze + acknowledge)
            confirmAnalysisReport: (examId: string) => {
                const report = get().pendingReports[examId];
                if (!report) {
                    throw new Error('No pending report for this exam');
                }

                const exam = get().getExam(examId);
                if (!exam) {
                    throw new Error('Exam not found');
                }

                // ISSUE 4 FIX: Deep freeze before persistence
                const frozenReport = deepFreeze({
                    ...report,
                    analysisState: {
                        reviewed: true,
                        userDecision: 'confirm' as const,
                        reviewedAt: new Date()
                    }
                });

                // Sync syllabus from analysis extraction
                const syncedExam = syncSyllabusFromAnalysis({
                    ...exam,
                    analysisReport: frozenReport
                });

                // Initialize memory store from the new syllabus
                const memoryStore = initializeMemoryFromSyllabus(syncedExam);

                // NOW update ExamTruth.analysisReport (FIX: persistent storage)
                set((state) => ({
                    exams: state.exams.map(e =>
                        e.id === examId
                            ? { ...syncedExam, memoryStore }
                            : e
                    ),
                    pendingReports: Object.fromEntries(
                        Object.entries(state.pendingReports).filter(([id]) => id !== examId)
                    )
                }));

                console.log('Analysis confirmed and frozen:', examId);
                // ❌ DO NOT load Step 3 here
                // ❌ DO NOT infer "accepted syllabus"
                // ❌ DO NOT trigger planning
            },

            // Reject analysis report (delete + clear memory)
            rejectAnalysisReport: (examId: string) => {
                const report = get().pendingReports[examId];
                if (!report) {
                    throw new Error('No pending report for this exam');
                }

                // Mark as rejected
                const rejectedReport = {
                    ...report,
                    analysisState: {
                        reviewed: true,
                        userDecision: 'reject' as const,
                        reviewedAt: new Date()
                    }
                };

                // Clear from pending
                set((state) => {
                    const { [examId]: _, ...rest } = state.pendingReports;
                    return { pendingReports: rest };
                });

                console.log('Analysis rejected and cleared:', examId);
                // User can regenerate with different inputs
            },

            // Get pending report
            getPendingReport: (examId: string): ExamAnalysisReport | undefined => {
                return get().pendingReports[examId];
            },

            // ========================================================================
            // STEP 3: MASTER COACHING PLAN ACTIONS
            // ========================================================================

            // Generate coaching plan (entry gate validation + plan generation)
            generateCoachingPlan: async (examId: string, studentInput: StudentInput): Promise<MasterCoachingPlan> => {
                const exam = get().getExam(examId);
                if (!exam) {
                    throw new Error('Exam not found');
                }

                // Get confirmed analysis report OR fallback to legacy
                const effectiveReport = exam.analysisReport || (exam.analysis ? {
                    analysisState: { userDecision: 'confirm', reviewed: true },
                    readonly: true,
                    confidence: { overall: 1, sectionConfidence: {} }, // SAFE DEFAULT
                    limits: { evidenceConflicts: [], missingData: [] }, // SAFE DEFAULT
                    ...exam.analysis
                } as any : undefined);

                // Entry gate validation (uses effective report)
                const gateResult = validateEntryGate(exam, effectiveReport);
                if (!gateResult.allowed) {
                    throw new Error(gateResult.reason || 'Cannot generate coaching plan');
                }

                // Generate plan
                const plan = await generateMasterCoachingPlan(exam, effectiveReport!, studentInput);

                // Store in pending plans (NOT in ExamTruth yet)
                set((state) => ({
                    pendingPlans: {
                        ...state.pendingPlans,
                        [examId]: plan
                    }
                }));

                return plan;
            },

            // Confirm coaching plan (FIX 5: with confirmation reason)
            confirmCoachingPlan: (examId: string, confirmationReason: string): void => {
                const plan = get().pendingPlans[examId];
                if (!plan) {
                    throw new Error('No pending plan found for this exam');
                }

                // Update plan state with confirmation
                const confirmedPlan: MasterCoachingPlan = {
                    ...plan,
                    planState: {
                        reviewed: true,
                        userDecision: 'accepted',
                        confirmedAt: new Date(),
                        confirmationReason // FIX 5: Record why accepted
                    },
                    readonly: true
                };

                // Deep freeze the plan
                const frozenPlan = deepFreeze(confirmedPlan) as MasterCoachingPlan;

                // Store in exam truth
                set((state) => ({
                    exams: state.exams.map(exam =>
                        exam.id === examId
                            ? { ...exam, coachingPlan: frozenPlan }
                            : exam
                    ),
                    // Remove from pending
                    pendingPlans: Object.fromEntries(
                        Object.entries(state.pendingPlans).filter(([id]) => id !== examId)
                    )
                }));
            },

            // Adjust coaching plan (regenerate from scratch - no partial reuse)
            adjustCoachingPlan: async (examId: string, newInput: StudentInput): Promise<MasterCoachingPlan> => {
                // Clear existing pending plan
                set((state) => ({
                    pendingPlans: Object.fromEntries(
                        Object.entries(state.pendingPlans).filter(([id]) => id !== examId)
                    )
                }));

                // Regenerate completely
                return get().generateCoachingPlan(examId, newInput);
            },

            // Cancel coaching plan (clear from pending, no save)
            cancelCoachingPlan: (examId: string): void => {
                set((state) => ({
                    pendingPlans: Object.fromEntries(
                        Object.entries(state.pendingPlans).filter(([id]) => id !== examId)
                    )
                }));
            },

            // Get pending plan
            getPendingPlan: (examId: string): MasterCoachingPlan | undefined => {
                return get().pendingPlans[examId];
            },

            // ========================================================================
            // STEP 4: DAILY EXECUTION ENGINE ACTIONS
            // ========================================================================

            // Generate daily tasks (VIEW only - not stored)
            generateDailyTasks: (examId: string): DailyExecutionView | null => {
                const exam = get().getExam(examId);
                if (!exam) {
                    return null;
                }

                // Entry gate validation
                const gateResult = validateExecutionGate(exam);
                if (!gateResult.allowed) {
                    console.log('Daily tasks blocked:', gateResult.reason);
                    return null;
                }

                // Generate today's tasks (ephemeral)
                return generateDailyExecutionView(exam);
            },

            // Record task completion (signal only)
            recordTaskCompletion: (examId: string, taskId: string, timeSpent: number): void => {
                const exam = get().getExam(examId);
                if (!exam) return;

                const today = new Date();
                today.setHours(0, 0, 0, 0);

                // Initialize execution state if needed
                if (!exam.executionState) {
                    exam.executionState = {
                        signals: [],
                        isPaused: false
                    };
                }

                // Find or create today's signal
                let todaySignal = exam.executionState.signals.find(s => {
                    const signalDate = new Date(s.date);
                    signalDate.setHours(0, 0, 0, 0);
                    return signalDate.getTime() === today.getTime();
                });

                if (!todaySignal) {
                    todaySignal = {
                        date: today,
                        timeSpent: 0,
                        tasksCompleted: 0,
                        tasksTotal: 0
                    };
                    exam.executionState.signals.push(todaySignal);
                }

                // Update signal
                todaySignal.timeSpent += timeSpent;
                todaySignal.tasksCompleted += 1;

                // Keep only last 7 days
                exam.executionState.signals = exam.executionState.signals
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .slice(0, 7);

                // Update exam
                set((state) => ({
                    exams: state.exams.map(e =>
                        e.id === examId ? { ...e, executionState: exam.executionState } : e
                    )
                }));
            },

            // Record fatigue signal
            recordFatigueSignal: (examId: string, level: 'low' | 'medium' | 'high'): void => {
                const exam = get().getExam(examId);
                if (!exam) return;

                const today = new Date();
                today.setHours(0, 0, 0, 0);

                // Initialize execution state if needed
                if (!exam.executionState) {
                    exam.executionState = {
                        signals: [],
                        isPaused: false
                    };
                }

                // Find or create today's signal
                let todaySignal = exam.executionState.signals.find(s => {
                    const signalDate = new Date(s.date);
                    signalDate.setHours(0, 0, 0, 0);
                    return signalDate.getTime() === today.getTime();
                });

                if (!todaySignal) {
                    todaySignal = {
                        date: today,
                        timeSpent: 0,
                        tasksCompleted: 0,
                        tasksTotal: 0
                    };
                    exam.executionState.signals.push(todaySignal);
                }

                // Update fatigue level
                todaySignal.fatigueLevel = level;

                // Update exam
                set((state) => ({
                    exams: state.exams.map(e =>
                        e.id === examId ? { ...e, executionState: exam.executionState } : e
                    )
                }));
            },

            // ========================================================================
            // STEP 5: RETENTION & REVISION LOOP ACTIONS
            // ========================================================================

            // Update memory signal (silent, called after interactions)
            updateMemorySignal: (examId: string, conceptId: string, wasSuccessful: boolean): void => {
                const exam = get().getExam(examId);
                if (!exam) return;

                // Initialize memory store if needed
                if (!exam.memoryStore) {
                    exam.memoryStore = {
                        concepts: []
                    };
                }

                // Find or create concept memory
                let conceptMemory = exam.memoryStore.concepts.find(c => c.conceptId === conceptId);

                if (!conceptMemory) {
                    // First exposure - initialize
                    const conceptName = findConceptName(conceptId, exam);
                    conceptMemory = initializeConceptMemory(conceptId, conceptName);
                    exam.memoryStore.concepts.push(conceptMemory);
                } else {
                    // Update existing memory
                    const updatedMemory = updateMemory(conceptMemory, wasSuccessful);
                    const index = exam.memoryStore.concepts.findIndex(c => c.conceptId === conceptId);
                    exam.memoryStore.concepts[index] = updatedMemory;
                }

                // Update exam
                set((state) => ({
                    exams: state.exams.map(e =>
                        e.id === examId ? { ...e, memoryStore: exam.memoryStore } : e
                    )
                }));
            },

            // Get resurfacing candidates (internal only, returns concept IDs)
            getResurfacingCandidates: (examId: string): string[] => {
                const exam = get().getExam(examId);
                if (!exam) return [];

                // Perform daily memory scan
                const candidates = performDailyMemoryScan(exam);

                // Return concept IDs only (internal use)
                return candidates.map(c => c.concept.conceptId);
            },

            // ========================================================================
            // COMMUNITY EXAMS: Bookmark Management
            // ========================================================================

            // Bookmark a community exam
            bookmarkExam: (examId: string) => {
                set((state) => ({
                    bookmarkedExams: state.bookmarkedExams?.includes(examId)
                        ? state.bookmarkedExams
                        : [...(state.bookmarkedExams || []), examId]
                }));
            },

            // Remove bookmark
            unbookmarkExam: (examId: string) => {
                set((state) => ({
                    bookmarkedExams: state.bookmarkedExams?.filter(id => id !== examId) || []
                }));
            },

            // Toggle bookmark
            toggleBookmark: (examId: string) => {
                const state = get();
                if (state.bookmarkedExams?.includes(examId)) {
                    state.unbookmarkExam(examId);
                } else {
                    state.bookmarkExam(examId);
                }
            },

            // Check if exam is bookmarked
            isBookmarked: (examId: string): boolean => {
                return get().bookmarkedExams?.includes(examId) || false;
            },

            // STEP 1: Permission check helpers
            canModifyExam: (examId: string): boolean => {
                const exam = get().getExam(examId);
                return exam?.permissions?.canEdit !== false;
            },

            isPredefinedExam: (examId: string): boolean => {
                const exam = get().getExam(examId);
                return exam?.type === 'predefined';
            }
        }),
        {
            name: 'exam-corner-storage',
            version: 2,
            migrate: (persistedState) => rehydrateExamCornerPersistedState(persistedState),
            merge: (persistedState, currentState) => ({
                ...currentState,
                ...rehydrateExamCornerPersistedState(persistedState)
            }),
            partialize: (state) => ({
                exams: state.exams,
                activeExamId: state.activeExamId,
                bookmarkedExams: state.bookmarkedExams,
                // Persist pending work so it survives refresh
                pendingReports: state.pendingReports,
                pendingPlans: state.pendingPlans
            })
        }
    )
);
