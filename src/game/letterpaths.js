// How each letter is written: strokes in order, each from its start point.
// Four writing lines: 0 (top), 100 (middle), 210 (base line), 310 (bottom). x grows to the right.
// M x,y start · L x,y line · E cx,cy,rx,ry,from,to part of an oval in degrees, 0 = right, 90 = down
// C x1,y1,x2,y2,x,y curve. A dot is a stroke with only a start.
// Pure data and geometry, so tools/test_tracing.mjs can check it.
export const LINES = [0, 100, 210, 310];
const M = (...a) => ['M', ...a], L = (...a) => ['L', ...a], E = (...a) => ['E', ...a], C = (...a) => ['C', ...a];
const bowl = E(50, 155, 48, 55, -40, -360), loop = E(48, 155, 48, 55, 180, 540);
export const LETTERS = {
  a: [[bowl, L(98, 100), L(98, 210)]],
  b: [[M(0, 0), L(0, 210), L(0, 155), loop]],
  c: [[E(50, 155, 50, 55, -42, -318)]],
  d: [[bowl, L(98, 0), L(98, 210)]],
  e: [[M(4, 155), L(96, 155), E(50, 155, 46, 55, 0, -315)]],
  f: [[E(56, 38, 30, 38, -25, -180), L(26, 210)], [M(0, 100), L(66, 100)]],
  g: [[bowl, L(98, 100), L(98, 264), E(52, 264, 46, 46, 0, 148)]],
  h: [[M(0, 0), L(0, 210), L(0, 148), E(43, 148, 43, 48, 180, 360), L(86, 210)]],
  i: [[M(0, 100), L(0, 210)], [M(0, 52)]],
  j: [[M(40, 100), L(40, 268), E(0, 268, 40, 42, 0, 125)], [M(40, 52)]],
  k: [[M(0, 0), L(0, 210)], [M(76, 102), L(4, 160), L(82, 210)]],
  l: [[M(0, 0), L(0, 210)]],
  m: [[M(0, 100), L(0, 210), L(0, 142), E(36, 142, 36, 42, 180, 360), L(72, 210), L(72, 142), E(108, 142, 36, 42, 180, 360), L(144, 210)]],
  n: [[M(0, 100), L(0, 210), L(0, 148), E(43, 148, 43, 48, 180, 360), L(86, 210)]],
  o: [[E(50, 155, 50, 55, -90, -450)]],
  p: [[M(0, 100), L(0, 310), L(0, 155), loop]],
  q: [[bowl, L(98, 100), L(98, 310)]],
  r: [[M(0, 100), L(0, 210), L(0, 150), E(42, 150, 42, 50, 180, 305)]],
  s: [[M(70, 118), C(58, 96, 6, 92, 6, 126), C(6, 160, 74, 148, 74, 182), C(74, 218, 14, 216, 0, 190)]],
  t: [[M(30, 36), L(30, 176), E(60, 176, 30, 34, 180, 75)], [M(0, 100), L(66, 100)]],
  u: [[M(0, 100), L(0, 162), E(43, 162, 43, 48, 180, 0), L(86, 100), L(86, 210)]],
  v: [[M(0, 100), L(44, 210), L(88, 100)]],
  w: [[M(0, 100), L(34, 210), L(68, 104), L(102, 210), L(136, 100)]],
  x: [[M(0, 100), L(82, 210)], [M(82, 100), L(0, 210)]],
  y: [[M(0, 100), L(46, 206)], [M(92, 100), L(0, 310)]],
  z: [[M(0, 100), L(78, 100), L(0, 210), L(82, 210)]],
  A: [[M(70, 0), L(0, 210)], [M(70, 0), L(140, 210)], [M(25, 136), L(115, 136)]],
  B: [[M(0, 0), L(0, 210)], [M(0, 0), L(50, 0), E(50, 50, 48, 50, -90, 90), L(0, 100), L(56, 100), E(56, 155, 56, 55, -90, 90), L(0, 210)]],
  C: [[E(75, 105, 75, 105, -42, -318)]],
  D: [[M(0, 0), L(0, 210)], [M(0, 0), L(38, 0), E(38, 105, 88, 105, -90, 90), L(0, 210)]],
  E: [[M(0, 0), L(0, 210)], [M(0, 0), L(100, 0)], [M(0, 100), L(86, 100)], [M(0, 210), L(104, 210)]],
  F: [[M(0, 0), L(0, 210)], [M(0, 0), L(100, 0)], [M(0, 100), L(84, 100)]],
  G: [[E(75, 105, 75, 105, -42, -354), L(86, 116)]],
  H: [[M(0, 0), L(0, 210)], [M(118, 0), L(118, 210)], [M(0, 104), L(118, 104)]],
  I: [[M(36, 0), L(36, 210)], [M(0, 0), L(72, 0)], [M(0, 210), L(72, 210)]],
  J: [[M(74, 0), L(74, 150), E(37, 150, 37, 60, 0, 165)]],
  K: [[M(0, 0), L(0, 210)], [M(104, 0), L(4, 116), L(110, 210)]],
  L: [[M(0, 0), L(0, 210), L(96, 210)]],
  M: [[M(0, 0), L(0, 210)], [M(0, 0), L(76, 150), L(152, 0), L(152, 210)]],
  N: [[M(0, 0), L(0, 210)], [M(0, 0), L(120, 210), L(120, 0)]],
  O: [[E(80, 105, 80, 105, -90, -450)]],
  P: [[M(0, 0), L(0, 210)], [M(0, 0), L(50, 0), E(50, 56, 56, 56, -90, 90), L(0, 112)]],
  Q: [[E(80, 105, 80, 105, -90, -450)], [M(96, 146), L(164, 214)]],
  R: [[M(0, 0), L(0, 210)], [M(0, 0), L(50, 0), E(50, 56, 56, 56, -90, 90), L(0, 112), L(44, 112), L(112, 210)]],
  S: [[M(114, 40), C(98, -14, 8, -14, 8, 50), C(8, 112, 122, 94, 122, 156), C(122, 228, 16, 228, 0, 168)]],
  T: [[M(60, 0), L(60, 210)], [M(0, 0), L(120, 0)]],
  U: [[M(0, 0), L(0, 146), E(58, 146, 58, 64, 180, 0), L(116, 0)]],
  V: [[M(0, 0), L(66, 210), L(132, 0)]],
  W: [[M(0, 0), L(44, 210), L(88, 20), L(132, 210), L(176, 0)]],
  X: [[M(0, 0), L(116, 210)], [M(116, 0), L(0, 210)]],
  Y: [[M(0, 0), L(58, 108)], [M(116, 0), L(58, 108), L(58, 210)]],
  Z: [[M(0, 0), L(110, 0), L(0, 210), L(114, 210)]],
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
