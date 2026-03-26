import { generateWithFallback } from './ai-service';

/**
 * ULTRA-POWERFUL QUICK NOTES GENERATION SERVICE
 * Domain-aware, context-intelligent note generation
 * Generates notes better than human-created ones through advanced prompting
 */

export type NotesMode = 'concise' | 'deep';
export type TopicDomain = 'programming' | 'mathematics' | 'physics' | 'chemistry' | 'biology' |
    'history' | 'business' | 'economics' | 'language' | 'general';

export interface QuickNotesOptions {
    mode: NotesMode;
    topic: string;
    specificFocus?: string;
}

interface DomainAnalysis {
    domain: TopicDomain;
    confidence: number;
    keywords: string[];
}

/**
 * STEP 1: Analyze topic domain using advanced keyword detection
 */
function analyzeDomain(topic: string): DomainAnalysis {
    const topicLower = topic.toLowerCase();

    // Programming keywords
    const programmingKeywords = ['code', 'programming', 'javascript', 'python', 'react', 'api', 'function',
        'algorithm', 'data structure', 'software', 'development', 'web', 'app', 'database', 'sql', 'css', 'html'];

    // Math keywords
    const mathKeywords = ['calculus', 'algebra', 'geometry', 'equation', 'theorem', 'proof', 'derivative',
        'integral', 'matrix', 'vector', 'trigonometry', 'statistics', 'probability'];

    // Physics keywords
    const physicsKeywords = ['physics', 'force', 'energy', 'motion', 'velocity', 'acceleration', 'quantum',
        'thermodynamics', 'mechanics', 'wave', 'particle', 'newton', 'relativity'];

    // Chemistry keywords
    const chemistryKeywords = ['chemistry', 'molecule', 'atom', 'reaction', 'compound', 'element',
        'periodic', 'bond', 'acid', 'base', 'organic', 'inorganic'];

    // Biology keywords
    const biologyKeywords = ['biology', 'cell', 'dna', 'gene', 'evolution', 'organism', 'protein',
        'ecosystem', 'anatomy', 'physiology'];

    // History keywords
    const historyKeywords = ['history', 'war', 'revolution', 'empire', 'civilization', 'century',
        'ancient', 'medieval', 'modern', 'dynasty'];

    // Business keywords
    const businessKeywords = ['business', 'marketing', 'management', 'strategy', 'finance', 'startup',
        'entrepreneur', 'sales', 'revenue', 'profit'];

    // Economics keywords
    const economicsKeywords = ['economics', 'market', 'supply', 'demand', 'inflation', 'gdp',
        'fiscal', 'monetary', 'trade', 'investment'];

    const domainScores = {
        programming: programmingKeywords.filter(k => topicLower.includes(k)).length,
        mathematics: mathKeywords.filter(k => topicLower.includes(k)).length,
        physics: physicsKeywords.filter(k => topicLower.includes(k)).length,
        chemistry: chemistryKeywords.filter(k => topicLower.includes(k)).length,
        biology: biologyKeywords.filter(k => topicLower.includes(k)).length,
        history: historyKeywords.filter(k => topicLower.includes(k)).length,
        business: businessKeywords.filter(k => topicLower.includes(k)).length,
        economics: economicsKeywords.filter(k => topicLower.includes(k)).length,
    };

    const maxScore = Math.max(...Object.values(domainScores));
    const detectedDomain = maxScore > 0
        ? (Object.entries(domainScores).find(([_, score]) => score === maxScore)?.[0] as TopicDomain)
        : 'general';

    return {
        domain: detectedDomain,
        confidence: maxScore,
        keywords: []
    };
}

/**
 * Main entry point - Generate ultra-powerful notes
 */
export async function generateQuickNotes(options: QuickNotesOptions): Promise<string> {
    const { mode, topic, specificFocus } = options;

    // Analyze domain first
    const domainAnalysis = analyzeDomain(topic);

    if (mode === 'concise') {
        return generateConciseNotes(topic, specificFocus, domainAnalysis);
    } else {
        return generateDeepNotes(topic, specificFocus, domainAnalysis);
    }
}

/**
 * CONCISE MODE - Domain-aware brief notes
 */
