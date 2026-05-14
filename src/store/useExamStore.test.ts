import { beforeEach, describe, expect, it } from 'vitest';
import { useExamStore, rehydrateExamCornerPersistedState } from './useExamStore';
import type {
  ExamAnalysisReport,
  ExamTruth,
  EvidenceConflict,
  MasterCoachingPlan,
  StudentInput,
} from '@/types/examTypes';

const addDays = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
};

const studentInput: StudentInput = {
  availableDaysPerWeek: 6,
  dailyTimeRange: { min: 60, max: 120 },
  pacePreference: 'medium',
  stressTolerance: 'medium',
  goalFraming: 'rank-optimization',
};

function mockReport(
  examId: string,
  confidence = 0.82,
  userDecision: 'confirm' | 'reject' | undefined = 'confirm',
  evidenceConflicts: EvidenceConflict[] = []
): ExamAnalysisReport {
  return {
    examId,
    generatedAt: new Date(),
    analysisVersion: 'step-2-v1',
    analysisScope: 'forensics-only',
    observedStructure: {
      structureType: 'observed-from-text',
      authority: 'user-provided',
      subjects: [
        {
          name: 'Mathematics',
          topics: [
            { name: 'Algebra', subtopics: ['Linear equations'], sourceConfidence: 0.9 },
            { name: 'Geometry', subtopics: ['Triangles'], sourceConfidence: 0.8 },
          ],
        },
      ],
    },
    topicEvidence: [
      {
        topicName: 'Algebra',
        appearances: 4,
        papers: ['paper-1'],
        questions: ['q1', 'q2'],
        interpretationGuard: {
          isPriority: false,
          isWeightage: false,
          description: 'Counts only observed appearances. Not importance.',
        },
      },
    ],
    questionPatterns: [{ patternType: 'calculation', frequency: 3, examples: ['q1'] }],
    examSignals: {
      difficultyProfile: 'mixed',
      timePressureSignal: 'medium',
      negativeMarkingSensitivity: 'low',
    },
    topicCouplings: [],
    limits: {
      assumptions: [],
      unknowns: [],
      dataGaps: [],
      weakSignals: [],
      evidenceConflicts,
    },
    confidence: {
      overall: confidence,
      breakdown: {
        syllabusClarity: confidence,
        paperCount: confidence,
        patternConsistency: confidence,
        parsingQuality: confidence,
      },
      interpretation: {
        level: confidence >= 0.7 ? 'reasonable' : confidence >= 0.3 ? 'partial' : 'unreliable',
        description: 'Test confidence',
      },
    },
    analysisState: {
      reviewed: Boolean(userDecision),
      userDecision,
      reviewedAt: userDecision ? new Date() : undefined,
    },
    topicNormalization: {
      applied: false,
      reason: 'Normalization disabled in Step 2 to prevent semantic drift',
    },
    readonly: true,
  };
}

function mockPlan(examId: string, accepted = true): MasterCoachingPlan {
  const startDate = addDays(-1);
  const endDate = addDays(30);

  return {
    examId,
    generatedAt: new Date(),
    planVersion: 'step-3-v1',
    examSummary: {
      examName: 'Mock Exam',
      examDate: addDays(60),
      daysRemaining: 60,
      attemptsAllowed: 1,
    },
    confidenceContext: {
      analysisConfidence: 0.82,
      reliabilityLevel: 'reasonable',
      dataGaps: [],
    },
    studentInput,
    phases: [
      {
        phaseNumber: 1,
        phaseName: 'Foundation',
        intent: 'Build the base calmly',
        notFor: 'Rushing',
        focusDescription: 'Cover core concepts',
        constraints: [],
        successCriteria: ['Complete core review'],
        durationWeeks: 4,
        startDate,
        endDate,
      },
    ],
    totalWeeks: 4,
    bufferWeeks: 1,
    pacingNotes: [],
    riskNotes: [],
    expectationCalibration: ['Steady progress matters'],
    explicitNonGoals: ['No panic planning'],
    planState: {
      reviewed: accepted,
      userDecision: accepted ? 'accepted' : undefined,
      confirmedAt: accepted ? new Date() : undefined,
      confirmationReason: accepted ? 'test' : undefined,
    },
    readonly: true,
  };
}

