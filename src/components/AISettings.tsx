
import { useState, useEffect } from "react";
import { useAppStore } from "@/store/useAppStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Settings, Save, CheckCircle2, Key, Youtube } from "lucide-react";

// Model options for each provider


export function AISettings() {
    const { aiSettings, setAISettings } = useAppStore();
    const [formData, setFormData] = useState(aiSettings);
    const [saved, setSaved] = useState(false);

    // Update local state when store changes
    useEffect(() => {
        setFormData(aiSettings);
    }, [aiSettings.provider]);

    const handleChange = (field: keyof typeof aiSettings, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        setSaved(false);
    };

    const handleProviderChange = (provider: 'openai' | 'groq') => {
        const defaultModel = provider === 'openai' ? 'gpt-4o-mini' : 'llama-3.3-70b-versatile';

        setFormData(prev => ({
            ...prev,
            provider,
            model: defaultModel
        }));
        setSaved(false);
    };

    const handleSave = () => {
        const cleanedData = {
            provider: formData.provider,
            model: formData.model.trim(),
            baseUrl: formData.baseUrl?.trim(),
            youtubeApiKey: formData.youtubeApiKey?.trim(),
            openaiApiKey: formData.openaiApiKey?.trim(),
            groqApiKey: formData.groqApiKey?.trim()
        };
        setAISettings(cleanedData);
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center gap-2">
                    <Settings className="w-5 h-5 text-primary" />
                    <CardTitle>AI Configuration</CardTitle>
                </div>
                <CardDescription>
                    Configure your AI provider.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {/* Provider Selection */}
                <div className="space-y-2">
                    <label className="text-sm font-medium">Provider</label>
                    <select
                        className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                        value={formData.provider}
                        onChange={(e) => handleProviderChange(e.target.value as any)}
                    >
                        <option value="openai">OpenAI (Restricted)</option>
                        <option value="groq">Groq (Ultra Fast)</option>
                    </select>
                </div>

                {/* API Key */}
                <div className="space-y-2">
                    <div className="flex justify-between items-center">
                        <label className="text-sm font-medium">API Key</label>
                        <a
                            href={formData.provider === 'openai' ? "https://platform.openai.com/api-keys" : "https://console.groq.com/keys"}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-blue-500 hover:underline flex items-center gap-1"
                        >
                            Get {formData.provider === 'openai' ? 'OpenAI' : 'Groq'} Key ↗
                        </a>
                    </div>
                    <div className="relative">
                        <Input
                            type="password"
                            placeholder={formData.provider === 'openai' ? "sk-..." : "gsk_..."}
                            value={formData.provider === 'openai' ? formData.openaiApiKey : formData.groqApiKey}
                            onChange={(e) => handleChange(formData.provider === 'openai' ? 'openaiApiKey' : 'groqApiKey', e.target.value)}
                            className="pr-10"
                        />
                        <Key className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
                    </div>
                </div>

                {/* Model Selection (Read Only) */}
                <div className="space-y-2">
                    <label className="text-sm font-medium">Model (Restricted)</label>
                    <Input
                        disabled
                        value={formData.provider === 'openai' ? 'gpt-4o-mini' : 'llama-3.3-70b-versatile'}
                        className="bg-muted opacity-80"
                    />
                    <p className="text-xs text-muted-foreground">
                        {formData.provider === 'openai' ? 'Restricted to GPT-4o Mini.' : 'Restricted to Llama 3.3 70B.'}
                    </p>
                </div>

                {/* YouTube API Key */}
                <div className="space-y-2 pt-4 border-t">
                    <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                            <Youtube className="w-4 h-4 text-red-500" />
                            <label className="text-sm font-medium">YouTube API Key (Optional)</label>
                        </div>
                        <a
                            href="https://console.cloud.google.com/apis/credentials"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-blue-500 hover:underline flex items-center gap-1"
                        >
                            Get YouTube Key ↗
                        </a>
                    </div>
                    <div className="relative">
                        <Input
                            type="password"
                            placeholder="Enter YouTube Data API v3 key"
                            value={formData.youtubeApiKey || ''}
                            onChange={(e) => handleChange('youtubeApiKey', e.target.value)}
                            className="pr-10"
                        />
                        <Key className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
                    </div>
                </div>

                {/* Success Message */}
                {saved && (
                    <div className="flex items-center gap-2 rounded-md bg-green-500/15 p-3 text-sm text-green-500">
                        <CheckCircle2 className="h-4 w-4" />
                        Settings saved successfully!
                    </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-2">
                    <Button variant="outline" className="flex-1" onClick={() => {
                        setFormData(prev => ({
                            ...prev,
                            provider: 'openai',
                            apiKey: '',
                            model: 'gpt-4o-mini',
                            youtubeApiKey: ''
                        }));
                        setSaved(false);
                    }}>
                        Reset Default
                    </Button>
                    <Button onClick={handleSave} className="flex-1">
                        <Save className="mr-2 h-4 w-4" />
                        Save Configuration
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}
