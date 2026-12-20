const CACHE_NAME = 'trivia-app-v1';
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/style.css',
  '/app.js',
  '/trivia.js',
  '/manifest.json',
  '/trivia.png',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(PRECACHE_URLS);
    })
  );
});

self.addEventListener('activate', event => {
  const currentCaches = [CACHE_NAME];
  const previousCaches = caches.keys().filter(cache => !currentCaches.includes(cache));

  event.waitUntil(
    Promise.all(previousCaches.map(cache => caches.delete(cache)))
  );

  event.waitUntil(
    clients.claim()
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request).then(response => {
      if (response) {
        return response;
      }
      return fetch(event.request);
    })
  );
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
