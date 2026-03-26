
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { BookOpen, BrainCircuit, Loader2, PenTool, Settings, Sparkles, Volume2, VolumeX, Layout, Sun, Moon } from "lucide-react";
import { HandwrittenNote } from "@/components/HandwrittenNote";
import type { TranslationTone } from "@/lib/ai-service";

interface LessonControlsProps {
    isSketching?: boolean;
    isCodingRelated?: boolean;
    onOpenCodeEditor?: () => void;
    voices: SpeechSynthesisVoice[];
    selectedVoice: string;
    onVoiceChange: (voice: string) => void;
    fontSize: number;
    onFontSizeChange: (size: number) => void;
    fontSerif: boolean;
    onFontSerifChange: (serif: boolean) => void;
    bgColor: string;
    onBgColorChange: (color: string) => void;
    activeMobileTab: string;
    setActiveMobileTab: (tab: string) => void;
    currentNote: any;
    onGenerateNote: () => void;
    onDesktopTabChange?: (tab: 'read' | 'video' | 'notes' | 'sketch') => void;
    targetLanguage?: string;
    onTargetLanguageChange?: (lang: string) => void;
    isTranslating?: boolean;
    translationTone?: TranslationTone;
    onTranslationToneChange?: (tone: TranslationTone) => void;
    theme: 'light' | 'dark' | 'sepia';
    onThemeChange: (theme: 'light' | 'dark' | 'sepia') => void;
    onToggleReadAloud?: () => void;
    isSpeaking?: boolean;
    currentLanguage?: string;
}

export const LANGUAGES = [
    // Indian Languages
    { code: 'hi', name: 'Hindi', label: 'Hindi (हिन्दी)' },
    { code: 'kn', name: 'Kannada', label: 'Kannada (ಕನ್ನಡ)' },
    { code: 'te', name: 'Telugu', label: 'Telugu (తెలుగు)' },
    { code: 'ta', name: 'Tamil', label: 'Tamil (தமிழ்)' },
    { code: 'ml', name: 'Malayalam', label: 'Malayalam (മലയാളം)' },
    { code: 'mr', name: 'Marathi', label: 'Marathi (मराठी)' },
    { code: 'bn', name: 'Bengali', label: 'Bengali (বাংলা)' },
    { code: 'gu', name: 'Gujarati', label: 'Gujarati (ગુજરાતી)' },
    { code: 'pa', name: 'Punjabi', label: 'Punjabi (ਪੰਜਾਬੀ)' },
    { code: 'ur', name: 'Urdu', label: 'Urdu (اردو)' },
    { code: 'or', name: 'Odia', label: 'Odia (ଓଡ଼ିଆ)' },
    { code: 'as', name: 'Assamese', label: 'Assamese (অসমীয়া)' },
    { code: 'mai', name: 'Maithili', label: 'Maithili (मैथिली)' },
    { code: 'sa', name: 'Sanskrit', label: 'Sanskrit (संस्कृतम्)' },

    // Global Languages
    { code: 'en', name: 'English', label: 'English' },
    { code: 'es', name: 'Spanish', label: 'Español' },
    { code: 'fr', name: 'French', label: 'Français' },
    { code: 'de', name: 'German', label: 'Deutsch' },
    { code: 'it', name: 'Italian', label: 'Italiano' },
    { code: 'pt', name: 'Portuguese', label: 'Português' },
    { code: 'ru', name: 'Russian', label: 'Русский' },
    { code: 'ja', name: 'Japanese', label: '日本語' },
    { code: 'ko', name: 'Korean', label: '한국어' },
    { code: 'zh', name: 'Chinese', label: '中文' },
    { code: 'ar', name: 'Arabic', label: 'العربية' },
    { code: 'tr', name: 'Turkish', label: 'Türkçe' },
    { code: 'nl', name: 'Dutch', label: 'Nederlands' },
    { code: 'sv', name: 'Swedish', label: 'Svenska' },
    { code: 'pl', name: 'Polish', label: 'Polski' },
    { code: 'id', name: 'Indonesian', label: 'Bahasa Indonesia' },
    { code: 'vi', name: 'Vietnamese', label: 'Tiếng Việt' },
    { code: 'th', name: 'Thai', label: 'ไทย' },
    { code: 'el', name: 'Greek', label: 'Ελληνικά' },
    { code: 'he', name: 'Hebrew', label: 'עברית' },
];

