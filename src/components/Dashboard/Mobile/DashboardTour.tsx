import { useState, useEffect, useCallback, useLayoutEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Step {
    targetId: string;
    title: string;
    description: string;
    position: 'top' | 'bottom';
}

const TOUR_STEPS: Step[] = [
    {
        targetId: 'mobile-header',
        title: 'Your Dashboard',
        description: 'See your daily streak and profile status at a glance.',
        position: 'bottom'
    },
    {
        targetId: 'daily-progress-card',
        title: 'Daily Goal',
        description: 'Track your learning minutes here. Keep the ring full!',
        position: 'bottom'
    },
    {
        targetId: 'action-grid',
        title: 'Quick Actions',
        description: 'Tap here to start a quick AI lesson or generate a mind map.',
        position: 'top'
    },
    {
        targetId: 'recent-carousel',
        title: 'Jump Back In',
        description: 'Recently accessed roadmaps appear here for quick access.',
        position: 'top'
    },
    {
        targetId: 'create-course-btn', // NEW: Specific step for the button
        title: 'Start New Journey',
        description: 'Tap the Plus button to generate a new personalized course.',
        position: 'top'
    },
    {
        targetId: 'mobile-bottom-nav',
        title: 'Navigation',
        description: 'Switch between Library, Global Community, and Profile.',
        position: 'top'
    }
];

export function DashboardTour() {
    const { hasSeenDashboardTour, setHasSeenDashboardTour } = useAppStore();
    const [currentStep, setCurrentStep] = useState(0);
    const [isVisible, setIsVisible] = useState(false);
    const [targetRect, setTargetRect] = useState<{
        top: number;
        left: number;
        width: number;
        height: number;
        borderRadius: string;
    } | null>(null);

    useEffect(() => {
        if (!hasSeenDashboardTour) {
            const timer = setTimeout(() => setIsVisible(true), 1000);
            return () => clearTimeout(timer);
        }
    }, [hasSeenDashboardTour]);

    const updateRect = useCallback(() => {
        const step = TOUR_STEPS[currentStep];
        const element = document.getElementById(step.targetId);

        if (element) {
            const rect = element.getBoundingClientRect();
            // Accuracy improvement: Use computed style for border radius
            const computedStyle = window.getComputedStyle(element);
            const borderRadius = computedStyle.borderRadius !== '0px' ? computedStyle.borderRadius : '12px'; // Default fallback

            setTargetRect({
                top: rect.top,
                left: rect.left,
                width: rect.width,
                height: rect.height,
                borderRadius: borderRadius
            });

            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
            setTargetRect(null);
        }
    }, [currentStep]);

    useLayoutEffect(() => {
        if (isVisible) {
            // Small delay to ensure render layout is stable
            const timer = setTimeout(updateRect, 100);
            window.addEventListener('resize', updateRect);
            return () => {
                window.removeEventListener('resize', updateRect);
                clearTimeout(timer);
            };
        }
    }, [isVisible, currentStep, updateRect]);

    const handleNext = () => {
        if (currentStep < TOUR_STEPS.length - 1) {
            setCurrentStep(prev => prev + 1);
        } else {
            handleComplete();
        }
    };

    const handleComplete = () => {
        setIsVisible(false);
        setTimeout(() => setHasSeenDashboardTour(true), 500);
    };

    if (!isVisible) return null;

    const step = TOUR_STEPS[currentStep];

    return (
        <AnimatePresence>
            {isVisible && (
                <div className="fixed inset-0 z-[100] overflow-hidden">
                    {/* The Spotlight Overlay */}
                    {targetRect && (
                        <motion.div
                            initial={false}
                            animate={{
                                top: targetRect.top,
                                left: targetRect.left,
                                width: targetRect.width,
                                height: targetRect.height,
                                borderRadius: targetRect.borderRadius,
                            }}
                            transition={{
                                type: "spring",
                                damping: 40,
                                stiffness: 250 // Faster, snappier
                            }}
                            className="absolute pointer-events-none"
                            style={{
                                // Use a huge shadow for the "hole" effect
                                boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.85)',
                                zIndex: 10
                            }}
                        />
                    )}

                    {/* Tooltip Card */}
                    {targetRect && (
                        <motion.div
                            key={currentStep}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            transition={{ duration: 0.2 }}
                            className={cn(
                                "absolute left-4 right-4 p-5 bg-slate-900 text-white rounded-2xl border border-slate-700 shadow-2xl z-20",
                                step.position === 'bottom' ? "mt-4" : "mb-4"
                            )}
                            style={{
                                top: step.position === 'bottom' ? targetRect.top + targetRect.height : undefined,
                                bottom: step.position === 'top' ? (window.innerHeight - targetRect.top + 8) : undefined, // +8 offset
                            }}
                        >
                            <div className="flex items-start gap-4">
                                <div className="flex-1">
                                    <h3 className="font-bold text-lg mb-1">{step.title}</h3>
                                    <p className="text-sm text-slate-400 leading-relaxed mb-4">
                                        {step.description}
                                    </p>

                                    <div className="flex items-center justify-between">
                                        <div className="text-xs text-slate-500 font-medium">
                                            {currentStep + 1} / {TOUR_STEPS.length}
                                        </div>
                                        <div className="flex gap-3">
                                            <button
                                                onClick={handleComplete}
                                                className="text-xs font-semibold text-slate-400 hover:text-white"
                                            >
                                                Skip
                                            </button>
                                            <button
                                                onClick={handleNext}
                                                className="px-4 py-2 bg-indigo-600 rounded-lg text-xs font-bold hover:bg-indigo-500 flex items-center gap-1"
                                            >
                                                {currentStep === TOUR_STEPS.length - 1 ? 'Finish' : 'Next'}
                                                {currentStep !== TOUR_STEPS.length - 1 && <ChevronRight className="h-3 w-3" />}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </div>
            )}
        </AnimatePresence>
    );
}
