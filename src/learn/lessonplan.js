// Lesson planner (pure). Blueprint "Standard lesson template": warm-up retrieval -> sound focus ->
// new GPC -> blend -> encode -> tricky word -> connected text -> dictation -> close.
// Lessons are DATA (units.json) + this template; questions are generated lazily (adaptive).
import * as M from './mastery.js';
import * as Q from './questions.js';

const MAX_NEW = 2;   // blueprint pseudocode: maxNew = 2 (Stage 0-1)

/** Describe a lesson as an ordered list of steps. State is read for review/reteach decisions only. */
export function planLesson(C, state, lessonSpec, rng, now = Date.now()) {
  const steps = C.unitById[lessonSpec.unit]?.vocab ? planTopic(C, state, lessonSpec) : planLetters(C, state, lessonSpec, rng, now);
  return addNames(state, lessonSpec, steps, now);
}

/** Units 39 on: words for meaning, everyday questions and a longer book. One sound review keeps the code alive. */
function planTopic(C, state, spec) {
  // After the course these lessons are the only review, so sounds take a larger share.
  const u = C.unitById[spec.unit], after = spec.kind === 'practice' && M.isUnitPassed(state, u.id), steps = [{ type: 'retrieval', n: after ? 8 : spec.kind === 'practice' ? 4 : 2, keep: true }];
  if (spec.kind === 'topic') {
    steps.push({ type: 'vocab', n: 2 });
    for (let i = 0, left = spec.words.length; left > 0;) { const n = left % 3 && left > 3 ? 4 : Math.min(3, left); steps.push({ type: 'words', words: spec.words.slice(i, i + n), intro: true }); i += n; left -= n; }
    steps.push({ type: 'gap', texts: spec.gaps }, { type: 'reply', talk: spec.talk }, { type: 'dictation', n: 1 });
  } else {
    // The books of this unit, or in extra practice whatever the unit still needs.
    steps.push({ type: 'vocab', n: spec.kind === 'practice' || !(spec.stories?.length > 1) ? 10 : 5 });
    const us = M.unitState(state, u.id), books = spec.kind !== 'practice' ? spec.stories || [] : after ? [{ id: oldestBook(C, state), read: 1 }]
      : u.stories.flatMap(id => [...(us.stories[id]?.decoded ? [] : [{ id, read: 1 }]), ...(us.stories[id]?.q === true ? [] : [{ id, read: 3 }])]).slice(0, 2);
    for (const s of books) steps.push({ type: 'story', story: s.id, read: s.read, ...(after ? { unit: C.stories[s.id].unit } : {}) });
    const talk = C.talkList.filter(t => t.u === u.id).sort((a, b) => (state.items['talk:' + a.id]?.last || 0) - (state.items['talk:' + b.id]?.last || 0));
    steps.push({ type: 'reply', talk: talk.slice(0, 2).map(t => t.id) });
    if (books.length < 2) steps.push({ type: 'dictation', n: 1 });
  }
  steps.push({ type: 'close' });
  addWeak(C, state, spec, steps); addPattern(C, state, spec, steps);
  return steps;
}
function oldestBook(C, state) {
  const last = b => Math.max(0, ...Object.values(state.units[b.unit]?.stories?.[b.id]?.reads || {}));
  return C.storyList.filter(b => M.isUnitPassed(state, b.unit)).sort((a, b) => last(a) - last(b) || b.unit - a.unit)[0].id;
}

/** Letter names: a new set of four in each lesson from Unit 7 until all are met, then two in review. */
export const NAMES_FROM = 7;
function addNames(state, spec, steps, now) {
  if (spec.unit < NAMES_FROM || !['teach', 'consolidate', 'practice', 'topic', 'topicread'].includes(spec.kind)) return steps;
  const met = metNames(state), next = Q.NAME_SETS.find(set => set.some(l => !met.includes(l)));
  const step = next ? { type: 'names', letters: next, intro: true, keep: true } : ['teach', 'topic'].includes(spec.kind) ? null : { type: 'names', letters: weakNames(state, now), keep: true };
  if (step?.letters.length) steps.splice(steps.findLastIndex(s => ['revisit', 'retrieval', 'weak', 'oldpat'].includes(s.type)) + 1, 0, step);
  return steps;
}
const metNames = state => [...new Set([...(state.names || []), ...Object.keys(state.items).filter(k => k.startsWith('name:')).map(k => k.slice(5))])];
// Known names rest for three weeks, so a child who has them all is not asked in every lesson.
const weakNames = (state, now) => metNames(state).map(l => state.items['name:' + l] || { id: 'name:' + l, rung: 0, last: 0 })
  .filter(i => i.rung < 4 || now - i.last > 21 * 24 * M.HOUR).sort((a, b) => a.rung - b.rung || a.last - b.last).slice(0, 2).map(i => i.id.slice(5));