function mockExam(overrides: Partial<ExamTruth> = {}): ExamTruth {
  const id = overrides.id || 'exam-test';

  return {
    id,
    type: 'custom',
    name: 'Mock Exam',
    examDate: addDays(60),
    createdAt: new Date(),
    syllabus: {
      subjects: [
        {
          id: 'subject-math',
          name: 'Mathematics',
          topics: [
            {
              id: 'topic-algebra',
              subjectId: 'subject-math',
              name: 'Algebra',
              subtopics: [
                {
                  id: 'sub-linear',
                  topicId: 'topic-algebra',
                  name: 'Linear equations',
                  depth: 'understand',
                },
              ],
            },
          ],
        },
      ],
      totalTopics: 1,
      totalSubtopics: 1,
    },
    markingScheme: {
      totalMarks: 100,
      sections: [
        {
          id: 'section-1',
          name: 'General',
          totalQuestions: 50,
          marksPerQuestion: 2,
          questionType: 'mcq',
        },
      ],
      timeLimit: 120,
    },
    modelPapers: [],
    isConfirmed: true,
    lastModified: new Date(),
    source: 'user-input',
    permissions: { canEdit: true, canDelete: true, canAnalyze: true },
    ...overrides,
  };
}

beforeEach(() => {
  useExamStore.setState({
    exams: [],
    activeExamId: null,
    pendingReports: {},
    pendingPlans: {},
    bookmarkedExams: [],
  });
});

