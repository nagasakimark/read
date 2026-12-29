import {pose, illustration} from './paint.js';
import {town,marker,stops} from './town.js';
import {Outing} from './outing.js';
import {pool,available} from '../learn/outings.js';
import {gameCap} from './minigames.js';
import { W, H, FONT, JP, UIF, text, rr, shade, Btn, Particles, drawUI, star, view } from './engine.js';
import { TraceScene } from './trace.js';
import { background, speaker, title, caption, navBtn, homeBtn, drawTile } from './ui.js';
import { drawMonster, hatFor, hatOf } from './monster.js';
import { toCode, fromCode } from './store.js';
import { LessonScene } from './lesson.js';
import { GamesScene } from './minigames.js';
import { IntroScene } from './intro.js';
import { panel, starRow, starShape, cardFace, slab, icon, PAL, INK, INK2 } from './sprites.js';
import * as M from '../learn/mastery.js';
import { practiceSpec, checkpointSpec } from '../learn/lessonplan.js';
import { unitInfo, needLine, STAGE_INFO, drawExample } from './unitinfo.js';
import { COVERS } from './storybook.js';
import { StickerScene, booksAlone, daysPractised } from './rewards.js';

import { gLabel } from './unitinfo.js';
export { gLabel };
const passedCount = st => Object.values(st.units).filter(u => u.passed && !u.skipped).length;

// ------------------------------------------------------------------ tap to start (also unlocks audio)
export class BootScene {
  constructor(app) { this.app = app; this.t = 0; this.ui = []; }
  enter() {
    this.go = false;
    this.start = new Btn({ x: 100, y: 420, w: 480, h: 104, label: 'はじめる！', icon: 'play', size: 44, font: JP, color: '#008470', onTap: async () => {
      if (this.go) return; this.go = true; this.app.audio.unlock(); this.app.audio.sfx('win'); try { await this.app.start(); }
      catch (error) { console.error(error); this.go = false; this.retry = true; }
    } });
    this.ui = [new Btn({ x: 0, y: 0, w: W, h: H, customDraw: () => {}, onTap: () => this.start.onTap() }), this.start];
  }
  update(dt) { this.t += dt; }
  draw(c) {
    const t=this.t;
    background(c,t,'title');
    // Light behind the words, shade under Mikan.
    const g=c.createRadialGradient(330,210,40,330,210,560);g.addColorStop(0,'rgba(255,253,240,.62)');g.addColorStop(1,'rgba(255,253,240,0)');
    c.fillStyle=g;c.fillRect(0,-view.top,1000,598+view.top+view.bottom);
    c.fillStyle='rgba(30,62,34,.38)';c.beginPath();c.ellipse(980,548,205,21,0,0,7);c.fill();
    pose(c,'guide',3,5,980,302 + 4 * Math.sin(t * 2.4),550);
    this.word(c,"Let's Read",344,118,110,['#12616b','#0c4650']);
    this.word(c,'English!',344,244,136,['#e2703a','#b8431f']);
    c.fillStyle='rgba(255,252,243,.94)';c.beginPath();c.roundRect(72,346,544,50,25);c.fill();
    text(c,'えいごの よみかたを たのしく まなぼう',344,372,{size:25,font:JP,weight:'900',color:'#193f4b'});
    this.start.label = this.go ? 'よみこみちゅう…' : this.retry ? 'もういちど' : 'はじめる！';
    this.start.pop = 1 + Math.sin(t * 2.4) * .012;
    this.start.draw(c);
  }
  /** Chunky lettering, each letter set by hand height so the line has some bounce. */
  word(c,str,cx,cy,size,[top,side]){
    c.save();c.font=`900 ${size}px ${UIF}`;c.textBaseline='middle';c.textAlign='left';c.lineJoin='round';
    const lift=[0,-5,3,-3,4,-4,2,-5,3,-2], w=[...str].map(l=>c.measureText(l).width), gap=-size*.012;
    const x0=cx-(w.reduce((a,b)=>a+b,0)+gap*(w.length-1))/2;
    const each=f=>{let x=x0;[...str].forEach((l,i)=>{f(l,x,cy+lift[i%10]*size/120);x+=w[i]+gap;});};
    c.shadowColor='rgba(20,44,52,.35)';c.shadowBlur=4;c.shadowOffsetY=5;c.strokeStyle='#fffdf2';c.lineWidth=size*.2;
    each((l,x,y)=>c.strokeText(l,x,y+4));c.shadowColor='transparent';each((l,x,y)=>c.strokeText(l,x,y));
    c.fillStyle=side;each((l,x,y)=>c.fillText(l,x,y+size*.045));
    c.fillStyle=top;each((l,x,y)=>c.fillText(l,x,y));
    c.restore();
  }
}

