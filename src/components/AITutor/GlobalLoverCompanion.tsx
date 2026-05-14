import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Briefcase, Moon, Info, X, Eye, EyeOff, Phone } from 'lucide-react'; // Added Phone here
import { useLoverStore } from '@/store/useLoverStore';
import { useAppStore } from '@/store/useAppStore';
import { AICompanionChat } from './AICompanionChat';
import { LoverWatcher } from './LoverWatcher'; // NEW import
import { LoverOnboarding } from './LoverOnboarding';
import { Button } from '@/components/ui/button'; // Assuming Button is available
import { cn } from '@/lib/utils'; // Assuming cn is available

import { WakeWordListener } from './WakeWordListener';
import { useCompanionEvents } from '@/lib/companion-event-bridge';

export function GlobalLoverCompanion() {
    const { lover, updateSimulatedLife, isChatOpen, setChatOpen, checkDreamState } = useLoverStore();
    const { user } = useAppStore();
    const location = useLocation();
    const [bubbleText, setBubbleText] = useState<string | null>(null);
    const [watcherEnabled, setWatcherEnabled] = useState(false);
    const [wakeEnabled, setWakeEnabled] = useState(false);

    // Phase 2: Mount event bridge — listens to all study events and drives companion reactions
    useCompanionEvents();

    const hasCheckedDream = useRef(false);
    // Periodically update simulated life (every minute)
    useEffect(() => {
        if (!user || !lover) return;
        
        // Only check dream state once per session/mount
        if (!hasCheckedDream.current) {
            checkDreamState();
            hasCheckedDream.current = true;
        }

        const interval = setInterval(() => {
            updateSimulatedLife();
        }, 60000);
        return () => clearInterval(interval);
    }, [updateSimulatedLife, checkDreamState, user, !!lover]);

    // Update Bubble Text based on Context
    useEffect(() => {
        if (!lover || !user) return;

        // 1. Life State Override
        if (lover.lifeState?.currentActivity === 'sleeping') {
            setBubbleText("zZz... (Sleeping)");
            return;
        }

        if (lover.lifeState?.currentActivity === 'working') {
            setBubbleText("I'm busy working... talk later?");
            return;
        }

        // 2. Route Context
        const path = location.pathname;
        if (path.includes('/exam-corner')) {
            setBubbleText("Focus mode! You got this.");
        } else if (path.includes('/dashboard')) {
            setBubbleText(`Ready to learn?`);
        } else if (path.includes('/profile')) {
            setBubbleText("Looking good!");
        } else if (path.includes('/library')) {
            setBubbleText("So many topics...");
        } else {
            setBubbleText(null);
        }

    }, [location.pathname, lover?.lifeState?.currentActivity, lover?.name, lover, user]);

    // Handle Wake Event
    const handleWake = () => {
        if (!isChatOpen) {
            setChatOpen(true);
            // Optional: Play sound or visual effect
            console.log("Wake word triggered!");
        }
    };

    // 1. If no user, don't render anything (Login page safety)
    if (!user) return null;

    // 2. If no lover, only show onboarding if the user intentionally opened the chat/companion
    if (!lover) {
        return isChatOpen ? <LoverOnboarding onComplete={() => setChatOpen(true)} /> : null;
    }

    return (
        <>
            <WakeWordListener
                enabled={wakeEnabled && !isChatOpen}
                onToggle={setWakeEnabled}
                triggers={['hey ' + lover.name, 'hello ' + lover.name, lover.name]}
                onWake={handleWake}
            />

            {/* Vision Watcher (Hidden by default logic) */}
            {watcherEnabled && <LoverWatcher enabled={watcherEnabled} onToggle={() => setWatcherEnabled(!watcherEnabled)} />}

            <AnimatePresence>
                {isChatOpen && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        className="fixed bottom-6 right-6 z-[100] pointer-events-auto"
                    >
                        <AICompanionChat
                            minimized={false} // Never minimized here, only open or closed
                            onClose={() => setChatOpen(false)}
                        />
                    </motion.div>
                )}
            </AnimatePresence>

            {/* The rest of the Floating Bubble logic ... */}

        </>
    );
}
