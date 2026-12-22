// Mastery ladder + spaced-review scheduler. Pure logic (no DOM). Blueprint section
// "Mastery requires a ladder of evidence, not a streak of taps". Every threshold is a
// DR (design recommendation -- validate with real children); constants are collected in K.
export const HOUR = 3600e3;
export const K = {
  recogWindow: 4, recogNeed: 3, recogMinOptions: 3,        // rung 1
  recallWindow: 4, recallNeed: 3,                          // rung 2
  applyWindow: 8, applyNeed: 7, applyMinActs: 2,           // rung 3
  transferWindow: 4, transferNeed: 3,                      // rung 4 (tuned with tools/progress_sim.mjs: ~1 practice lesson per unit at 90%)
  autoLatencyMs: 2000, autoWindow: 5,                      // rung 5
  retentionHours: 24,                                      // rung 6
  mastered: 4,                                             // rung >= 4 = "mastered" (blueprint)
  hlStart: 12, hlMin: 4, hlMax: 24 * 90,                   // half-life hours (hand-tuned)
  dueBelow: 0.85, gateMinRecall: 0.6,                      // scheduler / gate
  maxAttempts: 80,
  strandWindow: 4, strandMin: 3, delayMin: 2, delayHours: 18,  // separate strands; 18 h = "the next day"
};
export const CONSTRUCTED = new Set(['spell-tiles', 'word-chain', 'dictation', 'heart-build']);

export const keys = { gpc: id => 'gpc:' + id, tricky: id => 'tr:' + id, pack: id => 'pack:' + id, oral: id => 'oral:' + id, voc: id => 'voc:' + id, name: id => 'name:' + id };

// ------------------------------------------------------------------ separate strands
// Reading, spelling and remembering develop at different rates. The rungs pool
// word-level answers, so also read each strand from the activity that produced it.
// Nothing here is stored as a total: older saves already name the activity.
export const STRANDS = ['recog', 'recall', 'blend', 'spell', 'transfer', 'retention'];
const STRAND_OF = {
  'listen-pick':'recog', 'tricky-choose':'recog', 'recall-flash':'recall',
  'blend-choose':'blend', 'read-match':'blend', 'syllable-chop':'blend',
  'dictation':'blend',      // arranges whole written words
  'spell-tiles':'spell', 'word-chain':'spell', 'heart-build':'spell',
  'vocab-match':'blend', 'vocab-hear':'recog', 'vocab-gap':'blend', 'reply':'blend',      // whole words for meaning
  'name-pick':'recog', 'case-match':'recog',
  'word-sum':'spell', 'affix-build':'spell', 'pseudo':'transfer'
};
export const strandOfAct = act => STRAND_OF[act] || null;
const isSpelling = x => STRAND_OF[x.act] === 'spell';
// x.i marks an answer that says nothing about this sound, such as a misspelt
// word whose tile for it was right. x.d marks the first answer on a later day.
const inStrand = (x, name) => !x.i && (name === 'retention' ? !!x.d && !isSpelling(x) : STRAND_OF[x.act] === name);

/** Recent evidence for one strand: 'new' (too little to say), 'weak', 'growing' or 'strong'. */
export function strandOf(it, name) {
  const recent = it ? lastN(it.a, x => inStrand(x, name), K.strandWindow) : [];
  const n = recent.length, ok = sum(recent), rate = n ? ok / n : 0;
  const need = name === 'retention' ? K.delayMin : K.strandMin;
  return { n, ok, rate, last: recent[0]?.t ?? null,
    status: n < need ? 'new' : rate <= 0.5 ? 'weak' : rate >= 0.75 ? 'strong' : 'growing' };
}

/** Weak skills the learner has met, the one to practise next first. Each item
 *  offers its most basic weak strand: hearing a sound comes before spelling it. */
