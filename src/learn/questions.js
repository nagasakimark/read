// Question generators (pure). Each returns a plain object the game scenes render and the
// guess-bot can answer. Blueprint "Activity taxonomy": every activity must require reading/hearing
// the target skill; evidence comes mostly from CONSTRUCTED responses (spell, chain, dictation).
import { keys } from './mastery.js';
import { tokenize, VOWELS } from './curriculum.js';
import { isUnsafe } from './safety.js';

// Visually / aurally confusable letters, most useful lures first (blueprint: lures chosen from known confusions).
export const GPC_LURES = {
  s:['z','f','m'], a:['o','e','u'], m:['n','h','w'], t:['d','p','f'], i:['e','a','l'], n:['m','h','r'], p:['b','d','g'],
  o:['a','u','e'], d:['b','t','g'], g:['d','c','j'], c:['k','o','e'], k:['c','t','h'], e:['i','a','o'], u:['o','a','n'],
  r:['l','h','n'], h:['n','f','b'], b:['d','p','v'], f:['v','h','t'], l:['r','i','t'], j:['g','y','z'], v:['f','b','w'],
  w:['v','m','y'], x:['s','z','k'], y:['i','j','w'], z:['s','x','j'], qu:['g','p','d'],
  ee:['oo','ai','i'], oo:['ee','oa','u'], ai:['ee','oa','a'], oa:['oo','ai','o'], igh:['ee','i','ai'], ow_au:['oa','oo','oi'], oi:['ow_au','ai','oa'], oo_s:['oo','u','oa'], ar:['or','a','ur'], or:['ar','o','er'], ur:['er','or','ar'], er:['ur','ar','or'], air:['ear','ar','ai'], ear:['air','ee','er'], y_i:['ee','i','igh'], y_ai:['igh','y_i','i'],
  ff:['ll','ss','ck'], ll:['ff','ss','ck'], ss:['ff','ll','ck'], ck:['ll','ss','ff'], zz:['ss','ll','ff'], sz:['s','z','x'], sh:['s','ch','th'], thv:['th','d','z'], ng:['n','g','m'], nk:['ng','n','k'], ch:['sh','k','th'], th:['s','f','sh'],
};
const SYLL_WORDS = [ // [word, emoji, syllables] -- Stage 0 syllable awareness (pictures only; not decoded)
  ['cat','🐱',1],['dog','🐶',1],['sun','☀️',1],['fish','🐟',1],['bus','🚌',1],['pig','🐷',1],['egg','🥚',1],['hat','🎩',1],
  ['apple','🍎',2],['tiger','🐯',2],['panda','🐼',2],['rabbit','🐰',2],['lemon','🍋',2],['pizza','🍕',2],['robot','🤖',2],['zebra','🦓',2],
  ['banana','🍌',3],['elephant','🐘',3],['octopus','🐙',3],['umbrella','☂️',3],['tomato','🍅',3],['gorilla','🦍',3],['kangaroo','🦘',3],['astronaut','🧑‍🚀',3],
];
export const SYLL_BANK = SYLL_WORDS;

const dedupe = (arr, f = x => x) => { const s = new Set(); return arr.filter(x => { const k = f(x); if (s.has(k)) return false; s.add(k); return true; }); };
const SILENT_IDS = new Set(['e_s']);   // the silent e of a split digraph earns no evidence of its own
const lab = g => (g.type === 'split' ? g.g + '_e' : g.g);   // how a GPC is shown on a card
const credits = (ids, kind = 'gpc') => dedupe(ids).filter(id => !SILENT_IDS.has(id)).map(id => ({ id: kind === 'gpc' ? keys.gpc(id) : id, kind }));
const wcredits = w => [...credits(w.g), ...(w.pat || []).map(p => ({ id: 'pat:' + p, kind: 'pat' }))];
const lure = m => ({ label: m.text, ...(m.pos != null ? { pos: m.pos } : {}) });   // pos = the part that differs from the answer
const place = (rng, correct, others) => { const opts = rng.shuffle([{ ...correct, _ok: true }, ...others]); return { options: opts, answer: opts.findIndex(o => o._ok) }; };

// ------------------------------------------------------------------ GPC recognition / recall
export function gpcLureIds(C, id, unit, rng, n, force = null) {
  const tgt = C.gpcs[id];
  const ok = x => x !== id && C.gpcs[x] && C.gpcs[x].unit <= unit && C.gpcs[x].ph.join() !== tgt.ph.join() && C.gpcs[x].g !== tgt.g;
  const pool = (GPC_LURES[id] || []).filter(ok);
  const out = [];
  if (force && ok(force)) out.push(force);
  for (const x of pool) if (out.length < n && !out.includes(x)) out.push(x);
  const rest = rng.shuffle(C.gpcsUpTo(unit).map(g => g.id).filter(x => ok(x) && !out.includes(x) && (tgt.type === 'doubled' || tgt.type === 'digraph-final' ? C.gpcs[x].type !== 'single' || out.length >= 1 : true)));
  if (VOWELS.has(id) && unit >= 17) rest.sort((a, b) => (VOWELS.has(b) ? 1 : 0) - (VOWELS.has(a) ? 1 : 0));   // vowel teams: vowel lures first
  for (const x of rest) if (out.length < n) out.push(x);
  // two different GPCs with the same grapheme (s / sz) must not both appear
  return dedupe(out, x => C.gpcs[x].g).filter(x => C.gpcs[x].g !== tgt.g).slice(0, n);
}

