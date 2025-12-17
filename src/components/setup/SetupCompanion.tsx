
import { useState, useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { verifyGroqKey, verifyOpenAIKey, verifyYouTubeKey } from '@/lib/api-verifier';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertCircle, CheckCircle2, X, Key, ShieldCheck, ExternalLink, Loader2 } from 'lucide-react';

interface SetupStep {
    id: string;
    text: string;
    subtext?: string;
    actionLabel?: string;
    actionUrl?: string;
}

const GROQ_STEPS: SetupStep[] = [
    { id: '1', text: "Go to Groq Console", subtext: "Open the Groq Cloud Console in a new tab.", actionLabel: "Open Groq Console", actionUrl: "https://console.groq.com/keys" },
    { id: '2', text: "Create API Key", subtext: "Click the 'Create API Key' button. Give it a name like 'Local Learning'." },
    { id: '3', text: "Copy the Key", subtext: "Click the copy icon to copy your new key starting with 'gsk_'." },
];

const OPENAI_STEPS: SetupStep[] = [
    { id: '1', text: "Go to OpenAI Platform", subtext: "Open the OpenAI API Keys page.", actionLabel: "Open OpenAI Keys", actionUrl: "https://platform.openai.com/api-keys" },
    { id: '2', text: "Create New Secret Key", subtext: "Click 'Create new secret key'. You may need to verify your phone number." },
    { id: '3', text: "Copy the Key", subtext: "Copy the key starting with 'sk-'. You won't see it again!" },
];

const YOUTUBE_STEPS: SetupStep[] = [
    { id: '1', text: "Go to Google Cloud Console", subtext: "Open the Google Cloud API Library.", actionLabel: "Open Cloud Console", actionUrl: "https://console.cloud.google.com/apis/library/youtube.googleapis.com" },
    { id: '2', text: "Create Project & Enable API", subtext: "Create a new project (or select one) and click 'Enable' for YouTube Data API v3." },
    { id: '3', text: "Create Credentials", subtext: "Go to 'Credentials' -> 'Create Credentials' -> 'API Key'." },
];

