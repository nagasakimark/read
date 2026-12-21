import {loadPaint,art} from './paint.js';
import { Engine } from './engine.js';
import { AudioSys } from './audio.js';
import { Store, COLORS } from './store.js';
import { loadCurriculum } from '../learn/loader.browser.js';
import { makeRng } from '../learn/rng.js';
import { BootScene, ProfileScene, HomeScene, StartChoiceScene } from './scenes.js';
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
    const profiles = await this.store.list();
    if (!this.teacher && profiles.length === 1 && profiles[0].state.seenIntro) {
      this.select(profiles[0]);
    } else eng.go(new ProfileScene(this, profiles));
  },
  async chooseProfile() { if (this.rec) await this.store.flush(this.rec); const list = await this.store.list(); eng.go(new ProfileScene(this, list)); },
  select(rec) {
    this.rec = rec; this.state = rec.state; this.colorHex = COLORS.find(c => c.id === rec.color)?.hex || '#58c46a';
    this.state.settings ??= { sessionMin: 10 }; if (!this.teacher) this.state.settings.unlockAll = false; audio.muted = false;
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
  },
  save(now) { return now ? this.store.flush(this.rec) : (this.store.save(this.rec), Promise.resolve()); },
};
// Story art must never block the first lesson. Pages can use the curriculum picture.
loadPaint('pages0 pages1 pages2 pages3').catch(() => {});
const scenes = 'ducks run friends';
const artwork = loadPaint(scenes).then(() => true, () => false);
await loadPaint('guide').catch(() => {});
const savePending = () => {
  if (app.rec && app.store.pending.has(app.rec.id)) app.save(true);
};
window.addEventListener('pagehide',savePending);
document.addEventListener('visibilitychange',()=>{ if(document.hidden)savePending(); });
eng.go(new BootScene(app));
window.__app = app;
eng.start();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const workers=navigator.serviceWorker;
  const previous=workers.controller;
  const preload=()=>workers.controller?.postMessage('cache-audio');
  workers.addEventListener('controllerchange',()=>{
    // Never interrupt a lesson. An active learner gets the new app next launch.
    if(previous && eng.scene instanceof BootScene) location.reload();
    else preload();
  });
  workers.register('sw.js',{updateViaCache:'none'}).then(preload).catch(()=>{});
}
