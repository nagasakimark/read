import { SYLL_BANK } from './questions.js';
// Which clips to download first, so that a learner who goes offline can still do the next lessons.
export function audioOrder(C, manifest, unit, ahead = 1) {
  const near = u => u <= unit + ahead && u >= unit - 1;
  const keys = [];
  for (const g of C.gpcList) if (unit < 2 || g.unit <= unit + ahead) keys.push('gpc:' + g.id);   // listening games use every sound
  for (const g of C.gpcList) if (unit < 2 || g.unit <= unit + ahead) for (const [w] of [...(g.bank || []), ...(g.fbank || []), ...(g.vbank || [])]) keys.push('b:' + w);
  for (const t of C.trickyList) if (t.release <= unit + ahead) keys.push('w:' + t.id);
  for (const w of C.wordList) if (near(w.u)) keys.push('w:' + w.id);
  for (const v of C.vocabList) if (v.u <= unit + ahead && v.u >= unit - 2) keys.push('w:' + v.id);
  for (const t of C.talkList) if (near(t.u)) keys.push('sent:' + t.q, 'sent:' + t.a);
  if (unit + ahead >= 7) for (const l of 'abcdefghijklmnopqrstuvwxyz') keys.push('name:' + l);
  for (const p of C.packs) if (p.unit <= unit + ahead || unit < 2) for (const w of p.sets.flat()) keys.push('w:' + w, 'b:' + w);
  for (const s of C.sentences) if (near(s.unit)) keys.push('sent:' + s.text);
  for (const b of C.storyList) if (near(b.unit)) {
    for (const p of b.pages) keys.push('sent:' + p.text);
    for (const q of b.questions || []) if (q.q) keys.push('sent:' + q.q);
  }
  // Listening games draw on every picture word.
  for (const [w] of SYLL_BANK) keys.push('b:' + w);
  // Earlier words come back in review.
  for (const w of C.wordList) if (w.u < unit - 1) keys.push('w:' + w.id);
  return [...new Set(keys.map(k => manifest[k]).filter(Boolean).map(f => 'audio/' + f))];
}
