/**
 * Profile — Phase 3 Complete Redesign
 * Command Center with Key Vault management, smart paste, and system health.
 */

import { useState, useEffect, useCallback } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { User, Settings, Cpu, CheckCircle2, Loader2, Brain, Youtube } from 'lucide-react';
import { toast } from 'sonner';

import { ApiKeyCard } from '@/components/profile/ApiKeyCard';
import { KeyPasteDetector } from '@/components/profile/KeyPasteDetector';
import { SystemHealthPanel } from '@/components/profile/SystemHealthPanel';
import {
    saveApiKeys, loadApiKeys, deleteApiKey,
    getKeyStatus, type ProviderKey, type ApiKeyVault
} from '@/lib/key-vault-service';

// Groq SVG icon
const GroqIcon = () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
        <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm0 4a6 6 0 110 12A6 6 0 0112 6z" />
    </svg>
);

const PROVIDER_CONFIG = {
    groq: {
        label: 'Groq',
        description: 'Ultra-fast LPU inference — FREE tier',
        placeholder: 'gsk_...',
        getKeyUrl: 'https://console.groq.com/keys',
        color: 'orange',
        icon: <GroqIcon />,
    },
    openai: {
        label: 'OpenAI',
        description: 'GPT-4o and latest models',
        placeholder: 'sk-...',
        getKeyUrl: 'https://platform.openai.com/api-keys',
        color: 'blue',
        icon: <Brain className="w-5 h-5" />,
    },
    youtube: {
        label: 'YouTube API',
        description: 'Powers video search & discovery',
        placeholder: 'AIzaSy...',
        getKeyUrl: 'https://console.cloud.google.com/apis/library/youtube.googleapis.com',
        color: 'red',
        icon: <Youtube className="w-5 h-5" />,
    },
} as const;

