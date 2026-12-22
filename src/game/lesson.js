import {correction,buildHint,canGuide,nextExample,storyClue} from './coaching.js';
import {Outing} from './outing.js';
import {pool,available,freshCheck} from '../learn/outings.js';
// The lesson runner: turns a planned lesson (steps) into game activities on the canvas.
// Every interaction is a single tap. Evidence is recorded on the FIRST attempt only; a wrong answer shows the
// right one (informational feedback) and the child taps it to continue.
import { W, H, FONT, JP, UIF, text, rr, shade, Btn, Particles, drawUI } from './engine.js';
import { panel, starRow, starShape, cardFace, progress, icon, slab, PAL, INK, INK2 } from './sprites.js';
import { BANK_JA } from './bankja.js';
import { background, flow, tileW, drawTile, speaker, bubble, segmentWord, drawSegments, picText, card, speech } from './ui.js';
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
};

const faceOfCol = hex => hex;
const COLS = ['#ff8a5c', '#4aa3e8', '#58c46a', '#a478e8', '#f2b63c'];

// Measure both rows together. Equal-width sentence gaps avoid giving away word lengths.
export function buildLayout(q){
  const sentence=q.type==='sentence';
  const top=q.prompt.pic?245:202;
  for(let size=sentence?44:78;size>=14;size-=2){
    const slotH=Math.min(sentence?80:120,Math.max(52,size+43));
    const trayItems=q.tray.map(({label},i)=>({label,i,w:Math.max(54,tileW(label,size)),placed:-1,shake:0,st:'idle'}));
    const widest=Math.max(...trayItems.map(t=>t.w));
    const slotItems=q.slots.map((label,i)=>({label,i,w:sentence?widest:Math.max(54,tileW(label,size)),filled:-1,st:'idle'}));
    const row=slotH+12;
    const slots=flow(slotItems,790,top,960,12,row);
    const trayTop=Math.max(365,top+slots+20);
    const tray=flow(trayItems,790,trayTop,960,12,row);
    if(trayTop+tray-12<=580 || size===14)return {size,slotH,slotItems,trayItems};
  }
}

