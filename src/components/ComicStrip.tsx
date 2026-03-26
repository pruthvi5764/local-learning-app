import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Play, Pause, BookOpen, ChevronLeft, ChevronRight,
    Sparkles, Volume2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

// ─── Types ────────────────────────────────────────────────────────────────────

type ComicTemplate = 'cyberpunk' | 'medieval' | 'professional' | 'noir' | 'adventure' | 'classroom';

interface SpeechBubble {
    character: string;
    text: string;
    position?: 'left' | 'right' | 'center';
}

interface ComicPanel {
    id: number;
    description?: string;
    setting: string;
    speechBubbles: SpeechBubble[];
    caption?: string;
}

interface ComicCharacter {
    name: string;
    gender: 'male' | 'female' | 'non-binary';
    role?: string;
}

interface ComicScript {
    title: string;
    template?: ComicTemplate;
    characters: ComicCharacter[];
    panels: ComicPanel[];
}

// ─── Theme System ─────────────────────────────────────────────────────────────

interface ThemeConfig {
    name: string;
    panelBg: string;
    activePanelRing: string;
    activePanelShadow: string;
    settingBadgeActive: string;
    settingBadgeIdle: string;
    speechBubbleBg: string;
    speechBubbleBorder: string;
    characterBadgeBg: string;
    captionBg: string;
    captionText: string;
    fontClass: string;
    getSceneBg: (setting: string) => React.CSSProperties;
    overlayGradient: string;
    headerGlow: string;
    avatarStyle: 'adventurer' | 'personas' | 'lorelei' | 'micah' | 'notionists';
}