// ------------------------------------------------------------------ first time: start at the beginning, or find my level
export const placementSpec = () => ({ id: 'PLACE', unit: 3, kind: 'placement', newGpcs: [], newTricky: [], stories: [] });
export class StartChoiceScene {
  constructor(app) { this.app = app; this.t = 0; this.ui = []; }
  enter() {
    const { app } = this;
    const mk = (x, ja, en, sub, col, kind, go) => new Btn({ x, y: 132, w: 470, h: 380, shadow: false, customDraw: (c, u) => {
      const y = u.press * 4; panel(c, 0, y, u.w, u.h - 6, { r: 32 });
      c.save(); c.beginPath(); c.roundRect(14, y + 14, u.w - 28, 206, 22); c.clip(); c.fillStyle = col; c.fillRect(0, 0, u.w, 240);
      if (kind === 'abc') { drawMonster(c, 122, y + 128, 172, { t: this.t }); ['a', 'b', 'c'].forEach((l, i) => drawTile(c, 224 + i * 74, y + 74 + (i % 2) * 14, 66, 82, l, { size: 50 })); }
      else { drawMonster(c, 128, y + 128, 172, { t: this.t, action: 'read' }); drawTile(c, 244, y + 72, 172, 92, 'read', { size: 58 }); }
      c.restore();
      text(c, ja, u.w / 2, y + 258, { size: 38, color: INK, font: JP, weight: '900' });
      text(c, en, u.w / 2, y + 298, { size: 19, color: INK2, font: UIF, weight: '800' });
      text(c, sub, u.w / 2, y + 334, { size: 19, color: '#3e646a', font: JP, weight: '900' });
    }, onTap: go });
    this.ui = [
      mk(193, 'はじめから', 'Start from the beginning', 'えいごの もじは はじめて', '#dff0ec', 'abc', () => app.goHome()),
      mk(703, 'すこし よめる', 'I can read some English', 'ぴったりの ところを さがそう', '#fdeedd', 'book', () => app.eng.go(new LessonScene(app, placementSpec()))),
    ];
  }
  update(dt) { this.t += dt; }
  draw(c) {
    background(c, this.t, 'garden');
    title(c, 'どこから はじめる？', W / 2, 54, 44); text(c, 'Where do you want to start?', W / 2, 100, { size: 20, color: INK, font: UIF, weight: '800' });
    title(c,'まよったら「はじめから」を えらんでね。',W/2,552,25);
    drawUI(c, this.ui);
  }
}

