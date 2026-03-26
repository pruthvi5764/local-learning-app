
import { motion, AnimatePresence } from 'framer-motion';
import { Phone, PhoneOff, User } from 'lucide-react';
import { useLoverStore } from '@/store/useLoverStore';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

export function IncomingCallOverlay() {
    const { lover, acceptCall, declineCall } = useLoverStore();

    if (!lover || lover.callState !== 'ringing') return null;

    return (
        <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-black/80 backdrop-blur-md">

            <div className="flex flex-col items-center gap-8">

                {/* Caller Info */}
                <div className="text-center space-y-2">
                    <h2 className="text-3xl font-light text-white tracking-widest">INCOMING CALL</h2>
                    <h1 className="text-5xl font-bold text-white tracking-tight">{lover.name}</h1>
                    <p className="text-rose-300 animate-pulse">Lover Companion</p>
                </div>

                {/* Avatar Pulse */}
                <div className="relative">
                    <motion.div
                        initial={{ scale: 0.8, opacity: 0.5 }}
                        animate={{ scale: 1.2, opacity: 0 }}
                        transition={{ repeat: Infinity, duration: 1.5, ease: "easeOut" }}
                        className="absolute inset-0 bg-rose-500 rounded-full blur-xl"
                    />
                    <Avatar className="w-48 h-48 border-4 border-white/20 shadow-2xl z-10">
                        <AvatarImage src={lover.avatar} className="object-cover" />
                        <AvatarFallback><User className="w-20 h-20" /></AvatarFallback>
                    </Avatar>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-12 mt-12">

                    {/* Decline */}
                    <div className="flex flex-col items-center gap-2">
                        <Button
                            onClick={declineCall}
                            size="lg"
                            className="w-20 h-20 rounded-full bg-red-500 hover:bg-red-600 shadow-lg shadow-red-500/30 transition-transform hover:scale-110"
                        >
                            <PhoneOff className="w-8 h-8 text-white" />
                        </Button>
                        <span className="text-white/60 text-sm font-medium">Decline</span>
                    </div>

                    {/* Accept */}
                    <div className="flex flex-col items-center gap-2">
                        <div className="relative">
                            <motion.div
                                animate={{ scale: [1, 1.2, 1] }}
                                transition={{ repeat: Infinity, duration: 1.5 }}
                                className="absolute inset-0 bg-green-500/30 rounded-full blur-md"
                            />
                            <Button
                                onClick={acceptCall}
                                size="lg"
                                className="w-24 h-24 rounded-full bg-green-500 hover:bg-green-600 shadow-xl shadow-green-500/40 relative z-10 transition-transform hover:scale-110"
                            >
                                <Phone className="w-10 h-10 text-white fill-current" />
                            </Button>
                        </div>
                        <span className="text-white/60 text-sm font-medium">Accept</span>
                    </div>

                </div>

            </div>
        </div>
    );
}
