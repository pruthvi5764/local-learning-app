// AI Tutor Hub Component
// Central hub for accessing all AI tutor features

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    MessageSquare,
    BookOpen,
    HelpCircle,
    Brain,
    TrendingUp,
    Video
} from 'lucide-react';
import { AITutorChat } from './AITutorChat';
import { ConceptTeacher } from './ConceptTeacher';
import { DoubtResolver } from './DoubtResolver';
import type { TutorContext } from '@/lib/ai-tutor-service';

interface AITutorHubProps {
    examId?: string;
    topic?: string;
    context?: TutorContext;
}

export function AITutorHub({ examId, topic, context }: AITutorHubProps) {
    const [activeTab, setActiveTab] = useState('chat');
    const [teachingConcept, setTeachingConcept] = useState<string | null>(null);

    const defaultContext: TutorContext = context || {
        examId: examId || '',
        currentTopic: topic,
        recentConcepts: [],
        strugglingAreas: [],
        studentLevel: 'intermediate'
    };

    return (
        <div className="w-full max-w-6xl mx-auto p-6">
            {/* Header */}
            <div className="mb-6">
                <div className="flex items-center gap-3 mb-2">
                    <div className="p-3 rounded-lg bg-gradient-to-br from-blue-500 to-purple-500">
                        <Brain className="h-8 w-8 text-white" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold text-white">AI Tutor Hub</h1>
                        <p className="text-slate-400">Your personal learning companion</p>
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-3 mb-6">
                    <TabsTrigger value="chat" className="gap-2">
                        <MessageSquare className="h-4 w-4" />
                        Chat
                    </TabsTrigger>
                    <TabsTrigger value="learn" className="gap-2">
                        <BookOpen className="h-4 w-4" />
                        Learn Concept
                    </TabsTrigger>
                    <TabsTrigger value="doubt" className="gap-2">
                        <HelpCircle className="h-4 w-4" />
                        Resolve Doubt
                    </TabsTrigger>
                </TabsList>

                {/* Chat Tab */}
                <TabsContent value="chat">
                    <AITutorChat
                        examId={examId}
                        topic={topic}
                        context={defaultContext}
                        minimized={false}
                    />
                </TabsContent>

                {/* Learn Concept Tab */}
                <TabsContent value="learn">
                    {!teachingConcept ? (
                        <Card className="bg-slate-900 border-slate-700 p-8">
                            <div className="text-center max-w-2xl mx-auto">
                                <BookOpen className="h-16 w-16 text-blue-400 mx-auto mb-4" />
                                <h2 className="text-2xl font-bold text-white mb-3">
                                    Learn Any Concept
                                </h2>
                                <p className="text-slate-400 mb-6">
                                    Enter a concept you want to learn, and I'll teach it to you interactively
                                    using your preferred learning style.
                                </p>

                                {/* Quick Concepts */}
                                <div className="space-y-3">
                                    <p className="text-sm text-slate-400">Quick start with popular concepts:</p>
                                    <div className="grid grid-cols-2 gap-3">
                                        {[
                                            'Newton\'s Laws of Motion',
                                            'Photosynthesis',
                                            'Quadratic Equations',
                                            'Chemical Bonding',
                                            'Cell Structure',
                                            'Trigonometry Basics'
                                        ].map((concept) => (
                                            <Button
                                                key={concept}
                                                variant="outline"
                                                onClick={() => setTeachingConcept(concept)}
                                                className="text-left justify-start"
                                            >
                                                {concept}
                                            </Button>
                                        ))}
                                    </div>
                                </div>

                                {/* Custom Input */}
                                <div className="mt-6">
                                    <input
                                        type="text"
                                        placeholder="Or type any concept..."
                                        className="w-full px-4 py-3 bg-slate-800 border border-slate-600 rounded-lg text-white"
                                        onKeyPress={(e) => {
                                            if (e.key === 'Enter' && e.currentTarget.value.trim()) {
                                                setTeachingConcept(e.currentTarget.value.trim());
                                            }
                                        }}
                                    />
                                </div>
                            </div>
                        </Card>
                    ) : (
                        <ConceptTeacher
                            concept={teachingConcept}
                            context={defaultContext}
                            onComplete={(mastery) => {
                                console.log('Concept mastered at', mastery, '%');
                            }}
                            onClose={() => setTeachingConcept(null)}
                        />
                    )}
                </TabsContent>

                {/* Doubt Tab */}
                <TabsContent value="doubt">
                    <DoubtResolver context={defaultContext} />
                </TabsContent>
            </Tabs>

            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-4 mt-6">
                <Card className="bg-slate-900 border-slate-700 p-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-blue-500/20">
                            <MessageSquare className="h-5 w-5 text-blue-400" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-white">12</p>
                            <p className="text-sm text-slate-400">Conversations</p>
                        </div>
                    </div>
                </Card>

                <Card className="bg-slate-900 border-slate-700 p-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-green-500/20">
                            <BookOpen className="h-5 w-5 text-green-400" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-white">8</p>
                            <p className="text-sm text-slate-400">Concepts Learned</p>
                        </div>
                    </div>
                </Card>

                <Card className="bg-slate-900 border-slate-700 p-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-purple-500/20">
                            <HelpCircle className="h-5 w-5 text-purple-400" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-white">15</p>
                            <p className="text-sm text-slate-400">Doubts Resolved</p>
                        </div>
                    </div>
                </Card>
            </div>
        </div>
    );
}
