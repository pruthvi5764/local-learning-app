/**
 * ApiKeyCard — Phase 3 Profile Component
 * Displays a single provider's key status with live validation UX.
 * Minimalist Command Center Aesthetic.
 */

import { useState } from 'react';
import { ShieldCheck, ShieldAlert, ShieldX, Loader2, Eye, EyeOff, ExternalLink, Trash2, CheckCircle2, XCircle, Settings2, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { validateApiKey, type ProviderKey } from '@/lib/key-vault-service';
import { cn } from '@/lib/utils';

type KeyStatus = 'connected' | 'missing' | 'invalid' | 'validating';

interface ApiKeyCardProps {
    provider: ProviderKey;
    label: string;
    description: string;
    placeholder: string;
    getKeyUrl: string;
    color: string;
    icon: React.ReactNode;
    status: KeyStatus;
    validatedMeta?: string;
    validatedAt?: number;
    onSave: (key: string) => Promise<void>;
    onDelete: () => void;
}

const colorMap: Record<string, { accent: string; glow: string; soft: string }> = {
    orange: {
        accent: 'text-orange-400',
        glow: 'shadow-[0_0_15px_rgba(251,146,60,0.15)]',
        soft: 'bg-orange-500/5',
    },
    blue: {
        accent: 'text-blue-400',
        glow: 'shadow-[0_0_15px_rgba(96,165,250,0.15)]',
        soft: 'bg-blue-500/5',
    },
    red: {
        accent: 'text-red-400',
        glow: 'shadow-[0_0_15px_rgba(248,113,113,0.15)]',
        soft: 'bg-red-500/5',
    },
};

export function ApiKeyCard({
    provider, label, description, placeholder, getKeyUrl,
    color, icon, status, validatedMeta, validatedAt,
    onSave, onDelete,
}: ApiKeyCardProps) {
    const [inputValue, setInputValue] = useState('');
    const [showInput, setShowInput] = useState(false);
    const [showKey, setShowKey] = useState(false);
    const [localStatus, setLocalStatus] = useState<KeyStatus>(status);
    const [validationMsg, setValidationMsg] = useState('');
    const [saving, setSaving] = useState(false);
    const c = colorMap[color] || colorMap.blue;

    const handleSaveAndValidate = async () => {
        if (!inputValue.trim()) return;
        setSaving(true);
        setLocalStatus('validating');
        setValidationMsg('');

        try {
            const result = await validateApiKey(provider, inputValue.trim());
            if (result.valid) {
                setValidationMsg(result.message);
                setLocalStatus('connected');
                await onSave(inputValue.trim());
                setInputValue('');
                setShowInput(false);
            } else {
                setValidationMsg(result.message);
                setLocalStatus('invalid');
            }
        } catch (err: any) {
            setValidationMsg('Connection failed.');
            setLocalStatus('invalid');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = () => {
        setLocalStatus('missing');
        setValidationMsg('');
        setInputValue('');
        setShowInput(false);
        onDelete();
    };

    const currentStatus = localStatus !== status ? localStatus : status;

    const StatusIndicator = () => {
        if (currentStatus === 'connected') return (
            <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-emerald-500">
                <div className="w-1 h-1 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,1)]" /> Connected
            </div>
        );
        if (currentStatus === 'validating') return (
            <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-white/40">
                <Loader2 className="w-2.5 h-2.5 animate-spin" /> Checking
            </div>
        );
        if (currentStatus === 'invalid') return (
            <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-red-500">
                <div className="w-1 h-1 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,1)]" /> Invalid
            </div>
        );
        return (
            <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-white/10">
                <div className="w-1 h-1 rounded-full bg-white/10" /> Not Set
            </div>
        );
    };

    return (
        <div className={cn(
            'group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/5 p-4 transition-all duration-500',
            'bg-white/[0.02] hover:bg-white/[0.04]',
            currentStatus === 'connected' && 'border-white/10'
        )}>
            {/* Status light */}
            <div className="absolute top-0 right-0 w-24 h-24 bg-white/[0.01] rounded-full blur-2xl -mr-12 -mt-12 pointer-events-none group-hover:bg-white/[0.02] transition-colors" />

            <div className="relative space-y-3">
                {/* Header */}
                <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center border border-white/5 transition-all group-hover:scale-105', c.soft, c.accent)}>
                            {icon}
                        </div>
                        <div>
                            <p className="text-[11px] font-black uppercase tracking-wider text-white/80">{label}</p>
                            <p className="text-[9px] text-white/30 font-medium">{description}</p>
                        </div>
                    </div>
                    <StatusIndicator />
                </div>

                {/* Meta info */}
                {currentStatus === 'connected' && !showInput && (
                    <div className="flex items-center gap-3 py-1.5 border-y border-white/5">
                        {validatedMeta && (
                            <div className="flex flex-col">
                                <span className="text-[7px] font-black text-white/20 uppercase tracking-tighter">Model</span>
                                <span className="text-[9px] font-bold text-white/60 truncate max-w-[80px]">{validatedMeta.split('—')[1] || validatedMeta}</span>
                            </div>
                        )}
                        <div className="w-px h-4 bg-white/5" />
                        <div className="flex flex-col">
                            <span className="text-[7px] font-black text-white/20 uppercase tracking-tighter">Updated</span>
                            <span className="text-[9px] font-bold text-white/60">{validatedAt ? new Date(validatedAt).toLocaleDateString() : 'Active'}</span>
                        </div>
                    </div>
                )}

                {/* Validation message */}
                {validationMsg && (
                    <div className={cn(
                        'flex items-center gap-2 text-[10px] font-bold p-3 rounded-2xl animate-in fade-in zoom-in-95 duration-300',
                        currentStatus === 'connected' ? 'bg-emerald-500/5 text-emerald-400 border border-emerald-500/10' : 'bg-red-500/5 text-red-400 border border-red-500/10'
                    )}>
                        {currentStatus === 'connected' ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <XCircle className="w-3.5 h-3.5 shrink-0" />}
                        {validationMsg}
                    </div>
                )}

                {/* Input area */}
                {showInput && (
                    <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-300">
                        <div className="relative">
                            <Input
                                type={showKey ? 'text' : 'password'}
                                value={inputValue}
                                onChange={e => setInputValue(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && handleSaveAndValidate()}
                                placeholder={placeholder}
                                className="h-9 bg-black border-white/10 rounded-xl pr-8 text-[12px] font-medium placeholder:text-white/10 transition-all focus:ring-1 focus:ring-white/20"
                                autoFocus
                            />
                            <button
                                type="button"
                                onClick={() => setShowKey(v => !v)}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/20 hover:text-white transition-colors"
                            >
                                {showKey ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                            </button>
                        </div>
                        <div className="flex gap-2">
                            <Button
                                size="sm"
                                onClick={handleSaveAndValidate}
                                disabled={!inputValue.trim() || saving}
                                className="h-8 flex-1 bg-white text-black font-black text-[9px] uppercase tracking-widest rounded-lg hover:bg-white/90 active:scale-95 transition-all"
                            >
                                {saving ? <Loader2 className="w-2.5 h-2.5 animate-spin mr-2" /> : <ShieldCheck className="w-2.5 h-2.5 mr-2" />}
                                Save Key
                            </Button>
                            <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => { setShowInput(false); setInputValue(''); setValidationMsg(''); }}
                                className="h-8 px-3 rounded-lg text-[9px] font-black uppercase tracking-widest text-white/20 hover:text-white hover:bg-white/5 transition-all"
                            >
                                Cancel
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            {/* Action buttons */}
            {!showInput && (
                <div className="flex items-center gap-1.5 mt-4 relative z-10">
                    {currentStatus === 'missing' || currentStatus === 'invalid' ? (
                        <Button
                            size="sm"
                            onClick={() => setShowInput(true)}
                            className="h-8 flex-1 bg-white/[0.03] border border-white/5 rounded-lg text-[9px] font-black uppercase tracking-widest text-white/60 hover:bg-white/10 hover:text-white transition-all"
                        >
                            <KeyRound className="w-2.5 h-2.5 mr-1.5" /> Add Key
                        </Button>
                    ) : (
                        <Button
                            size="sm"
                            onClick={() => setShowInput(true)}
                            className="h-8 flex-1 bg-white/[0.03] border border-white/5 rounded-lg text-[9px] font-black uppercase tracking-widest text-white/40 hover:bg-white/10 hover:text-white transition-all"
                        >
                            <Settings2 className="w-2.5 h-2.5 mr-1.5" /> Edit
                        </Button>
                    )}
                    
                    <a
                        href={getKeyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/[0.03] border border-white/5 text-white/20 hover:text-white hover:bg-white/10 transition-all"
                        title="Get API Key"
                    >
                        <ExternalLink className="w-3 h-3" />
                    </a>

                    {currentStatus === 'connected' && (
                        <button
                            onClick={handleDelete}
                            className="w-8 h-8 flex items-center justify-center rounded-lg bg-red-500/[0.02] border border-red-500/5 text-red-500/20 hover:text-red-500 hover:bg-red-500/10 transition-all"
                            title="Remove Key"
                        >
                            <Trash2 className="w-3 h-3" />
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