function planLetters(C, state, lessonSpec, rng, now) {
  const steps=planRaw(C,state,lessonSpec,rng,now);
  const u=C.unitById[lessonSpec.unit];
  const index=u.lessons.findIndex(l=>l.id===lessonSpec.id);
  if(index<0){
    if(lessonSpec.kind==='practice'){addWeak(C,state,lessonSpec,steps);addPattern(C,state,lessonSpec,steps);}
    return budget(steps,lessonSpec.kind);
  }
  // A unit can introduce several listening contrasts. Allocate each to a
  // different teaching lesson instead of always selecting the first pack.
  const pack=C.packs.filter(p=>p.unit===u.id)[index];
  const contrast=steps.find(s=>s.type==='minpair');
  if(pack && contrast)Object.assign(contrast,{pack:pack.id,intro:true,n:2,keep:true});
  if(lessonSpec.newPats?.length){
    const blend=steps.find(s=>s.type==='blend');
    Object.assign(blend,{type:'patterns',pats:lessonSpec.newPats,n:2*lessonSpec.newPats.length,keep:true});
  }
  // Spread the previous unit's targets across later visits. This opportunity
  // is independent of item scores, so even a fully assisted item comes back.
  if(u.id>0){
    const skills=unitSkills(C,C.unitById[u.id-1]).filter((_,i)=>i%u.lessons.length===index);
    if(skills.length)steps.unshift({type:'revisit',skills,n:skills.length,keep:true});
  }
  addWeak(C,state,lessonSpec,steps);
  addPattern(C,state,lessonSpec,steps);
  addBook(C,state,lessonSpec,steps,now);
  return budget(steps,lessonSpec.kind);
}

// One weak skill per visit, after the warm-up and before anything new.
export function weakStep(C,state,spec){
  if(['oral','checkpoint','topicread'].includes(spec.kind))return null;
  const skill=M.weakSkills(C,state,spec.unit).find(w=>!spec.newGpcs?.includes(w.id.slice(4)) &&
    !spec.newTricky?.includes(w.id.slice(3)) && canDrill(C,w,spec.unit));
  return skill?{type:'weak',id:skill.id,strand:skill.strand,n:C.unitById[spec.unit]?.vocab?2:3,keep:true}:null;
}
function addWeak(C,state,spec,steps){
  const step=weakStep(C,state,spec);
  if(!step)return;
  const at=steps.findLastIndex(s=>['revisit','retrieval'].includes(s.type))+1;
  steps.splice(at,0,step);
}
// Clusters, syllables and word parts: bring back the one left longest.
function addPattern(C,state,spec,steps){
  if(!['teach','consolidate','practice','topic'].includes(spec.kind))return;
  const last=p=>state.items['pat:'+p]?.last||0;
  // Word parts have few units left after them, so from Unit 34 they get a turn of their own.
  const parts=p=>/^(af|sy):/.test(p);
  const old=C.units.filter(u=>u.id<spec.unit-1).flatMap(u=>u.newPatterns||[]).sort((a,b)=>last(a)-last(b));
  if(!old.length)return;
  const at=steps.findLastIndex(s=>['revisit','retrieval','weak'].includes(s.type))+1;
  const pick=spec.kind==='topic'?old.filter(parts).slice(0,steps.some(s=>s.type==='weak')?1:2):[old.find(p=>!parts(p)),...old.filter(parts).slice(0,spec.unit>=36?3:1)].filter(Boolean);
  steps.splice(at,0,...pick.map(pat=>({type:'oldpat',pat,n:1,keep:true})));
}
// Teaching lessons have no book of their own. Finish with an earlier one, the
// longest unread first, so rereading is spread over weeks and not one afternoon.
function addBook(C,state,spec,steps,now,anywhere=false){
  if(spec.kind!=='teach' && !anywhere)return;
  const books=[];
  for(let u=anywhere?1:Math.max(1,spec.unit-4);u<spec.unit;u++)for(const id of C.unitById[u].stories){
    const last=Math.max(0,...Object.values(state.units[u]?.stories?.[id]?.reads||{}));
    if(now-last>=M.K.delayHours*M.HOUR)books.push({id,u,last});
  }
  books.sort((a,b)=>a.last-b.last || b.u-a.u);
  if(books.length)steps.splice(steps.length-1,0,{type:'story',story:books[0].id,read:2,unit:books[0].u});
}

