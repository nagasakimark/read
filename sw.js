// Offline-first service worker: precaches the game, curriculum and audio so it works on school Wi-Fi that drops out.
const VERSION = 'lre-v50';
importScripts('./games/hop-cache.js');
const CORE = ['fonts/NHHandwriting-Medium.ttf', 'src/game/paint.js','src/game/coaching.js','src/game/gameguide.js', ...'guide hill grove lake meadow boats runner river cards ducks pages0 pages1 pages2 pages3 friends'.split(' ').map(n=>'assets/paint/'+n+'.webp'),
  ...HOP_FILES.filter(f=>!f.endsWith('.mp3')), 'src/learn/outings.js', 'src/learn/visit.js', 'src/learn/safety.js', 'src/learn/placement.js', 'src/learn/audioorder.js', ...['dash','dashtrack','inkart','flock','pictures','town','outing','port','cat','hills'].map(n=>'src/game/'+n+'.js'), './', 'index.html', 'manifest.webmanifest', 'icons/icon.svg', 'fonts/andika-latin-400-normal.woff2', 'fonts/andika-latin-700-normal.woff2',
  'src/game/main.js', 'src/game/engine.js', 'src/game/audio.js', 'src/game/store.js', 'src/game/monster.js', 'src/game/ui.js', 'src/game/scenes.js', 'src/game/trace.js', 'src/game/letterpaths.js', 'src/game/minigames.js', 'src/game/intro.js', 'src/game/sprites.js', 'src/game/icons.js', 'src/game/bankja.js', 'src/game/unitinfo.js', 'src/game/storybook.js', 'src/game/rewards.js', 'fonts/nunito-latin-600-normal.woff2', 'fonts/nunito-latin-800-normal.woff2', 'fonts/nunito-latin-900-normal.woff2', 'fonts/zenmaru-jp-700.woff2', 'fonts/noto-emoji-subset.woff2', 'fonts/zenmaru-jp-900.woff2', 'assets/sfx/tap-a.ogg', 'assets/sfx/click-b.ogg', 'src/game/lesson.js',
  'src/learn/curriculum.js', 'src/learn/lessonplan.js', 'src/learn/loader.browser.js', 'src/learn/mastery.js', 'src/learn/questions.js', 'src/learn/rng.js',
  ...['meta', 'phonemes', 'gpcs', 'words', 'tricky', 'packs', 'stories', 'sentences', 'units', 'topics', 'course'].map(n => `curriculum/${n}.json`), 'audio/manifest.json', 'audio/sums.json'];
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
    for (const key of await caches.keys()) {
      if (/^lre-v[0-9]+$/.test(key) && key !== VERSION) await caches.delete(key);
    }
    await self.clients.claim();      // last, because an open title screen reloads as soon as it hears of this
  })());
});

// Clips keep their own cache, so a new version of the app downloads only the ones that changed.
// audio/sums.json holds a short checksum of every clip, which becomes part of its key.
const AUDIO = 'lre-audio';
let sums;
async function clipKey(path) {
  sums ??= caches.open(VERSION).then(c => c.match('audio/sums.json')).then(r => r ? r.json() : {}).catch(() => ({}));
  const sum = (await sums)[path];
  return new URL(path + (sum ? '?h=' + sum : ''), self.registration.scope).href;
}
const isClip = path => path.endsWith('.mp3');
// Resume interrupted downloads on later visits. Multiple tabs share one job.
let downloading, first = [], halt;
// A new version cannot take over while this worker is busy, so stop downloading for it.
// It continues from the same place. A request that hangs is dropped after a while too.
self.registration.addEventListener('updatefound', () => halt?.abort());
async function save(cache, url, signal) {
  const response = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(45000)]) });
  if (response.status !== 200) throw new Error(url);
  await cache.put(url, response);
}
async function cacheAudio() {
  const cache = await caches.open(AUDIO), core = await caches.open(VERSION);
  const manifest = await (await core.match('audio/manifest.json')).json();
  const files = [...new Set([...Object.values(manifest)].map(f => 'audio/' + f).concat(HOP_FILES.filter(isClip)))];
  const wanted = new Map();
  for (const f of files) wanted.set(f, await clipKey(f));
  const saved = new Set((await cache.keys()).map(req => req.url));
  const missing = new Set(files.filter(f => !saved.has(wanted.get(f))));
  halt = new AbortController();
  while (missing.size) {
    const batch = [];
    // Whatever the learner needs next jumps the queue, even part way through.
    while (first.length && batch.length < 12) { const f = first.shift(); if (missing.has(f)) batch.push(f); }
    for (const f of missing) { if (batch.length >= 12) break; if (!batch.includes(f)) batch.push(f); }
    batch.forEach(f => missing.delete(f));
    const done = await Promise.allSettled(batch.map(f => save(cache, wanted.get(f), halt.signal)));
    if (halt.signal.aborted || done.every(r => r.status === 'rejected')) return;
  }
  const keep = new Set(wanted.values());
  for (const req of await cache.keys()) if (!keep.has(req.url)) await cache.delete(req);
}
self.addEventListener('message', event => {
  if (event.data?.type !== 'cache-audio') return;
  first = event.data.first || [];
  downloading ??= cacheAudio().finally(() => { downloading = null; });
  event.waitUntil(downloading);
});
async function clip(req, path) {
  const cache = await caches.open(AUDIO), key = await clipKey(path);
  const hit = await cache.match(key);
  if (hit) return hit;
  try {
    const response = await fetch(key);
    if (response.status === 200) await cache.put(key, response.clone()).catch(() => {});
    return response;
  } catch (error) {
    const old = await cache.match(key, { ignoreSearch: true });    // an earlier recording is better than none
    if (old) return old;
    throw error;
  }
}
self.addEventListener('fetch', event => {
  const req = event.request, scope = self.registration.scope;
  if (req.method !== 'GET' || !req.url.startsWith(scope)) return;
  const path = decodeURIComponent(new URL(req.url).pathname.slice(new URL(scope).pathname.length));
  if (isClip(path)) { event.respondWith(clip(req, path)); return; }
  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    const response = await fetch(req);
    if (response.status === 200) await cache.put(req, response.clone()).catch(() => {});
    return response;
  })());
});
