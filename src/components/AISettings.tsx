
import { useState, useEffect } from "react";
import { useAppStore } from "@/store/useAppStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Settings, Save, CheckCircle2, Key, Youtube } from "lucide-react";

// Model options for each provider
const MODEL_OPTIONS = {
    gemini: [
        { value: 'gemini-1.5-flash', label: 'Gemini 1.5 Flash (Fast & Free)', recommended: true },
        { value: 'gemini-1.5-pro', label: 'Gemini 1.5 Pro (Best Quality)' },
        { value: 'gemini-pro', label: 'Gemini Pro (Legacy)' },
    ],
    openai: [
        { value: 'gpt-4-turbo', label: 'GPT-4 Turbo (Best)', recommended: true },
        { value: 'gpt-4', label: 'GPT-4 (High Quality)' },
        { value: 'gpt-4o-mini', label: 'GPT-4o Mini (Fast & Smart)' },
    ],
    custom: [] // Custom allows text input
};

export function AISettings() {
    const { aiSettings, setAISettings } = useAppStore();
    const [formData, setFormData] = useState(aiSettings);
    const [saved, setSaved] = useState(false);

    // Update local state when store changes (initial load)
    useEffect(() => {
        setFormData(aiSettings);
    }, [aiSettings.provider]); // Only reset if provider changes externally or on mount, avoiding loops

    const handleChange = (field: keyof typeof aiSettings, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        setSaved(false);
    };

    const handleProviderChange = (provider: 'gemini' | 'openai' | 'custom') => {
        // Set default model for the provider
        const defaultModel = provider === 'gemini' ? 'gemini-1.5-flash' :
            provider === 'openai' ? 'gpt-4-turbo' :
                'gpt-4o-mini';

        setFormData(prev => ({
            ...prev,
            provider,
            model: defaultModel
        }));
        setSaved(false);
    };

    const handleSave = () => {
        // Trim all values to prevent space issues
        const cleanedData = {
            provider: formData.provider,
            apiKey: formData.apiKey.trim(),
            model: formData.model.trim(),
            baseUrl: formData.baseUrl?.trim(),
            youtubeApiKey: formData.youtubeApiKey?.trim()
        };
        setAISettings(cleanedData);
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
    };

    const currentModels = MODEL_OPTIONS[formData.provider] || [];
    const isCustomProvider = formData.provider === 'custom';

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center gap-2">
                    <Settings className="w-5 h-5 text-primary" />
                    <CardTitle>AI Configuration</CardTitle>
                </div>
                <CardDescription>
                    Configure which AI model powers your learning experience.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {/* Provider Selection */}
                <div className="space-y-2">
                    <label className="text-sm font-medium">Provider</label>
                    <select
                        className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        value={formData.provider}
                        onChange={(e) => handleProviderChange(e.target.value as any)}
                    >
                        <option value="gemini">Google Gemini (Recommended)</option>
                        <option value="openai">OpenAI</option>
                        <option value="custom">Custom (OpenAI Compatible) / Local LLM</option>
                    </select>
                </div>

                {/* API Key */}
                <div className="space-y-2">
                    <label className="text-sm font-medium">API Key</label>
                    <div className="relative">
                        <Input
                            type="password"
                            placeholder={formData.provider === 'custom' ? "sk-..." : "Enter your API Key"}
                            value={formData.apiKey}
                            onChange={(e) => handleChange('apiKey', e.target.value)}
                            className="pr-10"
                        />
                        <Key className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
                    </div>

                    <div className="flex flex-col gap-1 text-xs text-muted-foreground">
                        {formData.provider === 'gemini' && (
                            <div className="flex items-center justify-between">
                                <span>Leave empty to use the limited free tier.</span>
                                <a
                                    href="https://aistudio.google.com/app/apikey"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-primary hover:underline font-medium flex items-center gap-1"
                                >
                                    Get a Free Gemini Key →
                                </a>
                            </div>
                        )}
                        {formData.provider === 'openai' && (
                            <div className="flex items-center justify-between">
                                <span>Key stored locally. Never sent to server.</span>
                                <a
                                    href="https://platform.openai.com/api-keys"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-primary hover:underline font-medium flex items-center gap-1"
                                >
                                    Get OpenAI Key →
                                </a>
                            </div>
                        )}
                    </div>
                </div>

                {/* Model Selection */}
                <div className="space-y-2">
                    <label className="text-sm font-medium">Model</label>
                    {isCustomProvider ? (
                        <Input
                            placeholder="e.g. gpt-3.5-turbo, llama-2-70b"
                            value={formData.model}
                            onChange={(e) => handleChange('model', e.target.value)}
                        />
                    ) : (
                        <select
                            className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                            value={formData.model}
                            onChange={(e) => handleChange('model', e.target.value)}
                        >
                            {currentModels.map(model => (
                                <option key={model.value} value={model.value}>
                                    {model.label} {model.recommended ? '⭐' : ''}
                                </option>
                            ))}
                        </select>
                    )}
                    <p className="text-xs text-muted-foreground">
                        {formData.provider === 'gemini' && 'Flash is faster and free. Pro offers better quality for complex topics.'}
                        {formData.provider === 'openai' && 'GPT-4 Turbo provides the best results. GPT-4o Mini is faster and cheaper.'}
                        {formData.provider === 'custom' && 'Enter your model name as required by your API endpoint.'}
                    </p>
                </div>

                {/* Base URL (Custom only) */}
                {formData.provider === 'custom' && (
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Base URL</label>
                        <Input
                            placeholder="https://api.openai.com/v1"
                            value={formData.baseUrl || ''}
                            onChange={(e) => handleChange('baseUrl', e.target.value)}
                        />
                        <p className="text-xs text-muted-foreground">
                            API endpoint for your custom provider or local LLM.
                        </p>
                    </div>
                )}

                {/* YouTube API Key */}
                <div className="space-y-2 pt-4 border-t">
                    <div className="flex items-center gap-2">
                        <Youtube className="w-4 h-4 text-red-500" />
                        <label className="text-sm font-medium">YouTube API Key (Optional)</label>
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
                    <div className="flex flex-col gap-1 text-xs text-muted-foreground">
                        <span>Enables enhanced video search with real-time statistics and better ranking.</span>
                        <a
                            href="https://console.cloud.google.com/apis/credentials"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline font-medium"
                        >
                            Get YouTube API Key (Free) →
                        </a>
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
                        setFormData({
                            provider: 'gemini',
                            apiKey: '',
                            model: 'gemini-1.5-flash',
                            youtubeApiKey: ''
                        });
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