export class LessonScene {
  constructor(app, spec) {
    this.app = app; this.spec = spec; this.ui = []; this.parts = new Particles(); this.t = 0;
    this.mouth = null; this.mood = 'idle'; this.promptDraw = null; this.dead = false; this.speaking = false;
    this.results = []; this.missed = []; this.activeFrom = app.eng?.active || 0; this.stepNo = 0; this.stopped = null; this.overlay = null;
    this.rungsBefore = Object.fromEntries(Object.values(app.state.items).filter(i => i.kind === 'gpc').map(i => [i.id, i.rung]));
    this.unitWasPassed = !!app.state.units[this.spec.unit]?.passed; this.hatsBefore = hatsUnlocked(app.state); this.lessonWasDone = !!app.state.units[this.spec.unit]?.lessonsDone?.[this.spec.id];
  }
  enter() {
    const { app } = this;
    if(this.spec.kind==='library'){
      this.steps=[{type:'story'}];
      this.home=new Btn({x:14,y:12,w:68,h:56,icon:'home',size:30,onTap:()=>this.leave2()});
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
    this.home = new Btn({ x: 14, y: 12, w: 68, h: 56, icon: 'home', size: 30, color: '#e6ebf1', onTap: () => this.leave2() });
    app.fetchAudio?.();
    this.run().catch(e => { if (!this.dead) console.error(e); });
  }
  leave() { this.dead = true; this.stopSpeak(); }
  leave2() { this.dead = true; this.stopSpeak(); this.app.save(true); this.app.goHome(); }
  get eng() { return this.app.eng; }
  get fixed() { return [this.home]; }
  update(dt) {
    this.t += dt;
    this.parts.update(dt);
    const help=this.ui?.find(u=>u.label==='わからない' && u.visible!==false);
    if(help){
      if(this.speaking || !help.enabled)help.since=this.t;
      help.since??=this.t;
      help.pop=this.t-help.since>15?1+.035*Math.sin(this.t*4):1;
    }
  }
  alive() { if (this.dead) throw new Error('dead'); }

  // ------------------------------------------------------------------ drawing
  draw(c) {
    background(c, this.t, 'day');
    this.drawBar(c);
    const hat = hatOf(this.app.state);
    drawMonster(c, 168, 412, 212, { color: this.app.colorHex, mouth: this.mouth, mood: this.introFailed ? 'oops' : this.mood, action: this.speaking ? 'speak' : this.bookDraw ? 'read' : this.demo || this.coachReplay ? 'point' : null, t: this.t, hat, jump: this.jump || 0 });
    if (this.introFailed) speech(c,14,78,282,...(this.soundMissing?INSTR.missing:['おとが でないよ。もういちど！','Tap Mikan to try again.']),'bad');
    else if (this.fb && this.fb.until > this.t) speech(c, 14, 78, 282, this.fb.ja, this.fb.en, this.fb.model ? 'neutral' : this.fb.ok ? 'ok' : 'bad');
    else if (this.bookTip) speech(c, 14, 78, 282, this.bookTip[0], this.bookTip[1]);
    else if (this.instr && INSTR[this.instr]) speech(c, 14, 78, 282, INSTR[this.instr][0], INSTR[this.instr][1]);
    this.bookDraw?.(c);
    this.promptDraw?.(c);
    this.bookOverlay?.(c);
    drawUI(c, [this.home, ...this.ui]);
    this.drawDemo(c);
    if (this.comboShow && this.t - this.comboShow.at < 1.6) {   // "3 in a row!" banner
      const a = this.t - this.comboShow.at, sc = a < 0.25 ? a / 0.25 * 1.15 : a < 0.4 ? 1.15 - (a - 0.25) : 1, fade = a > 1.2 ? 1 - (a - 1.2) / 0.4 : 1;
      c.save(); c.globalAlpha = Math.max(0, fade); c.translate(780, 130); c.scale(sc, sc); c.rotate(-0.05);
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
    progress(c, 98, 26, 1000, 26, this.barFrac);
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
      customDraw:c=>{if(this.coachReplay || repeat)speaker(c,207,201,30,this.speaking,this.t);},
      onTap:()=>{ if(!this.speaking)(this.coachReplay || repeat)?.(); }});
  }
  /** Mikan's own voice, once a line has been recorded (docs/RECORDING.md). Until then the text stands alone. */
  async cue(id,part='start'){
    const key=`ja:${id}_${part}`;
    if(this.app.audio?.manifest?.[key])await this.speak(key);
  }
  helpButton(q, show){
    if(!canGuide(q,this.spec,this.noRecord))return [];
    const button=new Btn({x:38,y:529,w:251,h:62,label:'わからない',font:JP,size:24,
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
      if (step.type === 'meet') { await this.meet(step);
        (this.introduced??=new Set()).add(step.gpc); this.instr = null;
        await this.runQuestions(step);
      }
      else if (step.type === 'story') await this.story(step);
      else if (step.type === 'concept') await this.concept(step);
      else {
        if (step.type === 'heart' && step.intro) for (const w of step.words) await this.heartIntro(w);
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
    if ([3, 5, 8, 12, 16, 20].includes(this.combo)) { this.comboShow = { n: this.combo, at: this.t }; setTimeout(() => this.sfx('gem'), 250); this.parts.burst(780, 120, 30); } Q.applyResult(app.state, app.C, q, res, Date.now(), M.record); this.results.push(!!res.ok); app.save();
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
    const cards = bank.map((b, i) => new Btn({ x: 400 + i * 250, y: 330, w: 230, h: 230, color: '#fff', shadow: false,
      customDraw: (c, u) => {
        const o = cardFace(c, 0, 0, u.w, u.h, 'idle', u.press);
        picText(c, b[1], u.w / 2, 92 + o, 100);
        drawSegments(c, segmentWord(b[0], gLabel(g), pos), u.w / 2, 186 + o, 52, '#ff5a3c', INK, u.w - 24);
      }, onTap: () => intro.ready() ? this.speak('b:' + b[0]) : intro.replay() }));
    const big = new Btn({ x: 520, y: 80, w: 330, h: 230, color: '#fff', shadow: false,
      customDraw: (c, u) => {
        panel(c, 0, 0, u.w, u.h - 6, { r: 44, fill: '#fff6d6', border: '#ffd86b', lip: '#f1c24a' });
        text(c, gLabel(g), u.w / 2, u.h / 2 + 4, { size: gLabel(g).length > 1 ? 150 : 190, color: '#ff5a3c' });
      }, onTap: intro.replay });
    const spk = new Btn({ x: 880, y: 140, w: 110, h: 110, shadow: false, customDraw: (c, u) => speaker(c, 55, 55, 52, this.speaking, this.t), onTap: intro.replay });
    const next = new Btn({ x: 1170, y: 474, w: 172, h: 96, icon: 'play', size: 54, color: '#5bd16f', onTap: () => { if (intro.ready()) done = true; } });
    this.ui = [big, ...(g.type==='silent'?[]:[spk]), ...cards, intro.guide, next];
    this.promptDraw = c => {
      if (step.reteach) icon(c, 'replay', 1040, 130, 56, { color: '#ff9f4a', shadow: 3 });
      next.enabled = intro.ready(); next.pop = intro.ready() ? 1 + Math.sin(this.t * 6) * 0.04 : 1;
      if (this.introFailed) icon(c, 'tap', 968, 242 + Math.sin(this.t * 5) * 7, 60, { color: '#ff9f4a', shadow: 3 });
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

  async heartIntro(id) {
    const { app } = this, t = app.C.tricky[id]; this.mood = 'happy'; this.instr = 'heart'; let done = false;
    const intro = this.introduction('w:'+id);
    const word = new Btn({ x: 400, y: 120, w: 700, h: 210, shadow: false, customDraw: (c, u) => {
      panel(c, 0, 0, u.w, u.h - 6, { r: 40 });
      const letters = t.parts.flatMap(p => p.replace('*', '').split('').map(ch => ({ ch, heart: p.startsWith('*') })));
      c.font = `bold 130px ${FONT}`; const ws = letters.map(l => c.measureText(l.ch).width + 8); const tw = ws.reduce((a, b) => a + b, 0); let x = u.w / 2 - tw / 2;
      letters.forEach((l, i) => { text(c, l.ch, x + ws[i] / 2, 120, { size: 130, color: l.heart ? '#e8365d' : '#23394b' }); if (l.heart) icon(c, 'heart', x + ws[i] / 2, 36, 40, { color: '#ff5a78' }); x += ws[i]; });
    }, onTap: intro.replay });
    const note = new Btn({ x: 400, y: 350, w: 700, h: 120, shadow: false, customDraw: (c, u) => {
      panel(c, 0, 0, u.w, u.h - 6, { r: 30 });
      text(c, t.noteJa, u.w / 2, 40, { size: 30, color: INK, font: JP, weight: '800' });
      text(c, t.noteEn, u.w / 2, 88, { size: 24, color: INK2, font: UIF, weight: '600' });
    }, onTap: intro.replay });
    const next = new Btn({ x: 1170, y: 474, w: 172, h: 96, icon: 'play', size: 54, color: '#5bd16f', onTap: () => { if(intro.ready())done = true; } });
    this.ui = [word, note, intro.guide, next];
    this.promptDraw = () => { next.enabled = intro.ready(); };
    intro.replay();
    await new Promise(r => { const iv = setInterval(() => { if (done || this.dead) { clearInterval(iv); r(); } }, 60); });
    this.alive(); this.stopSpeak(); this.ui = []; this.mood = 'idle';
    this.promptDraw = this.replayIntro = null;
    M.getItem(app.state, M.keys.tricky(id), 'tricky').first ??= Date.now();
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
    return { x: o.x + o.w * 0.78, y: o.y + o.h * 0.72, label: { x: o.x + o.w / 2, y: o.y - 26 } };
  }
  drawDemo(c) {
    const p = this.demoPoint(); if (!p) return;
    const b = Math.abs(Math.sin(this.t * 4)) * 16;
    c.fillStyle = 'rgba(255,200,61,.35)'; c.beginPath(); c.arc(p.x, p.y - 20, 34 + b * 0.6, 0, 7); c.fill();
    icon(c, 'tap', p.x + 18, p.y + 16 + b, 66, { color: '#ff9f4a', shadow: 4 });
    const lbl = this.bld?.guided || this.coachReplay ? 'ここを タップ！' : 'おてほん  Watch me!'; c.font = `900 20px ${JP}`; const w = c.measureText(lbl).width + 32;
    const L = p.label || { x: Math.min(1340-w/2,p.x), y: p.y-this.bld.slotH*.55-19 };
    c.fillStyle = '#ff9f4a'; c.beginPath(); c.roundRect(L.x - w / 2, L.y - 18, w, 36, 18); c.fill();
    text(c, lbl, L.x, L.y + 1, { size: 20, color: '#fff', font: JP, weight: '900' });
  }

  /** Draw the shared prompt area above the answers. */
  makePrompt(q, state) {
    const { app } = this, p = q.prompt || {};
    const replay = new Btn({ x: 500, y: 92, w: 100, h: 100, shadow: false, customDraw: (c, u) => speaker(c, 50, 50, 46, this.speaking, this.t), onTap: () => this.playPrompt(q), visible: !!(p.talk?.length || p.audio?.length) });
    if(p.talk?.length)Object.assign(replay,{x:326,y:132});
    // Either numbered speaker replays the pair in order.
    if (q.act === 'same-different' && p.oral) {
      Object.assign(replay,{x:608,y:82,w:364,h:181,customDraw:()=>{}});
    }
    const lit = i => this.speaking && this.talkIdx === i;
    this.promptDraw = c => {
      if(this.coachReplay && q.act==='syllable'){
        const beats=q.options[q.answer].n;
        for(let i=0;i<beats;i++){
          c.beginPath();c.arc(790+(i-(beats-1)/2)*47,243,14,0,7);
          c.fillStyle=i===Math.floor(this.t*2)%(beats+1)?'#ea7837':'#20736e';c.fill();
        }
      }
      if (q.type === 'choice' || q.type === 'chain') {
        if (p.grapheme) {
          panel(c, 640, 70, 250, 215, { r: 40, fill: '#fff6d6', border: '#ffd86b', lip: '#f1c24a' });
          text(c, p.grapheme, 765, p.context ? 148 : 172, { size: p.grapheme.length > 1 ? 120 : 160, color: '#ff5a3c' });
          if (p.context) drawSegments(c, segmentWord(p.context, 's', 'final'), 765, 245, 54);
          // position cue: a word bar with the start / middle / end lit
          const fin = p.position === 'final', mid = p.position === 'inside';
          for (let i = 0; i < 4; i++) { const on = (mid ? (i === 1 || i === 2) : fin ? i === 3 : i === 0); c.fillStyle = on ? '#d8472b' : 'rgba(0,0,0,.12)'; c.beginPath(); c.roundRect(942 + i * 38, 168, 32, 32, 9); c.fill(); c.fillStyle = on ? '#ff6b4a' : '#fff'; c.beginPath(); c.roundRect(942 + i * 38, 164, 32, 32, 9); c.fill(); }
          text(c, mid ? 'なかの おと' : fin ? 'おわりの おと' : 'はじめの おと', 1032, 228, { size: 26, color: INK, font: JP, weight: '900', stroke: { w: 6, c: 'rgba(255,255,255,.9)' } });
        } else if (p.text) {
          panel(c, 600, 70, 380, 200, { r: 40 });
          { let sz = p.text.length > 4 ? 96 : 120; c.font = `bold ${sz}px ${FONT}`; const mw = c.measureText(p.text).width; if (mw > 340) sz = Math.floor(sz * 340 / mw);
            text(c, p.text, 790, 172, { size: sz, color: INK }); }
        } else if (p.talk) {
          // sound pips: one per sound, lit as each is spoken (by position, never by identity)
          const n = p.talk.length, x0 = 847 - ((n - 1) * 100) / 2;
          for (let i = 0; i < n; i++) { const on = lit(i) || state.revealed, x = x0 + i * 100;
            c.fillStyle = on ? '#dc9a10' : '#2386cc'; c.beginPath(); c.arc(x, 192, 46, 0, 7); c.fill(); c.fillStyle = on ? '#ffc83d' : '#42b4f5'; c.beginPath(); c.arc(x, 185, 46, 0, 7); c.fill();
            icon(c, 'speaker', x, 185, 46, { color: '#fff' }); }
          icon(c, 'listen', 847, 92, 56, { color: '#fff', shadow: 3 });
          if (p.pic && state.revealed) picText(c, p.pic, 1298, 180, 86);
        } else if (q.type === 'chain') {
          const tiles = q.start.map(l => ({ l, w: tileW(l, 70) })); const fill = state.filled;
          let x = 560; const total = tiles.reduce((s, t) => s + t.w + 14, 0) - 14; x = 790 - total / 2;
          tiles.forEach((t, i) => { const isPos = i === q.pos; const label = isPos ? (fill ? q.options[q.answer].label : '?') : t.l;
            drawTile(c, x, 92, t.w, 108, label, { size: 70, state: isPos ? (fill ? 'right' : 'ghost') : 'idle', hot: isPos && !fill }); x += t.w + 14; });
          if (p.pic) picText(c, p.pic, 1040, 146, 90);
        } else if (p.pic) {
          picText(c, p.pic, 790, 150, 130);
        } else if (p.oral && !p.pic && q.act !== 'same-different') {
          icon(c, 'listen', 790, 150, 120, { color: '#fff', shadow: 4 });
        } else if (p.monster) {
          // a silly made-up word: a mystery monster
          drawMonster(c, 790, 170, 130, { color: '#a97cf8', mood: 'think', t: this.t });
          text(c, '?', 880, 96, { size: 70, color: '#fff', font: UIF, weight: '900', stroke: { w: 10, c: '#7a50d0' } });
        } else if (p.oral && q.act === 'same-different') {
          // Oral practice includes invented sounds. Compare by shape without teaching a spelling.
          if(this.coachReplay){
            const same=q.options[q.answer].same;
            for(let i=0;i<2;i++){
              const x=690+i*200;
              c.fillStyle=i&&!same?'#be572c':'#176e69';
              c.beginPath();
              if(i&&!same)c.roundRect(x-16,253,32,32,5);
              else c.arc(x,269,16,0,Math.PI*2);
              c.fill();
            }
            text(c,same?'=':'≠',790,269,{font:UIF,size:40,color:INK});
          }
          // two numbered speakers, lit strictly by play ORDER so the picture never reveals whether the sounds match
          [0, 1].forEach(i => speaker(c, 690 + i * 200, 150, 58, lit(i), this.t));
          [0, 1].forEach(i => text(c, String(i + 1), 690 + i * 200, 232, { size: 34, color: INK, font: UIF, weight: '900', stroke: { w: 7, c: 'rgba(255,255,255,.9)' } }));
          text(c, '?', 790, 150, { size: 80, color: '#ff9f4a', font: UIF, weight: '900', stroke: { w: 10, c: '#fff' } });
        }
      }
    };
    return replay;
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
        this.ui=[new Btn({x:440,y:310,w:540,h:100,font:JP,size:28,label:'おとを オンにして もういちど',onTap:()=>{
          this.ui=[];this.app.audio.muted=false;this.app.audio.unlock();choose('again');
        }}),...(skip && failed>1?[new Btn({x:540,y:440,w:340,h:84,font:JP,size:26,icon:'fwd',label:'つぎへ',color:'#28698a',onTap:()=>choose('skip')})]:[])];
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
    if(q.act==='minimal-pair' && q.options[picked]?.word)
      return this.speak(['w:'+q.options[picked].word,'w:'+right.word],{gap:.55,rate:.9});
    if (q.act === 'read-match') return this.speak('w:' + q.word);
    if (q.prompt.talk) return this.speak([...q.prompt.talk,'w:'+q.word],{gap:.25});
    if (q.prompt.audio?.length) return this.speak(q.prompt.audio,{gap:q.prompt.gap??.18,rate:.9});
    if(q.prompt.after?.length)return this.speak(q.prompt.after);
  }

  askChoice(q) {
    const { app } = this; const n = q.options.length;
    const hasPic = q.options.some(o => o.pic), isTile = !hasPic;
    const naming = (q.act === 'initial-sound' || q.act === 'recall-flash') && q.options.every(o => o.word);
    const long = q.options.some(o => (o.label || '').length > 3);
    const cw = hasPic ? 230 : long ? 280 : 210, ch = hasPic ? 230 : 190, gap = 34, total = n * cw + (n - 1) * gap;
    const x0 = 790 - total / 2 + 60, y0 = hasPic ? 330 : 340;
    const state = { revealed: false, filled: false };
    let first = null, done = false, ready = false, tStart = 0;
    const opts = q.options.map((o, i) => new Btn({ x: x0 + i * (cw + gap), y: y0, w: cw, h: ch, shadow: false, idx: i, st: 'idle', shake: 0, glow: 0,
      customDraw: (c, u) => {
        const dx = Math.sin(u.shake * 40) * 10 * u.shake;
        c.translate(dx, 0);
        const off = cardFace(c, 0, 0, u.w, u.h, u.st === 'right' ? 'right' : u.st === 'wrong' ? 'wrong' : 'idle', u.press, u.glow > 0 && u.st !== 'right');
        const bodyH = u.h - 8;
        if (o.pic) {
          const ja = o.word && (app.C.words[o.word]?.ja || BANK_JA[o.word]);
          picText(c, o.pic, u.w / 2, off + (ja ? bodyH / 2 - 16 : bodyH / 2), ja ? 104 : 120, u.w - 34);
          if (ja) text(c, ja, u.w / 2, off + bodyH - 34, { size: ja.length > 7 ? 22 : 28, color: INK2, font: JP, weight: '800' });
          if (naming && o.word) { c.fillStyle = '#2386cc'; c.beginPath(); c.arc(40, off + 42 + 3, 29, 0, 7); c.fill(); c.fillStyle = '#42b4f5'; c.beginPath(); c.arc(40, off + 42, 29, 0, 7); c.fill(); icon(c, 'speaker', 40, off + 42, 30, { color: '#fff' }); }
        }
        else if (o.icon === 'same' || o.icon === 'diff') {
          const same = o.icon === 'same', col = same ? PAL.Green : PAL.Red;
          c.fillStyle = col[1]; c.beginPath(); c.arc(u.w / 2, off + 66, 46, 0, 7); c.fill(); c.fillStyle = col[0]; c.beginPath(); c.arc(u.w / 2, off + 60, 46, 0, 7); c.fill();
          icon(c, same ? 'equal' : 'notequal', u.w / 2, off + 60, 50, { color: '#fff' });
          text(c, same ? 'おなじ' : 'ちがう', u.w / 2, off + bodyH - 56, { size: 34, color: INK, font: JP, weight: '900' }); text(c, same ? 'same' : 'different', u.w / 2, off + bodyH - 22, { size: 20, color: INK2, font: UIF, weight: '800' });
        }
        else if (o.label.includes('·')) {   // a word split into parts: each part in its own colour with a gap
          const ps = o.label.split('·'), COLS = ['#ff7a3c', '#2f8de0', '#3fae5a']; let sz = 70; c.font = `bold ${sz}px ${FONT}`;
          let tw = ps.reduce((a, p) => a + c.measureText(p).width, 0) + 26 * (ps.length - 1); if (tw > u.w - 36) { sz = Math.floor(sz * (u.w - 36) / tw); c.font = `bold ${sz}px ${FONT}`; tw = ps.reduce((a, p) => a + c.measureText(p).width, 0) + 26 * (ps.length - 1); }
          let x = u.w / 2 - tw / 2;
          ps.forEach((p, i) => { const pw = c.measureText(p).width; text(c, p, x + pw / 2, off + bodyH / 2 + 4, { size: sz, color: COLS[i % 3] }); x += pw;
            if (i < ps.length - 1) { c.fillStyle = '#c9d3dc'; c.beginPath(); c.roundRect(x + 11, off + bodyH / 2 - sz * 0.42, 4, sz * 0.84, 2); c.fill(); x += 26; } });
        }
        else { let sz = o.label.length > 3 ? 78 : o.label.length > 1 ? 100 : 120; c.font = `bold ${sz}px ${FONT}`; const mw = c.measureText(o.label).width; if (mw > u.w - 40) sz = Math.floor(sz * (u.w - 40) / mw); text(c, o.label, u.w / 2, off + bodyH / 2 + 4, { size: sz, color: INK }); }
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
    const help=placement ? [new Btn({x:38,y:529,w:251,h:62,label:'わからない',font:JP,size:24,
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
    const {trayItems,slotItems,slotH,size}=buildLayout(q);
    const cx=790;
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
    const replay = new Btn({ x: 500, y: 92, w: 100, h: 100, shadow: false, customDraw: (c, u) => speaker(c, 50, 50, 46, this.speaking, this.t), onTap: () => this.speak(q.prompt.audio, {}) });
    const hearts = q.hearts || [];
    this.promptDraw = c => {
      if (q.prompt.pic) picText(c, q.prompt.pic, 760, 150, 110);
      else if (!q.prompt.pic && !sentence) icon(c, 'listen', 700, 130, 64, { color: '#fff', shadow: 3 });
      slotItems.forEach((s, i) => {
        drawTile(c, s.x, s.y, s.w, slotH, '', { state: s.st === 'right' ? 'right' : s.st === 'wrong' ? 'wrong' : 'ghost', size });
        if (hearts[i]) icon(c, 'heart', s.x + s.w / 2, s.y - 14, 28, { color: '#ff5a78', shadow: 2 });
      });
      for (const t of trayItems) {
        const dx = Math.sin(t.shake * 40) * 8 * t.shake;
        drawTile(c, t.cx + dx, t.cy, t.w, slotH, t.label, { size, state: t.st === 'idle' ? 'idle' : t.st });
        // empty tray home outline
        if (t.placed >= 0) { c.fillStyle = 'rgba(40,80,120,.12)'; c.beginPath(); c.roundRect(t.x, t.y + 4, t.w, slotH - 6, 24); c.fill(); }
      }
    };
    // hit regions follow tiles
    const sync = () => { tiles.forEach((u, i) => { const t = trayItems[i]; u.x = t.cx; u.y = t.cy; }); };
    this.update = (dt) => { LessonScene.prototype.update.call(this,dt); for (const t of trayItems) if (t.shake > 0) t.shake = Math.max(0, t.shake - dt * 2.2); sync(); };
    this.bld = { trayItems, slotItems, slotH };
    const placement=this.spec.kind==='placement' && !this.placementDemo;
    const help=placement ? [new Btn({x:38,y:529,w:251,h:62,label:'わからない',font:JP,size:24,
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
    const COL = ['#ff8a5c', '#4aa3e8', '#58c46a', '#a478e8'];
    let wi = 0, phase = 0, done = false, anim = 0;   // phase 0 whole word, 1 split, 2 (syl) clap / (morph) joined
    const parts = w => {
      if (step.kind === 'morph') return w.morph;
      const letters = w.g.map(g => C.gpcs[g].g); let k = 0; return w.syl.map(n => { const part = letters.slice(k, k + n).join(''); k += n; return part; });
    };
    const next = new Btn({ x: 1170, y: 474, w: 172, h: 96, icon: 'play', size: 54, color: '#5bd16f', onTap: async () => {
      if (step.kind === 'syl') { if (phase < 2) { phase++; anim = 0; app.eng.tween(this, { _a: 1 }, 1, 'linear'); if (phase === 2) this.speak('w:' + words[wi].id); } else if (++wi >= words.length) done = true; else { phase = 0; this.speak('w:' + words[wi].id); } }
      else { if (phase < 2) { phase++; if (phase === 2) this.speak('w:' + words[wi].id); } else if (++wi >= words.length) done = true; else { phase = 0; this.speak('w:' + words[wi].id); } }
    } });
    const hear = new Btn({ x: 350, y: 85, w: 100, h: 100, shadow: false, customDraw: (c) => speaker(c, 50, 50, 46, this.speaking, this.t), onTap: () => this.speak('w:' + words[wi].id) });
    this.ui = [hear, next];
    this.promptDraw = c => {
      const w = words[Math.min(wi, words.length - 1)], ps = phase === 0 ? [w.t] : parts(w), size = 84;
      panel(c, 330, 70, 860, 400);
      text(c, step.kind === 'syl' ? 'おとの かたまり（シラブル）' : 'ことばの パーツ', 760, 110, { size: 30, color: INK, font: JP, weight: '900' });
      if (w.pic) picText(c, w.pic, 960, 190, 90);
      c.font = `bold ${size}px ${FONT}`;
      const gap = phase === 0 ? 0 : 36, ws = ps.map(p => c.measureText(p).width + 36), plus = step.kind === 'morph' && phase === 1 ? 40 : 0;
      const tw = ws.reduce((a, b) => a + b, 0) + gap * (ps.length - 1) + plus * (ps.length - 1); let x = 760 - tw / 2;
      ps.forEach((p, i) => {
        const lift = phase === 2 && step.kind === 'syl' ? -Math.abs(Math.sin(this.t * 5 + i * 1.6)) * 14 : 0;
        const fam = phase === 0 ? null : faceOfCol(COL[i % COL.length]);
        cardFace(c, x, 250 + lift, ws[i], 138, 'idle', 0, false); if (fam) { c.fillStyle = fam + '22'; c.beginPath(); c.roundRect(x, 250 + lift, ws[i], 130, 28); c.fill(); }
        text(c, p, x + ws[i] / 2, 316 + lift, { size, color: phase === 0 ? INK : COL[i % COL.length] });
        x += ws[i] + gap; if (i < ps.length - 1 && plus) { text(c, '+', x - gap / 2 + plus / 2 - 4, 318, { size: 56, color: '#23394b' }); x += plus; }
      });
      if (step.kind === 'syl' && phase >= 1) text(c, ps.map((_, i) => '👏').join(' ') + '  ' + ps.length, 760, 430, { size: 44 });
      if (step.kind === 'morph' && phase === 2) text(c, w.morph.join(' + ') + ' = ' + w.t, 760, 430, { size: 44, color: '#23394b' });
      if (phase === 0) icon(c, 'tap', 1110, 430 + Math.sin(this.t * 5) * 6, 52, { color: '#ff9f4a', shadow: 3 });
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
      ? [q.line,...q.others].map(n=>({text:book.pages[n-1].text,ok:n===q.line}))
      : [q.answer,...q.distractors].map((o,i)=>({pic:o[0],word:o[1],ja:o[2]||app.C.words[o[1]]?.ja||BANK_JA[o[1]],ok:i===0})));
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
    const btns = opts.map((o, i) => new Btn({ ...(lines?{ x: 380, y: 306 + i * 94, w: 940, h: 84 }:{ x: 470 + i * 285, y: 320, w: 262, h: 240 }), shadow: false, st: 'idle', idx: i,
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
    const passage=new Btn({x:380,y:158,w:940,h:128,customDraw:()=>{},onTap:()=>{if(showing)replay();}});
    this.ui=[...btns,this.coachButton(question),...help,passage,
      new Btn({x:380,y:54,w:940,h:112,customDraw:()=>{},onTap:question})];
    const strip=(c,label,rows)=>{
      panel(c,380,176,940,120,{r:28,fill:'#fff6d6'});
      if(label)text(c,label,447,233,{size:22,color:INK2,font:JP});
      const gap=rows.length>2?36:50, fs=rows.length>2?30:38;
      rows.forEach((line,i)=>drawSegments(c,[{s:line}],902,233+(i-(rows.length-1)/2)*gap,fs,INK,INK,796));
    };
    this.promptDraw=c=>{
      panel(c,380,54,940,114,{r:32});
      speaker(c,435,108,34,this.speaking && !showing,this.t);
      drawSegments(c,[{s:q.q}],890,90,42,INK,INK,800);
      if(q.ja)text(c,q.ja,890,140,{size:24,color:INK2,font:JP,weight:'800'});
      if(showing)strip(c,'p. '+clue.pages.join(', '),clue.lines);
      else if(q.ref)strip(c,'',[book.pages[q.ref-1].text]);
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
    this.alive(); this.ui = []; this.mood = 'happy'; this.instr = null; this.sfx('win'); this.parts.burst(780, 180, 40);
    const info = unitInfo(start), au = C.unitById[start];
    this.promptDraw = c => {
      panel(c, 400, 60, 760, 390);
      text(c, start ? 'よく よめたね！' : 'いっしょに はじめよう！', 780, 112, { size: 46, color: INK, font: JP, weight: '900' });
      text(c, start ? `ユニット ${start} から スタート！` : 'さいしょから スタート！', 780, 178, { size: 32, color: '#ff7a3c', font: JP, weight: '900' });
      if (au) { text(c, info.ja, 780, 250, { size: 30, color: INK, font: JP, weight: '900' }); text(c, info.en, 780, 288, { size: 20, color: INK2, font: UIF, weight: '800' });
        if (info.ex) text(c, info.ex, 780, 360, { size: 64, color: '#42b4f5' }); }
    };
    this.ui = [new Btn({x:start && st.pendingStart?790:530,y:470,w:start && st.pendingStart?380:500,h:96,
      label:start && st.pendingStart?'ユニット '+start+' から':'はじめる  Start',size:34,font:JP,color:'#58c46a',onTap:accept})];
    if(start && st.pendingStart)this.ui.push(new Btn({x:390,y:470,w:370,h:96,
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
    let pos = 0; const gemObjs = gems.slice(0, 4).map((g, i) => ({ g, y: -80, x: 1060, ty: 130 + i * 76, s: 0 }));
    this.overlay = null;
    const goLesson = nx => { this.dead = true; const sp = nx.kind === 'practice' ? practiceSpec(nx.unit) : C.lessons[nx.lessonId]; app.eng.go(new LessonScene(app, sp)); };
    const nxt = (complete && !this.stopped && !isCp) ? M.nextLesson(C, app.state) : (isCp ? M.nextLesson(C, app.state) : null);
    const au = C.units.find(u => u.id === this.spec.unit), us = app.state.units[this.spec.unit] || {};
    const total = au?.lessons.length || 0, doneN = au ? au.lessons.filter(l => us.lessonsDone?.[l.id]).length : 0;
    const newSounds = (this.spec.newGpcs || []).map(g => C.gpcs[g]).filter(Boolean).map(g => gLabel(g)).slice(0, 6);
    const homeBtn = new Btn({ x: 400, y: 470, w: 170, h: 100, icon: 'home', label: 'ホーム', size: 26, color: '#ff9f4a', font: JP, onTap: () => { this.dead = true; app.goHome(); } });
    const nextBtn = nxt && new Btn({ x: 600, y: 470, w: 560, h: 100, icon: 'play', label: 'つぎの レッスン  Next lesson', size: 36, font: JP, color: '#58c46a', onTap: () => goLesson(nxt) });
    this.ui = nextBtn ? [homeBtn, nextBtn] : [new Btn({ x: 480, y: 470, w: 600, h: 100, icon: 'home', label: 'ホームへ  Home', size: 38, font: JP, color: '#58c46a', onTap: () => { this.dead = true; app.goHome(); } })];
    if (celebrate) this.ui = [new Btn({ x: 480, y: 470, w: 600, h: 100, label: '🎉 おいわい！  ホーム', size: 36, font: JP, color: '#ff9f4a', onTap: () => { this.dead = true; app.eng.go(new CelebrateScene(app, celebrate)); } })];
    this.promptDraw = c => {
      panel(c, 400, 60, 760, 390);
      const msg = this.stopped === 'tired' ? 'すこし やすもう 😴' : this.stopped === 'time' ? 'きょうは ここまで！ 🌙' : 'できたね！ 🎉';
      text(c, msg, 780, 105, { size: 50, color: '#23394b', font: JP });
      const n = this.results.length, ok = this.results.filter(Boolean).length, sr = this.storiesRead || 0;
      const nStars = isCp ? Math.max(1, Math.round((cpRes?.pct ?? 0) / 34)) : n ? Math.max(1, Math.round((ok / n) * 3)) : 3;
      starRow(c, 780, 185, nStars, 3, 80, (this.t - (this.finT ?? (this.finT = this.t))) * 2.2);
      const parts = [];
      if (cpRes) parts.push(`${cpRes.ok} / ${cpRes.n} せいかい`); else if (n) parts.push(`${ok} / ${n} せいかい`);
      if (sr) parts.push(`えほん ${sr}かい よんだ`);
      text(c, parts.join('  ·  '), 780, 250, { size: 28, color: INK, font: JP, weight: '900' });
      if (au && !isCp) {
        const ui = unitInfo(au.id);
        text(c, `Unit ${au.id}  ${ui.ja}`, 780, 296, { size: 22, color: INK2, font: JP, weight: '900' });
        if (this.spec.kind === 'practice' && !unitDone && !us.passed) {
          // gold = secure. All gold unlocks the next unit: this is why practice lessons happen
          const gs = au.newGpcs.map(g => C.gpcs[g]).filter(g => g && !['suffix', 'silent'].includes(g.type)).slice(0, 8), tw = 58;
          gs.forEach((g, i) => { const got = (app.state.items['gpc:' + g.id]?.rung || 0) >= M.K.mastered, tx = 780 + (i - (gs.length - 1) / 2) * (tw + 10) - tw / 2;
            slab(c, tx, 314, tw, 50, { r: 12, face: got ? '#ffd24a' : '#eef3f8', lip: got ? '#e8a915' : '#c9d4df', depth: 5 });
            text(c, gLabel(g), tx + tw / 2, 336, { size: gLabel(g).length > 2 ? 18 : 26, color: got ? '#7a5200' : INK2 }); });
          text(c, 'つぎの ユニットまで　' + why, 780, 398, { size: 24, color: '#b36b00', font: JP, weight: '900' });
        } else {
          for (let k = 0; k < total; k++) { c.fillStyle = k < doneN ? '#58c46a' : '#d5dde4'; c.beginPath(); c.arc(780 + (k - (total - 1) / 2) * 34, 330, 11, 0, 7); c.fill(); }
          if (unitDone) { const nu = C.unitById[au.id + 1]; text(c, '🎊 ユニット クリア！ Unit complete!', 780, 378, { size: 30, color: '#b36b00', font: JP, weight: '900' });
            if (nu) text(c, `つぎは：${unitInfo(nu.id).ja}`, 780, 418, { size: 22, color: INK2, font: JP, weight: '900' }); }
          else if (this.stopped && app.state.bookmark) text(c, 'つぎは この つづきから！  To be continued', 780, 378, { size: 28, color: '#2d4a5e', font: JP, weight: '900' });
          else if (newSounds.length) text(c, 'きょうの おと： ' + newSounds.join('  '), 780, 378, { size: 28, color: '#2d4a5e', font: JP, weight: '900' });
          else if (this.spec.kind === 'practice') text(c, 'おもいだせたね！ これからも ちょっとずつ', 780, 378, { size: 24, color: INK2, font: JP, weight: '900' });
          else text(c, total > doneN ? `あと ${total - doneN} レッスンで ユニット クリア` : why, 780, 378, { size: 22, color: INK2, font: JP, weight: '900' });
        }
      }
      if (this.sticker) { const k = this.sticker.k; c.save(); c.translate(500, 150); c.scale(k, k); c.rotate(-0.12);
        c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 50, 0, 7); c.fill(); c.strokeStyle = '#ffd24a'; c.lineWidth = 6; c.stroke();
        text(c, this.sticker.s, 0, 3, { size: 56, font: FONT }); c.restore();
        if (k > 0.9) text(c, 'シール ゲット！', 500, 218, { size: 18, color: '#b36b00', font: JP, weight: '900' }); }
      gemObjs.forEach(o => { c.save(); c.translate(o.x + 40, o.y); c.scale(o.s * 0.5, o.s * 0.5); c.fillStyle = '#7be0ad'; c.beginPath(); c.moveTo(0, -60); c.lineTo(55, -15); c.lineTo(35, 55); c.lineTo(-35, 55); c.lineTo(-55, -15); c.closePath(); c.fill(); c.lineWidth = 6; c.strokeStyle = '#fff'; c.stroke(); text(c, o.g, 0, 0, { size: o.g.length > 1 ? 52 : 68, color: '#175d3b' }); c.restore(); });
    };
    this.sfx('win'); this.parts.burst(780, 200, 40);
    if (this.sticker) app.eng.tween(this.sticker, { k: 1 }, 600, 'back', 700).then(() => { this.sfx('gem'); this.parts.burst(500, 150, 16); });
    for (const o of gemObjs) { this.sfx('gem'); await Promise.all([app.eng.tween(o, { y: o.ty, s: 1 }, 600, 'back'), app.eng.wait(250)]); this.parts.burst(o.x + 40, o.ty, 14); }
  }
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