export function listenPick(C, id, unit, rng, n = 3, force = null) {
  const lures = gpcLureIds(C, id, unit, rng, n - 1, force);
  const { options, answer } = place(rng, { label: lab(C.gpcs[id]), gpc: id }, lures.map(l => ({ label: lab(C.gpcs[l]), gpc: l })));
  return { type: 'choice', act: 'listen-pick', ev: 'recog', skill: 'gpc', item: keys.gpc(id), gpc: id,
    prompt: { audio: ['gpc:' + id], replay: true }, options, answer, opts: options.length, credits: credits([id]) };
}

export function recallFlash(C, id, unit, rng, n = 4, previousWord = null) {
  const g = C.gpcs[id];
  const pos = g.vbank ? 'inside' : g.bank ? 'initial' : 'final';
  const bank = g.vbank || g.bank || g.fbank;
  const alternatives = previousWord ? bank.filter(([word]) => word !== previousWord) : bank;
  const ans = rng.pick(alternatives.length ? alternatives : bank);
  let pool = [];
  if (pos === 'inside') {   // vowel sounds: pictured words that contain the sound vs words with other vowel sounds
    pool = C.gpcList.filter(x => (x.vbank || (VOWELS.has(x.id) && x.bank)) && x.id !== id && x.ph.join() !== g.ph.join() && x.unit <= Math.max(unit, 4))
      .flatMap(x => (x.vbank || x.bank).filter(b => !b[0].includes(g.g)).map(b => ({ b, gpc: x.id })));
    pool = dedupe(rng.shuffle(pool), p => p.gpc);
  } else if (pos === 'initial') {
    pool = C.gpcList.filter(x => x.bank && x.ph.join() !== g.ph.join() && x.unit <= Math.max(unit, 3)).flatMap(x => rng.sample(x.bank, 1).map(b => ({ b, gpc: x.id })));
  } else {
    pool = C.gpcList.filter(x => x.fbank && x.unit <= unit && x.ph.join() !== g.ph.join()).flatMap(x => rng.sample(x.fbank, 1).map(b => ({ b, gpc: x.id })));
    if (id === 'sz') pool = pool.concat(C.meta.sFinalBank.map(b => ({ b, gpc: 's' })));
    if (id === 'sz') pool = pool.filter(p => p.gpc === 's');
  }
  // A picture can occur in several banks. Never let it stand for two answers.
  const pics=new Set([ans[1]]), words=new Set([ans[0].toLowerCase()]);
  const others = rng.shuffle(pool).filter(({b:[word,pic],gpc})=>{
    const key=word.toLowerCase();
    if(pics.has(pic)||words.has(key))return false;
    if(pos==='initial' && C.gpcs[gpc].g===g.g)return false;
    pics.add(pic);words.add(key);
    return true;
  }).slice(0,n-1).map(p => ({ pic: p.b[1], word: p.b[0], audio: 'b:' + p.b[0], gpc: p.gpc }));
  const { options, answer } = place(rng, { pic: ans[1], word: ans[0], audio: 'b:' + ans[0], gpc: id }, others);
  // 's' alone is ambiguous (/s/ or /z/): show it inside a plural word so the child recalls how THIS s sounds
  const ctxWord = id === 'sz' ? rng.pick(C.wordList.filter(w => w.g.at(-1) === 'sz' && w.tier !== 'silly' && w.id !== ans[0]).map(w => w.t)) : null;
  return { type: 'choice', act: 'recall-flash', ev: 'recall', skill: 'gpc', item: keys.gpc(id), gpc: id,
    prompt: { grapheme: lab(g), position: pos, ...(ctxWord ? { context: ctxWord } : {}) }, options, answer, opts: options.length, credits: credits([id]), timed: true };
}

// ------------------------------------------------------------------ minimal pairs (listening; blueprint "essential for Japanese learners")
export function minimalPair(C, pack, rng) {
  const set = rng.pick(pack.sets);
  const target = rng.pick(set);
  const picOK = set.every(w => C.words[w]?.pic);
  const options = rng.shuffle(set).map(w => ({ word: w, label: C.words[w].t, ...(picOK ? { pic: C.words[w].pic } : {}) }));
  return { type: 'choice', act: 'minimal-pair', ev: 'recog', skill: 'contrast', item: keys.pack(pack.id), pack: pack.id,
    prompt: { audio: ['w:' + target], replay: true }, options, answer: options.findIndex(o => o.word === target), opts: options.length,
    credits: [{ id: keys.pack(pack.id), kind: 'pack' }], target, hint: pack.ja };
}
/** How many beats? stop is one beat in English and four in Japanese (ストップ). */
const VOWEL_SOUNDS = new Set(['a','i','o','e','u','ee','oo','ai','oa','igh','ow','oi','uu','ar','or','ur','air','ear','aw','schwa']);
export const beatsOf = w => w.ph.filter(p => VOWEL_SOUNDS.has(p)).length;
export function wordBeats(C, unit, rng, used = new Set()) {
  const pool = C.wordsAt(unit, { names: false, functionWords: false }).filter(w => w.pic && w.u >= unit - 3 && !used.has(w.id) && beatsOf(w) <= 3);
  if (!pool.length) return null;
  const long = pool.filter(w => beatsOf(w) > 1), w = rng.pick(long.length && rng.chance(0.4) ? long : pool), n = beatsOf(w);
  used.add(w.id);
  return { type: 'choice', act: 'syllable', ev: 'recog', skill: 'oral', item: keys.oral('syllable'), word: w.id,
    prompt: { audio: ['w:' + w.id], pic: w.pic, replay: true, oral: true }, options: [1, 2, 3].map(k => ({ label: String(k), n: k })), answer: n - 1, opts: 3,
    credits: [{ id: keys.oral('syllable'), kind: 'oral' }] };
}

