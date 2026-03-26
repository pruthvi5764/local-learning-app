import type { LoverMood } from '../types';

interface MoodTheme {
    primary: string; // Text & Icon color
    border: string; // Border color
    bg: string; // Background tint
    glow: string; // Shadow/Glow effect
    animation: string; // Animation class
    label: string; // Display text
}

export const MOOD_THEMES: Record<LoverMood, MoodTheme> = {
    happy: {
        primary: 'text-amber-400',
        border: 'border-amber-500/30',
        bg: 'bg-amber-500/5',
        glow: 'shadow-amber-500/20',
        animation: 'animate-pulse-slow',
        label: 'Happy'
    },
    excited: {
        primary: 'text-fuchsia-400',
        border: 'border-fuchsia-500/30',
        bg: 'bg-fuchsia-500/5',
        glow: 'shadow-fuchsia-500/20',
        animation: 'animate-bounce-subtle',
        label: 'Excited'
    },
    calm: {
        primary: 'text-slate-300',
        border: 'border-slate-500/20',
        bg: 'bg-slate-500/5',
        glow: 'shadow-slate-500/5',
        animation: 'none',
        label: 'Calm'
    },
    anxious: {
        primary: 'text-violet-400',
        border: 'border-violet-500/30',
        bg: 'bg-violet-500/5',
        glow: 'shadow-violet-500/10',
        animation: 'animate-pulse',
        label: 'Anxious'
    },
    cold: {
        primary: 'text-cyan-200',
        border: 'border-cyan-900/40',
        bg: 'bg-cyan-950/30',
        glow: 'shadow-none',
        animation: 'none',
        label: 'Cold'
    },
    heartbroken: {
        primary: 'text-indigo-300',
        border: 'border-indigo-900/50',
        bg: 'bg-slate-950/80',
        glow: 'shadow-indigo-900/10',
        animation: 'animate-fade-slow',
        label: 'Heartbroken'
    },
    jealous: {
        primary: 'text-emerald-500',
        border: 'border-emerald-900/40',
        bg: 'bg-emerald-950/20',
        glow: 'shadow-emerald-900/10',
        animation: 'none',
        label: 'Jealous'
    }
};

export function getMoodStyles(mood: LoverMood): MoodTheme {
    return MOOD_THEMES[mood] || MOOD_THEMES['calm'];
}
