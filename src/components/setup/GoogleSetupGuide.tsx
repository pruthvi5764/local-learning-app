import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { ChevronUp, ChevronDown, Check, X, ExternalLink, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';

// Step Definition
interface GuideStep {
    id: number;
    title: string;
    instruction: string;
    imagePlaceholder: string; // In real app, this would be an image path
    color: string;
}

const STEPS: GuideStep[] = [
    {
        id: 1,
        title: "Create Project",
        instruction: "Tap 'Select a Project' (top left) → 'New Project'. Name it 'My AI Tutor' and tap CREATE.",
        imagePlaceholder: "Select Project > New Project",
        color: "bg-blue-500"
    },
    {
        id: 2,
        title: "Enable API",
        instruction: "Tap the Menu (≡) → 'APIs & Services' → 'Library'. Search for 'YouTube Data API v3' and tap ENABLE.",
        imagePlaceholder: "APIs > Library > YouTube Data API",
        color: "bg-red-500"
    },
    {
        id: 3,
        title: "Create Credentials",
        instruction: "Tap 'Create Credentials' (top right). Choose 'YouTube Data API v3' and 'Public Data'.",
        imagePlaceholder: "Create Credentials > Public Data",
        color: "bg-green-500"
    },
    {
        id: 4,
        title: "Copy API Key",
        instruction: "Copy the API key starting with 'AIza...'. You'll need it for the next step.",
        imagePlaceholder: "Copy Key 'AIza...'",
        color: "bg-purple-500"
    }
];

export const GoogleSetupGuide = () => {
    const { setAISettings } = useAppStore();
    const [isVisible, setIsVisible] = useState(false);
    const [isExpanded, setIsExpanded] = useState(true);
    const [currentStepId, setCurrentStepId] = useState(1);
    const [inputKey, setInputKey] = useState("");
    const [validationError, setValidationError] = useState<string | null>(null);

    // Initial Load & Persistence
    useEffect(() => {
        const active = localStorage.getItem('google_guide_active');
        if (active === 'true') {
            setIsVisible(true);
            const savedStep = localStorage.getItem('google_guide_step');
            if (savedStep) setCurrentStepId(parseInt(savedStep));
        }

        // Visibility API for Auto-Resume
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                // When app comes to foreground, ensure sheet is expanded and ready
                const active = localStorage.getItem('google_guide_active');
                if (active === 'true') {
                    setIsVisible(true);
                    setIsExpanded(true);
                }
            }
        };

        // Storage Event for activation
        const handleStorageChange = () => {
            const active = localStorage.getItem('google_guide_active');
            if (active === 'true') {
                setIsVisible(true);
                setIsExpanded(true);
            } else {
                setIsVisible(false);
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('storage', handleStorageChange);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('storage', handleStorageChange);
        };
    }, []);

    // Save step on change
    useEffect(() => {
        if (isVisible) {
            localStorage.setItem('google_guide_step', currentStepId.toString());
        }
    }, [currentStepId, isVisible]);

    const startGuide = () => {
        localStorage.setItem('google_guide_active', 'true');
        setIsVisible(true);
        window.open('https://console.cloud.google.com/welcome?project=_', '_blank');
    };

    const stopGuide = () => {
        localStorage.setItem('google_guide_active', 'false');
        localStorage.removeItem('google_guide_step');
        setIsVisible(false);
    };

    const nextStep = () => {
        if (currentStepId < STEPS.length) {
            setCurrentStepId(prev => prev + 1);
        } else {
            // Final step validation is handled by UI
        }
    };

    const prevStep = () => {
        if (currentStepId > 1) setCurrentStepId(prev => prev - 1);
    };

    const handleKeySubmit = () => {
        if (!inputKey.startsWith('AIza')) {
            setValidationError('Key usually starts with "AIza"');
            return;
        }
        // Success
        setAISettings({ youtubeApiKey: inputKey });
        stopGuide();
        // Maybe trigger a confetti or success toast here
    };

    // Derived State
    const currentStep = STEPS.find(s => s.id === currentStepId) || STEPS[0];
    const isLastStep = currentStepId === STEPS.length;

    if (!isVisible) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ y: "100%" }}
                animate={{ y: isExpanded ? "0%" : "85%" }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                className="fixed bottom-0 left-0 right-0 z-[100] bg-zinc-900 border-t border-white/10 shadow-[0_-10px_40px_rgba(0,0,0,0.5)] rounded-t-3xl overflow-hidden touch-none"
                style={{ height: isExpanded ? '60vh' : '25vh' }}
            >
                {/* Drag Handle / Header */}
                <div
                    className="h-10 w-full flex items-center justify-center cursor-pointer active:cursor-grabbing hover:bg-white/5 transition-colors absolute top-0 z-20 bg-zinc-900/90 backdrop-blur-md border-b border-white/5"
                    onClick={() => setIsExpanded(!isExpanded)}
                >
                    <div className="w-12 h-1.5 bg-zinc-700 rounded-full" />
                </div>

                {/* Content Container */}
                <div className="h-full pt-12 pb-6 px-6 flex flex-col relative">

                    {/* Header: Progress & Title */}
                    <div className="flex justify-between items-start mb-4">
                        <div>
                            <span className="text-xs font-medium text-emerald-400 flex items-center gap-1 mb-1">
                                <ShieldCheck className="w-3 h-3" /> Step {currentStep.id} of {STEPS.length}
                            </span>
                            <h2 className="text-xl font-bold text-white leading-tight">
                                {currentStep.title}
                            </h2>
                        </div>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="text-zinc-500 hover:text-red-400 -mr-2"
                            onClick={stopGuide}
                        >
                            <X className="w-5 h-5" />
                        </Button>
                    </div>

                    {/* Dynamic Step Content */}
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={currentStep.id}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="flex-1 flex flex-col gap-4 overflow-y-auto"
                        >
                            {/* Visual Aid (Simulated Screenshot) */}
                            <div className={`w-full h-32 ${currentStep.color} rounded-xl bg-opacity-20 flex items-center justify-center border border-white/10 relative overflow-hidden group`}>
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <p className="text-white/80 font-mono text-sm text-center px-4">
                                        {currentStep.imagePlaceholder}
                                    </p>
                                </div>
                                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                                <div className="absolute bottom-2 right-2">
                                    {/* Simulated Finger Tap */}
                                    <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-sm border border-white/40 flex items-center justify-center animate-pulse">
                                        <div className="w-3 h-3 bg-white rounded-full shadow-[0_0_10px_white]" />
                                    </div>
                                </div>
                            </div>

                            {/* Main Instruction */}
                            <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                                <div className="flex gap-3">
                                    <div className="mt-1 min-w-[24px]">
                                        <div className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-xs font-bold border border-blue-500/40">
                                            i
                                        </div>
                                    </div>
                                    <p className="text-zinc-300 text-lg leading-snug">
                                        {currentStep.instruction}
                                    </p>
                                </div>
                            </div>

                            {/* Trust Badge */}
                            <div className="flex items-center gap-2 px-2 py-1 bg-blue-500/10 rounded-lg w-fit border border-blue-500/20">
                                <ShieldCheck className="w-3 h-3 text-blue-400" />
                                <span className="text-[10px] text-blue-300 font-medium">Google Safe • No Billing Charge</span>
                            </div>

                        </motion.div>
                    </AnimatePresence>

                    {/* Action Bar */}
                    <div className="mt-4 pt-4 border-t border-white/5 space-y-3">
                        {isLastStep ? (
                            <div className="space-y-3">
                                <div className="relative">
                                    <input
                                        type="text"
                                        value={inputKey}
                                        onChange={(e) => {
                                            setInputKey(e.target.value);
                                            setValidationError(null);
                                        }}
                                        placeholder="Paste AIza key here..."
                                        className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all font-mono text-sm"
                                    />
                                    {validationError && (
                                        <div className="absolute top-full left-0 mt-1 flex items-center gap-1 text-red-400 text-xs">
                                            <AlertCircle className="w-3 h-3" /> {validationError}
                                        </div>
                                    )}
                                </div>
                                <Button
                                    onClick={handleKeySubmit}
                                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold h-12 rounded-xl shadow-[0_0_20px_rgba(16,185,129,0.3)]"
                                >
                                    Verify & Connect
                                </Button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 gap-3">
                                <Button
                                    variant="outline"
                                    onClick={prevStep}
                                    disabled={currentStepId === 1}
                                    className="border-white/10 text-zinc-400 hover:bg-white/5 hover:text-white h-12 rounded-xl"
                                >
                                    Back
                                </Button>
                                <Button
                                    onClick={nextStep}
                                    className="bg-blue-600 hover:bg-blue-500 text-white font-bold h-12 rounded-xl shadow-[0_0_20px_rgba(37,99,235,0.3)]"
                                >
                                    Done <Check className="w-4 h-4 ml-2" />
                                </Button>
                            </div>
                        )}

                        {!isLastStep && (
                            <button onClick={() => window.open('https://console.cloud.google.com/welcome?project=_', '_blank')} className="w-full text-center text-xs text-zinc-500 hover:text-zinc-300 py-1 flex items-center justify-center gap-1">
                                Re-open Google Console <ExternalLink className="w-3 h-3" />
                            </button>
                        )}
                    </div>
                </div>
            </motion.div>
        </AnimatePresence>
    );
}

// Helper to trigger the guide from other components
export const useGoogleGuide = () => {
    const start = () => {
        localStorage.setItem('google_guide_active', 'true');
        // Dispatch a custom event to notify the component (simple communication)
        window.dispatchEvent(new Event('storage'));
        window.open('https://console.cloud.google.com/welcome?project=_', '_blank');
    };
    return { start };
};