// Practise the strand that is weak, on words the learner can already read.
const drillWords=(C,id,strand,unit)=>{
  const key=id.slice(id.indexOf(':')+1), pat=id.startsWith('pat:');
  const pool=strand==='transfer'?C.sillyAt(unit):C.wordsAt(unit,{names:false,functionWords:false});
  return pool.filter(w=>pat?w.pat?.includes(key):w.g.includes(key));
};
function drill(C,id,strand,word,unit,rng){
  const key=id.slice(id.indexOf(':')+1);
  if(id.startsWith('tr:'))return strand==='spell'?Q.heartBuild(C,key,unit,rng):Q.trickyChoose(C,key,unit,rng);
  if(strand==='recog')return Q.listenPick(C,key,unit,rng);
  if(strand==='recall'||(strand==='retention'&&id.startsWith('gpc:')))return Q.recallFlash(C,key,unit,rng);
  if(strand==='transfer')return Q.pseudoWord(C,word.id,unit,rng);
  if(strand==='spell')return key.startsWith('af:')&&Q.wordSum(C,word.id,unit,rng)||Q.spellTiles(C,word.id,unit,rng);
  return key.startsWith('sy:')&&word.syl?Q.syllableChop(C,word.id,unit,rng):Q.blendChoose(C,word.id,unit,rng);
}
const byWord=(id,strand)=>!id.startsWith('tr:') && (['blend','spell','transfer'].includes(strand)||id.startsWith('pat:'));
const canDrill=(C,{id,strand},unit)=>!byWord(id,strand)||drillWords(C,id,strand,unit).length>=2;
function weakQuestions(C,step,unit,rng,ctx){
  const {id,strand,n}=step, out=[];
  if(byWord(id,strand)){
    const fresh=w=>ctx.used.has(w.id)?1:0;
    const words=rng.shuffle(drillWords(C,id,strand,unit)).sort((a,b)=>fresh(a)-fresh(b)||a.g.length-b.g.length);
    for(const w of words){
      if(out.length===n)break;
      const q=drill(C,id,strand,w,unit,rng);
      if(q){ctx.used.add(w.id);out.push(q);}
    }
  }else for(let i=0;i<n;i++){
    const q=drill(C,id,strand,null,unit,rng);
    if(q)out.push(q);
  }
  // Mikan shows the first one. The rest are the learner's own.
  if(out.length>1)out[0].model=true;
  return out;
}

// Short lessons: a Japanese 7-10 year old manages ~15-20 questions (about 8-10 minutes) comfortably.
// Step sizes are scaled down to fit; the mastery scheduler simply needs more (shorter) lessons.
const TARGET = { teach: 20, consolidate: 18, practice: 18, story: 10, review: 10 };
export const MEET_Q = 3;
function budget(steps, kind) {
  const target = TARGET[kind]; if (!target) return steps;
  const size = st => st.type === 'meet' ? MEET_Q : st.type === 'heart' ? st.words.length * 2 : st.type === 'dictation' ? 1 : (st.n || 0);
  const isFixed = st => st.keep || ['meet', 'heart', 'dictation'].includes(st.type);
  const fixed = steps.filter(isFixed).reduce((a, st) => a + size(st), 0);
  const flex = steps.filter(st => st.n && !isFixed(st));
  const flexTot = flex.reduce((a, st) => a + st.n, 0); const room = Math.max(flex.length, target - fixed);
  if (flexTot > room) { const f = room / flexTot; for (const st of flex) st.n = Math.max(st.type === 'retrieval' ? 3 : 1, Math.round(st.n * f)); }
  return steps;
}