// ------------------------------------------------------------------ blending / reading
// For words without single-tile substitutions, contrast a shared onset or ending.
// Always check availability at the learner's current unit.
export const BLEND_ALTERNATIVES = {
  air:['ear','hair','fair'], ear:['air','near','hear'],
  apple:['ankle','uncle','bubble'], uncle:['ankle','under','apple'],
  ankle:['uncle','apple','ant'], eagle:['each','apple','table'],
  action:['fraction','fiction','section']
};
/** The sounds of a word in order. The silent e is skipped and letter says one t. */
export const spoken = (C, w) => w.g.filter((g, i) => C.gpcs[g].type !== 'silent' && g !== w.g[i - 1]);
export function blendChoose(C, wordId, unit, rng) {
  const w = C.words[wordId];
  const muts = rng.shuffle(C.mutations(wordId, unit));
  const real = muts.filter(m => m.real), fake = muts.filter(m => !m.real);
  const lures = [];
  const takePos = (list) => { for (const m of list) if (lures.length < 2 && !lures.some(l => l.text === m.text) && !lures.some(l => l.pos === m.pos && list.some(z => z.pos !== m.pos && !lures.some(q => q.text === z.text)))) lures.push(m); };
  takePos(real); takePos(fake); for (const m of muts) if (lures.length < 2 && !lures.some(l => l.text === m.text)) lures.push(m);
  if (lures.length < 2 && BLEND_ALTERNATIVES[wordId]) {
    for(const id of rng.shuffle([...BLEND_ALTERNATIVES[wordId]])){
      const other=C.words[id];
      if(other && other.u<=unit && !lures.some(l=>l.text===other.t)) lures.push({text:other.t});
      if(lures.length===2)break;
    }
  }
  if (lures.length < 2) {   // a word with no one-sound neighbours (apple, uncle...): borrow similar-looking known words as distractors
    const near = C.wordsAt(unit, { names: false, functionWords: false }).filter(x => x.id !== wordId && Math.abs(x.t.length - w.t.length) <= 1 && x.t[0] === w.t[0] && !lures.some(l => l.text === x.t.toLowerCase()));
    for (const x of rng.shuffle(near)) if (lures.length < 2) lures.push({ text: x.t.toLowerCase() });
    if (lures.length < 2) for (const x of rng.shuffle(C.wordsAt(unit, { names: false, functionWords: false }).filter(x => x.id !== wordId && Math.abs(x.t.length - w.t.length) <= 1))) if (lures.length < 2 && !lures.some(l => l.text === x.t.toLowerCase())) lures.push({ text: x.t.toLowerCase() });
  }
  const { options, answer } = place(rng, { label: w.t, word: wordId }, lures.map(lure));
  return { type: 'choice', act: 'blend-choose', ev: 'apply', skill: 'decode', item: 'word:' + wordId, word: wordId,
    prompt: { talk: spoken(C, w).map(g => 'gpc:' + g), audio: [], after: ['w:' + wordId], pic: w.pic, hidePicUntilAnswer: true }, options, answer, opts: options.length,
    credits: wcredits(w) };
}

// Pictures that could both be called the right answer never appear together.
const ALIKE = ['cup mug glass jug', 'bag backpack handbag basket', 'hen chick duck', 'kid child boy lad', 'man dad farmer', 'cake cupcake',
  'tree plant oak pine shrub', 'sad cry', 'smile happy grin glad funny silly', 'sleep nap rest', 'bug insect beetle', 'see look', 'bus truck van', 'car jeep',
  'fish cod catfish goldfish trout', 'rat mouse', 'ship boat sail', 'pup puppy pet dog hound', 'cat kitten', 'rabbit bunny hop', 'stick log wood', 'mop broom clean',
  'hat cap sunhat', 'sink tap', 'skin hand', 'run jog skip', 'fire burn flame hot', 'book read reread', 'pen pencil write', 'fly bug', 'hill cliff', 'house home hut',
  'sun sunny day summer sunshine', 'snow snowman winter frost', 'phone laptop', 'ring gem', 'king queen crown', 'girl sister lady', 'bell ring ringing', 'food dinner lunch',
  'star stars starfish', 'jet flight airplane', 'spider bug', 'plate dish dishes', 'sofa couch', 'crash splash splashed', 'pan fry', 'doll toy'].map(x => new Set(x.split(' ')));
