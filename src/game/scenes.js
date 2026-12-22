import {pose, illustration} from './paint.js';
import {town,marker,stops} from './town.js';
import {Outing} from './outing.js';
import {pool,available} from '../learn/outings.js';
import {gameCap} from './minigames.js';
import { W, H, FONT, JP, UIF, text, rr, shade, Btn, Particles, drawUI, star } from './engine.js';
import { background, speaker, title, caption } from './ui.js';
import { drawMonster, hatFor, hatOf } from './monster.js';
import { toCode, fromCode } from './store.js';
import { LessonScene } from './lesson.js';
import { GamesScene } from './minigames.js';
import { IntroScene } from './intro.js';
import { panel, starRow, starShape, cardFace, slab, icon, PAL, INK, INK2 } from './sprites.js';
import * as M from '../learn/mastery.js';
import { practiceSpec, checkpointSpec } from '../learn/lessonplan.js';
import { unitInfo, needLine, STAGE_INFO, drawExample } from './unitinfo.js';
import { StickerScene, booksAlone, daysPractised } from './rewards.js';

import { gLabel } from './unitinfo.js';
export { gLabel };
const passedCount = st => Object.values(st.units).filter(u => u.passed && !u.skipped).length;

// ------------------------------------------------------------------ tap to start (also unlocks audio)
export class BootScene {
  constructor(app) { this.app = app; this.t = 0; this.ui = []; }
  enter() {
    this.go = false;
    this.start = new Btn({ x: 168, y: 387, w: 432, h: 86, label: 'はじめる！  Start', icon: 'play', size: 38, font: JP, color: '#5bd16f', onTap: async () => {
      if (this.go) return; this.go = true; this.app.audio.unlock(); this.app.audio.sfx('win'); try { await this.app.start(); }
      catch (error) { console.error(error); this.go = false; this.retry = true; }
    } });
    this.ui = [new Btn({ x: 0, y: 0, w: W, h: H, customDraw: () => {}, onTap: () => this.start.onTap() }), this.start];
  }
  update(dt) { this.t += dt; }
  draw(c) {
    background(c,this.t,'day');
    c.fillStyle='#ffda89';c.beginPath();c.arc(1015,282,222,0,7);c.fill();
    c.fillStyle='#759e8544';c.beginPath();c.ellipse(1008,524,193,18,0,0,7);c.fill();
    pose(c,'guide',3,5,1010,293+2*Math.sin(this.t*2),508);
    for(const [x,y,r] of [[804,122,42],[765,175,21],[1248,351,33]])
      starShape(c,x,y,r,true,.18*Math.sin(this.t+x));
    c.save();
    c.shadowColor = '#522c2140'; c.shadowOffsetY = 5; c.shadowBlur = 6;
    for (const [word, y, size, color] of [["Let's Read", 119, 108, '#104e59'], ['English!', 227, 128, '#c94c2c']]) {
      text(c, word, 384, y, { size, font: UIF, weight: '900', color, stroke: { w: 15, c: '#fff7dc' } });
    }
    c.restore();
    text(c, 'えいごの よみかたを たのしく まなぼう', 384, 326,
      {size: 26, font: JP, weight: '900', color: '#193f4b', stroke: {w: 8, c: '#fff7df'}});
    this.start.label = this.go ? '…' : this.retry ? 'もういちど  Retry' : 'はじめる！  Start';
    this.start.pop = 1 + Math.sin(this.t * 2.4) * .012;
    this.start.draw(c);
  }
}

// ------------------------------------------------------------------ first time: start at the beginning, or find my level
export const placementSpec = () => ({ id: 'PLACE', unit: 3, kind: 'placement', newGpcs: [], newTricky: [], stories: [] });
export class StartChoiceScene {
  constructor(app) { this.app = app; this.t = 0; this.ui = []; }
  enter() {
    const { app } = this;
    const mk = (x, ja, en, sub, col, art, go) => new Btn({ x, y: 150, w: 440, h: 330, shadow: false, customDraw: (c, u) => {
      const off = cardFace(c, 0, 0, u.w, u.h, 'idle', u.press, false);
      c.fillStyle = col; c.beginPath(); c.arc(u.w / 2, off + 100, 74, 0, 7); c.fill();
      if (art === 'abc') text(c, 'abc', u.w / 2, off + 100, { size: 64, color: '#fff' }); else icon(c, 'book', u.w / 2, off + 100, 78, { color: '#fff' });
      text(c, ja, u.w / 2, off + 212, { size: 36, color: INK, font: JP, weight: '900' });
      text(c, en, u.w / 2, off + 252, { size: 20, color: INK2, font: UIF, weight: '800' });
      text(c, sub, u.w / 2, off + 290, { size: 17, color: INK2, font: JP, weight: '800' });
    }, onTap: go });
    this.ui = [
      mk(190, 'はじめから', 'Start from the beginning', 'えいごの もじは はじめて', '#58c46a', 'abc', () => app.goHome()),
      mk(736, 'すこし よめる', 'I can read some English', 'えを えらんで ぴったりの ところを さがそう', '#42b4f5', 'book', () => app.eng.go(new LessonScene(app, placementSpec()))),
    ];
  }
  update(dt) { this.t += dt; }
  draw(c) {
    background(c, this.t, 'day');
    title(c, 'どこから はじめる？', W / 2, 60, 46); text(c, 'Where do you want to start?', W / 2, 108, { size: 22, color: INK2, font: UIF, weight: '800' });
    text(c,'まよったら「はじめから」を えらんでね。',W/2,536,{size:26,color:INK,font:JP,weight:'900'});
    drawUI(c, this.ui);
  }
}

