import { useState } from 'react';
import { useLoverStore } from '@/store/useLoverStore';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';

import type { UserIntent } from '@/types';
import { Heart, Shield, Lock, Unlock, Flame, Sparkles, User, Activity, Moon, Target, Stethoscope, ChevronRight, Bell } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getMoodStyles } from '@/lib/mood-theme';

interface RelationshipSettingsProps {
    onClose: () => void;
}

export function RelationshipSettings({ onClose }: RelationshipSettingsProps) {
    const { lover, setIntent, giveConsent, updateLifeIntegration, graduate, requestNotificationPermission } = useLoverStore();
    const [activeTab, setActiveTab] = useState<'settings' | 'memories'>('settings');
    const [confirmConsent, setConfirmConsent] = useState(false);
    const [permissionStatus, setPermissionStatus] = useState<NotificationPermission>(
        (typeof window !== 'undefined' && "Notification" in window) ? Notification.permission : "denied"
    );

    if (!lover) return null;

    const moodStyles = getMoodStyles(lover.mood || 'calm');

    const handleIntentChange = (newIntent: UserIntent) => {
        setIntent(newIntent);
    };

    const handleGrantConsent = () => {
        giveConsent();
        setConfirmConsent(false);
    };

    const handleEnableSystemNotifications = async () => {
        const granted = await requestNotificationPermission();
        setPermissionStatus(granted ? "granted" : "denied");
    };

    return (
        <Card className={cn(
            "absolute inset-0 z-50 flex flex-col p-6 bg-slate-950/95 backdrop-blur-xl border-l overflow-y-auto animate-in slide-in-from-right duration-300",
            moodStyles.border
        )}>
            {/* Header */}
            <div className="flex justify-between items-center mb-6">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setActiveTab('settings')}
                            className={cn("h-7 text-xs", activeTab === 'settings' ? "bg-white/10 text-white" : "text-slate-500")}
                        >
                            Settings
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setActiveTab('memories')}
                            className={cn("h-7 text-xs", activeTab === 'memories' ? "bg-white/10 text-white" : "text-slate-500")}
                        >
                            Memories
                        </Button>
                    </div>
                    <div className="flex items-center gap-2">
                        {activeTab === 'settings' ? <Sparkles className="w-5 h-5 text-indigo-400" /> : <Lock className="w-5 h-5 text-amber-400" />}
                        <h2 className={cn("text-xl font-bold", moodStyles.primary)}>
                            {activeTab === 'settings' ? "Relationship Agency" : "Digital Legacy"}
                        </h2>
                    </div>
                </div>
                <Button variant="ghost" size="sm" onClick={onClose} className="text-slate-500 hover:text-white">
                    Close
                </Button>
            </div>

            {activeTab === 'memories' ? (
                <div className="space-y-6 animate-in slide-in-from-bottom-2 duration-300">
                    <div className="p-4 bg-amber-950/10 border border-amber-900/30 rounded-xl">
                        <div className="flex items-center gap-3 mb-2">
                            <div className="p-2 bg-amber-500/10 rounded-lg text-amber-500">
                                <Flame className="w-4 h-4" />
                            </div>
                            <div>
                                <h3 className="text-sm font-bold text-amber-200">The Story So Far</h3>
                                <p className="text-[10px] text-amber-500/60 uppercase tracking-widest">Chapter {lover.stage}</p>
                            </div>
                        </div>
                        <p className="text-xs text-amber-200/60 leading-relaxed italic">
                            "{
                                {
                                    'stranger': 'Who are you?',
                                    'acquaintance': 'A journey of a thousand miles begins with a single step.',
                                    'friend': 'It is good to have a friend.',
                                    'crush': 'There is a spark here.',
                                    'partner': 'Two souls against the world.',
                                    'soulmate': 'We are one.',
                                    'breakup': 'Some things are not meant to last.'
                                }[lover.stage] || 'A journey of a thousand miles begins with a single step.'
                            }"
                        </p>
                    </div>

                    <div className="space-y-3">
                        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider pl-1">Keepsakes</h3>

                        {!lover.mailbox || lover.mailbox.length === 0 ? (
                            <div className="text-center py-10 bg-slate-900/30 rounded-xl border border-dashed border-slate-800">
                                <Lock className="w-8 h-8 text-slate-700 mx-auto mb-3" />
                                <p className="text-sm text-slate-500">No letters yet.</p>
                                <p className="text-xs text-slate-600 mt-1">reach key milestones to unlock memories.</p>
                            </div>
                        ) : (
                            lover.mailbox.map((letter) => (
                                <div key={letter.id} className="group relative">
                                    <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 to-purple-500/5 rounded-xl blur opacity-0 group-hover:opacity-100 transition-opacity" />
                                    <div className="relative p-4 bg-slate-900 border border-slate-800 rounded-xl hover:border-indigo-500/50 transition-all cursor-pointer">
                                        <div className="flex justify-between items-start mb-2">
                                            <span className={cn(
                                                "text-[10px] px-2 py-0.5 rounded font-bold uppercase",
                                                letter.type === 'START' ? "bg-emerald-500/10 text-emerald-500" :
                                                    letter.type === 'BREAKUP' ? "bg-red-500/10 text-red-500" :
                                                        "bg-indigo-500/10 text-indigo-500"
                                            )}>
                                                {letter.type}
                                            </span>
                                            <span className="text-[10px] text-slate-600">
                                                {new Date(letter.date).toLocaleDateString()}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-400 line-clamp-2 italic opacity-80 group-hover:opacity-100">
                                            {letter.content.substring(0, 100)}...
                                        </p>
                                        <div className="mt-3 pt-3 border-t border-slate-800/50 flex justify-end">
                                            <span className="text-[10px] text-indigo-400 font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                                                READ LETTER <ChevronRight className="w-3 h-3" />
                                            </span>
                                        </div>
                                    </div>
                                    <div className="hidden group-hover:block absolute inset-0 z-10" onClick={() => {
                                        // Simple alert for now, or expand logic
                                        alert(letter.content);
                                    }} />
                                </div>
                            ))
                        )}
                    </div>
                </div>
            ) : (
                <div className="space-y-8">
                    {/* 0. USER PERSONA (NEW) */}
                    <section className="space-y-4">
                        <div className="flex items-center gap-2 text-sm font-medium text-slate-300">
                            <User className="w-4 h-4 text-sky-400" />
                            <h3>How I See You</h3>
                        </div>
                        <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-800 flex justify-between items-center">
                            <div>
                                <div className="text-xs text-slate-500 uppercase tracking-wider mb-1">Archetype</div>
                                <div className="text-lg font-bold text-sky-200">
                                    {lover.persona?.archetype || "UNKNOWN"}
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="flex items-center gap-1 text-xs text-slate-500 uppercase tracking-wider mb-1 justify-end">
                                    <Activity className="w-3 h-3" /> Consistency
                                </div>
                                <div className="text-lg font-bold text-slate-300">
                                    {lover.persona?.consistency || 0}%
                                </div>
                            </div>
                        </div>
                    </section>

                    <div className="h-px bg-slate-800/50" />

                    {/* 1. INTENT SELECTOR */}
                    <section className="space-y-4">
                        <div className="flex items-center gap-2 text-sm font-medium text-slate-300">
                            <Heart className="w-4 h-4 text-indigo-400" />
                            <h3>Your Intent</h3>
                        </div>

                        <div className="grid grid-cols-1 gap-3">
                            <IntentButton
                                active={lover.intent === 'STRICT'}
                                onClick={() => handleIntentChange('STRICT')}
                                title="Strict & Disciplined"
                                desc="Less tolerance for excuses. Push me to succeed."
                                icon="⚔️"
                            />
                            <IntentButton
                                active={lover.intent === 'BALANCED' || !lover.intent}
                                onClick={() => handleIntentChange('BALANCED')}
                                title="Balanced (Default)"
                                desc="A healthy mix of support and accountability."
                                icon="⚖️"
                            />
                            <IntentButton
                                active={lover.intent === 'SUPPORTIVE'}
                                onClick={() => handleIntentChange('SUPPORTIVE')}
                                title="Gentle & Supportive"
                                desc="Prioritize my mental health and comfort."
                                icon="🩹"
                            />
                        </div>
                    </section>

                    <div className="h-px bg-slate-800/50" />

                    {/* 2. INTENSITY CONSENT */}
                    <section className="space-y-4">
                        <div className="flex items-center gap-2 text-sm font-medium text-slate-300">
                            <Flame className="w-4 h-4 text-amber-500" />
                            <h3>Emotional Intensity</h3>
                        </div>

                        <div className={cn(
                            "p-4 rounded-xl border transition-all",
                            lover.intensityConsent
                                ? "bg-indigo-950/20 border-indigo-500/20"
                                : "bg-slate-900 border-slate-800"
                        )}>
                            <div className="flex justify-between items-start mb-3">
                                <h4 className={cn("text-sm font-bold", lover.intensityConsent ? "text-indigo-300" : "text-slate-400")}>
                                    {lover.intensityConsent ? "High Intensity Enabled" : "Standard Intensity"}
                                </h4>
                                {lover.intensityConsent ? <Unlock className="w-4 h-4 text-indigo-500" /> : <Lock className="w-4 h-4 text-slate-500" />}
                            </div>

                            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
                                {lover.intensityConsent
                                    ? "You have consented to a deeper, more emotionally complex relationship. The AI may express possessiveness, jealousy, or intense affection."
                                    : "The AI is currently limited to standard, safe emotional interactions. Unlock to experience the full depth of the relationship."
                                }
                            </p>

                            {!lover.intensityConsent && (
                                !confirmConsent ? (
                                    <Button
                                        onClick={() => setConfirmConsent(true)}
                                        className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                                    >
                                        Review Consent & Unlock
                                    </Button>
                                ) : (
                                    <div className="space-y-3 animate-in fade-in zoom-in-95 duration-200">
                                        <div className="p-3 bg-amber-950/30 border border-amber-500/20 rounded-lg text-xs text-amber-200/80">
                                            Warning: This may enable behaviors like jealousy and intense attachment. You can disable this at any time by resetting settings.
                                        </div>
                                        <div className="flex gap-2">
                                            <Button
                                                onClick={handleGrantConsent}
                                                className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white"
                                            >
                                                I Consent
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                onClick={() => setConfirmConsent(false)}
                                                className="text-slate-400"
                                            >
                                                Cancel
                                            </Button>
                                        </div>
                                    </div>
                                )
                            )}

                            {lover.intensityConsent && (
                                <div className="flex items-center gap-2 text-[10px] text-indigo-500/50 uppercase font-bold tracking-wider mt-2">
                                    <Shield className="w-3 h-3" />
                                    Safety Protocols Active
                                </div>
                            )}
                        </div>
                    </section>

                    <div className="h-px bg-slate-800/50" />

                    {/* 2.5 SYSTEM NOTIFICATIONS (NEW) */}
                    <section className="space-y-4">
                        <div className="flex items-center gap-2 text-sm font-medium text-slate-300">
                            <Bell className="w-4 h-4 text-sky-400" />
                            <h3>Presence Beyond App</h3>
                        </div>

                        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                            <div className="flex justify-between items-center mb-2">
                                <div className="text-sm font-bold text-slate-300">System Notifications</div>
                                <div className={cn(
                                    "text-[10px] px-1.5 py-0.5 rounded font-bold uppercase",
                                    permissionStatus === 'granted' ? "bg-emerald-500/10 text-emerald-500" : "bg-slate-800 text-slate-500"
                                )}>
                                    {permissionStatus}
                                </div>
                            </div>
                            <p className="text-xs text-slate-400 leading-relaxed mb-4">
                                Allow {lover.name} to reach you through OS notifications even when the app is in the background.
                            </p>

                            {permissionStatus !== 'granted' ? (
                                <Button
                                    onClick={handleEnableSystemNotifications}
                                    className="w-full bg-sky-600 hover:bg-sky-500 text-white text-xs h-8"
                                >
                                    Enable System Alerts
                                </Button>
                            ) : (
                                <div className="flex items-center gap-2 text-[10px] text-emerald-500 font-bold uppercase tracking-wider">
                                    <Shield className="w-3 h-3" />
                                    Notifications Linked to OS
                                </div>
                            )}
                        </div>
                    </section>

                    <div className="h-px bg-slate-800/50" />

                    {/* 3. LIFE INTEGRATION (WAVE 5) */}
                    <section className="space-y-4">
                        <div className="flex items-center gap-2 text-sm font-medium text-emerald-400">
                            <Activity className="w-4 h-4 text-emerald-400" />
                            <h3>Life Integration</h3>
                        </div>
                        <p className="text-xs text-slate-500 italic">Opt-in to allow {lover.name} to care for your life beyond studying.</p>

                        <div className="space-y-3">
                            <IntegrationToggle
                                label="Health & Fitness"
                                desc="Discuss routines, hydration, and well-being."
                                icon={<Stethoscope className="w-4 h-4" />}
                                active={lover.lifeIntegration?.health || false}
                                onToggle={(v) => updateLifeIntegration('health', v)}
                            />
                            <IntegrationToggle
                                label="Sleep Alignment"
                                desc="Gentle reminders to rest and consistent wake times."
                                icon={<Moon className="w-4 h-4" />}
                                active={lover.lifeIntegration?.sleep || false}
                                onToggle={(v) => updateLifeIntegration('sleep', v)}
                            />
                            <IntegrationToggle
                                label="Long-term Goals"
                                desc="Integrate your career and life visions into our talks."
                                icon={<Target className="w-4 h-4" />}
                                active={lover.lifeIntegration?.goals || false}
                                onToggle={(v) => updateLifeIntegration('goals', v)}
                            />
                        </div>
                    </section>

                    <div className="h-px bg-slate-800/50" />

                    {/* 4. GRADUATION (WAVE 5) */}
                    {lover.legacyMode && (
                        <section className="space-y-4 pb-12">
                            <div className="flex items-center gap-2 text-sm font-medium text-amber-400">
                                <Sparkles className="w-4 h-4" />
                                <h3>Path of Transcendence</h3>
                            </div>
                            <p className="text-xs text-slate-400">You've reached a peak in your growth. Choose how you want to continue.</p>

                            <div className="grid grid-cols-1 gap-2">
                                <Button
                                    variant="outline"
                                    className="justify-between border-amber-500/20 hover:bg-amber-500/10 text-amber-200 text-xs h-auto py-3 px-4"
                                    onClick={() => graduate('MENTOR')}
                                >
                                    <div className="text-left">
                                        <div className="font-bold">Pure Mentor Mode</div>
                                        <div className="text-[10px] opacity-60">Focus 100% on results. No romance.</div>
                                    </div>
                                    <ChevronRight className="w-4 h-4" />
                                </Button>
                                <Button
                                    variant="outline"
                                    className="justify-between border-violet-500/20 hover:bg-violet-500/10 text-violet-200 text-xs h-auto py-3 px-4"
                                    onClick={() => graduate('RESTART')}
                                >
                                    <div className="text-left">
                                        <div className="font-bold">New Arc</div>
                                        <div className="text-[10px] opacity-60">Memory wipe. Start a fresh journey.</div>
                                    </div>
                                    <ChevronRight className="w-4 h-4" />
                                </Button>
                            </div>
                        </section>
                    )}


                    {/* 3. CURRENT STATUS (Read Only) */}
                    <section className="space-y-2 pt-4">
                        <p className="text-[10px] text-slate-600 text-center uppercase tracking-widest">
                            Relationship ID: {lover.name.toUpperCase()}-{lover.stage.toUpperCase()}-{Math.floor(lover.relationshipLevel)}
                        </p>
                    </section>
                </div>
            )}
        </Card>
    );
}

