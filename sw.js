/* Scan & Check — offline service worker */
const CACHE = 'scancheck-v2';
const ASSETS = [
  './',
  './index.html',
  './data.js',
  './manifest.webmanifest',
  './html5-qrcode.min.js',
  './icon-192.png',
  './icon-512.png',
  './icon-180.png',
  './favicon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isData = url.pathname.endsWith('data.js');
  const isNav = req.mode === 'navigate';

  if (isData || isNav) {
    // Network-first: get fresh sales data / page when online, fall back to cache offline.
    e.respondWith(
      fetch(req)
        .then((r) => {
          const copy = r.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return r;
        })
        .catch(() => caches.match(req).then((m) => m || caches.match('./index.html')))
    );
  } else {
    // Cache-first for static assets (library, icons), refresh in background.
    e.respondWith(
      caches.match(req).then((m) =>
        m || fetch(req).then((r) => {
          const copy = r.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return r;
        })
      )
    );
  }
});