// ------------------------------------------------------------------ home: the path through the units
/** The child's own shelf. Books open when read or when their unit is finished. A star marks one read alone. */
export class Library {
  constructor(app,page=null){
    this.app=app;
    const st=app.state;
    this.record=s=>st.units[s.unit]?.stories?.[s.id];
    this.books=app.C.storyList.filter(s=>st.settings.unlockAll || st.units[s.unit]?.passed || this.record(s)?.reads?.[1]);
    this.page=page??Math.max(0,Math.ceil(this.books.length/6)-1);      // the newest books first
    this.alone=booksAlone(app.C,st).length;
  }
  enter(){
    const {app,page,books}=this;
    this.ui=[new Btn({x:20,y:16,w:81,h:76,icon:'home',onTap:()=>app.goHome()})];
    books.slice(page*6,page*6+6).forEach((st,i)=>{
      this.ui.push(new Btn({x:116+i%3*389,y:132+Math.floor(i/3)*180,w:356,h:145,
        customDraw:(c,u)=>{
          c.translate(0,u.press*4);
          const cover=['#176073','#9e4132','#20685e','#7c4c69','#8a572c','#37527c'][i];
          slab(c,0,0,356,145,{r:13,face:'#fff5d6',lip:'#553322',depth:5});
          slab(c,0,0,356,134,{r:12,face:cover,lip:'#532e24',depth:4,sheen:false});
          c.fillStyle='#0003';c.fillRect(14,0,5,130);
          c.fillStyle='#ffdf97';for(const y of [16,110])c.fillRect(1,y,15,4);
          c.save();c.beginPath();c.roundRect(30,13,108,105,9);c.clip();
          c.fillStyle='#fff1cd';c.fillRect(30,13,108,105);
          if(!illustration(c,st.id,0,30,13,108,105))picText(c,st.pages[0].pic,84,68,64,98);
          c.restore();
          c.font='bold 27px '+FONT;
          const size=Math.min(27,27*192/c.measureText(st.title).width);
          text(c,st.title,246,53,{size,font:FONT,weight:'700',color:'#fffbea'});
          text(c,'UNIT  '+st.unit,234,93,{size:16,font:UIF,weight:'900',color:'#ffdb98'});
          if(this.record(st)?.decoded)icon(c,'star',318,94,34,{color:'#ffc83d'});
        },onTap:()=>app.eng.go(new BookChoice(app,st,this.page))}));
    });
    for(const d of [-1,1])if(page+d>=0&&(page+d)*6<books.length)
      this.ui.push(new Btn({x:d<0?444:826,y:496,w:96,h:74,icon:d<0?'back':'fwd',onTap:()=>{this.page+=d;this.enter();}}));
  }
  draw(c){
    background(c,0,'day');
    title(c,'ほんだな   •   My books',683,55,42);
    if(this.books.length)text(c,'ひとりで よめた ほん  '+this.alone,W-40,54,{size:20,font:JP,weight:'900',color:INK,align:'right'});
    if(!this.books.length)title(c,'よんだ ほんが ここに ならぶよ！',683,306,36);
    else title(c,(this.page+1)+' / '+Math.ceil(this.books.length/6),683,531,30);
    drawUI(c,this.ui);
  }
}
/** Read it alone or with the narrator. Neither is scored. */
class BookChoice {
  constructor(app,book,page){Object.assign(this,{app,book,page});}
  enter(){
    const {app,book,page}=this, shelf=()=>app.eng.go(new Library(app,page));
    const read=mode=>app.eng.go(new LessonScene(app,{kind:'library',unit:book.unit,story:book.id,mode,back:shelf}));
    this.ui=[new Btn({x:20,y:16,w:81,h:76,icon:'back',onTap:shelf}),
      new Btn({x:640,y:230,w:560,h:110,label:'ひとりで よむ',icon:'book',size:38,font:JP,color:'#42b4f5',onTap:()=>read(1)}),
      new Btn({x:640,y:370,w:560,h:110,label:'いっしょに よむ',icon:'listen',size:38,font:JP,color:'#58c46a',onTap:()=>read(2)})];
  }
  draw(c){
    const {book}=this;
    background(c,0,'day');
    panel(c,190,110,390,410,{r:28,fill:'#fff6e0'});
    c.save();c.beginPath();c.roundRect(215,135,340,300,20);c.clip();
    if(!illustration(c,book.id,0,215,135,340,300))picText(c,book.pages[0].pic,385,285,130,320);
    c.restore();
    text(c,book.title,385,474,{size:Math.min(38,Math.floor(620/book.title.length)),color:INK});
    title(c,'どうやって よむ？',920,160,40);
    drawUI(c,this.ui);
  }
}

