import { useState, useRef } from 'react';
import { Clipboard, Zap, ArrowRight, X, ShieldCheck } from 'lucide-react';
import { detectKeyProvider, type ProviderKey } from '@/lib/key-vault-service';
import { cn } from '@/lib/utils';

interface KeyPasteDetectorProps {
    onDetected: (provider: ProviderKey, key: string) => void;
}

const PROVIDER_HINTS: Record<string, { label: string; hint: string; color: string }> = {
    groq: { label: 'Groq Key found', hint: 'Fast AI', color: 'text-orange-400' },
    openai: { label: 'OpenAI Key found', hint: 'High quality AI', color: 'text-blue-400' },
    youtube: { label: 'YouTube API found', hint: 'Search for videos', color: 'text-red-400' },
};

export function KeyPasteDetector({ onDetected }: KeyPasteDetectorProps) {
    const [value, setValue] = useState('');
    const [detectedProvider, setDetectedProvider] = useState<ProviderKey | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleInput = (v: string) => {
        const trimmed = v.trim();
        setValue(trimmed);
        setDetectedProvider(trimmed ? detectKeyProvider(trimmed) : null);
    };

    const handleApply = (target: ProviderKey) => {
        onDetected(target, value);
        setValue('');
        setDetectedProvider(null);
        if (inputRef.current) inputRef.current.value = '';
    };

    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText();
            handleInput(text);
            if (inputRef.current) { inputRef.current.value = text; }
        } catch { inputRef.current?.focus(); }
    };

    return (
        <div className="rounded-3xl border border-dashed border-white/10 bg-white/[0.01] p-6 hover:bg-white/[0.02] transition-all group">
            <div className="flex items-center gap-3 mb-5">
                <div className="p-2.5 rounded-2xl bg-white/[0.03] text-white/40 group-hover:text-white group-hover:bg-white/[0.06] transition-all">
                    <Zap className="w-4 h-4" />
                </div>
                <div>
                    <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em]">Quick Add</p>
                    <p className="text-xs font-bold text-white/90">Paste your key here</p>
                </div>
            </div>

            <div className="flex gap-2">
                <div className={cn('flex-1 relative rounded-2xl border bg-black transition-all h-12', detectedProvider ? 'border-emerald-500/20' : 'border-white/5')}>
                    <input
                        ref={inputRef}
                        type="text"
                        className="w-full h-full bg-transparent text-[13px] font-medium text-white placeholder:text-white/10 px-5 outline-none rounded-2xl"
                        placeholder="gsk_... / sk-... / AIzaSy..."
                        onChange={e => handleInput(e.target.value)}
                    />
                    {value && (
                        <button onClick={() => { setValue(''); setDetectedProvider(null); if (inputRef.current) inputRef.current.value = ''; }}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-white/20 hover:text-white transition-colors">
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>
                <button onClick={handlePaste}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-2xl border border-white/5 text-white/40 hover:text-white hover:bg-white/5 text-[11px] font-black uppercase tracking-widest whitespace-nowrap transition-all">
                    <Clipboard className="w-3.5 h-3.5" /> Paste
                </button>
            </div>

            {detectedProvider && value && (
                <div className="mt-4 rounded-2xl bg-white/[0.02] border border-white/5 p-4 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                            <div>
                                <p className={cn('text-xs font-black uppercase tracking-widest', PROVIDER_HINTS[detectedProvider]?.color)}>
                                    {PROVIDER_HINTS[detectedProvider]?.label}
                                </p>
                                <p className="text-[10px] text-white/20 font-medium">{PROVIDER_HINTS[detectedProvider]?.hint}</p>
                            </div>
                        </div>
                        <button onClick={() => handleApply(detectedProvider)}
                            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white text-black font-black text-[10px] uppercase tracking-widest hover:bg-white/90 transition-all active:scale-95 shadow-xl">
                            Save Key <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>
            )}

            {!value && (
                <div className="flex items-center justify-center gap-6 mt-4 opacity-20 group-hover:opacity-40 transition-opacity">
                    <div className="flex items-center gap-1.5">
                        <div className="w-1 h-1 rounded-full bg-orange-400" />
                        <span className="text-[9px] font-black uppercase tracking-tighter">Groq LPU</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <div className="w-1 h-1 rounded-full bg-blue-400" />
                        <span className="text-[9px] font-black uppercase tracking-tighter">OpenAI</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <div className="w-1 h-1 rounded-full bg-red-400" />
                        <span className="text-[9px] font-black uppercase tracking-tighter">YouTube API</span>
                    </div>
                </div>
            )}
        </div>
    );
}
