// Institution Templates
// Pre-configured parsers for popular universities and exam boards

export interface InstitutionTemplate {
    id: string;
    name: string;
    type: 'university' | 'board' | 'exam-body';
    baseURL: string;
    syllabusURLPattern?: string;
    examPatternURLPattern?: string;
    previousPapersURLPattern?: string;
    customInstructions?: string; // Special AI instructions for this institution
    logo?: string;
}

export const INSTITUTION_TEMPLATES: InstitutionTemplate[] = [
    // National Testing Agency (NTA) - JEE Main
    {
        id: 'nta-jee-main',
        name: 'JEE Main (NTA)',
        type: 'exam-body',
        baseURL: 'https://jeemain.nta.nic.in',
        syllabusURLPattern: '/syllabus',
        examPatternURLPattern: '/exam-pattern',
        previousPapersURLPattern: '/previous-papers',
        customInstructions: 'Focus on Physics, Chemistry, and Mathematics. Extract topic-wise weightage and difficulty levels.',
        logo: '/logos/nta-jee.png'
    },

    // National Testing Agency (NTA) - NEET
    {
        id: 'nta-neet',
        name: 'NEET (NTA)',
        type: 'exam-body',
        baseURL: 'https://neet.nta.nic.in',
        syllabusURLPattern: '/syllabus',
        examPatternURLPattern: '/exam-pattern',
        previousPapersURLPattern: '/previous-papers',
        customInstructions: 'Focus on Physics, Chemistry, and Biology. Extract NCERT chapter-wise coverage.',
        logo: '/logos/nta-neet.png'
    },

    // CBSE Board
    {
        id: 'cbse',
        name: 'CBSE Board',
        type: 'board',
        baseURL: 'https://cbse.gov.in',
        syllabusURLPattern: '/syllabus',
        examPatternURLPattern: '/examination',
        previousPapersURLPattern: '/sample-papers',
        customInstructions: 'Extract class-wise and subject-wise syllabus. Look for reduced syllabus updates.',
        logo: '/logos/cbse.png'
    },

    // GATE (Graduate Aptitude Test in Engineering)
    {
        id: 'gate',
        name: 'GATE',
        type: 'exam-body',
        baseURL: 'https://gate.iitkgp.ac.in',
        syllabusURLPattern: '/syllabus',
        examPatternURLPattern: '/exam-structure',
        previousPapersURLPattern: '/previous-papers',
        customInstructions: 'Extract branch-specific syllabus. Focus on technical subjects and general aptitude.',
        logo: '/logos/gate.png'
    },

    // CAT (Common Admission Test)
    {
        id: 'cat',
        name: 'CAT',
        type: 'exam-body',
        baseURL: 'https://iimcat.ac.in',
        syllabusURLPattern: '/syllabus',
        examPatternURLPattern: '/exam-pattern',
        previousPapersURLPattern: '/previous-papers',
        customInstructions: 'Focus on Quantitative Ability, Verbal Ability, and Data Interpretation & Logical Reasoning.',
        logo: '/logos/cat.png'
    },

    // UPSC Civil Services
    {
        id: 'upsc-cse',
        name: 'UPSC Civil Services',
        type: 'exam-body',
        baseURL: 'https://upsc.gov.in',
        syllabusURLPattern: '/syllabus',
        examPatternURLPattern: '/examination-scheme',
        previousPapersURLPattern: '/previous-papers',
        customInstructions: 'Extract Prelims and Mains syllabus separately. Include optional subjects.',
        logo: '/logos/upsc.png'
    },

    // State Boards
    {
        id: 'maharashtra-board',
        name: 'Maharashtra State Board',
        type: 'board',
        baseURL: 'https://mahahsscboard.in',
        syllabusURLPattern: '/syllabus',
        examPatternURLPattern: '/exam-pattern',
        customInstructions: 'Extract HSC and SSC syllabus. Focus on Marathi and English medium differences.',
        logo: '/logos/maha-board.png'
    },

    {
        id: 'up-board',
        name: 'UP Board',
        type: 'board',
        baseURL: 'https://upmsp.edu.in',
        syllabusURLPattern: '/syllabus',
        examPatternURLPattern: '/exam-scheme',
        customInstructions: 'Extract class 10 and 12 syllabus. Include Hindi and English medium.',
        logo: '/logos/up-board.png'
    },

    // Banking Exams
    {
        id: 'ibps',
        name: 'IBPS (Banking)',
        type: 'exam-body',
        baseURL: 'https://ibps.in',
        syllabusURLPattern: '/syllabus',
        examPatternURLPattern: '/exam-pattern',
        customInstructions: 'Focus on Reasoning, Quantitative Aptitude, English, General Awareness, and Computer Knowledge.',
        logo: '/logos/ibps.png'
    },

    // SSC (Staff Selection Commission)
    {
        id: 'ssc',
        name: 'SSC',
        type: 'exam-body',
        baseURL: 'https://ssc.nic.in',
        syllabusURLPattern: '/syllabus',
        examPatternURLPattern: '/exam-scheme',
        customInstructions: 'Extract CGL, CHSL, and other exam syllabi. Focus on tier-wise breakdown.',
        logo: '/logos/ssc.png'
    }
];

/**
 * Get template by ID
 */
export function getTemplateById(id: string): InstitutionTemplate | undefined {
    return INSTITUTION_TEMPLATES.find(t => t.id === id);
}

/**
 * Get templates by type
 */
export function getTemplatesByType(type: 'university' | 'board' | 'exam-body'): InstitutionTemplate[] {
    return INSTITUTION_TEMPLATES.filter(t => t.type === type);
}

/**
 * Search templates by name
 */
export function searchTemplates(query: string): InstitutionTemplate[] {
    const lowerQuery = query.toLowerCase();
    return INSTITUTION_TEMPLATES.filter(t =>
        t.name.toLowerCase().includes(lowerQuery) ||
        t.id.toLowerCase().includes(lowerQuery)
    );
}

/**
 * Get suggested URLs for a template
 */
export function getSuggestedURLs(template: InstitutionTemplate): string[] {
    const urls: string[] = [];

    if (template.syllabusURLPattern) {
        urls.push(template.baseURL + template.syllabusURLPattern);
    }

    if (template.examPatternURLPattern) {
        urls.push(template.baseURL + template.examPatternURLPattern);
    }

    if (template.previousPapersURLPattern) {
        urls.push(template.baseURL + template.previousPapersURLPattern);
    }

    return urls;
}

/**
 * Get custom AI instructions for template
 */
export function getCustomInstructions(template: InstitutionTemplate): string {
    return template.customInstructions || 'Extract all exam-related information including syllabus, exam pattern, and previous papers.';
}
