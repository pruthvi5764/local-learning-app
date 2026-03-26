// Adaptive Notes Component
// Personalized, interactive learning notes

import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import {
    FileText,
    Download,
    RefreshCw,
    Lightbulb,
    CheckSquare,
    BookOpen,
    Sparkles
} from 'lucide-react';
import {
    generateAdaptiveNotes,
    convertNotesFormat,
    generateFlashcards,
    simplifyNotes,
    type AdaptiveNotes as AdaptiveNotesType
} from '@/lib/adaptive-notes-service';
import type { LearnerProfile } from '@/types';
import ReactMarkdown from 'react-markdown';

interface AdaptiveNotesProps {
    topic: string;
    profile: LearnerProfile;
    context?: string;
}

export function AdaptiveNotes({ topic, profile, context }: AdaptiveNotesProps) {
    const [notes, setNotes] = useState<AdaptiveNotesType | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [format, setFormat] = useState<'markdown' | 'outline' | 'mindmap' | 'flashcards'>('markdown');
    const [flashcards, setFlashcards] = useState<{ question: string; answer: string }[]>([]);
    const [currentFlashcard, setCurrentFlashcard] = useState(0);
    const [showAnswer, setShowAnswer] = useState(false);

    useEffect(() => {
        loadNotes();
    }, [topic, profile]);

    const loadNotes = async () => {
        setIsLoading(true);
        try {
            const generatedNotes = await generateAdaptiveNotes(topic, profile, context);
            setNotes(generatedNotes);
        } catch (error) {
            console.error('Failed to generate notes:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleFormatChange = async (newFormat: typeof format) => {
        if (!notes) return;

        setFormat(newFormat);

        if (newFormat === 'flashcards' && flashcards.length === 0) {
            setIsLoading(true);
            try {
                const cards = await generateFlashcards(notes, 10);
                setFlashcards(cards);
            } catch (error) {
                console.error('Failed to generate flashcards:', error);
            } finally {
                setIsLoading(false);
            }
        }
    };

    const handleSimplify = async () => {
        if (!notes) return;

        setIsLoading(true);
        try {
            const simplified = await simplifyNotes(notes, 'beginner');
            setNotes({ ...notes, content: simplified });
        } catch (error) {
            console.error('Failed to simplify notes:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleDownload = () => {
        if (!notes) return;

        const blob = new Blob([notes.content], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${topic.replace(/\s+/g, '_')}_notes.md`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const nextFlashcard = () => {
        setShowAnswer(false);
        setCurrentFlashcard((prev) => (prev + 1) % flashcards.length);
    };

    const previousFlashcard = () => {
        setShowAnswer(false);
        setCurrentFlashcard((prev) => (prev - 1 + flashcards.length) % flashcards.length);
    };

    if (isLoading && !notes) {
        return (
            <Card className="bg-slate-900 border-slate-700 p-12 text-center">
                <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">
                    Generating Personalized Notes
                </h3>
                <p className="text-slate-400">
                    Creating notes tailored to your learning style...
                </p>
            </Card>
        );
    }

    if (!notes) return null;

    return (
        <div className="space-y-6">
            {/* Header */}
            <Card className="bg-gradient-to-br from-purple-900/50 to-blue-900/50 border-purple-700 p-6">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-purple-500/20">
                            <FileText className="h-6 w-6 text-purple-400" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-white">{topic}</h2>
                            <p className="text-sm text-purple-200">
                                Adaptive Notes • {notes.estimatedReadTime} min read
                            </p>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleSimplify}
                            disabled={isLoading}
                        >
                            <Sparkles className="h-4 w-4 mr-2" />
                            Simplify
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={loadNotes}
                            disabled={isLoading}
                        >
                            <RefreshCw className="h-4 w-4 mr-2" />
                            Regenerate
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleDownload}
                        >
                            <Download className="h-4 w-4 mr-2" />
                            Download
                        </Button>
                    </div>
                </div>

                <div className="flex gap-2">
                    <Badge className="bg-blue-500/20 text-blue-300">
                        {notes.difficulty}
                    </Badge>
                    <Badge className="bg-purple-500/20 text-purple-300">
                        {profile.learningStyle} learner
                    </Badge>
                    <Badge className="bg-green-500/20 text-green-300">
                        {notes.sections.length} sections
                    </Badge>
                </div>
            </Card>

            {/* Format Tabs */}
            <Tabs value={format} onValueChange={(v) => handleFormatChange(v as typeof format)}>
                <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="markdown">
                        <BookOpen className="h-4 w-4 mr-2" />
                        Notes
                    </TabsTrigger>
                    <TabsTrigger value="outline">
                        <FileText className="h-4 w-4 mr-2" />
                        Outline
                    </TabsTrigger>
                    <TabsTrigger value="mindmap">
                        <Lightbulb className="h-4 w-4 mr-2" />
                        Mind Map
                    </TabsTrigger>
                    <TabsTrigger value="flashcards">
                        <CheckSquare className="h-4 w-4 mr-2" />
                        Flashcards
                    </TabsTrigger>
                </TabsList>

                {/* Markdown Notes */}
                <TabsContent value="markdown">
                    <Card className="bg-slate-900 border-slate-700 p-6">
                        <div className="prose prose-invert max-w-none">
                            <ReactMarkdown>{notes.content}</ReactMarkdown>
                        </div>
                    </Card>
                </TabsContent>

                {/* Outline */}
                <TabsContent value="outline">
                    <Card className="bg-slate-900 border-slate-700 p-6">
                        <div className="space-y-4">
                            {notes.sections.map((section, idx) => (
                                <div key={idx} className="border-l-2 border-blue-500 pl-4">
                                    <h3 className="text-lg font-semibold text-white mb-2">
                                        {idx + 1}. {section.title}
                                    </h3>
                                    <div className="prose prose-invert prose-sm">
                                        <ReactMarkdown>{section.content}</ReactMarkdown>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Card>
                </TabsContent>

                {/* Mind Map */}
                <TabsContent value="mindmap">
                    <Card className="bg-slate-900 border-slate-700 p-6">
                        <div className="text-center mb-6">
                            <div className="inline-block px-6 py-3 bg-blue-500 rounded-lg text-white font-bold text-xl">
                                {topic}
                            </div>
                        </div>
                        <div className="grid md:grid-cols-2 gap-6">
                            {notes.sections.map((section, idx) => (
                                <div key={idx} className="relative">
                                    <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-blue-500 to-purple-500" />
                                    <div className="pl-4">
                                        <h4 className="font-semibold text-white mb-2">{section.title}</h4>
                                        <ul className="space-y-1 text-sm text-slate-300">
                                            {section.content.split('\n').slice(0, 5).map((line, i) => (
                                                <li key={i} className="flex items-start gap-2">
                                                    <span className="text-blue-400 mt-1">•</span>
                                                    <span>{line.replace(/^[-*]\s*/, '')}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Card>
                </TabsContent>

                {/* Flashcards */}
                <TabsContent value="flashcards">
                    {flashcards.length > 0 ? (
                        <div className="space-y-4">
                            <Card className="bg-slate-900 border-slate-700 p-8">
                                <div className="text-center mb-6">
                                    <span className="text-sm text-slate-400">
                                        Card {currentFlashcard + 1} of {flashcards.length}
                                    </span>
                                </div>

                                <div
                                    className="min-h-[200px] flex items-center justify-center cursor-pointer"
                                    onClick={() => setShowAnswer(!showAnswer)}
                                >
                                    <div className="text-center">
                                        <p className="text-sm text-slate-400 mb-4">
                                            {showAnswer ? 'Answer' : 'Question'}
                                        </p>
                                        <p className="text-xl text-white">
                                            {showAnswer
                                                ? flashcards[currentFlashcard].answer
                                                : flashcards[currentFlashcard].question}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex justify-between items-center mt-6">
                                    <Button
                                        variant="outline"
                                        onClick={previousFlashcard}
                                        disabled={flashcards.length <= 1}
                                    >
                                        ← Previous
                                    </Button>
                                    <Button
                                        variant="outline"
                                        onClick={() => setShowAnswer(!showAnswer)}
                                    >
                                        {showAnswer ? 'Show Question' : 'Show Answer'}
                                    </Button>
                                    <Button
                                        variant="outline"
                                        onClick={nextFlashcard}
                                        disabled={flashcards.length <= 1}
                                    >
                                        Next →
                                    </Button>
                                </div>
                            </Card>

                            <p className="text-center text-sm text-slate-400">
                                Click the card to flip • Use arrows to navigate
                            </p>
                        </div>
                    ) : (
                        <Card className="bg-slate-900 border-slate-700 p-12 text-center">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400 mx-auto mb-4" />
                            <p className="text-slate-400">Generating flashcards...</p>
                        </Card>
                    )}
                </TabsContent>
            </Tabs>

            {/* Interactive Elements */}
            {notes.interactiveElements.length > 0 && (
                <Card className="bg-slate-900 border-slate-700 p-6">
                    <h3 className="text-lg font-semibold text-white mb-4">
                        Interactive Practice
                    </h3>
                    <div className="space-y-4">
                        {notes.interactiveElements.map((element, idx) => (
                            <div key={idx} className="bg-slate-800 rounded-lg p-4">
                                <div className="flex items-center gap-2 mb-2">
                                    <Badge variant="outline">{element.type}</Badge>
                                </div>
                                <p className="text-white mb-2">{element.content}</p>
                                {element.answer && (
                                    <details className="text-sm text-slate-400">
                                        <summary className="cursor-pointer hover:text-white">
                                            Show Answer
                                        </summary>
                                        <p className="mt-2 text-slate-300">{element.answer}</p>
                                    </details>
                                )}
                            </div>
                        ))}
                    </div>
                </Card>
            )}
        </div>
    );
}
