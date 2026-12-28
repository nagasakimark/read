// Finger tracing. A letter is drawn from the same strokes that the finger follows, on four writing lines.
// Practice for the hand only: it gives no evidence that a sound is known and it cannot be failed.
import { W, JP, UIF, text, Btn, Particles, drawUI, view } from './engine.js';
import { icon, panel, slab, INK, INK2 } from './sprites.js';
import { background, homeBtn, speaker, drawBoard, BOARD, title, speech } from './ui.js';
import { drawMonster, hatOf } from './monster.js';
import { LETTERS, LINES, letterStrokes, Follow } from './letterpaths.js';

/** The letter to trace when a sound is first met: each letter once, in its own lesson. q arrives with qu. */
export function traceLetter(C, id) {
  const g = C.gpcs[id]; if (!g) return null;
  if (g.g === 'qu') return 'q';
  return g.type === 'single' && g.g.length === 1 && C.gpcList.find(x => x.g === g.g) === g ? g.g : null;
}
export const TURNS = 2;
const HAND = { font: 'NHHandwriting, Andika, sans-serif', weight: '500' };
const K = 1.34, TOP = 122, CX = 730, GUIDE = 40, INKW = 25, PALE = '#d5e2e4', BLUE = '#2c87ad', GREEN = '#2f9e58', DOT = '#e8590c';

