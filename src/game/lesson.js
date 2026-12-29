import {correction,buildHint,canGuide,nextExample,storyClue} from './coaching.js';
import {Outing} from './outing.js';
import {pool,available,freshCheck} from '../learn/outings.js';
// The lesson runner: turns a planned lesson (steps) into game activities on the canvas.
// Every interaction is a single tap. Evidence is recorded on the FIRST attempt only; a wrong answer shows the
// right one (informational feedback) and the child taps it to continue.
import { W, H, FONT, JP, UIF, text, rr, shade, Btn, Particles, drawUI, view } from './engine.js';
import { panel, starRow, starShape, cardFace, progress, icon, slab, PAL, INK, INK2 } from './sprites.js';
import { BANK_JA } from './bankja.js';
import {pose,friend} from './paint.js';
import { BOARD, drawBoard, homeBtn, background, flow, tileW, drawTile, speaker, bubble, segmentWord, drawSegments, picText, card, speech } from './ui.js';
import { Tracer, TURNS, traceLetter, traceLine, traceSide, drawTurns } from './trace.js';
import { drawMonster, hatFor, hatOf } from './monster.js';
import { planLesson, stepQuestions, practiceSpec } from '../learn/lessonplan.js';
import * as M from '../learn/mastery.js';
import {LEVELS,confirmBand,lowerBand} from '../learn/placement.js';
import {VISIT,pauseBefore,roomForPlay,resumeVisit,noteStop} from '../learn/visit.js';
import * as Q from '../learn/questions.js';
import { tokenize } from '../learn/curriculum.js';
import { gLabel, unitInfo, needLine } from './unitinfo.js';
import { readStory } from './storybook.js';
import { stickerOf, stickerList, markDay, CelebrateScene } from './rewards.js';
import { hatsUnlocked, HAT_LIST } from './monster.js';


// What the monster says at the top-left of every activity: Japanese first, English underneath.
const INSTR = {
  'listen-pick': ['おとを きいて、おなじ もじを タップ！', 'Listen. Tap the letter for that sound.'],
  'recall-flash': ['この おとが ある えを タップ！', 'Tap the picture with this sound.'],
  'initial-sound': ['はじめの おとが おなじ えは？', 'Which picture starts with this sound?'],
  'same-different': ['ふたつの ことばは おなじ？ ちがう？', 'Do the two words sound the same?'],
  'syllable': ['おとの かたまりは いくつ？', 'How many beats are in the word?'],
  'minimal-pair': ['きいた ことばを タップ！', 'Listen. Tap the word you hear.'],
  'blend-choose': ['おとを つなげて、ことばを えらぼう', 'Blend the sounds. Tap the word.'],
  'read-match': ['ことばを よんで、あう えを タップ！', 'Read the word. Tap its picture.'],
  'pseudo': ['へんな ことば！ きこえた ほうを タップ', 'A silly word! Tap what you hear.'],
  'tricky-choose': ['きいた ことばを タップ！', 'Listen. Tap the word you hear.'],
  'heart-build': ['ことばを ならべよう。♥は とくべつ！', 'Build the word. ♥ letters are tricky!'],
  'spell-tiles': ['きいて、もじを じゅんばんに ならべよう', 'Listen. Tap the letters in order.'],
  'dictation': ['きいて、ぶんを つくろう', 'Listen. Build the sentence.'],
  'word-chain': ['もじを 1つ かえて あたらしい ことばを！', 'Change one letter to make a new word.'],
  'syllable-chop': ['ことばを おとの かたまりに わけよう', 'Where does the word split?'],
  'word-sum': ['パーツを くっつけると？', 'Join the parts. Which word?'],
  'affix-build': ['きいた ことばを パーツで つくろう', 'Build the word from its parts.'],
  meet: ['この おとを きいて おぼえよう！', 'Listen and learn this sound.'],
  storyq: ['おはなしの クイズ！ こたえを タップ', 'Story quiz! Tap the answer.'],
  missing: ['おとが まだ とどいて いないよ', 'This sound is not here yet.'],
  storyline: ['おはなしの ぶんを えらぼう！', 'Tap the right line.'],
  story: ['おはなしを よもう！ わからない ことばは タップ', 'Read the story. Tap a word to hear it.'],
  heart: ['とくべつな ことば。まるごと おぼえよう！', 'A tricky word. Learn it by heart.'],
  syl: ['おとの かたまりを かぞえよう', 'Count the beats in each word.'],
  morph: ['ことばは パーツで できているよ', 'Words are built from parts.'],
  words: ['あたらしい ことばだよ。タップで きけるよ', 'New words. Tap to hear them.'],
  names: ['もじには なまえが あるよ。おとと ちがうよ！', 'Letters have names too.'],
  'vocab-match': ['ことばを よもう。いみは どれかな？', 'Read the word. What does it mean?'],
  'vocab-hear': ['きいた ことばを タップ！', 'Listen. Tap the word you hear.'],
  'vocab-gap': ['にほんごを よんで、あう ことばを いれよう', 'Which word is missing?'],
  reply: ['しつもんを よもう。こたえは どれかな？', 'Read the question. Choose the answer.'],
  'name-pick': ['もじの なまえを きいて タップ！', 'Listen for the letter name.'],
  'case-match': ['おなじ もじは どれかな？', 'Match the big and small letters.'],
};

const faceOfCol = hex => hex;
const COLS = ['#ff8a5c', '#4aa3e8', '#58c46a', '#a478e8', '#f2b63c'];

// Measure both rows together. Equal-width sentence gaps avoid giving away word lengths.
export function buildLayout(q){
  const sentence=q.type==='sentence';
  const top=q.prompt.pic?226:210;
  for(let size=sentence?52:84;size>=14;size-=2){
    const slotH=Math.min(sentence?88:124,Math.max(52,size+(sentence?36:40)));
    const trayItems=q.tray.map(({label},i)=>({label,i,w:Math.max(54,tileW(label,size)),placed:-1,shake:0,st:'idle'}));
    const widest=Math.max(...trayItems.map(t=>t.w));
    const slotItems=q.slots.map((label,i)=>({label,i,w:widest,filled:-1,st:'idle'}));
    const row=slotH+12;
    const slots=flow(slotItems,BOARD.cx,top,930,12,row);
    // The band behind the gaps ends at zone. The tiles are centred in what is left of the board.
    const zone=top+slots+6;
    const height=flow(trayItems,BOARD.cx,0,930,12,row)-12;
    const room=BOARD.y+BOARD.h-zone;
    flow(trayItems,BOARD.cx,zone+Math.max(16,(room-height)/2-4),930,12,row);
    if(height+32<=room || size===14)return {size,slotH,slotItems,trayItems,zone};
  }
}

export class LessonScene {
  constructor(app, spec) {
    this.app = app; this.spec = spec; this.ui = []; this.parts = new Particles(); this.t = 0;
    this.zone = 296; this.mouth = null; this.mood = 'idle'; this.promptDraw = null; this.dead = false; this.speaking = false;
    this.results = []; this.missed = []; this.activeFrom = app.eng?.active || 0; this.stepNo = 0; this.stopped = null; this.overlay = null;
    this.rungsBefore = Object.fromEntries(Object.values(app.state.items).filter(i => i.kind === 'gpc').map(i => [i.id, i.rung]));
    this.unitWasPassed = !!app.state.units[this.spec.unit]?.passed; this.hatsBefore = hatsUnlocked(app.state); this.lessonWasDone = !!app.state.units[this.spec.unit]?.lessonsDone?.[this.spec.id];
  }
  enter() {
    const { app } = this;
    if(this.spec.kind==='library'){
      this.steps=[{type:'story'}];
      this.home=homeBtn(()=>this.leave2());this.zone=null;
      const {story,unit,mode=2}=this.spec;
      readStory(this,app.C.stories[story],mode,f=>{this.stepFrac=f;})
        .then(()=>{
          if(this.dead)return;
          M.recordReread(app.state,unit,story);
          app.save(true);
          this.spec.back?this.spec.back():app.goHome();
        }).catch(e=>{if(!this.dead)console.error(e);});
      return;
    }
    this.steps = globalThis.__forceSteps || planLesson(app.C, app.state, this.spec, app.rng, Date.now());   // test hook
    this.ctx = { used: new Set(), unit: this.spec.unit, now: Date.now() };
    this.home = homeBtn(() => this.leave2());
    app.fetchAudio?.();
    this.run().catch(e => { if (!this.dead) console.error(e); });
  }
  leave() { this.dead = true; this.stopSpeak(); }
  resize() { if (this.home) this.home.y = homeBtn().y; }
  leave2() { this.dead = true; this.stopSpeak(); this.app.save(true); this.app.goHome(); }
  get eng() { return this.app.eng; }
  get fixed() { return [this.home]; }
  update(dt) {
    this.t += dt;
    this.parts.update(dt); this.tracer?.update(dt);
    const help=this.ui?.find(u=>u.label==='わからない' && u.visible!==false);
    if(help){
      if(this.speaking || !help.enabled)help.since=this.t;
      help.since??=this.t;
      help.pop=this.t-help.since>15?1+.035*Math.sin(this.t*4):1;
    }
  }
  pointerDown(x, y, id) { this.tracer?.down(x, y, id); }
  pointerMove(x, y, id) { this.tracer?.move(x, y, id); }
  pointerUp(x, y, id) { this.tracer?.up(id); }
  alive() { if (this.dead) throw new Error('dead'); }

  // ------------------------------------------------------------------ drawing
  draw(c) {
    background(c, this.t, this.tracer ? 'desk' : 'garden');
    if (this.zone !== null && !this.bookDraw) drawBoard(c, this.zone);
    if (!this.done) this.drawBar(c);
    const hat = hatOf(this.app.state);
    drawMonster(c, 168, 412, 212, { color: this.app.colorHex, mouth: this.mouth, mood: this.introFailed ? 'oops' : this.mood, action: this.speaking ? 'speak' : this.bookDraw ? 'read' : this.demo || this.coachReplay ? 'point' : null, t: this.t, hat, jump: this.jump || 0 });
    if (this.introFailed) speech(c,14,78,282,...(this.soundMissing?INSTR.missing:['おとが でないよ。もういちど！','Tap Mikan to try again.']),'bad');
    else if (this.fb && this.fb.until > this.t) speech(c, 14, 78, 282, this.fb.ja, this.fb.en, this.fb.model ? 'neutral' : this.fb.ok ? 'ok' : 'bad');
    else if (this.tracer) speech(c, 14, 78, 282, ...traceLine(this.tracer));
    else if (this.bookTip) speech(c, 14, 78, 282, this.bookTip[0], this.bookTip[1]);
    else if (this.instr && INSTR[this.instr]) speech(c, 14, 78, 282, INSTR[this.instr][0], INSTR[this.instr][1]);
    this.bookDraw?.(c);
    this.promptDraw?.(c);
    this.bookOverlay?.(c);
    drawUI(c, [this.home, ...this.ui]);
    this.drawDemo(c);
    if (this.comboShow && this.t - this.comboShow.at < 1.6) {   // "3 in a row!" banner
      const a = this.t - this.comboShow.at, sc = a < 0.25 ? a / 0.25 * 1.15 : a < 0.4 ? 1.15 - (a - 0.25) : 1, fade = a > 1.2 ? 1 - (a - 1.2) / 0.4 : 1;
      c.save(); c.globalAlpha = Math.max(0, fade); c.translate(BOARD.cx, 66); c.scale(sc * .8, sc * .8); c.rotate(-0.04);
      const lbl = `${this.comboShow.n} れんぞく！`; c.font = `900 40px ${JP}`; const w = c.measureText(lbl).width + 110;
      c.fillStyle = '#e8590c'; c.beginPath(); c.roundRect(-w / 2, -32, w, 70, 35); c.fill(); c.fillStyle = '#ff9f1c'; c.beginPath(); c.roundRect(-w / 2, -38, w, 70, 35); c.fill();
      icon(c, 'bolt', -w / 2 + 44, -3, 46, { color: '#fff36b' }); text(c, lbl, 26, -2, { size: 40, color: '#fff', font: JP, weight: '900' });
      c.restore();
    }
    this.parts.draw(c);
    if (this.overlay) this.overlay(c);
  }
  drawBar(c) {
    const n = this.steps?.length || 1, target = Math.min(1, (this.stepNo + (this.stepFrac || 0)) / n);
    this.barFrac = (this.barFrac ?? 0) + (target - (this.barFrac ?? 0)) * 0.12;
    const y = 28 - view.top * .5;
    progress(c, 108, y, 1236, 24, this.barFrac);
    if (this.stepNo >= n) { /* finished */ }
  }
  guide([ja,en], replay) {
    this.fb={ja,en,until:Infinity,ok:false,model:this.assisted};
    this.coachReplay=replay;
    this.mood='idle';
    if(this.cur?.act && this.app.audio?.manifest?.[`ja:${this.cur.act}_help`])this.cue(this.cur.act,'help').then(()=>{if(this.coachReplay===replay&&!this.dead)replay?.();}).catch(()=>{});
    else replay?.();
  }
  coachButton(repeat) {
    return new Btn({x:45,y:292,w:245,h:235,
      customDraw:c=>{if(this.coachReplay)speaker(c,207,201,30,this.speaking,this.t);},
      onTap:()=>{ if(!this.speaking)(this.coachReplay || repeat)?.(); }});
  }
  /** Mikan's own voice, once a line has been recorded (docs/RECORDING.md). Until then the text stands alone. */
  async cue(id,part='start'){
    const key=`ja:${id}_${part}`;
    if(this.app.audio?.manifest?.[key])await this.speak(key);
  }
  helpButton(q, show){
    if(!canGuide(q,this.spec,this.noRecord))return [];
    const button=new Btn({x:42,y:524,w:252,h:64,label:'わからない',font:JP,size:24,
      icon:'help',color:'#28698a',onTap:()=>{
        if(this.dead || button.visible===false || this.cur!==q || this.speaking || !button.enabled || !show())return;
        button.visible=false;
      }});
    return [button];
  }
  /** The monster reacts out loud: praise on a right answer, a gentle nudge on a wrong one. */
  react(ok) {
    this.coachReplay=null;
    const PRAISE = [['すごい！', 'Great!'], ['いいね！', 'Nice!'], ['せいかい！', 'Correct!'], ['やったね！', 'Yes!'], ['ばっちり！', 'Perfect!']];
    const NUDGE = [['おしい！ もういちど', 'Almost! Try again.'], ['だいじょうぶ！ もういちど', "It's okay. Try again."]];
    const [ja, en] = ok ? PRAISE[(this.praiseN = ((this.praiseN ?? -1) + 1)) % PRAISE.length] : NUDGE[(this.nudgeN = ((this.nudgeN ?? -1) + 1)) % NUDGE.length];
    this.fb = { ja, en, ok, until: this.t + (ok ? 1.3 : 1.8) };
    if (ok) { this.jump = 0; this.eng.tween(this, { jump: -34 }, 150, 'out').then(() => this.eng.tween(this, { jump: 0 }, 420, 'bounce')); }
  }

