import { useState, useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { Bot, X, Check, ArrowRight, ExternalLink, Key, Loader2, Play, Sparkles, MessageSquare, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import { ApiKeyInput } from './ApiKeyInput';

type Step = 'welcome' | 'scan' | 'guide-groq' | 'guide-openai' | 'guide-youtube' | 'success';

export const SetupCompanion = () => {
    const { aiSettings, setAISettings, isSetupCompanionOpen, closeSetupCompanion } = useAppStore();
    const [step, setStep] = useState<Step>('welcome');
    const [apiKey, setApiKey] = useState('');
    const [isVerifying, setIsVerifying] = useState(false);
    const [scanResult, setScanResult] = useState<string | null>(null);

    useEffect(() => {
        if (isSetupCompanionOpen && step === 'welcome') {
            const hasGroq = !!aiSettings.groqApiKey;
            const hasOpenAI = !!aiSettings.openaiApiKey;
            // logic
        }
    }, [isSetupCompanionOpen, aiSettings, step]);

    const handleScan = () => {
        setStep('scan');
        setTimeout(() => {
            const hasGroq = !!aiSettings.groqApiKey;
            const hasYoutube = !!aiSettings.youtubeApiKey;

            if (hasGroq && hasYoutube) {
                setScanResult("All systems nominal! You are ready.");
                setStep('success');
            } else if (hasGroq && !hasYoutube) {
                setScanResult("AI is active! Let's connect YouTube.");
                setTimeout(() => setStep('guide-youtube'), 1000);
            } else {
                setScanResult("I don't see any active AI keys yet.");
            }
        }, 1500);
    };

    const handleSaveKey = async (provider: 'groq' | 'openai' | 'youtube') => {
        if (!apiKey.trim()) return;
        setIsVerifying(true);
        try {
            const { validateApiKey } = await import('@/lib/ai-service');
            const result = await validateApiKey(provider, apiKey);

            if (result.valid) {
                if (provider === 'groq') {
                    setAISettings({ groqApiKey: apiKey, provider: 'groq', model: 'llama-3.3-70b-versatile' });
                } else if (provider === 'openai') {
                    setAISettings({ openaiApiKey: apiKey, provider: 'openai', model: 'gpt-4o-mini' });
                } else if (provider === 'youtube') {
                    setAISettings({ youtubeApiKey: apiKey });
                }
                setApiKey('');
                setStep('success');
            } else {
                setScanResult(result.message);
                setStep('scan'); // Go back to scan/error state
            }
        } catch (error: any) {
            setScanResult(`Verification error: ${error.message}`);
            setStep('scan');
        } finally {
            setIsVerifying(false);
        }
    };

    const openBrowser = (url: string) => {
        window.open(url, '_blank');
    };

    if (!isSetupCompanionOpen) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/80 backdrop-blur-sm p-0 md:p-4 overflow-y-auto"
            >
                <div className="w-full min-h-full md:min-h-0 flex items-center justify-center py-0 md:py-8">
                    <motion.div
                        initial={{ scale: 0.9, y: 20 }}
                        animate={{ scale: 1, y: 0 }}
                        exit={{ scale: 0.9, y: 20 }}
                        className="w-full max-w-3xl bg-[#0F1115] border-t md:border border-white/10 rounded-t-3xl md:rounded-3xl shadow-2xl relative flex flex-col max-h-[100dvh] md:max-h-[85vh]"
                    >
                        {/* Header */}
                        <div className="bg-gradient-to-r from-violet-600/20 to-indigo-600/20 p-4 md:p-6 border-b border-white/5 flex items-center gap-4 shrink-0">
                            <div className="h-10 w-10 md:h-12 md:w-12 rounded-xl bg-violet-600 flex items-center justify-center text-white shadow-lg shadow-violet-600/20">
                                <Bot className="h-6 w-6 md:h-7 md:w-7" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <h2 className="text-lg md:text-xl font-bold text-white truncate">Vortex Setup Companion</h2>
                            </div>
                            <button onClick={closeSetupCompanion} className="p-2 hover:bg-white/5 rounded-full text-slate-500 hover:text-white">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="p-4 md:p-8 flex-1 overflow-y-auto flex flex-col">
                            {step === 'welcome' && (
                                <div className="text-center space-y-6 py-8">
                                    <h3 className="text-xl font-bold text-white">Hello!</h3>
                                    <Button onClick={handleScan}>Start Setup</Button>
                                </div>
                            )}

                            {step === 'scan' && (
                                <div className="text-center space-y-6 py-8">
                                    {!scanResult ? <Loader2 className="animate-spin text-white h-8 w-8 mx-auto" /> : (
                                        <div className="grid gap-4">
                                            <p className="text-white">{scanResult}</p>
                                            <Button onClick={() => setStep('guide-groq')}>Groq</Button>
                                            <Button onClick={() => setStep('guide-youtube')}>YouTube</Button>
                                        </div>
                                    )}
                                </div>
                            )}

                            {step === 'guide-youtube' && (
                                <div className="flex flex-col lg:flex-row gap-6">
                                    <div className="flex-1 space-y-4">
                                        <h3 className="text-white font-bold">Enable YouTube API</h3>
                                        <p className="text-sm text-slate-400">We can guide you step-by-step without leaving the app.</p>
                                        <Button
                                            onClick={() => {
                                                localStorage.setItem('google_guide_active', 'true');
                                                window.dispatchEvent(new Event('storage'));
                                                window.open('https://console.cloud.google.com/welcome?project=_', '_blank');
                                            }}
                                            className="bg-purple-600 hover:bg-purple-700 w-full md:w-auto"
                                        >
                                            <Sparkles className="w-4 h-4 mr-2" /> Connect YouTube (Guided Setup)
                                        </Button>
                                        <div className="text-xs text-slate-500 text-center md:text-left">
                                            - OR -
                                        </div>
                                        <Button
                                            onClick={() => openBrowser('https://console.cloud.google.com/apis/library/youtube.googleapis.com?project=_')}
                                            variant="outline"
                                            size="sm"
                                            className="text-xs w-full md:w-auto"
                                        >
                                            Open Enable Page (Manual)
                                        </Button>
                                    </div>
                                    <div className="w-full lg:w-[300px] bg-white/5 p-4 rounded-xl">
                                        <ApiKeyInput
                                            value={apiKey}
                                            onChange={setApiKey}
                                            onSave={() => handleSaveKey('youtube')}
                                            placeholder="Paste YouTube Key"
                                            isVerifying={isVerifying}
                                        />
                                        <button onClick={() => setStep('scan')} className="w-full text-center text-slate-500 text-xs mt-2">Back</button>
                                    </div>
                                </div>
                            )}

                            {step === 'guide-groq' && (
                                <div className="flex flex-col lg:flex-row gap-6">
                                    <div className="flex-1 space-y-4">
                                        <h3 className="text-white font-bold">Get Groq Key</h3>
                                        <Button onClick={() => openBrowser('https://console.groq.com/keys')} variant="outline">Open Console</Button>
                                    </div>
                                    <div className="w-full lg:w-[300px] bg-white/5 p-4 rounded-xl">
                                        <ApiKeyInput
                                            value={apiKey}
                                            onChange={setApiKey}
                                            onSave={() => handleSaveKey('groq')}
                                            placeholder="Paste Groq Key"
                                            isVerifying={isVerifying}
                                        />
                                    </div>
                                </div>
                            )}

                            {step === 'success' && (
                                <div className="text-center py-8">
                                    <h3 className="text-white font-bold text-2xl">Success!</h3>
                                    <Button onClick={closeSetupCompanion} className="mt-4">Close</Button>
                                </div>
                            )}
                        </div>
                    </motion.div>
                </div>
            </motion.div>
        </AnimatePresence>
    );
};