export class Tracer {
  /** done(turn) is called after each finished letter. */
  constructor(ch, { sfx = () => {}, done = () => {} } = {}) {
    this.ch = ch; this.strokes = letterStrokes(ch); this.sfx = sfx; this.onDone = done;
    const xs = this.strokes.flat().map(p => p[0]); this.x0 = CX - (Math.min(...xs) + Math.max(...xs)) / 2 * K;
    this.f = new Follow(this.strokes); this.turn = 0; this.t = 0; this.rest = 0; this.idle = 0; this.used = 0; this.finger = null; this.demo = { n: 0, at: 0, wait: .5 };
  }
  get complete() { return this.turn >= TURNS; }
  px(p) { return [this.x0 + p[0] * K, TOP + p[1] * K]; }
  local(x, y) { return [(x - this.x0) / K, (y - TOP) / K]; }
  /** Watch the letter being written. Touching the letter stops the example. */
  show() { if (this.complete) return; this.f.reset(); this.demo = { n: 0, at: 0, wait: .3 }; this.finger = null; }
  down(x, y, id = 0) {
    if (this.complete || this.rest > 0 || this.finger !== null) return;
    if (x < 372 || x > 1090 || y < 84 || y > 590) return;                       // the letter's half of the board
    if (this.demo) this.demo = null;
    this.finger = id; this.idle = 0; this.after(this.f.down(...this.local(x, y)));
  }
  move(x, y, id = 0) { if (id === this.finger) { this.idle = 0; this.after(this.f.move(...this.local(x, y))); } }
  up(id = 0) { if (id === this.finger) { this.finger = null; this.after(this.f.up()); } }
  after(what) {
    if (what === 'stroke') this.sfx('tap');
    if (what === 'letter') { this.turn++; this.finger = null; this.rest = .9; this.onDone(this.turn); }
  }
  update(dt) {
    this.t += dt; this.used += dt;
    if (this.rest > 0) { this.rest -= dt; if (this.rest <= 0 && !this.complete) this.f.reset(); return; }
    if (this.complete) return;
    const d = this.demo;
    if (d) {
      if ((d.wait -= dt) > 0) return;
      const s = this.strokes[d.n]; if (!s) { this.demo = null; this.idle = 0; return; }
      const goal = s[Math.floor(d.at)][2] + dt * 260; while (d.at < s.length - 1 && s[d.at][2] < goal) d.at++;
      if (d.at >= s.length - 1) { d.n++; d.at = 0; d.wait = this.strokes[d.n] ? .35 : .7; }
      return;
    }
    if (this.finger === null && (this.idle += dt) > 9) { const n = this.f.n, at = this.f.at; if (!n && !at) this.show(); this.idle = 0; }
  }
  path(c, s, from, to, w, col) {
    c.strokeStyle = c.fillStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round';
    const [ax, ay] = this.px(s[from]); if (s.length === 1 || to <= from) { c.beginPath(); c.arc(ax, ay, w / 2 * (s.length === 1 ? 1.15 : 1), 0, 7); c.fill(); return; }
    c.beginPath(); c.moveTo(ax, ay); for (let i = from + 1; i <= to; i++) c.lineTo(...this.px(s[i])); c.stroke();
  }
  draw(c) {
    // Four lines, with the base line stronger, as in a handwriting notebook.
    LINES.forEach((y, i) => { c.strokeStyle = i === 2 ? '#e79a8f' : '#c9d8dc'; c.lineWidth = i === 2 ? 3 : 2; c.setLineDash(i === 1 ? [10, 9] : []); c.beginPath(); c.moveTo(384, TOP + y * K); c.lineTo(1076, TOP + y * K); c.stroke(); });
    c.setLineDash([]);
    const { f, demo } = this, first = this.turn === 0, over = this.rest > 0 || this.complete;
    // Keep the touch targets and dotted strokes identical. Show the typeface
    // separately so differences in stroke shapes never misdirect a finger.
    if (document.fonts.check('500 40px NHHandwriting')) {
      if (over) {
        c.save();
        c.font = '500 320px NHHandwriting';
        c.textAlign = 'center'; c.textBaseline = 'alphabetic';
        const m = c.measureText(this.ch);
        const ys = this.strokes.flat().map(p => p[1]);
        const height = (Math.max(...ys) - Math.min(...ys)) * K + INKW;
        const scale = height / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
        c.translate(CX, TOP + Math.min(...ys) * K - INKW / 2);
        c.scale(scale, scale);
        c.fillStyle = GREEN;
        c.fillText(this.ch, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, m.actualBoundingBoxAscent);
        c.restore();
        return;
      }
      text(c, this.ch, 466, TOP + LINES[2] * K - 6, { ...HAND, size: 132, base: 'alphabetic', color: BLUE });
    }
    for (const s of this.strokes) this.path(c, s, 0, s.length - 1, GUIDE, first || over ? PALE : '#e9f0f0');
    for (const s of this.strokes) if (s.length > 1) {
      c.strokeStyle = first ? '#8fb0b8' : '#b3c6cb'; c.lineWidth = 3; c.setLineDash([2, 11]); c.lineCap = 'round'; c.beginPath(); s.forEach((p, i) => i ? c.lineTo(...this.px(p)) : c.moveTo(...this.px(p))); c.stroke(); c.setLineDash([]);
    }
    if (over) { for (const s of this.strokes) this.path(c, s, 0, s.length - 1, INKW + 5, GREEN); return; }
    if (demo) {
      for (let i = 0; i <= Math.min(demo.n, this.strokes.length - 1); i++) { const s = this.strokes[i]; if (i < demo.n) this.path(c, s, 0, s.length - 1, INKW, '#8cc4dc'); else if (demo.wait <= 0) this.path(c, s, 0, demo.at, INKW, '#8cc4dc'); }
      const s = this.strokes[demo.n] || this.strokes.at(-1), p = this.px(demo.n < this.strokes.length ? s[demo.at] : s.at(-1));
      this.start(c, this.strokes[Math.min(demo.n, this.strokes.length - 1)][0], demo.n);
      icon(c, 'tap', p[0] + 4, p[1] + 34, 78, { color: '#fff', shadow: 0 }); icon(c, 'tap', p[0] + 4, p[1] + 34, 66, { color: DOT, shadow: 0 });
      return;
    }
    for (let i = 0; i < f.n; i++) this.path(c, this.strokes[i], 0, this.strokes[i].length - 1, INKW, BLUE);
    if (f.at > 0) this.path(c, f.stroke, 0, f.at, INKW, BLUE);
    if (first) this.arrow(c, f.stroke, f.at);
    this.start(c, f.next, f.at ? null : f.n);
  }
  /** The place to put a finger, with the number of the stroke. */
  start(c, p, n) {
    const [x, y] = this.px(p), k = 1 + .08 * Math.sin(this.t * 6);
    if (this.finger === null) { c.globalAlpha = .28; c.fillStyle = DOT; c.beginPath(); c.arc(x, y, 34 * k, 0, 7); c.fill(); c.globalAlpha = 1; }
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 23, 0, 7); c.fill(); c.fillStyle = DOT; c.beginPath(); c.arc(x, y, 19, 0, 7); c.fill();
    if (n !== null && this.strokes.length > 1) text(c, String(n + 1), x, y + 1, { size: 25, font: UIF, weight: '900' });
  }
  arrow(c, s, at) {
    const d = s[at][2] + 46, i = s.findIndex(p => p[2] >= d); if (i < 1) return;
    const [x, y] = this.px(s[i]), [bx, by] = this.px(s[Math.max(0, i - 3)]);
    c.save(); c.translate(x, y); c.rotate(Math.atan2(y - by, x - bx)); c.strokeStyle = DOT; c.lineWidth = 6; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(-7, -11); c.lineTo(5, 0); c.lineTo(-7, 11); c.stroke(); c.restore();
  }
}
/** One mark for each time the letter is written. */
export function drawTurns(c, tracer, x, y) {
  for (let i = 0; i < TURNS; i++) { const on = i < tracer.turn, cx = x + (i - (TURNS - 1) / 2) * 62;
    c.fillStyle = on ? GREEN : '#e2eaea'; c.beginPath(); c.arc(cx, y, 24, 0, 7); c.fill();
    if (on) icon(c, 'check', cx, y, 32, { color: '#fff', shadow: 0 }); else text(c, String(i + 1), cx, y + 1, { size: 24, font: UIF, weight: '900', color: '#7e9499' }); }
}

