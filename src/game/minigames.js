import {friend} from './paint.js';
// Practice mini games (Teach-Your-Monster-style). Every game is single-tap, fits 1366x598, and is a fun
// fluency layer on top of the lessons: they use only content the child has already passed and never change mastery.
import { W, H, FONT, JP, UIF, text, rr, Btn, Particles, drawUI, view } from './engine.js';
import { BOARD, drawBoard, homeBtn, background, speaker, picText, card, title } from './ui.js';
import { panel, starRow, cardFace, icon, progress, PAL, INK, INK2 } from './sprites.js';
import { drawMonster, hatFor, hatOf } from './monster.js';
import * as Q from '../learn/questions.js';
import * as M from '../learn/mastery.js';

const NORMAL = g => !['silent', 'split', 'suffix', 'ending', 'schwa'].includes(g.type);
export const lab = g => g.g;

/** Highest unit the child has passed (content cap for games); 0 when nothing is learned yet. */
export function gameCap(app) {
  if (app.state.settings.unlockAll) return Math.max(...app.C.units.map(u => u.id));
  const ids = Object.entries(app.state.units).filter(([, u]) => u.passed).map(([k]) => +k);
  return ids.length ? Math.max(...ids) : 0;
}

export const GAMES = [
  { id: 'catch', name: 'Sound Catch', ja: 'おとを キャッチ', skill: 'もじの おと', need: C => true },
  { id: 'ladder', name: 'Sound Ladder', ja: 'くまを たすけよう', skill: 'おとを つなげる', need: C => true },
  { id: 'dragon', name: 'Dragon Hunt', ja: 'ドラゴンを たおせ', skill: 'もじを さがす', need: C => true },
  { id: 'beast', name: 'Hungry Beast', ja: 'おなかぺこぺこ', skill: 'とくべつな ことば', need: C => true },
];

function pools(app, cap = gameCap(app)) {
  const C = app.C;
  const gpcs = C.gpcsUpTo(cap).filter(NORMAL);
  const words = C.wordsAt(cap, { names: false, functionWords: false }).filter(w => w.pic && w.g.length >= 2 && w.g.length <= 5 && w.g.every(g => C.gpcs[g] && NORMAL(C.gpcs[g])));
  const tricky = C.trickyList.filter(t => t.release <= cap && t.t.length >= 2);
  return { C, cap, gpcs, words, tricky };
}
/** Is a game playable yet? */
export function gameReady(app, id, cap = gameCap(app)) {
  if (cap < 1) return false;
  const p = pools(app, cap);
  if (id === 'catch') return p.gpcs.length >= 3;
  if (id === 'ladder') return p.words.length >= 4;
  if (id === 'dragon') return p.words.filter(w => w.g.length >= 3).length >= 4;
  if (id === 'beast') return p.tricky.length >= 3;
  return false;
}

// ------------------------------------------------------------------ menu
export class GamesScene {
  constructor(app) { this.app = app; this.t = 0; this.ui = []; }
  enter() {
    const { app } = this, st = app.state; st.games ??= {};
    const home = homeBtn(() => app.goHome());
    this.ui = [home, ...GAMES.map((g, i) => {
      const ready = gameReady(app, g.id), best = st.games[g.id]?.best || 0;
      let opens = 1; while (!ready && opens < 38 && !gameReady(app, g.id, opens)) opens++;
      return new Btn({ x: 70 + (i % 2) * 624, y: 98 + Math.floor(i / 2) * 236, w: 602, h: 218, shadow: false, customDraw: (c, u) => {
        const y = u.press * 4; panel(c, 0, y, u.w, u.h - 6, { r: 30 });
        c.save(); c.beginPath(); c.roundRect(12, y + 12, 196, u.h - 30, 22); c.clip(); c.fillStyle = ['#dff0ec', '#e3eefb', '#fdeedd', '#ece6f8'][i]; c.fillRect(0, 0, 220, 230);
        if (!ready) c.globalAlpha = .45; friend(c,i, 110, y + 106, 158); c.restore();
        text(c, g.ja, 232, y + 52, { size: 32, color: INK, font: JP, weight: '900', align: 'left' });
        text(c, g.name, 232, y + 92, { size: 21, color: INK2, font: UIF, weight: '800', align: 'left' });
        if (ready) { c.font = `900 18px ${JP}`; const tw = c.measureText(g.skill).width; c.fillStyle = '#dff0ec'; c.beginPath(); c.roundRect(230, y + 128, tw + 30, 40, 20); c.fill(); text(c, g.skill, 245, y + 149, { size: 18, color: '#25565c', font: JP, weight: '900', align: 'left' }); starRow(c, 520, y + 150, best, 3, 34); }
        else { icon(c, 'lock', 246, y + 148, 28, { color: '#546a78', color2: '#fff', shadow: 0 }); text(c, `ユニット ${opens}が おわったら あそべるよ`, 270, y + 149, { size: 18, color: '#546a78', font: JP, weight: '900', align: 'left' }); }
      }, onTap: () => { if (ready) app.eng.go(new MiniScene(app, g.id)); else app.audio.sfx('bad'); } });
    })];
  }
  update(dt) { this.t += dt; }
  draw(c) { background(c, this.t, 'garden'); title(c, 'あそぼう！', W / 2, 46 - view.top * .5, 42); drawUI(c, this.ui); }
}

