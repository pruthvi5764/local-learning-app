// Tutor Store
// State management for AI tutor conversations, teaching sessions, and doubts

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface Message {
    id: string;
    role: 'student' | 'tutor';
    content: string;
    type: 'text' | 'code' | 'math' | 'image';
    timestamp: Date;
    helpful?: boolean;
}

export interface Conversation {
    id: string;
    examId?: string;
    topic?: string;
    messages: Message[];
    context: any;
    createdAt: Date;
    updatedAt: Date;
}

export interface TeachingSession {
    id: string;
    concept: string;
    status: 'active' | 'completed' | 'paused';
    progress: number;
    masteryLevel: number;
    interactions: any[];
    startedAt: Date;
    completedAt?: Date;
}

export interface Doubt {
    id: string;
    question: string;
    context: string;
    imageUrl?: string;
    status: 'pending' | 'resolved';
    resolution?: string;
    followUpQuestions?: string[];
    createdAt: Date;
    resolvedAt?: Date;
}

interface TutorState {
    // Conversations
    conversations: Conversation[];
    activeConversationId: string | null;

    // Teaching Sessions
    teachingSessions: TeachingSession[];
    activeSessionId: string | null;

    // Doubts
    doubts: Doubt[];

    // Actions - Conversations
    createConversation: (examId?: string, topic?: string) => string;
    addMessage: (conversationId: string, message: Omit<Message, 'id' | 'timestamp'>) => void;
    setActiveConversation: (conversationId: string | null) => void;
    markMessageHelpful: (conversationId: string, messageId: string, helpful: boolean) => void;
    deleteConversation: (conversationId: string) => void;

    // Actions - Teaching Sessions
    startTeachingSession: (concept: string) => string;
    updateSessionProgress: (sessionId: string, progress: number, masteryLevel: number) => void;
    completeSession: (sessionId: string) => void;
    pauseSession: (sessionId: string) => void;

    // Actions - Doubts
    submitDoubt: (doubt: Omit<Doubt, 'id' | 'createdAt' | 'status'>) => string;
    resolveDoubt: (doubtId: string, resolution: string, followUpQuestions?: string[]) => void;
    deleteDoubt: (doubtId: string) => void;

    // Getters
    getConversation: (conversationId: string) => Conversation | undefined;
    getActiveConversation: () => Conversation | undefined;
    getConversationsByExam: (examId: string) => Conversation[];
    getActiveSession: () => TeachingSession | undefined;
    getPendingDoubts: () => Doubt[];
}

export const useTutorStore = create<TutorState>()(
    persist(
        (set, get) => ({
            conversations: [],
            activeConversationId: null,
            teachingSessions: [],
            activeSessionId: null,
            doubts: [],

            // Conversation Actions
            createConversation: (examId?, topic?) => {
                const id = `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                const conversation: Conversation = {
                    id,
                    examId,
                    topic,
                    messages: [],
                    context: {},
                    createdAt: new Date(),
                    updatedAt: new Date()
                };

                set(state => ({
                    conversations: [...state.conversations, conversation],
                    activeConversationId: id
                }));

                return id;
            },

            addMessage: (conversationId, message) => {
                set(state => ({
                    conversations: state.conversations.map(conv => {
                        if (conv.id === conversationId) {
                            return {
                                ...conv,
                                messages: [
                                    ...conv.messages,
                                    {
                                        ...message,
                                        id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                                        timestamp: new Date()
                                    }
                                ],
                                updatedAt: new Date()
                            };
                        }
                        return conv;
                    })
                }));
            },

            setActiveConversation: (conversationId) => {
                set({ activeConversationId: conversationId });
            },

            markMessageHelpful: (conversationId, messageId, helpful) => {
                set(state => ({
                    conversations: state.conversations.map(conv => {
                        if (conv.id === conversationId) {
                            return {
                                ...conv,
                                messages: conv.messages.map(msg =>
                                    msg.id === messageId ? { ...msg, helpful } : msg
                                )
                            };
                        }
                        return conv;
                    })
                }));
            },

            deleteConversation: (conversationId) => {
                set(state => ({
                    conversations: state.conversations.filter(c => c.id !== conversationId),
                    activeConversationId: state.activeConversationId === conversationId
                        ? null
                        : state.activeConversationId
                }));
            },

            // Teaching Session Actions
            startTeachingSession: (concept) => {
                const id = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                const session: TeachingSession = {
                    id,
                    concept,
                    status: 'active',
                    progress: 0,
                    masteryLevel: 0,
                    interactions: [],
                    startedAt: new Date()
                };

                set(state => ({
                    teachingSessions: [...state.teachingSessions, session],
                    activeSessionId: id
                }));

                return id;
            },

            updateSessionProgress: (sessionId, progress, masteryLevel) => {
                set(state => ({
                    teachingSessions: state.teachingSessions.map(session =>
                        session.id === sessionId
                            ? { ...session, progress, masteryLevel }
                            : session
                    )
                }));
            },

            completeSession: (sessionId) => {
                set(state => ({
                    teachingSessions: state.teachingSessions.map(session =>
                        session.id === sessionId
                            ? { ...session, status: 'completed' as const, completedAt: new Date() }
                            : session
                    ),
                    activeSessionId: state.activeSessionId === sessionId ? null : state.activeSessionId
                }));
            },

            pauseSession: (sessionId) => {
                set(state => ({
                    teachingSessions: state.teachingSessions.map(session =>
                        session.id === sessionId
                            ? { ...session, status: 'paused' as const }
                            : session
                    )
                }));
            },

            // Doubt Actions
            submitDoubt: (doubt) => {
                const id = `doubt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                const newDoubt: Doubt = {
                    ...doubt,
                    id,
                    status: 'pending',
                    createdAt: new Date()
                };

                set(state => ({
                    doubts: [...state.doubts, newDoubt]
                }));

                return id;
            },

            resolveDoubt: (doubtId, resolution, followUpQuestions) => {
                set(state => ({
                    doubts: state.doubts.map(doubt =>
                        doubt.id === doubtId
                            ? {
                                ...doubt,
                                status: 'resolved' as const,
                                resolution,
                                followUpQuestions,
                                resolvedAt: new Date()
                            }
                            : doubt
                    )
                }));
            },

            deleteDoubt: (doubtId) => {
                set(state => ({
                    doubts: state.doubts.filter(d => d.id !== doubtId)
                }));
            },

            // Getters
            getConversation: (conversationId) => {
                return get().conversations.find(c => c.id === conversationId);
            },

            getActiveConversation: () => {
                const { conversations, activeConversationId } = get();
                return conversations.find(c => c.id === activeConversationId);
            },

            getConversationsByExam: (examId) => {
                return get().conversations.filter(c => c.examId === examId);
            },

            getActiveSession: () => {
                const { teachingSessions, activeSessionId } = get();
                return teachingSessions.find(s => s.id === activeSessionId);
            },

            getPendingDoubts: () => {
                return get().doubts.filter(d => d.status === 'pending');
            }
        }),
        {
            name: 'ai-tutor-storage',
            version: 1,
            partialize: (state) => ({
                conversations: state.conversations,
                teachingSessions: state.teachingSessions,
                doubts: state.doubts
                // Don't persist active IDs - they reset on reload
            })
        }
    )
);
