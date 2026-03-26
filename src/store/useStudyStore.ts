import { create } from 'zustand';
import type { StudyMode, StudyContext, AnalyzedChunk } from '../types';

interface StudyState {
    currentMode: StudyMode;
    studyContext: StudyContext | null;
    analyzedChunks: Record<string, AnalyzedChunk>; // Key: "pageId_mode" -> Chunk
    isAnalyzing: boolean;

    // Actions
    setMode: (mode: StudyMode) => void;
    setContext: (context: StudyContext) => void;
    addAnalyzedChunk: (pageId: string, mode: StudyMode, content: any) => void;
    setAnalyzing: (isAnalyzing: boolean) => void;
    getChunk: (pageId: string, mode: StudyMode) => AnalyzedChunk | null;
    clearSession: () => void;
}

export const useStudyStore = create<StudyState>((set, get) => ({
    currentMode: 'NOTES', // Default mode
    studyContext: null,
    analyzedChunks: {},
    isAnalyzing: false,

    setMode: (mode) => set({ currentMode: mode }),

    setContext: (context) => set({ studyContext: context }),

    addAnalyzedChunk: (pageId, mode, content) => set((state) => ({
        analyzedChunks: {
            ...state.analyzedChunks,
            [`${pageId}_${mode}`]: {
                id: pageId,
                mode,
                content,
                timestamp: Date.now()
            }
        }
    })),

    setAnalyzing: (isAnalyzing) => set({ isAnalyzing }),

    getChunk: (pageId, mode) => {
        const key = `${pageId}_${mode}`;
        return get().analyzedChunks[key] || null;
    },

    clearSession: () => set({
        studyContext: null,
        analyzedChunks: {},
        isAnalyzing: false,
        currentMode: 'NOTES'
    })
}));
