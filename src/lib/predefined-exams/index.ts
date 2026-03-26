// Predefined Exams Registry
// Central index for all locked, predefined exams

import type { PredefinedExamConfig } from '@/types/examTypes';
import { JEE_MAIN_2025_V1 } from './jee-main-2025-v1';

/**
 * STEP 1: Registry of all predefined exams
 * Currently contains only JEE Main 2025
 * 
 * Future exams will be added here:
 * - NEET 2025
 * - GATE 2025
 * - etc.
 */
export const PREDEFINED_EXAMS: PredefinedExamConfig[] = [
    JEE_MAIN_2025_V1
];

/**
 * Get a predefined exam by ID
 */
export function getPredefinedExam(id: string): PredefinedExamConfig | undefined {
    return PREDEFINED_EXAMS.find(exam => exam.id === id);
}

/**
 * Get all predefined exams
 */
export function getAllPredefinedExams(): PredefinedExamConfig[] {
    return [...PREDEFINED_EXAMS]; // Return copy to prevent mutation
}

/**
 * Check if an exam ID is a predefined exam
 */
export function isPredefinedExamId(id: string): boolean {
    return PREDEFINED_EXAMS.some(exam => exam.id === id);
}
