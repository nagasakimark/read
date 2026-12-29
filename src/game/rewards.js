// Rewards the child can explain: each lesson has its own sticker, some units open a hat,
// and every book read alone gets a star on the shelf. Nothing is lost by taking a break.
import { W, H, FONT, JP, UIF, text, Btn, Particles, drawUI, view } from './engine.js';
import { panel, cardFace, slab, icon, starShape, INK, INK2 } from './sprites.js';
import { background, title, caption, homeBtn } from './ui.js';
import { drawMonster, hatOf, HAT_LIST, HAT_UNIT, hatsUnlocked } from './monster.js';
import { unitInfo, STAGE_INFO } from './unitinfo.js';

/** One sticker per lesson: a word the child met in that unit. The album is worked out from
 *  finished lessons, so it can never disagree with them. */
export function stickerList(C) {
  if (C.stickers) return C.stickers;
  const used = new Set(), out = [];
  const single = p => p && [...new Intl.Segmenter().segment(p)].length === 1;
  const words = u => C.wordList.filter(w => w.u === u && single(w.pic)).map(w => ({ pic: w.pic, text: w.t, key: 'w:' + w.id, g: w.g }));
  const spare = C.gpcList.flatMap(g => (g.bank || []).map(([t, pic]) => ({ pic, text: t, key: 'b:' + t, g: [] }))).filter(x => single(x.pic));
  const later = C.wordList.filter(w => single(w.pic)).map(w => ({ pic: w.pic, text: w.t, key: 'w:' + w.id, g: w.g, u: w.u }));
  for (const u of C.units) for (const l of u.lessons) {
    const topic = u.vocab?.map(id => C.vocab[id]).filter(v => single(v.pic) && (!l.words || l.words.includes(v.id))).map(v => ({ pic: v.pic, text: v.t, key: 'w:' + v.id, g: [] }));
    const own = (topic || words(u.id)).filter(w => !used.has(w.pic));
    const pick = own.find(w => w.g.some(g => (l.newGpcs || []).includes(g))) || own[0]
      || spare.find(w => !used.has(w.pic)) || later.filter(w => w.u <= u.id).reverse().find(w => !used.has(w.pic)) || later.find(w => !used.has(w.pic));
    used.add(pick.pic);
    out.push({ unit: u.id, lesson: l.id, pic: pick.pic, text: pick.text, key: pick.key });
  }
  return (C.stickers = out);
}
export const stickerOf = (C, lesson) => stickerList(C).find(s => s.lesson === lesson) || null;
export const hasSticker = (state, s) => !!state.units[s.unit]?.lessonsDone?.[s.lesson];

const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Days with at least one finished lesson. The number only goes up, so a break costs nothing. */
export function markDay(state) {
  const today = dayKey(), d = (state.days ??= { last: null, total: 0 });
  if (d.last !== today) { d.last = today; d.total = (d.total || 0) + 1; }
  return d;
}
export const daysPractised = state => state.days?.total || 0;
/** Books the child has read without a narrator and decoded. */
export const booksAlone = (C, state) => C.storyList.filter(b => state.units[b.unit]?.stories?.[b.id]?.decoded);

