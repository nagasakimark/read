// NH Handwriting Medium centre lines, in the same coordinates as the canvas glyph.
// 260 units per em, centred at x=100 with the alphabetic baseline at y=216.
// M starts a stroke, L draws a line and C draws a cubic Bezier.
export const LINES = [11, 96, 221, 300];
const M = (...a) => ['M', ...a], L = (...a) => ['L', ...a], C = (...a) => ['C', ...a];
export const LETTERS = {
  a: [[M(144, 102), C(84, 76, 42, 112, 42, 174), C(42, 252, 144, 232, 144, 110), L(144, 102), C(144, 102, 142, 180, 148, 216)]],
  b: [[M(52, 16), L(52, 216), L(52, 178), C(52, 78, 158, 68, 158, 146), C(158, 234, 82, 232, 52, 198)]],
  c: [[M(150, 112), C(128, 78, 54, 90, 54, 156), C(54, 230, 124, 232, 152, 202)]],
  d: [[M(146, 104), C(88, 76, 40, 110, 40, 174), C(40, 254, 146, 230, 146, 108), L(146, 16), L(146, 216)]],
  e: [[M(48, 154), L(150, 154), C(158, 74, 46, 74, 46, 154), C(46, 232, 124, 230, 150, 202)]],
  f: [[M(158, 22), C(124, 4, 96, 20, 96, 54), L(96, 216)], [M(62, 98), L(138, 98)]],
  g: [[M(146, 102), C(92, 78, 40, 112, 40, 172), C(40, 252, 146, 228, 146, 110), L(146, 102), L(146, 244), C(146, 314, 74, 318, 46, 284)]],
  h: [[M(52, 16), L(52, 216), L(52, 174), C(52, 88, 148, 66, 148, 134), L(148, 216)]],
  i: [[M(100, 98), L(100, 216)], [M(100, 44)]],
  j: [[M(104, 98), L(104, 260), C(104, 314, 40, 314, 24, 284)], [M(104, 44)]],
  k: [[M(64, 16), L(64, 216)], [M(146, 96), L(80, 152), L(148, 216)]],
  l: [[M(100, 16), L(100, 216)]],
  m: [[M(10, 98), L(10, 216), L(10, 172), C(10, 88, 100, 66, 100, 134), L(100, 216), L(100, 172), C(100, 88, 190, 66, 190, 134), L(190, 216)]],
  n: [[M(52, 98), L(52, 216), L(52, 172), C(52, 88, 148, 66, 148, 134), L(148, 216)]],
  o: [[M(100, 94), C(28, 94, 28, 220, 100, 220), C(172, 220, 172, 94, 100, 94)]],
  p: [[M(52, 98), L(52, 300), L(52, 174), C(52, 78, 158, 68, 158, 146), C(158, 234, 82, 232, 52, 198)]],
  q: [[M(146, 102), C(88, 76, 40, 110, 40, 174), C(40, 254, 146, 230, 146, 108), L(146, 102), L(146, 300)]],
  r: [[M(78, 98), L(78, 216), L(78, 180), C(78, 128, 106, 94, 138, 96)]],
  s: [[M(140, 114), C(124, 84, 58, 86, 58, 124), C(58, 170, 144, 138, 144, 188), C(144, 228, 72, 230, 52, 198)]],
  t: [[M(98, 48), L(98, 216)], [M(62, 98), L(136, 98)]],
  u: [[M(52, 98), L(52, 182), C(52, 248, 146, 222, 146, 136), L(146, 98), L(148, 216)]],
  v: [[M(48, 98), L(96, 216), L(104, 216), L(152, 98)]],
  w: [[M(12, 98), L(46, 216), L(56, 216), L(94, 100), L(106, 100), L(140, 216), L(150, 216), L(188, 98)]],
  x: [[M(52, 98), L(148, 216)], [M(146, 98), L(50, 216)]],
  y: [[M(48, 98), L(98, 228)], [M(150, 98), L(70, 300)]],
  z: [[M(56, 98), L(142, 98), L(52, 216), L(144, 216)]],
  A: [[M(16, 216), L(96, 16), L(104, 16), L(180, 216)], [M(48, 138), L(150, 138)]],
  B: [[M(38, 18), L(38, 216)], [M(38, 18), L(102, 18), C(188, 18, 182, 110, 102, 110), L(38, 110), L(106, 110), C(198, 110, 196, 216, 106, 216), L(38, 216)]],
  C: [[M(178, 48), C(134, -20, 26, 6, 26, 116), C(26, 238, 138, 240, 180, 180)]],
  D: [[M(30, 18), L(30, 216)], [M(30, 18), L(88, 18), C(210, 18, 210, 216, 88, 216), L(30, 216)]],
  E: [[M(44, 18), L(44, 216)], [M(44, 18), L(168, 18)], [M(44, 112), L(144, 112)], [M(44, 216), L(174, 216)]],
  F: [[M(46, 18), L(46, 216)], [M(46, 18), L(170, 18)], [M(46, 114), L(148, 114)]],
  G: [[M(170, 48), C(130, -20, 16, 8, 16, 116), C(16, 244, 174, 258, 174, 136), L(174, 118), L(108, 118)], [M(176, 118), L(176, 216)]],
  H: [[M(28, 16), L(28, 216)], [M(172, 16), L(172, 216)], [M(28, 114), L(172, 114)]],
  I: [[M(100, 16), L(100, 216)], [M(72, 16), L(128, 16)], [M(72, 216), L(128, 216)]],
  J: [[M(148, 16), L(148, 164), C(148, 234, 44, 234, 34, 180)]],
  K: [[M(38, 16), L(38, 216)], [M(168, 16), L(56, 114), L(178, 216)]],
  L: [[M(44, 16), L(44, 216), L(170, 216)]],
  M: [[M(0, 216), L(0, 16), L(14, 16), L(96, 216), L(104, 216), L(186, 16), L(196, 16), L(196, 216)]],
  N: [[M(28, 216), L(28, 16), L(40, 16), L(160, 216), L(172, 216), L(172, 16)]],
  O: [[M(100, 12), C(-14, 12, -14, 220, 100, 220), C(214, 220, 214, 12, 100, 12)]],
  P: [[M(38, 18), L(38, 216)], [M(38, 18), L(112, 18), C(192, 18, 192, 120, 112, 120), L(38, 120)]],
  Q: [[M(100, 12), C(-14, 12, -14, 220, 100, 220), C(214, 220, 214, 12, 100, 12)], [M(122, 166), L(184, 226)]],
  R: [[M(40, 18), L(40, 216)], [M(40, 18), L(108, 18), C(188, 18, 188, 112, 108, 112), L(40, 112), L(60, 112), L(174, 216)]],
  S: [[M(160, 46), C(134, -8, 38, 6, 38, 58), C(38, 134, 164, 86, 164, 166), C(164, 232, 58, 236, 30, 182)]],
  T: [[M(100, 18), L(100, 216)], [M(24, 18), L(176, 18)]],
  U: [[M(28, 16), L(28, 150), C(28, 244, 172, 244, 172, 150), L(172, 16)]],
  V: [[M(18, 16), L(94, 216), L(104, 216), L(180, 16)]],
  W: [[M(-20, 16), L(32, 216), L(44, 216), L(96, 16), L(104, 16), L(156, 216), L(168, 216), L(220, 16)]],
  X: [[M(20, 16), L(174, 216)], [M(170, 16), L(22, 216)]],
  Y: [[M(22, 16), L(100, 122)], [M(178, 16), L(100, 122), L(100, 216)]],
  Z: [[M(36, 18), L(168, 18), L(26, 216), L(174, 216)]],
};