export const Profile = () => {
    const user = useAppStore(state => state.user);
    const setUser = useAppStore(state => state.setUser);
    const aiSettings = useAppStore(state => state.aiSettings);
    const setAISettings = useAppStore(state => state.setAISettings);
    const [name, setName] = useState(user?.displayName || '');
    const [savingProfile, setSavingProfile] = useState(false);

    // Key vault state
    const [vault, setVault] = useState<ApiKeyVault>({});
    const [keyMeta, setKeyMeta] = useState<Record<ProviderKey, string>>({} as any);
    const [keyDates, setKeyDates] = useState<Record<ProviderKey, number>>({} as any);
    const [vaultLoading, setVaultLoading] = useState(false);

    // Load keys from Firestore on mount
    useEffect(() => {
        if (!user?.uid) return;
        setVaultLoading(true);
        loadApiKeys(user.uid)
            .then(keys => {
                setVault(keys);
                // Populate the zustand store so AI services can use them immediately
                setAISettings({
                    groqApiKey: keys.groqKey || aiSettings.groqApiKey,
                    openaiApiKey: keys.openaiKey || aiSettings.openaiApiKey,
                    youtubeApiKey: keys.youtubeKey || aiSettings.youtubeApiKey,
                    youtubeOAuthToken: keys.youtubeOAuthToken || aiSettings.youtubeOAuthToken,
                    youtubeOAuthEmail: keys.youtubeOAuthEmail || aiSettings.youtubeOAuthEmail,
                    youtubeTokenExpiry: keys.youtubeTokenExpiry || aiSettings.youtubeTokenExpiry,
                });
            })
            .catch(err => {
                console.warn('Failed to load keys from vault:', err);
                toast.error('Could not load saved keys from cloud.');
            })
            .finally(() => setVaultLoading(false));
    }, [user?.uid]);

    const handleSaveKey = useCallback(async (provider: ProviderKey, key: string) => {
        if (!user?.uid) {
            toast.error('You must be logged in to save keys.');
            return;
        }
        const fieldMap: Record<ProviderKey, keyof ApiKeyVault> = {
            groq: 'groqKey', openai: 'openaiKey', youtube: 'youtubeKey',
        };
        const field = fieldMap[provider];

        await saveApiKeys(user.uid, { [field]: key });

        // Update local vault state
        setVault(prev => ({ ...prev, [field]: key }));
        setKeyDates(prev => ({ ...prev, [provider]: Date.now() }));

        // Update zustand store so AI services pick it up immediately
        const storeMap: Record<ProviderKey, Record<string, string>> = {
            groq: { groqApiKey: key },
            openai: { openaiApiKey: key },
            youtube: { youtubeApiKey: key },
        };
        setAISettings(storeMap[provider]);

        toast.success(`${PROVIDER_CONFIG[provider].label} key saved!`, {
            description: 'Encrypted and stored securely in the cloud.',
        });
    }, [user?.uid, setAISettings]);

    const handleDeleteKey = useCallback(async (provider: ProviderKey) => {
        if (!user?.uid) return;
        const fieldMap: Record<ProviderKey, keyof ApiKeyVault> = {
            groq: 'groqKey', openai: 'openaiKey', youtube: 'youtubeKey',
        };
        await deleteApiKey(user.uid, fieldMap[provider]);
        setVault(prev => { const next = { ...prev }; delete next[fieldMap[provider]]; return next; });
        toast.success(`${PROVIDER_CONFIG[provider].label} key removed.`);
    }, [user?.uid]);

    const handleSmartPaste = useCallback(async (provider: ProviderKey, key: string) => {
        await handleSaveKey(provider, key);
    }, [handleSaveKey]);

    const keyStatus = getKeyStatus(vault);

    const handleSaveProfile = async () => {
        if (user) {
            setSavingProfile(true);
            setUser({ ...user, displayName: name });
            await new Promise(r => setTimeout(r, 400));
            setSavingProfile(false);
            toast.success('Profile updated!');
        }
    };

    return (
        <div className="p-0 md:p-8 md:space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-1000 pb-24">
            {/* Header */}
            <div className="flex flex-col gap-1 px-6 mb-8 md:mb-0" style={{ paddingTop: 'calc(1.5rem + var(--safe-area-inset-top))' }}>
                <h1 className="text-3xl font-extrabold tracking-tight text-white">
                    Settings
                </h1>
                <p className="text-sm text-white/50 font-medium">
                    Manage your AI settings and account details.
                </p>
            </div>

            <Tabs defaultValue="ai" className="space-y-8">
                <div className="px-6 md:px-0">
                    <TabsList className="bg-white/[0.03] backdrop-blur-md border border-white/10 p-1 rounded-full w-fit">
                        <TabsTrigger value="ai" className="rounded-full px-6 py-2 text-xs font-semibold uppercase tracking-widest transition-all data-[state=active]:bg-white data-[state=active]:text-black">
                            AI Keys
                        </TabsTrigger>
                        <TabsTrigger value="profile" className="rounded-full px-6 py-2 text-xs font-semibold uppercase tracking-widest transition-all data-[state=active]:bg-white data-[state=active]:text-black">
                            Profile
                        </TabsTrigger>
                        <TabsTrigger value="preferences" className="rounded-full px-6 py-2 text-xs font-semibold uppercase tracking-widest transition-all data-[state=active]:bg-white data-[state=active]:text-black">
                            More
                        </TabsTrigger>
                    </TabsList>
                </div>

                {/* ─── AI KEYS TAB ─────────────────────────────────────────────────────── */}
                <TabsContent value="ai" className="space-y-6 px-6 md:px-0 focus-visible:outline-none">
                    {vaultLoading && (
                        <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/[0.03] border border-white/10 animate-pulse">
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-white/40" />
                            <p className="text-xs text-white/40 font-medium uppercase tracking-tighter">Loading keys...</p>
                        </div>
                    )}

                    <div className="space-y-8">
                        {/* Provider list: Clean and Simple */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {(Object.keys(PROVIDER_CONFIG) as ProviderKey[]).map(provider => {
                                const fieldMap: Record<ProviderKey, keyof ApiKeyVault> = {
                                    groq: 'groqKey', openai: 'openaiKey', youtube: 'youtubeKey',
                                };
                                const hasKey = !!vault[fieldMap[provider]];
                                return (
                                    <ApiKeyCard
                                        key={provider}
                                        provider={provider}
                                        {...PROVIDER_CONFIG[provider]}
                                        status={hasKey ? 'connected' : 'missing'}
                                        validatedAt={keyDates[provider]}
                                        validatedMeta={keyMeta[provider]}
                                        onSave={key => handleSaveKey(provider, key)}
                                        onDelete={() => handleDeleteKey(provider)}
                                    />
                                );
                            })}
                        </div>

                        {/* Quick Add and Preferences */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                            <KeyPasteDetector onDetected={handleSmartPaste} />
                            
                            <div className="rounded-3xl border border-white/5 bg-white/[0.02] p-6 flex flex-col justify-between gap-6 min-h-[140px]">
                                <div className="space-y-1">
                                    <p className="text-sm font-bold text-white/90">Default AI Model</p>
                                    <p className="text-xs text-white/40">Which service to use for questions.</p>
                                </div>
                                
                                <Select
                                    value={aiSettings.provider}
                                    onValueChange={(val: any) => setAISettings({ ...aiSettings, provider: val })}
                                >
                                    <SelectTrigger className="h-10 w-full bg-black border-white/10 text-white rounded-xl hover:bg-white/5 transition-colors">
                                        <SelectValue placeholder="Select Provider" />
                                    </SelectTrigger>
                                    <SelectContent className="bg-[#0A0A0A] border-white/10 text-white rounded-2xl overflow-hidden shadow-2xl">
                                        <SelectItem value="groq" className="py-2.5 hover:bg-white/5 cursor-pointer text-xs">⚡ Groq (Llama 3.3)</SelectItem>
                                        <SelectItem value="openai" className="py-2.5 hover:bg-white/5 cursor-pointer text-xs">🧠 OpenAI (GPT-4o)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </div>
                </TabsContent>

                {/* ─── IDENTITY TAB ───────────────────────────────────────────────────── */}
                <TabsContent value="profile" className="max-w-2xl px-6 md:px-0 focus-visible:outline-none">
                    <div className="rounded-3xl border border-white/5 bg-white/[0.02] overflow-hidden">
                        <div className="p-8 space-y-8">
                            <div className="flex items-center gap-6">
                                <div className="relative group">
                                    <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-cyan-500 rounded-full opacity-20 group-hover:opacity-40 transition-opacity blur" />
                                    <img 
                                        src={user?.photoURL || 'https://api.dicebear.com/7.x/avataaars/svg?seed=neural'} 
                                        alt="avatar" 
                                        className="relative w-20 h-20 rounded-full border-2 border-white/10 object-cover" 
                                    />
                                </div>
                                <div className="space-y-1">
                                    <h3 className="text-xl font-bold text-white">{user?.displayName || 'Explorer'}</h3>
                                    <p className="text-sm text-white/40">{user?.email}</p>
                                </div>
                            </div>

                            <div className="grid gap-6">
                                <div className="space-y-2">
                                    <Label className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] ml-1">Your Name</Label>
                                    <Input
                                        value={name}
                                        onChange={e => setName(e.target.value)}
                                        className="h-12 bg-black border-white/10 rounded-2xl focus:ring-1 focus:ring-white/20 transition-all"
                                        placeholder="Name your identity"
                                    />
                                </div>
                                
                                <Button 
                                    onClick={handleSaveProfile} 
                                    disabled={savingProfile} 
                                    className="h-12 rounded-2xl bg-white text-black font-bold hover:bg-white/90 transition-all active:scale-[0.98]"
                                >
                                    {savingProfile ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                                    Save Profile
                                </Button>
                            </div>
                        </div>
                    </div>
                </TabsContent>

                {/* ─── TUNING TAB ─────────────────────────────────────────────────────── */}
                <TabsContent value="preferences" className="px-6 md:px-0 focus-visible:outline-none">
                    <div className="rounded-3xl border border-white/5 bg-white/[0.02] p-12 text-center space-y-4">
                        <div className="w-16 h-16 rounded-full bg-white/[0.03] border border-white/5 flex items-center justify-center mx-auto text-white/20">
                            <Settings className="w-8 h-8" />
                        </div>
                        <div className="space-y-2">
                            <h3 className="text-lg font-bold text-white">App Settings</h3>
                            <p className="text-sm text-white/40 max-w-sm mx-auto font-medium">More customization options are coming soon.</p>
                        </div>
                    </div>
                </TabsContent>
            </Tabs>
        </div>
    );
};

export default Profile;
