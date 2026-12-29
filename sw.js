// Cache only the game under this Pages path. Other sites share the origin.
const base = self.registration.scope;
const prefix = 'doombreak-shell-';
const cacheName = prefix + '21'; // Increment for every release.
const files = [
  'pipes.js','five.js','run.js','variety.js','ambience.js','island3d.js','regional.js','haven.mp3','isle.mp3','arena.mp3','focus.mp3','race.mp3','leaf.mp3','door.mp3','gem.mp3',
  'index.html','theme.css','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png',
  'app.js','badges.js','shop.js','duel.js','events.js','profile.js','clock.js','identity.js','locale.js','phrases.js','islands.js','league.js','journey.js','trials.js','online.js','arcade.js','knowledge.js','extraGames.js','interface.js','frosta.js','languages.js','ai.js','brainGym.js','echoGrid.js','logicFlip.js','mascot.js','mindGarden.js',
  'numberFlow.js','ruleRush.js','telemetry.js','patternPulse.js','scrollBreaker.js','sound.js','state.js','today.js','worlds.js'
].map(file => new URL(file, base).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files.map(url => new Request(url, {cache:'reload'})))));
});
// A browser can activate a worker even after every tab closes. Keep the
// approved files separate from the worker lifecycle so Later survives that.
const settings = 'doombreak-release';
const marker = new URL('approved-version',base).href;
async function approved(){
  const store = await caches.open(settings);
  const saved = await store.match(marker);
  return saved ? saved.text() : cacheName;
}
async function selectVersion(name){
  const store = await caches.open(settings);
  await store.put(marker,new Response(name));
  for (const key of await caches.keys()) {
    if(key.startsWith(prefix) && key!==name && key!==cacheName &&
       Number(key.slice(prefix.length)) < Number(cacheName.slice(prefix.length))) await caches.delete(key);
  }
}
self.addEventListener('activate', event => {
  event.waitUntil((async()=>{
    await selectVersion(await approved());
    await self.clients.claim();
  })());
});
self.addEventListener('message', event=>{
  const port=event.ports[0];
  if(!port || !event.source?.url.startsWith(base)) return;
  event.waitUntil((async()=>{
    if(event.data==='apply'){
      const shell=await caches.open(cacheName);
      const ready=await Promise.all(files.map(url=>shell.match(url)));
      if(!ready.every(Boolean)) return port.postMessage('failed');
      await selectVersion(cacheName);
      return port.postMessage('applied');
    }
    if(event.data==='version')return port.postMessage(cacheName);
    if(event.data==='check') port.postMessage((await approved())===cacheName?'current':'available');
  })().catch(()=>port.postMessage('failed')));
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET' || !request.url.startsWith(base))return;
  const path=request.url.split('?')[0];
  const key=path===base?new URL('index.html',base).href:path;
  if(!files.includes(key))return;
  event.respondWith((async()=>{
    const cache=await caches.open(await approved());
    return (await cache.match(key)) || fetch(request);
  })());
});

self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    const tabs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const tab=tabs.find(item=>item.url.startsWith(base));
    if(!tab)return self.clients.openWindow(base);
    await tab.focus();
    if(event.notification.tag==='doombreak-update')tab.postMessage('review-update');
  })());
});