// ------------------------------------------------------------------ one scene runs any game
const ROUNDS = { catch: 10, ladder: 5, dragon: 6, beast: 8 };
export class MiniScene {
  constructor(app, id) { this.app = app; this.id = id; this.t = 0; this.ui = []; this.parts = new Particles(); this.mood = 'idle'; this.score = 0; this.tries = 0; this.ri = 0; this.dead = false; this.busy = false; this.lock = 0; }
  get eng() { return this.app.eng; }
  get fixed() { return [this.home]; }
  resize() { if (this.home) this.home.y = homeBtn().y; }
  leave() { this.dead = true; this.app.audio.stop(); }
  enter() {
    const { app } = this; this.P = pools(app); this.rng = app.rng; this.n = ROUNDS[this.id];
    this.home = homeBtn(() => { this.dead = true; app.audio.stop(); app.eng.go(new GamesScene(app)); });
    this.last = null; this.round();
  }
  say(keys, opts) { return this.app.audio.play([].concat(keys), opts); }
  update(dt) { this.t += dt; this.parts.update(dt); for (const u of this.ui) if (u.shake > 0) u.shake = Math.max(0, u.shake - dt * 2.4); }
  draw(c) {
    background(c, this.t, 'garden'); drawBoard(c, this.res ? 0 : 300);
    // progress dots
    if (!this.res) progress(c, 108, 28 - view.top * .5, 1236, 24, this.ri / this.n);
    if (this.res) return this.drawResult(c);
    this.drawGame?.(c);
    drawUI(c, [this.home, ...this.ui]);
    this.parts.draw(c);
  }
  drawMon(c, x, y, s, mood) { drawMonster(c, x, y, s, { color: this.app.colorHex, mood: mood || this.mood, t: this.t, hat: hatOf(this.app.state) }); }
  drawResult(c) {
    const X = BOARD.cx; text(c, 'できたね！', X, 150, { size: 56, color: INK, font: JP, weight: '900' });
    starRow(c, X, 268, this.res.stars, 3, 112, this.t * 2.4);
    text(c, `${this.res.ok} / ${this.n} せいかい`, X, 376, { size: 34, color: INK, font: JP, weight: '900' });
    this.drawMon(c, 168, 412, 212, 'happy'); drawUI(c, this.ui); this.parts.draw(c);
  }
  pick(arr, key) { // avoid repeating the previous item
    const pool = arr.filter(x => !this.used?.has(key(x))); const list = pool.length ? pool : arr; const v = this.rng.pick(list); (this.used ??= new Set()).add(key(v)); if (this.used.size >= arr.length) this.used.clear(); return v;
  }
  round() {
    if (this.dead) return;
    if (this.ri >= this.n) return this.finish();
    this.busy = false; this.tries = 0; this.mood = 'idle'; this['setup_' + this.id]();
  }
  async right(u, nextDelay = 700) {
    this.busy = true; this.score += this.tries === 0 ? 1 : 0; this.app.audio.sfx('good'); this.mood = 'happy';
    if (u) this.parts.burst(u.x + u.w / 2, u.y + u.h / 2, 14);
    await this.eng.wait(nextDelay); if (this.dead) return; this.ri++; this.round();
  }
  wrong(u) { this.tries++; this.app.audio.sfx('bad'); this.mood = 'oops'; if (u) { u.st = 'wrong'; u.shake = 1; } setTimeout(() => { if (!this.dead) this.mood = 'idle'; }, 700); }
  async finish() {
    const { app } = this, ok = this.score, acc = ok / this.n, stars = acc >= 0.85 ? 3 : acc >= 0.6 ? 2 : 1;
    const g = (app.state.games ??= {}); const prev = g[this.id] || { best: 0, plays: 0 }; g[this.id] = { best: Math.max(prev.best, stars), plays: prev.plays + 1 };
    app.state.stats.secondsPlayed += 0; app.save(true);
    this.res = { ok, stars }; this.app.audio.sfx('win'); this.parts.burst(BOARD.cx, 200, 40);
    this.ui = [new Btn({ x: 574, y: 452, w: 260, h: 100, icon: 'replay', label: 'もういちど', font: JP, size: 28, color: '#5bd16f', onTap: () => app.eng.go(new MiniScene(app, this.id)) }),
      new Btn({ x: 854, y: 452, w: 260, h: 100, icon: 'gamepad', label: 'ゲームへ', font: JP, size: 28, color: '#42b4f5', onTap: () => app.eng.go(new GamesScene(app)) })];
    this.home.visible = false;
  }
  bubbleBtn(x, y, w, h, o) { return new Btn({ x, y, w, h, shadow: false, st: 'idle', shake: 0, ...o }); }
  tileDraw(label, size, { r = 28, fill } = {}) {
    return (c, u) => {
      const dx = Math.sin(u.shake * 40) * 10 * u.shake; c.translate(dx, 0);
      const f = fill ? fill(u) : u.st === 'right' ? '#8ee59a' : u.st === 'wrong' ? '#ffb3a8' : '#fff';
      const off = card(c, u.w, u.h, { fill: f, press: u.press });
      if (f !== '#fff' && f !== '#8ee59a' && f !== '#ffb3a8') { c.fillStyle = f; c.globalAlpha = 0.7; c.beginPath(); c.roundRect(3, 3, u.w - 6, u.h - 14, 24); c.fill(); c.globalAlpha = 1; }
      let sz = size; c.font = `bold ${sz}px ${FONT}`; const mw = c.measureText(label).width; if (mw > u.w - 28) sz = Math.floor(sz * (u.w - 28) / mw);
      text(c, label, u.w / 2, off + (u.h - 8) / 2 + 1, { size: sz, color: INK });
    };
  }