export function weakSkills(C, state, maxUnit) {
  const recent = state.recentWeak || [], out = [];
  const patUnit = (C.patternUnit ??= Object.fromEntries(C.units.flatMap(u => (u.newPatterns || []).map(p => ['pat:' + p, u.id]))));
  for (const it of Object.values(state.items)) {
    const id = it.id.slice(it.id.indexOf(':') + 1), g = C.gpcs[id];
    const unit = it.kind === 'gpc' ? (['suffix', 'silent'].includes(g?.type) ? 99 : g?.unit)
      : it.kind === 'tricky' ? C.tricky[id]?.release : it.kind === 'pat' ? patUnit[it.id] : 99;
    if ((unit ?? 99) > maxUnit) continue;
    for (const strand of STRANDS) {
      const s = strandOf(it, strand);
      if (s.status !== 'weak') continue;
      out.push({ id: it.id, kind: it.kind, strand, ...s });
      break;
    }
  }
  const again = w => recent.includes(w.id + '|' + w.strand) ? 1 : 0;
  return out.sort((a, b) => again(a) - again(b) || a.rate - b.rate || a.last - b.last);
}
/** Take turns: the last few practised skills wait while others are weak. */
export function noteWeakPractice(state, id, strand) {
  const key = id + '|' + strand;
  state.recentWeak = [...(state.recentWeak || []).filter(k => k !== key), key].slice(-3);
}

export function newState(profile = {}) {
  return { v: 1, profile, created: Date.now(), items: {}, units: {}, confusions: {}, reteach: [],
    settings: { sessionMin: 10 }, stats: { sessions: 0, secondsPlayed: 0 } };
}

// Keep the most recent attempts PER evidence type, so a flood of application attempts (every word
// credits every GPC in it) can never push recognition/recall evidence out of its window.
const KEEP = { recog: 12, recall: 14, apply: 24, transfer: 12 };
function trimAttempts(it) {
  // Whatever else is trimmed, keep each strand's own recent window.
  const own = new Set(STRANDS.flatMap(name => lastN(it.a, x => inStrand(x, name), K.strandWindow)));
  const seen = {}, keep = new Array(it.a.length).fill(true);
  for (let i = it.a.length - 1; i >= 0; i--) { const ev = it.a[i].ev; seen[ev] = (seen[ev] || 0) + 1; if (seen[ev] > (KEEP[ev] ?? K.maxAttempts) && !own.has(it.a[i])) keep[i] = false; }
  if (keep.some(x => !x)) it.a = it.a.filter((_, i) => keep[i]);
}

export function getItem(state, id, kind) {
  return (state.items[id] ??= { id, kind, first: null, last: null, hl: K.hlStart, a: [], r4: null, rung: 0 });
}

