import {loadPaint,art} from './paint.js';
import { Engine } from './engine.js';
import { AudioSys } from './audio.js';
import { Store, COLORS, repair } from './store.js';
import { loadCurriculum } from '../learn/loader.browser.js';
import { makeRng } from '../learn/rng.js';
import { audioOrder } from '../learn/audioorder.js';
import { BootScene, HomeScene, StartChoiceScene, Library } from './scenes.js';
import { IntroScene } from './intro.js';
import { loadSprites } from './sprites.js';

const canvas = document.getElementById('game');
const eng = new Engine(canvas);
const audio = new AudioSys();
eng.audio = audio; eng.sfx = n => audio.sfx(n);

export const app = {
  eng, audio, store: new Store(),
  teacher: new URLSearchParams(location.search).has('teacher'),   // teacher tools only at .../read/?teacher
  C: null, rec: null, state: null, rng: makeRng(Date.now() & 0xffffffff), colorHex: '#58c46a',
  async start() {
    if (!await artwork || !art.guide) await loadPaint('guide '+scenes);
    const [C] = await Promise.all([loadCurriculum(), this.store.open(), audio.loadManifest(), loadSprites()]);
    this.C = C;
    this.select(await this.store.learner());
  },
  openLibrary() { eng.go(new Library(this)); },
  select(rec) {
    // Long enough away to say welcome back.
    this.away = Object.keys(rec.state.items).length ? Date.now() - (rec.updated || Date.now()) : 0;
    this.rec = rec; this.state = rec.state; this.colorHex = COLORS.find(c => c.id === rec.color)?.hex || '#58c46a';
    this.state.settings ??= { sessionMin: 10 };
    // Hats used to open one per unit. Keep any already won.
    this.state.hatFloor ??= Math.min(7, Object.values(this.state.units).filter(u => u.passed).length);
    // Twelve minutes was the old default. Move it to ten once; a later choice stays.
    if (!this.state.settings.visits) { if (this.state.settings.sessionMin === 12) this.state.settings.sessionMin = 10; this.state.settings.visits = 1; }
    if (!this.teacher) this.state.settings.unlockAll = false; audio.muted = false;
    audio.effectsOff=(this.state.settings.effects??this.state.settings.sound)===false;
    this.state.settings.effects=!audio.effectsOff;
    const resume=()=>this.state.pendingStart ? eng.go(new StartChoiceScene(this)) : this.goHome();
    if (!this.state.seenIntro) eng.go(new IntroScene(this, () => {
      this.state.seenIntro = true;
      this.state.pendingStart = !Object.keys(this.state.units).length && !this.state.placed;
      this.save(true);
      resume();
    }));
    else resume();
  },
  replaceState(s) { this.rec.state = s; this.state = s; this.store.flush(this.rec); },
  goHome() {
    if(this.state.pendingStart){delete this.state.pendingStart;this.save(true);}
    eng.go(new HomeScene(this));
    this.fetchAudio();
  },
  /** Ask for the clips the next lessons need before the rest of the course. */
  fetchAudio() {
    // Read only: looking must not create progress before a new learner has chosen where to start.
    const unit = Math.max(-1, ...Object.entries(this.state.units).filter(([, u]) => u.passed).map(([id]) => +id)) + 1;
    navigator.serviceWorker?.controller?.postMessage({ type: 'cache-audio', first: audioOrder(this.C, audio.manifest, unit) });
  },
  /** Back after the lid was closed, or from another tab. */
  async returned(gap) {
    if (!this.rec || this.teacher) return;
    const kept = await this.store.get(this.rec.id).catch(() => null);
    if (kept?.updated > this.rec.updated && repair(kept)) return this.select(kept);   // played in another tab
    if (gap < 30 * 60e3 || eng.scene instanceof BootScene || this.state.pendingStart || !this.state.seenIntro) return;
    // The lesson is bookmarked. After a real break start from town, with the newest version of the app.
    await this.save(true);
    if (this.updated && navigator.onLine) location.reload();
    else this.goHome();
  },
  save(now) { return now ? this.store.flush(this.rec) : (this.store.save(this.rec), Promise.resolve()); },
};
// Story art must never block the first lesson. Pages can use the curriculum picture.
loadPaint('pages0 pages1 pages2 pages3').catch(() => {});
const scenes = 'ducks run friends';
for (const extra of ['hillsoft', 'cards']) loadPaint(extra).catch(() => {});      // the app works without these
const artwork = loadPaint(scenes).then(() => true, () => false);
await Promise.all(['guide', 'hill'].map(n => loadPaint(n).catch(() => {})));
const savePending = () => {
  if (app.rec && app.store.pending.has(app.rec.id)) app.save(true);
};
window.addEventListener('pagehide',savePending);
document.addEventListener('visibilitychange',()=>{ if(document.hidden)savePending(); });
eng.onReturn = gap => app.returned(gap);
eng.go(new BootScene(app));
window.__app = app;
eng.start();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const workers=navigator.serviceWorker;
  const previous=workers.controller;
  const preload=()=>app.state ? app.fetchAudio() : workers.controller?.postMessage({type:'cache-audio'});
  workers.addEventListener('controllerchange',()=>{
    // Never interrupt a lesson. An active learner gets the new app next launch.
    app.updated=!!previous;
    // Let the new worker finish starting before asking it for the page.
    if(previous && eng.scene instanceof BootScene) setTimeout(()=>{if(eng.scene instanceof BootScene)location.reload();},600);
    else preload();
  });
  workers.register('sw.js',{updateViaCache:'none'}).then(preload).catch(()=>{});
}
