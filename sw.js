// Keeps a copy of the app on the device so it works offline.
// After changing any app file, run `npm test`: it prints the new VERSION to put here.
const VERSION = 'a7c152659b70';
const PREFIX = 'sheets-app-';
const CACHE = PREFIX + VERSION;
const FILES = [
  './',
  './css/app.css',
  './js/app.js',
  './js/dom.js',
  './js/entries.js',
  './js/store.js',
  './js/views.js',
  './js/sheets/index.js',
  './js/sheets/courtroom-trial.js',
  './js/sheets/abc.js',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './manifest.webmanifest',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(FILES.map((url) => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

// Other sites on the same github.io address share this cache storage, so only touch our own.
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter((key) => key.startsWith(PREFIX) && key !== CACHE);
    await Promise.all(old.map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(event.request, { ignoreSearch: true })) ?? fetch(event.request);
  })());
});
