// JEE Main 2025 Official Syllabus Data
// Source: NTA Information Bulletin 2025
// Structured for Local Learning App

import type { ExamTopic } from '@/types/examTypes';

// Helper to create topics
const createTopic = (id: string, name: string, subjectId: string): ExamTopic => ({
    id,
    subjectId,
    name,
    subtopics: [],
    priority: 'high' // Default priority
});

export const JEE_PHYSICS_SYLLABUS: ExamTopic[] = [
    createTopic('jee-phy-01', 'Physics and Measurement', 'jee-main-2025-physics'),
    createTopic('jee-phy-02', 'Kinematics', 'jee-main-2025-physics'),
    createTopic('jee-phy-03', 'Laws of Motion', 'jee-main-2025-physics'),
    createTopic('jee-phy-04', 'Work, Energy and Power', 'jee-main-2025-physics'),
    createTopic('jee-phy-05', 'Rotational Motion', 'jee-main-2025-physics'),
    createTopic('jee-phy-06', 'Gravitation', 'jee-main-2025-physics'),
    createTopic('jee-phy-07', 'Properties of Solids and Liquids', 'jee-main-2025-physics'),
    createTopic('jee-phy-08', 'Thermodynamics', 'jee-main-2025-physics'),
    createTopic('jee-phy-09', 'Kinetic Theory of Gases', 'jee-main-2025-physics'),
    createTopic('jee-phy-10', 'Oscillations and Waves', 'jee-main-2025-physics'),
    createTopic('jee-phy-11', 'Electrostatics', 'jee-main-2025-physics'),
    createTopic('jee-phy-12', 'Current Electricity', 'jee-main-2025-physics'),
    createTopic('jee-phy-13', 'Magnetic Effects of Current and Magnetism', 'jee-main-2025-physics'),
    createTopic('jee-phy-14', 'Electromagnetic Induction and Alternating Currents', 'jee-main-2025-physics'),
    createTopic('jee-phy-15', 'Electromagnetic Waves', 'jee-main-2025-physics'),
    createTopic('jee-phy-16', 'Optics', 'jee-main-2025-physics'),
    createTopic('jee-phy-17', 'Dual Nature of Matter and Radiation', 'jee-main-2025-physics'),
    createTopic('jee-phy-18', 'Atoms and Nuclei', 'jee-main-2025-physics'),
    createTopic('jee-phy-19', 'Electronic Devices', 'jee-main-2025-physics'),
    createTopic('jee-phy-20', 'Experimental Skills', 'jee-main-2025-physics'),
];

export const JEE_CHEMISTRY_SYLLABUS: ExamTopic[] = [
    // Physical Chemistry
    createTopic('jee-chem-01', 'Some Basic Concepts in Chemistry', 'jee-main-2025-chemistry'),
    createTopic('jee-chem-02', 'Atomic Structure', 'jee-main-2025-chemistry'),
    createTopic('jee-chem-03', 'Chemical Bonding and Molecular Structure', 'jee-main-2025-chemistry'),
    createTopic('jee-chem-04', 'Chemical Thermodynamics', 'jee-main-2025-chemistry'),
    createTopic('jee-chem-05', 'Solutions', 'jee-main-2025-chemistry'),
    createTopic('jee-chem-06', 'Equilibrium', 'jee-main-2025-chemistry'),
    createTopic('jee-chem-07', 'Redox Reactions and Electrochemistry', 'jee-main-2025-chemistry'),
    createTopic('jee-chem-08', 'Chemical Kinetics', 'jee-main-2025-chemistry'),
    // Inorganic Chemistry
    createTopic('jee-chem-09', 'Classification of Elements and Periodicity in Properties', 'jee-main-2025-chemistry'),
    createTopic('jee-chem-10', 'p-Block Elements', 'jee-main-2025-chemistry'),
    createTopic('jee-chem-11', 'd- and f- Block Elements', 'jee-main-2025-chemistry'),
    createTopic('jee-chem-12', 'Coordination Compounds', 'jee-main-2025-chemistry'),
    // Organic Chemistry
    createTopic('jee-chem-13', 'Purification and Characterisation of Organic Compounds', 'jee-main-2025-chemistry'),
    createTopic('jee-chem-14', 'Some Basic Principles of Organic Chemistry', 'jee-main-2025-chemistry'),
    createTopic('jee-chem-15', 'Hydrocarbons', 'jee-main-2025-chemistry'),
    createTopic('jee-chem-16', 'Organic Compounds Containing Halogens', 'jee-main-2025-chemistry'),
    createTopic('jee-chem-17', 'Organic Compounds Containing Oxygen', 'jee-main-2025-chemistry'),
    createTopic('jee-chem-18', 'Organic Compounds Containing Nitrogen', 'jee-main-2025-chemistry'),
    createTopic('jee-chem-19', 'Biomolecules', 'jee-main-2025-chemistry'),
    createTopic('jee-chem-20', 'Principles Related to Practical Chemistry', 'jee-main-2025-chemistry'),
];

export const JEE_MATHS_SYLLABUS: ExamTopic[] = [
    createTopic('jee-math-01', 'Sets, Relations and Functions', 'jee-main-2025-mathematics'),
    createTopic('jee-math-02', 'Complex Numbers and Quadratic Equations', 'jee-main-2025-mathematics'),
    createTopic('jee-math-03', 'Matrices and Determinants', 'jee-main-2025-mathematics'),
    createTopic('jee-math-04', 'Permutations and Combinations', 'jee-main-2025-mathematics'),
    createTopic('jee-math-05', 'Binomial Theorem and its Simple Applications', 'jee-main-2025-mathematics'),
    createTopic('jee-math-06', 'Sequence and Series', 'jee-main-2025-mathematics'),
    createTopic('jee-math-07', 'Limit, Continuity and Differentiability', 'jee-main-2025-mathematics'),
    createTopic('jee-math-08', 'Integral Calculus', 'jee-main-2025-mathematics'),
    createTopic('jee-math-09', 'Differential Equations', 'jee-main-2025-mathematics'),
    createTopic('jee-math-10', 'Coordinate Geometry', 'jee-main-2025-mathematics'),
    createTopic('jee-math-11', 'Three Dimensional Geometry', 'jee-main-2025-mathematics'),
    createTopic('jee-math-12', 'Vector Algebra', 'jee-main-2025-mathematics'),
    createTopic('jee-math-13', 'Statistics and Probability', 'jee-main-2025-mathematics'),
    createTopic('jee-math-14', 'Trigonometry', 'jee-main-2025-mathematics'),
];