async function generateConciseNotes(
    topic: string,
    specificFocus: string | undefined,
    domainAnalysis: DomainAnalysis
): Promise<string> {
    const focusText = specificFocus ? `\nSpecific Focus: "${specificFocus}"` : '';

    const prompt = `You are an ELITE educator creating ULTRA-CONCISE notes that surpass human-created notes.

━━━━━━━━━━━━━━━━━━━━━━
INTERNAL ANALYSIS (DO NOT INCLUDE IN OUTPUT)
━━━━━━━━━━━━━━━━━━━━━━
Topic: "${topic}"${focusText}
Detected Domain: ${domainAnalysis.domain.toUpperCase()}

Content Guidelines: ${getDomainGuidelines(domainAnalysis.domain, 'concise')}

━━━━━━━━━━━━━━━━━━━━━━
OUTPUT REQUIREMENTS
━━━━━━━━━━━━━━━━━━━━━━
Generate ONLY the following structured notes in Markdown.
DO NOT include any analysis, meta-commentary, or explanations about the domain.
ONLY output the clean, structured notes below:

## 📌 Essence
[1-2 sentences explaining the core concept]

## 🎯 Key Points
- [Critical fact 1 - ${getDomainSpecificRequirement(domainAnalysis.domain)}]
- [Critical fact 2]
- [Critical fact 3]
- [Critical fact 4]
- [Critical fact 5]

## 💡 Essential Example
[ONE perfect example - ${getDomainExampleType(domainAnalysis.domain)}]

## ⚡ Remember This
[Single most important takeaway]

━━━━━━━━━━━━━━━━━━━━━━
CRITICAL RULES
━━━━━━━━━━━━━━━━━━━━━━
✅ DO:
- Output ONLY the structured notes above
- Be domain-appropriate (${domainAnalysis.domain})
- Maximum 250 words total
- Make it memorable and impactful

❌ NEVER:
- Include domain analysis or meta-commentary
- Mix domains (no code for physics!)
- Add explanations about the structure
- Exceed 250 words

Generate clean structured notes now:`;

    try {
        return await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.1-8b-instant' });
    } catch (error) {
        console.error('Error generating concise notes:', error);
        return `## ${topic}\n\n*Unable to generate notes. Please try again.*`;
    }
}

/**
 * DEEP MODE - Domain-aware comprehensive notes
 */
async function generateDeepNotes(
    topic: string,
    specificFocus: string | undefined,
    domainAnalysis: DomainAnalysis
): Promise<string> {
    const focusText = specificFocus ? `\nSpecific Focus: "${specificFocus}"` : '';

    const prompt = `You are a WORLD-CLASS EXPERT creating ULTRA-COMPREHENSIVE notes that SURPASS ALL HUMAN-CREATED NOTES.

━━━━━━━━━━━━━━━━━━━━━━
INTERNAL ANALYSIS (DO NOT INCLUDE IN OUTPUT)
━━━━━━━━━━━━━━━━━━━━━━
Topic: "${topic}"${focusText}
Detected Domain: ${domainAnalysis.domain.toUpperCase()}
Guidelines: ${getDomainGuidelines(domainAnalysis.domain, 'deep')}

━━━━━━━━━━━━━━━━━━━━━━
OUTPUT REQUIREMENTS
━━━━━━━━━━━━━━━━━━━━━━
Generate ONLY the following structured comprehensive notes.
DO NOT include domain analysis, meta-commentary, or structural explanations.
ONLY output clean, well-structured educational content:

## 📚 Comprehensive Foundation
[4-6 paragraphs covering:
- Detailed introduction
- Historical/theoretical context
- Real-world significance
- Current state and future directions]

## 🧠 Deep Conceptual Analysis
[For EACH major concept provide:
- **Precise Definition**: [Technical definition]
- **Fundamental Principles**: [WHY it works]
- **Internal Mechanisms**: [HOW it works]
- **${domainAnalysis.domain === 'mathematics' || domainAnalysis.domain === 'physics' ? 'Mathematical Foundation' : 'Logical Foundation'}**: [Derivations/reasoning]
- **Connections**: [How concepts interrelate]]

## ${getDomainSpecificSection(domainAnalysis.domain)}

## 🔬 Advanced Deep Dive
- Edge cases and nuances
- Limitations and constraints
- Trade-offs and considerations
- Performance/efficiency analysis
- Scalability implications

## 💎 Comprehensive Examples
[4-6 detailed examples following these guidelines:
${getDomainExampleRequirements(domainAnalysis.domain)}]

## ⚠️ Critical Analysis
- Common misconceptions (with corrections)
- Frequent errors and pitfalls
- How experts avoid mistakes
- Security/safety considerations
- Ethical implications (if applicable)

## 🎯 Expert-Level Applications
- Industry use cases
- Advanced patterns and techniques
- Cutting-edge developments
- Research frontiers

## 🧩 Mental Models & Frameworks
- Conceptual frameworks for mastery
- Powerful analogies and metaphors
- Visual thinking approaches
- Memory techniques and mnemonics

## 🔗 Ecosystem & Context
- Prerequisites and foundations
- Related advanced topics
- Integration with other domains
- Recommended resources

## 💡 Expert Insights
- What separates novices from experts
- Professional best practices
- Industry wisdom
- Advanced tips

━━━━━━━━━━━━━━━━━━━━━━
CRITICAL RULES
━━━━━━━━━━━━━━━━━━━━━━
✅ MUST:
- Output ONLY clean structured notes
- Achieve 1500-2500 words
- Be domain-appropriate (${domainAnalysis.domain})
- Provide extreme depth
- Better than any textbook

❌ NEVER:
- Include meta-commentary or analysis
- Mix domains (NO code for non-programming!)
- Add structural explanations
- Use generic content

Generate ULTRA-COMPREHENSIVE structured notes now:`;

    try {
        return await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.3-70b-versatile' });
    } catch (error) {
        console.error('Error generating deep notes:', error);
        return `## ${topic}\n\n*Unable to generate notes. Please try again.*`;
    }
}