  // ---------------------------------------------------------------- Sound Catch: hear a sound, tap the bubble that shows it
  setup_catch() {
    const g = this.pick(this.P.gpcs, x => x.id), q = Q.listenPick(this.P.C, g.id, this.P.cap, this.rng, 4);
    this.q = q; const n = q.options.length, gap = 22, bw = Math.min(212, (930 - gap * (n - 1)) / n), x0 = BOARD.cx - (n * bw + (n - 1) * gap) / 2;
    this.bubbles = q.options.map((o, i) => this.bubbleBtn(x0 + i * (bw + gap), 332, bw, bw, { idx: i, ph: this.rng.next() * 6,
      customDraw: (c, u) => {
        const bob = Math.sin(this.t * 2 + u.ph) * 9; c.translate(u.shake ? Math.sin(u.shake * 40) * 10 * u.shake : 0, bob);
        const col = u.st === 'right' ? PAL.Green : u.st === 'wrong' ? PAL.Red : ['#e3eefb', '#a9c3de'], R = u.w / 2;
        c.fillStyle = col[1]; c.beginPath(); c.arc(R, R + 8, R, 0, 7); c.fill(); c.fillStyle = col[0]; c.beginPath(); c.arc(R, R, R, 0, 7); c.fill();
        c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(R * 0.7, R * 0.42, R * 0.4, R * 0.18, -0.5, 0, 7); c.fill();
        text(c, o.label, R, R + 6, { size: o.label.length > 1 ? 84 : 110, color: u.st === 'idle' ? INK : '#fff' });
      },
      onTap: async u => { if (this.busy || u.st === 'wrong') return; if (u.idx === q.answer) { u.st = 'right'; await this.say(['gpc:' + g.id]); this.right(u, 300); } else { this.wrong(u); this.say(['gpc:' + g.id]); } } }));
    this.answerBtn = () => this.bubbles[q.answer];
    this.speakBtn = new Btn({ x: BOARD.cx - 65, y: 156, w: 130, h: 130, shadow: false, customDraw: (c,u) => {
      friend(c,0,65,65+Math.sin(this.t*3)*4+u.press*4,124);
      speaker(c,104,103,23,false,this.t);
    }, onTap: () => this.say(['gpc:' + g.id]) });
    this.ui = [this.speakBtn, ...this.bubbles]; this.drawGame = c => { this.drawMon(c, 168, 412, 212); text(c, 'おとを きいて、タップ！', BOARD.cx, 128, { size: 28, color: INK, font: JP, weight: '900' }); };
    setTimeout(() => !this.dead && this.say(['gpc:' + g.id]), 350);
  }

