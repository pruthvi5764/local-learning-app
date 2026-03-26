// Self-destroying Service Worker
// This replaces the old caching worker to fix the 404 errors caused by stale index.html

self.addEventListener('install', (event) => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        clients.matchAll({ type: 'window' }).then(windowClients => {
            windowClients.forEach(windowClient => {
                windowClient.navigate(windowClient.url);
            });
            // Delete all caches
            caches.keys().then(cacheNames => {
                return Promise.all(
                    cacheNames.map(cacheName => {
                        return caches.delete(cacheName);
                    })
                );
            });
        })
    );
    self.clients.claim();
});

// Pass-through fetch (no caching)
self.addEventListener('fetch', (event) => {
    return;
});
