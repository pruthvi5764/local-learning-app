import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Network } from '@capacitor/network';

export function NetworkGuard() {
    const [isOnline, setIsOnline] = useState<boolean>(typeof navigator === 'undefined' ? true : navigator.onLine);
    const [isDismissed, setIsDismissed] = useState(false);

    useEffect(() => {
        const setOnline = () => setIsOnline(true);
        const setOffline = () => setIsOnline(false);

        window.addEventListener('online', setOnline);
        window.addEventListener('offline', setOffline);

        let removeNativeListener: (() => void) | null = null;
        if (Capacitor.isNativePlatform()) {
            Network.getStatus()
                .then((status) => setIsOnline(status.connected))
                .catch(() => {
                    // Ignore network plugin errors and fallback to browser events.
                });

            Network.addListener('networkStatusChange', (status) => {
                setIsOnline(status.connected);
            }).then((listener) => {
                removeNativeListener = () => {
                    listener.remove();
                };
            });
        }

        return () => {
            window.removeEventListener('online', setOnline);
            window.removeEventListener('offline', setOffline);
            if (removeNativeListener) {
                removeNativeListener();
            }
        };
    }, []);

    useEffect(() => {
        if (isOnline) {
            setIsDismissed(false);
        }
    }, [isOnline]);

    if (isOnline) {
        return null;
    }

    return (
        <>
            <div className="fixed top-0 left-0 right-0 z-[1400] bg-amber-500 px-4 py-2 text-center text-sm font-semibold text-black shadow-lg">
                You are offline. Showing cached content.
            </div>

            {!isDismissed && (
                <div className="fixed inset-0 z-[1500] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-md rounded-2xl border border-slate-500/30 bg-slate-900/95 p-6 text-slate-100 shadow-2xl">
                        <h2 className="mb-3 text-xl font-bold">No internet connection</h2>
                        <p className="mb-4 text-sm text-slate-300">
                            LearnEng can keep running with cached screens, but live AI, sync, and cloud features need internet.
                        </p>
                        <div className="flex gap-3">
                            <button
                                type="button"
                                onClick={() => window.location.reload()}
                                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
                            >
                                Retry
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsDismissed(true)}
                                className="rounded-xl border border-slate-500 px-4 py-2 text-sm font-semibold text-slate-100 transition hover:bg-slate-800"
                            >
                                Continue offline
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