  // ------------------------------------------------------------------ flow
  async run() {
    const { app } = this;
    if (this.spec.kind === 'placement') return this.placement();
    // Carry on with the saved steps. Practice lessons resume too: their books
    // come last, so starting over each time could keep them out of reach.
    const canResume = !globalThis.__forceSteps && !app.teacher &&
      (!!app.C.lessons[this.spec.id] || this.spec.kind==='practice');
    const saved = canResume ? resumeVisit(app.C,app.state,this.spec) : null;
    if (saved) this.steps = saved.steps;
    const start = saved?.start || 0, plan = JSON.stringify(this.steps);
    this.introduced = new Set(this.steps.slice(0,start).filter(s=>s.type==='meet').map(s=>s.gpc));
    for (let i = start; i < this.steps.length; i++) {
      this.alive(); this.stepNo = i; this.reached = i; this.stepFrac = 0; const step = this.steps[i]; this.instr = step.type === 'meet' ? 'meet' : null;
      if (step.type === 'close' || this.stopped) break;
      if (canResume) {
        const old=app.state.bookmark;
        app.state.bookmark={lesson:this.spec.id,plan,step:i,at:Date.now(),
          ...((saved || i>start) && old?.stopped ? {stopped:old.stopped} : {})};
        app.save();
      }
      this.inStep=false;
      if (this.shouldStop()) break;
      if (canResume && i>start && pauseBefore(app.C,this.steps,i,this.minutes(),this.budget())) { this.stopped='time'; break; }
      this.inStep=true;
      this.ctx.now = Date.now();
      if (step.type === 'meet') { await this.meet(step); await this.trace(step);
        (this.introduced??=new Set()).add(step.gpc); this.instr = null;
        await this.runQuestions(step);
      }
      else if (step.type === 'story') await this.story(step);
      else if (step.type === 'concept') await this.concept(step);
      else {
        if (step.type === 'heart' && step.intro) for (const w of step.words) await this.heartIntro(w);
        if (step.type === 'words' && step.intro) await this.wordsIntro(step.words);
        if (step.type === 'names' && step.intro) await this.namesIntro(step.letters);
        await this.runQuestions(step);
      }
    }
    this.stepFrac = 0; if (!this.stopped) this.stepNo = this.steps.length;   // a paused lesson keeps its place on the bar
    await this.finish();
  }
  /** Minutes of use. A closed lid or a break from the screen does not count. */
  minutes() { return ((this.eng?.active||0)-this.activeFrom)/60000; }
  budget() { return this.app.state.settings.sessionMin || VISIT.minutes; }
  /** Fatigue / session-length stop rule (blueprint). Evidence already recorded; the lesson is simply not marked done. */
  shouldStop() {
    if (this.stopped) return true;
    const last = this.results.slice(-6);
    if (this.spec.kind === 'checkpoint') { if (this.minutes() > 25) this.stopped = 'time'; return !!this.stopped; }
    if (last.length >= 6 && last.filter(r => !r).length >= 4) this.stopped = 'tired';
    else if (this.minutes() > this.budget() + VISIT.overrun) this.stopped = 'time';
    return !!this.stopped;
  }
  sfx(n) { this.app.audio.sfx(n); }
  async speak(keys, opts) {
    const { app } = this; const list = [].concat(keys); this.speaking = true;
    const my = ++this.speakId || (this.speakId = 1);
    for (const [li, k] of list.entries()) {
      this.alive(); this.mouth = k.startsWith('gpc:') ? app.C.phonemes[app.C.gpcs[k.slice(4)]?.ph?.[0]]?.mouth || 'open' : null;
      this.talkIdx = li;
      const status=await app.audio.play([k], opts);
      if(this.speakId!==my)return false;
      this.soundMissing=status==='missing';
      if(status!=='played'){this.speaking=false;this.mouth=null;this.talkIdx=-1;return false;}
    }
    this.mouth = null; this.speaking = false; this.talkIdx = -1;return true;
  }
  stopSpeak() { this.speakId = (this.speakId || 0) + 1; this.app.audio.stop(); this.mouth = null; this.speaking = false; }
  tapWait() { return new Promise(r => { this._tapWait = r; }); }

  // ------------------------------------------------------------------ record
  record(q, res) {
    const { app } = this; if(q.independent || this.placementDemo)return; if (this.noRecord || this.demo || this.assisted) { if (this.noRecord) this.results.push(!!res.ok); return; }
    this.combo = res.ok ? (this.combo || 0) + 1 : 0; if(!res.ok)this.missed.push(q.act);
    if ([3, 5, 8, 12, 16, 20].includes(this.combo)) { this.comboShow = { n: this.combo, at: this.t }; setTimeout(() => this.sfx('gem'), 250); this.parts.burst(BOARD.cx, 90, 30); } Q.applyResult(app.state, app.C, q, res, Date.now(), M.record); this.results.push(!!res.ok); app.save();
  }

  // A tap starts a replay. Only a completed clip unlocks the forward button.
  introduction(key) {
    let heard = !key, attempt = 0;
    this.introFailed = false;
    const replay = async () => {
      if (!key || this.dead) return;
      const id = ++attempt;
      this.introFailed = false;
      this.app.audio.muted = false;
      this.app.audio.unlock();
      const played = await this.speak(key);
      if (this.dead || id !== attempt || this.replayIntro !== replay) return;
      heard ||= played;
      this.introFailed = !heard;
    };
    this.replayIntro = replay;
    return {
      replay, ready: () => heard,
      guide: new Btn({x:42,y:266,w:255,h:300,onTap:replay,enabled:!!key,
        customDraw:(c,u)=>{
          if(key) speaker(c,205,245,31,this.speaking,this.t);
          else text(c,'おとは ないよ',126,280,{size:22,font:JP,color:INK});
        }}),
    };
  }

  // ------------------------------------------------------------------ meet a new sound
  async meet(step) {
    const { app } = this, C = app.C, g = C.gpcs[step.gpc]; this.mood = 'happy';
    const bank = (g.vbank || g.bank || g.fbank || []).slice(0, 3); const pos = g.vbank ? 'inside' : g.bank ? 'initial' : 'final';
    let done = false;
    const intro = this.introduction(g.type==='silent' ? null : 'gpc:'+g.id);
    this.zone = 300;
    const step3 = 246, cx0 = 366;
    const cards = bank.map((b, i) => new Btn({ x: cx0 + i * step3, y: 322, w: 230, h: 238, color: '#fff', shadow: false,
      customDraw: (c, u) => {
        const o = cardFace(c, 0, 0, u.w, u.h, 'idle', u.press);
        picText(c, b[1], u.w / 2, 90 + o, 104, u.w - 40);
        drawSegments(c, segmentWord(b[0], gLabel(g), pos), u.w / 2, 188 + o, 48, '#d8472b', INK, u.w - 28);
      }, onTap: () => intro.ready() ? this.speak('b:' + b[0]) : intro.replay() }));
    const big = new Btn({ x: BOARD.cx - 170, y: 102, w: 340, h: 188, color: '#fff', shadow: false,
      customDraw: (c, u) => {
        c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(0, u.press * 4, u.w, u.h, 30); c.fill();
        text(c, gLabel(g), u.w / 2, u.h / 2 + 4 + u.press * 4, { size: gLabel(g).length > 2 ? 112 : gLabel(g).length > 1 ? 138 : 164, color: '#d8472b' });
      }, onTap: intro.replay });
    const spk = new Btn({ x: BOARD.cx + 214, y: 138, w: 116, h: 116, shadow: false, customDraw: (c, u) => speaker(c, 58, 58 + u.press * 3, 50, this.speaking, this.t), onTap: intro.replay });
    const next = new Btn({ x: 1118, y: 394, w: 204, h: 104, icon: 'play', size: 54, color: '#5bd16f', onTap: () => { if (intro.ready()) done = true; } });
    this.ui = [big, ...(g.type==='silent'?[]:[spk]), ...cards, intro.guide, next];
    this.promptDraw = c => {
      if (step.reteach) icon(c, 'replay', BOARD.cx - 252, 196, 58, { color: '#d96731', shadow: 0 });
      next.enabled = intro.ready(); next.pop = intro.ready() ? 1 + Math.sin(this.t * 6) * 0.03 : 1;
      if (this.introFailed) icon(c, 'tap', BOARD.cx + 292, 250 + Math.sin(this.t * 5) * 7, 56, { color: '#d96731', shadow: 3 });
    };
    intro.replay();
    await new Promise(r => { const iv = setInterval(() => { if (done || this.dead) { clearInterval(iv); r(); } }, 60); });
    this.alive(); this.stopSpeak(); this.sfx('pop');
    if (step.reteach) app.state.reteach = app.state.reteach.filter(id => id !== 'gpc:' + step.gpc);
    this.replayIntro = null;
    // first exposure counts toward the half-life clock, not toward any rung
    M.getItem(app.state, M.keys.gpc(g.id), 'gpc').first ??= Date.now();
    this.promptDraw = null; this.ui = []; this.mood = 'idle';
  }

  // ------------------------------------------------------------------ write the new letter
  /** Two turns with a finger, right after the sound is met. Never scored. */
  async trace(step) {
    const ch = step.reteach ? null : traceLetter(this.app.C, step.gpc); if (!ch) return;
    let done = false; const say = () => { if (!this.speaking) this.speak('gpc:' + step.gpc); };
    const tr = this.tracer = new Tracer(ch, { sfx: n => this.sfx(n), done: turn => {
      this.parts.burst(730, 300, turn === TURNS ? 34 : 14); this.sfx(turn === TURNS ? 'win' : 'good');
      if (turn === TURNS) { this.mood = 'happy'; (this.app.state.traced ??= {})[ch] = (this.app.state.traced[ch] || 0) + 1; this.eng.wait(350).then(() => { if (!this.dead && this.tracer === tr) say(); }); }
    } });
    this.zone = 0; this.mood = 'idle';
    this.ui = [...traceSide(this, tr, say, () => { done = true; }), new Btn({ x: 42, y: 266, w: 255, h: 300, customDraw() {}, onTap: () => tr.show() })];
    this.promptDraw = c => { tr.draw(c); drawTurns(c, tr, 1218, 332); };
    this.cue('trace').catch(() => {});
    await new Promise(r => { const iv = setInterval(() => { if (done || this.dead) { clearInterval(iv); r(); } }, 60); });
    this.tracer = null; this.alive(); this.stopSpeak(); this.sfx('pop'); this.promptDraw = null; this.ui = []; this.mood = 'idle';
  }

