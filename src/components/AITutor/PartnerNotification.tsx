import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Heart, Moon, Stethoscope, Bell, MessageCircle, ArrowRight, PhoneOff } from 'lucide-react';
import { useLoverStore } from '@/store/useLoverStore';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export const PartnerNotification: React.FC = () => {
    const { lover, clearNotification, checkProactiveTriggers, setChatOpen } = useLoverStore();
    const [activeNotification, setActiveNotification] = useState<any>(null);

    // Watch for new notifications in the queue
    useEffect(() => {
        if (lover?.notificationQueue && lover.notificationQueue.length > 0) {
            // Show the highest priority/most recent one
            const next = lover.notificationQueue[0];
            setActiveNotification(next);

            // Auto-hide after 10 seconds if it's not high priority
            if (next.priority !== 'high') {
                const timer = setTimeout(() => {
                    handleDismiss(next.id);
                }, 10000);
                return () => clearTimeout(timer);
            }
        } else {
            setActiveNotification(null);
        }
    }, [lover?.notificationQueue]);

    // Periodically check for proactive triggers
    useEffect(() => {
        const interval = setInterval(() => {
            checkProactiveTriggers();
        }, 60000); // Check every minute

        // Initial check
        checkProactiveTriggers();

        return () => clearInterval(interval);
    }, [checkProactiveTriggers]);

    const handleDismiss = (id: string) => {
        clearNotification(id);
    };

    if (!activeNotification || !lover) return null;

    const getColors = () => {
        switch (activeNotification.type) {
            case 'MISSED_CALL': return "from-red-600 to-slate-900 border-red-500/30 text-red-100";
            case 'PHOTO':
            case 'VOICE': return "from-sky-600 to-slate-900 border-sky-500/30 text-sky-100";
            case 'SLEEP': return "from-indigo-600 to-slate-900 border-indigo-500/30 text-indigo-100";
            case 'HEALTH': return "from-emerald-600 to-slate-900 border-emerald-500/30 text-emerald-100";
            case 'AFFECTION': return "from-rose-600 to-slate-900 border-rose-500/30 text-rose-100";
            default: return "from-slate-800 to-slate-900 border-white/10 text-slate-100";
        }
    };

    const getIcon = () => {
        switch (activeNotification.type) {
            case 'MISSED_CALL': return <PhoneOff className="w-5 h-5 text-red-200" />;
            case 'PHOTO': return <MessageCircle className="w-5 h-5 text-sky-200" />;
            case 'SLEEP': return <Moon className="w-5 h-5 text-indigo-400" />;
            case 'HEALTH': return <Stethoscope className="w-5 h-5 text-emerald-400" />;
            case 'AFFECTION': return <Heart className="w-5 h-5 text-rose-400 fill-rose-400/20" />;
            default: return <Bell className="w-5 h-5 text-white" />;
        }
    };

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0, y: -20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.95 }}
                className="fixed top-20 right-4 left-4 md:left-auto md:w-[380px] z-[200]"
            >
                <div className={cn(
                    "relative overflow-hidden rounded-2xl border shadow-2xl p-4 bg-gradient-to-br",
                    getColors()
                )}>
                    {/* Background Glow */}
                    <div className="absolute inset-0 bg-white/5 pointer-events-none" />

                    <div className="flex gap-4 relative z-10">
                        {/* Avatar/Icon Section */}
                        <div className="relative flex-shrink-0">
                            <div className="w-12 h-12 rounded-full border-2 border-white/20 overflow-hidden bg-black/40 flex items-center justify-center">
                                {lover.avatar ? (
                                    <img src={lover.avatar} className="w-full h-full object-cover" alt="" />
                                ) : (
                                    getIcon()
                                )}
                            </div>
                            <div className="absolute -bottom-1 -right-1 bg-slate-900 rounded-full p-1 shadow-lg border border-white/10">
                                {getIcon()}
                            </div>
                        </div>

                        {/* Content */}
                        <div className="flex-1 space-y-1 pr-6">
                            <h4 className="text-sm font-bold tracking-tight opacity-90">{activeNotification.title}</h4>
                            <p className="text-xs leading-relaxed opacity-70 italic font-medium">
                                "{activeNotification.message}"
                            </p>

                            <div className="flex items-center gap-2 pt-2">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 text-[10px] bg-white/10 hover:bg-white/20 text-white rounded-full px-3"
                                    onClick={() => handleDismiss(activeNotification.id)}
                                >
                                    Dismiss
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 text-[10px] bg-white text-black hover:bg-white/90 rounded-full px-3 font-bold group"
                                    onClick={() => {
                                        // Trigger chat open (handled by global state)
                                        setChatOpen(true);
                                        handleDismiss(activeNotification.id);
                                    }}
                                >
                                    Reply <ArrowRight className="w-3 h-3 ml-1 group-hover:translate-x-1 transition-transform" />
                                </Button>
                            </div>
                        </div>

                        {/* Close Button */}
                        <button
                            onClick={() => handleDismiss(activeNotification.id)}
                            className="absolute top-0 right-0 p-2 text-white/40 hover:text-white transition-colors"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    {/* Dynamic Progress Bar for auto-dismiss */}
                    {activeNotification.priority !== 'high' && (
                        <motion.div
                            initial={{ scaleX: 1 }}
                            animate={{ scaleX: 0 }}
                            transition={{ duration: 10, ease: "linear" }}
                            className="absolute bottom-0 left-0 right-0 h-1 bg-white/20 origin-left"
                        />
                    )}
                </div>
            </motion.div>
        </AnimatePresence>
    );
};
