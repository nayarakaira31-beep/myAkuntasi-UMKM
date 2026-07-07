/* ============================================================
   SERVICE WORKER — myAkuntasi UMKM
   Strategi: Cache-first untuk assets, Network-first untuk data
   ============================================================ */

const CACHE_NAME = 'myakuntasi-v2.1.0';
const STATIC_CACHE = 'myakuntasi-static-v2.1.0';

// Assets to cache on install
const STATIC_ASSETS = [
    '/',
    '/index.html',
    '/css/style.css',
    '/js/db.js',
    '/js/auth.js',
    '/js/app.js',
    '/js/dashboard.js',
    '/js/income.js',
    '/js/expenses.js',
    '/js/cash.js',
    '/js/debt.js',
    '/js/inventory.js',
    '/js/accounts.js',
    '/js/journal.js',
    '/js/ledger.js',
    '/js/reports.js',
    '/js/tax.js',
    '/js/calculator.js',
    '/js/support.js',
    '/js/pos.js',
    '/js/backup.js',
    '/js/sync.js',
    '/manifest.json',
];

// CDN resources to cache (fetched and cached dynamically)
const CDN_CACHE_NAME = 'myakuntasi-cdn-v2.1.0';

// Install: cache all static assets
self.addEventListener('install', (event) => {
    console.log('[SW] Installing...');
    event.waitUntil(
        caches.open(STATIC_CACHE)
            .then(cache => {
                console.log('[SW] Caching static assets');
                // Cache each asset individually, skip failed ones
                return Promise.allSettled(
                    STATIC_ASSETS.map(url => cache.add(url).catch(err => {
                        console.warn('[SW] Failed to cache:', url, err);
                    }))
                );
            })
            .then(() => {
                console.log('[SW] Static assets cached');
                return self.skipWaiting(); // Activate immediately
            })
    );
});

// Activate: clean old caches
self.addEventListener('activate', (event) => {
    console.log('[SW] Activating...');
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames
                    .filter(name => name !== STATIC_CACHE && name !== CDN_CACHE_NAME)
                    .map(name => {
                        console.log('[SW] Deleting old cache:', name);
                        return caches.delete(name);
                    })
            );
        }).then(() => self.clients.claim())
    );
});

// Fetch: serve from cache, fallback to network
self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);
    
    // Skip non-GET requests
    if (event.request.method !== 'GET') return;
    
    // Skip Firebase/WebSocket requests
    if (url.hostname.includes('firebase') || url.hostname.includes('firestore') ||
        url.hostname.includes('googleapis.com') || event.request.url.includes('sockjs')) {
        return;
    }

    // CDN resources: cache-first strategy
    if (url.hostname.includes('cdnjs') || url.hostname.includes('unpkg') ||
        url.hostname.includes('fonts.googleapis') || url.hostname.includes('fonts.gstatic') ||
        url.hostname.includes('cdn.sheetjs') || url.hostname.includes('jsdelivr')) {
        event.respondWith(
            caches.open(CDN_CACHE_NAME).then(cache => {
                return cache.match(event.request).then(cached => {
                    if (cached) return cached;
                    return fetch(event.request).then(response => {
                        if (response.ok) cache.put(event.request, response.clone());
                        return response;
                    }).catch(() => cached);
                });
            })
        );
        return;
    }

    // Local assets: cache-first with network fallback
    event.respondWith(
        caches.match(event.request).then(cached => {
            const networkFetch = fetch(event.request).then(response => {
                if (response.ok) {
                    const responseClone = response.clone();
                    caches.open(STATIC_CACHE).then(cache => cache.put(event.request, responseClone));
                }
                return response;
            }).catch(() => null);

            return cached || networkFetch || caches.match('/index.html');
        })
    );
});

// Listen for skip waiting message
self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});
