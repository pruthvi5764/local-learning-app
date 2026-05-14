import { useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { User, Settings, Zap, ShieldCheck, ShieldAlert, Cpu, ExternalLink } from "lucide-react";

export const Profile = () => {
    const { user, setUser, aiSettings, setAISettings } = useAppStore();

    // Local state for form inputs
    const [name, setName] = useState(user?.displayName || "");
    const [apiKey, setApiKey] = useState(aiSettings.apiKey || "");
    const [groqKey, setGroqKey] = useState(aiSettings.groqApiKey || "");
    const [youtubeKey, setYoutubeKey] = useState(aiSettings.youtubeApiKey || "");

    // Save Handlers
    const handleSaveProfile = () => {
        if (user) {
            setUser({ ...user, displayName: name });
        }
    };

    const handleSaveAISettings = () => {
        setAISettings({
            ...aiSettings,
            apiKey: apiKey,
            groqApiKey: groqKey,
            youtubeApiKey: youtubeKey
        });
    };

    return (
        <div className="p-0 md:p-8 md:space-y-8 animate-in fade-in duration-700 pb-20">
            {/* Header Section */}
            <div 
                className="flex flex-col gap-2 px-4 mb-6 md:mb-0"
                style={{ paddingTop: 'calc(1.5rem + var(--safe-area-inset-top))' }}
            >
                <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-cyan-400">
                    Command Center
                </h1>
                <p className="text-muted-foreground">Manage your identity and neural network connections.</p>
            </div>

            <Tabs defaultValue="ai" className="space-y-8">
                <TabsList className="bg-black/40 border border-white/10 p-1 mx-4 md:mx-0 overflow-x-auto justify-start md:justify-center">
                    <TabsTrigger value="profile" className="data-[state=active]:bg-indigo-500/20 data-[state=active]:text-indigo-300">
                        <User className="w-4 h-4 mr-2" /> Profile
                    </TabsTrigger>
                    <TabsTrigger value="ai" className="data-[state=active]:bg-purple-500/20 data-[state=active]:text-purple-300">
                        <Cpu className="w-4 h-4 mr-2" /> AI Configuration
                    </TabsTrigger>
                    <TabsTrigger value="preferences" className="data-[state=active]:bg-emerald-500/20 data-[state=active]:text-emerald-300">
                        <Settings className="w-4 h-4 mr-2" /> Preferences
                    </TabsTrigger>
                </TabsList>

                {/* --- AI CONFIGURATION TAB --- */}
                <TabsContent value="ai" className="space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                        {/* Main Configuration Card */}
                        <Card className="lg:col-span-2 bg-black/40 backdrop-blur-xl border border-white/10 shadow-2xl">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-xl text-purple-100">
                                    <Zap className="w-5 h-5 text-purple-400" /> Neural Link Settings
                                </CardTitle>
                                <CardDescription>
                                    Configure your AI providers. Add multiple keys for <span className="text-purple-300 font-semibold">Smart Fallback</span>.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">

                                {/* Provider Selector */}
                                <div className="space-y-2">
                                    <Label className="text-gray-300">Preferred Primary Intelligence</Label>
                                    <Select
                                        value={aiSettings.provider}
                                        onValueChange={(val: any) => setAISettings({ ...aiSettings, provider: val })}
                                    >
                                        <SelectTrigger className="bg-white/5 border-white/10 text-white">
                                            <SelectValue placeholder="Select Provider" />
                                        </SelectTrigger>
                                        <SelectContent className="bg-black/90 border-white/10 text-white">
                                            <SelectItem value="openai">OpenAI (GPT-4o)</SelectItem>
                                            <SelectItem value="gemini">Gemini (Google)</SelectItem>
                                            <SelectItem value="groq">Groq (Ultra-Fast)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="grid gap-6 md:grid-cols-2">
                                    {/* OpenAI Input */}
                                    <div className="space-y-2 p-4 rounded-xl bg-white/5 border border-white/5 hover:border-indigo-500/30 transition-colors">
                                        <div className="flex justify-between items-center">
                                            <Label className="flex items-center gap-2 text-indigo-200">
                                                AI API Key
                                                {aiSettings.apiKey ? <ShieldCheck className="w-3 h-3 text-green-400" /> : <ShieldAlert className="w-3 h-3 text-yellow-500" />}
                                            </Label>
                                            <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-[10px] text-indigo-300/70 hover:text-indigo-300 flex items-center">
                                                Get Key <ExternalLink className="w-3 h-3 ml-1" />
                                            </a>
                                        </div>
                                        <Input
                                            type="password"
                                            value={apiKey}
                                            onChange={(e) => setApiKey(e.target.value)}
                                            className="bg-black/50 border-white/10 focus-visible:ring-indigo-500/50"
                                            placeholder="sk-... or AIzaSy..."
                                        />
                                        <p className="text-[10px] text-gray-500">Unified API key for OpenAI or Gemini.</p>
                                    </div>

                                    {/* Groq API Key Input */}
                                    <div className="space-y-2 p-4 rounded-xl bg-white/5 border border-white/5 hover:border-orange-500/30 transition-colors">
                                        <div className="flex justify-between items-center">
                                            <Label className="flex items-center gap-2 text-orange-200">
                                                Groq API Key
                                                {aiSettings.groqApiKey ? <ShieldCheck className="w-3 h-3 text-green-400" /> : <ShieldAlert className="w-3 h-3 text-yellow-500" />}
                                            </Label>
                                            <a href="https://console.groq.com/keys" target="_blank" rel="noopener noreferrer" className="text-[10px] text-orange-300/70 hover:text-orange-300 flex items-center">
                                                Get Key <ExternalLink className="w-3 h-3 ml-1" />
                                            </a>
                                        </div>
                                        <Input
                                            type="password"
                                            value={groqKey}
                                            onChange={(e) => setGroqKey(e.target.value)}
                                            className="bg-black/50 border-white/10 focus-visible:ring-orange-500/50"
                                            placeholder="gsk_..."
                                        />
                                        <p className="text-[10px] text-gray-500">Ultra-fast inference with Groq LPU.</p>
                                    </div>


                                    {/* YouTube API Key Input */}
                                    <div className="space-y-2 p-4 rounded-xl bg-white/5 border border-white/5 hover:border-red-500/30 transition-colors md:col-span-2">
                                        <div className="flex justify-between items-center">
                                            <Label className="flex items-center gap-2 text-red-200">
                                                YouTube Data API v3 Key
                                                {aiSettings.youtubeApiKey ? <ShieldCheck className="w-3 h-3 text-green-400" /> : <ShieldAlert className="w-3 h-3 text-yellow-500" />}
                                            </Label>
                                            <a href="https://console.cloud.google.com/apis/library/youtube.googleapis.com" target="_blank" rel="noopener noreferrer" className="text-[10px] text-red-300/70 hover:text-red-300 flex items-center">
                                                Get Key <ExternalLink className="w-3 h-3 ml-1" />
                                            </a>
                                        </div>
                                        <Input
                                            type="password"
                                            value={youtubeKey}
                                            onChange={(e) => setYoutubeKey(e.target.value)}
                                            className="bg-black/50 border-white/10 focus-visible:ring-red-500/50"
                                            placeholder="AIzaSy..."
                                        />
                                        <p className="text-[10px] text-gray-500">Required for enhanced video search and playlist generation.</p>
                                    </div>
                                </div>

                                <div className="pt-4 border-t border-white/5">
                                    <Button onClick={handleSaveAISettings} className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-medium shadow-lg shadow-purple-900/20">
                                        Update Neural Connections
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Info/Status Card */}
                        <Card className="bg-gradient-to-b from-indigo-900/20 to-black/40 border border-white/10 shadow-2xl">
                            <CardHeader>
                                <CardTitle className="text-lg text-indigo-200">System Status</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20 flex items-center gap-3">
                                    <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                                    <div>
                                        <p className="text-sm font-medium text-green-200">Smart Fallback Active</p>
                                        <p className="text-xs text-green-200/60">System will auto-switch between OpenAI and Gemini for stability.</p>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Active Keys</h4>
                                    <div className="flex flex-col gap-1">
                                        <div className={`text-xs flex justify-between ${aiSettings.apiKey ? 'text-green-300' : 'text-gray-600'}`}>
                                            <span>Primary AI ({aiSettings.provider})</span>
                                            <span>{aiSettings.apiKey ? 'CONNECTED' : 'MISSING'}</span>
                                        </div>
                                        <div className={`text-xs flex justify-between ${aiSettings.groqApiKey ? 'text-green-300' : 'text-gray-600'}`}>
                                            <span>Groq (Fallback)</span>
                                            <span>{aiSettings.groqApiKey ? 'CONNECTED' : 'MISSING'}</span>
                                        </div>
                                        <div className={`text-xs flex justify-between ${aiSettings.youtubeApiKey ? 'text-green-300' : 'text-gray-600'}`}>
                                            <span>YouTube API</span>
                                            <span>{aiSettings.youtubeApiKey ? 'CONNECTED' : 'MISSING'}</span>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                {/* --- PROFILE TAB --- */}
                <TabsContent value="profile" className="max-w-xl">
                    <Card className="bg-black/40 backdrop-blur-xl border border-white/10">
                        <CardHeader>
                            <CardTitle className="text-xl text-gray-100">User Identity</CardTitle>
                            <CardDescription>Personalize your experience.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label>Display Name</Label>
                                <Input
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="bg-black/50 border-white/10"
                                />
                            </div>
                            <Button onClick={handleSaveProfile} variant="secondary" className="w-full">
                                Save Profile
                            </Button>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* --- PREFERENCES TAB --- */}
                <TabsContent value="preferences">
                    <Card className="bg-black/40 backdrop-blur-xl border border-white/10">
                        <CardHeader>
                            <CardTitle className="text-xl text-gray-100">App Preferences</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-gray-500">More settings coming soon...</p>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
};

export default Profile;
