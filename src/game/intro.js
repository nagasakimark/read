// Welcome tutorial: explains what the app is and how to play, in Japanese first with English underneath.
// Shown automatically the first time a player is created, and from the ? button on the home map.
import { W, H, FONT, JP, UIF, text, rr, Btn, drawUI, view } from './engine.js';
import { BOARD, drawBoard, background, speaker, speech, title } from './ui.js';
import { drawMonster } from './monster.js';
import { panel, cardFace, icon, starShape, PAL, INK, INK2 } from './sprites.js';

const PAGES = [
  { ja: 'ハロー！ ぼくは ミカン！', en: "Hi! I'm Mikan!", cap: ['いっしょに えいごを よめるように なろう！', "Let's learn to read English together!"], art: 'hello' },
  { ja: 'まず、よく きいてね', en: 'First, listen.', cap: ['スピーカーを タップすると もういちど きけるよ', 'Tap a speaker to listen again.'], art: 'listen' },
  { ja: 'つぎに、こたえを タップ！', en: 'Then tap the answer.', cap: ['こまったら「わからない」を タップ。ミカンと やろう！','Tap “わからない” to try it with Mikan.'], art: 'tap' },
  { ja: 'まいにち ちょっとずつ', en: 'A little every day.', cap: ['まちで ミカンを タップして、つづきから はじめよう！', 'Tap Mikan in town for your next lesson.'], art: 'path' },
  { ja: 'ほかにも あるよ！', en: 'And there is more!', cap: ['ゲームは さいしょの ユニットが おわったら あそべるよ', 'Games unlock after your first unit.'], art: 'icons' },
];

export class IntroScene {
  constructor(app, onDone) { this.app = app; this.onDone = onDone; this.t = 0; this.p = 0; this.ui = []; }
  enter() { this.build(); }
  build() {
    const last = this.p === PAGES.length - 1;
    this.ui = [new Btn({ x: 1076, y: 466, w: 244, h: 100, label: last ? 'はじめよう！' : 'つぎへ', icon: 'play', size: 32, font: JP, color: '#5bd16f', onTap: () => this.next() })];
    if (this.p > 0) this.ui.push(new Btn({ x: 368, y: 472, w: 92, h: 88, icon: 'back', size: 36, color: '#42b4f5', onTap: () => { this.p--; this.build(); } }));
    if (!last) this.ui.push(new Btn({ x: W - 162, y: 12 - Math.round(view.top * .5), w: 140, h: 54, label: 'スキップ', size: 20, font: JP, color: '#42b4f5', onTap: () => this.finish() }));
  }
  next() { if (this.p >= PAGES.length - 1) return this.finish(); this.p++; this.build(); this.app.audio.sfx('pop'); }
  finish() { this.onDone(); }
  update(dt) { this.t += dt; }
  draw(c) {
    const pg = PAGES[this.p], t = this.t;
    background(c, t, 'day'); drawBoard(c, 372);
    const X = BOARD.cx;
    for (let i = 0; i < PAGES.length; i++) { c.fillStyle = i === this.p ? '#d96731' : '#cfdcda'; c.beginPath(); c.arc(X - 60 + i * 30, 516, i === this.p ? 10 : 7, 0, 7); c.fill(); }
    drawMonster(c, 168, 412, 212, { color: this.app.colorHex, mood: this.p===4?'happy':'idle', action:['speak','point','point','read'][this.p], t });
    speech(c, 14, 78, 282, pg.ja, pg.en);
    this.art(c, pg.art, X, 232, t);
    c.font = `900 29px ${JP}`; const k = Math.min(1, 900 / c.measureText(pg.cap[0]).width);
    text(c, pg.cap[0], X, 408, { size: 29 * k, color: INK, font: JP, weight: '900' });
    text(c, pg.cap[1], X, 446, { size: 20, color: INK2, font: UIF, weight: '700' });
    drawUI(c, this.ui);
  }
  art(c, kind, cx, cy, t) {
    const badge = (x, y, r, col, ic, isz) => { c.fillStyle = col[1]; c.beginPath(); c.arc(x, y + 7, r, 0, 7); c.fill(); c.fillStyle = col[0]; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); icon(c, ic, x, y, isz, { color: '#fff' }); };
    if (kind === 'hello') {
      text(c, 'ABC', cx, cy - 10, { size: 150, color: '#d96731', font: UIF, weight: '900', stroke: { w: 16, c: '#fff' } });
      text(c, 'a  b  c', cx, cy + 92, { size: 60, color: '#226788', font: UIF, weight: '900' });
      icon(c, 'sparkle', cx + 250 + Math.sin(t * 4) * 6, cy - 100, 56, { color: '#ffc83d' }); icon(c, 'sparkle', cx - 260, cy - 60 + Math.sin(t * 3) * 6, 38, { color: '#ff9f4a' });
    } else if (kind === 'listen') {
      for (let i = 0; i < 3; i++) { const k = (t * 1.2 + i / 3) % 1; c.strokeStyle = `rgba(255,170,0,${0.6 - k * 0.6})`; c.lineWidth = 6; c.beginPath(); c.arc(cx, cy, 98 + k * 34, 0, 7); c.stroke(); }
      speaker(c, cx, cy, 88 + Math.sin(t * 5) * 3, true, t);
      icon(c, 'listen', cx - 300, cy, 104, { color: '#226788' }); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(cx + 230, cy - 66, 140, 132, 26); c.fill(); text(c, 's', cx + 300, cy + 2, { size: 96, color: '#d8472b' });
    } else if (kind === 'tap') {
      ['s', 'm', 't'].forEach((l, i) => { const x = cx - 220 + i * 220, hot = i === 1; c.save(); c.translate(x - 80, cy - 90); cardFace(c, 0, 0, 160, 160, hot ? 'right' : 'idle'); text(c, l, 80, 76, { size: 110, color: INK }); c.restore(); });
      badge(cx + 70, cy - 100, 26, PAL.Green, 'check', 26);
      icon(c, 'tap', cx + 6 + Math.sin(t * 5) * 6, cy + 90 + Math.sin(t * 5) * 8, 76, { color: '#ff9f4a', shadow: 4 });
    } else if (kind === 'path') {
      c.strokeStyle = '#f3dcaa'; c.lineWidth = 30; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - 280, cy + 30); c.lineTo(cx - 140, cy - 30); c.lineTo(cx, cy + 20); c.lineTo(cx + 140, cy - 40); c.lineTo(cx + 280, cy + 10); c.stroke();
      [[-280, 30, 'check'], [-140, -30, 'check'], [0, 20, 'play'], [140, -40, 'lock'], [280, 10, 'lock']].forEach(([dx, dy, ic], i) => badge(cx + dx, cy + dy, 40, i < 2 ? PAL.Yellow : i === 2 ? PAL.Green : ['#c9d3dc', '#a8b4bf'], ic, i < 2 ? 36 : 34));
      [-1, 0, 1].forEach(k => starShape(c, cx + k * 58, cy - 98 + (k === 0 ? -6 : 0), 46, true, k * 0.18));
    } else if (kind === 'icons') {
      [['gamepad', PAL.Purple, 'ゲーム'], ['book', PAL.Orange, 'ほんだな'], ['sparkle', PAL.Red, 'シール'], ['star', PAL.Yellow, 'きろく']].forEach(([ic, col, ja], i) => { const x = cx - 330 + i * 220; badge(x, cy - 18, 66, col, ic, 68); text(c, ja, x, cy + 92, { size: 27, color: INK, font: JP, weight: '900' }); });
    }
  }
}