const senses = w => (w.ja || '').replace(/（[^）]*）/g, '').split('・').filter(Boolean);
export function sameMeaning(a, b) {
  return a.pic === b.pic || [...a.pic || ''].some(ch => ch > '\u2fff' && (b.pic || '').includes(ch)) ||
    senses(a).some(s => senses(b).includes(s)) || ALIKE.some(g => g.has(a.id) && g.has(b.id)) || a.id === b.id + 's' || b.id === a.id + 's';
}
export function readMatchPicture(C, wordId, unit, rng) {
  const w = C.words[wordId];
  const pictured = C.wordsAt(unit, { names: false, functionWords: false }).filter(x => x.pic && x.id !== wordId && !sameMeaning(x, w));
  const sameFirst = rng.shuffle(pictured.filter(x => x.g[0] === w.g[0]));
  const rest = rng.shuffle(pictured.filter(x => x.g[0] !== w.g[0]));
  const lures = [];
  for (const x of [...sameFirst, ...rest]) if (lures.length < 2 && !lures.some(l => sameMeaning(l, x))) lures.push(x);   // blueprint: lures share the initial letter
  if (lures.length < 2) return null;
  const { options, answer } = place(rng, { pic: w.pic, word: wordId }, lures.map(x => ({ pic: x.pic, word: x.id })));
  return { type: 'choice', act: 'read-match', ev: 'apply', skill: 'decode', item: 'word:' + wordId, word: wordId,
    prompt: { text: w.t, audio: [], after: ['w:' + wordId] }, options, answer, opts: options.length, credits: wcredits(w) };
}

export function pseudoWord(C, wordId, unit, rng) {
  const w = C.words[wordId];
  const muts = rng.shuffle(C.mutations(wordId, unit));
  const fake = muts.filter(m => !m.real), real = muts.filter(m => m.real);
  const lures = [];
  for (const m of [...fake, ...real]) if (lures.length < 2 && !lures.some(l => l.text === m.text) && !lures.some(l => l.pos === m.pos)) lures.push(m);
  for (const m of [...fake, ...real]) if (lures.length < 2 && !lures.some(l => l.text === m.text)) lures.push(m);
  if (lures.length < 2) {   // a word with no one-sound neighbours (apple, uncle...): borrow similar-looking known words as distractors
    const near = C.wordsAt(unit, { names: false, functionWords: false }).filter(x => x.id !== wordId && Math.abs(x.t.length - w.t.length) <= 1 && x.t[0] === w.t[0] && !lures.some(l => l.text === x.t.toLowerCase()));
    for (const x of rng.shuffle(near)) if (lures.length < 2) lures.push({ text: x.t.toLowerCase() });
    if (lures.length < 2) for (const x of rng.shuffle(C.wordsAt(unit, { names: false, functionWords: false }).filter(x => x.id !== wordId && Math.abs(x.t.length - w.t.length) <= 1))) if (lures.length < 2 && !lures.some(l => l.text === x.t.toLowerCase())) lures.push({ text: x.t.toLowerCase() });
  }
  const { options, answer } = place(rng, { label: w.t, word: wordId }, lures.map(lure));
  return { type: 'choice', act: 'pseudo', ev: 'transfer', skill: 'decode', item: 'word:' + wordId, word: wordId,
    prompt: { audio: ['w:' + wordId], replay: true, monster: true }, options, answer, opts: options.length, credits: wcredits(w) };
}

// ------------------------------------------------------------------ encoding (constructed)
export function spellTiles(C, wordId, unit, rng, extra = 2) {
  const w = C.words[wordId];
  const slots = w.g.map(g => C.gpcs[g].g);
  const needPh = new Set(w.g.map(g => C.gpcs[g].ph.join()));
  const labels = new Set(slots);
  const tray = w.g.map(g => ({ gpc: g, label: C.gpcs[g].g }));
  const cand = [];
  for (const g of w.g) for (const l of (GPC_LURES[g] || [])) if (C.gpcs[l]?.unit <= unit && !labels.has(C.gpcs[l].g) && !needPh.has(C.gpcs[l].ph.join())) cand.push(l);
  for (const x of rng.shuffle(C.gpcsUpTo(unit).filter(x => x.type !== 'split').map(x => x.id))) if (!labels.has(C.gpcs[x].g) && !needPh.has(C.gpcs[x].ph.join())) cand.push(x);
  extra = Math.min(extra, Math.max(0, 7 - tray.length));   // one tray row holds 7 tiles at 1366px
  const used = new Set(); let added = 0;
  for (const l of cand) { if (added >= extra) break; if (used.has(C.gpcs[l].g)) continue; used.add(C.gpcs[l].g); tray.push({ gpc: l, label: C.gpcs[l].g }); added++; }
  return { type: 'build', act: 'spell-tiles', ev: 'apply', skill: 'encode', item: 'word:' + wordId, word: wordId,
    prompt: { audio: ['w:' + wordId], pic: w.pic, replay: true }, slots, tray: rng.shuffle(tray), opts: tray.length,
    sim: { steps: slots.map((_, i) => tray.length - i) }, credits: wcredits(w) };
}

export function heartBuild(C, trickyId, unit, rng) {
  const t = C.tricky[trickyId];
  const letters = t.parts.flatMap(p => p.replace('*', '').split(''));
  const hearts = t.parts.flatMap(p => p.replace('*', '').split('').map(() => p.startsWith('*')));
  const pool = 'abcdefghijklmnoprstuwy'.split('').filter(c => !letters.includes(c.toLowerCase()) && c !== 'I');
  const tray = [...letters.map(l => ({ label: l })), ...rng.sample(pool, 2).map(l => ({ label: l }))];
  return { type: 'build', act: 'heart-build', ev: 'apply', skill: 'tricky', item: keys.tricky(trickyId), tricky: trickyId,
    prompt: { audio: ['w:' + trickyId], replay: true }, slots: letters, hearts, tray: rng.shuffle(tray), opts: tray.length,
    sim: { steps: letters.map((_, i) => tray.length - i) }, credits: [{ id: keys.tricky(trickyId), kind: 'tricky' }] };
}