/** もじを かく: any letter, small or capital, whenever a child wants to. */
export class TraceScene {
  constructor(app, ch = null, big = false) { this.app = app; this.t = 0; this.ui = []; this.parts = new Particles(); this.big = big; this.ch = ch; }
  enter() { this.build(); }
  resize() { this.build(true); }
  leave() { this.app.audio.stop(); }
  sound(ch) { const l = ch.toLowerCase(), C = this.app.C, g = l === 'q' ? C.gpcs.qu : C.gpcList.find(x => x.g === l && x.type === 'single'); return 'gpc:' + g.id; }
  say() { if (!this.speaking) { this.speaking = true; this.app.audio.play([this.sound(this.ch)]).finally(() => { this.speaking = false; }); } }
  sayName() { if (!this.speaking) { this.speaking = this.naming = true; this.app.audio.play(['name:' + this.ch.toLowerCase()]).finally(() => { this.speaking = this.naming = false; }); } }
  open(ch) { this.ch = ch; this.tracer = null; this.build(); if (ch) this.say(); }
  build(keep) {
    const { app } = this, T = 14 - Math.round(view.top * .5), all = Object.keys(LETTERS).filter(k => this.big === (k < 'a')).sort();
    if (!this.ch) {
      this.ui = [homeBtn(() => app.goHome()), ...['abc', 'ABC'].map((l, i) => new Btn({ x: i ? 693 : 433, y: T, w: 240, h: 62, label: l, size: 27, color: this.big === !!i ? '#ff9f4a' : '#42b4f5', onTap: () => { this.big = !!i; this.build(); } }))];
      const cols = 7, w = 164, h = 108;
      all.forEach((k, i) => { const row = Math.floor(i / cols), n = row < 3 ? 7 : 5; this.ui.push(new Btn({ x: 683 - n * (w + 12) / 2 + 6 + (i % cols) * (w + 12), y: 108 + row * (h + 10), w, h, shadow: false, customDraw: (c, u) => {
        const got = app.state.traced?.[k], off = slab(c, 0, 0, w, h, { r: 22, face: got ? '#ffd76a' : '#ffffff', lip: got ? '#dfa31c' : '#b9cfd0', depth: 6, press: u.press, sheen: false, border: got ? null : '#d5e4e3' });
        text(c, k, w / 2, off + h * .46, { ...HAND, size: 62, color: got ? '#5e4200' : INK }); if (got) icon(c, 'check', w - 24, off + 24, 24, { color: '#8a6200', shadow: 0 });
      }, onTap: () => this.open(k) })); });
      return;
    }
    if (!keep || !this.tracer) this.tracer = new Tracer(this.ch, { sfx: n => app.audio.sfx(n), done: turn => {
      this.parts.burst(CX, 300, turn === TURNS ? 34 : 14); app.audio.sfx(turn === TURNS ? 'win' : 'good');
      if (turn === TURNS) { (app.state.traced ??= {})[this.ch] = (app.state.traced[this.ch] || 0) + 1; app.save(); setTimeout(() => { if (app.eng.scene === this) this.say(); }, 350); }
    } });
    const i = all.indexOf(this.ch), to = d => all[(i + d + all.length) % all.length];
    this.ui = [homeBtn(() => this.open(null)), ...traceSide(this, this.tracer, () => this.say(), () => this.open(to(1))),
      new Btn({ x: 42, y: 266, w: 255, h: 300, customDraw() {}, onTap: () => this.tracer.show() })];
    this.ui[0].icon = 'back';
    // Two buttons here: the sound of the letter, and its name.
    const two = [['おと', () => this.say(), () => this.speaking && !this.naming], ['なまえ', () => this.sayName(), () => this.naming]].map(([ja, onTap, on], k) =>
      new Btn({ x: 1112 + k * 110, y: 126, w: 104, h: 150, shadow: false, customDraw: (c, u) => { speaker(c, 52, 52 + u.press * 3, 42, on(), this.t); text(c, ja, 52, 126, { size: 24, font: JP, weight: '900', color: INK }); }, onTap }));
    this.ui.splice(1, 1, ...two);
  }
  pointerDown(x, y, id) { this.tracer?.down(x, y, id); }
  pointerMove(x, y, id) { this.tracer?.move(x, y, id); }
  pointerUp(x, y, id) { this.tracer?.up(id); }
  update(dt) { this.t += dt; this.parts.update(dt); if (this.ch) this.tracer.update(dt); }
  draw(c) {
    background(c, this.t, 'day');
    if (!this.ch) { panel(c, 40, 92, 1286, 494, { r: 32 }); drawUI(c, this.ui); return; }
    drawBoard(c, 0);
    drawMonster(c, 168, 412, 212, { color: this.app.colorHex, mood: this.tracer.complete ? 'happy' : 'idle', action: this.speaking ? 'speak' : this.tracer.demo ? 'point' : null, t: this.t, hat: hatOf(this.app.state) });
    speech(c, 14, 78, 282, ...traceLine(this.tracer));
    this.tracer.draw(c); drawTurns(c, this.tracer, 1218, 332); drawUI(c, this.ui); this.parts.draw(c);
  }
}
const SAY = {
  look: { ja: 'みててね。こう かくよ！', en: 'Watch how to write it.' },
  go: { ja: 'まるから ゆびで なぞろう！', en: 'Trace it with your finger.' },
  more: { ja: 'もういちど かいてみよう！', en: 'Write it one more time.' },
  end: { ja: 'じょうずに かけたね！', en: 'Well done!' },
};
export function traceLine(tr) { const s = tr.complete ? SAY.end : tr.demo ? SAY.look : tr.turn ? SAY.more : SAY.go; return [s.ja, s.en]; }
/** Buttons on the right of the letter. The arrow opens early for a child who cannot use a finger or a mouse this way. */
export function traceSide(scene, tracer, say, next) {
  const go = new Btn({ x: 1118, y: 426, w: 204, h: 104, icon: 'play', size: 54, color: '#5bd16f', onTap: next });
  Object.defineProperties(go, { enabled: { get: () => tracer.complete || tracer.used > 25 }, pop: { get: () => tracer.complete ? 1 + Math.sin(scene.t * 6) * .03 : 1 } });
  return [
    new Btn({ x: 1160, y: 142, w: 116, h: 116, shadow: false, customDraw: (c, u) => speaker(c, 58, 58 + u.press * 3, 50, scene.speaking, scene.t), onTap: say }),
    go,
  ];
}
