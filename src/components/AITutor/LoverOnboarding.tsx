import { useState } from 'react';
import { useLoverStore } from '@/store/useLoverStore';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Heart, Shield, Flame, VenetianMask, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { LoverArchetype } from '@/types';


export function LoverOnboarding({ onComplete }: { onComplete: () => void }) {
    const { chooseLover } = useLoverStore();
    const [name, setName] = useState('');
    const [step, setStep] = useState<'intro' | 'select' | 'name'>('intro');
    const [selectedArchetype, setSelectedArchetype] = useState<LoverArchetype | null>(null);

    const handleFinish = () => {
        if (!selectedArchetype || !name.trim()) return;
        chooseLover(selectedArchetype, name);
        onComplete();
    };

    if (step === 'intro') {
        return (
            <div className="absolute inset-0 z-[60] bg-black/80 backdrop-blur-2xl flex items-center justify-center p-4">
                <Card className="w-full max-w-md bg-slate-950/40 border-white/10 p-10 text-center animate-in zoom-in-95 duration-500 relative overflow-hidden ring-1 ring-white/5">
                    <div className="absolute -top-24 -left-24 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl" />
                    <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-purple-500/10 rounded-full blur-3xl" />

                    <div className="w-24 h-24 rounded-3xl bg-indigo-500/10 flex items-center justify-center mx-auto mb-8 border border-indigo-500/20 shadow-2xl shadow-indigo-500/10 rotate-3">
                        <Heart className="w-12 h-12 text-indigo-400 fill-indigo-400/20" />
                    </div>

                    <h2 className="text-3xl font-black text-white mb-4 tracking-tight leading-tight">
                        Neuro-Adaptive <br />
                        <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-purple-400">Companion</span>
                    </h2>

                    <p className="text-slate-400 mb-10 leading-relaxed text-sm">
                        Experience a companion that adapts to your discipline.
                        Their sync level is driven by your consistency.
                    </p>

                    <Button
                        onClick={() => setStep('select')}
                        className="w-full h-14 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-2xl shadow-xl shadow-indigo-500/20 transition-all active:scale-95"
                    >
                        START CALIBRATION
                    </Button>
                </Card>
            </div>
        );
    }

    if (step === 'select') {
        return (
            <div className="absolute inset-0 z-[60] bg-black/80 backdrop-blur-2xl flex items-center justify-center p-4">
                <Card className="w-full max-w-2xl bg-slate-950/40 border-white/10 p-8 animate-in slide-in-from-right duration-500 ring-1 ring-white/5">
                    <h2 className="text-2xl font-black text-white mb-8 text-center tracking-tight">Select Personality Core</h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                        {[
                            { id: 'soft', title: 'Soft Romantic', desc: 'Gentle and supportive. Low drama.', color: 'indigo', icon: Heart },
                            { id: 'tsundere', title: 'Tsundere', desc: 'Strict at first, sweet later. High challenge.', color: 'blue', icon: VenetianMask },
                            { id: 'realistic', title: 'Realistic Partner', desc: 'Mature and grounded. India-centric tone.', color: 'emerald', icon: User },
                            { id: 'possessive', title: 'Intense Lover', desc: 'Demanding and passionate. High focus.', color: 'rose', icon: Flame }
                        ].map((core) => (
                            <div
                                key={core.id}
                                onClick={() => setSelectedArchetype(core.id as LoverArchetype)}
                                className={cn(
                                    "p-5 rounded-2xl border transition-all duration-300 cursor-pointer group",
                                    selectedArchetype === core.id
                                        ? "bg-white/10 border-indigo-500/50 ring-1 ring-indigo-500/30"
                                        : "bg-white/5 border-white/5 hover:bg-white/10"
                                )}
                            >
                                <div className="flex items-center gap-4">
                                    <div className={cn(
                                        "p-3 rounded-xl transition-colors duration-500",
                                        selectedArchetype === core.id ? "bg-indigo-500/20 text-indigo-400" : "bg-white/5 text-slate-400 group-hover:text-slate-200"
                                    )}>
                                        <core.icon className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-white text-sm">{core.title}</h4>
                                        <p className="text-[10px] text-slate-500 leading-snug mt-0.5">{core.desc}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="flex gap-4">
                        <Button variant="ghost" onClick={() => setStep('intro')} className="flex-1 rounded-xl text-slate-400">Back</Button>
                        <Button
                            disabled={!selectedArchetype}
                            onClick={() => setStep('name')}
                            className="flex-[2] h-12 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-bold"
                        >
                            Next Module
                        </Button>
                    </div>
                </Card>
            </div>
        );
    }

    return (
        <div className="absolute inset-0 z-[60] bg-black/80 backdrop-blur-2xl flex items-center justify-center p-4">
            <Card className="w-full max-w-md bg-slate-950/40 border-white/10 p-10 animate-in slide-in-from-right duration-500 ring-1 ring-white/5">
                <h2 className="text-2xl font-black text-white mb-8 text-center tracking-tight">Identity Assignment</h2>

                <div className="mb-10">
                    <Input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Assign Name..."
                        className="bg-white/5 border-white/10 text-white text-center text-2xl py-8 rounded-2xl focus:border-indigo-500/50 transition-all font-black"
                        autoFocus
                    />
                </div>

                <div className="flex gap-4">
                    <Button variant="ghost" onClick={() => setStep('select')} className="flex-1 rounded-xl text-slate-400">Back</Button>
                    <Button
                        disabled={!name.trim()}
                        onClick={handleFinish}
                        className="flex-[2] h-12 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-bold shadow-lg shadow-indigo-500/20"
                    >
                        Initialize Link
                    </Button>
                </div>
            </Card>
        </div>
    );
}