export function trickyChoose(C, trickyId, unit, rng) {
  const t = C.tricky[trickyId];
  const pool = [...C.trickyList.filter(x => x.release <= unit && x.id !== trickyId).map(x => x.t),
    ...C.wordsAt(unit, { names: false }).filter(w => w.tier === 'function' && w.id !== trickyId).map(w => w.t)];
  const sim = pool.sort((a, b) => (b[0] === t.t[0]) - (a[0] === t.t[0]) || Math.abs(a.length - t.t.length) - Math.abs(b.length - t.t.length));
  const lures = rng.sample(dedupe(sim.slice(0, 6), x => x.toLowerCase()), 2);
  if (lures.length < 2) return null;
  const { options, answer } = place(rng, { label: t.t }, lures.map(l => ({ label: l })));
  return { type: 'choice', act: 'tricky-choose', ev: 'recog', skill: 'tricky', item: keys.tricky(trickyId), tricky: trickyId,
    prompt: { audio: ['w:' + trickyId], replay: true }, options, answer, opts: options.length, credits: [{ id: keys.tricky(trickyId), kind: 'tricky' }] };
}

export function wordChains(C, unit, rng, len = 3, focus = []) {
  const real = C.wordsAt(unit, { names: false, functionWords: false });
  const adj = (C.chainCache??={})[unit]??={};
  for (const w of real) adj[w.id] ??= C.realLures(w.id, unit).filter(m => !['name'].includes(m.real.tier) && m.real.tier !== 'function')
    .map(m => ({ to: m.real.id, pos: m.pos })).filter(e => adj[e.to] !== null);
  const starts = real.filter(w => adj[w.id].length && (!focus.length || w.g.some(g => focus.includes(g))));
  for (let tries = 0; tries < 40 && starts.length; tries++) {
    const path = [rng.pick(starts).id], steps = [];
    while (steps.length < len) {
      const cur = path[path.length - 1];
      const nxt = rng.shuffle(adj[cur].filter(e => !path.includes(e.to)));
      if (!nxt.length) break;
      steps.push({ from: cur, to: nxt[0].to, pos: nxt[0].pos }); path.push(nxt[0].to);
    }
    if (steps.length >= 2) return steps.map(s => chainStep(C, s, unit, rng));
  }
  return [];
}
// Only continue from the completed word. Never loop back or jump to a new chain.
export function extendChain(C, chain, unit, rng) {
  const from=chain.at(-1).to;
  const used=new Set([chain[0].from,...chain.map(q=>q.to)]);
  const edges=C.chainCache?.[unit]?.[from] || [];
  const edge=rng.pick(edges.filter(e=>!used.has(e.to)));
  return edge ? chainStep(C,{from,...edge},unit,rng) : null;
}
export function chainStep(C, s, unit, rng) {
  const from = C.words[s.from], to = C.words[s.to];
  const newG = C.gpcs[to.g[s.pos]];
  // The silent e is already on the board. Only show the letters in the gap.
  const makes = l => to.g.map((g, i) => C.gpcs[i === s.pos ? l : g].g).join('');
  const lures = gpcLureIds(C, newG.id, unit, rng, 12)
    .filter(l => ![C.gpcs[from.g[s.pos]].g,newG.g].includes(C.gpcs[l].g) && !isUnsafe(makes(l)));
  const { options, answer } = place(rng, { label: newG.g, gpc: newG.id }, lures.slice(0, 2).map(l => ({ label: C.gpcs[l].g, gpc: l })));
  return { type: 'chain', act: 'word-chain', ev: 'apply', skill: 'encode', item: 'word:' + s.to, from: s.from, to: s.to, pos: s.pos,
    start: from.g.map(g => C.gpcs[g].g), prompt: { audio: ['w:' + s.to], pic: to.pic, replay: true }, options, answer, opts: options.length,
    sim: { steps: [from.g.length, options.length] }, credits: credits([from.g[s.pos], to.g[s.pos]]) };
}