/**
 * Helper functions for domain-specific content
 */
function getDomainGuidelines(domain: TopicDomain, mode: NotesMode): string {
    const guidelines: Record<TopicDomain, { concise: string; deep: string }> = {
        programming: {
            concise: 'Focus on: syntax, key concepts, one code example, common errors',
            deep: 'Include: detailed code examples with explanations, design patterns, best practices, performance optimization, real-world architecture'
        },
        mathematics: {
            concise: 'Focus on: formula, key theorem, one worked example, common mistakes',
            deep: 'Include: rigorous proofs, multiple solution methods, visual representations, applications, problem-solving strategies'
        },
        physics: {
            concise: 'Focus on: core principle, key equation, one phenomenon example, units',
            deep: 'Include: derivations, experimental evidence, real-world applications, thought experiments, mathematical framework, NO CODE'
        },
        chemistry: {
            concise: 'Focus on: reaction/concept, key equation, one example, safety notes',
            deep: 'Include: molecular mechanisms, reaction pathways, lab procedures, real applications, safety protocols, NO CODE'
        },
        biology: {
            concise: 'Focus on: biological process, key structures, one example, significance',
            deep: 'Include: cellular/molecular details, evolutionary context, physiological mechanisms, research applications, NO CODE'
        },
        history: {
            concise: 'Focus on: key event/period, main figures, significance, timeline',
            deep: 'Include: detailed timeline, cause-effect analysis, primary sources, multiple perspectives, long-term impact, NO CODE'
        },
        business: {
            concise: 'Focus on: core concept, framework, one case study, key metrics',
            deep: 'Include: detailed frameworks, multiple case studies, strategic analysis, market examples, implementation guides, NO CODE'
        },
        economics: {
            concise: 'Focus on: economic principle, key model, one example, implications',
            deep: 'Include: economic models, graphical analysis, real-world data, policy implications, market dynamics, NO CODE'
        },
        language: {
            concise: 'Focus on: grammar rule/vocabulary, usage, one example, common errors',
            deep: 'Include: detailed grammar, etymology, usage patterns, cultural context, practice exercises, NO CODE'
        },
        general: {
            concise: 'Focus on: main concept, key points, one example, practical application',
            deep: 'Include: comprehensive analysis, multiple perspectives, detailed examples, applications, expert insights'
        }
    };

    return guidelines[domain][mode];
}

function getDomainSpecificRequirement(domain: TopicDomain): string {
    const requirements: Record<TopicDomain, string> = {
        programming: 'Include syntax patterns',
        mathematics: 'Include key formulas',
        physics: 'Include fundamental equation',
        chemistry: 'Include reaction equation',
        biology: 'Include key processes',
        history: 'Include dates and figures',
        business: 'Include key metrics',
        economics: 'Include economic indicators',
        language: 'Include usage rules',
        general: 'Include core facts'
    };

    return requirements[domain];
}

