const BUILD = '__BUILD__';
const CACHE = 'random-bible-' + BUILD;
const ROOT = new URL('./', self.location.href).href;
const SHELL = [
  'style.css','pwa-update.js','data.js','trivia.js','trivia-prophecy.js',
  'trivia-archaeology.js','trivia-language.js','trivia-ane.js','trivia-discoveries.js',
  'trivia-greek-aramaic-texts.js','trivia-warmups.js','trivia-deep.js','map-data.js',
  'places.js','memory.js','synopsis-nt.js','synopsis.js','app.js',
].map(name => new URL(name + '?v=' + BUILD, ROOT).href);
self.addEventListener('install', event => {
  // Cache a complete versioned app shell before offering the update. A
  // mismatched HTML build must not activate a partially published release.
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const root = await fetch(ROOT, {cache:'reload'});
    if (!root.ok || !(await root.clone().text()).includes('name="build" content="' + BUILD + '"')) {
      throw new Error('Build not ready');
    }
    await cache.addAll(SHELL.map(url => new Request(url, {cache:'reload'})));
    await cache.put(ROOT, root);
    // No automatic skipWaiting: the open page offers the Reload button.
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name === 'trivia-app-v1' ||
      (name.startsWith('random-bible-') && name !== CACHE)).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin ||
      !url.href.startsWith(ROOT) || url.pathname.endsWith('/version.json')) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (SHELL.includes(url.href)) {
      const cached = await cache.match(event.request);
      if (cached) return cached;
    }
    try { return await fetch(event.request); }
    catch {
      const cached = await cache.match(event.request) ||
        (event.request.mode === 'navigate' ? await cache.match(ROOT) : null);
      return cached || Response.error();
    }
  })());
});