// ------------------------------------------------------------------ album + wardrobe
const COLS = 12;
export class StickerScene {
  constructor(app, tab = 0) { this.app = app; this.t = 0; this.ui = []; this.tab = tab; }
  enter() {
    const { app } = this, C = app.C, st = app.state;
    const list = stickerList(C);
    this.pages = C.course.stages.map(sg => ({ name: sg.ja, id: sg.id, list: list.filter(s => sg.units.includes(s.unit)) })).filter(p => p.list.length);
    if (st.stickers?.length) this.pages.push({ name: 'まえに もらった シール', old: st.stickers });
    const newest = Math.max(-1, ...list.map((s, i) => hasSticker(st, s) ? i : -1));
    this.page ??= Math.max(0, this.pages.findIndex(p => p.list?.includes(list[newest])));
    this.build();
  }
  resize() { this.build(); }
  build() {
    const { app } = this, st = app.state;
    const home = homeBtn(() => app.goHome());
    const tabs = ['シール', 'ぼうし', ...(st.graduated ? ['そつぎょう'] : [])];
    this.ui = [home, ...tabs.map((ja, i) => new Btn({ x: 683 - tabs.length * 110 + i * 220 + 10, y: 14 - Math.round(view.top * .5), w: 200, h: 62, label: ja, size: 26, font: JP,
      color: this.tab === i ? '#ff9f4a' : '#42b4f5', onTap: () => { if (i === 2) return app.eng.go(new GraduationScene(app)); this.tab = i; this.hint = null; this.build(); } }))];
    if (this.tab === 1) {
      const n = hatsUnlocked(st);
      HAT_LIST.forEach((h, i) => {
        const x = 330 + (i % 5) * 198, y = 110 + Math.floor(i / 5) * 226, open = i <= n;
        this.ui.push(new Btn({ x, y, w: 180, h: 210, shadow: false, customDraw: (c, u) => {
          const on = hatOf(st) === h, off = cardFace(c, 0, 0, u.w, u.h, on ? 'right' : 'idle', u.press, false);
          if (open) drawMonster(c, u.w / 2, off + 106, 110, { color: app.colorHex, hat: h, t: this.t + i, mood: on ? 'happy' : 'idle' });
          else { c.globalAlpha = 0.35; drawMonster(c, u.w / 2, off + 106, 110, { color: '#9aa7b4', hat: h, t: 0, blink: false }); c.globalAlpha = 1; icon(c, 'lock', u.w / 2, off + 110, 50, { color: '#7d8b98' }); }
          text(c, open ? (h === 'none' ? 'なし' : on ? 'きてる！' : 'タップ') : `ユニット ${HAT_UNIT[i]}`, u.w / 2, off + u.h - 26, { size: 18, color: open ? INK : INK2, font: JP, weight: '900' });
        }, onTap: () => { if (!open) { this.hint = `ユニット ${HAT_UNIT[i]}が おわったら もらえるよ`; return; } st.hat = h; app.save(); app.audio.sfx('gem'); } }));
      });
      return;
    }
    for (const d of [-1, 1]) if (this.pages[this.page + d])
      this.ui.push(new Btn({ x: d < 0 ? 14 : W - 84, y: 280, w: 70, h: 90, icon: d < 0 ? 'back' : 'fwd', size: 32, color: '#42b4f5', onTap: () => { this.page += d; this.hint = null; this.build(); } }));
    const here = this.pages[this.page].list || [], cols = here.length > 48 ? 12 : here.length > 24 ? 10 : here.length > 10 ? 7 : Math.max(4, here.length), rows = Math.ceil(here.length / cols);
    const cw = Math.min(150, 1120 / cols), ch = Math.min(150, 372 / rows), R = Math.min(cw, ch) * .43, y0 = 156 + (384 - ch * rows) / 2;
    here.forEach((s, i) => {
      const got = hasSticker(st, s), row = Math.floor(i / cols), inRow = Math.min(cols, here.length - row * cols);
      this.ui.push(new Btn({ x: 683 - cw * cols / 2 + (i % cols) * cw + (rows > 1 ? 0 : (cols - inRow) * cw / 2), y: y0 + row * ch, w: cw, h: ch, shadow: false, customDraw: (c, u) => {
        const X = cw / 2, Y = ch / 2 + u.press * 3;
        if (got) { c.save(); c.shadowColor = 'rgba(60,50,20,.28)'; c.shadowBlur = 8; c.shadowOffsetY = 3; c.fillStyle = '#fff'; c.beginPath(); c.arc(X, Y, R, 0, 7); c.fill(); c.restore();
          c.save(); c.translate(X, Y + 2); c.rotate(Math.sin(i * 7) * 0.12); text(c, s.pic, 0, 0, { size: R * 1.2, font: FONT }); c.restore(); }
        else { c.fillStyle = '#f3ecd9'; c.beginPath(); c.arc(X, Y, R * .92, 0, 7); c.fill(); c.lineWidth = 2.5; c.setLineDash([7, 7]); c.strokeStyle = '#cdbb92'; c.stroke(); c.setLineDash([]); c.setLineDash([]);
          starShape(c,X,Y,R*1.25,false);
          if(R>48)text(c,String(i+1),X,Y+2,{size:24,color:'#405d74',font:UIF,weight:'900'}); }
      }, onTap: () => {
        if (got) { this.hint = null; this.word = s; app.audio.play([s.key]); }
        else { this.word = null; this.hint = st.units[s.unit]?.skipped ? `ユニット ${s.unit}は もう わかるね。とばしたよ` : `ユニット ${s.unit}の レッスンで もらえるよ`; }
      } }));
    });
  }
  update(dt) { this.t += dt; }
  draw(c) {
    const { app } = this, st = app.state; background(c, this.t, 'album');
    if (this.tab === 0) {
      const list = stickerList(app.C), pg = this.pages[this.page];
      panel(c, 100, 92, W - 200, 488, { r: 32 });
      text(c, `${list.filter(s => hasSticker(st, s)).length} / ${list.length}`, W - 30, 46 - view.top * .5, { size: 28, color: INK, font: UIF, weight: '900', align: 'right', stroke: { w: 6, c: '#fff' } });
      // Binder loops and paper tabs sit outside the tappable sticker grid.
      for(let i=0;i<9;i++){
        const y=142+i*48;
        c.fillStyle='#dbbb95';c.beginPath();c.arc(121,y,8,0,7);c.fill();
        c.fillStyle='#508096';c.beginPath();c.roundRect(91,y-5,34,10,5);c.fill();
      }
      if(pg.list?.length<=5){
        drawMonster(c,252,391,202,{t:this.t,hat:hatOf(st),mood:'happy'});
        c.save();c.translate(1095,356);c.rotate(.15);
        for(let j=0;j<3;j++)starShape(c,(j-1)*60,j===1?-44:12,j===1?90:64,true);
        c.restore();
      }
      text(c, pg.name, W / 2, 126, { size: 26, color: INK, font: JP, weight: '900' });
      pg.old?.forEach((s, i) => text(c, s, 172 + i % COLS * 93, 198 + Math.floor(i / COLS) * 66, { size: 42, font: FONT }));
      const foot = this.hint || (this.word ? this.word.text : 'レッスン 1つで シール 1まい！ タップすると きけるよ');
      text(c, foot, W / 2, 564, { size: this.word && !this.hint ? 30 : 20, color: INK, font: this.word && !this.hint ? FONT : JP, weight: '900' });
    } else {
      drawMonster(c, 170, 400, 220, { color: app.colorHex, hat: hatOf(st), t: this.t, mood: 'happy' });
      caption(c, this.hint || 'ユニットを すすめると あたらしい ぼうし！', W / 2 + 120, 574, 18);
    }
    drawUI(c, this.ui);
  }
}