export class HomeScene {
  constructor(app) { this.app = app; this.t = 0; this.ui = []; this.parts = new Particles(); this.page = null; }
  enter() {
    const { app } = this, C = app.C, st = app.state;
    this.next = M.nextLesson(C, st) || M.afterCourse(C, st);
    if (app.away > 7 * 24 * 3600e3) this.say('おかえり！ ゆっくり おもいだそう。', 7);
    app.away = 0;
    this.cur = this.next?.unit ?? C.units.length - 1;
    this.stages = C.course?.stages || [{ id: 0, name: '', ja: '', units: C.units.map(u => u.id) }];
    const curStage = this.stages.find(s => s.units.includes(this.cur)) || this.stages[0];
    if (this.page === null) this.page = this.stages.indexOf(curStage);
    this.build();
  }
  build() {
    const { app } = this, C = app.C, st = app.state;
    const stage = this.stages[this.page];
    const n = stage.units.length, gap = Math.min(170, (W - 330) / Math.max(1, n - 1)); this.gap = gap;
    const x0 = W / 2 - (gap * (n - 1)) / 2;
    this.nodes = stage.units.map((id, i) => {
      const au = C.units.find(u => u.id === id), cu = C.course?.units[id];
      return { id, au, cu, x: x0 + i * gap, y: 296 + Math.sin(i * 0.9) * 40 - (i % 2) * 12 };
    });
    // where the child is, and why: the "next up" card explains the next lesson in a child's words
    this.where = null;
    if (this.next) {
      const au = C.units.find(u => u.id === this.next.unit), us = st.units[this.next.unit] || {};
      const doneN = au.lessons.filter(l => us.lessonsDone?.[l.id]).length;
      const l = C.lessons[this.next.lessonId];
      this.where = { unit: au.id, kind: this.next.kind, no: Math.min(doneN + 1, au.lessons.length), total: au.lessons.length, done: doneN, after: !!this.next.after,
        need: this.next.kind === 'practice' && !this.next.after ? needLine(C, M.gateNeeds(C, st, au.id)) : '',
        newGpcs: (l?.newGpcs || []).map(g => C.gpcs[g]).filter(Boolean), unitGpcs: au.newGpcs.map(g => C.gpcs[g]).filter(g => g && !['suffix', 'silent'].includes(g.type)) };
    }
    // overall journey: units passed out of all units
    this.journey = C.units.filter(u => M.isUnitPassed(st, u.id)).length / C.units.length;
    const gl = C.gpcList.filter(g => !['suffix', 'silent'].includes(g.type));
    this.known = gl.filter(g => (st.items['gpc:' + g.id]?.rung || 0) >= M.K.mastered).length; this.knownTotal = gl.length;
    const allDone = !this.next;
    const returning = !!st.bookmark || Object.values(st.units).some(u=>Object.keys(u.lessonsDone||{}).length) || Object.keys(st.items).length > 0;
    const action = allDone ? 'ほんを よむ' : this.next.kind === 'practice' ? 'ふくしゅう' :
      returning ? 'つづける' : 'はじめる';
    const play = new Btn({ x: W / 2 - 190, y: 462, w: 380, h: 100, label: action, icon: allDone ? 'book' : 'play', size: 42, font: JP, color: '#5bd16f', onTap: () => allDone ? app.eng.go(new Library(app)) : this.play() });
    this.play_ = play;
    const stars = new Btn({ x: W - 84, y: 12, w: 70, h: 72, icon: 'star', size: 38, color: '#ffc83d', onTap: () => app.eng.go(new MasteryScene(app)) });
    const gear = new Btn({ x: W - 164, y: 12, w: 70, h: 72, icon: 'gear', size: 36, color: '#8398ad', onTap: () => app.eng.go(new TeacherScene(app)) });
    const help = new Btn({ x: 14, y: 12, w: 70, h: 72, icon: 'help', size: 38, color: '#42b4f5', onTap: () => app.eng.go(new IntroScene(app, () => app.goHome())) });
    const games = new Btn({ x: 22, y: 468, w: 96, h: 90, icon: 'gamepad', size: 42, color: '#a97cf8', onTap: () => app.eng.go(new GamesScene(app)) });
    const album = new Btn({ x: 94, y: 12, w: 70, h: 72, icon: 'sparkle', size: 38, color: '#ff8fd0', onTap: () => app.eng.go(new StickerScene(app)) });
    this.ui = [play, stars, games, help, album, ...(app.teacher ? [gear] : [])];
    const toggle=new Btn({x:186,y:12,w:153,h:72,font:JP,size:23,label:this.course?'まちへ':'コース',color:'#237bb7',onTap:()=>{this.course=!this.course;this.build();}});
    this.ui.push(toggle);
    if(!this.course){
      Object.assign(play,{x:483,y:465,w:400,h:84,size:34});
      Object.assign(games,{x:20,y:463,w:80,h:80});
      this.ui.push(new Btn({x:459,y:110,w:448,h:353,customDraw:()=>{},onTap:play.onTap}));
      this.ui.push(new Btn({x:960,y:12,w:160,h:72,font:JP,size:23,label:'ほんだな',icon:'book',color:'#ec8050',onTap:()=>app.eng.go(new Library(app))}));
      const p=pool(app,gameCap(app));
      this.ui.push(...stops.map(([id,ja,en,x,y])=>{
        const ok=available(p,id);
        return marker(id,ja,en,x,y,ok,()=>{
          if(!ok){this.say(unlockLine(cap=>available(pool(app,cap),id)));return;}
          app.eng.go(new Outing(app,id,p));
        },st.town?.[id]);
      }));
      for(const [id,,,x,y] of stops){
        if(!st.gameGuides?.[id]||!available(p,id))continue;
        this.ui.push(new Btn({x:x-143,y:y-96,w:64,h:64,icon:'help',size:32,color:'#226793',onTap:()=>{
          const game=new Outing(app,id,p);
          game.showGuide=true;
          app.eng.go(game);
        }}));
      }
      return;
    }
    const cp = (C.course?.checkpoints || []).find(c => stage.units.includes(c.after));
    if (cp && (st.settings.unlockAll || M.isUnitPassed(st, cp.after))) {
      const r = st.checkpoints?.[cp.id];
      this.ui.push(new Btn({ x: W - 150, y: 468, w: 128, h: 90, icon: 'trophy', label: r ? r.best + '%' : '', size: r ? 26 : 40, color: r ? '#5bd16f' : '#ff9f4a', onTap: () => app.eng.go(new LessonScene(app, checkpointSpec(cp))) }));
    }
    if (this.page > 0) this.ui.push(new Btn({ x: 16, y: 240, w: 62, h: 100, icon: 'back', size: 30, color: '#42b4f5', onTap: () => { this.page--; this.build(); } }));
    if (this.page < this.stages.length - 1) this.ui.push(new Btn({ x: W - 78, y: 240, w: 62, h: 100, icon: 'fwd', size: 30, color: '#42b4f5', onTap: () => { this.page++; this.build(); } }));
    this.nodes.forEach(nd => this.ui.push(new Btn({ x: nd.x - 54, y: nd.y - 54, w: 108, h: 108, shadow: false, customDraw: () => {}, onTap: () => this.tapNode(nd) })));
  }
  tapNode(n) {
    const { app } = this, st = app.state;
    if (n.au && st.settings.unlockAll) return app.eng.go(new UnitPicker(app, n.id));
    if (n.au && M.isUnitPassed(st, n.id)) return app.eng.go(new LessonScene(app, practiceSpec(n.id)));
    if (n.au && n.id === this.cur) return this.play();
    this.say(`ユニット ${n.id - 1}が おわったら ひらくよ`);
    app.audio.sfx('bad'); this.shake = 1; app.eng.tween(this, { shake: 0 }, 400, 'out');
  }
  say(ja, seconds = 3) { this.notice = { ja, until: this.t + seconds }; }
  drawNotice(c) {
    if (!(this.notice?.until > this.t)) return;
    c.fillStyle = '#154e56'; c.beginPath(); c.roundRect(413, 9, 540, 83, 28); c.fill();
    text(c, this.notice.ja, W / 2, 52, { size: 25, font: JP, weight: '900' });
  }
  play() {
    const { app } = this; if (!this.next) { app.audio.sfx('bad'); return; }
    const spec = this.next.kind === 'practice' ? practiceSpec(this.next.unit) : app.C.lessons[this.next.lessonId];
    app.eng.go(new LessonScene(app, spec));
  }
  update(dt) { this.t += dt; this.parts.update(dt); }
  draw(c) {
    if(!this.course){town(this,c);this.drawNotice(c);return;}
    const { app } = this, st = app.state, stage = this.stages[this.page];
    background(c, this.t, 'day');
    const si = STAGE_INFO[stage.id] || { ja: stage.ja, en: stage.name };
    title(c, `ステージ ${stage.id}  ${si.ja}`, W / 2, 36, 34);
    text(c, si.en, W / 2, 70, { size: 18, color: INK2, font: UIF, weight: '800' });
    this.drawJourney(c, W / 2, 98);
    // the road
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(120,90,50,.28)'; c.lineWidth = 50; c.beginPath(); this.nodes.forEach((n, i) => (i ? c.lineTo(n.x, n.y + 8) : c.moveTo(n.x, n.y + 8))); c.stroke();
    c.strokeStyle = '#f3dcaa'; c.lineWidth = 46; c.beginPath(); this.nodes.forEach((n, i) => (i ? c.lineTo(n.x, n.y) : c.moveTo(n.x, n.y))); c.stroke();
    c.strokeStyle = '#fff6dc'; c.lineWidth = 6; c.setLineDash([1, 20]); c.stroke(); c.setLineDash([]);
    this.nodes.forEach(n => {
      const planned = !n.au, info = unitInfo(n.id);
      const passed = !planned && M.isUnitPassed(st, n.id), open = !planned && (st.settings.unlockAll || M.isUnitOpen(app.C, st, n.id) || n.id === 0), isCur = !planned && n.id === this.cur;
      const r = 46 + (isCur ? Math.sin(this.t * 4) * 2.5 : 0);
      const [face, lip] = planned ? ['#e3e9ee', '#c2ccd5'] : passed ? PAL.Yellow : isCur ? PAL.Green : open ? PAL.Blue : ['#c9d3dc', '#a8b4bf'];
      if (isCur) {
        c.fillStyle = 'rgba(88,209,111,.22)'; c.beginPath(); c.arc(n.x, n.y + 4, r + 18 + Math.sin(this.t * 4) * 3, 0, 7); c.fill();
        // progress ring: lessons finished in this unit
        const w = this.where, f = w && w.total ? w.done / w.total : 0;
        c.lineCap = 'round'; c.lineWidth = 9; c.strokeStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(n.x, n.y + 4, r + 12, 0, 7); c.stroke();
        if (f > 0) { c.strokeStyle = '#ffb92e'; c.beginPath(); c.arc(n.x, n.y + 4, r + 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f); c.stroke(); }
      }
      c.fillStyle = lip; c.beginPath(); c.arc(n.x, n.y + 9, r, 0, 7); c.fill();
      c.fillStyle = face; c.beginPath(); c.arc(n.x, n.y, r, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(n.x - 6, n.y - r * 0.55, r * 0.6, r * 0.22, 0, 0, 7); c.fill();
      const ink = passed ? '#7a5200' : isCur || open ? '#fff' : '#7d8b98', hot = passed ? '#d2571e' : isCur ? '#fff36b' : open ? '#ffe36b' : '#7d8b98';
      if (planned) text(c, 'soon', n.x, n.y, { size: 18, color: '#8a9aa7', font: UIF, weight: '800' });
      else if (!open && !passed) icon(c, 'lock', n.x, n.y, 38, { color: '#fff', color2: '#a8b4bf' });
      else if (n.id === 0) icon(c, 'listen', n.x, n.y, 46, { color: ink });
      else if (info.ex) drawExample(c, info, n.x, n.y + 2, 34, 78, hot, ink, FONT);
      else icon(c, 'book', n.x, n.y, 44, { color: ink });
      if (passed) { c.fillStyle = '#35b454'; c.beginPath(); c.arc(n.x + 36, n.y - 36, 17, 0, 7); c.fill(); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke(); icon(c, 'check', n.x + 36, n.y - 36, 17, { color: '#fff' }); }
      // friendly name under the node
      let fs = 17; c.font = `900 ${fs}px ${JP}`; const nm = info.ja; while (fs > 11 && c.measureText(nm).width > this.gap - 14) { fs--; c.font = `900 ${fs}px ${JP}`; }
      text(c, nm, n.x, n.y + 74, { size: fs, color: open || passed ? INK : '#7d8b98', font: JP, weight: '900', stroke: { w: 6, c: 'rgba(255,255,255,.92)' } });
      if (isCur) text(c, info.en, n.x, n.y + 96, { size: 14, color: INK2, font: UIF, weight: '800', stroke: { w: 5, c: 'rgba(255,255,255,.9)' } });
    });
    const cn = this.nodes.find(n => n.id === this.cur && n.au);
    if (cn) drawMonster(c, cn.x, cn.y - 104 + (this.shake ? Math.sin(this.t * 60) * 6 * this.shake : 0), 112, { color: app.colorHex, mood: 'happy', t: this.t, hat: hatOf(st) });
    if (st.settings.unlockAll) chip(c, W / 2, 432, '🔓 先生モード  Teacher mode — tap a unit');
    else this.drawNextCard(c, 134, 458);
    this.drawKnown(c, W / 2 + 206, 458);
    for (const [x, y, ja] of [[49, 98, 'ヘルプ'], [129, 98, 'シール'], ...(app.teacher ? [[W - 129, 108, 'せんせい']] : []), [W - 49, 108, 'きろく'], [70, 578, 'ゲーム']]) caption(c, ja, x, y, 14);
    const days = daysPractised(st);
    if (days) { const rx = app.teacher ? W - 176 : W - 96, lbl = `れんしゅう ${days}にち`; c.font = `900 18px ${JP}`; const w = c.measureText(lbl).width + 58;
      c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.roundRect(rx - w, 28, w, 40, 20); c.fill();
      icon(c, 'bolt', rx - w + 22, 48, 26, { color: '#ff9f1c' }); text(c, lbl, rx - w + 40, 49, { size: 18, color: INK, font: JP, weight: '900', align: 'left' }); }
    if (this.ui.some(u => u.icon === 'trophy')) caption(c, 'チェック', W - 86, 578, 14);
    drawUI(c, this.ui);
    this.parts.draw(c);
    this.drawNotice(c);
  }
  /** The whole course as a strip of stages: filled = done, the current one partly filled, a flag at the end. */
  drawJourney(c, cx, y) {
    const { app } = this, C = app.C, st = app.state, stages = this.stages, w = 420, gap = 6;
    const segW = (w - gap * (stages.length - 1)) / stages.length; let x = cx - w / 2;
    stages.forEach((sg, i) => {
      const us = sg.units.filter(u => C.unitById[u]); const f = us.length ? us.filter(u => M.isUnitPassed(st, u)).length / us.length : 0;
      c.fillStyle = 'rgba(38,56,75,.14)'; c.beginPath(); c.roundRect(x, y - 7, segW, 14, 7); c.fill();
      if (f > 0) { c.fillStyle = f >= 1 ? '#ffb92e' : '#58c46a'; c.beginPath(); c.roundRect(x, y - 7, Math.max(14, segW * f), 14, 7); c.fill(); }
      if (i === this.page) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.roundRect(x - 2, y - 9, segW + 4, 18, 9); c.stroke(); }
      x += segW + gap;
    });
    icon(c, 'flag', cx + w / 2 + 22, y - 4, 30, { color: '#ff5a5a', shadow: 2 });
    text(c, 'よむ たび', cx - w / 2 - 14, y, { size: 15, color: INK2, font: JP, weight: '900', align: 'right' });
  }
  /** "Next up": what the next lesson is and why (new sounds / review / story / practice to unlock). */
  drawNextCard(c, x, y) {
    const w = this.where; if (!w) return; const C = this.app.C;
    const cw = 326, ch = 108; panel(c, x, y, cw, ch, { r: 26 });
    const kindTxt = { teach: ['あたらしい おと', 'New sounds'], consolidate: ['ふくしゅう', 'Review'], story: ['おはなし', 'Story time'], oral: ['おとあそび', 'Sound games'], practice: w.after ? ['ふくしゅう', 'Review'] : ['もうすこし！', 'Practice to unlock'] }[w.kind] || ['レッスン', 'Lesson'];
    c.fillStyle = '#ff9f4a'; c.beginPath(); c.roundRect(x + 14, y + 13, 46, 26, 13); c.fill(); text(c, 'つぎ', x + 37, y + 27, { size: 16, color: '#fff', font: JP, weight: '900' });
    text(c, kindTxt[0], x + 70, y + 27, { size: 22, color: INK, font: JP, weight: '900', align: 'left' });
    c.font = `900 22px ${JP}`; const kw = c.measureText(kindTxt[0]).width; c.font = `800 14px ${UIF}`;
    if (70 + kw + 14 + c.measureText(kindTxt[1]).width < cw - 16) text(c, kindTxt[1], x + cw - 16, y + 28, { size: 14, color: INK2, font: UIF, weight: '800', align: 'right' });
    const cy = y + 72;
    if (w.after) icon(c, 'replay', x + 40, cy, 40, { color: '#42b4f5' });
    else if (w.kind === 'practice') {
      // one tile per sound in this unit: gold = secure; that is what unlocks the next unit
      const tiles = w.unitGpcs.slice(0, 8), tw = Math.min(40, (cw - 30) / tiles.length - 6);
      tiles.forEach((g, i) => { const got = (this.app.state.items['gpc:' + g.id]?.rung || 0) >= M.K.mastered, tx = x + 16 + i * (tw + 6);
        slab(c, tx, cy - 20, tw, 40, { r: 10, face: got ? '#ffd24a' : '#eef3f8', lip: got ? '#e8a915' : '#c9d4df', depth: 4 });
        text(c, gLabel(g), tx + tw / 2, cy - 2, { size: gLabel(g).length > 2 ? 14 : 20, color: got ? '#7a5200' : INK2 }); });
    } else if (w.kind === 'teach' && w.newGpcs.length) {
      w.newGpcs.forEach((g, i) => { const tx = x + 16 + i * 66; slab(c, tx, cy - 22, 58, 44, { r: 12, face: '#fff1d6', lip: '#f5c46b', depth: 4 });
        text(c, gLabel(g), tx + 29, cy - 2, { size: gLabel(g).length > 2 ? 20 : 28, color: '#ff5a3c' }); });
    } else icon(c, w.kind === 'story' ? 'book' : w.kind === 'oral' ? 'listen' : 'replay', x + 40, cy, 40, { color: '#42b4f5' });
    if (w.kind === 'practice') { if (w.need) chip(c, W / 2, 432, w.need); }
    // lesson dots: where in the unit we are
    else if (w.total) { const dx = x + cw - 18 - (w.total - 1) * 18;
      for (let i = 0; i < w.total; i++) { c.fillStyle = i < w.done ? '#58c46a' : i === w.done && w.kind !== 'practice' ? '#ffb92e' : 'rgba(38,56,75,.16)'; c.beginPath(); c.arc(dx + i * 18, cy, i === w.done && w.kind !== 'practice' ? 7 : 6, 0, 7); c.fill(); } }
  }
  /** Sounds the child can read (secure), out of all of them. */
  drawKnown(c, x, y) {
    const cw = 290, ch = 108; panel(c, x, y, cw, ch, { r: 26 });
    icon(c, 'star', x + 44, y + 54, 50, { color: '#ffc83d' });
    text(c, 'よめる おと', x + 84, y + 30, { size: 18, color: INK2, font: JP, weight: '900', align: 'left' });
    text(c, `${this.known}`, x + 84, y + 66, { size: 40, color: INK, font: UIF, weight: '900', align: 'left' });
    c.font = `900 40px ${UIF}`; const nw = c.measureText(String(this.known)).width;
    text(c, `/ ${this.knownTotal}`, x + 90 + nw, y + 72, { size: 20, color: INK2, font: UIF, weight: '800', align: 'left' });
    const bx = x + 84, bw = cw - 104; c.fillStyle = 'rgba(38,56,75,.12)'; c.beginPath(); c.roundRect(bx, y + 88, bw, 10, 5); c.fill();
    c.fillStyle = '#ffc83d'; c.beginPath(); c.roundRect(bx, y + 88, Math.max(10, bw * this.known / this.knownTotal), 10, 5); c.fill();
  }
}
/** Which unit opens a game, found by asking the same check the button uses. */
function unlockLine(ready) {
  for (let u = 1; u <= 38; u++) if (ready(u)) return `ユニット ${u}が おわったら あそべるよ`;
  return 'レッスンを すすめると ひらくよ';
}
function chip(c, x, y, str) {
  c.font = `900 22px ${JP}`; const w = c.measureText(str).width + 44;
  c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.roundRect(x - w / 2, y - 21, w, 42, 21); c.fill();
  c.fillStyle = 'rgba(0,0,0,.07)'; c.beginPath(); c.roundRect(x - w / 2, y + 17, w, 4, 2); c.fill();
  text(c, str, x, y + 1, { size: 22, color: INK, font: JP, weight: '900' });
}