const THEMES: Record<ComicTemplate, ThemeConfig> = {
    cyberpunk: {
        name: 'Cyberpunk',
        panelBg: 'bg-slate-950 border-cyan-500/20',
        activePanelRing: 'ring-2 ring-cyan-400/60',
        activePanelShadow: 'shadow-[0_0_50px_rgba(34,211,238,0.15)]',
        settingBadgeActive: 'bg-cyan-400 text-slate-950 border-cyan-300',
        settingBadgeIdle: 'bg-slate-950/80 text-cyan-400/70 border-cyan-500/20',
        speechBubbleBg: 'bg-slate-900/90 backdrop-blur-2xl border border-cyan-400/30',
        speechBubbleBorder: 'border-cyan-400/30',
        characterBadgeBg: 'bg-cyan-500',
        captionBg: 'bg-cyan-500/10 border-t border-cyan-500/20',
        captionText: 'text-cyan-300',
        fontClass: "font-['Space_Grotesk',sans-serif]",
        getSceneBg: (s) => {
            const l = s.toLowerCase();
            if (l.includes('server') || l.includes('data')) return { background: 'linear-gradient(135deg, #020617 0%, #0c1445 50%, #020617 100%)' };
            if (l.includes('neon') || l.includes('city')) return { background: 'linear-gradient(135deg, #020617 0%, #1a0533 50%, #020617 100%)' };
            if (l.includes('lab') || l.includes('tech')) return { background: 'linear-gradient(135deg, #020617 0%, #0a2a2a 50%, #020617 100%)' };
            return { background: 'linear-gradient(135deg, #020617 0%, #0f172a 50%, #020617 100%)' };
        },
        overlayGradient: 'from-slate-950 via-slate-950/20 to-transparent',
        headerGlow: 'drop-shadow-[0_0_20px_rgba(34,211,238,0.4)]',
        avatarStyle: 'personas',
    },
    medieval: {
        name: 'Medieval',
        panelBg: 'bg-amber-950/30 border-amber-700/30',
        activePanelRing: 'ring-2 ring-amber-500/60',
        activePanelShadow: 'shadow-[0_0_50px_rgba(245,158,11,0.15)]',
        settingBadgeActive: 'bg-amber-600 text-white border-amber-500',
        settingBadgeIdle: 'bg-amber-950/80 text-amber-400/70 border-amber-700/20',
        speechBubbleBg: 'bg-amber-950/90 backdrop-blur-2xl border border-amber-600/30',
        speechBubbleBorder: 'border-amber-600/30',
        characterBadgeBg: 'bg-amber-600',
        captionBg: 'bg-amber-600/10 border-t border-amber-600/20',
        captionText: 'text-amber-300',
        fontClass: "font-['Space_Grotesk',sans-serif]",
        getSceneBg: (s) => {
            const l = s.toLowerCase();
            if (l.includes('castle') || l.includes('throne')) return { background: 'linear-gradient(135deg, #1c0a00 0%, #3d1a00 50%, #1c0a00 100%)' };
            if (l.includes('forest') || l.includes('field')) return { background: 'linear-gradient(135deg, #0a1a00 0%, #1a3300 50%, #0a1a00 100%)' };
            if (l.includes('tavern') || l.includes('inn')) return { background: 'linear-gradient(135deg, #1a0a00 0%, #2d1500 50%, #1a0a00 100%)' };
            return { background: 'linear-gradient(135deg, #1c0a00 0%, #2d1500 50%, #1c0a00 100%)' };
        },
        overlayGradient: 'from-amber-950 via-amber-950/20 to-transparent',
        headerGlow: 'drop-shadow-[0_0_20px_rgba(245,158,11,0.4)]',
        avatarStyle: 'lorelei',
    },
    professional: {
        name: 'Professional',
        panelBg: 'bg-slate-900 border-indigo-500/20',
        activePanelRing: 'ring-2 ring-indigo-400/60',
        activePanelShadow: 'shadow-[0_0_50px_rgba(99,102,241,0.15)]',
        settingBadgeActive: 'bg-indigo-600 text-white border-indigo-500',
        settingBadgeIdle: 'bg-slate-900/80 text-indigo-400/70 border-indigo-500/20',
        speechBubbleBg: 'bg-slate-800/90 backdrop-blur-2xl border border-indigo-400/30',
        speechBubbleBorder: 'border-indigo-400/30',
        characterBadgeBg: 'bg-indigo-600',
        captionBg: 'bg-indigo-600/10 border-t border-indigo-600/20',
        captionText: 'text-indigo-300',
        fontClass: "font-['Space_Grotesk',sans-serif]",
        getSceneBg: (s) => {
            const l = s.toLowerCase();
            if (l.includes('office') || l.includes('meeting')) return { background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)' };
            if (l.includes('boardroom') || l.includes('conference')) return { background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)' };
            return { background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)' };
        },
        overlayGradient: 'from-slate-900 via-slate-900/20 to-transparent',
        headerGlow: 'drop-shadow-[0_0_20px_rgba(99,102,241,0.4)]',
        avatarStyle: 'notionists',
    },
    noir: {
        name: 'Noir',
        panelBg: 'bg-zinc-950 border-zinc-700/30',
        activePanelRing: 'ring-2 ring-zinc-400/60',
        activePanelShadow: 'shadow-[0_0_50px_rgba(161,161,170,0.1)]',
        settingBadgeActive: 'bg-zinc-300 text-zinc-950 border-zinc-200',
        settingBadgeIdle: 'bg-zinc-950/80 text-zinc-400/70 border-zinc-700/20',
        speechBubbleBg: 'bg-zinc-900/90 backdrop-blur-2xl border border-zinc-600/30',
        speechBubbleBorder: 'border-zinc-600/30',
        characterBadgeBg: 'bg-zinc-600',
        captionBg: 'bg-zinc-700/10 border-t border-zinc-700/20',
        captionText: 'text-zinc-400',
        fontClass: "font-['Space_Grotesk',sans-serif]",
        getSceneBg: (s) => {
            return { background: 'linear-gradient(135deg, #09090b 0%, #18181b 50%, #09090b 100%)' };
        },
        overlayGradient: 'from-zinc-950 via-zinc-950/20 to-transparent',
        headerGlow: 'drop-shadow-[0_0_20px_rgba(161,161,170,0.3)]',
        avatarStyle: 'micah',
    },
    adventure: {
        name: 'Adventure',
        panelBg: 'bg-emerald-950/30 border-emerald-500/20',
        activePanelRing: 'ring-2 ring-emerald-400/60',
        activePanelShadow: 'shadow-[0_0_50px_rgba(52,211,153,0.15)]',
        settingBadgeActive: 'bg-emerald-500 text-white border-emerald-400',
        settingBadgeIdle: 'bg-emerald-950/80 text-emerald-400/70 border-emerald-500/20',
        speechBubbleBg: 'bg-emerald-950/90 backdrop-blur-2xl border border-emerald-400/30',
        speechBubbleBorder: 'border-emerald-400/30',
        characterBadgeBg: 'bg-emerald-500',
        captionBg: 'bg-emerald-500/10 border-t border-emerald-500/20',
        captionText: 'text-emerald-300',
        fontClass: "font-['Space_Grotesk',sans-serif]",
        getSceneBg: (s) => {
            const l = s.toLowerCase();
            if (l.includes('jungle') || l.includes('forest')) return { background: 'linear-gradient(135deg, #022c22 0%, #064e3b 50%, #022c22 100%)' };
            if (l.includes('ocean') || l.includes('sea')) return { background: 'linear-gradient(135deg, #0c1a2e 0%, #0e3a5c 50%, #0c1a2e 100%)' };
            if (l.includes('mountain') || l.includes('cave')) return { background: 'linear-gradient(135deg, #1a1a2e 0%, #2d3561 50%, #1a1a2e 100%)' };
            if (l.includes('lab') || l.includes('research')) return { background: 'linear-gradient(135deg, #022c22 0%, #0a3d2e 50%, #022c22 100%)' };
            return { background: 'linear-gradient(135deg, #022c22 0%, #064e3b 50%, #022c22 100%)' };
        },
        overlayGradient: 'from-emerald-950 via-emerald-950/20 to-transparent',
        headerGlow: 'drop-shadow-[0_0_20px_rgba(52,211,153,0.4)]',
        avatarStyle: 'adventurer',
    },
    classroom: {
        name: 'Classroom',
        panelBg: 'bg-sky-950/30 border-sky-500/20',
        activePanelRing: 'ring-2 ring-sky-400/60',
        activePanelShadow: 'shadow-[0_0_50px_rgba(56,189,248,0.15)]',
        settingBadgeActive: 'bg-sky-500 text-white border-sky-400',
        settingBadgeIdle: 'bg-sky-950/80 text-sky-400/70 border-sky-500/20',
        speechBubbleBg: 'bg-sky-950/90 backdrop-blur-2xl border border-sky-400/30',
        speechBubbleBorder: 'border-sky-400/30',
        characterBadgeBg: 'bg-sky-500',
        captionBg: 'bg-sky-500/10 border-t border-sky-500/20',
        captionText: 'text-sky-300',
        fontClass: "font-['Space_Grotesk',sans-serif]",
        getSceneBg: (s) => {
            const l = s.toLowerCase();
            if (l.includes('classroom') || l.includes('school')) return { background: 'linear-gradient(135deg, #0c1a2e 0%, #0e3a5c 50%, #0c1a2e 100%)' };
            if (l.includes('library') || l.includes('study')) return { background: 'linear-gradient(135deg, #0c1a2e 0%, #1e3a5f 50%, #0c1a2e 100%)' };
            return { background: 'linear-gradient(135deg, #0c1a2e 0%, #0e3a5c 50%, #0c1a2e 100%)' };
        },
        overlayGradient: 'from-sky-950 via-sky-950/20 to-transparent',
        headerGlow: 'drop-shadow-[0_0_20px_rgba(56,189,248,0.4)]',
        avatarStyle: 'adventurer',
    },
};