describe('useExamStore Exam Corner flow', () => {
  it('runs the local create-confirm-plan-daily signal flow', async () => {
    const examId = await useExamStore.getState().createCustomExam({
      name: 'Local Mock Exam',
      examDate: addDays(60),
      subjects: ['Mathematics'],
      topics: [],
      markingScheme: {
        totalMarks: 100,
        sections: [
          {
            id: 'section-1',
            name: 'General',
            totalQuestions: 50,
            marksPerQuestion: 2,
            questionType: 'mcq',
          },
        ],
        timeLimit: 120,
      },
    });

    useExamStore.getState().confirmExamTruth(examId);
    useExamStore.setState((state) => ({
      pendingReports: { ...state.pendingReports, [examId]: mockReport(examId) },
    }));

    useExamStore.getState().confirmAnalysisReport(examId);
    expect(useExamStore.getState().getWorkflowStatus(examId)).toBe('plan');
    expect(useExamStore.getState().getExam(examId)?.memoryStore?.concepts.length).toBeGreaterThan(0);

    await useExamStore.getState().generateCoachingPlan(examId, studentInput);
    expect(useExamStore.getState().getPendingPlan(examId)).toBeTruthy();

    useExamStore.getState().confirmCoachingPlan(examId, 'test acceptance');
    expect(useExamStore.getState().getWorkflowStatus(examId)).toBe('daily');

    const dailyView = useExamStore.getState().generateDailyTasks(examId);
    expect(dailyView?.tasks.length).toBeGreaterThan(0);

    const firstTask = dailyView!.tasks[0];
    useExamStore.getState().recordTaskCompletion(examId, firstTask.id, firstTask.estimatedMinutes);
    useExamStore.getState().recordFatigueSignal(examId, 'medium');

    const signal = useExamStore.getState().getExam(examId)?.executionState?.signals[0];
    expect(signal?.tasksCompleted).toBe(1);
    expect(signal?.fatigueLevel).toBe('medium');
  });

  it('reports deterministic workflow statuses', () => {
    useExamStore.setState({
      exams: [
        mockExam({ id: 'setup', isConfirmed: false }),
        mockExam({ id: 'analysis', analysisReport: undefined }),
        mockExam({ id: 'plan', analysisReport: mockReport('plan') }),
        mockExam({ id: 'daily', analysisReport: mockReport('daily'), coachingPlan: mockPlan('daily') }),
        mockExam({
          id: 'blocked',
          analysisReport: mockReport('blocked'),
          coachingPlan: mockPlan('blocked'),
          executionState: { isPaused: true, signals: [] },
        }),
      ],
    });

    expect(useExamStore.getState().getWorkflowStatus('setup')).toBe('setup');
    expect(useExamStore.getState().getWorkflowStatus('analysis')).toBe('analysis');
    expect(useExamStore.getState().getWorkflowStatus('plan')).toBe('plan');
    expect(useExamStore.getState().getWorkflowStatus('daily')).toBe('daily');
    expect(useExamStore.getState().getWorkflowStatus('blocked')).toBe('blocked');
  });

  it('blocks plan generation for unconfirmed and low-confidence reports', async () => {
    useExamStore.setState({
      exams: [
        mockExam({ id: 'unconfirmed', analysisReport: mockReport('unconfirmed', 0.8, 'reject') }),
        mockExam({ id: 'low-confidence', analysisReport: mockReport('low-confidence', 0.2) }),
      ],
    });

    await expect(
      useExamStore.getState().generateCoachingPlan('unconfirmed', studentInput)
    ).rejects.toThrow(/not confirmed/i);

    await expect(
      useExamStore.getState().generateCoachingPlan('low-confidence', studentInput)
    ).rejects.toThrow(/confidence too low/i);
  });

  it('blocks daily execution for missing plan, paused prep, exam day, and post exam', () => {
    useExamStore.setState({
      exams: [
        mockExam({ id: 'missing-plan', analysisReport: mockReport('missing-plan') }),
        mockExam({
          id: 'paused',
          analysisReport: mockReport('paused'),
          coachingPlan: mockPlan('paused'),
          executionState: { isPaused: true, signals: [] },
        }),
        mockExam({
          id: 'exam-day',
          examDate: new Date(),
          analysisReport: mockReport('exam-day'),
          coachingPlan: mockPlan('exam-day'),
        }),
        mockExam({
          id: 'post-exam',
          examDate: addDays(-1),
          analysisReport: mockReport('post-exam'),
          coachingPlan: mockPlan('post-exam'),
        }),
      ],
    });

    expect(useExamStore.getState().generateDailyTasks('missing-plan')).toBeNull();
    expect(useExamStore.getState().generateDailyTasks('paused')).toBeNull();
    expect(useExamStore.getState().generateDailyTasks('exam-day')).toBeNull();
    expect(useExamStore.getState().generateDailyTasks('post-exam')).toBeNull();
  });

  it('rehydrates persisted Date fields during migration', () => {
    const persisted = JSON.parse(JSON.stringify({
      exams: [
        mockExam({
          id: 'persisted',
          analysisReport: mockReport('persisted'),
          coachingPlan: mockPlan('persisted'),
          executionState: {
            isPaused: false,
            pausedAt: addDays(-2),
            signals: [{ date: addDays(-1), timeSpent: 30, tasksCompleted: 1, tasksTotal: 3 }],
          },
          finalModeState: {
            modeState: 'final-mode',
            activatedAt: addDays(-3),
            mockTests: [{ date: addDays(-5), inducedFatigue: false }],
            readinessSignals: {
              performanceStability: 'stable',
              emotionalState: 'calm',
              lastMockTest: { date: addDays(-5), inducedFatigue: false },
            },
          },
        }),
      ],
      pendingReports: { persisted: mockReport('persisted') },
      pendingPlans: { persisted: mockPlan('persisted') },
    }));

    const migrated = rehydrateExamCornerPersistedState(persisted);
    const exam = migrated.exams[0];

    expect(exam.examDate).toBeInstanceOf(Date);
    expect(exam.analysisReport.generatedAt).toBeInstanceOf(Date);
    expect(exam.coachingPlan.generatedAt).toBeInstanceOf(Date);
    expect(exam.coachingPlan.phases[0].startDate).toBeInstanceOf(Date);
    expect(exam.executionState.signals[0].date).toBeInstanceOf(Date);
    expect(exam.finalModeState.mockTests[0].date).toBeInstanceOf(Date);
    expect(migrated.pendingReports.persisted.generatedAt).toBeInstanceOf(Date);
    expect(migrated.pendingPlans.persisted.generatedAt).toBeInstanceOf(Date);
    expect(migrated.bookmarkedExams).toEqual([]);
  });
});
