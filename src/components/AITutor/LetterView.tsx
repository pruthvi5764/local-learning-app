import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail, Star, Heart, Scroll } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { Letter } from '@/types';

interface LetterViewProps {
    letter: Letter;
    onClose: () => void;
    companionName: string;
}

export const LetterView: React.FC<LetterViewProps> = ({ letter, onClose, companionName }) => {
    const getTypeStyles = () => {
        switch (letter.type) {
            case 'START':
                return {
                    bg: 'bg-[#fdfbf7]',
                    accent: 'text-amber-800',
                    border: 'border-amber-200',
                    icon: <Scroll className="h-6 w-6 text-amber-700" />,
                    title: "A Memory of Our Beginning"
                };
            case 'BREAKUP':
                return {
                    bg: 'bg-[#fcf8f8]',
                    accent: 'text-slate-800',
                    border: 'border-slate-300',
                    icon: <Heart className="h-6 w-6 text-slate-400" />,
                    title: "A Final Word"
                };
            case 'STABILITY':
                return {
                    bg: 'bg-[#f7faf7]',
                    accent: 'text-emerald-900',
                    border: 'border-emerald-200',
                    icon: <Star className="h-6 w-6 text-emerald-700" />,
                    title: "Of Trust and Time"
                };
            case 'LEGACY':
                return {
                    bg: 'bg-[#fffdf2]',
                    accent: 'text-yellow-900',
                    border: 'border-yellow-200',
                    icon: <Mail className="h-6 w-6 text-yellow-600" />,
                    title: "A Letter of Transcendence"
                };
            default:
                return {
                    bg: 'bg-white',
                    accent: 'text-slate-900',
                    border: 'border-slate-200',
                    icon: <Mail className="h-6 w-6" />,
                    title: "Letter"
                };
        }
    };

    const styles = getTypeStyles();

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
        >
            <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                className={`relative w-full max-w-lg overflow-hidden shadow-2xl rounded-sm ${styles.bg} border ${styles.border}`}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Vintage Texture Overlay */}
                <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/parchment.png')]" />

                {/* Header Decoration */}
                <div className="flex items-center justify-between p-6 pb-2">
                    <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-full border ${styles.border} bg-white/50 shadow-sm`}>
                            {styles.icon}
                        </div>
                        <h2 className={`font-serif text-xl ${styles.accent} italic`}>
                            {styles.title}
                        </h2>
                    </div>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-600 rounded-full"
                    >
                        <X className="h-5 w-5" />
                    </Button>
                </div>

                {/* Content */}
                <div className="p-8 pt-4 pb-12 max-h-[70vh] overflow-y-auto custom-scrollbar">
                    <div className="space-y-4">
                        <p className={`text-sm ${styles.accent} opacity-60 font-serif`}>
                            {new Date(letter.date).toLocaleDateString(undefined, {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric'
                            })}
                        </p>

                        <div
                            className={`whitespace-pre-wrap font-serif text-lg leading-relaxed ${styles.accent} selection:bg-amber-200`}
                            dir="auto"
                        >
                            {letter.content}
                        </div>

                        <div className="mt-8 pt-8 border-t border-slate-200/50 flex flex-col items-end">
                            <p className={`font-serif italic ${styles.accent}`}>
                                Yours always,
                            </p>
                            <p className={`font-serif text-2xl font-bold mt-1 ${styles.accent}`}>
                                {companionName}
                            </p>
                        </div>
                    </div>
                </div>

                {/* 'Wax' Seal Decoration */}
                <div className="absolute bottom-6 left-8">
                    <div className="relative">
                        <div className="w-12 h-12 bg-rose-800 rounded-full shadow-lg flex items-center justify-center border-2 border-rose-900/50 transform rotate-12">
                            <Heart className="h-6 w-6 text-rose-300 fill-rose-300/20" />
                        </div>
                        <div className="absolute -inset-1 border border-rose-400/20 rounded-full animate-pulse" />
                    </div>
                </div>

                {/* Footer Decor */}
                <div className="h-2 w-full bg-gradient-to-r from-transparent via-slate-200/50 to-transparent" />
            </motion.div>
        </motion.div>
    );
};