// ─── TTS Scheduler ────────────────────────────────────────────────────────────

const TTSScheduler = {
    _currentUtterance: null as SpeechSynthesisUtterance | null,
    _activeOwner: null as string | null,

    _getVoiceSettings(charName: string, genderHint?: string) {
        const allVoices = window.speechSynthesis.getVoices();
        const voices = allVoices.filter(v => v.lang.startsWith('en-'));

        const maleVoice = voices.find(v =>
            v.name.includes("Google UK English Male") ||
            v.name.includes("Microsoft David") ||
            (v.name.toLowerCase().includes("male") && !v.name.toLowerCase().includes("female"))
        ) || voices[0];

        const femaleVoice = voices.find(v =>
            v.name.includes("Google US English") ||
            v.name.includes("Microsoft Zira") ||
            v.name.includes("Samantha") ||
            v.name.toLowerCase().includes("female")
        ) || voices.find(v => v !== maleVoice) || voices[0];

        const isFemale = genderHint === 'female';
        const selectedVoice = isFemale ? femaleVoice : maleVoice;

        return {
            voice: selectedVoice,
            pitch: isFemale ? 1.15 : 0.88,
            rate: 0.92,
        };
    },

    play(text: string, charName: string, owner: string, genderHint?: string): Promise<void> {
        return new Promise((resolve) => {
            this.stop(owner);
            this._activeOwner = owner;
            const utt = new SpeechSynthesisUtterance(text);
            const settings = this._getVoiceSettings(charName, genderHint);
            if (settings.voice) utt.voice = settings.voice;
            utt.pitch = settings.pitch;
            utt.rate = settings.rate;
            utt.onend = () => {
                if (this._activeOwner === owner) {
                    this._activeOwner = null;
                    this._currentUtterance = null;
                }
                resolve();
            };
            utt.onerror = () => resolve();
            this._currentUtterance = utt;
            window.speechSynthesis.speak(utt);
        });
    },

    stop(owner: string) {
        if (this._activeOwner === owner || owner === 'system') {
            window.speechSynthesis.cancel();
            this._activeOwner = null;
            this._currentUtterance = null;
        }
    }
};