/** A stroke as evenly spaced points [x, y, distance along the stroke]. */
export function samplePath(segs, step = 3) {
  const raw = []; let x, y;
  const to = (px, py) => { raw.push([x = px, y = py]); };
  for (const [k, ...a] of segs) {
    if (k === 'M' || k === 'L') to(...a);
    else if (k === 'E') { const [cx, cy, rx, ry, f, t] = a, n = Math.ceil(Math.abs(t - f) / 3); for (let i = 0; i <= n; i++) { const r = (f + (t - f) * i / n) * Math.PI / 180; to(cx + rx * Math.cos(r), cy + ry * Math.sin(r)); } }
    else { const [x1, y1, x2, y2, x3, y3] = a, x0 = x, y0 = y; for (let i = 1; i <= 40; i++) { const t = i / 40, u = 1 - t; to(u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3); } }
  }
  const out = [[...raw[0], 0]]; let d = 0;
  for (let i = 1; i < raw.length; i++) {
    const [ax, ay] = raw[i - 1], [bx, by] = raw[i], len = Math.hypot(bx - ax, by - ay), n = Math.ceil(len / step);
    for (let j = 1; j <= n; j++) out.push([ax + (bx - ax) * j / n, ay + (by - ay) * j / n, d + len * j / n]);
    d += len;
  }
  return out;
}
export const letterStrokes = ch => LETTERS[ch].map(s => samplePath(s));