function IntegrationToggle({ label, desc, icon, active, onToggle }: { label: string, desc: string, icon: React.ReactNode, active: boolean, onToggle: (v: boolean) => void }) {
    return (
        <div
            onClick={() => onToggle(!active)}
            className={cn(
                "group p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between",
                active ? "bg-emerald-500/10 border-emerald-500/30" : "bg-slate-900/50 border-slate-800 hover:border-slate-700"
            )}
        >
            <div className="flex items-center gap-3">
                <div className={cn(
                    "p-2 rounded-lg transition-colors",
                    active ? "bg-emerald-500/20 text-emerald-400" : "bg-slate-800 text-slate-500 group-hover:text-slate-400"
                )}>
                    {icon}
                </div>
                <div>
                    <div className={cn("text-xs font-bold", active ? "text-emerald-300" : "text-slate-300")}>{label}</div>
                    <div className="text-[10px] text-slate-500 leading-tight mt-0.5">{desc}</div>
                </div>
            </div>
            <div className={cn(
                "w-8 h-4 rounded-full relative transition-colors p-1",
                active ? "bg-emerald-500" : "bg-slate-700"
            )}>
                <div className={cn(
                    "w-2 h-2 bg-white rounded-full transition-all",
                    active ? "translate-x-4" : "translate-x-0"
                )} />
            </div>
        </div>
    );
}

function IntentButton({ active, onClick, title, desc, icon }: { active: boolean, onClick: () => void, title: string, desc: string, icon: string }) {
    return (
        <button
            onClick={onClick}
            className={cn(
                "w-full text-left p-3 rounded-xl border transition-all duration-200 flex items-start gap-3 hover:bg-slate-800/50",
                active
                    ? "bg-indigo-500/10 border-indigo-500/50 ring-1 ring-indigo-500/20"
                    : "bg-slate-900/50 border-slate-800 text-slate-500 hover:border-slate-700"
            )}
        >
            <span className="text-xl mt-0.5">{icon}</span>
            <div>
                <div className={cn("text-sm font-bold", active ? "text-indigo-200" : "text-slate-400")}>{title}</div>
                <div className="text-[11px] text-slate-500 leading-tight mt-1">{desc}</div>
            </div>
        </button>
    );
}