// ------------------------------------------------------------------ mastery map: collectible sound gems
export class MasteryScene {
  constructor(app) { this.app = app; this.t = 0; this.ui = []; }
  enter() {
    const { app } = this, C = app.C, st = app.state;
    const back = new Btn({ x: 14, y: 12, w: 68, h: 56, icon: 'home', size: 30, color: '#e6ebf1', onTap: () => app.goHome() });
    this.ui = [back];
    const gl = C.gpcList.filter(g => !['suffix', 'silent'].includes(g.type));
    this.got = gl.filter(g => (st.items['gpc:' + g.id]?.rung || 0) >= M.K.mastered).length; this.total = gl.length;
    gl.forEach((g, i) => {
      const col = i % 16, row = Math.floor(i / 16), x = 28 + col * 82, y = 84 + row * 62;
      this.ui.push(new Btn({ x, y, w: 76, h: 58, shadow: false, customDraw: (c, u) => {
        const it = st.items['gpc:' + g.id], r = it?.rung || 0, got = r >= M.K.mastered, seen = !!it?.a.length;
        const off = slab(c, 0, 0, u.w, u.h, { r: 20, face: got ? '#7be0ad' : seen ? '#f2f7fb' : '#aab6d6', lip: got ? '#38b27a' : seen ? '#c3cfdc' : '#8793b8', depth: 6, press: u.press });
        text(c, seen || got ? gLabel(g) : '?', u.w / 2, off + 22, { size: !(seen || got) ? 32 : gLabel(g).length > 1 ? 26 : 32, color: got ? '#0f5a38' : seen ? INK : '#fff' });
        for (let k = 0; k < 6; k++) { c.fillStyle = k < r ? '#ffb400' : 'rgba(0,0,0,.14)'; c.beginPath(); c.arc(u.w / 2 - 25 + k * 10, off + 43, 3.6, 0, 7); c.fill(); }
      }, onTap: () => { if (st.items['gpc:' + g.id]) app.audio.play(['gpc:' + g.id]); } }));
    });
    const ty0 = 84 + Math.ceil(gl.length / 16) * 62 + 14;
    C.trickyList.forEach((t, i) => this.ui.push(new Btn({ x: 28 + (i % 17) * 78, y: ty0 + Math.floor(i / 17) * 52, w: 72, h: 46, shadow: false, customDraw: (c, u) => {
      const it = st.items['tr:' + t.id], r = it?.rung || 0, got = r >= M.K.mastered;
      const off = slab(c, 0, 0, u.w, u.h, { r: 14, face: got ? '#ffc3d0' : it ? '#fff' : '#aab6d6', lip: got ? '#e8869c' : it ? '#c3cfdc' : '#8793b8', depth: 5, press: u.press });
      text(c, it ? t.t : '?', u.w / 2, off + 20, { size: t.t.length > 5 ? 18 : 22, color: got ? '#8a1c36' : it ? INK : '#fff' }); if (got) icon(c, 'heart', u.w - 12, 11, 13, { color: '#ff5a78' });
    }, onTap: () => { if (st.items['tr:' + t.id]) app.audio.play(['w:' + t.id]); } })));
  }
  update(dt) { this.t += dt; }
  draw(c) {
    background(c, this.t, 'night'); title(c, 'ジェム コレクション', W / 2, 40, 38, { color: '#fff', outline: '#3c3a86' });
    text(c, `${this.got} / ${this.total}`, W - 90, 44, { size: 30, color: '#ffd96a', font: UIF, weight: '900' }); icon(c, 'sparkle', W - 156, 44, 32, { color: '#ffd96a' });
    drawUI(c, this.ui);
  }
}