  async heartIntro(id) {
    const { app } = this, t = app.C.tricky[id]; this.mood = 'happy'; this.instr = 'heart'; let done = false;
    const intro = this.introduction('w:'+id);
    this.zone = 344;
    const word = new Btn({ x: 366, y: 98, w: 956, h: 236, shadow: false, customDraw: (c, u) => {
      const letters = t.parts.flatMap(p => p.replace('*', '').split('').map(ch => ({ ch, heart: p.startsWith('*') })));
      c.font = `bold 140px ${FONT}`; const ws = letters.map(l => c.measureText(l.ch).width + 8); const tw = ws.reduce((a, b) => a + b, 0); let x = u.w / 2 - tw / 2;
      c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(u.w / 2 - Math.max(150, tw / 2 + 48), 14 + u.press * 4, Math.max(300, tw + 96), 204, 30); c.fill();
      letters.forEach((l, i) => { text(c, l.ch, x + ws[i] / 2, 138 + u.press * 4, { size: 140, color: l.heart ? '#e8365d' : '#23394b' }); if (l.heart) icon(c, 'heart', x + ws[i] / 2, 46 + u.press * 4, 32, { color: '#e8365d', shadow: 0 }); x += ws[i]; });
    }, onTap: intro.replay });
    const note = new Btn({ x: 384, y: 364, w: 700, h: 200, shadow: false, customDraw: (c, u) => {
      icon(c, 'heart', 44, 72, 48, { color: '#e8365d', shadow: 0 });
      let sz = 32; c.font = `900 32px ${JP}`; sz = Math.min(32, 32 * 590 / c.measureText(t.noteJa).width);
      text(c, t.noteJa, 90, 72, { size: sz, color: INK, font: JP, weight: '900', align: 'left' });
      text(c, t.noteEn, 90, 122, { size: 21, color: INK2, font: UIF, weight: '700', align: 'left' });
    }, onTap: intro.replay });
    const next = new Btn({ x: 1118, y: 410, w: 204, h: 104, icon: 'play', size: 54, color: '#5bd16f', onTap: () => { if(intro.ready())done = true; } });
    this.ui = [word, note, intro.guide, next];
    this.promptDraw = () => { next.enabled = intro.ready(); };
    intro.replay();
    await new Promise(r => { const iv = setInterval(() => { if (done || this.dead) { clearInterval(iv); r(); } }, 60); });
    this.alive(); this.stopSpeak(); this.ui = []; this.mood = 'idle';
    this.promptDraw = this.replayIntro = null;
    M.getItem(app.state, M.keys.tricky(id), 'tricky').first ??= Date.now();
  }

  /** Three or four cards, said one after another. A tap says one again. The arrow opens once all have been heard. */
  async introCards(instr, items, face) {
    this.mood = 'happy'; this.instr = instr; this.zone = 0; this.introFailed = false;
    const heard = new Set(), n = items.length, gap = 24, w = Math.min(290, (944 - gap * (n - 1)) / n), x0 = BOARD.cx - (n * w + gap * (n - 1)) / 2;
    let attempt = 0, now = -1, done = false;
    const say = async list => {
      const id = ++attempt; this.introFailed = false; this.app.audio.muted = false; this.app.audio.unlock();
      for (const i of list) {
        now = i; const ok = await this.speak(items[i].key);
        if (this.dead || id !== attempt) return;
        if (!ok) { now = -1; this.introFailed = true; return; }
        heard.add(i); if (list.length > 1) await this.eng.wait(260);
        if (this.dead || id !== attempt) return;
      }
      now = -1;
    };
    const all = () => say(heard.size < n ? items.map((_, i) => i).filter(i => !heard.has(i)) : items.map((_, i) => i));
    const cards = items.map((it, i) => new Btn({ x: x0 + i * (w + gap), y: 104, w, h: 328, shadow: false,
      customDraw: (c, u) => { const off = cardFace(c, 0, 0, u.w, u.h, 'idle', u.press, now === i); face(c, it, u.w, off);
        speaker(c, u.w - 34, off + 34, 21, now === i && this.speaking, this.t); }, onTap: () => say([i]) }));
    const next = new Btn({ x: 1118, y: 458, w: 204, h: 104, icon: 'play', size: 54, color: '#5bd16f', onTap: () => { if (heard.size === n) done = true; } });
    this.ui = [...cards, next, new Btn({ x: 42, y: 266, w: 255, h: 300, customDraw: c => speaker(c, 205, 245, 31, this.speaking, this.t), onTap: all })];
    this.promptDraw = () => { next.enabled = heard.size === n; next.pop = next.enabled ? 1 + Math.sin(this.t * 6) * .03 : 1; };
    all();
    await new Promise(r => { const iv = setInterval(() => { if (done || this.dead) { clearInterval(iv); r(); } }, 60); });
    attempt++; this.introFailed = false; this.alive(); this.stopSpeak(); this.sfx('pop'); this.promptDraw = null; this.ui = []; this.mood = 'idle';
  }
  async wordsIntro(ids) {
    const { C, state } = this.app;
    await this.introCards('words', ids.map(id => ({ ...C.vocab[id], key: 'w:' + id })), (c, v, w, off) => {
      if (v.pic) picText(c, v.pic, w / 2, off + 108, 108, w - 60);
      c.font = `bold 58px ${FONT}`; const size = Math.min(58, 58 * (w - 30) / c.measureText(v.t).width);
      text(c, v.t, w / 2, off + (v.pic ? 214 : 130), { size, color: INK });
      drawJa(c, v.ja, w / 2, off + (v.pic ? 276 : 226), w - 28, v.pic ? 25 : 30);
    });
    for (const id of ids) M.getItem(state, M.keys.voc(id), 'voc').first ??= Date.now();
  }
  async namesIntro(letters) {
    const { state } = this.app;
    await this.introCards('names', letters.map(l => ({ l, key: 'name:' + l })), (c, { l }, w, off) => {
      text(c, l.toUpperCase(), w / 2, off + 122, { size: 132, color: '#d8472b' });
      text(c, l, w / 2, off + 250, { size: 104, color: INK });
    });
    state.names = [...new Set([...(state.names || []), ...letters])]; this.app.save();
  }

  // ------------------------------------------------------------------ questions
  async excursion(q){
    // Never break up the short block on a weak skill.
    if(q.model || !roomForPlay(this.minutes(),this.budget()) || this.steps?.[this.stepNo]?.type==='weak' || this.spec.kind==="checkpoint" || this.outing || this.noRecord || q.independent || !['listen-pick','blend-choose','spell-tiles'].includes(q.act))return;
    const {app}=this;
    const known=new Set(app.C.gpcList.filter(g=>g.unit<this.spec.unit ||
      app.state.items['gpc:'+g.id]?.rung>0 || g.id===q.gpc || this.introduced?.has(g.id)).map(g=>g.id));
    const p=pool(app,this.spec.unit,known);
    const games=['hop','pond','trail','race'].filter(id=>available(p,id));
    if(!games.length)return;
    const count=id=>app.state.town?.[id]||0;
    const id=games.sort((a,b)=>count(a)-count(b))[0];
    this.outing=id;
    this.stopSpeak();
    let game;
    await new Promise(done=>app.eng.push(game=new Outing(app,id,p,id==='race'?q.word:q.gpc,done)));
    this.alive();
    // Playing earns nothing by itself. Answer one new question without the game.
    if(!game.finished)return;
    const check=freshCheck(app.C,id,game.rounds,game.missed||[],this.spec.unit,app.rng);
    if(check)await this.ask(check);
    this.alive();
  }
  async runQuestions(step){
    const {C,state,rng}=this.app;
    if(step.type==='weak')M.noteWeakPractice(state,step.id,step.strand);
    const queue=stepQuestions(C,state,step,rng,this.ctx);
    const intro=step.type==='meet'||(step.type==='heart' && step.intro);
    const pending=new Map(), attempted=new Set();
    let misses=0, rescued=false;
    const original=queue.length;
    for(let i=0;i<queue.length;i++){
      this.alive();
      this.stepFrac=(i+(step.type==='meet'?1:0))/(queue.length+(step.type==='meet'?1:0));
      if(this.shouldStop())break;
      const q=queue[i], before=this.results.length;
      if(i>=original)this.tryNext=q;
      const result=await this.askPlanned(queue,i);
      if(result.skipped)continue;
      // Two misses in a row: Mikan shows the next one before the learner tries again.
      misses=!result.ok && !result.assisted ? misses+1 : 0;
      if(misses>=2 && !rescued && canGuide(q,this.spec,this.noRecord)){
        rescued=true; misses=0;
        const ordered=['chain','dictation'].includes(step.type);
        let at=queue.findIndex((x,k)=>k>i && x.act===q.act && !x.independent && !x.model);
        if(at<0 && !ordered){
          const shown=freshPractice(C,[...queue.filter(x=>x!==q),q],step,this.ctx,rng);
          if(shown){at=i+1;queue.splice(at,0,shown);}
        }
        if(at>=0){
          const shown=queue[at];
          shown.model=true;
          shown.tip??='いっしょに やってみよう！';
          if(at!==i+1 && !ordered){queue.splice(at,1);queue.splice(i+1,0,shown);}
          // Leave a turn for the learner after the example.
          if(!queue.slice(i+2).some(x=>x.act===q.act)){
            const own=ordered?null:freshPractice(C,queue.slice(0,i+2),step,this.ctx,rng);
            if(own)queue.splice(i+2,0,own);
          }
          this.tryNext=shown;
          continue;
        }
      }
      if(i<original && (step.type==='chain'||step.type==='dictation') &&
          (result.assisted || !result.ok) && canGuide(q,this.spec,this.noRecord)){
        if(i===original-1){
          const extra=step.type==='chain' ? Q.extendChain(C,queue,this.ctx.unit,rng)
            : freshDictation(C,q,this.ctx,rng);
          if(extra)queue.push(extra);
        }
        // A chain's next link already makes a different example. Never reorder it.
        if(queue[i+1])this.tryNext=queue[i+1];
      }
      // A short practice block may run out of examples after an error.
      // Only the last original turn can add one more. Keep scheduled models,
      // ordered chains, dictation and the introduction retry rules separate.
      if(!intro && i===original-1 && !['chain','dictation'].includes(step.type) &&
          (result.assisted || !result.ok) && canGuide(q,this.spec,this.noRecord)){
        const extra=freshPractice(C,queue,step,this.ctx,rng);
        if(extra)queue.push(extra);
      }
      if(!intro || i>=original)continue;
      const key=q.act+'|'+q.item;
      // A miss before requesting help already counts as an independent attempt.
      if(!result.assisted || this.results.length>before)attempted.add(key);
      else pending.set(key,q);
      if(i===original-1){
        for(const [id,model] of pending){
          if(attempted.has(id))continue;
          const retry=introRetry(C,model,this.ctx.unit,rng);
          if(retry)queue.push(retry);
        }
      }
    }
  }
  async askPlanned(queue,index){
    const r=await this.ask(queue[index]);
    if((r.assisted || !r.ok) && (queue[index].model ? queue[index+1]?.act===queue[index].act && !queue[index+1].model : nextExample(queue,index))){
      this.tryNext=queue[index+1];
    }
    return r;
  }
  async ask(q) {
    await this.excursion(q);
    this.mood = 'idle'; this.cur = q; this.instr = q.act; this.fb = null;
    // A requested example and an automatic demonstration are both unscored.
    const seen = (this.app.state.seenActs ??= {});
    this.assisted=false;
    this.demo = canGuide(q,this.spec,this.noRecord) && !!(q.model || !seen[q.act]);
    if(this.demo && q.tip)this.fb={ja:q.tip,en:'Watch Mikan.',model:true,until:Infinity};
    if(this.tryNext===q && !this.demo){
      this.fb={ja:'つぎは ひとりで やってみよう！',en:'Your turn!',model:true,until:this.t+1.8};
    }
    this.tryNext=null;
    // Said with an example only. A child working alone is not kept waiting.
    if(this.demo)await this.cue(q.act);
    const r = (q.type === 'choice' || q.type === 'chain') ? await this.askChoice(q) : await this.askBuild(q);
    if(this.demo && !this.dead && !r.skipped){ seen[q.act]=1; this.app.save(); }
    r.assisted=!!(this.demo||this.assisted);
    this.assisted=false;
    this.cur = null; this.bld = null; this.demo = false; this.coachReplay=null; this.fb=null; return r;
  }
  /** Where the demo hand points: the right answer card, or the next right tile when building. */
  demoPoint() {
    if ((!this.demo && !this.assisted && !this.bld?.guided) || !this.cur) return null;
    if (this.bld) { const { trayItems, slotItems } = this.bld; const e = slotItems.find(x => x.filled < 0); if (!e) return null;
      const t = trayItems.find(t => t.placed < 0 && t.label === e.label); return t ? { x: t.cx + t.w / 2, y: t.cy + this.bld.slotH*.55 } : null; }
    const o = this.ui.find(u => u.idx === this.cur.answer && u.enabled !== false); if (!o || o.st === 'right') return null;
    return { x: o.x + o.w * 0.78, y: o.y + o.h * 0.72, label: { x: o.x + o.w / 2, y: o.y - 6 } };
  }
  drawDemo(c) {
    const p = this.demoPoint(); if (!p) return;
    const b = Math.abs(Math.sin(this.t * 4)) * 16;
    c.fillStyle = 'rgba(255,200,61,.35)'; c.beginPath(); c.arc(p.x, p.y - 20, 34 + b * 0.6, 0, 7); c.fill();
    icon(c, 'tap', p.x + 18, p.y + 16 + b, 66, { color: '#ff9f4a', shadow: 4 });
    const lbl = this.bld?.guided || this.coachReplay ? 'ここを タップ！' : 'おてほん  Watch me!'; c.font = `900 20px ${JP}`; const w = c.measureText(lbl).width + 32;
    const L = p.label || { x: Math.min(1330-w/2,p.x), y: p.y-this.bld.slotH*.55-10 };
    c.fillStyle = '#ff9f4a'; c.beginPath(); c.roundRect(L.x - w / 2, L.y - 18, w, 36, 18); c.fill();
    text(c, lbl, L.x, L.y + 1, { size: 20, color: '#fff', font: JP, weight: '900' });
  }