function planRaw(C, state, lessonSpec, rng, now) {
  const { kind, unit } = lessonSpec;
  const u = C.unitById[unit];
  const steps = [];
  const packs = C.packs.filter(p => p.unit <= unit);
  const seenAny = Object.values(state.items).some(i => i.kind === 'gpc' && i.a.length);
  const retr = (n) => steps.push({ type: 'retrieval', n });

  if (kind === 'checkpoint') {   // end-of-stage check-up: transfer to unseen words first, then real words, spelling, one story
    steps.push({ type: 'pseudo', n: 8, focus: [], pats: null });
    steps.push({ type: 'blend', n: 8, focus: [], pats: null });
    steps.push({ type: 'spell', n: 4, focus: [], pats: null });
    const sid = (u.stories || [])[0];
    if (sid && lessonSpec.withStory) steps.push({ type: 'story', story: sid, read: 1 });
    steps.push({ type: 'close' });
    return steps;
  }

  if (kind === 'oral') {
    const set = lessonSpec.oralSet || 1;
    // each listening lesson is a different mix and short, so it never feels like the same quiz again
    if (set === 1) steps.push({ type: 'samediff', n: 5 }, { type: 'syllable', n: 3 });
    else if (set === 2) steps.push({ type: 'initial', n: 5, set: 1 }, { type: 'initial', n: 3, set: 2 });
    else steps.push({ type: 'initial', n: 4, set: 3 }, { type: 'samediff', n: 3 }, { type: 'syllable', n: 3 });
    steps.push({ type: 'close' });
    return steps;
  }

  if (kind === 'teach' && lessonSpec.newPats?.length) {
    // cluster lesson (no new letter-sounds): hear the extra-vowel contrast, then blend/spell words with the pattern
    const pats = lessonSpec.newPats;
    retr(6);
    const firstTime = (u.newPatterns || []).every(pt => !(state.items['pat:' + pt]?.a?.length));
    if (firstTime && u.syl) steps.push({ type: 'concept', kind: 'syl', n: 3 });
    if (firstTime && u.morph) steps.push({ type: 'concept', kind: 'morph', n: 3 });
    const pk = packs.filter(p => p.unit === unit)[0];
    if (pk) steps.push({ type: 'minpair', pack: pk.id, n: 5 });
    steps.push({ type: 'blend', n: 5, focus: [], pats });
    steps.push({ type: 'spell', n: 4, focus: [], pats });
    steps.push({ type: 'readmatch', n: 2, focus: [], pats });
    if (u.syl) steps.push({ type: 'syllchop', n: 4, pats });
    if (u.morph) steps.push({ type: 'wordsum', n: 3, pats }, { type: 'affix', n: 2, pats });
    if (C.sillyAt(unit).length >= 3) steps.push({ type: 'pseudo', n: 3, focus: [], pats });
    const tr = lessonSpec.newTricky || [];
    if (tr.length) steps.push({ type: 'heart', words: tr, intro: true });
    if (C.sentences.some(x => x.unit <= unit)) steps.push({ type: 'dictation', n: 1 });
    steps.push({ type: 'close' });
    return steps;
  }

  if (kind === 'teach') {
    if (seenAny) retr(6);
    const pack = packs.length ? packs.filter(p => p.unit === unit)[0] || rng.pick(packs) : null;
    if (pack) steps.push({ type: 'minpair', pack: pack.id, n: 5 });
    const reteach = state.reteach.filter(id => id.startsWith('gpc:')).map(id => id.slice(4)).filter(g => !lessonSpec.newGpcs.includes(g) && C.gpcs[g] && !['suffix', 'silent'].includes(C.gpcs[g].type)).slice(0, 1);
    for (const g of lessonSpec.newGpcs.slice(0, MAX_NEW + 2)) steps.push({ type: 'meet', gpc: g });
    for (const g of reteach) steps.push({ type: 'meet', gpc: g, reteach: true });
    steps.push({ type: 'blend', n: 4, focus: lessonSpec.newGpcs });
    steps.push({ type: 'spell', n: 3, focus: lessonSpec.newGpcs });
    steps.push({ type: 'readmatch', n: 2, focus: lessonSpec.newGpcs });
    if (unit >= 2) steps.push({ type: 'chain', n: 2, focus: lessonSpec.newGpcs });
    if (C.sillyAt(unit).length >= 3) steps.push({ type: 'pseudo', n: 3, focus: lessonSpec.newGpcs });
    const tr = lessonSpec.newTricky || [];
    if (tr.length) steps.push({ type: 'heart', words: tr, intro: true });
    if (C.sentences.some(s => s.unit <= unit)) steps.push({ type: 'dictation', n: 1 });
    steps.push({ type: 'close' });
    return steps;
  }

  if (kind === 'consolidate' || kind === 'practice') {
    // review sized to what is still weak in this unit, so a big unit (7-8 new sounds) is not left half-practised
    const weak = (u.newGpcs || []).filter(g => M.rungOf(state, M.keys.gpc(g)) < M.K.mastered).length;
    steps.push({ type: 'retrieval', n: Math.min(12, Math.max(6, weak * 3)), keep: true });
    const pack = dueContrast(state, packs, rng);
    if (pack) steps.push({ type: 'minpair', pack: pack.id, n: 4 });
    if (kind === 'consolidate' && unit >= 8) steps.push({ type: 'beats', n: 2, keep: true });
    steps.push({ type: 'blend', n: 3, focus: u.newGpcs, pats: u.newPatterns, weak: true });
    steps.push({ type: 'readmatch', n: 3, focus: u.newGpcs, pats: u.newPatterns });
    if (u.newGpcs.length) steps.push({ type: 'chain', n: 3, focus: u.newGpcs });
    steps.push({ type: 'spell', n: 3, focus: u.newGpcs, pats: u.newPatterns, weak: true });
    if (u.syl) steps.push({ type: 'syllchop', n: 4, pats: u.newPatterns });
    if (u.morph) steps.push({ type: 'wordsum', n: 3, pats: u.newPatterns }, { type: 'affix', n: 2, pats: u.newPatterns });
    if (C.sillyAt(unit).length >= 3) steps.push({ type: 'pseudo', n: 5, focus: u.newGpcs, pats: u.newPatterns });
    for (const s of lessonSpec.stories || []) steps.push({ type: 'story', story: s.id, read: s.read });
    if (kind === 'practice' && M.isUnitPassed(state, unit)) addBook(C, state, lessonSpec, steps, now, true);   // chosen freely: one older book
    else if (kind === 'practice') {   // gate needs stories read well and questions answered: offer them again if still unmet
      const us = M.unitState(state, unit);
      for (const id of u.stories || []) {
        const rec = us.stories[id];
        if (!rec?.decoded) steps.push({ type: 'story', story: id, read: 1 });
        if (rec?.q !== true) steps.push({ type: 'story', story: id, read: 3 });
      }
    }
    const trk = C.trickyList.filter(t => t.release <= unit).map(t => t.id);
    if (trk.length) steps.push({ type: 'heart', words: trk.slice(-2), intro: false });
    if (C.sentences.some(s => s.unit <= unit)) steps.push({ type: 'dictation', n: 1 });
    steps.push({ type: 'close' });
    return steps;
  }

  // 'story' / 'review' lessons: connected text, with brief retrieval and transfer probes around it
  retr(Math.min(10, 4 + 2 * (u.newGpcs || []).filter(g => M.rungOf(state, M.keys.gpc(g)) < M.K.mastered).length));
  for (const s of lessonSpec.stories || []) steps.push({ type: 'story', story: s.id, read: s.read });
  if (C.sillyAt(unit).length >= 3) steps.push({ type: 'pseudo', n: 4, focus: u.newGpcs, pats: u.newPatterns });
  steps.push({ type: 'spell', n: 2, focus: u.newGpcs, pats: u.newPatterns, weak: true });
  steps.push({ type: 'dictation', n: 1 });
  steps.push({ type: 'close' });
  return steps;
}