  // ---------------------------------------------------------------- Sound Ladder: tap each sound in order to climb; the bear is freed with the whole word
  setup_ladder() {
    const { C } = this.P, w = this.pick(this.P.words, x => x.id), tiles = w.g.map(g => ({ id: g, label: lab(C.gpcs[g]) }));
    this.k = 0; this.climb = 0; const n = tiles.length, gap = 16, tw = Math.min(190, (880 - gap * (n - 1)) / n), x0 = BOARD.cx - (n * tw + (n - 1) * gap) / 2;
    this.btns = tiles.map((t, i) => this.bubbleBtn(x0 + i * (tw + gap), 364, tw, 156, { idx: i, customDraw: this.tileDraw(t.label, 100, { fill: u => (u.idx < this.k ? '#ffe9a0' : u.st === 'wrong' ? '#ffb3a8' : '#fff') }),
      onTap: async u => {
        if (this.busy) return;
        if (u.idx !== this.k) { this.wrong(u); this.app.audio.sfx('bad'); return; }
        this.busy = true; this.k++; this.eng.tween(this, { climb: this.k / n }, 380, 'out'); await this.say(['gpc:' + tiles[u.idx].id], { gap: 0.05 });
        if (this.dead) return;
        if (this.k >= n) {
          this.mood='happy';await this.say(['w:' + w.id]);
          if(!this.dead)this.right(u,500);
        } else this.busy=false;
      } }));
    this.answerBtn = () => this.btns[this.k];
    this.ui = [new Btn({ x: BOARD.cx - 146, y: 160, w: 116, h: 116, shadow: false, customDraw: c => speaker(c, 58, 58, 50, false, this.t), onTap: () => this.say(['w:' + w.id]) }), ...this.btns];
    this.drawGame = c => {
      // Place the feet on a rung after each sound, including the last one.
      const lx=182,top=183,bot=548;
      const plank=(x,y,w,h,face,edge)=>{
        c.fillStyle=edge;c.beginPath();c.roundRect(x,y+5,w,h,8);c.fill();
        c.fillStyle=face;c.beginPath();c.roundRect(x,y,w,h,8);c.fill();
      };
      for(const x of [lx-79,lx+59])plank(x,top-24,20,bot-top+48,'#b46a39','#803f2d');
      for(let i=0;i<=n;i++){
        const y=bot-(bot-top)*i/n;
        plank(lx-84,y,168,15,i<=this.k?'#ffd480':'#e9a55e','#9a592d');
        for(const d of [-1,1]){
          c.fillStyle='#8c502a';c.beginPath();c.arc(lx+69*d,y+8,4,0,7);c.fill();
        }
      }
      // A leafy treehouse roof, distinct from the Home button.
      plank(lx-66,top-90,132,88,'#ffdca0','#97512c');
      plank(lx-39,top-76,78,73,'#8c4e36','#8c4e36');
      for(let i=-3;i<=3;i++){
        c.fillStyle=i%2?'#008774':'#21ad72';c.beginPath();
        c.ellipse(lx+24*i,top-99+Math.abs(i)*7,20,21,0,0,7);c.fill();
      }
      friend(c,1,lx,bot-51-(bot-top)*this.climb,118);
      picText(c, w.pic, BOARD.cx + 78, 218, 112, 200); text(c, 'おとを じゅんばんに タップ！', BOARD.cx, 128, { size: 28, color: INK, font: JP, weight: '900' });
    };
    setTimeout(() => !this.dead && this.say(['w:' + w.id]), 350);
  }