export function dictation(C, text, unit, rng, pic = '') {
  const toks = tokenize(text);
  const bank = toks.map(t => ({ key: t.key, label: t.raw.replace(/[.,!?"“”]/g, '') }));
  const decodables = toks.filter(t => C.classify(t.key, unit).kind === 'word').map(t => t.key);
  const lures = [];
  for (const k of rng.shuffle(decodables)) for (const m of rng.shuffle(C.realLures(k, unit))) if (lures.length < 2 && !bank.some(b => b.key === m.text) && !lures.some(l => l.key === m.text)) lures.push({ key: m.text, label: m.text });
  const tray = rng.shuffle([...bank, ...lures]);
  return { type: 'sentence', act: 'dictation', ev: 'apply', skill: 'encode', item: 'sent:' + text, text, tokens: toks.map(t => t.key),
    prompt: { audio: ['sent:' + text], pic, replay: true }, slots: bank.map(b => b.label), tray, opts: tray.length,
    sim: { steps: bank.map((_, i) => tray.length - i) }, credits: [] };
}

// ------------------------------------------------------------------ words for meaning (Units 39 on)
const vocCredit = id => [{ id: keys.voc(id), kind: 'voc' }];
const near = (a, b) => (a[0].toLowerCase() === b[0].toLowerCase() ? 0 : 2) + Math.abs(a.length - b.length);
const parts = w => w.ja.replace(/ /g, '').split('・');
const alike = (a, b) => (a.pic && a.pic === b.pic) || parts(a).some(p => parts(b).includes(p));
/** Other words from this unit and the one before, never one with the same meaning. */
function vocLures(C, w, unit, rng, by) {
  const pool = rng.shuffle(C.vocabList.filter(x => x.u <= unit && x.u >= w.u - 1 && x.id !== w.id && !alike(x, w)));
  const apart = list => list.reduce((out, x) => out.length < 2 && !out.some(o => alike(o, x)) ? [...out, x] : out, []);
  return apart(by ? pool.sort((a, b) => by(a.t, w.t) - by(b.t, w.t)) : pool.sort((a, b) => (!!a.pic !== !!w.pic) - (!!b.pic !== !!w.pic)));
}
const meaning = w => ({ ...(w.pic ? { pic: w.pic } : {}), ja: w.ja, word: w.id });
/** Read a word and choose what it means. */
export function vocabMatch(C, id, unit, rng) {
  const w = C.vocab[id], { options, answer } = place(rng, meaning(w), vocLures(C, w, unit, rng).map(meaning));
  return { type: 'choice', act: 'vocab-match', ev: 'recall', skill: 'voc', item: keys.voc(id), voc: id,
    prompt: { text: w.t, audio: [], after: ['w:' + id] }, options, answer, opts: options.length, credits: vocCredit(id) };
}
/** Hear a word and find it in print. */
export function vocabHear(C, id, unit, rng) {
  const w = C.vocab[id], { options, answer } = place(rng, { label: w.t, voc: id }, vocLures(C, w, unit, rng, near).map(x => ({ label: x.t, voc: x.id })));
  return { type: 'choice', act: 'vocab-hear', ev: 'recog', skill: 'voc', item: keys.voc(id), voc: id,
    prompt: { audio: ['w:' + id], replay: true }, options, answer, opts: options.length, credits: vocCredit(id) };
}
/** A sentence with one word missing. The Japanese settles which word it is. */
export function vocabGap(C, text, unit, rng) {
  const g = C.gapList.find(x => x.text === text), base = C.classify(g.word.toLowerCase(), 99), id = base.kind === 'form' ? base.base : g.word.toLowerCase(), w = C.vocab[id];
  if (!w) return null;
  const lures = vocLures(C, w, unit, rng).map(x => ({ label: x.t }));
  const { options, answer } = place(rng, { label: g.word }, lures);
  return { type: 'choice', act: 'vocab-gap', ev: 'apply', skill: 'voc', item: 'gap:' + text, voc: id,
    prompt: { blank: g, audio: [], after: ['sent:' + text] }, options, answer, opts: options.length, credits: vocCredit(id) };
}
/** An everyday question: choose the answer that fits. */
export function reply(C, id, rng) {
  const t = C.talk[id], { options, answer } = place(rng, { label: t.a, line: true }, t.wrong.map(x => ({ label: x, line: true })));
  return { type: 'choice', act: 'reply', ev: 'apply', skill: 'voc', item: 'talk:' + id, talk: id,
    prompt: { ask: t, audio: ['sent:' + t.q], replay: true, after: ['sent:' + t.a] }, options, answer, opts: options.length, credits: [{ id: 'talk:' + id, kind: 'voc' }] };
}

// ------------------------------------------------------------------ letter names
export const NAME_SETS = ['abcd', 'efgh', 'ijkl', 'mnop', 'qrst', 'uvw', 'xyz'].map(s => [...s]);
// Names that sound alike to a Japanese ear, or that are mixed up with romaji.
const NAME_LURES = { a: 'eih', b: 'vdp', c: 'zes', d: 'bte', e: 'iab', f: 'sxm', g: 'jzd', h: 'eax', i: 'aey', j: 'gkz', k: 'jqa', l: 'rnm', m: 'nlf', n: 'mlr', o: 'uqw', p: 'btv', q: 'ukw', r: 'laj', s: 'fxc', t: 'pdc', u: 'qwo', v: 'bzf', w: 'uvy', x: 'sfk', y: 'iwu', z: 'cgv' };
/** Hear a name and tap the letter. Capitals and small letters take turns. */
export function namePick(C, ch, rng, big = false, n = 3) {
  const f = x => big ? x.toUpperCase() : x, { options, answer } = place(rng, { label: f(ch) }, rng.sample([...NAME_LURES[ch]], n - 1).map(x => ({ label: f(x) })));
  return { type: 'choice', act: 'name-pick', ev: 'recall', skill: 'name', item: keys.name(ch), letter: ch, big,
    prompt: { audio: ['name:' + ch], replay: true }, options, answer, opts: options.length, credits: [{ id: keys.name(ch), kind: 'name' }] };
}
/** The capital and the small letter belong together. */
export function caseMatch(C, ch, rng, big = false) {
  const LOOK = { a: 'eog', b: 'dph', c: 'oea', d: 'bqp', e: 'cao', f: 'tlj', g: 'qpj', h: 'nbk', i: 'ljt', j: 'ilg', k: 'xhf', l: 'itj', m: 'nwu', n: 'mhu', o: 'cae', p: 'qbg', q: 'pgd', r: 'nst', s: 'zcr', t: 'fli', u: 'nvw', v: 'wuy', w: 'vmu', x: 'kzy', y: 'vgx', z: 'sxn' };
  const f = x => big ? x.toUpperCase() : x, { options, answer } = place(rng, { label: f(ch) }, rng.sample([...LOOK[ch]], 2).map(x => ({ label: f(x) })));
  return { type: 'choice', act: 'case-match', ev: 'recog', skill: 'name', item: keys.name(ch), letter: ch, big,
    prompt: { text: big ? ch : ch.toUpperCase(), audio: [], after: ['name:' + ch] }, options, answer, opts: options.length, credits: [{ id: keys.name(ch), kind: 'name' }] };
}

// ------------------------------------------------------------------ Stage 6: syllables and morphemes
/** Where does the word break into syllables? Options differ only in where the cut falls. */
export function syllableChop(C, wordId, unit, rng) {
  const w = C.words[wordId];
  const letters = w.g.map(g => C.gpcs[g].g);
  const cuts = []; let k = 0; for (const n of w.syl.slice(0, -1)) { k += n; cuts.push(k); }
  const show = cs => letters.map((l, i) => (cs.includes(i) ? '·' : '') + l).join('');
  const right = show(cuts);
  const alts = [];
  cuts.forEach((c, ci) => { for (const d of [-1, 1]) {
    const n = c + d, lo = ci ? cuts[ci - 1] : 0, hi = ci < cuts.length - 1 ? cuts[ci + 1] : letters.length;
    if (n > lo && n < hi) alts.push(show(cuts.map((x, j) => (j === ci ? n : x))));
  } });
  const lures = dedupe(rng.shuffle(alts)).filter(x => x !== right && !x.split('·').some(p => p.length > 2 && isUnsafe(p))).slice(0, 2);
  if (lures.length < 1) return null;
  const { options, answer } = place(rng, { label: right }, lures.map(label => ({ label })));
  return { type: 'choice', act: 'syllable-chop', ev: 'apply', skill: 'decode', item: 'word:' + wordId, word: wordId,
    prompt: { text: w.t, audio: [], after: ['w:' + wordId] }, options, answer, opts: options.length, credits: wcredits(w) };
}

/** Word sum: base + affix = ? Options are the correct spelling and the spellings a learner would write without the rule. */
export function wordSum(C, wordId, unit, rng) {
  const w = C.words[wordId];
  if (!w.morph || w.morph.length < 2) return null;
  const [base, affix] = [w.morph.slice(0, -1).join(''), w.morph.at(-1)];
  const t = w.t.toLowerCase();
  const cand = [base + affix, base + base.slice(-1) + affix, base.slice(0, -1) + affix, base.replace(/y$/, 'i') + affix, base.replace(/e$/, '') + affix + 'e', base + 'e' + affix];
  const lures = dedupe(rng.shuffle(cand.filter(x => x !== t && !isUnsafe(x) && /^[a-z]+$/.test(x) && x.length > 2))).slice(0, 2);
  if (lures.length < 2) return null;
  const { options, answer } = place(rng, { label: t }, lures.map(label => ({ label })));
  return { type: 'choice', act: 'word-sum', ev: 'apply', skill: 'encode', item: 'word:' + wordId, word: wordId,
    prompt: { text: w.morph.join(' + '), audio: [], after: ['w:' + wordId] }, options, answer, opts: options.length, credits: wcredits(w) };
}

/** Build a word from its meaningful parts (prefix / base / suffix tiles). */
export function affixBuild(C, wordId, unit, rng) {
  const w = C.words[wordId];
  if (!w.morph || w.morph.join('') !== w.t.toLowerCase()) return null;
  const known = C.wordList.filter(x => x.morph && x.u <= unit).flatMap(x => x.morph).filter(m => !w.morph.includes(m));
  const lures = dedupe(rng.shuffle(known)).slice(0, Math.min(2, Math.max(0, 6 - w.morph.length)));
  const tray = rng.shuffle([...w.morph.map(label => ({ label })), ...lures.map(label => ({ label }))]);
  return { type: 'build', act: 'affix-build', ev: 'apply', skill: 'encode', item: 'word:' + wordId, word: wordId,
    prompt: { audio: ['w:' + wordId], pic: w.pic, replay: true }, slots: w.morph.slice(), tray, opts: tray.length,
    sim: { steps: w.morph.map((_, i) => tray.length - i) }, credits: wcredits(w) };
}

// ------------------------------------------------------------------ Stage 0 (oral, no print required)
const ORAL_SETS = { 1: ['s', 'm', 't', 'a'], 2: ['i', 'n', 'p', 'o', 'd'], 3: ['s', 'm', 't', 'a', 'i', 'n', 'p', 'o', 'd', 'g', 'k', 'e'] };
export function initialSound(C, rng, set = 3, targetId = null) {
  const ids = ORAL_SETS[set] || ORAL_SETS[3];
  const id = targetId || rng.pick(ids);
  const g = C.gpcs[id];
  const ans = rng.pick(g.bank);
  const others = rng.sample(ids.filter(x => C.gpcs[x].ph.join() !== g.ph.join()), 2).map(x => { const b = rng.pick(C.gpcs[x].bank); return { pic: b[1], word: b[0], audio: 'b:' + b[0] }; });
  const { options, answer } = place(rng, { pic: ans[1], word: ans[0], audio: 'b:' + ans[0] }, others);
  return { type: 'choice', act: 'initial-sound', ev: 'recog', skill: 'oral', item: keys.oral('initial'), prompt: { audio: ['gpc:' + id], replay: true, oral: true },
    options, answer, opts: 3, credits: [{ id: keys.oral('initial'), kind: 'oral' }], ph: id };
}
export function sameDifferent(C, rng, packs) {
  const sets = packs.flatMap(p => p.sets);
  const set = rng.pick(sets);
  const same = rng.chance(0.5);
  const [a, b] = rng.sample(set, 2);
  const options = [{ label: '=', same: true, icon: 'same' }, { label: '≠', same: false, icon: 'diff' }];
  return { type: 'choice', act: 'same-different', ev: 'recog', skill: 'oral', item: keys.oral('samediff'),
    prompt: { audio: ['w:' + a, 'w:' + (same ? a : b)], replay: true, oral: true, gap: 0.5 }, options, answer: same ? 0 : 1, opts: 2,
    credits: [{ id: keys.oral('samediff'), kind: 'oral' }] };
}
export function syllableTap(C, rng) {
  const [word, pic, n] = rng.pick(SYLL_WORDS);
  const options = [1, 2, 3].map(k => ({ label: String(k), n: k }));
  return { type: 'choice', act: 'syllable', ev: 'recog', skill: 'oral', item: keys.oral('syllable'),
    prompt: { audio: ['b:' + word], pic, replay: true, oral: true }, options, answer: n - 1, opts: 3,
    credits: [{ id: keys.oral('syllable'), kind: 'oral' }] };
}

// ------------------------------------------------------------------ results -> evidence
/** res: { ok, lat?, lure?, pick?, tokOk?: boolean[], partOk?: boolean[] }. Applies evidence for every credited item. */
export function applyResult(state, C, q, res, now, record) {
  if(q.model)return;
  const base = { ev: q.ev, act: q.act, opts: q.opts, lat: res.lat ?? null, t: now };
  if (q.type === 'sentence') {
    q.tokens.forEach((k, i) => {
      const ok = res.tokOk ? !!res.tokOk[i] : !!res.ok;
      const c = C.classify(k, 99);
      if (c.kind === 'word') { for (const g of dedupe(c.word.g)) if (!SILENT_IDS.has(g)) record(state, keys.gpc(g), 'gpc', { ...base, ok }); for (const pt of c.word.pat || []) record(state, 'pat:' + pt, 'pat', { ...base, ok }); }
      else if (c.kind === 'vocab') record(state, keys.voc(c.vocab.id), 'voc', { ...base, ok });
      else if (c.kind === 'tricky') record(state, keys.tricky(c.tricky.id), 'tricky', { ...base, ok });
    });
    return;
  }
  const missed = missedParts(C, q, res);
  for (const cr of q.credits) {
    const g = cr.kind === 'gpc' ? cr.id.slice(4) : null;
    const indirect = !!g && (['word-sum', 'affix-build', 'syllable-chop'].includes(q.act) ||
      (q.type === 'chain' && g !== C.words[q.to].g[q.pos]) || (!!missed && !missed.has(g)));
    record(state, cr.id, cr.kind, { ...base, ok: !!res.ok, lure: res.lure, indirect });
  }
}
/** Which sounds a wrong word was wrong about, or null when that cannot be told. */
function missedParts(C, q, res) {
  if (res.ok || !q.word) return null;
  const g = C.words[q.word].g;
  if (q.act === 'spell-tiles' && res.partOk) return new Set(g.filter((_, i) => !res.partOk[i]));
  const pos = q.options?.[res.pick]?.pos;
  return pos != null ? new Set([g[pos]]) : null;
}

/** Random-answer simulation for choice-type questions: returns a first-try result. */
export function simulateRandom(q, rng) {
  if (q.type === 'choice') { const i = rng.int(q.options.length); return { ok: i === q.answer, lure: q.options[i].gpc, lat: 1500 }; }
  if (q.type === 'build' || q.type === 'chain') return { ok: q.sim.steps.every(n => rng.int(n) === 0), lat: 3000 };
  if (q.type === 'sentence') { const tokOk = q.sim.steps.map(n => rng.int(n) === 0); return { ok: tokOk.every(Boolean), tokOk, lat: 3000 }; }
  return { ok: false };
}

// Sample unseen arrangements after the book, without picture cues or a demonstration.
export function bookChecks(C,unit,rng){
  const words=C.wordsAt(unit,{names:false,functionWords:false});
  const recent=words.filter(w=>w.u>=unit-2);
  return rng.sample(recent.length>=2?recent:words,2).map(w=>{
    const q=blendChoose(C,w.id,unit,rng);
    q.prompt.pic='';
    q.independent=true;
    return q;
  });
}
/** Three questions for one reading: what happened, why, and order or evidence.
 *  Rereading brings questions not asked yet, then ones that were missed. */
export function pickQuestions(book, record, rng) {
  const done = record?.qs || {}, rank = i => done[i] === undefined ? 0 : done[i] ? 2 : 1;
  const kind = q => ['line', 'order'].includes(q.type) ? 'text' : q.type === 'literal' ? 'literal' : 'think';
  const picks = [];
  const take = (k, n) => rng.shuffle(book.questions.map((q, i) => i).filter(i => (!k || kind(book.questions[i]) === k) && !picks.includes(i)))
    .sort((a, b) => rank(a) - rank(b)).slice(0, n).forEach(i => picks.push(i));
  take('literal', 1); take('think', 1); take('text', 1);
  if (picks.length < 3) take(null, 3 - picks.length);
  const order = { literal: 0, think: 1, text: 2 };
  return picks.sort((a, b) => order[kind(book.questions[a])] - order[kind(book.questions[b])]);
}
// Most answers right, and the sentence question among them: pictures cannot answer that one.
export const understands=(answers,read=[])=>answers.length>0 && answers.filter(Boolean).length>answers.length/2 && read.every(Boolean);
export const needsReading=q=>q.line!=null;