// ------------------------------------------------------------------ unit / stage complete
export class CelebrateScene {
  constructor(app, { unit, stage, stickers, hat, graduate }) { Object.assign(this, { app, unit, stage, stickers, hat, graduate }); this.t = 0; this.parts = new Particles(); this.ui = []; }
  enter() {
    const { app } = this; this.items = this.stickers.map((s, i) => ({ s, x: W / 2 + (i - (this.stickers.length - 1) / 2) * (this.stickers.length > 4 ? 84 : 116), y: -100, r: 0 }));
    app.audio.sfx('win');
    this.items.forEach((o, i) => app.eng.tween(o, { y: 400 }, 700, 'back', 600 + i * 150).then(() => { app.audio.sfx('gem'); this.parts.burst(o.x, o.y, 16); }));
    this.ui = [new Btn({ x: W - 330, y: 478, w: 300, h: 96, label: 'つぎへ', icon: 'fwd', size: 34, font: JP, color: '#58c46a', onTap: () => this.graduate ? app.eng.go(new GraduationScene(app)) : app.goHome() })];
    this.burstT = 0;
  }
  update(dt) {
    this.t += dt; this.parts.update(dt); this.burstT -= dt;
    if (this.burstT <= 0 && this.t < 6) { this.burstT = 0.45; this.parts.burst(120 + Math.random() * (W - 240), 60 + Math.random() * 200, 22); }
  }
  draw(c) {
    const { app } = this, ui = unitInfo(this.unit);
    background(c, this.t, 'album');
    // sun rays
    c.save(); c.translate(W / 2, 250); c.rotate(this.t * 0.25); c.fillStyle = 'rgba(255,230,140,.35)';
    for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(-60, -700); c.lineTo(60, -700); c.closePath(); c.fill(); } c.restore();
    const jump = -Math.abs(Math.sin(this.t * 5)) * 40;
    drawMonster(c, 210, 420 + jump, 250, { color: app.colorHex, hat: hatOf(app.state), t: this.t, mood: 'happy', jump: 0 });
    const big = this.stage != null ? 'ステージ クリア！' : 'ユニット クリア！';
    const sc = Math.min(1, this.t * 3); c.save(); c.translate(W / 2, 92); c.scale(sc, sc);
    text(c, big, 0, 0, { size: 72, color: '#fff', font: JP, weight: '900', stroke: { w: 18, c: '#c9502a' } }); text(c, big, 0, 0, { size: 72, color: '#fff', font: JP, weight: '900' }); c.restore();
    text(c, this.stage != null ? `${STAGE_INFO[this.stage]?.ja || ''}　${STAGE_INFO[this.stage]?.en || ''}` : `${ui.ja}　${ui.en}`, W / 2, 158, { size: 26, color: INK, font: JP, weight: '900', stroke: { w: 8, c: 'rgba(255,255,255,.9)' } });
    if (this.stage != null) { icon(c, 'trophy', W / 2, 262, 120, { color: '#ffc83d', shadow: 6 }); }
    else { [0, 1, 2].forEach(i => starShape(c, W / 2 + (i - 1) * 100, 255 - (i === 1 ? 16 : 0), i === 1 ? 88 : 70, true)); }
    if (this.hat) { panel(c, W - 330, 200, 280, 230, { r: 28 }); drawMonster(c, W - 190, 318, 116, { color: app.colorHex, hat: this.hat, t: this.t, mood: 'happy' });
      text(c, 'あたらしい ぼうし！', W - 190, 408, { size: 22, color: '#b36b00', font: JP, weight: '900' }); }
    text(c, 'この ユニットの シール', W / 2, 330, { size: 26, color: INK, font: JP, weight: '900', stroke: { w: 8, c: 'rgba(255,255,255,.9)' } });
    const r = this.items.length > 4 ? 38 : 52;
    for (const o of this.items) { c.fillStyle = '#fff'; c.beginPath(); c.arc(o.x, o.y, r, 0, 7); c.fill(); c.strokeStyle = '#ffd24a'; c.lineWidth = 6; c.stroke(); text(c, o.s, o.x, o.y + 3, { size: r * 1.15, font: FONT }); }
    drawUI(c, this.ui); this.parts.draw(c);
  }
}