function getDomainExampleType(domain: TopicDomain): string {
    const examples: Record<TopicDomain, string> = {
        programming: 'Working code snippet with comments',
        mathematics: 'Worked problem with steps',
        physics: 'Real-world phenomenon explained',
        chemistry: 'Chemical reaction with explanation',
        biology: 'Biological process illustration',
        history: 'Historical event with context',
        business: 'Business case study',
        economics: 'Economic scenario analysis',
        language: 'Sentence example with translation',
        general: 'Practical real-world example'
    };

    return examples[domain];
}

function getDomainSpecificSection(domain: TopicDomain): string {
    const sections: Record<TopicDomain, string> = {
        programming: '💻 Code Architecture & Patterns\n- Design patterns and when to use them\n- Code organization and structure\n- Performance optimization techniques\n- Testing strategies\n- Production best practices',
        mathematics: '📐 Mathematical Framework\n- Rigorous proofs and derivations\n- Theorem applications\n- Problem-solving techniques\n- Visual/geometric interpretations\n- Connection to other math areas',
        physics: '⚛️ Physical Principles & Laws\n- Fundamental equations and derivations\n- Experimental evidence\n- Real-world applications\n- Thought experiments\n- Connection to other physics domains',
        chemistry: '🧪 Chemical Mechanisms\n- Reaction mechanisms\n- Molecular orbital theory\n- Thermodynamic analysis\n- Lab procedures\n- Industrial applications',
        biology: '🧬 Biological Systems\n- Cellular/molecular mechanisms\n- Physiological processes\n- Evolutionary context\n- Ecological relationships\n- Research applications',
        history: '📜 Historical Analysis\n- Detailed chronology\n- Cause and effect chains\n- Multiple perspectives\n- Primary source analysis\n- Long-term consequences',
        business: '💼 Business Strategy\n- Strategic frameworks\n- Market analysis\n- Case study deep-dives\n- Implementation roadmaps\n- Success metrics',
        economics: '📊 Economic Analysis\n- Economic models\n- Market dynamics\n- Policy implications\n- Data-driven insights\n- Global perspectives',
        language: '🗣️ Linguistic Deep Dive\n- Grammar structures\n- Etymology and history\n- Cultural context\n- Usage patterns\n- Regional variations',
        general: '🎓 Comprehensive Analysis\n- Detailed examination\n- Multiple viewpoints\n- Practical applications\n- Expert perspectives\n- Future implications'
    };

    return sections[domain];
}

function getDomainExampleRequirements(domain: TopicDomain): string {
    const requirements: Record<TopicDomain, string> = {
        programming: '- Complete, production-ready code\n- Line-by-line explanations\n- Error handling shown\n- Best practices demonstrated\n- Real-world use cases\n- Performance considerations',
        mathematics: '- Multiple solution approaches\n- Step-by-step derivations\n- Visual representations\n- Edge cases covered\n- Applications shown\n- Common mistakes highlighted',
        physics: '- Real-world phenomena\n- Experimental setups\n- Calculation examples\n- Conceptual explanations\n- Practical applications\n- NO CODE (unless computational physics)',
        chemistry: '- Reaction mechanisms\n- Molecular structures\n- Lab procedures\n- Safety considerations\n- Industrial applications\n- NO CODE',
        biology: '- Biological processes\n- Cellular mechanisms\n- Organism examples\n- Ecological contexts\n- Research applications\n- NO CODE',
        history: '- Historical events\n- Timeline context\n- Multiple perspectives\n- Primary sources\n- Cause-effect analysis\n- NO CODE',
        business: '- Real company cases\n- Strategic decisions\n- Market analysis\n- Financial impacts\n- Implementation details\n- NO CODE',
        economics: '- Economic scenarios\n- Market examples\n- Policy analysis\n- Data interpretation\n- Global contexts\n- NO CODE',
        language: '- Sentence examples\n- Usage contexts\n- Cultural situations\n- Common phrases\n- Practice exercises\n- NO CODE',
        general: '- Diverse examples\n- Real-world scenarios\n- Practical applications\n- Multiple contexts\n- Clear explanations\n- Appropriate to domain'
    };

    return requirements[domain];
}

export function estimateReadingTime(markdown: string): number {
    const wordsPerMinute = 200;
    const words = markdown.split(/\s+/).length;
    return Math.ceil(words / wordsPerMinute);
}

export function getModeDescription(mode: NotesMode): string {
    if (mode === 'concise') {
        return '⚡ Quick & concise - Perfect for rapid learning and review (~250 words)';
    } else {
        return '📚 Deep & comprehensive - For thorough mastery (1500-2500 words)';
    }
}