const lastN = (a, pred, n) => { const r = []; for (let i = a.length - 1; i >= 0 && r.length < n; i--) if (pred(a[i])) r.push(a[i]); return r; };
const sum = arr => arr.reduce((s, x) => s + x.ok, 0);
const median = arr => { const s = arr.slice().sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/** Highest rung (0..6) whose evidence (and all lower rungs' evidence) is currently satisfied. */
/** Is the evidence for gpc rung (idx+1) currently satisfied? conds[0] = rung 1 ... conds[5] = rung 6. */
export function gpcConds(it) {
  const a = it.a;
  const rec = lastN(a, x => x.ev === 'recog' && x.o >= K.recogMinOptions, K.recogWindow);
  const rcl = lastN(a, x => x.ev === 'recall', K.recallWindow);
  // Reading may run ahead of spelling (blueprint, mastery table). Either the mixed
  // window or reading alone can satisfy these rungs, at the same thresholds.
  // Weak spelling stays visible in its own strand and gets its own practice.
  const reading = a.filter(x => !isSpelling(x));
  const applied = list => {
    const app = lastN(list, x => x.ev === 'apply', K.applyWindow);
    return app.length >= K.applyWindow && sum(app) >= K.applyNeed && new Set(app.map(x => x.act)).size >= K.applyMinActs;
  };
  const steady = (list, need = 0.75) => sum(list.slice(-24)) >= Math.ceil(Math.min(24, list.length) * need);
  const tr = lastN(a, x => x.ev === 'transfer', K.transferWindow);
  const lat = lastN(a, x => x.ev === 'recall' && x.ok && x.lat != null, K.autoWindow);
  return [
    rec.length >= K.recogWindow && sum(rec) >= K.recogNeed,
    rcl.length >= K.recallWindow && sum(rcl) >= K.recallNeed,
    applied(a) || applied(reading),
    tr.length >= K.transferWindow && sum(tr) >= K.transferNeed && (steady(a) || (reading.length >= 20 && steady(reading, 0.85))),   // without spelling to rule out luck, ask for more
    lat.length >= K.autoWindow && median(lat.map(x => x.lat)) <= K.autoLatencyMs,
    it.r4 != null && a.some(x => x.ok && x.t >= it.r4 + K.retentionHours * HOUR && (x.ev === 'recall' || x.ev === 'apply' || x.ev === 'transfer')),
  ];
}

export function computeRung(it) {
  const a = it.a;
  if (it.kind === 'gpc') {
    const c = gpcConds(it); let r = 0;
    while (r < 6 && c[r]) r++;
    return r;
  }
  if (it.kind === 'tricky') {
    const l8 = lastN(a, () => true, 8);
    const built = l8.some(x => x.ok && CONSTRUCTED.has(x.act));
    const mastered = l8.length >= 8 && sum(l8) >= 7 && built && new Set(l8.map(x => x.act)).size >= 2;
    if (!mastered) return sum(lastN(a, () => true, 5)) >= 3 ? 2 : (a.length ? 1 : 0);
    if (it.r4 != null && a.some(x => x.ok && x.t >= it.r4 + K.retentionHours * HOUR)) return 6;
    return 4;
  }
  if (it.kind === 'pat') {   // consonant-cluster pattern: accuracy over word-level evidence (DR)
    const secure = list => { const l8 = list.slice(-8); return l8.length >= 8 && sum(l8) >= 7 && new Set(l8.map(x => x.act)).size >= 2; };
    if (secure(a) || secure(a.filter(x => !isSpelling(x)))) return 4;
    return sum(lastN(a, () => true, 5)) >= 3 ? 2 : (a.length ? 1 : 0);
  }
  if (it.kind === 'voc' || it.kind === 'name') {      // a word for meaning, or a letter name: two of the last three
    const l3 = lastN(a, () => true, 3);
    return l3.length >= 2 && sum(l3) >= 2 ? 4 : a.length ? 1 : 0;
  }
  // pack / oral items: accuracy over the last 10 (reported to teachers; not a hard gate)
  const l10 = lastN(a, () => true, 10);
  if (l10.length >= 8 && sum(l10) / l10.length >= 0.8) return 4;
  return a.length >= 3 ? 2 : (a.length ? 1 : 0);
}

/** Record one piece of evidence and update half-life, confusions and rung. */
export function record(state, id, kind, r) {
  const t = r.t ?? Date.now();
  const it = getItem(state, id, kind);
  it.first ??= t;
  const later = it.last != null && t - it.last >= K.delayHours * HOUR;
  it.a.push({ t, ok: r.ok ? 1 : 0, ev: r.ev, act: r.act, o: r.opts || 0, lat: r.lat ?? null,
    ...(later ? { d: 1 } : {}), ...(r.indirect ? { i: 1 } : {}) });
  trimAttempts(it);
  // blueprint: weight = 1 for constructed, (1 - 1/options) for choices (discount guessing)
  const w = CONSTRUCTED.has(r.act) ? 1 : (r.opts > 1 ? 1 - 1 / r.opts : 0.5);
  if (r.ok) it.hl = Math.min(K.hlMax, it.hl * (w >= 0.66 ? 2.0 : 1.4));
  else it.hl = Math.max(K.hlMin, it.hl / 2);
  it.last = t;
  if (!r.ok && r.lure) { const ck = `${id.replace(/^\w+:/, '')}>${r.lure}`; state.confusions[ck] = (state.confusions[ck] || 0) + 1; }
  if (r.ok && state.gameReview?.includes(id) && !it.a.at(-1).i) state.gameReview = state.gameReview.filter(x => x !== id);
  const prev = it.rung;
  // Rungs are STICKY once earned (a rolling window of 5-10 answers would otherwise make a conjunction of
  // five windows almost impossible for a real, imperfect child), but forgetting is detected: two errors in
  // the last three attempts drops the rung back to what the current evidence supports. (DR - validate.)
  const cand = computeRung(it);
  // only DIRECT evidence (recognition/recall/transfer) signals forgetting; word-level errors blame many GPCs at once
  const lastErr = lastN(it.a, x => x.ev !== 'apply', 3).filter(x => !x.ok).length;
  if (it.kind === 'gpc') {
    // Ladder climbs from the rung already earned: each next rung needs ITS OWN evidence to be currently met
    // (requiring every lower window to hold simultaneously would be nearly impossible for an 85%-accurate child).
    const c = gpcConds(it); let r = it.rung;
    while (r < 6 && c[r]) r++;
    if (r > it.rung) it.rung = r;
    else if (lastErr >= 2 && it.rung >= K.mastered && cand < it.rung) it.rung = cand;
  } else if (cand >= it.rung) it.rung = cand;
  if (it.rung >= K.mastered && it.r4 == null) { it.r4 = t; it.rung = Math.max(it.rung, computeRung(it)); }
  if (it.rung < K.mastered) it.r4 = null;                    // forgotten: restart the retention clock
  // blueprint: 2 errors this session or a failed delayed review -> RETEACH micro-lesson
  // Reteaching replays the sound itself. Misspelling a known sound is handled by
  // the weak-skill step instead, or it would crowd new sounds out of every warm-up.
  const direct = x => !isSpelling(x) && !x.i;
  if (!r.ok && !['oral', 'pack', 'comp', 'voc', 'name'].includes(kind) && direct(it.a.at(-1))) {
    const recentErr = lastN(it.a, direct, 4).filter(x => !x.ok).length;
    const delayedFail = prev >= K.mastered && it.rung < K.mastered;
    if ((recentErr >= 2 || delayedFail) && !state.reteach.includes(id)) state.reteach.push(id);
  }
  // a reteach flag is lifted once the learner answers the item correctly three times running
  if (r.ok && state.reteach.includes(id) && lastN(it.a, direct, 3).length === 3 && lastN(it.a, direct, 3).every(x => x.ok))
    state.reteach = state.reteach.filter(x => x !== id);
  return it;
}

export function recallProb(it, now = Date.now()) {
  if (!it || it.last == null) return 0;
  return Math.pow(2, -(now - it.last) / (it.hl * HOUR));
}
export const rungOf = (state, id) => state.items[id]?.rung ?? 0;
export const isMastered = (state, id) => rungOf(state, id) >= K.mastered;

// ------------------------------------------------------------------ units and gate
export function unitState(state, uid) {
  return (state.units[uid] ??= { passed: false, lessonsDone: {}, stories: {} });
}

/** A sound from a unit the learner was placed beyond. It counts as known until an
 *  answer says otherwise, and warm-ups bring these sounds back to check. */
export function assumed(C, state, id) {
  const g = id.startsWith('gpc:') ? C.gpcs[id.slice(4)]?.unit : C.tricky[id.slice(3)]?.release;
  return !!state.units[g]?.skipped && lastN(state.items[id]?.a || [], x => !x.i && !isSpelling(x), 3).every(x => x.ok);
}
/** Items from skipped units that have never been asked about. */
export function unmetSkipped(C, state, maxUnit) {
  return C.units.filter(u => u.id < maxUnit && state.units[u.id]?.skipped).flatMap(u => [
    ...u.newGpcs.filter(g => !['suffix', 'silent'].includes(C.gpcs[g].type)).map(g => ({ id: keys.gpc(g), kind: 'gpc' })),
    ...u.newTricky.map(t => ({ id: keys.tricky(t), kind: 'tricky' }))
  ]).filter(x => !state.items[x.id]?.a.length).map(x => ({ ...x, a: [], rung: 0, last: null, hl: K.hlStart }));
}

/** Topic units: how many more words to know before the unit is finished. Four in five are enough. */
export const wordsToGo = (state, u) => u.vocab ? Math.max(0, Math.ceil(u.vocab.length * 0.8) - u.vocab.filter(w => rungOf(state, keys.voc(w)) >= K.mastered).length) : 0;

/** Blueprint gate_open: new GPCs at rung>=4, story accuracy + questions, no decayed earlier GPC. */
export function gateStatus(C, state, uid, now = Date.now()) {
  const u = C.unitById[uid];
  const reasons = [];
  if (u.oral) {
    const it = state.items[keys.oral('initial')];
    if (!(it && it.rung >= K.mastered)) reasons.push('Listening: first-sound games not yet secure');
    return { open: reasons.length === 0, reasons };
  }
  for (const g of u.newGpcs) {
    const it = state.items[keys.gpc(g)];
    if (!it || it.rung < K.mastered) reasons.push(`${g}: rung ${it?.rung ?? 0}/${K.mastered}`);
  }
  for (const pt of u.newPatterns || []) {
    const it = state.items['pat:' + pt];
    if (!it || it.rung < K.mastered) reasons.push(`${pt}: rung ${it?.rung ?? 0}/${K.mastered}`);
  }
  if (wordsToGo(state, u)) reasons.push(`words for meaning: ${wordsToGo(state, u)} to go`);
  if (u.stories.length) {
    const us = unitState(state, uid);
    const goodReads = u.stories.filter(s => us.stories[s]?.decoded === true).length;
    const qOk = u.stories.filter(s => us.stories[s]?.q === true).length;
    const needReads = Math.min(2, u.stories.length), needQ = u.mastery.questionsCorrect;
    if (goodReads < needReads) reasons.push(`independent word checks: ${goodReads}/${needReads}`);
    if (qOk < needQ) reasons.push(`story questions correct: ${qOk}/${needQ}`);
  }
  for (const prior of C.units.filter(x => x.id >= 1 && x.id < uid)) for (const g of prior.newGpcs) {
    const it = state.items[keys.gpc(g)];
    if (assumed(C, state, keys.gpc(g))) continue;
    if (!it || recallProb(it, now) < K.gateMinRecall) { reasons.push(`review needed: ${g}`); break; }
  }
  return { open: reasons.length === 0, reasons };
}

export function markLessonDone(C, state, lessonId, now = Date.now()) {
  const l = C.lessons[lessonId]; if (!l) return;
  const us = unitState(state, l.unit);
  us.lessonsDone[lessonId] = now;
  const lessonsAllDone = C.unitById[l.unit].lessons.every(x => us.lessonsDone[x.id]);
  if (!us.passed && lessonsAllDone && gateStatus(C, state, l.unit, now).open) { us.passed = true; us.passedAt = now; }
}

export function isUnitPassed(state, uid) { return !!state.units[uid]?.passed; }
/** Unit is playable when the previous unit passed. Stage 0 is optional ("brief, skippable"): Unit 1 is always open. */
export function isUnitOpen(C, state, uid) {
  if (uid <= 1) return true;
  return isUnitPassed(state, uid - 1);
}
export function skipUnit(state, uid, now = Date.now()) { const us = unitState(state, uid); us.passed = true; us.passedAt = now; us.skipped = true; }

/** What the learner still has to show before the next unit opens. The game says it in Japanese. */
export function gateNeeds(C, state, uid, now = Date.now()) {
  const u = C.unitById[uid], us = unitState(state, uid);
  const low = k => !(state.items[k]?.rung >= K.mastered);
  const books = u.stories.map(s => us.stories[s] || {});
  const old = u.oral ? null : C.units.filter(x => x.id >= 1 && x.id < uid).flatMap(x => x.newGpcs)
    .find(g => !assumed(C, state, keys.gpc(g)) && !(state.items[keys.gpc(g)] && recallProb(state.items[keys.gpc(g)], now) >= K.gateMinRecall));
  return {
    lessons: u.lessons.filter(l => !us.lessonsDone[l.id]).length,
    sounds: u.oral ? [] : u.newGpcs.filter(g => low(keys.gpc(g))),
    words: wordsToGo(state, u),
    patterns: u.oral ? [] : (u.newPatterns || []).filter(p => low('pat:' + p)),
    books: Math.max(0, Math.min(2, u.stories.length) - books.filter(b => b.decoded === true).length),
    quizzes: u.stories.length ? Math.max(0, u.mastery.questionsCorrect - books.filter(b => b.q === true).length) : 0,
    review: old || null
  };
}

/** After the last unit there is still something worth practising: sounds that are fading or skills that stay weak. */
export function afterCourse(C, state, now = Date.now()) {
  const last = C.units[C.units.length - 1].id;
  if (!isUnitPassed(state, last)) return null;
  if (!dueItems(state, { maxUnit: last, now, C }).length && !weakSkills(C, state, last).length && !state.reteach.length) return null;
  return { lessonId: `P${last}`, unit: last, kind: 'practice', after: true };
}

/** The unit/lesson the big "Play" button should open. */
export function nextLesson(C, state) {
  for (const u of C.units) {
    if (u.id === 0 && !isUnitPassed(state, 0)) {
      // Stage 0 is brief and skippable (blueprint): offered first, never a gate. Once its three lessons are done
      // (or the child has started Unit 1) the path moves on, whether or not first-sound games are 'secure'.
      const us0 = unitState(state, 0);
      if (u.lessons.every(l => us0.lessonsDone[l.id])) continue;
      if (state.units[1] && Object.keys(state.units[1].lessonsDone || {}).length) continue;
    }
    if (isUnitPassed(state, u.id)) continue;
    if (!isUnitOpen(C, state, u.id)) return null;
    const us = unitState(state, u.id);
    const l = u.lessons.find(x => !us.lessonsDone[x.id]);
    if (l) return { lessonId: l.id, unit: u.id, kind: l.kind };
    // all lessons done but the gate is closed -> generated practice lesson (blueprint: repeat until mastery)
    return { lessonId: `P${u.id}_${(us.practiceCount || 0) + 1}`, unit: u.id, kind: 'practice' };
  }
  return null;
}

// ------------------------------------------------------------------ scheduler
/** Items due for review (recallProb < 0.85), lowest first. kinds: 'gpc' | 'tricky'. */
export function dueItems(state, { maxUnit, now = Date.now(), C }) {
  const out = [];
  for (const it of Object.values(state.items)) {
    if (it.kind !== 'gpc' && it.kind !== 'tricky') continue;
    const gid = it.id.replace(/^\w+:/, '');
    if (it.kind === 'gpc' && (C.gpcs[gid]?.unit ?? 99) > maxUnit) continue;
    if (it.kind === 'tricky' && (C.tricky[gid]?.release ?? 99) > maxUnit) continue;
    const p = recallProb(it, now);
    if (p < K.dueBelow) out.push({ it, p });
  }
  return out.sort((x, y) => x.p - y.p).map(x => x.it);
}

/** Pairs confused >=3 times (blueprint: add confusion-pair drills). */
export function confusionPairs(state, min = 3) {
  return Object.entries(state.confusions).filter(([, n]) => n >= min).map(([k, n]) => ({ pair: k.split('>'), n })).sort((a, b) => b.n - a.n);
}

/** Overall recent accuracy (for 1:8 vs 1:4 new:known ratio). */
export function recentAccuracy(state, n = 20) {
  const all = Object.values(state.items).flatMap(i => i.a).sort((x, y) => x.t - y.t);
  const rate = list => list.length ? sum(list) / list.length : 1;
  // A learner who reads well but cannot spell yet is still reading well.
  return Math.max(rate(all.slice(-n)), rate(all.filter(x => !isSpelling(x)).slice(-n)));
}

// ------------------------------------------------------------------ stories and lesson completion
/** read 1 = decode (help usage and separate decoding check), read 3 = comprehension question. */
export function recordStory(state, unitId, sid, read, { decoded = null, helpRate = null, qOk = null, now = Date.now() } = {}) {
  const us = unitState(state, unitId);
  const s = (us.stories[sid] ??= { reads: {} });
  s.reads[read] = now;
  if(read===1){
    if(helpRate!=null)s.helpRate=helpRate;
    if(decoded===true)s.decoded=true;
  }
  if (qOk != null) s.q = s.q === true || qOk === true;
}

/** A book chosen from the shelf. It is counted for the learner and never scored. */
export function recordReread(state, unitId, sid) {
  const s = (unitState(state, unitId).stories[sid] ??= { reads: {} });
  s.again = (s.again || 0) + 1;
}

/** Remember how each question about a book went, and each kind of question overall. */
export function recordQuestion(state, unitId, sid, index, type, ok, now = Date.now()) {
  const s = (unitState(state, unitId).stories[sid] ??= { reads: {} });
  (s.qs ??= {})[index] = ok ? 1 : 0;
  record(state, 'comp:' + type, 'comp', { ok, ev: 'recog', act: 'story-q', opts: 3, t: now });
}

export function completeLesson(C, state, spec, now = Date.now()) {
  if (spec.kind === 'practice') { const us = unitState(state, spec.unit); us.practiceCount = (us.practiceCount || 0) + 1; }
  else markLessonDone(C, state, spec.id, now);
  // practice lessons also re-check the gate (blueprint: repeat until mastery, then progress)
  const us = unitState(state, spec.unit);
  // Safety valve (DR): after two extra practice lessons, a child who can apply every new sound (rung >= 3) moves on;
  // anything not yet secure goes on the review list so later lessons keep practising it. Nobody loops forever.
  const u = C.unitById[spec.unit];
  const pc = us.practiceCount || 0;
  // Extra practice can defer weak sounds, but cannot bypass the independent checks.
  const booksReady=()=>u.stories.filter(id=>us.stories[id]?.decoded).length>=Math.min(2,u.stories.length)
    && (!u.stories.length||u.stories.filter(id=>us.stories[id]?.q).length>=u.mastery.questionsCorrect);
  if (!us.passed && !u.oral && pc >= 2 && recentAccuracy(state,100)>=0.75 && booksReady() && u.lessons.every(l => us.lessonsDone[l.id])
      && u.newGpcs.every(g => rungOf(state, keys.gpc(g)) >= (pc >= 4 ? 2 : 3))) {
    for (const g of u.newGpcs) if (rungOf(state, keys.gpc(g)) < K.mastered && !state.reteach.includes(keys.gpc(g))) state.reteach.push(keys.gpc(g));
    us.passed = true; us.passedAt = now; us.eased = true;
  }
  if (!us.passed && gateStatus(C, state, spec.unit, now).open && C.unitById[spec.unit].lessons.every(l => us.lessonsDone[l.id])) { us.passed = true; us.passedAt = now; }
  state.stats.sessions++;
}
