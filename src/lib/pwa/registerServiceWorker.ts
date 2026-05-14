async function cleanupDevServiceWorkers() {
    if (!('serviceWorker' in navigator)) {
        return;
    }

    const registrations = await navigator.serviceWorker.getRegistrations();
    if (registrations.length === 0) {
        return;
    }

    await Promise.all(registrations.map((registration) => registration.unregister()));

    if ('caches' in window) {
        const cacheKeys = await caches.keys();
        await Promise.all(cacheKeys.map((key) => caches.delete(key)));
    }

    if (navigator.serviceWorker.controller) {
        window.location.reload();
    }
}

export function registerServiceWorker() {
    if (import.meta.env.DEV) {
        void cleanupDevServiceWorkers().catch((error) => {
            console.warn('Service worker cleanup failed in development', error);
        });
        return;
    }

    if (!('serviceWorker' in navigator)) {
        return;
    }

    const swPath = new URL(`${import.meta.env.BASE_URL}sw.js`, window.location.origin).toString();
    window.addEventListener('load', () => {
        navigator.serviceWorker
            .register(swPath)
            .catch((error) => {
                console.warn('Service worker registration failed', error);
            });
    });
}
