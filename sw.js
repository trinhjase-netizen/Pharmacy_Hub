const CACHE_NAME = 'clinical-hub-cache-v2';
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './parenteral/index.html',
  './parenteral/drugs.csv',
  './eml/index.html',
  './eml/eml.csv',
  './renal-dosing/renal-dosing.html',
  './renal-dosing/renal-dosing.css',
  './renal-dosing/renal-data.js',
  './renal-dosing/renal-app.js',
  './antibiotics/index.html',
  './antibiotics/antibiotics.json'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      Promise.allSettled(PRECACHE_ASSETS.map(url => cache.add(url)))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Network-first with automatic cache update:
// When online, fetches the latest file from GitHub and saves it silently.
// When offline (or slow network), serves the saved offline copy immediately.
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  const cleanUrl = event.request.url.split('?')[0];

  event.respondWith(
    fetch(event.request)
      .then(networkResponse => {
        if (networkResponse && networkResponse.ok) {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(cleanUrl, clone));
        }
        return networkResponse;
      })
      .catch(() => {
        return caches.match(cleanUrl).then(cached => cached || caches.match(event.request));
      })
  );
});