const REGION_MAP: Record<string, string> = {
    'IN': 'Indian',
    'US': 'American',
    'GB': 'British',
    'AU': 'Australian',
    'CA': 'Canadian',
    'ES': 'Spanish',
    'MX': 'Mexican',
    'FR': 'French',
    'DE': 'German',
    'IT': 'Italian',
    'BR': 'Brazilian',
    'PT': 'Portuguese',
    'RU': 'Russian',
    'JP': 'Japanese',
    'KR': 'Korean',
    'CN': 'Chinese',
    'SA': 'Arabic',
    'TR': 'Turkish',
    'NL': 'Dutch',
    'PL': 'Polish',
    'ID': 'Indonesian',
    'VN': 'Vietnamese',
    'TH': 'Thai',
    'GR': 'Greek',
    'IL': 'Hebrew',
    'DEFAULT': 'Standard'
};

const getRegionName = (lang: string) => {
    const countryCode = lang.split('-')[1]?.toUpperCase();
    return REGION_MAP[countryCode] || REGION_MAP['DEFAULT'];
};

export const LessonControls = ({
    isSketching,
    isCodingRelated,
    onOpenCodeEditor,
    voices,
    selectedVoice,
    onVoiceChange,
    fontSize,
    onFontSizeChange,
    fontSerif,
    onFontSerifChange,
    bgColor,
    onBgColorChange,
    activeMobileTab,
    setActiveMobileTab,
    currentNote,
    onGenerateNote,
    onDesktopTabChange,
    targetLanguage = 'en',
    onTargetLanguageChange,
    isTranslating = false,
    translationTone = 'standard',
    onTranslationToneChange,
    theme,
    onThemeChange,
    onToggleReadAloud,
    isSpeaking = false,
    currentLanguage = 'en'
}: LessonControlsProps) => {
    return (
        <div className="flex items-center justify-end flex-1 gap-3">
            <Button
                variant="ghost"
                size="sm"
                onClick={onToggleReadAloud}
                className={cn(
                    "gap-2 flex transition-all",
                    isSpeaking || isTranslating
                        ? "text-white bg-indigo-600 hover:bg-indigo-700 shadow-md animate-pulse"
                        : "text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10"
                )}
            >
                {isTranslating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                ) : isSpeaking ? (
                    <VolumeX className="h-4 w-4" />
                ) : (
                    <Volume2 className="h-4 w-4" />
                )}
                <span className="text-xs font-bold uppercase tracking-wider hidden xl:inline">
                    {isTranslating ? "Translating..." : isSpeaking ? "Stop Reading" : "Read Aloud"}
                </span>
            </Button>

            {/* Voice Control removed from here, moved to main header */}

            {/* AI Assistant Sheet trigger */}
            <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                    setActiveMobileTab('sketch');
                    onDesktopTabChange?.('sketch');
                }}
                className={cn(
                    "gap-2 flex transition-all relative overflow-hidden group",
                    activeMobileTab === 'sketch' || isSketching
                        ? "text-white bg-indigo-600 hover:bg-indigo-700 shadow-lg"
                        : "text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10"
                )}
            >
                <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                <Sparkles className={cn("h-4 w-4 relative z-10", isSketching && "animate-spin-slow")} />
                <span className="text-xs font-black uppercase tracking-widest hidden xl:inline relative z-10">
                    {isSketching ? "Synthesizing..." : "AI Studio"}
                </span>
            </Button>

            {isCodingRelated && (
                <Button
                    className="h-9 px-6 gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-[0_0_20px_rgba(79,70,229,0.3)] hover:shadow-[0_0_30px_rgba(79,70,229,0.6)] border border-white/10 transition-all active:scale-95 group"
                    onClick={onOpenCodeEditor}
                >
                    <Sparkles className="h-4 w-4 fill-white/20 group-hover:rotate-12 transition-transform" />
                    <span className="font-bold tracking-wide">Code Studio</span>
                </Button>
            )}


            <Popover>
                <PopoverTrigger asChild>
                    <Button variant="ghost" size="sm" className="gap-2 text-slate-400 hover:text-white hover:bg-white/10">
                        <Settings className="h-4 w-4" />
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80 bg-[#0F1115]/95 border-white/10 text-slate-200 p-0 rounded-2xl shadow-2xl backdrop-blur-2xl overflow-hidden no-scrollbar">
                    <div className="p-4 border-b border-white/5 bg-white/5">
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                            <Settings className="h-4 w-4 text-indigo-400" />
                            Display & Voice
                        </h3>
                    </div>

                    <div className="p-4 space-y-6 max-h-[70vh] overflow-y-auto no-scrollbar">
                        {/* Voice Settings Box */}
                        <div className="space-y-4 p-3 rounded-xl bg-white/5 border border-white/5">
                            <Label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Voice Assistant</Label>
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <Label className="text-xs text-slate-400">Language</Label>
                                    <Select value={targetLanguage} onValueChange={onTargetLanguageChange}>
                                        <SelectTrigger className="h-9 bg-black/40 border-white/10 text-xs">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="bg-[#1A1D23] border-white/10 text-slate-200">
                                            {LANGUAGES.map(lang => (
                                                <SelectItem key={lang.code} value={lang.code}>{lang.label}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-xs text-slate-400">Voice</Label>
                                    <Select value={selectedVoice} onValueChange={onVoiceChange}>
                                        <SelectTrigger className="h-9 bg-black/40 border-white/10 text-xs">
                                            <SelectValue placeholder="Default Voice" />
                                        </SelectTrigger>
                                        <SelectContent className="bg-[#1A1D23] border-white/10 text-slate-200">
                                            {voices.map(v => (
                                                <SelectItem key={v.name} value={v.name} className="text-xs">
                                                    {v.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </div>

                        {/* Appearance Box */}
                        <div className="space-y-4 p-3 rounded-xl bg-white/5 border border-white/5">
                            <Label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Appearance</Label>
                            <div className="space-y-4">
                                <div className="space-y-3">
                                    <div className="flex justify-between items-center">
                                        <Label className="text-xs text-slate-400">Font Size</Label>
                                        <span className="text-[10px] font-mono text-indigo-400">{fontSize}px</span>
                                    </div>
                                    <Slider
                                        value={[fontSize]}
                                        min={12}
                                        max={24}
                                        step={1}
                                        onValueChange={(v) => onFontSizeChange(v[0])}
                                        className="py-2"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-xs text-slate-400">Typeface</Label>
                                    <div className="grid grid-cols-2 gap-2">
                                        <Button
                                            variant={!fontSerif ? "secondary" : "ghost"}
                                            size="sm"
                                            onClick={() => onFontSerifChange(false)}
                                            className={cn(
                                                "h-8 text-xs gap-2 border border-white/5",
                                                !fontSerif ? "bg-indigo-600/20 text-indigo-400 border-indigo-500/30" : "hover:bg-white/5"
                                            )}
                                        >
                                            <Layout className="h-3 w-3" /> Sans
                                        </Button>
                                        <Button
                                            variant={fontSerif ? "secondary" : "ghost"}
                                            size="sm"
                                            onClick={() => onFontSerifChange(true)}
                                            className={cn(
                                                "h-8 text-xs gap-2 border border-white/5",
                                                fontSerif ? "bg-indigo-600/20 text-indigo-400 border-indigo-500/30" : "hover:bg-white/5"
                                            )}
                                        >
                                            <PenTool className="h-3 w-3" /> Serif
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Theme & Color Box */}
                        <div className="space-y-4 p-3 rounded-xl bg-white/5 border border-white/5">
                            <Label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Theme & Background</Label>
                            <div className="space-y-4">
                                <div className="flex items-center gap-2">
                                    {[
                                        { id: 'light', icon: Sun, label: 'Light' },
                                        { id: 'dark', icon: Moon, label: 'Dark' },
                                        { id: 'sepia', icon: Sun, label: 'Sepia' },
                                    ].map((t) => (
                                        <Button
                                            key={t.id}
                                            variant={theme === t.id ? "secondary" : "ghost"}
                                            size="sm"
                                            onClick={() => onThemeChange(t.id as any)}
                                            className={cn(
                                                "flex-1 h-8 text-[10px] gap-1.5 border border-white/5",
                                                theme === t.id ? "bg-indigo-600/20 text-indigo-400 border-indigo-500/30" : "hover:bg-white/5"
                                            )}
                                        >
                                            <t.icon className="h-3 w-3" />
                                            {t.label}
                                        </Button>
                                    ))}
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs font-bold text-slate-500 uppercase">Page Color</Label>
                                <div className="flex items-center gap-3 p-2 bg-black/40 rounded-lg">
                                    <div className="relative group flex-1 h-8 rounded-md overflow-hidden border border-white/20 cursor-pointer">
                                        <div
                                            className="absolute inset-0 w-full h-full"
                                            style={{ backgroundColor: bgColor }}
                                        />
                                        <input
                                            type="color"
                                            value={bgColor}
                                            onChange={(e) => onBgColorChange(e.target.value)}
                                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                        />
                                    </div>
                                    <button
                                        onClick={() => onBgColorChange('#ffffff')}
                                        className="text-xs text-slate-400 hover:text-white underline decoration-slate-600 underline-offset-4"
                                    >
                                        Reset
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </PopoverContent>
            </Popover>
        </div>
    );
}