  /** The question, inside the tinted band. Everything is placed from the centre line of the board. */
  makePrompt(q, state) {
    const p = q.prompt || {}, X = BOARD.cx, Y = 194;
    this.zone = 296;
    const heard = !!(p.talk?.length || p.audio?.length), duo = q.act === 'same-different' && p.oral;
    // Where the listen button goes: alone in the middle, or left of what it belongs to.
    const shows = q.type === 'chain' || p.pic || p.monster || p.talk;
    const at = p.ask ? [442, Y, 50] : p.talk ? [434, Y, 46] : shows ? [q.type === 'chain' ? 470 : X - 118, Y, 58] : [X, Y - 6, 74];
    const replay = new Btn({ x: at[0] - at[2] - 8, y: at[1] - at[2] - 8, w: at[2] * 2 + 16, h: at[2] * 2 + 16, shadow: false, visible: heard,
      customDraw: (c, u) => speaker(c, at[2] + 8, at[2] + 8 + u.press * 3, at[2], this.speaking, this.t), onTap: () => this.playPrompt(q) });
    // The two ducks replay the pair in order, whichever one is tapped.
    if (duo) Object.assign(replay, { x: X - 300, y: 100, w: 600, h: 190, customDraw: () => {} });
    const lit = i => this.speaking && this.talkIdx === i;
    this.promptDraw = c => {
      if (p.grapheme) {
        c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(X - 125, 104, 250, 180, 28); c.fill();
        if (p.context) { text(c, p.grapheme, X, 162, { size: p.grapheme.length > 1 ? 104 : 128, color: '#d8472b' }); drawSegments(c, segmentWord(p.context, 's', 'final'), X, 252, 46); }
        else text(c, p.grapheme, X, 196, { size: p.grapheme.length > 2 ? 104 : p.grapheme.length > 1 ? 124 : 150, color: '#d8472b' });
        // where in the word to listen: start, middle or end
        const fin = p.position === 'final', mid = p.position === 'inside', x0 = X + 184;
        for (let i = 0; i < 4; i++) { const on = mid ? (i === 1 || i === 2) : fin ? i === 3 : i === 0; c.fillStyle = on ? '#e2603f' : '#b7d4cf'; c.beginPath(); c.roundRect(x0 + i * 46, 166, 38, 38, 10); c.fill(); }
        text(c, mid ? 'なかの おと' : fin ? 'おわりの おと' : 'はじめの おと', x0 + 88, 234, { size: 25, color: INK, font: JP, weight: '900' });
      } else if (p.ask) {
        const t = p.ask; c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(512, 112, 790, 164, 28); c.fill();
        drawSegments(c, [{ s: t.q }], 907, 176, 52, INK, INK, 750); drawJa(c, t.ja, 907, 240, 740, 26);
      } else if (p.blank) {
        // The sentence with a space in it. The word drops in once it is right.
        const g = p.blank, at = g.text.search(new RegExp('(?<![A-Za-z])' + g.word + '(?![A-Za-z])')), a = g.text.slice(0, at), b = g.text.slice(at + g.word.length);
        c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(X - 472, 106, 944, 176, 28); c.fill();
        let size = 56, hole = 190; c.font = `bold 56px ${FONT}`; const wa = c.measureText(a).width, wb = c.measureText(b).width, k = Math.min(1, 900 / (wa + wb + hole + 16));
        size *= k; hole *= k; let x = X - (wa * k + wb * k + hole + 16 * k) / 2;
        text(c, a, x, 172, { size, color: INK, align: 'left' }); x += wa * k + 8 * k;
        c.fillStyle = state.revealed ? '#e1f8de' : '#fff3cf'; c.beginPath(); c.roundRect(x, 172 - size * .72, hole, size * 1.4, 14); c.fill();
        c.lineWidth = 3; c.strokeStyle = state.revealed ? '#52bd68' : '#e59a16'; if (!state.revealed) c.setLineDash([9, 7]); c.stroke(); c.setLineDash([]);
        if (state.revealed) { c.font = `bold ${size}px ${FONT}`; const m = c.measureText(g.word).width; text(c, g.word, x + hole / 2, 172, { size: Math.min(size, size * (hole - 12) / m), color: '#1d7a37' }); }
        text(c, b, x + hole + 8 * k, 172, { size, color: INK, align: 'left' });
        drawJa(c, g.ja, X, 246, 880, 28);
      } else if (p.text) {
        c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(X - 240, 112, 480, 164, 28); c.fill();
        let sz = p.text.length > 4 ? 96 : 118; c.font = `bold ${sz}px ${FONT}`; const mw = c.measureText(p.text).width; if (mw > 430) sz = Math.floor(sz * 430 / mw);
        text(c, p.text, X, 194, { size: sz, color: INK });
      } else if (p.talk) {
        // One bead per sound on a string, lit as each is spoken (by position, never by identity).
        const n = p.talk.length, gap = Math.min(104, 640 / n), r = Math.min(40, gap * .42), x0 = X - ((n - 1) * gap) / 2;
        c.strokeStyle = '#a9cbc6'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0 - r - 22, Y); c.lineTo(x0 + (n - 1) * gap + r + 22, Y); c.stroke();
        for (let i = 0; i < n; i++) {
          const on = lit(i) || state.revealed, x = x0 + i * gap, y = Y - (lit(i) ? 8 : 0);
          c.fillStyle = on ? '#c9851c' : '#8fb8b3'; c.beginPath(); c.arc(x, y + 5, r, 0, 7); c.fill();
          c.fillStyle = on ? '#ffc94f' : '#ffffff'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
          text(c, String(i + 1), x, y + 2, { size: r * .9, font: UIF, weight: '900', color: on ? '#5b3a05' : '#5d827f' });
        }
        if (p.pic && state.revealed) picText(c, p.pic, 1276, Y, 76);
      } else if (q.type === 'chain') {
        const tiles = q.start.map(l => ({ l, w: tileW(l, 70) })), fill = state.filled, total = tiles.reduce((t, x) => t + x.w + 14, 0) - 14;
        let x = X - total / 2;
        tiles.forEach((t, i) => { const here = i === q.pos, label = here ? (fill ? q.options[q.answer].label : '?') : t.l;
          drawTile(c, x, 138, t.w, 112, label, { size: 70, state: here ? (fill ? 'right' : 'ghost') : 'idle', hot: here && !fill }); x += t.w + 14; });
        if (p.pic) picText(c, p.pic, 1226, Y, 96);
      } else if (p.pic) {
        picText(c, p.pic, X + 88, Y, 140);
        if (this.coachReplay && q.act === 'syllable') {
          const beats = q.options[q.answer].n;
          for (let i = 0; i < beats; i++) { c.beginPath(); c.arc(X + 230 + i * 44, Y, 15, 0, 7); c.fillStyle = i === Math.floor(this.t * 2) % (beats + 1) ? '#ea7837' : '#20736e'; c.fill(); }
        }
      } else if (p.monster) {
        // a silly made-up word: Mikan has never seen it either
        drawMonster(c, X + 84, Y + 2, 156, { color: this.app.colorHex, mood: 'think', t: this.t });
        text(c, '?', X + 186, 146, { size: 66, color: '#73609b', font: UIF, weight: '900' });
      } else if (duo) this.drawDucks(c, q, X, lit);
    };
    return replay;
  }
  /** Same or different: each duck says one word. They look alike, so nothing on screen gives the answer away. */
  drawDucks(c, q, X, lit) {
    const same = q.options[q.answer].same, show = !!this.coachReplay;
    for (const i of [0, 1]) {
      const x = X + (i ? 176 : -176), on = lit(i), side = i ? -1 : 1;
      c.fillStyle = '#8cc9cf'; c.beginPath(); c.ellipse(x, 262, 104, 18, 0, 0, 7); c.fill();
      pose(c, 'ducks', 4, on ? 1 + Math.floor(this.t * 9) % 2 : 0, x, 190 - (on ? Math.abs(Math.sin(this.t * 10)) * 12 : 0), 164, i === 1);
      // a speech bubble towards the middle
      const bx = x + side * 98, by = 138, r = on ? 35 : 31;
      c.fillStyle = on ? '#08796d' : '#ffffff'; c.beginPath(); c.arc(bx, by, r, 0, 7); c.fill();
      c.beginPath(); c.moveTo(bx - side * 26, by + 12); c.lineTo(bx - side * 48, by + 32); c.lineTo(bx - side * 8, by + 27); c.fill();
      if (show) { c.fillStyle = on ? '#ffffff' : i && !same ? '#be572c' : '#176e69'; c.beginPath(); if (i && !same) c.roundRect(bx - 15, by - 15, 30, 30, 5); else c.arc(bx, by, 16, 0, 7); c.fill(); }
      else icon(c, 'speaker', bx, by, 34, { color: on ? '#ffffff' : '#2c87ad', shadow: 0 });
    }
    if (show) text(c, same ? '=' : '≠', X, 142, { font: UIF, weight: '900', size: 46, color: INK });
  }
  async requirePrompt(play,skip){
    let failed=0;
    const buttons=this.ui;
    const enabled=buttons.map(b=>b.enabled);
    buttons.forEach(b=>b.enabled=false);
    while(!this.dead){
      if(await play()){buttons.forEach((b,i)=>b.enabled=enabled[i]);this.ui=buttons;return true;}
      if(this.dead)return false;
      failed++;
      if(this.soundMissing)this.fb={ja:INSTR.missing[0],en:INSTR.missing[1],until:Infinity};
      const go=await new Promise(choose=>{
        this.ui=[new Btn({x:BOARD.cx-270,y:326,w:540,h:100,font:JP,size:28,icon:'speaker',label:'おとを オンにして もういちど',onTap:()=>{
          this.ui=[];this.app.audio.muted=false;this.app.audio.unlock();choose('again');
        }}),...(skip && failed>1?[new Btn({x:BOARD.cx-150,y:452,w:300,h:84,font:JP,size:26,icon:'fwd',label:'つぎへ',color:'#28698a',onTap:()=>choose('skip')})]:[])];
      });
      if(this.soundMissing)this.fb=null;
      if(go==='skip'){this.ui=buttons;buttons.forEach((b,i)=>b.enabled=enabled[i]);skip();return false;}
    }
    return false;
  }
  async playPrompt(q) {
    const p=q.prompt||{};
    if(p.talk)return this.speak(p.talk,{gap:0.18});
    if(p.audio?.length && !await this.speak(p.audio,{gap:p.gap??0.12}))return false;
    for(const o of this.namingOpts||[]){
      if(this.dead)return false;
      o.glow=1;const ok=await this.speak(['b:'+o.word]);o.glow=0;
      if(!ok)return false;
    }
    return true;
  }
  hintAudio(q, picked) {
    const right = q.options[q.answer];
    const chosen=q.options[picked];
    if(chosen && (q.act==='recall-flash'||q.act==='initial-sound'))
      return this.speak([chosen.audio,right.audio,'gpc:'+(q.gpc||q.ph)],{gap:.35});
    if(chosen && q.act==='read-match')
      return this.speak(['w:'+chosen.word,'w:'+right.word],{gap:.45});
    if (q.act === 'recall-flash' || q.act === 'initial-sound')
      return this.speak(['gpc:'+(q.gpc||q.ph),right.audio || 'b:'+right.word],{gap:.35});
    if(q.act==='listen-pick' && q.options[picked]?.gpc)
      return this.speak(['gpc:'+q.options[picked].gpc,'gpc:'+q.gpc],{gap:.55});
    if (q.act === 'listen-pick') return this.speak('gpc:' + q.gpc);
    if (q.act === 'vocab-hear' && chosen) return this.speak(['w:' + chosen.voc, 'w:' + q.voc], { gap: .55 });
    if (q.act === 'name-pick' && chosen) return this.speak(['name:' + chosen.label.toLowerCase(), 'name:' + q.letter], { gap: .55 });
    if (q.act === 'reply') return this.speak(['sent:' + q.prompt.ask.q, 'sent:' + right.label], { gap: .4 });
    if(q.act==='minimal-pair' && q.options[picked]?.word)
      return this.speak(['w:'+q.options[picked].word,'w:'+right.word],{gap:.55,rate:.9});
    if (q.act === 'read-match') return this.speak('w:' + q.word);
    if (q.prompt.talk) return this.speak([...q.prompt.talk,'w:'+q.word],{gap:.25});
    if (q.prompt.audio?.length) return this.speak(q.prompt.audio,{gap:q.prompt.gap??.18,rate:.9});
    if(q.prompt.after?.length)return this.speak(q.prompt.after);
  }

  askChoice(q) {
    const { app } = this; const n = q.options.length;
    const lines = q.options.some(o => o.line), hasPic = q.options.some(o => o.pic || (o.ja && !o.label));
    const naming = (q.act === 'initial-sound' || q.act === 'recall-flash') && q.options.every(o => o.word);
    const long = q.options.some(o => (o.label || '').length > 3);
    const two = q.act === 'same-different', gap = n > 3 ? 20 : 28;
    const cw = Math.min(two ? 330 : hasPic ? 244 : long ? 290 : 224, (944 - gap * (n - 1)) / n), ch = two || hasPic ? 234 : 196, total = n * cw + (n - 1) * gap;
    const x0 = BOARD.cx - total / 2, y0 = 440 - ch / 2;
    // One size for every answer, so that none stands out.
    let same = 0;
    const fit = (c, room) => { if (same) return same; const ls = q.options.map(o => o.label || ''), most = Math.max(...ls.map(l => l.length));
      let sz = most > 3 ? 78 : most > 1 ? 96 : 118; c.font = `bold ${sz}px ${FONT}`; const mw = Math.max(...ls.map(l => c.measureText(l).width)); return (same = Math.min(sz, Math.floor(sz * room / mw))); };
    const state = { revealed: false, filled: false };
    let first = null, done = false, ready = false, tStart = 0;
    const opts = q.options.map((o, i) => new Btn({ ...(lines ? { x: BOARD.cx - 440, y: 312 + i * 86, w: 880, h: 78 } : { x: x0 + i * (cw + gap), y: y0, w: cw, h: ch }), shadow: false, idx: i, st: 'idle', shake: 0, glow: 0,
      customDraw: (c, u) => {
        const dx = Math.sin(u.shake * 40) * 10 * u.shake;
        c.translate(dx, 0);
        const off = cardFace(c, 0, 0, u.w, u.h, u.st === 'right' ? 'right' : u.st === 'wrong' ? 'wrong' : 'idle', u.press, u.glow > 0 && u.st !== 'right');
        const bodyH = u.h - 8;
        if (o.pic) {
          const ja = o.ja || o.word && (app.C.words[o.word]?.ja || BANK_JA[o.word]);
          picText(c, o.pic, u.w / 2, off + (ja ? bodyH / 2 - 16 : bodyH / 2), ja ? 104 : 120, u.w - 34);
          if (o.ja) drawJa(c, ja, u.w / 2, off + bodyH - 38, u.w - 24, 27);
          else if (ja) text(c, ja, u.w / 2, off + bodyH - 34, { size: ja.length > 7 ? 22 : 28, color: INK2, font: JP, weight: '800' });
          if (naming && o.word) speaker(c, 38, off + 38, 25, false, 0);
        }
        else if (!o.label && o.ja) drawJa(c, o.ja, u.w / 2, off + bodyH / 2, u.w - 28, 40, INK);
        else if (o.line) { const sz = fit(c, u.w - 90); text(c, o.label, u.w / 2, off + bodyH / 2 + 2, { size: Math.min(40, sz), color: INK }); }
        else if (o.icon === 'same' || o.icon === 'diff') {
          // Two of a kind, or two that do not match. No red or green: neither answer looks wrong.
          const same = o.icon === 'same', y = off + 92;
          c.fillStyle = same ? '#e6effb' : '#fdeedd'; c.beginPath(); c.roundRect(14, off + 14, u.w - 28, 148, 20); c.fill();
          friend(c,0, u.w / 2 - 72, y, 118);
          friend(c,same ? 0 : 1, u.w / 2 + 72, y, same ? 118 : 104);
          text(c, same ? 'おなじ' : 'ちがう', u.w / 2, off + 194, { size: 36, color: INK, font: JP, weight: '900' });
        }
        else if (o.label.includes('·')) {   // a word split into parts: each part in its own colour with a gap
          const ps = o.label.split('·'), COLS = ['#ff7a3c', '#2f8de0', '#3fae5a']; let sz = q.options.some(x => x.label.length > 9) ? 52 : 64; c.font = `bold ${sz}px ${FONT}`;
          let tw = ps.reduce((a, p) => a + c.measureText(p).width, 0) + 26 * (ps.length - 1); if (tw > u.w - 36) { sz = Math.floor(sz * (u.w - 36) / tw); c.font = `bold ${sz}px ${FONT}`; tw = ps.reduce((a, p) => a + c.measureText(p).width, 0) + 26 * (ps.length - 1); }
          let x = u.w / 2 - tw / 2;
          ps.forEach((p, i) => { const pw = c.measureText(p).width; text(c, p, x + pw / 2, off + bodyH / 2 + 4, { size: sz, color: COLS[i % 3] }); x += pw;
            if (i < ps.length - 1) { c.fillStyle = '#c9d3dc'; c.beginPath(); c.roundRect(x + 11, off + bodyH / 2 - sz * 0.42, 4, sz * 0.84, 2); c.fill(); x += 26; } });
        }
        else { const sz = fit(c, u.w - 40); text(c, o.label, u.w / 2, off + bodyH / 2 + 4, { size: sz, color: INK }); }
        if (u.st === 'wrong') { c.fillStyle = '#ff6b6b'; c.beginPath(); c.arc(u.w - 30, 30, 20, 0, 7); c.fill(); icon(c, 'cross', u.w - 30, 30, 20, { color: '#fff' }); }
        if (u.st === 'right') { c.fillStyle = '#35b454'; c.beginPath(); c.arc(u.w - 30, 30, 20, 0, 7); c.fill(); icon(c, 'check', u.w - 30, 30, 20, { color: '#fff' }); }
      },
      onTap: async (u, px, py) => {
        if (naming && o.word && px - u.x < 76 && py - u.y < 80) { this.speak(['b:' + o.word]); return; }   // 🔊 badge: hear the picture's name without answering
        if (this.dead || !ready || done || u.st === 'wrong') return;
        const ok = u.idx === q.answer;
        if (this.placementDemo && !ok) return;
        if (!first) { first = { ok, lat: performance.now() - tStart, lure: o.gpc, pick: u.idx }; this.record(q, first); }
        if (ok) {
          done = true; u.st = 'right'; this.sfx('good'); this.mood = 'happy'; this.react(true); state.revealed = true; state.filled = true;
          this.parts.burst(u.x + u.w / 2, u.y + u.h / 2, first.ok && first.lat != null ? 16 : 8);
          app.eng.tween(u, { pop: 1.09 }, 110, 'out').then(() => app.eng.tween(u, { pop: 1 }, 260, 'back'));
          this.stopSpeak();
          const after = q.prompt.after || (q.act === 'listen-pick' ? [] : []);
          const say = q.type === 'chain' ? ['w:' + q.to] : (after.length ? after : q.act === 'recall-flash' ? ['b:' + o.word] : []);
          if (say.length) await this.speak(say); else await app.eng.wait(450);
          await app.eng.wait(350);
          this.resolveAsk?.(first);
        } else {
          u.st = 'wrong'; this.sfx('bad'); this.mood = 'oops'; this.react(false); app.eng.tween(u, { shake: 1 }, 1, 'linear'); u.shake = 1; app.eng.tween(u, { shake: 0 }, 450, 'out');
          const right = opts[q.answer]; right.glow = 1;
          this.guide(correction(q,u.idx),()=>this.hintAudio(q,u.idx));
          if(placement)help[0].label=this.confirming?'つぎへ':'ここまで';
        }
      } }));
    this.namingOpts = naming ? q.options.map((o, i) => Object.assign(opts[i], { word: o.word })) : null;
    const replay = this.makePrompt(q, state);
    const placement=this.spec.kind==='placement' && !this.placementDemo;
    const help=placement ? [new Btn({x:42,y:524,w:252,h:64,label:'わからない',font:JP,size:24,
      color:'#28698a',onTap:()=>{
        if(!ready || done || this.cur!==q)return;
        done=true;
        this.stopSpeak();
        this.resolveAsk({ok:false,...first,stopped:true});
      }})] : this.helpButton(q,()=>{
      if(!ready || done)return false;
      this.assisted=true;
      opts[q.answer].glow=1;
      this.guide(correction(q),()=>this.hintAudio(q));
      return true;
    });
    this.ui = [replay,this.coachButton(replay.visible ? replay.onTap : null), ...help, ...opts];
    return new Promise(async resolve => {
      this.resolveAsk = r => { this.ui = []; this.promptDraw = null; resolve(r); };
      opts.forEach(o => { o.enabled = true; });
      if (q.prompt.talk || q.prompt.audio?.length) await this.requirePrompt(()=>this.playPrompt(q),()=>this.resolveAsk({ok:false,skipped:true}));
      ready = true; tStart = performance.now();
    });
  }

  // ------------------------------------------------------------------ constructed responses
  askBuild(q) {
    const { app } = this; const sentence = q.type === 'sentence';
    const {trayItems,slotItems,slotH,size,zone}=buildLayout(q);
    const cx=BOARD.cx;
    this.zone=zone;
    trayItems.forEach(t => { t.cx = t.x; t.cy = t.y; });
    const state = { attempts: 0, locked: false };
    let first = null, done = false, tStart = performance.now();
    const coachNext = selected => {
      const gap=slotItems.find(s=>s.filled<0);
      if(!gap)return;
      const audio=q.prompt.audio?.length?q.prompt.audio:[sentence?'sent:'+q.text:'w:'+(q.word||q.tricky)];
      this.guide(buildHint(q,gap.i,selected),()=>this.speak(audio,{rate:.88}));
    };
    const place = async t => {
      if (this.dead || state.locked || t.placed >= 0) return;
      const s = slotItems.find(s => s.filled < 0); if (!s) return;
      if(this.bld.guided && t.label!==s.label){ if(this.speaking)return; this.sfx('bad');coachNext(t.label);return; }
      s.filled = t.i; t.placed = s.i; this.sfx('pop');
      if((state.attempts || this.assisted) && !slotItems.every(s=>s.filled>=0))coachNext();
      app.eng.tween(t, { cx: s.x + (s.w - t.w) / 2, cy: s.y }, 180, 'out');
      if (slotItems.every(s => s.filled >= 0)) await check();
    };
    const unplace = t => { if (state.locked || t.placed < 0 || this.bld.guided || t.st==='right') return; const s = slotItems[t.placed]; s.filled = -1; t.placed = -1; if(state.attempts)coachNext(); app.eng.tween(t, { cx: t.x, cy: t.y }, 180, 'out'); };
    const check = async () => {
      state.locked = true; state.attempts++;
      const oks = slotItems.map(s => trayItems[s.filled].label === s.label);
      const allOk = oks.every(Boolean);
      if (!first) { first = { ok: allOk, lat: null, tokOk: sentence ? oks : undefined, partOk: sentence ? undefined : oks }; this.record(q, first); }
      if (allOk) {
        slotItems.forEach(s => { s.st = 'right'; trayItems[s.filled].st = 'right'; }); this.sfx('good'); this.mood = 'happy'; this.react(true);
        this.parts.burst(cx, 260, 18);
        await this.speak(sentence ? ['sent:' + q.text] : [q.act === 'heart-build' ? 'w:' + q.tricky : 'w:' + q.word]);
        await app.eng.wait(350); this.finishBuild(first); return;
      }
      this.sfx('bad'); this.mood = 'oops'; this.react(false);
      slotItems.forEach((s, i) => { if (!oks[i]) { s.st = 'wrong'; trayItems[s.filled].st = 'wrong'; trayItems[s.filled].shake = 1; } });
      await app.eng.wait(700); if(this.dead)return; this.mood = 'idle';
      if(this.dead)return;
      const misplaced=trayItems[slotItems[oks.indexOf(false)].filled].label;
      this.bld.guided = state.attempts>=2 || this.demo;
      slotItems.forEach((s,i)=>{
        const tile=trayItems[s.filled];
        if(oks[i]){tile.st=s.st='right';return;}
        tile.placed=-1;s.filled=-1;s.st=tile.st='idle';
        app.eng.tween(tile,{cx:tile.x,cy:tile.y},220,'out');
      });
      coachNext(misplaced);
      if(this.spec.kind==='placement' && !this.placementDemo)help[0].label='つぎへ';
      state.locked = false;
    };
    const tiles = trayItems.map(t => new Btn({ x: 0, y: 0, w: t.w, h: slotH, shadow: false, t,
      customDraw: () => {}, onTap: () => (t.placed >= 0 ? unplace(t) : place(t)) }));
    // tiles move, so hit areas follow them each frame
    const slotsUI = slotItems.map(s => new Btn({ x: s.x, y: s.y, w: s.w, h: slotH, shadow: false, customDraw: () => {}, onTap: () => { if (s.filled >= 0) unplace(trayItems[s.filled]); } }));
    const pic = !!q.prompt.pic, sx = cx - (pic ? 86 : 0), sy = pic ? 156 : 148;
    const replay = new Btn({ x: sx - 54, y: sy - 54, w: 108, h: 108, shadow: false, customDraw: (c, u) => speaker(c, 54, 54 + u.press * 3, 42, this.speaking, this.t), onTap: () => this.speak(q.prompt.audio, {}) });
    const hearts = q.hearts || [];
    this.promptDraw = c => {
      if (pic) picText(c, q.prompt.pic, cx + 72, sy, 104, 170);
      slotItems.forEach((s, i) => {
        drawTile(c, s.x, s.y, s.w, slotH, '', { state: 'ghost', size });
        if (hearts[i]) icon(c, 'heart', s.x + s.w - 6, s.y + 4, 28, { color: '#e8365d', shadow: 0 });
      });
      for (const t of trayItems) if (t.placed >= 0) { c.fillStyle = 'rgba(40,90,90,.10)'; c.beginPath(); c.roundRect(t.x, t.y + 4, t.w, slotH - 8, Math.min(24, slotH * .28)); c.fill(); }
      for (const t of trayItems) {
        const dx = Math.sin(t.shake * 40) * 8 * t.shake;
        drawTile(c, t.cx + dx, t.cy, t.w, slotH, t.label, { size, state: t.st === 'idle' ? 'idle' : t.st });
      }
    };
    // hit regions follow tiles
    const sync = () => { tiles.forEach((u, i) => { const t = trayItems[i]; u.x = t.cx; u.y = t.cy; }); };
    this.update = (dt) => { LessonScene.prototype.update.call(this,dt); for (const t of trayItems) if (t.shake > 0) t.shake = Math.max(0, t.shake - dt * 2.2); sync(); };
    this.bld = { trayItems, slotItems, slotH };
    const placement=this.spec.kind==='placement' && !this.placementDemo;
    const help=placement ? [new Btn({x:42,y:524,w:252,h:64,label:'わからない',font:JP,size:24,
      color:'#28698a',onTap:()=>{
        if(state.locked || this.cur!==q)return;
        state.locked=true;
        this.stopSpeak();
        this.finishBuild(first || {ok:false,stopped:true});
      }})] : this.helpButton(q,()=>{
      if(state.locked)return false;
      this.assisted=this.bld.guided=true;
      // Return misplaced tiles so a needed duplicate cannot be trapped in a later gap.
      for(const s of slotItems){
        if(s.filled<0)continue;
        const t=trayItems[s.filled];
        if(t.label===s.label){s.st=t.st='right';continue;}
        t.placed=-1;s.filled=-1;
        app.eng.tween(t,{cx:t.x,cy:t.y},180,'out');
      }
      coachNext();
      return true;
    });
    this.ui = [replay,this.coachButton(replay.onTap), ...help, ...slotsUI, ...tiles];
    return new Promise(async resolve => {
      this.finishBuild = r => { this.ui = []; this.promptDraw = null; this.update = LessonScene.prototype.update; resolve(r); };
      if(q.prompt.audio?.length)await this.requirePrompt(()=>this.speak(q.prompt.audio),()=>this.finishBuild({ok:false,skipped:true}));
      tStart = performance.now();
    });
  }

  // ------------------------------------------------------------------ stories
  /** Teaching screen for syllables / word parts: tap to step through a few example words. */
  async concept(step) {
    const { app } = this, C = app.C, unit = this.spec.unit; this.mood = 'happy'; this.instr = step.kind;
    const pool = C.wordList.filter(w => w.u === unit && (step.kind === 'syl' ? w.syl && w.syl.length > 1 : w.morph && w.morph.length === 2 && w.morph.join('') === w.t.toLowerCase()));
    const words = app.rng.shuffle(pool.slice()).slice(0, step.n); if (!words.length) return;
    const COL = ['#c9502a', '#1f6d94', '#2c7d4a', '#6d5597'];
    let wi = 0, phase = 0, done = false, anim = 0;   // phase 0 whole word, 1 split, 2 (syl) clap / (morph) joined
    const parts = w => {
      if (step.kind === 'morph') return w.morph;
      const letters = w.g.map(g => C.gpcs[g].g); let k = 0; return w.syl.map(n => { const part = letters.slice(k, k + n).join(''); k += n; return part; });
    };
    this.zone = 0;
    const next = new Btn({ x: 1118, y: 462, w: 204, h: 104, icon: 'play', size: 54, color: '#5bd16f', onTap: async () => {
      if (step.kind === 'syl') { if (phase < 2) { phase++; anim = 0; app.eng.tween(this, { _a: 1 }, 1, 'linear'); if (phase === 2) this.speak('w:' + words[wi].id); } else if (++wi >= words.length) done = true; else { phase = 0; this.speak('w:' + words[wi].id); } }
      else { if (phase < 2) { phase++; if (phase === 2) this.speak('w:' + words[wi].id); } else if (++wi >= words.length) done = true; else { phase = 0; this.speak('w:' + words[wi].id); } }
    } });
    const hear = new Btn({ x: 374, y: 104, w: 100, h: 100, shadow: false, customDraw: (c) => speaker(c, 50, 50, 46, this.speaking, this.t), onTap: () => this.speak('w:' + words[wi].id) });
    this.ui = [hear, next];
    this.promptDraw = c => {
      const w = words[Math.min(wi, words.length - 1)], ps = phase === 0 ? [w.t] : parts(w), size = 88, mid = BOARD.cx;
      text(c, step.kind === 'syl' ? 'おとの かたまり' : 'ことばの パーツ', mid, 122, { size: 30, color: INK, font: JP, weight: '900' });
      for (let i = 0; i < words.length; i++) { c.fillStyle = i <= wi ? '#10806e' : '#cfdcda'; c.beginPath(); c.arc(1240 + i * 26, 122, 8, 0, 7); c.fill(); }
      const py = w.pic ? 330 : 296;
      if (w.pic) picText(c, w.pic, mid, 204, 104);
      c.font = `bold ${size}px ${FONT}`;
      const gap = phase === 0 ? 0 : 36, ws = ps.map(p => c.measureText(p).width + 36), plus = step.kind === 'morph' && phase === 1 ? 40 : 0;
      const tw = ws.reduce((a, b) => a + b, 0) + gap * (ps.length - 1) + plus * (ps.length - 1); let x = mid - tw / 2;
      ps.forEach((p, i) => {
        const lift = phase === 2 && step.kind === 'syl' ? -Math.abs(Math.sin(this.t * 5 + i * 1.6)) * 14 : 0;
        const fam = phase === 0 ? null : faceOfCol(COL[i % COL.length]);
        cardFace(c, x, py - 66 + lift, ws[i], 138, 'idle', 0, false); if (fam) { c.fillStyle = fam + '22'; c.beginPath(); c.roundRect(x, py - 66 + lift, ws[i], 130, 28); c.fill(); }
        text(c, p, x + ws[i] / 2, py + lift, { size, color: phase === 0 ? INK : COL[i % COL.length] });
        x += ws[i] + gap; if (i < ps.length - 1 && plus) { text(c, '+', x - gap / 2 + plus / 2 - 4, py + 2, { size: 56, color: '#23394b' }); x += plus; }
      });
      if (step.kind === 'syl' && phase >= 1) {
        ps.forEach((_, i) => text(c, '👏', mid - 40 + (i - (ps.length - 1) / 2) * 66, 498, { size: 50 }));
        text(c, `${ps.length}かい`, mid - 8 + ps.length * 33, 500, { size: 36, font: JP, weight: '900', color: INK, align: 'left' });
      }
      if (step.kind === 'morph' && phase === 2) text(c, w.morph.join(' + ') + ' = ' + w.t, mid - 60, 498, { size: 44, color: INK });
    };
    this.speak('w:' + words[0].id);
    await new Promise(r => { const iv = setInterval(() => { if (done || this.dead) { clearInterval(iv); r(); } }, 60); });
    this.alive(); this.stopSpeak(); this.sfx('pop'); this.promptDraw = null; this.ui = []; this.mood = 'idle';
  }

  async story(step) {
    const { app } = this, C = app.C, st = C.stories[step.story], read = step.read, unit = step.unit ?? this.spec.unit;
    this.mood = 'happy';
    const { helped, total } = await readStory(this, st, read, f => { this.stepFrac = f * (read === 3 ? 0.8 : 1); });
    this.storiesRead = (this.storiesRead || 0) + 1;
    this.mood = 'idle'; this.promptDraw = null; this.ui = [];
    if (read === 1) {
      const checks=Q.bookChecks(C,this.spec.unit,app.rng);
      let decoded=checks.length>0;
      for(const q of checks){
        const result=await this.ask(q);
        if(!result?.ok)decoded=false;
      }
      M.recordStory(app.state,this.spec.unit,step.story,1,{decoded,helpRate:helped/Math.max(1,total)});
    } else if (read === 3) {
      const ok = await this.storyQuestion(st,unit);
      M.recordStory(app.state, unit, step.story, 3, { qOk: ok, now: Date.now() });
    } else M.recordStory(app.state, unit, step.story, read, { now: Date.now() });
    app.save();
  }
  async readAlong(textStr, tk, setHl) {
    this.stopSpeak(); const my = this.speakId; this.speaking = true;
    const p = this.app.audio.play(['sent:' + textStr]);
    for (let i = 0; i < tk.length; i++) { if (this.speakId !== my || this.dead) break; setHl(i); await this.app.eng.wait(Math.max(260, 120 + tk[i].raw.length * 85)); }
    if(this.speakId===my)setHl(-1);
    const status=await p;
    if(this.speakId!==my)return;
    this.speaking=false;
    return status==='played';
  }
  /** Every question about the story, one after another; the reading counts as understood if most are right first time. */
  async storyQuestion(st,unit=this.spec.unit) {
    const {state,rng}=this.app;
    const answers=[], read=[];
    for(const i of Q.pickQuestions(st,state.units[unit]?.stories?.[st.id],rng)){
      const q=st.questions[i], ok=await this.storyQ(q,storyClue(st,i),st);
      M.recordQuestion(state,unit,st.id,i,q.type,ok);
      this.results.push(ok);
      answers.push(ok);
      if(Q.needsReading(q))read.push(ok);
    }
    return Q.understands(answers,read);
  }
  async storyQ(q,clue,book) {
    this.instr = 'storyq'; this.fb=null; this.coachReplay=null;
    const { app } = this, lines=q.line!=null;      // choose a sentence, or a picture
    const opts = app.rng.shuffle(lines
      ? [q.line,...q.others].map(n=>({text:book.pages[n-1].line??book.pages[n-1].text,ok:n===q.line}))
      : [q.answer,...q.distractors].map((o,i)=>({pic:o[0],word:o[1],ja:o[2]||app.C.words[o[1]]?.ja||app.C.vocab[o[1]]?.ja||BANK_JA[o[1]],ok:i===0})));
    if(lines)this.instr='storyline';
    let first = null, done = false;
    this.cur = { type: 'choice', act: 'story-q', answer: opts.findIndex(o => o.ok) };
    let showing=false;
    const question=()=>{if(!done && !this.speaking)this.speak(['sent:'+q.q]);};
    const replay=()=>{if(!done && !this.speaking)this.speak(clue.lines.map(line=>'sent:'+line),{rate:.88});};
    const showClue=()=>{
      if(done || !clue)return false;
      first=false;
      showing=true;
      if(help.length)help[0].visible=false;
      this.stopSpeak();
      this.fb={ja:'ここを もういちど よもう！',en:'Read this part again.',model:true,until:Infinity};
      this.coachReplay=replay;
      replay();
      return true;
    };
    const size=lines?Math.min(38,...opts.map(o=>Math.floor(1500/o.text.length))):0;
    const face=u=>u.st === 'right' ? 'right' : u.st === 'wrong' ? 'wrong' : 'idle';
    const btns = opts.map((o, i) => new Btn({ ...(lines?{ x: 372, y: 294 + i * 94, w: 944, h: 84 }:{ x: BOARD.cx - 433 + i * 302, y: 328, w: 262, h: 236 }), shadow: false, st: 'idle', idx: i,
      customDraw: (c, u) => {
        const off = cardFace(c, 0, 0, u.w, u.h, face(u), u.press);
        if(lines){text(c,o.text,u.w/2,off+38,{size,color:INK});return;}
        picText(c, o.pic, u.w / 2, off + 92, 100, u.w - 40);
        if (!o.ja) return;
        // Longer captions take two lines at the space nearest the middle.
        const cut=o.ja.length>10?[...o.ja.matchAll(/ /g)].map(m=>m.index).sort((a,b)=>Math.abs(a-o.ja.length/2)-Math.abs(b-o.ja.length/2))[0]:null;
        const rows=cut?[o.ja.slice(0,cut),o.ja.slice(cut+1)]:[o.ja], fs=Math.min(28,Math.floor(236/Math.max(...rows.map(r=>r.length))));
        rows.forEach((r,k)=>text(c,r,u.w/2,off+u.h-46+(rows.length>1?(k-.5)*30:0),{size:fs,color:INK2,font:JP,weight:'800'}));
      },
      onTap: async u => { if (done || u.st === 'wrong') return; if (first === null) first = !!o.ok;
        if(o.ok){
          done=true;
          this.stopSpeak();
          u.st='right';
          this.sfx('good'); this.mood='happy'; this.react(true);
          this.parts.burst(u.x+u.w/2,u.y+u.h/2,20);
        }else{
          u.st='wrong';
          this.sfx('bad');
          if(!showClue())question();
        }
      }}));
    const help=clue?this.helpButton(this.cur,showClue):[];
    const passage=new Btn({x:358,y:190,w:972,h:92,customDraw:()=>{},onTap:()=>{if(showing)replay();}});
    this.ui=[...btns,this.coachButton(question),...help,passage,
      new Btn({x:358,y:92,w:972,h:96,customDraw:()=>{},onTap:question})];
    this.zone=lines?280:310;
    const strip=(c,label,rows,y,h)=>{
      c.fillStyle='#fff3cd';c.beginPath();c.roundRect(374,y,940,h,18);c.fill();
      if(label)text(c,label,392,y+h/2,{size:20,color:INK2,font:UIF,weight:'800',align:'left'});
      rows=rows.flatMap(twoRows);
      const gap=rows.length>2?32:40, fs=Math.min(rows.length>2?28:34,(h-12)/rows.length*.92);
      rows.forEach((line,i)=>drawSegments(c,[{s:line}],BOARD.cx,y+h/2+(i-(rows.length-1)/2)*Math.min(gap,(h-10)/rows.length),fs,INK,INK,760));
    };
    this.promptDraw=c=>{
      const below=showing||q.ref, qy=below?120:lines?150:168, big=below?38:50;
      speaker(c,424,qy+(below?18:22),below?32:44,this.speaking && !showing,this.t);
      drawSegments(c,[{s:q.q}],BOARD.cx+20,qy,big,INK,INK,790);
      if(q.ja)text(c,q.ja,BOARD.cx+20,qy+big*.95,{size:below?22:26,color:INK2,font:JP,weight:'800'});
      const deep=showing && clue.lines.flatMap(twoRows).length>2, y=lines?deep?182:190:deep?188:194, h=lines?deep?104:80:deep?122:104;
      // Two pages and three answers leave little room: then only the sentences that can be compared are shown.
      const said=lines && deep && clue.pages.length>1 ? clue.pages.map(n=>book.pages[n-1].line??book.pages[n-1].text) : clue?.lines;
      if(showing)strip(c,'p. '+clue.pages.join(', '),said,y,h);
      else if(q.ref)strip(c,'',[book.pages[q.ref-1].line??book.pages[q.ref-1].text],y,h);
    };
    // The question is also written in Japanese, so it can be answered without its sound.
    await this.requirePrompt(()=>this.speak(['sent:' + q.q]),()=>{});
    await new Promise(r => { const iv = setInterval(() => { if (done || this.dead) { clearInterval(iv); r(); } }, 60); });
    this.alive(); await app.eng.wait(550); this.alive();
    this.fb=null; this.coachReplay=null;
    this.ui = []; this.promptDraw = null; this.mood = 'idle'; this.cur = null;
    return first === true;
  }

  // ------------------------------------------------------------------ placement check
  /** An unscored example, since spelling has not been met yet. */
  async placementSpelling() {
    const q = Q.spellTiles(this.app.C,'cat',3,this.app.rng);
    this.placementDemo = this.demo = true;
    this.cur = q; this.instr = q.act;
    this.fb = {ja:'れんしゅうだよ。cat を つくろう！',en:'Practice. Build cat.',model:true,until:Infinity};
    await this.askBuild(q);
    this.alive();
    this.placementDemo = this.demo = false;
    this.cur = this.bld = this.fb = this.coachReplay = null;
  }

  /** Read-a-word-tap-its-picture probes at rising levels; 3 right pass a level, a second miss stops. One slip is forgiven.
   *  The child starts at the unit after the last level passed (earlier units are marked as skipped). */
  async placement() {
    const { app } = this, C = app.C;
    this.noRecord = true; this.steps = LEVELS.map(() => ({ type: 'probe' })); let band = -1; const seen = new Set();
    // Separate worked example. Its word never appears as a scored target.
    const sample=Q.readMatchPicture(C,'cat',3,app.rng);
    this.stepNo=0;
    if(sample){
      this.placementDemo=true;
      this.demo=true;
      this.cur=sample;
      this.fb={ja:'れんしゅうだよ。ねこの えを タップ！',en:'Practice. Tap the cat.',model:true,until:Infinity};
      this.coachReplay=()=>this.speak('w:cat');
      this.coachReplay();
      await this.askChoice(sample);
      this.alive();
      this.placementDemo=false;
      this.demo=false;
      this.cur=this.fb=this.coachReplay=null;
    }
    for (let i = 0; i < LEVELS.length; i++) {
      this.alive(); this.stepNo = i; this.stepFrac = 0; const u = LEVELS[i], prev = LEVELS[i - 1] ?? 0;
      const pool = app.rng.shuffle(C.wordsAt(u, { names: false, functionWords: false }).filter(w => w.pic && w.u > prev && w.id!==sample?.word));
      let ok = 0, asked = 0, stop = false;
      for (const w of pool) {
        if (ok === 3 || asked - ok === 2) break; const q = Q.readMatchPicture(C, w.id, u, app.rng); if (!q) continue;
        seen.add(w.id); asked++; const r = await this.ask(q); this.alive(); this.stepFrac = ok / 3; if (r?.ok) ok++; else if (r?.stopped) { stop = true; break; }
      }
      if (ok < 3 || stop) break; band = i;
    }
    // Confirm without pictures. A miss looks at a lower band, never a higher one.
    this.confirming = true;
    for (let tries=1, shown=false; band>=0; tries++) {
      this.alive(); this.stepNo = band; this.stepFrac = 0;
      let ok = 0, asked = 0;
      for (const q of confirmBand(C, band, app.rng, seen)) {
        if (q.act==='spell-tiles' && !shown) { await this.placementSpelling(); shown = true; }
        const r = await this.ask(q); this.alive(); this.stepFrac = ++asked / 4;
        if (r?.ok) ok++;
        if (ok === 3 || asked - ok === 2) break;
      }
      if (ok === 3) break;
      band = lowerBand(band, tries);
    }
    const passed = band < 0 ? 0 : LEVELS[band];
    this.stepNo = this.steps.length;
    const start = passed ? passed + 1 : 0, st = app.state;
    // Preview the recommendation before changing any unit status.
    let saving=false;
    const accept=async()=>{
      if(saving || this.dead)return;
      saving=true;
      for(let u=0;u<start;u++)if(!M.isUnitPassed(st,u))M.skipUnit(st,u);
      st.placed={at:Date.now(),start};
      delete st.pendingStart;
      await app.save(true);
      if(!this.dead)app.goHome();
    };
    this.fb={ja:'ここから いっしょに やってみよう！',en:'Ready to start?',model:true,until:Infinity};
    this.alive(); this.ui = []; this.mood = 'happy'; this.instr = null; this.sfx('win'); this.parts.burst(BOARD.cx, 180, 40);
    const info = unitInfo(start), au = C.unitById[start];
    this.zone = 0; const X = BOARD.cx;
    this.promptDraw = c => {
      text(c, start ? 'よく よめたね！' : 'いっしょに はじめよう！', X, 146, { size: 46, color: INK, font: JP, weight: '900' });
      text(c, start ? `ユニット ${start} から スタート！` : 'さいしょから スタート！', X, 212, { size: 32, color: '#c2541c', font: JP, weight: '900' });
      if (au) { text(c, info.ja, X, 282, { size: 30, color: INK, font: JP, weight: '900' }); text(c, info.en, X, 320, { size: 20, color: INK2, font: UIF, weight: '800' });
        if (info.ex) text(c, info.ex, X, 392, { size: 64, color: '#1f6d94' }); }
    };
    this.ui = [new Btn({x:start && st.pendingStart?824:624,y:460,w:start && st.pendingStart?400:440,h:96,icon:'play',
      label:start && st.pendingStart?'ユニット '+start+' から':'はじめる！',size:34,font:JP,color:'#58c46a',onTap:accept})];
    if(start && st.pendingStart)this.ui.push(new Btn({x:464,y:460,w:330,h:96,
      label:'はじめから',size:32,font:JP,color:'#28698a',onTap:()=>{if(!saving)app.goHome();}}));
  }

  // ------------------------------------------------------------------ finish
  async finish() {
    const { app } = this, C = app.C;
    // Completed answers stay recorded. Time alone cannot complete a lesson.
    const complete = !this.stopped;
    const mark = app.state.bookmark?.lesson===this.spec.id ? app.state.bookmark : null;
    if (mark && complete) delete app.state.bookmark;
    else if (mark) { mark.at=Date.now(); if (this.inStep) noteStop(mark,this.steps); }
    // After a hard visit the same activities open with an example next time.
    if (this.stopped === 'tired') for (const act of this.missed.slice(-4)) delete app.state.seenActs?.[act];
    const isCp = this.spec.kind === 'checkpoint'; let cpRes = null;
    if (isCp && complete) {
      const n = this.results.length, ok = this.results.filter(Boolean).length, cps = (app.state.checkpoints ??= {}), prev = cps[this.spec.cp];
      cpRes = { ok, n, pct: n ? Math.round(100 * ok / n) : 0, at: Date.now() };
      cps[this.spec.cp] = { ...cpRes, best: Math.max(prev?.best ?? 0, cpRes.pct), tries: (prev?.tries ?? 0) + 1 };
    } else if (complete) M.completeLesson(C, app.state, this.spec, Date.now());
    app.state.stats.secondsPlayed += Math.round(this.minutes() * 60);
    const gems = Object.values(app.state.items).filter(i => i.kind === 'gpc' && i.rung >= M.K.mastered && (this.rungsBefore[i.id] ?? 0) < M.K.mastered).map(i => C.gpcs[i.id.slice(4)] ? gLabel(C.gpcs[i.id.slice(4)]) : i.id.slice(4));
    const unitDone = complete && app.state.units[this.spec.unit]?.passed && !this.unitWasPassed;
    // Rewards: every lesson has its own sticker, some units open a hat, the last unit ends the course.
    let sticker = null, celebrate = null;
    if (complete && !isCp) {
      sticker = this.lessonWasDone ? null : stickerOf(C, this.spec.id); markDay(app.state);
      if (unitDone) {
        const stg = (C.course?.stages || []).find(sg => sg.units.includes(this.spec.unit));
        const stageDone = stg && stg.units.filter(u => C.unitById[u]).every(u => M.isUnitPassed(app.state, u));
        const hat = hatsUnlocked(app.state) > this.hatsBefore ? HAT_LIST[hatsUnlocked(app.state)] : null;
        celebrate = { unit: this.spec.unit, stage: stageDone ? stg.id : null, hat, stickers: stickerList(C).filter(s => s.unit === this.spec.unit && app.state.units[s.unit].lessonsDone?.[s.lesson]).map(s => s.pic),
          graduate: this.spec.unit === C.units[C.units.length - 1].id };
      }
    }
    this.sticker = sticker ? { s: sticker.pic, k: 0 } : null;
    const why = isCp || !this.spec.unit || app.state.units[this.spec.unit]?.passed ? '' : needLine(C, M.gateNeeds(C, app.state, this.spec.unit));
    await app.save(true);
    this.alive(); this.ui = []; this.promptDraw = null; this.mood = 'happy';
    this.done = true; this.zone = 0; this.home.visible = false; const X = BOARD.cx;
    const gemObjs = gems.slice(0, 4).map((g, i) => ({ g, y: -80, x: 420 + (i % 2) * 84, ty: 160 + Math.floor(i / 2) * 84, s: 0 }));
    this.overlay = null;
    const goLesson = nx => { this.dead = true; const sp = nx.kind === 'practice' ? practiceSpec(nx.unit) : C.lessons[nx.lessonId]; app.eng.go(new LessonScene(app, sp)); };
    const nxt = (complete && !this.stopped && !isCp) ? M.nextLesson(C, app.state) : (isCp ? M.nextLesson(C, app.state) : null);
    const au = C.units.find(u => u.id === this.spec.unit), us = app.state.units[this.spec.unit] || {};
    const total = au?.lessons.length || 0, doneN = au ? au.lessons.filter(l => us.lessonsDone?.[l.id]).length : 0;
    const newSounds = (this.spec.newGpcs || []).map(g => C.gpcs[g]).filter(Boolean).map(g => gLabel(g)).slice(0, 6);
    const toHome = () => { this.dead = true; app.goHome(); };
    const wide = (label, ic, color, onTap) => new Btn({ x: X - 280, y: 462, w: 560, h: 100, icon: ic, label, size: 38, font: JP, color, onTap });
    this.ui = nxt ? [new Btn({ x: X - 390, y: 462, w: 200, h: 100, icon: 'home', label: 'ホームへ', size: 28, color: '#226788', font: JP, onTap: toHome }),
      new Btn({ x: X - 170, y: 462, w: 560, h: 100, icon: 'play', label: 'つぎの レッスン', size: 40, font: JP, color: '#5bd16f', onTap: () => goLesson(nxt) })]
      : [wide('ホームへ', 'home', '#5bd16f', toHome)];
    if (celebrate) this.ui = [wide('おいわい！', 'sparkle', '#d96731', () => { this.dead = true; app.eng.go(new CelebrateScene(app, celebrate)); })];
    const n = this.results.length, ok = this.results.filter(Boolean).length, sr = this.storiesRead || 0;
    const nStars = isCp ? Math.max(1, Math.round((cpRes?.pct ?? 0) / 34)) : n ? Math.max(1, Math.round((ok / n) * 3)) : 3;
    this.promptDraw = c => {
      const msg = this.stopped === 'tired' ? 'すこし やすもう' : this.stopped === 'time' ? 'きょうは ここまで！' : 'できたね！';
      text(c, msg, X, 132, { size: 52, color: INK, font: JP, weight: '900' });
      starRow(c, X, 226, nStars, 3, 94, (this.t - (this.finT ?? (this.finT = this.t))) * 2.2);
      const parts = [];
      if (cpRes) parts.push(`${cpRes.ok} / ${cpRes.n} せいかい`); else if (n) parts.push(`${ok} / ${n} せいかい`);
      if (sr) parts.push(`えほん ${sr}さつ よんだ`);
      text(c, parts.join('　　'), X, 306, { size: 27, color: INK, font: JP, weight: '900' });
      if (au && !isCp) {
        const line = (str, y, size, color = INK) => { c.font = `900 ${size}px ${JP}`; text(c, str, X, y, { size: Math.min(size, size * 800 / c.measureText(str).width), color, font: JP, weight: '900' }); };
        c.fillStyle = '#dff0ec'; c.beginPath(); c.roundRect(X - 440, 332, 880, 112, 24); c.fill();
        const practice = this.spec.kind === 'practice' && !unitDone && !us.passed;
        const gs = practice ? [...new Map(au.newGpcs.map(g => C.gpcs[g]).filter(g => g && !['suffix', 'silent'].includes(g.type)).map(g => [g.id, g])).values()].slice(0, 6) : [];
        const lbl = `ユニット ${au.id}　${unitInfo(au.id).ja}`; c.font = `900 22px ${JP}`;
        // the unit, with its lessons as dots or, in practice, its sounds as tiles that turn gold
        const dots = gs.length ? gs.length * 54 : total * 28, lw = c.measureText(lbl).width, x0 = X - (lw + 28 + dots) / 2;
        text(c, lbl, x0, 364, { size: 22, color: '#3e646a', font: JP, weight: '900', align: 'left' });
        if (gs.length) gs.forEach((g, i) => { const got = (app.state.items['gpc:' + g.id]?.rung || 0) >= M.K.mastered, tx = x0 + lw + 28 + i * 54;
          slab(c, tx, 344, 48, 42, { r: 10, face: got ? '#ffd24a' : '#ffffff', lip: got ? '#e8a915' : '#b9cfd0', depth: 4 });
          text(c, gLabel(g), tx + 24, 363, { size: gLabel(g).length > 2 ? 15 : 23, color: got ? '#7a5200' : INK2 }); });
        else for (let k = 0; k < total; k++) { c.fillStyle = k < doneN ? '#10806e' : '#b7d4cf'; c.beginPath(); c.arc(x0 + lw + 38 + k * 28, 364, 9, 0, 7); c.fill(); }
        const next = C.unitById[au.id + 1];
        if (practice) line('つぎの ユニットまで　' + why, 412, 25, '#9c4a16');
        else if (unitDone) line(next ? `ユニット クリア！　つぎは ${unitInfo(next.id).ja}` : 'ユニット クリア！', 412, 27, '#9c4a16');
        else if (this.stopped && app.state.bookmark) line('つぎは この つづきから！', 412, 27);
        else if (this.spec.words?.length) line('きょうの ことば　' + this.spec.words.map(w => C.vocab[w].t).join('　'), 412, 28);
        else if (newSounds.length) line('きょうの おと　' + [...new Set(newSounds)].join('　'), 412, 28);
        else if (this.spec.kind === 'practice') line('おもいだせたね！ これからも ちょっとずつ', 412, 25);
        else line(total > doneN ? `あと ${total - doneN}かいで ユニット クリア` : why, 412, 26);
      }
      if (this.sticker) { const k = this.sticker.k; c.save(); c.translate(1186, 178); c.scale(k, k); c.rotate(0.1);
        c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 60, 0, 7); c.fill(); c.strokeStyle = '#ffd24a'; c.lineWidth = 7; c.stroke();
        text(c, this.sticker.s, 0, 4, { size: 66, font: FONT }); c.restore();
        if (k > 0.9) text(c, 'シール ゲット！', 1186, 266, { size: 20, color: '#9c4a16', font: JP, weight: '900' }); }
      if (gemObjs.length) text(c, 'おぼえた おと', 462, 118, { size: 18, color: '#3e646a', font: JP, weight: '900' });
      gemObjs.forEach(o => { c.save(); c.translate(o.x, o.y); c.scale(o.s, o.s); slab(c, -36, -34, 72, 70, { r: 16, face: '#ffd24a', lip: '#e8a915', depth: 6 }); text(c, o.g, 0, 0, { size: o.g.length > 2 ? 26 : o.g.length > 1 ? 34 : 42, color: '#6b4700' }); c.restore(); });
    };
    this.sfx('win'); this.parts.burst(X, 200, 40);
    if (this.sticker) app.eng.tween(this.sticker, { k: 1 }, 600, 'back', 700).then(() => { this.sfx('gem'); this.parts.burst(1186, 178, 16); });
    for (const o of gemObjs) { this.sfx('gem'); await Promise.all([app.eng.tween(o, { y: o.ty, s: 1 }, 600, 'back'), app.eng.wait(250)]); this.parts.burst(o.x, o.ty, 14); }
  }
}