// ------------------------------------------------------------------ teacher / parent view
export class TeacherScene {
  constructor(app) { this.app = app; this.t = 0; this.ui = []; this.msg = ''; this.page = 0; }
  enter() {
    const { app } = this, st = app.state, C = app.C;
    const mk = (x, y, w, label, color, fn) => new Btn({ x, y, w, h: 52, label, size: 20, color, font: UIF, onTap: fn });
    this.ui = [
      new Btn({ x: 14, y: 10, w: 68, h: 56, icon: 'home', size: 28, color: '#e6ebf1', onTap: () => app.goHome() }),
      mk(1000, 70, 170, 'Export code', '#2e9cca', async () => { const code = await toCode(st); try { await navigator.clipboard.writeText(code); this.msg = 'Progress code copied (' + code.length + ' chars). Paste it into a note.'; } catch { prompt('Progress code (copy it):', code); } }),
      mk(1180, 70, 170, 'Import code', '#2e9cca', async () => { const code = prompt('Paste a progress code:'); if (!code) return; try { app.replaceState(await fromCode(code)); this.msg = 'Progress imported.'; } catch { this.msg = 'That code did not work.'; } }),
      mk(1000, 130, 170, 'Save file', '#4aa3e8', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(st)], { type: 'application/json' })); a.download = `lets-read-${app.rec.id}-${new Date().toISOString().slice(0, 10)}.json`; a.click(); }),
      mk(1180, 130, 170, 'Load file', '#4aa3e8', () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json'; i.onchange = async () => { try { const s = JSON.parse(await i.files[0].text()); if (s.v !== 1) throw 0; app.replaceState(s); this.msg = 'File loaded.'; } catch { this.msg = 'Could not read that file.'; } }; i.click(); }),
      mk(1000, 190, 170, st.settings.effects === false ? 'Effects OFF' : 'Effects ON', '#58c46a', u => {
        st.settings.effects=st.settings.effects===false;
        app.audio.effectsOff=!st.settings.effects;
        u.label=app.audio.effectsOff?'Effects OFF':'Effects ON';
        app.save();
      }),
      mk(1180, 190, 170, 'Session: ' + (st.settings.sessionMin || 10) + ' min', '#58c46a', u => { const v = [8, 10, 12, 16, 20]; st.settings.sessionMin = v[(v.indexOf(st.settings.sessionMin || 10) + 1) % v.length]; u.label = 'Session: ' + st.settings.sessionMin + ' min'; app.save(); }),
      mk(1000, 250, 170, 'Skip unit ▶', '#f2b63c', () => { const n = M.nextLesson(C, st); if (n) { M.skipUnit(st, n.unit); app.save(true); this.msg = 'Unit ' + n.unit + ' marked as skipped.'; this.enter(); } }),
      mk(1180, 250, 170, 'Reset progress', '#ec5d57', async () => { if (confirm('Erase all progress on this device?')) { app.replaceState(M.newState({ color: app.rec.id })); this.msg = 'Progress reset.'; } }),
      mk(1000, 310, 170, 'Class mode', '#a478e8', () => app.eng.go(new ClassScene(app))),
      mk(1000, 370, 170, 'More sounds', '#42b4f5', () => { this.gp = ((this.gp || 0) + 1) % Math.ceil(C.gpcList.filter(g => !['suffix', 'silent'].includes(g.type)).length / 36); }),
      mk(1180, 370, 170, st.settings.unlockAll ? 'Unlock all: ON' : 'Unlock all: OFF', '#e8a23a', u => { st.settings.unlockAll = !st.settings.unlockAll; u.label = st.settings.unlockAll ? 'Unlock all: ON' : 'Unlock all: OFF'; app.save(); }),
      mk(1180, 310, 170, 'Record voices', '#a478e8', () => open('tools/recorder.html', '_blank')),
      mk(1000, 430, 170, 'Class report', '#ff9f4a', () => open('report.html', '_blank')),
      mk(1180, 430, 170, 'Placement check', '#ff9f4a', () => app.eng.go(new LessonScene(app, placementSpec()))),
    ];
  }
  update(dt) { this.t += dt; }
  draw(c) {
    const { app } = this, st = app.state, C = app.C;
    const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#eef5fb'); bg.addColorStop(1, '#dfeaf4'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
    text(c, 'Teacher / Parent view · 先生・保護者のかた', 100, 30, { size: 26, color: INK, align: 'left', font: JP, weight: '900' });
    const next = M.nextLesson(C, st);
    const gate = next ? M.gateStatus(C, st, next.unit) : null;
    text(c, next ? `Now: Unit ${next.unit}, lesson ${next.lessonId}` : 'All units complete', 40, 86, { size: 22, color: INK, align: 'left', font: UIF, weight: '900' });
    if (gate && !gate.open) { text(c, 'To pass: ' + gate.reasons.slice(0, 3).join(' · '), 40, 114, { size: 16, color: '#8a5200', align: 'left', weight: '700', font: UIF }); }
    { const cps = C.course?.checkpoints || [], got = st.checkpoints || {}; text(c, 'Check-ups: ' + cps.map(k => k.id.toUpperCase() + ' ' + (got[k.id] ? got[k.id].best + '%' : '–')).join('  ·  '), 100, 62, { size: 16, color: INK2, align: 'left', weight: '700', font: UIF }); }
    // GPC rung table
    const gl = C.gpcList.filter(g => !['suffix', 'silent'].includes(g.type)), PER = 32, pages = Math.ceil(gl.length / PER);
    if (pages > 1) text(c, `Sounds ${(this.gp || 0) + 1}/${pages}`, 780, 62, { size: 17, color: '#4a6275', weight: 'normal' });
    gl.slice((this.gp || 0) * PER, (this.gp || 0) * PER + PER).forEach((g, i) => {
      const col = i % 4, row = Math.floor(i / 4), x = 40 + col * 236, y = 140 + row * 52;
      const it = st.items['gpc:' + g.id], r = it?.rung || 0;
      c.fillStyle = r >= M.K.mastered ? '#c9f0d9' : it ? '#fff' : '#e4ebf1'; c.beginPath(); c.roundRect(x, y, 226, 46, 14); c.fill(); c.lineWidth = 2; c.strokeStyle = r >= M.K.mastered ? '#8fd6ae' : '#d3dde7'; c.stroke();
      text(c, gLabel(g), x + 30, y + 24, { size: gLabel(g).length > 2 ? 22 : 28, color: '#23394b' });
      for (let k = 0; k < 6; k++) { c.fillStyle = k < r ? '#ffb400' : '#d5dee5'; c.beginPath(); c.roundRect(x + 66 + k * 19, y + 15, 15, 16, 5); c.fill(); }
      const acc = it && it.a.length ? Math.round((it.a.reduce((s, a) => s + a.ok, 0) / it.a.length) * 100) : null;
      text(c, acc == null ? '–' : acc + '%', x + 216, y + 24, { size: 16, color: '#4a6275', align: 'right', weight: 'normal' });
    });
    const conf = M.confusionPairs(st, 2).slice(0, 5);
    text(c, 'Frequent mix-ups (teach-first, tried-instead): ' + (conf.length ? conf.map(x => `${x.pair[0]}→${x.pair[1]} ×${x.n}`).join('   ') : 'none yet'), 40, 566, { size: 15, color: INK2, align: 'left', weight: '700', font: UIF });
    text(c, `Player: ${app.rec.id} · sessions ${st.stats.sessions} · minutes ${Math.round(st.stats.secondsPlayed / 60)} · rungs: 1 hear · 2 recall · 3 read/spell · 4 new words (mastered) · 5 fast · 6 kept`, 40, 592 - 12 + 12, { size: 0 });
    text(c, `Sessions ${st.stats.sessions} · ${Math.round(st.stats.secondsPlayed / 60)} min played`, 1000, 456, { size: 18, color: INK2, align: 'left', weight: '600', font: UIF });
    text(c, 'Rungs: 1 hear · 2 recall · 3 read & spell · 4 new words (mastered) · 5 fast · 6 kept', 1000, 486, { size: 15, color: INK2, align: 'left', weight: '600', font: UIF });
    if (this.msg) text(c, this.msg, 1000, 530, { size: 17, color: '#b3401e', align: 'left' });
    drawUI(c, this.ui);
  }
}