// ─── Constants ────────────────────────────────────────────────────────────────

const PANELS_PER_PAGE = 2;

// ─── Props ────────────────────────────────────────────────────────────────────

interface ComicStripProps {
    scriptJson?: string;
    script?: ComicScript;
    className?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function ComicStrip({ scriptJson, script: propScript, className }: ComicStripProps) {
    const script = useMemo(() => {
        if (propScript) return propScript;
        if (!scriptJson) return null;
        try {
            return JSON.parse(scriptJson) as ComicScript;
        } catch (e) {
            console.error("Failed to parse comic script JSON", e);
            return null;
        }
    }, [scriptJson, propScript]);

    const [page, setPage] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [activeGlobalPanelIdx, setActiveGlobalPanelIdx] = useState(0);
    const [currentBubbleIndex, setCurrentBubbleIndex] = useState(-1);
    const [isReadMode, setIsReadMode] = useState(false);

    const panelRefs = useRef<Map<number, HTMLDivElement>>(new Map());
    const componentId = useRef(`comic-${Math.random().toString(36).substr(2, 9)}`);
    const gridTotalPages = Math.ceil((script?.panels?.length || 0) / PANELS_PER_PAGE);

    // Resolve theme
    const theme: ThemeConfig = useMemo(() => {
        const t = script?.template;
        return (t && THEMES[t]) ? THEMES[t] : THEMES['adventure'];
    }, [script]);

    // Gender inference (AI-provided data takes priority)
    const inferGender = (name: string, hint?: string): 'male' | 'female' => {
        if (hint === 'male' || hint === 'female') return hint;
        const clean = name.toLowerCase();
        if (/(mom|mother|mrs|ms|miss|aunt|sister|grandma|lady|girl|woman|ella|anna|luna|sara|maya|nova|emma|olivia|ava|sophia|isabella|mia|charlotte|priya|zara|rosa|chen|elara)/i.test(clean)) return 'female';
        if (/(dad|father|mr|sir|brother|grandpa|boy|man|uncle|john|james|william|oliver|henry|lucas|ben|jack|kai|leo|marcus|aldric|arjun)/i.test(clean)) return 'male';
        return 'male';
    };

    const charMap = useMemo(() => {
        const map: Record<string, { color: string; position: 'left' | 'right' | 'center', rotation: number, gender: 'male' | 'female' }> = {};
        if (script?.characters) {
            script.characters.forEach((char, idx) => {
                const posOptions: ('left' | 'right' | 'center')[] = ['left', 'right', 'center'];
                map[char.name] = {
                    color: '#fde047',
                    position: posOptions[idx % 3],
                    rotation: (idx % 2 === 0 ? 1 : -1) * (2 + Math.random() * 2),
                    gender: inferGender(char.name, char.gender)
                };
            });
        }
        (script?.panels || []).forEach(p => {
            (p.speechBubbles || []).forEach(b => {
                if (!map[b.character]) {
                    const idx = Object.keys(map).length;
                    const posOptions: ('left' | 'right' | 'center')[] = ['left', 'right', 'center'];
                    map[b.character] = {
                        color: '#fde047',
                        position: posOptions[idx % 3],
                        rotation: (idx % 2 === 0 ? 1 : -1) * (2 + Math.random() * 2),
                        gender: inferGender(b.character)
                    };
                }
            });
        });
        return map;
    }, [script]);

    const stopPlayback = () => {
        setIsPlaying(false);
        TTSScheduler.stop(componentId.current);
    };

    useEffect(() => {
        if (!isPlaying || isReadMode || !script) {
            TTSScheduler.stop(componentId.current);
            return;
        }
        let isMounted = true;
        async function playNext() {
            if (!isPlaying || !script) return;
            const panel = script.panels[activeGlobalPanelIdx];
            if (!panel) { stopPlayback(); return; }

            if (currentBubbleIndex === -1) {
                const prevPanel = activeGlobalPanelIdx > 0 ? script.panels[activeGlobalPanelIdx - 1] : null;
                const isNewSetting = !prevPanel || prevPanel.setting !== panel.setting;
                if (isNewSetting) {
                    await TTSScheduler.play(`Scene: ${panel.setting}`, "Narrator", componentId.current);
                } else {
                    await new Promise(r => setTimeout(r, 400));
                }
                if (isMounted && isPlaying) setCurrentBubbleIndex(0);
                return;
            }

            if (currentBubbleIndex >= 0) {
                if (currentBubbleIndex < panel.speechBubbles.length) {
                    const b = panel.speechBubbles[currentBubbleIndex];
                    const gender = charMap[b.character]?.gender || 'male';
                    await TTSScheduler.play(b.text, b.character, componentId.current, gender);
                    if (!isMounted || !isPlaying) return;
                    if (currentBubbleIndex < panel.speechBubbles.length - 1) {
                        setCurrentBubbleIndex(currentBubbleIndex + 1);
                        return;
                    }
                }
                // Play caption if present
                if (panel.caption && currentBubbleIndex === panel.speechBubbles.length) {
                    await TTSScheduler.play(panel.caption, "Narrator", componentId.current);
                    if (!isMounted || !isPlaying) return;
                }
                if (activeGlobalPanelIdx < script.panels.length - 1) {
                    const nextPanelIdx = activeGlobalPanelIdx + 1;
                    const nextPage = Math.floor(nextPanelIdx / PANELS_PER_PAGE);
                    if (nextPage !== page) setPage(nextPage);
                    setActiveGlobalPanelIdx(nextPanelIdx);
                    setCurrentBubbleIndex(-1);
                } else {
                    stopPlayback();
                }
            }
        }
        playNext();
        return () => { isMounted = false; };
    }, [isPlaying, activeGlobalPanelIdx, currentBubbleIndex, isReadMode, script, charMap, page]);

    useEffect(() => {
        if (isPlaying || isReadMode) {
            const el = panelRefs.current.get(activeGlobalPanelIdx);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }, [activeGlobalPanelIdx, isPlaying, isReadMode]);

    const visiblePanels = (script?.panels || []).slice(page * PANELS_PER_PAGE, (page + 1) * PANELS_PER_PAGE);

    const getAvatarUrl = (name: string, gender?: 'male' | 'female') => {
        const seed = name.replace(/\s/g, '_').toLowerCase();
        const avatarStyle = theme.avatarStyle;

        if (avatarStyle === 'personas') {
            // Cyberpunk - personas style
            const bgColors = gender === 'female' ? 'b45309,7c3aed' : '0e7490,1d4ed8';
            return `https://api.dicebear.com/7.x/personas/svg?seed=${seed}&backgroundColor=${bgColors}`;
        }
        if (avatarStyle === 'lorelei') {
            // Medieval - lorelei style
            const bgColors = gender === 'female' ? '78350f,92400e' : '1c1917,292524';
            return `https://api.dicebear.com/7.x/lorelei/svg?seed=${seed}&backgroundColor=${bgColors}`;
        }
        if (avatarStyle === 'micah') {
            // Noir - micah style (grayscale)
            const bgColors = '18181b,27272a';
            return `https://api.dicebear.com/7.x/micah/svg?seed=${seed}&backgroundColor=${bgColors}`;
        }
        if (avatarStyle === 'notionists') {
            // Professional - notionists style
            const bgColors = gender === 'female' ? '312e81,4338ca' : '1e3a5f,1e40af';
            return `https://api.dicebear.com/7.x/notionists/svg?seed=${seed}&backgroundColor=${bgColors}`;
        }
        // Default adventurer (adventure + classroom)
        const bgColors = gender === 'female'
            ? 'fecaca,fde047,fdba74'
            : 'bfdbfe,bbf7d0,cbd5e1';
        return `https://api.dicebear.com/7.x/adventurer/svg?seed=${seed}&backgroundColor=${bgColors}&flip=true`;
    };

    const HalftonePattern = ({ opacity = 0.05 }: { opacity?: number }) => (
        <div className="absolute inset-0 pointer-events-none z-0" style={{ opacity }}>
            <svg width="100%" height="100%">
                <pattern id="halftone" x="0" y="0" width="10" height="10" patternUnits="userSpaceOnUse">
                    <circle cx="2" cy="2" r="1.5" fill="currentColor" />
                </pattern>
                <rect width="100%" height="100%" fill="url(#halftone)" />
            </svg>
        </div>
    );

    if (!script) {
        return (
            <div className="flex flex-col items-center justify-center p-8 bg-[#020617] font-bold h-full text-white">
                <div className="relative mb-6">
                    <div className="absolute inset-0 bg-rose-500/20 blur-2xl rounded-full" />
                    <Sparkles className="w-12 h-12 text-rose-400 relative z-10 animate-pulse" />
                </div>
                <p className="text-sm font-black uppercase tracking-[0.3em] text-rose-300">Synchronizing Reality...</p>
            </div>
        );
    }

    return (
        <div className={cn(`flex flex-col h-full bg-[#020617] overflow-hidden relative text-slate-200`, theme.fontClass, className)}>

            {/* Theme Badge Header */}
            <div className="shrink-0 px-4 pt-3 pb-1 flex items-center gap-2">
                <span className={cn(
                    "text-[9px] font-black uppercase tracking-[0.3em] px-3 py-1 rounded-full border",
                    theme.settingBadgeActive
                )}>
                    {theme.name} Story
                </span>
                <span className="text-[9px] text-slate-500 uppercase tracking-widest font-bold truncate flex-1">
                    {script.title}
                </span>
                {/* Character roster */}
                <div className="flex items-center gap-1">
                    {script.characters?.slice(0, 3).map((char) => {
                        const gender = inferGender(char.name, char.gender);
                        return (
                            <div key={char.name} className="relative group">
                                <img
                                    src={getAvatarUrl(char.name, gender)}
                                    alt={char.name}
                                    className="w-7 h-7 rounded-full border border-white/10 object-cover"
                                />
                                <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-slate-900 flex items-center justify-center"
                                    style={{ background: gender === 'female' ? '#f43f5e' : '#3b82f6' }}>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Comic Sheet - Immersive Stage */}
            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-0 bg-[#020617] flex justify-center items-start no-scrollbar relative">

                {/* Canvas */}
                <div className="w-full min-h-full bg-transparent px-0 py-2 md:p-4 gap-6 md:grid md:grid-cols-2 content-start relative">
                    <HalftonePattern opacity={0.03} />

                    {visiblePanels.map((panel, idx) => {
                        const globalIdx = (page * PANELS_PER_PAGE) + idx;
                        const isActivePanel = globalIdx === activeGlobalPanelIdx;
                        const isFullWidth = (visiblePanels.length % 2 !== 0 && idx === visiblePanels.length - 1);

                        return (
                            <div
                                key={panel.id}
                                ref={(el) => { if (el) panelRefs.current.set(globalIdx, el); }}
                                className={cn(
                                    "relative rounded-[2rem] min-h-[400px] md:min-h-[480px] flex flex-col overflow-hidden transition-all duration-500 border",
                                    theme.panelBg,
                                    isFullWidth ? "md:col-span-2" : "",
                                    (isActivePanel || isReadMode)
                                        ? cn(theme.activePanelRing, theme.activePanelShadow, "scale-[1.01] z-10")
                                        : "opacity-55 scale-[0.98]"
                                )}
                            >
                                {/* Scene Setting Badge */}
                                <div className={cn(
                                    "absolute top-4 left-4 px-3 py-1 z-20 transition-all font-black uppercase text-[9px] tracking-widest rounded-full backdrop-blur-md border",
                                    (isActivePanel && currentBubbleIndex === -1 && isPlaying)
                                        ? theme.settingBadgeActive
                                        : theme.settingBadgeIdle
                                )}>
                                    {panel.setting || "SCENE"}
                                </div>

                                {/* Panel Number */}
                                <div className="absolute top-4 right-4 z-20 w-7 h-7 rounded-full bg-black/40 border border-white/10 flex items-center justify-center">
                                    <span className="text-[9px] font-black text-white/60">{panel.id}</span>
                                </div>

                                {/* Dynamic Scene Background */}
                                <div
                                    className="absolute inset-0 z-0 transition-all duration-700 ease-out"
                                    style={theme.getSceneBg(panel.setting)}
                                >
                                    <div className={cn("absolute inset-0 bg-gradient-to-t opacity-80", theme.overlayGradient)} />
                                </div>

                                {/* Character Stage */}
                                <div className="flex-1 relative flex items-end justify-center px-4 pb-0 pt-16 z-10 overflow-hidden">
                                    {(() => {
                                        const uniqueSpeakers = Array.from(new Set(panel.speechBubbles.map(b => b.character)));
                                        const actors = uniqueSpeakers.length > 0 ? uniqueSpeakers : (script?.characters.slice(0, 2).map(c => c.name) || []);

                                        return actors.map((name, actorIdx) => {
                                            const isSpeaking = isActivePanel && script!.panels[globalIdx].speechBubbles?.[currentBubbleIndex]?.character === name;
                                            const position = actorIdx === 0 ? 'left' : 'right';
                                            const isRight = position === 'right';
                                            const gender = charMap[name]?.gender || 'male';

                                            let posClass = "left-[-10%] md:left-[2%]";
                                            if (isRight) posClass = "right-[-10%] md:right-[2%]";

                                            return (
                                                <div
                                                    key={name}
                                                    className={cn(
                                                        "absolute bottom-[-5%] w-[65%] md:w-[50%] h-[90%] transition-all duration-700 origin-bottom flex flex-col items-center",
                                                        posClass,
                                                        isSpeaking
                                                            ? cn("z-30 scale-110", `filter ${theme.headerGlow}`)
                                                            : "z-20 scale-100 grayscale-[0.4] brightness-60",
                                                    )}
                                                >
                                                    <div className={cn("relative w-full h-full", isRight && "transform -scale-x-100")}>
                                                        <img
                                                            src={getAvatarUrl(name, gender)}
                                                            alt={name}
                                                            className="w-full h-full object-contain filter relative z-10"
                                                        />
                                                    </div>
                                                    {/* Name label */}
                                                    <div className={cn(
                                                        "absolute bottom-2 px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider text-white",
                                                        theme.characterBadgeBg
                                                    )}>
                                                        {name}
                                                    </div>
                                                </div>
                                            );
                                        });
                                    })()}
                                </div>

                                {/* Speech Overlay */}
                                <div className="absolute inset-0 pointer-events-none z-[40]">
                                    {!isReadMode && isActivePanel && currentBubbleIndex >= 0 && (() => {
                                        const bubble = script!.panels[globalIdx].speechBubbles[currentBubbleIndex];
                                        if (!bubble) return null;
                                        const speakerGender = charMap[bubble.character]?.gender || 'male';

                                        return (
                                            <div className="w-full h-full flex items-start justify-center pt-20 px-6">
                                                <motion.div
                                                    key={`${globalIdx}-${currentBubbleIndex}`}
                                                    initial={{ y: 16, opacity: 0, scale: 0.92 }}
                                                    animate={{ y: 0, opacity: 1, scale: 1 }}
                                                    className={cn("rounded-3xl px-6 py-5 shadow-2xl max-w-full relative pointer-events-auto text-center", theme.speechBubbleBg)}
                                                >
                                                    <div className={cn(
                                                        "absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full flex items-center gap-1.5",
                                                        theme.characterBadgeBg
                                                    )}>
                                                        <div className={cn(
                                                            "w-2 h-2 rounded-full",
                                                            speakerGender === 'female' ? 'bg-pink-200' : 'bg-blue-200'
                                                        )} />
                                                        <span className="text-[8px] font-black uppercase tracking-widest text-white">{bubble.character}</span>
                                                        <Volume2 className="w-2.5 h-2.5 text-white/60 animate-pulse" />
                                                    </div>
                                                    <p className="text-sm md:text-base font-bold text-white leading-relaxed mt-1">
                                                        {bubble.text}
                                                    </p>
                                                </motion.div>
                                            </div>
                                        );
                                    })()}

                                    {isReadMode && (
                                        <div className="absolute inset-x-4 top-16 bottom-8 overflow-y-auto no-scrollbar flex flex-col gap-2.5 p-3 pointer-events-auto bg-black/50 backdrop-blur-xl rounded-[1.5rem] border border-white/5">
                                            {panel.speechBubbles.map((bubble, bIdx) => {
                                                const speakerGender = charMap[bubble.character]?.gender || 'male';
                                                return (
                                                    <div
                                                        key={bIdx}
                                                        className={cn("rounded-2xl px-4 py-3 shadow-xl", theme.speechBubbleBg)}
                                                    >
                                                        <div className="flex items-center gap-2 mb-1.5">
                                                            <div className={cn(
                                                                "w-2 h-2 rounded-full",
                                                                speakerGender === 'female' ? 'bg-pink-400' : 'bg-blue-400'
                                                            )} />
                                                            <span className={cn("text-[9px] font-black uppercase tracking-wider", theme.captionText)}>
                                                                {bubble.character}
                                                            </span>
                                                        </div>
                                                        <p className="text-xs md:text-sm font-medium leading-relaxed text-slate-200">
                                                            {bubble.text}
                                                        </p>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>

                                {/* Caption */}
                                {panel.caption && (
                                    <div className={cn(
                                        "mt-auto px-4 py-2 text-[10px] font-black uppercase text-center tracking-[0.25em] italic",
                                        theme.captionBg, theme.captionText
                                    )}>
                                        {panel.caption}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Footer Controls */}
            <div className="shrink-0 p-4 md:p-5 pb-6 md:pb-5 bg-slate-900/60 backdrop-blur-3xl border-t border-white/5 flex justify-between items-center z-50 gap-4 shadow-2xl">
                <Button
                    onClick={() => setPage(p => Math.max(0, p - 1))}
                    disabled={page === 0}
                    className="bg-white/5 text-white hover:bg-white/10 disabled:opacity-30 border border-white/10 w-11 h-11 md:w-12 md:h-12 rounded-2xl flex items-center justify-center p-0"
                >
                    <ChevronLeft className="w-5 h-5" />
                </Button>

                <div className="flex items-center gap-3 md:gap-5">
                    <Button
                        onClick={() => {
                            if (isPlaying) {
                                stopPlayback();
                            } else {
                                setIsReadMode(false);
                                setIsPlaying(true);
                                setActiveGlobalPanelIdx(page * PANELS_PER_PAGE);
                                setCurrentBubbleIndex(-1);
                            }
                        }}
                        className={cn(
                            "gap-2 font-black rounded-2xl px-6 h-11 md:h-12 shadow-xl transition-all active:scale-95 text-sm",
                            isPlaying
                                ? "bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30"
                                : "text-white border border-white/10 bg-white/10 hover:bg-white/20"
                        )}
                    >
                        {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                        {isPlaying ? 'Pause' : 'Play Story'}
                    </Button>

                    <Button
                        onClick={() => {
                            stopPlayback();
                            setIsReadMode(r => !r);
                        }}
                        className={cn(
                            "gap-2 font-black rounded-2xl px-5 h-11 md:h-12 shadow-xl transition-all active:scale-95 text-sm border",
                            isReadMode
                                ? cn("text-white", theme.characterBadgeBg, "border-transparent")
                                : "bg-white/5 text-slate-400 hover:bg-white/10 border-white/10"
                        )}
                    >
                        <BookOpen className="h-4 w-4" />
                        Read
                    </Button>
                </div>

                <Button
                    onClick={() => setPage(p => Math.min(gridTotalPages - 1, p + 1))}
                    disabled={page >= gridTotalPages - 1}
                    className="bg-white/5 text-white hover:bg-white/10 disabled:opacity-30 border border-white/10 w-11 h-11 md:w-12 md:h-12 rounded-2xl flex items-center justify-center p-0"
                >
                    <ChevronRight className="w-5 h-5" />
                </Button>
            </div>

            {/* Page Indicator */}
            {gridTotalPages > 1 && (
                <div className="shrink-0 flex justify-center gap-1.5 pb-3 bg-slate-900/60">
                    {Array.from({ length: gridTotalPages }).map((_, i) => (
                        <button
                            key={i}
                            onClick={() => setPage(i)}
                            className={cn(
                                "rounded-full transition-all duration-300",
                                i === page ? cn("w-6 h-2", theme.characterBadgeBg) : "w-2 h-2 bg-white/20"
                            )}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