// ------------------------------------------------------------------ home: the path through the units
const PER=10;
/** The child's own shelf. Books open when read or when their unit is finished. A star marks one read alone. */
export class Library {
  constructor(app,page=null){
    this.app=app;
    const st=app.state;
    this.record=s=>st.units[s.unit]?.stories?.[s.id];
    this.books=app.C.storyList.filter(s=>st.settings.unlockAll || st.units[s.unit]?.passed || this.record(s)?.reads?.[1]).reverse();      // the newest books first
    this.page=page??0;
    this.alone=booksAlone(app.C,st).length;
  }
  resize(){this.enter();}
  enter(){
    const {app,page,books}=this;
    this.ui=[homeBtn(()=>app.goHome())];
    books.slice(page*PER,page*PER+PER).forEach((st,i)=>{
      const w=192,h=176;
      this.ui.push(new Btn({x:125+i%5*231,y:112+Math.floor(i/5)*218,w,h,
        customDraw:(c,u)=>{
          const [face,side]=COVERS[st.topic]||COVERS.default;
          c.translate(0,-u.press*8);
          c.save();c.shadowColor='rgba(40,24,8,.4)';c.shadowBlur=10;c.shadowOffsetX=5;c.shadowOffsetY=4;c.fillStyle='#fffaf0';c.beginPath();c.roundRect(4,4,w,h-4,[4,12,12,4]);c.fill();c.restore();
          c.fillStyle=face;c.beginPath();c.roundRect(0,0,w,h-2,[4,12,12,4]);c.fill();
          c.fillStyle=side;c.beginPath();c.roundRect(0,0,14,h-2,[4,0,0,4]);c.fill();
          c.save();c.beginPath();c.roundRect(26,12,w-38,108,10);c.clip();
          c.fillStyle='#fff6df';c.fillRect(26,12,w-38,108);
          if(!illustration(c,st.id,0,26,12,w-38,108))picText(c,st.pages[0].pic,26+(w-38)/2,67,76,w-56);
          c.restore();
          c.font='bold 23px '+FONT;
          const size=Math.min(23,23*(w-36)/c.measureText(st.title).width);
          text(c,st.title,14+(w-14)/2,146,{size,font:FONT,weight:'700',color:'#fff'});
          if(this.record(st)?.decoded)starShape(c,w-14,16,38,true);
        },onTap:()=>app.eng.go(new BookChoice(app,st,this.page))}));
    });
    for(const d of [-1,1])if(page+d>=0&&(page+d)*PER<books.length)
      this.ui.push(new Btn({x:d<0?18:W-80,y:262,w:62,h:96,icon:d<0?'back':'fwd',color:'#42b4f5',onTap:()=>{this.page+=d;this.enter();}}));
  }
  draw(c){
    background(c,0,'library');
    const y=42-view.top*.5;
    title(c,'ほんだな',683,y,40);
    // the bookcase: back, two planks and a frame
    c.save();c.shadowColor='rgba(28,40,44,.35)';c.shadowBlur=24;c.shadowOffsetY=10;c.fillStyle='#8a5a34';c.beginPath();c.roundRect(92,84,1182,472,20);c.fill();c.restore();
    const back=c.createLinearGradient(0,98,0,540);back.addColorStop(0,'#e7c594');back.addColorStop(1,'#dcb47d');
    c.fillStyle=back;c.fillRect(106,98,1154,444);
    c.fillStyle='rgba(120,76,36,.10)';for(let x=106;x<1260;x+=77)c.fillRect(x,98,3,444);
    for(const py of [286,504]){c.fillStyle='rgba(90,54,22,.22)';c.fillRect(106,py-14,1154,14);c.fillStyle='#b27a49';c.fillRect(100,py,1166,16);c.fillStyle='#7d4f2c';c.fillRect(100,py+16,1166,8);}
    c.fillStyle='rgba(90,54,22,.18)';c.fillRect(106,98,1154,10);
    if(!this.books.length){
      drawMonster(c,683,372,226,{t:0,action:'read',hat:hatOf(this.app.state)});
      title(c,'よんだ ほんが ここに ならぶよ！',683,186,34);
    }else{
      starShape(c,W-355,y,32,true);text(c,'ひとりで よめた　'+this.alone,W-123,y+1,{size:20,font:JP,weight:'900',color:INK,align:'right'});
      const pages=Math.ceil(this.books.length/PER);
      if(pages>1)title(c,(this.page+1)+' / '+pages,683,578+view.bottom*.4,22,{font:UIF});
    }
    drawUI(c,this.ui);
  }
}
/** Read it alone or with the narrator. Neither is scored. */
class BookChoice {
  constructor(app,book,page){Object.assign(this,{app,book,page});}
  enter(){
    const {app,book,page}=this, shelf=()=>app.eng.go(new Library(app,page));
    const read=mode=>app.eng.go(new LessonScene(app,{kind:'library',unit:book.unit,story:book.id,mode,back:shelf}));
    this.ui=[new Btn({x:22,y:10-Math.round(view.top*.5),w:72,h:60,icon:'back',size:32,color:'#226788',onTap:shelf}),
      new Btn({x:640,y:230,w:560,h:110,label:'ひとりで よむ',icon:'book',size:38,font:JP,color:'#42b4f5',onTap:()=>read(1)}),
      new Btn({x:640,y:370,w:560,h:110,label:'いっしょに よむ',icon:'listen',size:38,font:JP,color:'#58c46a',onTap:()=>read(2)})];
  }
  draw(c){
    const {book}=this;
    background(c,0,'library');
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
  resize() { if (this.nodes) this.build(); }
  build() {
    const { app } = this, C = app.C, st = app.state;
    const stage = this.stages[this.page];
    const n = stage.units.length, gap = Math.min(170, (W - 330) / Math.max(1, n - 1)); this.gap = gap;
    const x0 = W / 2 - (gap * (n - 1)) / 2;
    this.nodes = stage.units.map((id, i) => {
      const au = C.units.find(u => u.id === id), cu = C.course?.units[id];
      return { id, au, cu, x: x0 + i * gap, y: (n < 3 ? 330 : 306) + Math.sin(i * 0.9) * 34 - (i % 2) * 12 };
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
    const play = new Btn({ x: W / 2 - 190, y: 460, w: 380, h: 104, label: action, icon: allDone ? 'book' : 'play', size: 42, font: JP, color: '#5bd16f', onTap: () => allDone ? app.eng.go(new Library(app)) : this.play() });
    this.play_ = play;
    const T = 14 - view.top;      // the toolbar sits at the very top of whatever height there is
    const toggle = navBtn(24, T, this.course ? 'home' : 'flag', this.course ? 'ホームへ' : 'コース', '#226788', () => { this.course = !this.course; this.build(); });
    const shelf = navBtn(128, T, 'book', 'ほんだな', '#c9552a', () => app.eng.go(new Library(app)));
    const games = navBtn(232, T, 'gamepad', 'ゲーム', '#73609b', () => app.eng.go(new GamesScene(app)));
    const write = navBtn(336, T, 'pen', 'もじを かく', '#2f7d68', () => app.eng.go(new TraceScene(app)));
    const album = navBtn(W - 324, T, 'sparkle', 'シール', '#c94f7c', () => app.eng.go(new StickerScene(app)));
    const stars = navBtn(W - 220, T, 'star', 'きろく', '#dd9a1c', () => app.eng.go(new MasteryScene(app)));
    const help = navBtn(W - 116, T, 'help', 'ヘルプ', '#226788', () => app.eng.go(new IntroScene(app, () => app.goHome())));
    const gear = navBtn(W - 428, T, 'gear', 'せんせい', '#5f7382', () => app.eng.go(new TeacherScene(app)));
    this.ui = [play, toggle, shelf, games, write, album, stars, help, ...(app.teacher ? [gear] : [])];
    if(!this.course){
      Object.assign(play,{x:482,y:462,w:402,h:88,size:36});
      this.ui.unshift(new Btn({x:463,y:116,w:440,h:340,customDraw:()=>{},onTap:play.onTap}));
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
        this.ui.push(new Btn({x:x+72,y:y-92,w:54,h:54,customDraw(c,u){c.fillStyle='rgba(255,252,243,.94)';c.beginPath();c.arc(27,27+u.press*3,25,0,7);c.fill();icon(c,'help',27,28+u.press*3,28,{color:'#226788',shadow:0});},onTap:()=>{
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
      this.ui.push(new Btn({ x: W - 126, y: 466, w: 104, h: 90, icon: 'trophy', label: r ? r.best + '%' : '', size: r ? 26 : 40, color: r ? '#5bd16f' : '#ff9f4a', onTap: () => app.eng.go(new LessonScene(app, checkpointSpec(cp))) }));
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
    c.fillStyle = '#154e56'; c.beginPath(); c.roundRect(395, 12 - view.top * .5, 576, 80, 28); c.fill();
    text(c, this.notice.ja, W / 2, 53 - view.top * .5, { size: 25, font: JP, weight: '900' });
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
    background(c, this.t, 'course');
    const si = STAGE_INFO[stage.id] || { ja: stage.ja, en: stage.name };
    const T = -view.top * .5;
    title(c, `ステージ ${stage.id}　${si.ja}`, W / 2, 42 + T, 34);
    text(c, si.en, W / 2, 76 + T, { size: 18, color: INK2, font: UIF, weight: '800' });
    this.drawJourney(c, W / 2, 112 + T);
    // the road
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(90,70,40,.34)'; c.lineWidth = 52; c.beginPath(); this.nodes.forEach((n, i) => (i ? c.lineTo(n.x, n.y + 8) : c.moveTo(n.x, n.y + 8))); c.stroke();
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
      else if (info.ic) picText(c, info.ic, n.x, n.y, 52);
      else if (info.ex) drawExample(c, info, n.x, n.y + 2, 34, 78, hot, ink, FONT);
      else icon(c, 'book', n.x, n.y, 44, { color: ink });
      if (passed) { c.fillStyle = '#35b454'; c.beginPath(); c.arc(n.x + 36, n.y - 36, 17, 0, 7); c.fill(); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke(); icon(c, 'check', n.x + 36, n.y - 36, 17, { color: '#fff' }); }
      // friendly name under the node
      let fs = 17; c.font = `900 ${fs}px ${JP}`; const nm = info.ja; while (fs > 11 && c.measureText(nm).width > this.gap - 14) { fs--; c.font = `900 ${fs}px ${JP}`; }
      text(c, nm, n.x, n.y + 74, { size: fs, color: open || passed ? INK : '#546a78', font: JP, weight: '900', stroke: { w: 6, c: 'rgba(255,255,255,.92)' } });
      if (isCur) text(c, info.en, n.x, n.y + 96, { size: 14, color: INK2, font: UIF, weight: '800', stroke: { w: 5, c: 'rgba(255,255,255,.9)' } });
    });
    const cn = this.nodes.find(n => n.id === this.cur && n.au);
    if (cn) drawMonster(c, cn.x, cn.y - 104 + (this.shake ? Math.sin(this.t * 60) * 6 * this.shake : 0), 112, { color: app.colorHex, mood: 'happy', t: this.t, hat: hatOf(st) });
    if (st.settings.unlockAll) chip(c, W / 2, 432, '🔓 先生モード  Teacher mode — tap a unit');
    else this.drawNextCard(c, 133, 458);
    this.drawKnown(c, W / 2 + 214, 458);
    if (this.ui.some(u => u.icon === 'trophy')) caption(c, 'チェック', W - 74, 576, 14);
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
    const kindTxt = w.kind === 'teach' && !w.newGpcs.length ? ['ことばの れんしゅう', 'New words'] : { teach: ['あたらしい おと', 'New sounds'], consolidate: ['ふくしゅう', 'Review'], story: ['おはなし', 'Story time'], oral: ['おとあそび', 'Sound games'], practice: w.after ? ['ふくしゅう', 'Review'] : ['もうすこし！', 'Practice to unlock'], topic: ['あたらしい ことば', 'New words'], topicread: ['ながい おはなし', 'A longer book'] }[w.kind] || ['レッスン', 'Lesson'];
    c.fillStyle = '#ff9f4a'; c.beginPath(); c.roundRect(x + 14, y + 13, 46, 26, 13); c.fill(); text(c, 'つぎ', x + 37, y + 27, { size: 16, color: '#fff', font: JP, weight: '900' });
    text(c, kindTxt[0], x + 70, y + 27, { size: 22, color: INK, font: JP, weight: '900', align: 'left' });
    c.font = `900 22px ${JP}`; const kw = c.measureText(kindTxt[0]).width; c.font = `800 14px ${UIF}`;
    if (70 + kw + 14 + c.measureText(kindTxt[1]).width < cw - 16) text(c, kindTxt[1], x + cw - 16, y + 28, { size: 14, color: INK2, font: UIF, weight: '800', align: 'right' });
    const cy = y + 72;
    if (w.after) icon(c, 'replay', x + 40, cy, 40, { color: '#42b4f5' });
    else if (unitInfo(w.unit).ic) picText(c, w.kind === 'topicread' ? '📖' : unitInfo(w.unit).ic, x + 40, cy, 42);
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
    const cw = 326, ch = 108; panel(c, x, y, cw, ch, { r: 26 });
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
  constructor(app) { this.app = app; this.t = 0; this.ui = []; this.tab = 0; }
  resize() { this.enter(); }
  enter() {
    const { app } = this, C = app.C, st = app.state, T = 14 - Math.round(view.top * .5);
    this.ui = [homeBtn(() => app.goHome()), ...['おと', 'とくべつな ことば'].map((ja, i) => new Btn({ x: i ? 693 : 433, y: T, w: 240, h: 62, label: ja, size: 24, font: JP, color: this.tab === i ? '#ff9f4a' : '#42b4f5', onTap: () => { this.tab = i; this.enter(); } }))];
    const sounds = C.gpcList.filter(g => !['suffix', 'silent'].includes(g.type)).map(g => ({ key: 'gpc:' + g.id, say: 'gpc:' + g.id, label: gLabel(g) }));
    const words = C.trickyList.map(t => ({ key: 'tr:' + t.id, say: 'w:' + t.id, label: t.t }));
    const list = this.tab ? words : sounds, cols = this.tab ? 9 : 16, rows = Math.ceil(list.length / cols);
    const gx = 1246 / cols, gy = 446 / rows, w = gx - 8, h = gy - 8;
    this.got = list.filter(x => (st.items[x.key]?.rung || 0) >= M.K.mastered).length; this.total = list.length;
    list.forEach((x, i) => this.ui.push(new Btn({ x: 60 + (i % cols) * gx + 4, y: 112 + Math.floor(i / cols) * gy + 4, w, h, shadow: false, customDraw: (c, u) => {
      const it = st.items[x.key], r = it?.rung || 0, got = r >= M.K.mastered, seen = !!it;
      if (!seen) { c.fillStyle = '#e9eeea'; c.beginPath(); c.roundRect(0, 0, w, h, 16); c.fill(); text(c,x.label,w/2,h/2,{size:Math.min(this.tab?27:24,(w-10)/Math.max(1,x.label.length)*1.4),color:'#6e8480'}); return; }
      const off = slab(c, 0, 0, w, h, { r: 16, face: got ? '#ffd76a' : '#ffffff', lip: got ? '#dfa31c' : '#b9cfd0', depth: 5, press: u.press, sheen: false, border: got ? null : '#d5e4e3' });
      const size = this.tab ? 34 : x.label.length > 2 ? 24 : 32;
      text(c, x.label, w / 2, off + h * .4, { size, color: got ? '#5e4200' : INK });
      const bw = w * .6; c.fillStyle = got ? 'rgba(94,66,0,.2)' : '#dfe8e6'; c.beginPath(); c.roundRect(w / 2 - bw / 2, off + h * .74, bw, 6, 3); c.fill();
      c.fillStyle = got ? '#8a6200' : '#2c87ad'; c.beginPath(); c.roundRect(w / 2 - bw / 2, off + h * .74, Math.max(6, bw * r / 6), 6, 3); c.fill();
    }, onTap: () => { if (st.items[x.key]) app.audio.play([x.say]); } })));
  }
  update(dt) { this.t += dt; }
  draw(c) {
    background(c, this.t, 'album');
    panel(c, 40, 92, 1286, 486, { r: 32 });
    const y = 45 - view.top * .5;
    starShape(c, W - 190, y, 38, true); title(c, `${this.got} / ${this.total}`, W - 100, y, 28, { font: UIF });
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
      homeBtn(() => app.goHome()),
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
    const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#eef5fb'); bg.addColorStop(1, '#dfeaf4'); c.fillStyle = bg; c.fillRect(0, -view.top, W, H + view.top + view.bottom);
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
    if (this.tab === 'sounds' && !u.vocab) return u.newGpcs.length ? u.newGpcs.map(g => ({ id: g })) : C.gpcsUpTo(0).map(g => ({ id: g.id }));
    if (u.vocab) return u.vocab.map(id => ({ v: C.vocab[id] }));
    return C.wordsAt(this.unit, { names: false, functionWords: false }).filter(w => w.u === this.unit || w.g.some(g => u.newGpcs.includes(g))).map(w => ({ w }));
  }
  rebuild() {
    const { app } = this, n = this.items().length; this.i = Math.min(this.i, Math.max(0, n - 1));
    const b = (x, y, w, h, label, fn, color = '#42b4f5', ic = '') => new Btn({ x, y, w, h, label, icon: ic, size: 30, color, font: UIF, onTap: fn });
    this.ui = [
      homeBtn(() => app.goHome()),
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
    if (it.v) return app.audio.play(['w:' + it.v.id]);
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
    else if (it.v) { const v = it.v; c.font = `bold 170px ${FONT}`; const size = Math.min(170, 170 * 880 / c.measureText(v.t).width);
      if (v.pic) picText2(c, v.pic, 683, 196); text(c, v.t, 683, v.pic ? 340 : 270, { size, color: INK }); text(c, v.ja, 683, v.pic ? 462 : 420, { size: 40, color: INK2, font: JP, weight: '800' }); }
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
    this.ui = [homeBtn(() => app.goHome())];
    const items = au.lessons.map(l => ({ label: `${l.id}  ${l.kind}`, done: !!us.lessonsDone?.[l.id], go: () => app.eng.go(new LessonScene(app, C.lessons[l.id])) }));
    items.push({ label: 'Practice', done: false, go: () => app.eng.go(new LessonScene(app, practiceSpec(this.uid))) });
    items.forEach((it, i) => {
      const col = i % 4, row = Math.floor(i / 4);
      this.ui.push(new Btn({ x: 190 + col * 250, y: 140 + row * 130, w: 230, h: 104, label: it.label, icon: it.done ? 'check' : '', size: 24, font: UIF, color: it.done ? '#5bd16f' : '#42b4f5', onTap: it.go }));
    });
  }
  update(dt) { this.t += dt; }
  draw(c) { background(c, this.t, 'garden'); title(c, this.title, W / 2, 44, 38, { font: UIF }); text(c, 'Teacher mode — pick any lesson (green = done)', W / 2, 92, { size: 22, color: INK2, font: UIF, weight: '800' }); drawUI(c, this.ui); }
}