/** A long clue goes on two rows, split at the space nearest its middle. */
const twoRows=s=>{if(s.length<46)return [s];const m=[...s.matchAll(/ /g)].map(x=>x.index).sort((a,b)=>Math.abs(a-s.length/2)-Math.abs(b-s.length/2))[0];return [s.slice(0,m),s.slice(m+1)];};
/** Japanese in one or two centred rows, never wider than its card. */
function drawJa(c, ja, x, y, room, size, color = INK2) {
  const wide = (s, z) => { c.font = `800 ${z}px ${JP}`; return c.measureText(s).width; };
  let rows = [ja];
  if (wide(ja, size) > room) { const cut = [...ja.matchAll(/[ ・]/g)].map(m => m.index).sort((a, b) => Math.abs(a - ja.length / 2) - Math.abs(b - ja.length / 2))[0];
    if (cut != null) rows = [ja.slice(0, cut + (ja[cut] === '・' ? 1 : 0)), ja.slice(cut + 1)]; }
  const z = Math.min(size, Math.floor(size * room / Math.max(...rows.map(r => wide(r, size)))));
  rows.forEach((r, i) => text(c, r, x, y + (i - (rows.length - 1) / 2) * z * 1.2, { size: z, color, font: JP, weight: '800' }));
}

// Give a modelled introduction one new turn, never an open-ended retry loop.
export function introRetry(C,q,unit,rng){
  let next;
  switch(q.act){
    case 'recall-flash':
      next=Q.recallFlash(C,q.gpc,unit,rng,3,q.options[q.answer].word);
      break;
    case 'listen-pick': next=Q.listenPick(C,q.gpc,unit,rng,4);break;
    case 'tricky-choose': next=Q.trickyChoose(C,q.tricky,unit,rng);break;
    case 'heart-build': next=Q.heartBuild(C,q.tricky,unit,rng);break;
    default:return null;
  }
  if(!next)return null;
  if(next.options && next.answer===q.answer && next.options.length>1){
    const i=next.answer,j=(i+1+rng.int(next.options.length-1))%next.options.length;
    [next.options[i],next.options[j]]=[next.options[j],next.options[i]];
    next.answer=j;
  }
  if(next.tray && next.tray.every((t,i)=>t.label===q.tray[i].label)){
    next.tray.push(next.tray.shift());
  }
  return next;
}