// The listening contrast that needs another turn: weakest first, then longest unheard.
function dueContrast(state, packs, rng) {
  const score = p => { const a = state.items[M.keys.pack(p.id)]?.a.slice(-8) || []; return a.length ? a.filter(x => x.ok).length / a.length + 0.2 * rng.next() : 0.75; };
  const last = p => state.items[M.keys.pack(p.id)]?.last || 0;
  return packs.map(p => ({ p, s: score(p), t: last(p) })).sort((a, b) => a.s - b.s || a.t - b.t)[0]?.p || null;
}

// ------------------------------------------------------------------ question builders per step
// Blueprint: errors influence future practice; mastery needs evidence of a specific kind per rung.
// Evidence a GPC needs next, by its current rung (0..6): recog -> recall -> apply -> transfer -> speed -> review.
export const NEEDS = ['recog', 'recall', 'apply', 'transfer', 'recall', 'apply', 'apply'];
const needScore = (state, g, req) => { const r = M.rungOf(state, M.keys.gpc(g)); return r === req ? 1 : r < req ? 0.5 : 0.1; };

function pickWords(C, state, unit, focus, n, rng, ctx, { req = 2, pictured = false, silly = false, pats = null, syl = false, morph = false } = {}) {
  let pool = silly ? C.sillyAt(unit) : C.wordsAt(unit, { names: false, functionWords: false });
  // Unit 1 has only a handful of words (s a m t): widen to names and small function words rather than starve practice.
  if (!silly && pool.filter(w => !pictured || w.pic).length < 6) pool = C.wordsAt(unit, { names: !pictured, functionWords: !pictured });
  if (pictured) pool = pool.filter(w => w.pic);
  if (syl) pool = pool.filter(w => w.syl);
  if (morph) pool = pool.filter(w => w.morph);
  const fresh = pool.filter(w => !ctx.used.has(w.id));
  const base = fresh.length >= Math.min(n, pool.length) ? fresh : pool;
  const scored = base.map(w => ({ w, s: w.g.reduce((a, g) => a + needScore(state, g, req) * (focus?.includes(g) ? 1.5 : 1), 0) / Math.sqrt(w.g.length) + rng.next() * 0.6 + (pats?.length && w.pat?.some(p => pats.includes(p)) ? 4 : 0) }))
    .sort((a, b) => b.s - a.s).map(o => o.w);
  const out = scored.slice(0, n);
  out.forEach(w => ctx.used.add(w.id));
  return out;
}

/** One question that gives GPC `g` the evidence its next rung needs. */
function questionForGpc(C, state, g, unit, rng, ctx) {
  const it = state.items[M.keys.gpc(g)];
  const rung = it ? it.rung : 0;
  // Check a skipped sound with recall. Start at recognition only if that fails.
  if (rung < 2 && M.assumed(C, state, M.keys.gpc(g))) return Q.recallFlash(C, g, unit, rng, 4);
  const need = NEEDS[Math.min(rung, 6)];
  if (need === 'recog') return Q.listenPick(C, g, unit, rng, 3);
  if (need === 'recall') return Q.recallFlash(C, g, unit, rng, rung >= 2 ? 4 : 3);
  const withG = (pool) => pool.filter(w => w.g.includes(g));
  if (need === 'transfer') {
    const sw = withG(C.sillyAt(unit)).filter(w => !ctx.used.has(w.id));
    const any = sw.length ? sw : withG(C.sillyAt(unit));
    if (any.length) { const w = rng.pick(any); ctx.used.add(w.id); return Q.pseudoWord(C, w.id, unit, rng); }
  }
  // application evidence: rotate blend / spell / read-match so the 2-activity-types rule is met
  let words = withG(C.wordsAt(unit, { names: false, functionWords: false }));
  if (!words.length) words = withG(C.wordsAt(unit));
  if (!words.length) return Q.listenPick(C, g, unit, rng, 3);
  const fresh = words.filter(w => !ctx.used.has(w.id));
  const w = rng.pick(fresh.length ? fresh : words); ctx.used.add(w.id);
  ctx.rot = (ctx.rot || 0) + 1;
  // Practise whichever side of reading and spelling is behind.
  const side = s => M.strandOf(it, s).status === 'weak';
  const kinds = side('spell') && !side('blend') ? ['spell'] : side('blend') && !side('spell') ? ['blend', 'readmatch'] : ['blend', 'spell', 'readmatch'];
  for (let k = 0; k < kinds.length; k++) {
    const kind = kinds[(ctx.rot + k) % kinds.length];
    const q = kind === 'blend' ? Q.blendChoose(C, w.id, unit, rng) : kind === 'spell' ? Q.spellTiles(C, w.id, unit, rng)
      : (w.pic ? Q.readMatchPicture(C, w.id, unit, rng) : null);
    if (q) return q;
  }
  return Q.blendChoose(C, w.id, unit, rng);
}

