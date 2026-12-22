// Offline-first service worker: precaches the game, curriculum and audio so it works on school Wi-Fi that drops out.
const VERSION = 'lre-v40';
importScripts('./games/hop-cache.js');
const CORE = ['src/game/paint.js','src/game/coaching.js','src/game/gameguide.js', ...'guide ducks run pages0 pages1 pages2 pages3 friends'.split(' ').map(n=>'assets/paint/'+n+'.webp'),
  ...HOP_FILES.filter(f=>!f.endsWith('.mp3')), 'src/learn/outings.js', 'src/learn/visit.js', 'src/learn/safety.js', 'src/learn/placement.js', ...['dash','flock','pictures','town','outing','port','cat','hills'].map(n=>'src/game/'+n+'.js'), './', 'index.html', 'manifest.webmanifest', 'icons/icon.svg', 'fonts/andika-latin-400-normal.woff2', 'fonts/andika-latin-700-normal.woff2',
  'src/game/main.js', 'src/game/engine.js', 'src/game/audio.js', 'src/game/store.js', 'src/game/monster.js', 'src/game/ui.js', 'src/game/scenes.js', 'src/game/minigames.js', 'src/game/intro.js', 'src/game/sprites.js', 'src/game/icons.js', 'src/game/bankja.js', 'src/game/unitinfo.js', 'src/game/storybook.js', 'src/game/rewards.js', 'fonts/nunito-latin-600-normal.woff2', 'fonts/nunito-latin-800-normal.woff2', 'fonts/nunito-latin-900-normal.woff2', 'fonts/zenmaru-jp-700.woff2', 'fonts/noto-emoji-subset.woff2', 'fonts/zenmaru-jp-900.woff2', 'assets/sfx/tap-a.ogg', 'assets/sfx/click-b.ogg', 'src/game/lesson.js',
  'src/learn/curriculum.js', 'src/learn/lessonplan.js', 'src/learn/loader.browser.js', 'src/learn/mastery.js', 'src/learn/questions.js', 'src/learn/rng.js',
  ...['meta', 'phonemes', 'gpcs', 'words', 'tricky', 'packs', 'stories', 'sentences', 'units', 'course'].map(n => `curriculum/${n}.json`), 'audio/manifest.json'];
// Install the playable app atomically. Never block activation on optional audio.
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await cache.addAll(CORE.map(path => new Request(path, {cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await self.clients.claim();
    for (const key of await caches.keys()) {
      if (/^lre-v[0-9]+$/.test(key) && key !== VERSION) await caches.delete(key);
    }
  })());
});

// Resume interrupted downloads on later visits. Multiple tabs share one job.
let downloading;
async function cacheAudio() {
  const cache = await caches.open(VERSION);
  const manifest = await (await cache.match('audio/manifest.json')).json();
  const files = [...new Set(Object.values(manifest))].map(f=>'audio/'+f)
    .concat(HOP_FILES.filter(f=>f.endsWith('.mp3')));
  const saved = new Set((await cache.keys()).map(req=>req.url));
  const missing = files.filter(path=>!saved.has(new URL(path,self.location.href).href));
  for (let i=0; i<missing.length; i+=12) {
    const batch = await Promise.allSettled(missing.slice(i,i+12).map(path=>cache.add(path)));
    if (batch.every(r=>r.status==='rejected')) break;
  }
}
self.addEventListener('message', event => {
  if (event.data !== 'cache-audio') return;
  downloading ??= cacheAudio().finally(()=>{ downloading=null; });
  event.waitUntil(downloading);
});
self.addEventListener('fetch', event => {
  const req=event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache=await caches.open(VERSION);
    const hit=await cache.match(req,{ignoreSearch:true});
    if (hit) return hit;
    const response=await fetch(req);
    if (response.status===200) await cache.put(req,response.clone()).catch(()=>{});
    return response;
  })());
});
