import { useState, useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { Bot, X, ExternalLink, Loader2, Sparkles, CheckCircle2, XCircle, Brain, Youtube, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import { connectGoogleYouTube } from '@/lib/google-oauth-service';
import { saveApiKeys } from '@/lib/key-vault-service';
import { clipboardMonitor } from '@/lib/clipboard-monitor';

export const SetupCompanion = () => {
    const { aiSettings, setAISettings, isSetupCompanionOpen, closeSetupCompanion } = useAppStore();
    const [isVerifying, setIsVerifying] = useState<string | null>(null);

    const hasGroq = !!aiSettings.groqApiKey;
    const hasOpenAI = !!aiSettings.openaiApiKey;
    const hasYoutube = !!aiSettings.youtubeOAuthToken || !!aiSettings.youtubeApiKey;

    useEffect(() => {
        if (!isSetupCompanionOpen) return;
        
        const unsubscribe = clipboardMonitor.subscribe(async (match) => {
            await handleSaveKey(match.provider, match.key);
        });
        
        return () => {
            unsubscribe();
            clipboardMonitor.stop();
        };
    }, [isSetupCompanionOpen]);

    const handleSaveKey = async (provider: 'groq' | 'openai', keyToSave: string) => {
        setIsVerifying(provider);
        try {
            const { validateApiKey } = await import('@/lib/ai-service');
            const result = await validateApiKey(provider, keyToSave);

            if (result.valid) {
                if (provider === 'groq') {
                    setAISettings({ groqApiKey: keyToSave, provider: 'groq', model: 'llama-3.3-70b-versatile' });
                    const user = useAppStore.getState().user;
                    if (user?.uid) await saveApiKeys(user.uid, { groqKey: keyToSave });
                } else if (provider === 'openai') {
                    setAISettings({ openaiApiKey: keyToSave, provider: 'openai', model: 'gpt-4o-mini' });
                    const user = useAppStore.getState().user;
                    if (user?.uid) await saveApiKeys(user.uid, { openaiKey: keyToSave });
                }
            } else {
                console.warn(`[Vortex Setup] Invalid key detected for ${provider}.`);
            }
        } catch (error: any) {
            console.error(`[Vortex Setup] Verification error: ${error.message}`);
        } finally {
            setIsVerifying(null);
        }
    };

    const handleConnectGoogle = async () => {
        setIsVerifying('youtube');
        try {
            const result = await connectGoogleYouTube();
            if (result.success && result.accessToken) {
                const newSettings = {
                    youtubeOAuthToken: result.accessToken,
                    youtubeOAuthEmail: result.email,
                    youtubeTokenExpiry: result.expiresAt
                };
                setAISettings(newSettings);
                
                const user = useAppStore.getState().user;
                if (user?.uid) {
                    await saveApiKeys(user.uid, newSettings);
                }
            }
        } catch (error: any) {
            console.error(`[Vortex Setup] Connection error: ${error.message}`);
        } finally {
            setIsVerifying(null);
        }
    };

    const openBrowser = (url: string) => {
        clipboardMonitor.start(); // Start monitoring when they leave
        window.open(url, '_blank');
    };

    if (!isSetupCompanionOpen) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
            >
                <motion.div
                    initial={{ scale: 0.95, y: 20 }}
                    animate={{ scale: 1, y: 0 }}
                    exit={{ scale: 0.95, y: 20 }}
                    className="w-full max-w-4xl bg-[#0a0a0c] border border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
                >
                    {/* Header */}
                    <div className="bg-gradient-to-r from-violet-900/40 to-indigo-900/40 p-6 border-b border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
                        <div className="absolute inset-0 bg-white/5 mix-blend-overlay"></div>
                        <div className="flex items-center gap-4 relative z-10">
                            <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center text-white shadow-[0_0_20px_rgba(139,92,246,0.3)]">
                                <Sparkles className="h-6 w-6" />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-white tracking-tight">Vortex Connection Wizard</h2>
                                <p className="text-sm text-slate-400">Zero-paste automatic credential integration</p>
                            </div>
                        </div>
                        <button onClick={closeSetupCompanion} className="absolute right-6 top-6 p-2 bg-black/20 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition-colors z-10">
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    <div className="p-6 md:p-8 flex-1 overflow-y-auto">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {/* Groq Card */}
                            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 flex flex-col relative overflow-hidden group">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/10 blur-3xl rounded-full -mr-16 -mt-16 transition-opacity duration-500 opacity-50 group-hover:opacity-100"></div>
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2.5 bg-orange-500/10 rounded-lg text-orange-400">
                                            <Zap className="h-5 w-5" />
                                        </div>
                                        <h3 className="font-bold text-white">Groq AI</h3>
                                    </div>
                                    {hasGroq ? <CheckCircle2 className="h-5 w-5 text-emerald-400" /> : <XCircle className="h-5 w-5 text-slate-600" />}
                                </div>
                                <p className="text-sm text-slate-400 mb-6 flex-1">Ultra-fast inference engine for seamless conversational AI and instant responses.</p>
                                
                                {hasGroq ? (
                                    <div className="py-2.5 px-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-center text-sm font-medium text-emerald-400">Connected</div>
                                ) : (
                                    <Button 
                                        onClick={() => openBrowser('https://console.groq.com/keys')} 
                                        className="w-full bg-orange-600/20 hover:bg-orange-600/30 text-orange-400 border border-orange-500/30"
                                        disabled={isVerifying === 'groq'}
                                    >
                                        {isVerifying === 'groq' ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <ExternalLink className="w-4 h-4 mr-2" />}
                                        Get Key & Auto-Detect
                                    </Button>
                                )}
                            </div>

                            {/* OpenAI Card */}
                            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 flex flex-col relative overflow-hidden group">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 blur-3xl rounded-full -mr-16 -mt-16 transition-opacity duration-500 opacity-50 group-hover:opacity-100"></div>
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2.5 bg-emerald-500/10 rounded-lg text-emerald-400">
                                            <Brain className="h-5 w-5" />
                                        </div>
                                        <h3 className="font-bold text-white">OpenAI</h3>
                                    </div>
                                    {hasOpenAI ? <CheckCircle2 className="h-5 w-5 text-emerald-400" /> : <XCircle className="h-5 w-5 text-slate-600" />}
                                </div>
                                <p className="text-sm text-slate-400 mb-6 flex-1">Advanced reasoning engine for complex logic, deep analysis, and smart synthesis.</p>
                                
                                {hasOpenAI ? (
                                    <div className="py-2.5 px-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-center text-sm font-medium text-emerald-400">Connected</div>
                                ) : (
                                    <Button 
                                        onClick={() => openBrowser('https://platform.openai.com/api-keys')} 
                                        className="w-full bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30"
                                        disabled={isVerifying === 'openai'}
                                    >
                                        {isVerifying === 'openai' ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <ExternalLink className="w-4 h-4 mr-2" />}
                                        Get Key & Auto-Detect
                                    </Button>
                                )}
                            </div>

                            {/* YouTube Card */}
                            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 flex flex-col relative overflow-hidden group">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/10 blur-3xl rounded-full -mr-16 -mt-16 transition-opacity duration-500 opacity-50 group-hover:opacity-100"></div>
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2.5 bg-red-500/10 rounded-lg text-red-400">
                                            <Youtube className="h-5 w-5" />
                                        </div>
                                        <h3 className="font-bold text-white">YouTube</h3>
                                    </div>
                                    {hasYoutube ? <CheckCircle2 className="h-5 w-5 text-emerald-400" /> : <XCircle className="h-5 w-5 text-slate-600" />}
                                </div>
                                <p className="text-sm text-slate-400 mb-6 flex-1">Google OAuth connection for seamless educational video search and retrieval.</p>
                                
                                {hasYoutube ? (
                                    <div className="py-2.5 px-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-center text-sm font-medium text-emerald-400">Connected</div>
                                ) : (
                                    <Button 
                                        onClick={handleConnectGoogle} 
                                        className="w-full bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-500/30"
                                        disabled={isVerifying === 'youtube'}
                                    >
                                        {isVerifying === 'youtube' ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Bot className="w-4 h-4 mr-2" />}
                                        Connect via Google
                                    </Button>
                                )}
                            </div>
                        </div>

                        <div className="mt-8 text-center text-sm text-slate-500 border-t border-white/5 pt-6">
                            When getting a key, just copy it to your clipboard. Vortex will automatically detect and secure it.
                        </div>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
};
