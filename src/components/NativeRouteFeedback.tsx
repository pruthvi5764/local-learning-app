import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { Haptics } from '@capacitor/haptics';

export function NativeRouteFeedback() {
    const location = useLocation();
    const hasLoadedRef = useRef(false);

    useEffect(() => {
        if (!Capacitor.isNativePlatform()) {
            return;
        }

        if (!hasLoadedRef.current) {
            hasLoadedRef.current = true;
            return;
        }

        Haptics.selectionChanged().catch(() => {
            // Haptics may not be available on all devices.
        });
    }, [location.pathname]);

    return null;
}