// Prefer a new sentence from this unit sharing a word with the model.
export function freshDictation(C,q,ctx,rng){
  const seen=new Set(q.tokens);
  const candidates=C.sentences.filter(s=>s.unit<=ctx.unit && !ctx.used.has(s.text))
    .map(s=>({s,words:tokenize(s.text).map(t=>t.key)}))
    .filter(({words})=>words.join(' ')!==q.tokens.join(' '));
  if(!candidates.length)return null;
  const latest=Math.max(...candidates.map(c=>c.s.unit));
  const pool=candidates.filter(c=>c.s.unit===latest);
  const related=pool.filter(c=>c.words.some(w=>seen.has(w)));
  const {s}=rng.pick(related.length?related:pool);
  ctx.used.add(s.text);
  return Q.dictation(C,s.text,ctx.unit,rng,s.pic);
}


// Match the activity that just ended. Prefer the same spelling pattern or
// a shared sound. No new assessment item, next-unit word or repeated prompt.
export function freshPractice(C,queue,step,ctx,rng){
  const q=queue.at(-1);
  if(!q || q.independent || q.type==='chain' || q.type==='sentence')return null;
  const unit=step.type==='revisit'?Math.max(0,ctx.unit-1):ctx.unit;
  const used=new Set(queue.map(item=>item.word||item.tricky||item.target));
  if(q.act==='recall-flash')return introRetry(C,q,unit,rng);
  if(q.skill==='voc'||q.skill==='name'){
    // Another one of the same kind. A word or a letter comes from this block, since the others may not have been met.
    const at=x=>x.u??x.unit, last=list=>rng.shuffle(list.slice()).sort((a,b)=>at(b)-at(a))[0], met=x=>at(x)<=unit;
    const again=f=>rng.pick([...new Set(queue.map(f).filter(x=>x&&x!==f(q)))]);
    if(q.act==='vocab-gap'){const g=last(C.gapList.filter(g=>met(g)&&!queue.some(x=>x.item==='gap:'+g.text)));return g&&Q.vocabGap(C,g.text,unit,rng);}
    if(q.act==='reply'){const t=last(C.talkList.filter(t=>met(t)&&!queue.some(x=>x.talk===t.id)));return t&&Q.reply(C,t.id,rng);}
    if(q.skill==='name'){const l=again(x=>x.letter);return l?(q.act==='name-pick'?Q.namePick:Q.caseMatch)(C,l,rng,q.big):null;}
    const id=again(x=>x.voc);return id?(q.act==='vocab-hear'?Q.vocabHear:Q.vocabMatch)(C,id,unit,rng):null;
  }
  if(q.act==='listen-pick'){
    const id=rng.pick(q.options.filter(o=>o.gpc!==q.gpc && !queue.some(x=>x.gpc===o.gpc)).map(o=>o.gpc));
    return id?Q.listenPick(C,id,unit,rng):introRetry(C,q,unit,rng);
  }
  if(q.act==='minimal-pair'){
    const pack=C.packs.find(p=>p.id===q.pack);
    const sets=pack.sets.filter(set=>!set.includes(q.target));
    if(!sets.length)return null;
    return Q.minimalPair(C,{...pack,sets},rng);
  }
  if(q.skill==='oral'){
    const make={
      'same-different':()=>Q.sameDifferent(C,rng,C.packs),
      'initial-sound':()=>Q.initialSound(C,rng,step.set),
      syllable:()=>Q.syllableTap(C,rng)
    }[q.act];
    if(!make)return null;
    for(let i=0;i<12;i++){
      const next=make();
      if(next.prompt.audio.join()!==q.prompt.audio.join())return next;
    }
    return null;
  }
  if(q.tricky){
    const make=q.act==='heart-build'?Q.heartBuild:Q.trickyChoose;
    const other=rng.shuffle(C.trickyList.filter(w=>w.release<=unit && !used.has(w.id)))
      .sort((a,b)=>b.release-a.release)[0];
    return other?make(C,other.id,unit,rng):introRetry(C,q,unit,rng);
  }
  const make={'spell-tiles':Q.spellTiles,'blend-choose':Q.blendChoose,
    'read-match':Q.readMatchPicture,'pseudo':Q.pseudoWord,
    'affix-build':Q.affixBuild,'word-sum':Q.wordSum,'syllable-chop':Q.syllableChop}[q.act];
  const source=C.words[q.word];
  if(!make || !source)return null;
  const pool=q.act==='pseudo'?C.sillyAt(unit):C.wordsAt(unit,{names:false,functionWords:false});
  const candidates=pool.filter(w=>!used.has(w.id) &&
    (q.act!=='read-match'||w.pic && w.pic!==source.pic && w.ja!==source.ja) &&
    (q.act!=='syllable-chop'||w.syl?.length>1) &&
    (!['affix-build','word-sum'].includes(q.act)||w.morph));
  const rank=w=>Number(!ctx.used.has(w.id))*2+Number(w.g.some(g=>source.g.includes(g)))+
    Number(!!w.pat?.some(p=>source.pat?.includes(p)))*4;
  const scored=rng.shuffle(candidates).map(w=>({w,score:rank(w)})).sort((a,b)=>b.score-a.score);
  for(const {w} of scored){
    const next=make(C,w.id,unit,rng);
    if(!next)continue;
    ctx.used.add(w.id);
    return next;
  }
  return null;
}
