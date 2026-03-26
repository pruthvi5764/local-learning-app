import { useState, useEffect } from 'react';

const MOBILE_BREAKPOINT = 768;

export function useIsMobile() {
    const [isMobile, setIsMobile] = useState<boolean>(
        window.innerWidth < MOBILE_BREAKPOINT
    );

    useEffect(() => {
        function handleResize() {
            setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
        }

        window.addEventListener('resize', handleResize);

        // Initial check to account for potential mismatches
        handleResize();

        return () => window.removeEventListener('resize', handleResize);
    }, []);

    return isMobile;
}
