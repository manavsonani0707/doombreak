// Cache only the game under this Pages path. Other sites share the origin.
const base = self.registration.scope;
const prefix = 'doombreak-shell-';
const cacheName = prefix + '2';
const files = [
  'index.html','theme.css','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png',
  'app.js','ai.js','brainGym.js','echoGrid.js','logicFlip.js','mascot.js','mindGarden.js',
  'numberFlow.js','patternPulse.js','scrollBreaker.js','sound.js','state.js','today.js','worlds.js'
].map(file => new URL(file, base).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files.map(url => new Request(url, {cache:'reload'})))));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(base)) return;
  const path = request.url.split('?')[0];
  const key = path === base ? files[0] : path;
  if (!files.includes(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    try {
      const response = await fetch(request, {cache:'no-cache'});
      if (response.ok) {
        await cache.put(key, response.clone()).catch(() => {});
        return response;
      }
      return (await cache.match(key)) || response;
    } catch {
      return (await cache.match(key)) || Response.error();
    }
  })());
});