/** Explicit targets taught by the unit, including contrast packs. */
export function unitSkills(C,u){
  return [
    ...(u.oral?['oral:samediff','oral:initial','oral:syllable']:[]),
    ...u.newGpcs.map(M.keys.gpc), ...u.newTricky.map(M.keys.tricky),
    ...(u.newPatterns||[]).map(p=>'pat:'+p),
    ...C.packs.filter(p=>p.unit===u.id).map(p=>M.keys.pack(p.id))
  ];
}

// Introduce a pattern with a worked word, then use two different words
// for the independent question and the following unit's review.
function patternExample(C,pat,unit,rng,index){
  const make=pat.startsWith('sy:')?Q.syllableChop:pat.startsWith('af:')?Q.wordSum:Q.blendChoose;
  const words=C.wordList.filter(w=>w.u<=unit && w.pat?.includes(pat) &&
    ['common','loanword'].includes(w.tier) && (!pat.startsWith('sy:')||w.syl) &&
    (!pat.startsWith('af:')||w.morph));
  // Use genuine verb endings, not words such as ring or king.
  const word=words.filter(w=>pat!=='ing$'||w.u===15)[index];
  if(!word)throw Error('Missing example '+index+' for '+pat);
  const q=make(C,word.id,unit,rng);
  if(!q)throw Error('Missing pattern example '+pat+' '+word.id);
  if(index===0){
    q.model=true;
    const part=pat.startsWith('sy:')?q.options[q.answer].label:pat.startsWith('af:')?
      q.prompt.text:pat.startsWith('ed_')?'ed':pat.replace(/[^a-z]/g,'');
    const tips={
      'af:double':'さいごの もじを ふたつに！',
      'af:drop-e':'さいごの e を とって ing！',
      'af:y-i':'さいごの y を i に かえよう！',
      'ed_t$':'この ed は t の おと。',
      'ed_d$':'この ed は d の おと。',
      'ed_id$':'この ed で はくが ひとつ ふえるよ。',
      'ing$':'さいごの ing を きこう！'
    };
    q.tip=tips[pat]||part+' に ちゅうもく！';
  }
  return q;
}

function revisit(C,id,unit,rng){
  const key=id.slice(id.indexOf(':')+1);
  if(id.startsWith('gpc:'))return Q.recallFlash(C,key,unit,rng);
  if(id.startsWith('tr:'))return Q.heartBuild(C,key,unit,rng);
  if(id.startsWith('pat:'))return patternExample(C,key,unit-1,rng,2);
  if(id.startsWith('pack:'))return Q.minimalPair(C,C.packs.find(p=>p.id===key),rng);
  if(key==='initial')return Q.initialSound(C,rng);
  if(key==='syllable')return Q.syllableTap(C,rng);
  if(key==='samediff')return Q.sameDifferent(C,rng,C.packs);
  throw Error('Unknown skill '+id);
}

