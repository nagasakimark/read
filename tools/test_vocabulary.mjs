// Milestone 4, box 1: meanings, sounding out, pictures and wrong answers for every word.
import assert from 'node:assert/strict';
import {hasDrawing,splitPictures} from '../src/game/vocabulary.js';
import {picture} from '../src/game/pictures.js';
import {loadCurriculumNode} from '../src/learn/loader.node.js';
import * as Q from '../src/learn/questions.js';
import {BANK_JA} from '../src/game/bankja.js';
import {makeRng} from '../src/learn/rng.js';

const C=loadCurriculumNode();
const real=C.wordList.filter(w=>!['silly','epen'].includes(w.tier));

// Made-up words must not sound like a word the course teaches.
const spoken=new Map(real.filter(w=>w.tier!=='function').map(w=>[w.ph.join(),w.id]));
for(const w of C.wordList.filter(w=>w.tier==='silly')){
  assert(!spoken.has(w.ph.join()),w.id+' sounds like '+spoken.get(w.ph.join()));
  assert(!w.pic && !w.ja,w.id);
}
// Sounding out says each sound once and in order.
for(const w of C.wordList){
  const s=Q.spoken(C,w);
  assert(s.length && s.every((g,i)=>g!==s[i-1] && C.gpcs[g].ph.length),w.id);
  assert.equal(s.flatMap(g=>C.gpcs[g].ph).join(),w.ph.join(),w.id+' is sounded out differently from its listed sounds');
}
for(const [w,ph] of Object.entries({phone:'f oa n',photo:'f oa t oa',zebra:'z ee b r schwa',letter:'l e t ur',happy:'h a p ee',played:'p l ai d',ankle:'a ng k schwa l',goldfish:'g oa l d f i sh',bunnies:'b u n ee z'}))
  assert.equal(C.words[w].ph.join(' '),ph,w);
// Everyday words carry a Japanese meaning. Every example-bank picture has one too.
for(const w of real)if(['common','loanword'].includes(w.tier))assert(w.ja,w.id);
for(const g of C.gpcList)for(const [w,pic] of [...g.bank||[],...g.fbank||[],...g.vbank||[]])
  assert(pic && (C.words[w]?.ja || BANK_JA[w]),g.id+' example '+w+' has no caption');
// Picture answers: three different pictures, three different captions, no shared meaning.
let n=0;
for(let seed=0;seed<25;seed++){
  const rng=makeRng(seed);
  for(const w of real){
    if(!w.pic||w.tier==='name'||w.tier==='function')continue;
    for(const unit of new Set([Math.max(w.u,2),38])){
      const q=Q.readMatchPicture(C,w.id,unit,rng);
      if(!q){assert(w.u<=2,w.id+' has no picture question at unit '+unit);continue;}
      n++;
      const ws=q.options.map(o=>C.words[o.word]);
      assert.equal(new Set(ws.map(x=>x.ja)).size,3,w.id+' '+ws.map(x=>x.ja));
      for(let i=0;i<3;i++)for(let j=0;j<i;j++)assert(!Q.sameMeaning(ws[i],ws[j]),ws[i].id+' and '+ws[j].id);
    }
  }
  for(const g of C.gpcList){
    if(['suffix','silent'].includes(g.type))continue;
    const q=Q.recallFlash(C,g.id,Math.max(g.unit,2),rng);n++;
    assert(q.options.length>=3,g.id);
    assert.equal(new Set(q.options.map(o=>o.pic)).size,q.options.length,g.id);
    assert.equal(new Set(q.options.map(o=>C.words[o.word]?.ja||BANK_JA[o.word])).size,q.options.length,g.id+' '+q.options.map(o=>o.word));
  }
}
// Validate the actual vector source, including all graphemes in a panel.
const ctx = new Proxy({}, {get:(o,k)=>o[k]||(()=>{})});
const pics=[...real.map(w=>w.pic),...C.gpcList.flatMap(g=>[...g.bank||[],...g.fbank||[],...g.vbank||[]].map(b=>b[1])),
  ...C.storyList.flatMap(s=>[...s.pages.map(p=>p.pic),...s.questions.filter(q=>q.answer).flatMap(q=>[q.answer[0],...q.distractors.map(d=>d[0])])]),...C.sentences.map(s=>s.pic),...Q.SYLL_BANK.map(x=>x[1])];
for(const p of pics)if(p&&p!=='draw:mat')for(const id of splitPictures(p))
  assert(hasDrawing(id)||picture(ctx,id,0,0,100),'Missing vocabulary drawing for '+id);
console.log('PASS meanings, sounding out and',n,'picture questions');