  // ---------------------------------------------------------------- Dragon Hunt: hear a sound, tap its spelling inside the word
  setup_dragon() {
    const { C } = this.P, cands = this.P.words.filter(w => w.g.length >= 3), w = this.pick(cands, x => x.id);
    const target = this.rng.pick(w.g), n = w.g.length, gap = 16, tw = Math.min(180, (900 - gap * (n - 1)) / n), x0 = BOARD.cx - (n * tw + (n - 1) * gap) / 2;
    const hear = () => this.say(['gpc:' + target]);
    this.btns = w.g.map((g, i) => this.bubbleBtn(x0 + i * (tw + gap), 364, tw, 156, { idx: i, customDraw: this.tileDraw(lab(C.gpcs[g]), 100),
      onTap: async u => { if (this.busy || u.st === 'wrong') return; if (w.g[u.idx] === target) { u.st = 'right'; this.hit = 1; this.eng.tween(this, { hit: 0 }, 500, 'out'); this.right(u, 650); } else { this.wrong(u); hear(); } } }));
    this.hit = 0; this.answerBtn = () => this.btns.find(b => w.g[b.idx] === target);
    this.ui = [new Btn({ x: BOARD.cx - 146, y: 160, w: 116, h: 116, shadow: false, customDraw: c => speaker(c, 58, 58, 50, false, this.t), onTap: hear }), ...this.btns];
    this.drawGame = c => {
      this.drawMon(c, 168, 412, 212); picText(c, w.pic, BOARD.cx + 78, 218, 108, 200);
      const hp = this.n - this.ri, dx = 1206 + Math.sin(this.t * 20) * 14 * this.hit;
      friend(c,2,dx,180,156); progress(c, 1120, 266, 172, 18, hp / this.n, { fill: PAL.Red, track: '#b7d4cf' });
      text(c, 'この おとの もじを タップ！', BOARD.cx, 128, { size: 28, color: INK, font: JP, weight: '900' });
    };
    setTimeout(() => !this.dead && hear(), 350);
  }

  // ---------------------------------------------------------------- Hungry Beast: hear a tricky word, feed the beast the right card
  setup_beast() {
    const list = this.P.tricky, t = this.pick(list, x => x.id);
    const others = this.rng.shuffle(list.filter(x => x.id !== t.id)).slice(0, 2), opts = this.rng.shuffle([t, ...others]);
    const bw = 270, gap = 30, x0 = BOARD.cx - (opts.length * bw + (opts.length - 1) * gap) / 2;
    const hear = () => this.say(['w:' + t.id]);
    this.btns = opts.map((o, i) => this.bubbleBtn(x0 + i * (bw + gap), 358, bw, 168, { idx: i, fx: 0, customDraw: (c, u) => {
        const scale=1-u.fx*.76;
        c.translate(u.w/2,u.h/2);c.scale(scale,scale);c.translate(-u.w/2,-u.h/2);
        this.tileDraw(o.t,84)(c,u);
      },
      onTap: async u => {
        if (this.busy || u.st === 'wrong') return;
        if (o.id === t.id) { this.busy = true; this.mood = 'happy'; this.mouthOpen = 1;
          await this.eng.tween(u, { x: 180-u.w/2, y: 426-u.h/2, fx:1 }, 420, 'inOut');
          if(this.dead)return;
          u.visible = false; this.mouthOpen = 0; this.parts.burst(190, 420, 16); this.right(null, 600); }
        else { this.wrong(u); hear(); }
      } }));
    this.mouthOpen = 0; this.answerBtn = () => this.btns[opts.indexOf(t)];
    this.ui = [new Btn({ x: BOARD.cx - 65, y: 156, w: 130, h: 130, shadow: false, customDraw: c => speaker(c, 65, 65, 56, false, this.t), onTap: hear }), ...this.btns];
    this.drawGame = c => { friend(c,3,180,402+6*Math.sin(this.t*3),238,this.mouthOpen); text(c, 'きこえた ことばを たべさせよう！', BOARD.cx, 128, { size: 28, color: INK, font: JP, weight: '900' }); };
    setTimeout(() => !this.dead && hear(), 350);
  }
}