// ------------------------------------------------------------------ the end of the course
export class GraduationScene {
  constructor(app) { this.app = app; this.t = 0; this.parts = new Particles(); this.burstT = 0; }
  enter() {
    const { app } = this, C = app.C, st = app.state;
    this.first = !st.graduated;
    if (this.first) { st.graduated = Date.now(); st.hat = 'grad'; app.save(true); app.audio.sfx('win'); }
    const sounds = C.gpcList.filter(g => !['suffix', 'silent'].includes(g.type) && (st.items['gpc:' + g.id]?.rung || 0) >= 4).length;
    const rows = [['よめる おと', sounds], ['ひとりで よめた ほん', booksAlone(C, st).length], ['れんしゅうした ひ', daysPractised(st)]];
    this.rows = rows.filter(r => r[1] > 0);
    this.ui = [
      new Btn({ x: 470, y: 484, w: 330, h: 88, label: 'ほんだなへ', icon: 'book', size: 32, font: JP, color: '#ec8050', onTap: () => app.openLibrary() }),
      new Btn({ x: 830, y: 484, w: 290, h: 88, label: 'ホームへ', icon: 'home', size: 32, font: JP, color: '#58c46a', onTap: () => app.goHome() })];
  }
  update(dt) { this.t += dt; this.parts.update(dt); this.burstT -= dt; if (this.first && this.burstT <= 0 && this.t < 8) { this.burstT = 0.5; this.parts.burst(120 + Math.random() * (W - 240), 60 + Math.random() * 160, 22); } }
  draw(c) {
    background(c, this.t, 'album');
    drawMonster(c, 210, 400, 270, { color: this.app.colorHex, hat: 'grad', t: this.t, mood: 'happy' });
    panel(c, 400, 40, 790, 420, { r: 36 });
    text(c, 'そつぎょう おめでとう！', 795, 104, { size: 52, color: '#c2541c', font: JP, weight: '900' });
    text(c, 'You can read English!', 795, 160, { size: 28, color: INK2, font: UIF, weight: '800' });
    this.rows.forEach(([ja, n], i) => {
      const y = 226 + i * 58;
      text(c, ja, 760, y, { size: 28, color: INK, font: JP, weight: '900', align: 'right' });
      text(c, String(n), 800, y, { size: 44, color: '#176073', font: UIF, weight: '900', align: 'left' });
    });
    text(c, 'これからは すきな ほんを、すきな ときに よもう！', 795, 420, { size: 24, color: INK, font: JP, weight: '900' });
    drawUI(c, this.ui); this.parts.draw(c);
  }
}
