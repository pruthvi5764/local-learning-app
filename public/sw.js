const CACHE_VERSION = 'v1';
const STATIC_CACHE = `learneng-static-${CACHE_VERSION}`;
const RUNTIME_CACHE = `learneng-runtime-${CACHE_VERSION}`;
const OFFLINE_FALLBACK_URL = '/offline.html';

const APP_SHELL_ASSETS = [
    '/',
    '/index.html',
    '/manifest.json',
    '/logo.png',
    OFFLINE_FALLBACK_URL,
];

const CACHEABLE_DESTINATIONS = new Set(['document', 'script', 'style', 'font', 'image', 'worker']);
const DEV_BYPASS_PATH_PREFIXES = ['/@vite', '/@react-refresh', '/@fs/', '/src/', '/node_modules/'];

self.addEventListener('install', (event) => {
    event.waitUntil((async () => {
        const cache = await caches.open(STATIC_CACHE);
        await cache.addAll(APP_SHELL_ASSETS);
        await self.skipWaiting();
    })());
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const cacheKeys = await caches.keys();
        await Promise.all(
            cacheKeys
                .filter((key) => key !== STATIC_CACHE && key !== RUNTIME_CACHE)
                .map((key) => caches.delete(key))
        );
        await self.clients.claim();
    })());
});

async function cacheFirst(request) {
    const cached = await caches.match(request);
    if (cached) {
        return cached;
    }

    const response = await fetch(request);
    const cache = await caches.open(RUNTIME_CACHE);
    cache.put(request, response.clone());
    return response;
}

async function networkFirst(request) {
    try {
        const response = await fetch(request);
        const cache = await caches.open(RUNTIME_CACHE);
        cache.put(request, response.clone());
        return response;
    } catch (error) {
        const cached = await caches.match(request);
        if (cached) {
            return cached;
        }

        if (request.mode === 'navigate') {
            const offlinePage = await caches.match(OFFLINE_FALLBACK_URL);
            if (offlinePage) {
                return offlinePage;
            }
        }

        throw error;
    }
}

self.addEventListener('fetch', (event) => {
    const { request } = event;

    if (request.method !== 'GET') {
        return;
    }

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) {
        return;
    }

    // Do not touch Vite dev assets if a stale SW is still controlling localhost.
    if (
        url.pathname === '/__vite_ping' ||
        DEV_BYPASS_PATH_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))
    ) {
        return;
    }

    // API calls should not be cached to avoid stale or sensitive data in storage.
    if (url.pathname.startsWith('/api/')) {
        event.respondWith((async () => {
            try {
                return await fetch(request);
            } catch {
                return new Response(
                    JSON.stringify({ error: 'offline' }),
                    {
                        status: 503,
                        headers: { 'Content-Type': 'application/json' },
                    }
                );
            }
        })());
        return;
    }

    if (request.mode === 'navigate') {
        event.respondWith(networkFirst(request));
        return;
    }

    if (CACHEABLE_DESTINATIONS.has(request.destination)) {
        event.respondWith(cacheFirst(request));
        return;
    }

    event.respondWith(networkFirst(request));
});

self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});
