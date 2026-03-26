import { generateWithFallback } from './ai-service';

export interface LessonSummary {
    title: string;
    keyConcepts: string[];
    moduleTitle?: string;
    topicTitle?: string;
}

export async function generateLessonContent(
    topic: string,
    lesson: string,
    previousLessons?: LessonSummary[],
    moduleContext?: string,
    lessonDescription?: string
): Promise<string> {
    // Build previous lessons context
    let previousContext = '';
    if (previousLessons && previousLessons.length > 0) {
        const contextLessons = previousLessons.slice(-5);
        previousContext = `\n━━━━━━━━━━━━━━━━━━━━━━
PREVIOUS CONTEXT
━━━━━━━━━━━━━━━━━━━━━━
The learner has already mastered:
${contextLessons.map((pl, idx) => `${idx + 1}. [${pl.title}]\n   Key Takeaways: ${pl.keyConcepts.join(', ')}`).join('\n')}
`;
    }

    const moduleContextSection = moduleContext ? `\nModule Context: "${moduleContext}"` : '';
    const descriptionSection = lessonDescription ? `\n━━━━━━━━━━━━━━━━━━━━━━
LESSON BLUEPRINT
━━━━━━━━━━━━━━━━━━━━━━
Key points to cover:
"${lessonDescription}"
` : '';

    const prompt = `You are an **Adaptive Master Educator** for "${topic}".

Mission: Create notes that cause deep understanding for "${lesson}".

━━━━━━━━━━━━━━━━━━━━━━
CONTEXT
━━━━━━━━━━━━━━━━━━━━━━
Topic: "${topic}"
Lesson: "${lesson}"
${moduleContextSection}
${descriptionSection}
${previousContext}

━━━━━━━━━━━━━━━━━━━━━━
🎯 ADAPTIVE INTELLIGENCE (CRITICAL)
━━━━━━━━━━━━━━━━━━━━━━
**STEP 1: ANALYZE THE LESSON TYPE**

Ask yourself: What is the PRIMARY nature of this lesson?

- **Conceptual/Theoretical** (ideas, models, frameworks, theories)
  → Use: Intuition → Mental Model → Boundaries → Applications
  
- **Procedural/How-To** (processes, methods, workflows)
  → Use: Goal → Prerequisites → Step-by-Step → Troubleshooting
  
- **Historical/Evolutionary** (events, timeline, development)
  → Use: Timeline → Context → Key Moments → Impact → Legacy
  
- **Comparative/Decision** (options, alternatives, trade-offs)
  → Use: Comparison Table → Criteria → When to Use What → Decision Framework
  
- **Mathematical/Logical** (proofs, formulas, derivations)
  → Use: Intuition → Formal Definition → Proof/Derivation → Examples → Applications
  
- **Practical/Applied** (implementation, real-world usage)
  → Use: Problem → Solution Approach → Implementation → Code/Example → Pitfalls
  
- **Analytical/Critical** (analysis, evaluation, critique)
  → Use: Framework → Criteria → Analysis → Evaluation → Conclusion

**STEP 2: CHOOSE THE OPTIMAL STRUCTURE**

Based on the lesson type, design a structure that feels NATURAL and INEVITABLE for this content.

DO NOT force a generic template. Let the content dictate the organization.

━━━━━━━━━━━━━━━━━━━━━━
📋 REQUIRED ELEMENTS (Flexible Organization)
━━━━━━━━━━━━━━━━━━━━━━
Include these somewhere, but organize them in the way that BEST serves THIS lesson:

✓ **Title** - # ${lesson}
✓ **Intuitive Entry** - How would someone naturally think about this?
✓ **Core Essence** - One powerful sentence capturing the idea
✓ **Why It Exists** - What problem/need does it address?
✓ **How It Works** - The mechanism, process, or logic
✓ **Common Confusions** - Where learners typically struggle
✓ **Practical Application** - Real example or use case
✓ **Verification** - How to know you truly understand

━━━━━━━━━━━━━━━━━━━━━━
🎨 TEACHING PRINCIPLES (Always Apply)
━━━━━━━━━━━━━━━━━━━━━━
1. **Progressive Depth** - Intuition → Structure → Mechanics → Expertise
2. **Cognitive Load** - ONE new core idea at a time
3. **Clarity First** - Short sentences, no fluff, no filler
4. **Explicit Boundaries** - State what it IS, what it's NOT
5. **Visual Hierarchy** - Use markdown effectively

━━━━━━━━━━━━━━━━━━━━━━
✍️ FORMATTING TOOLS
━━━━━━━━━━━━━━━━━━━━━━
Use these as needed:
- **Bold** for key terms
- > Blockquotes for critical insights
- Tables for comparisons/structured data
- Code blocks for technical examples
- Bullet points for lists
- Numbered lists for sequences
- --- for section breaks
- Emojis sparingly for visual anchors

━━━━━━━━━━━━━━━━━━━━━━
🚀 FINAL INSTRUCTION
━━━━━━━━━━━━━━━━━━━━━━
1. Determine the lesson type
2. Choose the structure that fits BEST
3. Write notes that feel inevitable, not formulaic
4. Make it powerful and unique to THIS topic

Generate the lesson now.`;

    try {
        return await generateWithFallback(prompt, { provider: 'groq', model: 'llama-3.3-70b-versatile' });
    } catch (error) {
        console.error("Error generating lesson content:", error);
        return `## ${lesson}\n\n### Overview\n\nContent for "${lesson}" in topic "${topic}" will be generated soon. Please try again or check your AI provider settings.\n\n### Key Concepts\n\n- Concept 1\n- Concept 2\n- Concept 3\n\n### Practice\n\nTry implementing these concepts in your own projects!`;
    }
}