/** Build the questions for a question-style step. ctx = { used:Set, unit, now } */
export function stepQuestions(C, state, step, rng, ctx) {
  const unit = ctx.unit, out = [];
  const push = q => { if (q) out.push(q); };
  switch (step.type) {
    case 'revisit':
      for(const id of step.skills)push(revisit(C,id,unit,rng));
      break;
    case 'weak': return weakQuestions(C,step,unit,rng,ctx);
    case 'oldpat': {
      // Alternate reading and spelling, and prefer a word not used today.
      const id='pat:'+step.pat, it=state.items[id];
      const words=rng.shuffle(drillWords(C,id,'spell',unit)).sort((a,b)=>ctx.used.has(a.id)-ctx.used.has(b.id));
      const strand=M.strandOf(it,'spell').n<=M.strandOf(it,'blend').n?'spell':'blend';
      const recent=(it?.a||[]).slice(-2).map(a=>a.act);      // not the activity of the last two turns, where there is a choice
      let pick=null;
      search:for(const s of [strand,strand==='spell'?'blend':'spell'])for(const w of words){
        const q=drill(C,id,s,w,unit,rng);
        if(!q)continue;
        pick??=[q,w];
        if(!recent.includes(q.act)){pick=[q,w];break search;}
      }
      if(pick){ctx.used.add(pick[1].id);out.push(pick[0]);}
      break;
    }
    case 'patterns':
      for(const pat of step.pats)for(let i=0;i<2;i++){
        const q=patternExample(C,pat,unit,rng,i);
        ctx.used.add(q.word); push(q);
      }
      break;
    case 'retrieval': {
      // Priority: reteach -> GPCs still climbing the ladder (lowest rung first) -> due for review -> everything else seen.
      const seen = Object.values(state.items).filter(i => (i.kind === 'gpc' || i.kind === 'tricky') && i.a.length && !['suffix', 'silent'].includes(C.gpcs[i.id.slice(4)]?.type)
        && (i.kind === 'tricky' ? (C.tricky[i.id.slice(3)]?.release ?? 99) : (C.gpcs[i.id.slice(4)]?.unit ?? 99)) <= unit)
        .concat(rng.shuffle(M.unmetSkipped(C, state, unit)));
      const cur = new Set(C.unitById[unit]?.newGpcs || []);
      const known = i => i.rung >= M.K.mastered || M.assumed(C, state, i.id);
      const rank = i => (state.reteach.includes(i.id) ? -3 : state.gameReview?.includes(i.id) ? -2.5 : i.kind === 'gpc' && !known(i) ? (cur.has(i.id.slice(4)) ? -2 : -1) : 0);
      const sorted = seen.map(i => ({ i, k: rank(i), p: M.recallProb(i, ctx.now), r: i.rung }))
        .sort((a, b) => a.k - b.k || (a.k === -1 ? a.r - b.r : 0) || a.p - b.p || rng.next() - 0.5).map(o => o.i);
      // A weak sound can take two turns. Keep the first priority intact,
      // then bring back one overdue item (two in longer warm-ups) before repeats
      // consume the whole warm-up. Short drills keep their original focus.
      if(step.n>=4 && sorted.length>1){
        const overdue=sorted.filter(it=>known(it) && M.recallProb(it,ctx.now)<M.K.dueBelow)
          .sort((a,b)=>M.recallProb(a,ctx.now)-M.recallProb(b,ctx.now));
        // At most one of them may be an unseen sound from a skipped unit.
        const unseen=overdue.find(it=>it.last==null);
        const reserve=overdue.filter(it=>it.last!=null||it===unseen).slice(0,step.n>=6?2:1);
        let slot=1;
        for(const item of reserve){
          const index=sorted.indexOf(item);
          if(index===0)continue;
          if(index>slot)sorted.splice(slot,0,sorted.splice(index,1)[0]);
          slot++;
        }
      }
      const conf = M.confusionPairs(state);
      let ti = 0;
      for (const it of sorted) {
        if (out.length >= step.n) break;
        const id = it.id.replace(/^\w+:/, '');
        if (it.kind === 'gpc') {
          const force = conf.find(c => c.pair[0] === id)?.pair[1];
          if (force && it.rung < 2 && rng.chance(0.35)) push(Q.listenPick(C, id, unit, rng, 3, force));
          else { push(questionForGpc(C, state, id, unit, rng, ctx)); if (!known(it) && out.length < step.n) push(questionForGpc(C, state, id, unit, rng, ctx)); }
        } else if (ti < 2) push((ti++ % 2) || (M.strandOf(it, 'spell').status === 'weak' && M.strandOf(it, 'recog').status !== 'weak') ? Q.heartBuild(C, id, unit, rng) : Q.trickyChoose(C, id, unit, rng));
      }
      break;
    }
    case 'minpair': { const p = C.packs.find(x => x.id === step.pack); for (let i = 0; i < step.n; i++) push(Q.minimalPair(C, p, rng)); break; }
    case 'blend': for (const w of pickWords(C, state, unit, step.focus, step.n, rng, ctx, { req: 2, pats: step.pats })) push(Q.blendChoose(C, w.id, unit, rng)); break;
    case 'spell': for (const w of pickWords(C, state, unit, step.focus, step.n, rng, ctx, { req: 2, pats: step.pats })) push(Q.spellTiles(C, w.id, unit, rng)); break;
    case 'readmatch': for (const w of pickWords(C, state, unit, step.focus, step.n + 2, rng, ctx, { pictured: true, req: 2, pats: step.pats })) { if (out.length < step.n) push(Q.readMatchPicture(C, w.id, unit, rng)); } break;
    case 'syllchop': for (const w of pickWords(C, state, unit, [], step.n * 2, rng, ctx, { req: 2, pats: step.pats, syl: true })) { if (out.length < step.n) push(Q.syllableChop(C, w.id, unit, rng)); } break;
    case 'wordsum': for (const w of pickWords(C, state, unit, [], step.n * 2, rng, ctx, { req: 2, pats: step.pats, morph: true })) { if (out.length < step.n) push(Q.wordSum(C, w.id, unit, rng)); } break;
    case 'affix': for (const w of pickWords(C, state, unit, [], step.n * 3, rng, ctx, { req: 2, pats: step.pats, morph: true })) { if (out.length < step.n) push(Q.affixBuild(C, w.id, unit, rng)); } break;
    case 'chain': { const qs = Q.wordChains(C, unit, rng, step.n + 1, step.focus); qs.forEach(push); break; }
    case 'pseudo': for (const w of pickWords(C, state, unit, step.focus, step.n, rng, ctx, { silly: true, req: 3, pats: step.pats })) push(Q.pseudoWord(C, w.id, unit, rng)); break;
    case 'heart': for (const id of step.words) { push(Q.trickyChoose(C, id, unit, rng)); push(Q.heartBuild(C, id, unit, rng)); } break;
    case 'dictation': {
      const pool = C.sentences.filter(s => s.unit <= unit).sort((a, b) => b.unit - a.unit);
      const top = pool.filter(s => s.unit === pool[0]?.unit && !ctx.used.has(s.text));
      const s = rng.pick(top.length ? top : pool);
      if (s) { ctx.used.add(s.text); push(Q.dictation(C, s.text, unit, rng, s.pic)); }
      break;
    }
    case 'words': for (const id of step.words) push(Q.vocabMatch(C, id, unit, rng)); for (const id of rng.shuffle(step.words)) push(Q.vocabHear(C, id, unit, rng)); break;
    case 'gap': for (const t of step.texts) push(Q.vocabGap(C, t, unit, rng)); break;
    case 'reply': for (const t of step.talk) push(Q.reply(C, t, rng)); break;
    case 'names': {
      const start = step.letters.some(l => state.items['name:' + l]?.a.length % 2) ? 1 : 0;
      if (!step.intro) { push(Q.namePick(C, step.letters[0], rng, start === 0)); if (step.letters[1]) push(rng.chance(.5) ? Q.caseMatch(C, step.letters[1], rng, start === 1) : Q.namePick(C, step.letters[1], rng, start === 1)); break; }
      step.letters.forEach((l, i) => push(Q.namePick(C, l, rng, (i + start) % 2 === 0)));
      rng.shuffle(step.letters).slice(0, 2).forEach((l, i) => push(Q.caseMatch(C, l, rng, i === 1)));
      break;
    }
    case 'vocab': {
      // Half for words not yet known, the rest for the ones asked least and left longest. Reading and hearing take turns.
      const all = C.vocabList.filter(w => w.u <= unit && state.items['voc:' + w.id]?.a.length).map(w => state.items['voc:' + w.id]);
      const weak = all.filter(i => i.rung < 4).sort((a, b) => a.last - b.last), due = all.filter(i => i.rung >= 4).sort((a, b) => Math.min(3, a.a.length) - Math.min(3, b.a.length) || a.last - b.last);
      const half = Math.max(Math.ceil(step.n / 2), step.n - due.length), met = [...weak.slice(0, half), ...due].slice(0, step.n);
      met.forEach(it => { const id = it.id.slice(4); push(it.a.at(-1).act === 'vocab-match' ? Q.vocabHear(C, id, unit, rng) : Q.vocabMatch(C, id, unit, rng)); });
      break;
    }
    case 'beats': for (let i = 0; i < step.n; i++) push(Q.wordBeats(C, unit, rng, ctx.used)); break;
    case 'samediff': for (let i = 0; i < step.n; i++) push(Q.sameDifferent(C, rng, C.packs)); break;
    case 'initial': for (let i = 0; i < step.n; i++) push(Q.initialSound(C, rng, step.set)); break;
    case 'syllable': for (let i = 0; i < step.n; i++) push(Q.syllableTap(C, rng)); break;
    case 'meet': {
      const g = step.gpc;
      push(Q.listenPick(C, g, unit, rng, 3)); push(Q.recallFlash(C, g, unit, rng, 3)); push(Q.listenPick(C, g, unit, rng, 4));
      break;
    }
  }
  if(step.type==='meet' && !step.reteach)out[0].model=true;
  if(step.type==='heart' && step.intro)for(const q of out)if(q.act==='tricky-choose')q.model=true;
  if(step.type==='minpair' && step.intro){
    const pack=C.packs.find(p=>p.id===step.pack);
    out[0].model=true;
    out[0].tip=pack.ja;
    const other=pack.sets.filter(set=>!set.includes(out[0].target));
    if(other.length)out[1]=Q.minimalPair(C,{...pack,sets:other},rng);
  }
  return out;
}

/** Virtual lesson spec for generated practice lessons ("repeat until mastery"). */
export function practiceSpec(unit) { return { id: `P${unit}`, unit, kind: 'practice', newGpcs: [], newTricky: [], stories: [] }; }

/** Virtual lesson spec for a stage checkpoint (see course.checkpoints). */
export function checkpointSpec(cp) { return { id: cp.id, unit: cp.after, kind: 'checkpoint', cp: cp.id, withStory: cp.id !== 'cp1', newGpcs: [], newTricky: [], stories: [] }; }