// ------------------------------------------------------------------ class mode (projector, teacher-led; no progress is recorded)
export class ClassScene {
  constructor(app) { this.app = app; this.t = 0; this.ui = []; this.unit = 1; this.tab = 'sounds'; this.i = 0; this.hl = -1; this.mouth = null; }
  enter() { this.rebuild(); }
  items() {
    const C = this.app.C, u = C.unitById[this.unit];
    if (this.tab === 'sounds') return u.newGpcs.length ? u.newGpcs.map(g => ({ id: g })) : C.gpcsUpTo(0).map(g => ({ id: g.id }));
    return C.wordsAt(this.unit, { names: false, functionWords: false }).filter(w => w.u === this.unit || w.g.some(g => u.newGpcs.includes(g))).map(w => ({ w }));
  }
  rebuild() {
    const { app } = this, n = this.items().length; this.i = Math.min(this.i, Math.max(0, n - 1));
    const b = (x, y, w, h, label, fn, color = '#42b4f5', ic = '') => new Btn({ x, y, w, h, label, icon: ic, size: 30, color, font: UIF, onTap: fn });
    this.ui = [
      new Btn({ x: 14, y: 12, w: 68, h: 56, icon: 'home', size: 30, color: '#e6ebf1', onTap: () => app.goHome() }),
      b(110, 12, 90, 56, '', () => { this.unit = Math.max(1, this.unit - 1); this.i = 0; this.rebuild(); }, '#42b4f5', 'back'),
      b(310, 12, 90, 56, '', () => { this.unit = Math.min(app.C.units.length - 1, this.unit + 1); this.i = 0; this.rebuild(); }, '#42b4f5', 'fwd'),
      b(450, 12, 190, 56, this.tab === 'sounds' ? 'Sounds' : 'Words', () => { this.tab = this.tab === 'sounds' ? 'words' : 'sounds'; this.i = 0; this.rebuild(); }, '#a97cf8', this.tab === 'sounds' ? 'speaker' : 'book'),
      b(60, 270, 110, 110, '', () => { this.i = (this.i + n - 1) % n; }, '#5bd16f', 'back'),
      b(1196, 270, 110, 110, '', () => { this.i = (this.i + 1) % n; }, '#5bd16f', 'fwd'),
      new Btn({ x: 200, y: 110, w: 966, h: 440, shadow: false, customDraw: () => {}, onTap: () => this.say() }),
    ];
  }
  async say() {
    const { app } = this, it = this.items()[this.i]; if (!it) return; const C = app.C;
    if (it.id) { this.mouth = C.phonemes[C.gpcs[it.id].ph[0]]?.mouth || null; await app.audio.play(['gpc:' + it.id]); this.mouth = null; return; }
    const my = this.run = (this.run || 0) + 1;
    for (let k = 0; k < it.w.g.length; k++) { if (this.run !== my) return; this.hl = k; this.mouth = C.phonemes[C.gpcs[it.w.g[k]].ph[0]]?.mouth || null; await app.audio.play(['gpc:' + it.w.g[k]], { gap: 0.1 }); }
    this.hl = -1; this.mouth = null; await app.audio.play(['w:' + it.w.id]);
  }
  update(dt) { this.t += dt; }
  draw(c) {
    const { app } = this; background(c, this.t, 'night');
    const u = app.C.unitById[this.unit]; text(c, 'Unit ' + this.unit, 255, 42, { size: 32, color: '#fff', font: UIF, weight: '900' }); text(c, 'Class mode · tap the big card', 900, 42, { size: 24, color: '#cfe3f2', font: UIF, weight: '700' });
    const it = this.items()[this.i]; panel(c, 200, 110, 966, 440);
    if (!it) return drawUI(c, this.ui);
    if (it.id) { const g = app.C.gpcs[it.id]; text(c, gLabel(g), 580, 330, { size: gLabel(g).length > 1 ? 300 : 380, color: '#ff5a3c' }); drawMonster(c, 940, 400, 220, { color: app.colorHex, mouth: this.mouth, t: this.t, mood: this.mouth ? 'idle' : 'happy' });
      const b = (g.bank || g.fbank || [])[0]; if (b) text(c, b[1], 940, 200, { size: 90 }); }
    else { const w = it.w; c.font = `bold 190px ${FONT}`; const labels = w.g.map(g => app.C.gpcs[g].g); const ws = labels.map(l => c.measureText(l).width); const tw = ws.reduce((a, b) => a + b, 0); let x = 520 - tw / 2;
      labels.forEach((l, i) => { text(c, l, x + ws[i] / 2, 320, { size: 190, color: this.hl === i ? '#ff5a3c' : '#23394b' }); x += ws[i]; });
      if (w.pic) picText2(c, w.pic, 960, 200); drawMonster(c, 960, 430, 170, { color: app.colorHex, mouth: this.mouth, t: this.t }); }
    text(c, `${this.i + 1} / ${this.items().length}`, 683, 525, { size: 24, color: INK2, font: UIF, weight: '800' });
    drawUI(c, this.ui);
  }
}
import { picText } from './ui.js';
const picText2 = (c, p, x, y) => picText(c, p, x, y, 110);

