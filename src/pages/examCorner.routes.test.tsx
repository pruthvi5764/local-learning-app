import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { ReactElement } from 'react';
import ExamCorner from './ExamCorner';
import ExamConfirmationView from './ExamConfirmationView';
import MasterPlanView from './MasterPlanView';
import ExamReadyDashboard from './ExamReadyDashboard';
import { useExamStore } from '@/store/useExamStore';
import type { ExamAnalysisReport, ExamTruth, MasterCoachingPlan } from '@/types/examTypes';

const addDays = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
};

function report(examId: string): ExamAnalysisReport {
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
          name: 'Science',
          topics: [{ name: 'Motion', subtopics: ['Velocity'], sourceConfidence: 0.8 }],
        },
      ],
    },
    topicEvidence: [],
    questionPatterns: [],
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
      evidenceConflicts: [],
    },
    confidence: {
      overall: 0.8,
      breakdown: {
        syllabusClarity: 0.8,
        paperCount: 0.8,
        patternConsistency: 0.8,
        parsingQuality: 0.8,
      },
      interpretation: { level: 'reasonable', description: 'Smoke-test confidence' },
    },
    analysisState: { reviewed: true, userDecision: 'confirm', reviewedAt: new Date() },
    topicNormalization: {
      applied: false,
      reason: 'Normalization disabled in Step 2 to prevent semantic drift',
    },
    readonly: true,
  };
}

function plan(examId: string): MasterCoachingPlan {
  return {
    examId,
    generatedAt: new Date(),
    planVersion: 'step-3-v1',
    examSummary: {
      examName: 'Smoke Exam',
      examDate: addDays(60),
      daysRemaining: 60,
      attemptsAllowed: 1,
    },
    confidenceContext: {
      analysisConfidence: 0.8,
      reliabilityLevel: 'reasonable',
      dataGaps: [],
    },
    studentInput: {
      availableDaysPerWeek: 5,
      dailyTimeRange: { min: 45, max: 90 },
      pacePreference: 'medium',
      stressTolerance: 'medium',
      goalFraming: 'rank-optimization',
    },
    phases: [
      {
        phaseNumber: 1,
        phaseName: 'Foundation',
        intent: 'Review the core ideas',
        notFor: 'Rush',
        focusDescription: 'Core science foundations',
        constraints: [],
        successCriteria: ['Finish review'],
        durationWeeks: 4,
        startDate: addDays(-1),
        endDate: addDays(30),
      },
    ],
    totalWeeks: 4,
    bufferWeeks: 1,
    pacingNotes: [],
    riskNotes: [],
    expectationCalibration: ['Stay steady'],
    explicitNonGoals: ['No panic'],
    planState: {
      reviewed: true,
      userDecision: 'accepted',
      confirmedAt: new Date(),
      confirmationReason: 'smoke test',
    },
    readonly: true,
  };
}

function exam(overrides: Partial<ExamTruth> = {}): ExamTruth {
  const id = overrides.id || 'smoke-exam';

  return {
    id,
    type: 'custom',
    name: 'Smoke Exam',
    examDate: addDays(60),
    createdAt: new Date(),
    syllabus: {
      subjects: [
        {
          id: 'subject-science',
          name: 'Science',
          topics: [
            {
              id: 'topic-motion',
              subjectId: 'subject-science',
              name: 'Motion',
              subtopics: [{ id: 'sub-velocity', topicId: 'topic-motion', name: 'Velocity', depth: 'understand' }],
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

function renderRoute(initialEntry: string, element: ReactElement, path = initialEntry) {
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path={path} element={element} />
        </Routes>
      </MemoryRouter>
    </HelmetProvider>
  );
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

describe('Exam Corner route smoke tests', () => {
  it('renders the main Exam Corner empty state', () => {
    render(
      <HelmetProvider>
        <MemoryRouter>
          <ExamCorner />
        </MemoryRouter>
      </HelmetProvider>
    );

    expect(screen.getByText('No exams yet')).toBeTruthy();
  });

  it('renders confirmation analysis input state', () => {
    useExamStore.setState({ exams: [exam({ id: 'confirm-smoke', analysisReport: undefined })] });

    renderRoute('/exam/confirm-smoke/confirmation', <ExamConfirmationView />, '/exam/:examId/confirmation');

    expect(screen.getAllByText('Generate Analysis').length).toBeGreaterThan(0);
  });

  it('renders plan route before student inputs are submitted', () => {
    useExamStore.setState({ exams: [exam({ id: 'plan-smoke', analysisReport: report('plan-smoke') })] });

    renderRoute('/exam/plan-smoke/plan', <MasterPlanView />, '/exam/:examId/plan');

    expect(screen.getByText('Student Inputs Needed')).toBeTruthy();
  });

  it('renders the daily dashboard for an accepted plan', () => {
    useExamStore.setState({
      exams: [
        exam({
          id: 'daily-smoke',
          analysisReport: report('daily-smoke'),
          coachingPlan: plan('daily-smoke'),
        }),
      ],
    });

    renderRoute('/exam/daily-smoke/dashboard', <ExamReadyDashboard />, '/exam/:examId/dashboard');

    expect(screen.getByText('Daily execution active')).toBeTruthy();
  });
});