export function SetupCompanion() {
    const { isSetupCompanionOpen, setupCompanionProvider, closeSetupCompanion, setAISettings } = useAppStore();
    const [activeTab, setActiveTab] = useState(setupCompanionProvider || 'groq');
    const [apiKey, setApiKey] = useState("");
    const [isVerifying, setIsVerifying] = useState(false);
    const [verifyStatus, setVerifyStatus] = useState<'idle' | 'success' | 'error'>('idle');
    const [statusMsg, setStatusMsg] = useState("");

    // Sync tab if provider changes externally
    useEffect(() => {
        if (setupCompanionProvider) setActiveTab(setupCompanionProvider);
    }, [setupCompanionProvider]);

    if (!isSetupCompanionOpen) return null;

    // Default to Groq if activeTab is invalid
    const currentSteps = activeTab === 'openai' ? OPENAI_STEPS : activeTab === 'youtube' ? YOUTUBE_STEPS : GROQ_STEPS;

    const handleVerify = async () => {
        if (!apiKey.trim()) return;
        setIsVerifying(true);
        setVerifyStatus('idle');
        setStatusMsg("Testing your key...");

        let isValid = false;

        if (activeTab === 'groq') {
            isValid = await verifyGroqKey(apiKey);
        } else if (activeTab === 'openai') {
            isValid = await verifyOpenAIKey(apiKey);
        } else if (activeTab === 'youtube') {
            isValid = await verifyYouTubeKey(apiKey);
        }

        setIsVerifying(false);

        if (isValid) {
            setVerifyStatus('success');
            setStatusMsg("Verified! API Key saved successfully.");

            // Save to store
            if (activeTab === 'groq') {
                setAISettings({ groqApiKey: apiKey, provider: 'groq' });
            } else if (activeTab === 'openai') {
                setAISettings({ openaiApiKey: apiKey, provider: 'openai' });
            } else if (activeTab === 'youtube') {
                setAISettings({ youtubeApiKey: apiKey });
            }

            // Auto close after success? Maybe let user see success first.
        } else {
            setVerifyStatus('error');
            setStatusMsg("Verification failed. Please check the key and try again.");
        }
    };

    return (
        <div className="fixed bottom-6 right-6 z-50 w-[400px] animate-in slide-in-from-bottom-5 fade-in duration-300 shadow-2xl">
            <Card className="border-primary/20 bg-background/95 backdrop-blur-xl shadow-2xl ring-1 ring-white/10">
                <CardHeader className="pb-3 border-b bg-muted/20">
                    <div className="flex justify-between items-start">
                        <div>
                            <CardTitle className="flex items-center gap-2 text-lg">
                                <ShieldCheck className="h-5 w-5 text-primary" />
                                Setup Companion
                            </CardTitle>
                            <CardDescription>Follow the steps to connect your AI.</CardDescription>
                        </div>
                        <Button variant="ghost" size="icon" className="h-6 w-6 -mr-2 text-muted-foreground hover:text-foreground" onClick={closeSetupCompanion}>
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                </CardHeader>

                <Tabs value={activeTab} onValueChange={(v: any) => { setActiveTab(v); setVerifyStatus('idle'); setApiKey(""); setStatusMsg(""); }} className="w-full">
                    <div className="bg-muted/30 px-4 py-2 border-b">
                        <TabsList className="grid w-full grid-cols-3 h-8">
                            <TabsTrigger value="groq" className="text-xs">Groq</TabsTrigger>
                            <TabsTrigger value="openai" className="text-xs">OpenAI</TabsTrigger>
                            <TabsTrigger value="youtube" className="text-xs">YouTube</TabsTrigger>
                        </TabsList>
                    </div>

                    <CardContent className="pt-4 space-y-6 max-h-[60vh] overflow-y-auto">
                        {/* Status Alert */}
                        {verifyStatus === 'success' && (
                            <div className="flex items-start gap-4 p-4 rounded-lg bg-green-500/10 border border-green-500/20 text-green-500">
                                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
                                <div>
                                    <h5 className="font-semibold text-sm leading-none tracking-tight mb-1">Success!</h5>
                                    <p className="text-sm opacity-90">Key validated and saved.</p>
                                </div>
                            </div>
                        )}
                        {verifyStatus === 'error' && (
                            <div className="flex items-start gap-4 p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500">
                                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                                <div>
                                    <h5 className="font-semibold text-sm leading-none tracking-tight mb-1">Error</h5>
                                    <p className="text-sm opacity-90">{statusMsg}</p>
                                </div>
                            </div>
                        )}

                        {/* Steps List */}
                        <div className="space-y-4 relative">
                            {/* Connecting Line */}
                            <div className="absolute left-[15px] top-2 bottom-2 w-0.5 bg-border -z-10" />

                            {currentSteps.map((step, idx) => (
                                <div key={step.id} className="flex gap-4 items-start group">
                                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-background border-2 border-primary/20 group-hover:border-primary text-xs font-bold flex items-center justify-center transition-colors">
                                        {idx + 1}
                                    </div>
                                    <div className="flex-1 pt-1 space-y-2">
                                        <p className="font-medium text-sm leading-none">{step.text}</p>
                                        <p className="text-xs text-muted-foreground">{step.subtext}</p>
                                        {step.actionUrl && (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="h-7 text-xs gap-1 mt-1 bg-white/5 hover:bg-white/10 border-primary/20 text-primary"
                                                onClick={() => window.open(step.actionUrl, '_blank')}
                                            >
                                                {step.actionLabel} <ExternalLink className="h-3 w-3" />
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Verification Input */}
                        <div className="pt-4 border-t space-y-3">
                            <label className="text-xs font-semibold uppercase text-muted-foreground tracking-wider block">
                                Verification
                            </label>
                            <div className="flex gap-2">
                                <div className="relative flex-1">
                                    <Key className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        type="password"
                                        placeholder={`Paste ${activeTab === 'groq' ? 'gsk_...' : activeTab === 'openai' ? 'sk-...' : 'API Key'} here`}
                                        className="pl-9 font-mono text-xs"
                                        value={apiKey}
                                        onChange={(e) => setApiKey(e.target.value)}
                                    />
                                </div>
                                <Button
                                    onClick={handleVerify}
                                    disabled={!apiKey || isVerifying || verifyStatus === 'success'}
                                    className={verifyStatus === 'success' ? 'bg-green-600 hover:bg-green-700' : ''}
                                >
                                    {isVerifying ? <Loader2 className="h-4 w-4 animate-spin" /> : verifyStatus === 'success' ? <CheckCircle2 className="h-4 w-4" /> : "Verify"}
                                </Button>
                            </div>
                            <p className="text-[10px] text-muted-foreground">
                                We'll run a quick test request to ensure this key works.
                            </p>
                        </div>
                    </CardContent>
                </Tabs>
            </Card>
        </div>
    );
}
