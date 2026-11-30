/* AgriPulse SL v3 — Service Worker (offline-first) */
const CACHE = 'agripulse-v3-cache-v1';
const PRECACHE = [
  './',
  './index.html',
  'https://unpkg.com/react@17.0.2/umd/react.production.min.js',
  'https://unpkg.com/react-dom@17.0.2/umd/react-dom.production.min.js',
  'https://unpkg.com/htm@3.1.1/dist/htm.module.js',
];

/* ── Install: pre-cache shell assets ── */
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(PRECACHE)).catch(() => {})
  );
  self.skipWaiting();
});

/* ── Activate: clean old caches ── */
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

/* ── Fetch: cache-first for same-origin; network-first for Firebase/CDN ── */
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);

  /* Always go to network for Firebase calls */
  if (url.hostname.includes('firestore.googleapis.com') ||
      url.hostname.includes('firebase') ||
      url.hostname.includes('google') ||
      url.method !== 'GET') {
    return;
  }

  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(res => {
        if (!res || res.status !== 200 || res.type === 'opaque') return res;
        const clone = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone));
        return res;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
