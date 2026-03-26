import React, { useEffect, useState } from 'react';
import { useStudyStore } from '../../store/useStudyStore';
import { predictSourceContext, analyzeChunk } from '../../lib/ai-service';
import { ModeSelector } from './ModeSelector';
import { Button } from '../ui/button'; // Assuming you have shadcn button
// import { Loader2, Sparkles } from 'lucide-react';
// import { ComicView } from './ComicView'; // Placeholder
// import { MindMapView } from './MindMapView'; // Placeholder
// import { NotesView } from './NotesView'; // Placeholder
import { Loader2, Sparkles, Zap } from 'lucide-react';

interface UnderstandingToolProps {
    textContent: string;
    pageId: string; // Current page identifier
    pageCount?: number;
}

export const UnderstandingTool: React.FC<UnderstandingToolProps> = ({ textContent, pageId, pageCount = 1 }) => {
    const {
        currentMode,
        studyContext,
        analyzedChunks,
        setContext,
        addAnalyzedChunk,
        isAnalyzing,
        setAnalyzing
    } = useStudyStore();

    const [error, setError] = useState<string | null>(null);

    // 1. Initial Context Prediction (Lazy, only if large doc)
    useEffect(() => {
        const initContext = async () => {
            if (!studyContext && pageCount > 60 && textContent.length > 500) {
                // If it's a large doc and we have no context, predict it.
                // NOTE: Ideally this happens once globally, usually passed in.
                // For now, we simulate checking the *start* of the doc if this component is mounted early.
                // In a real reader, this logic might live higher up.
                // We'll skip auto-context for now to follow 'efficiency' rule strictly unless user asks.
            }
        };
        initContext();
    }, [pageCount, studyContext, textContent]);

    // 2. Analyze Current Chunk
    const handleAnalyze = async () => {
        if (!textContent) return;

        // Check cache first
        const cacheKey = `${pageId}_${currentMode}`;
        if (analyzedChunks[cacheKey]) return;

        setAnalyzing(true);
        setError(null);

        try {
            // If large doc (>60 pages) and no context, we should probably warn or ask?
            // For now, we just pass what we have.

            // If we are on page 1-2 and it's a large doc, we might want to silently trigger context prediction in parallel? 
            // Let's stick to the prompt: "predict the complete source ... then analise line by line".

            let contextToUse = studyContext?.sourcePrediction;

            // Auto-trigger context if missing and large doc
            if (!contextToUse && pageCount > 60) {
                const prediction = await predictSourceContext(textContent); // Assuming textContent here is the "start" or sufficient
                if (prediction) {
                    setContext({
                        sourcePrediction: prediction,
                        pageCount,
                        isLargeDocument: true
                    });
                    contextToUse = prediction;
                }
            }

            const result = await analyzeChunk(textContent, currentMode, contextToUse);

            if (result) {
                addAnalyzedChunk(pageId, currentMode, result);
            } else {
                setError("AI couldn't analyze this section. Try again?");
            }

        } catch (err) {
            console.error(err);
            setError("Analysis failed.");
        } finally {
            setAnalyzing(false);
        }
    };

    // Auto-analyze when mode changes? Or manual?
    // Manual is better for credits. But "Understanding Tool" implies it's active.
    // Let's make it manual "Analyze This" for now, or auto if cached.
    const cachedData = analyzedChunks[`${pageId}_${currentMode}`];

    return (
        <div className="flex flex-col gap-4 border rounded-xl p-4 bg-card/50 backdrop-blur-sm h-full overflow-hidden shadow-sm">

            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-purple-500" />
                    <h3 className="font-semibold">Understanding Engine</h3>
                    {studyContext?.sourcePrediction && (
                        <span className="text-xs bg-purple-500/10 text-purple-600 px-2 py-0.5 rounded-full">
                            Reading: {studyContext.sourcePrediction.title}
                        </span>
                    )}
                </div>
                <ModeSelector />
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-auto min-h-[300px] relative rounded-lg border bg-background/50 p-4">
                {isAnalyzing ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/80 backdrop-blur-sm z-10">
                        <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
                        <p className="text-sm text-muted-foreground">Analyzing with {currentMode} mode...</p>
                    </div>
                ) : null}

                {!cachedData && !isAnalyzing ? (
                    <div className="flex flex-col items-center justify-center h-full gap-3 opacity-70">
                        <Sparkles className="w-12 h-12 text-muted-foreground/30" />
                        <p className="text-muted-foreground text-center max-w-[250px]">
                            Ready to analyze this section using efficient AI credits.
                        </p>
                        <Button onClick={handleAnalyze} variant="default" size="sm" className="gap-2">
                            <Zap className="w-4 h-4" />
                            Analyze Page
                        </Button>
                    </div>
                ) : null}

                {cachedData && (
                    <div className="animate-in fade-in duration-300">
                        {currentMode === 'NOTES' && (
                            <div className="prose prose-sm dark:prose-invert max-w-none">
                                {/* Use a proper markdown renderer here. For now, simple pre-wrap */}
                                <pre className="whitespace-pre-wrap font-sans">{cachedData.content.markdown || JSON.stringify(cachedData.content)}</pre>
                            </div>
                        )}
                        {currentMode === 'COMIC' && (
                            <div className="grid gap-4">
                                {(cachedData.content.panels || []).map((panel: any, idx: number) => (
                                    <div key={idx} className="border p-3 rounded-lg bg-card relative">
                                        <div className="absolute -top-2 -left-2 bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold">
                                            {idx + 1}
                                        </div>
                                        <p className="text-sm italic text-muted-foreground mb-2">{panel.description}</p>
                                        <div className="bg-secondary/50 p-3 rounded-md">
                                            <p className="font-bold text-xs mb-1 uppercase text-primary">{panel.characters?.join(", ")}</p>
                                            <p className="text-sm">"{panel.dialogue}"</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                        {currentMode !== 'NOTES' && currentMode !== 'COMIC' && (
                            <pre className="text-xs overflow-auto">
                                {JSON.stringify(cachedData.content, null, 2)}
                            </pre>
                        )}
                    </div>
                )}

                {error && <p className="text-destructive text-sm text-center mt-4">{error}</p>}
            </div>
        </div>
    );
};

// Simple import for Button if it doesn't exist, I'll fallback to standard button
import { Command } from "lucide-react"; // Dummy import just to ensure valid logic if Button is missing
// Actually, let's just define a quick Button fallback internal to fail-safe
const SimpleButton = ({ children, onClick, className }: any) => (
    <button onClick={onClick} className={`px-4 py-2 bg-primary text-primary-foreground rounded hover:opacity-90 transition ${className}`}>
        {children}
    </button>
);
