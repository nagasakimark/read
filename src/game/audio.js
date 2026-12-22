// Audio: unlocks the AudioContext on the first tap, plays recorded/placeholder clips from audio/manifest.json
// and synthesises small sound effects. Missing clips return an explicit status (the app must never stall on audio).
export class AudioSys {
  constructor() { this.ctx = null; this.manifest = {}; this.cache = new Map(); this.token = 0; this.muted = false; this.log = []; }
  async loadManifest(url = 'audio/manifest.json') { try { this.manifest = await (await fetch(url)).json(); } catch { this.manifest = {}; }
    // names are recorded as w:Sam but looked up by word id (w:sam): add lower-case aliases
    for (const [k, v] of Object.entries(this.manifest)) { const lk = k.toLowerCase(); if (/^[wb]:/.test(k) && !(lk in this.manifest)) this.manifest[lk] = v; } }
  unlock() {
    if (this.ctx?.state === 'closed') { this.ctx = null; this.cache.clear(); this.sfxCache = {}; }
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  }
  async buffer(key) {
    const file = this.manifest[key]; if (!file || !this.ctx) return null;
    if (this.cache.has(key)) return this.cache.get(key);
    const p = fetch('audio/' + file).then(r => r.arrayBuffer()).then(b => this.ctx.decodeAudioData(b)).catch(() => null);
    this.cache.set(key, p);
    const buf=await p;
    if(!buf)this.cache.delete(key);
    return buf;
  }
  preload(keys) { keys.forEach(k => this.buffer(k)); }
  stop() { this.token++; if (this.cur) { try { this.cur.stop(); } catch {} this.cur = null; } }
  /** Play keys one after another. Resolves when finished (or when cancelled by stop()). */
  async play(keys, { gap = 0.12, rate = 1 } = {}) {
    this.stop();
    const my = this.token;
    for (const k of [].concat(keys)) {
      this.log.push(k);
      if(this.muted)return 'muted';
      if(!this.ctx || this.ctx.state!=='running')return 'unavailable';
      const buf=await this.buffer(k);
      if(my!==this.token)return 'cancelled';
      if(!buf)return 'missing';       // not downloaded yet, or no such clip
      await new Promise(res=>{
        const s=this.ctx.createBufferSource();
        s.buffer=buf;s.playbackRate.value=rate;s.connect(this.ctx.destination);this.cur=s;s.onended=res;s.start();
      });
      if(my!==this.token)return 'cancelled';
      await sleep(gap*1000);
      if(my!==this.token)return 'cancelled';
    }
    return 'played';
  }
  /** Short UI click samples (Kenney, CC0); falls back to the synth tone if they cannot load. */
  sample(file, vol = 0.6) {
    this.sfxCache ??= {};
    const p = this.sfxCache[file] ??= fetch(`assets/sfx/${file}.ogg`).then(r => r.arrayBuffer()).then(b => this.ctx.decodeAudioData(b)).catch(() => null);
    p.then(buf => { if (!buf || !this.ctx || this.effectsOff || this.muted) return; const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); g.gain.value = vol; s.buffer = buf; s.connect(g).connect(this.ctx.destination); s.start(); });
  }
  // ---- sound effects (synth)
  sfx(name) {
    if (this.effectsOff || this.muted || !this.ctx) return; const t = this.ctx.currentTime;
    const tone = (f, s, d, type = 'sine', v = 0.15) => { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t + s);
      g.gain.setValueAtTime(0.0001, t + s); g.gain.exponentialRampToValueAtTime(v, t + s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + s + d);
      o.connect(g).connect(this.ctx.destination); o.start(t + s); o.stop(t + s + d + 0.05); };
    const SAMPLES = { tap: 'tap-a', pop: 'click-b' };
    if (SAMPLES[name]) { this.sample(SAMPLES[name], name === 'tap' ? 0.7 : 0.6); return; }
    if (name === 'tap') tone(520, 0, 0.07, 'triangle', 0.07);
    else if (name === 'good') { tone(660, 0, 0.12); tone(880, 0.1, 0.18); }
    else if (name === 'bad') { tone(220, 0, 0.18, 'triangle', 0.1); }
    else if (name === 'pop') tone(740, 0, 0.09, 'triangle', 0.08);
    else if (name === 'win') { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.25)); }
    else if (name === 'page') {   // paper swish: band-passed noise sweeping up then down
      const n = this.ctx.sampleRate * 0.45, buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n) ** 2;
      const src = this.ctx.createBufferSource(), bp = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
      src.buffer = buf; bp.type = 'bandpass'; bp.Q.value = 0.9; bp.frequency.setValueAtTime(900, t); bp.frequency.linearRampToValueAtTime(2600, t + 0.2); bp.frequency.linearRampToValueAtTime(1200, t + 0.45);
      g.gain.value = 0.22; src.connect(bp).connect(g).connect(this.ctx.destination); src.start(t);
    }
    else if (name === 'quack') { const p = 1 + Math.random() * .25; [0, .11].forEach(s => { const o = this.ctx.createOscillator(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(620 * p, t + s); o.frequency.exponentialRampToValueAtTime(330 * p, t + s + .09); f.type = 'bandpass'; f.frequency.value = 1250; f.Q.value = 2.2;
      g.gain.setValueAtTime(.0001, t + s); g.gain.exponentialRampToValueAtTime(.07, t + s + .012); g.gain.exponentialRampToValueAtTime(.0001, t + s + .1); o.connect(f).connect(g).connect(this.ctx.destination); o.start(t + s); o.stop(t + s + .12); }); }
    else if (['whoosh', 'splash', 'boost', 'land'].includes(name)) {   // shaped noise
      const [len, f0, f1, vol, type] = { whoosh: [.5, 500, 2600, .16, 'bandpass'], splash: [.38, 2600, 500, .2, 'lowpass'], boost: [.75, 300, 4200, .2, 'bandpass'], land: [.16, 420, 120, .3, 'lowpass'] }[name];
      const n = this.ctx.sampleRate * len | 0, buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 1.4;
      const src = this.ctx.createBufferSource(), bp = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); src.buffer = buf; bp.type = type; bp.Q.value = .8; bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.value = vol;
      src.connect(bp).connect(g).connect(this.ctx.destination); src.start(t); if (name === 'boost') { tone(330, 0, .3, 'triangle', .06); tone(660, .08, .35, 'triangle', .06); }
    }
    else if (name === 'gem') { [880, 1175, 1568].forEach((f, i) => tone(f, i * 0.09, 0.3, 'sine', 0.12)); }
  }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
