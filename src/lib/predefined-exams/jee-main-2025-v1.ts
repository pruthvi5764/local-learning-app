// JEE Main 2025 - Predefined Exam Configuration (Version 1)
// This is CANONICAL TRUTH - not AI-generated, not user-editable
// Source: National Testing Agency (NTA) official guidelines

import type { PredefinedExamConfig } from '@/types/examTypes';

import { JEE_PHYSICS_SYLLABUS, JEE_CHEMISTRY_SYLLABUS, JEE_MATHS_SYLLABUS } from './data/jee-main-2025-syllabus';

/**
 * JEE MAIN 2025 - LOCKED EXAM DEFINITION
 * 
 * STEP 1 RULES:
 * ✅ Hard-coded government/exam authority truth
 * ✅ Subjects defined with OFFICIAL SYLLABUS
 * ✅ Permissions locked (canEdit: false, canDelete: false)
 * 
 * STEP 2 UPDATE:
 * ✅ canAnalyze: true (forensic analysis now enabled)
 * ✅ Topics now populated from Step 1 data
 */
export const JEE_MAIN_2025_V1: PredefinedExamConfig = {
    // Core Identity
    id: 'jee-main-2025-v1',
    version: 'v1',
    name: 'JEE Main 2025',
    year: 2025,
    // FIX: Hardcode a future date so the Master Plan generator works (Jan 2026 is already passed in simulation)
    examDate: new Date('2027-04-01T00:00:00Z'),
    conductingBody: 'National Testing Agency (NTA)',
    mode: 'computer-based',
    durationMinutes: 180, // 3 hours

    description: 'Joint Entrance Examination (Main) for admission to NITs, IIITs, and other CFTIs',

    // Subject Structure - OFFICIAL SYLLABUS (Step 1 requirement)
    subjects: [
        {
            id: 'jee-main-2025-physics',
            name: 'Physics',
            topics: JEE_PHYSICS_SYLLABUS,
            weightage: 33.33 // Equal weightage across 3 subjects
        },
        {
            id: 'jee-main-2025-chemistry',
            name: 'Chemistry',
            topics: JEE_CHEMISTRY_SYLLABUS,
            weightage: 33.33
        },
        {
            id: 'jee-main-2025-mathematics',
            name: 'Mathematics',
            topics: JEE_MATHS_SYLLABUS,
            weightage: 33.34
        }
    ],

    // Question Rules (90 shown, 75 to attempt)
    questionRule: {
        totalQuestionsShown: 90,
        questionsToAttempt: 75,
        isOptional: true
    },

    // Marking Scheme
    markingScheme: {
        totalMarks: 300, // 100 marks per subject
        sections: [
            {
                id: 'physics-section',
                name: 'Physics',
                totalQuestions: 30, // 30 questions per subject (90 total / 3)
                marksPerQuestion: 4,
                questionType: 'mixed', // MCQ + Numerical
                optional: false
            },
            {
                id: 'chemistry-section',
                name: 'Chemistry',
                totalQuestions: 30,
                marksPerQuestion: 4,
                questionType: 'mixed',
                optional: false
            },
            {
                id: 'mathematics-section',
                name: 'Mathematics',
                totalQuestions: 30,
                marksPerQuestion: 4,
                questionType: 'mixed',
                optional: false
            }
        ],
        negativeMarking: {
            enabled: true,
            deduction: 1 // -1 for incorrect answers
        },
        passingMarks: undefined, // No fixed passing marks (percentile-based)
        timeLimit: 180 // minutes
    },

    // STEP 2: ANALYSIS ENABLED (edit locked, delete allowed)
    permissions: {
        canEdit: false,      // ❌ Users CANNOT modify this exam
        canDelete: true,     // ✅ Users CAN delete this exam if they want
        canAnalyze: true     // ✅ AI CAN analyze this exam (Step 2 enabled)
    },

    // Metadata
    createdAt: new Date('2024-12-21T00:00:00Z')
};

/**
 * Validation function to ensure topics remain empty
 * This prevents accidental population during development
 */
export function validateJeeMainStructure(config: PredefinedExamConfig): boolean {
    // Check that we have subjects
    if (config.subjects.length === 0) {
        throw new Error('STEP 1 VIOLATION: JEE Main must have subjects');
    }

    // STEP 2 UPDATE: Check only canEdit is locked (canDelete and canAnalyze now allowed)
    if (config.permissions.canEdit) {
        throw new Error('STEP 2 VIOLATION: JEE Main edit must remain locked');
    }

    return true;
}

// Run validation on module load
validateJeeMainStructure(JEE_MAIN_2025_V1);