/** Follows a finger along the strokes in order. Nothing is ever marked wrong: ink stops when the finger
 *  leaves the path and carries on when it comes back. Distances are in the units of the letter paths. */
export class Follow {
  constructor(strokes, { reach = 40, ahead = 120 } = {}) { this.strokes = strokes; this.reach = reach; this.ahead = ahead; this.reset(); }
  reset() { this.n = 0; this.at = 0; this.on = false; this.last = null; this.done = false; }
  get stroke() { return this.strokes[this.n]; }
  get next() { return this.done ? null : this.stroke[this.at]; }
  /** Returns 'stroke' or 'letter' when one is finished. */
  down(x, y) { this.last = [x, y]; this.on = false; return this.step(x, y); }
  move(x, y) {
    if (!this.last || this.done) return null;
    // A fast finger reports few points, so walk between them.
    const [ax, ay] = this.last, n = Math.max(1, Math.ceil(Math.hypot(x - ax, y - ay) / 8)); let hit = null;
    for (let i = 1; i <= n && !hit; i++) hit = this.step(ax + (x - ax) * i / n, ay + (y - ay) * i / n);
    if (this.last) this.last = [x, y];
    return hit;
  }
  up() {
    this.last = null; this.on = false;
    // Nearly at the end is the end.
    return !this.done && this.at > 0 && this.stroke.at(-1)[2] - this.stroke[this.at][2] < 24 ? this.finish() : null;
  }
  step(x, y) {
    if (this.done) return null;
    const s = this.stroke, here = s[this.at];
    if (!this.on) { if (Math.hypot(x - here[0], y - here[1]) > this.reach * 1.35) return null; this.on = true; }
    let best = -1, cost = Infinity;
    for (let i = this.at; i < s.length && s[i][2] - here[2] <= this.ahead; i++) {
      const d = Math.hypot(x - s[i][0], y - s[i][1]); if (d > this.reach) continue;
      // Prefer the near part of the path, so a letter cannot be skipped where it crosses itself.
      const v = d + (s[i][2] - here[2]) * .12; if (v < cost) { cost = v; best = i; }
    }
    if (best < 0) { if (Math.hypot(x - here[0], y - here[1]) > this.reach * 1.9) this.on = false; return null; }
    this.at = best;
    return s.at(-1)[2] - s[best][2] < 9 ? this.finish() : null;
  }
  finish() {
    this.n++; this.at = 0; this.on = false; this.last = null;         // lift the finger between strokes
    if (this.n < this.strokes.length) return 'stroke';
    this.done = true; return 'letter';
  }
}
