import { Activity, ShieldCheck, Zap } from 'lucide-react';

interface SystemHealthPanelProps {
    keyStatus: { groq: boolean; openai: boolean; youtube: boolean };
    preferredProvider: string;
}

export function SystemHealthPanel({ keyStatus }: SystemHealthPanelProps) {
    const aiCount = [keyStatus.groq, keyStatus.openai].filter(Boolean).length;

    return (
        <div className="rounded-3xl border border-white/5 bg-white/[0.02] overflow-hidden">
            <div className="p-6 border-b border-white/5">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-xl ${aiCount > 0 ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'}`}>
                            <Activity className="w-4 h-4" />
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em]">System Status</p>
                            <p className="text-xs font-bold text-white/90">
                                {aiCount > 0 ? 'Connected' : 'Offline'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="p-6 space-y-4">
                <div className="grid grid-cols-1 gap-2">
                    {[
                        { key: 'groq', label: 'Groq AI', active: keyStatus.groq },
                        { key: 'openai', label: 'OpenAI', active: keyStatus.openai },
                        { key: 'youtube', label: 'YouTube API', active: keyStatus.youtube },
                    ].map(({ key, label, active }) => (
                        <div key={key} className={`flex items-center justify-between p-3 rounded-2xl border transition-all ${active ? 'bg-white/[0.03] border-white/10' : 'bg-transparent border-white/5 opacity-50'}`}>
                            <div className="flex items-center gap-3">
                                <div className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-white/10'}`} />
                                <span className="text-xs font-bold text-white/70">{label}</span>
                            </div>
                            <span className={`text-[10px] font-black uppercase tracking-tighter ${active ? 'text-emerald-500' : 'text-white/20'}`}>
                                {active ? 'Active' : 'Missing'}
                            </span>
                        </div>
                    ))}
                </div>

                {!keyStatus.groq && (
                    <div className="p-3 rounded-xl bg-orange-500/5 border border-orange-500/10 flex items-center gap-2">
                        <Zap className="w-3 h-3 text-orange-400" />
                        <p className="text-[10px] font-bold text-orange-400/70 uppercase tracking-tighter">Add Groq for Speed</p>
                    </div>
                )}
            </div>
        </div>
    );
}