// ------------------------------------------------------------------ teacher unlock: pick any lesson of a unit
export class UnitPicker {
  constructor(app, uid) { this.app = app; this.uid = uid; this.t = 0; this.ui = []; }
  enter() {
    const { app } = this, C = app.C, au = C.units.find(u => u.id === this.uid), st = app.state, us = st.units[this.uid] || {};
    this.title = `Unit ${this.uid}  ${au?.name || ''}`;
    this.ui = [new Btn({ x: 14, y: 12, w: 68, h: 56, icon: 'home', size: 30, color: '#e6ebf1', onTap: () => app.goHome() })];
    const items = au.lessons.map(l => ({ label: `${l.id}  ${l.kind}`, done: !!us.lessonsDone?.[l.id], go: () => app.eng.go(new LessonScene(app, C.lessons[l.id])) }));
    items.push({ label: 'Practice', done: false, go: () => app.eng.go(new LessonScene(app, practiceSpec(this.uid))) });
    items.forEach((it, i) => {
      const col = i % 4, row = Math.floor(i / 4);
      this.ui.push(new Btn({ x: 190 + col * 250, y: 140 + row * 130, w: 230, h: 104, label: it.label, icon: it.done ? 'check' : '', size: 24, font: UIF, color: it.done ? '#5bd16f' : '#42b4f5', onTap: it.go }));
    });
  }
  update(dt) { this.t += dt; }
  draw(c) { background(c, this.t, 'day'); title(c, this.title, W / 2, 44, 38, { font: UIF }); text(c, 'Teacher mode — pick any lesson (green = done)', W / 2, 92, { size: 22, color: INK2, font: UIF, weight: '800' }); drawUI(c, this.ui); }
}
