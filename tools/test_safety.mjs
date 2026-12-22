// Nothing rude, sexual, violent or discriminatory may appear as a word or a wrong answer.
// Generates every one-sound swap for every word in every unit, then samples real questions.
import assert from 'node:assert/strict';
import {loadCurriculumNode} from '../src/learn/loader.node.js';
import {tokenize} from '../src/learn/curriculum.js';
import {BLOCKED,isUnsafe} from '../src/learn/safety.js';
import * as Q from '../src/learn/questions.js';
import {makeRng} from '../src/learn/rng.js';

const C=loadCurriculumNode();
assert(BLOCKED.size>300 && !isUnsafe('cat') && [...BLOCKED].every(isUnsafe));
for(const w of C.wordList)assert(!isUnsafe(w.t),'word '+w.id);
for(const t of C.trickyList)assert(!isUnsafe(t.t),t.id);
for(const s of [...C.sentences.map(s=>s.text),...C.storyList.flatMap(b=>[b.title,...b.pages.map(p=>p.text),...b.questions.map(q=>q.q)])])
  for(const {key} of tokenize(s))assert(!isUnsafe(key),s);
let n=0;
for(let unit=1;unit<=46;unit++)for(const w of C.wordList)if(w.u<=unit && w.tier!=='epen')
  for(const m of C.mutations(w.id,unit)){n++;assert(!isUnsafe(m.text),w.id+' at unit '+unit);}
let asked=0;
for(let seed=0;seed<6;seed++){
  const rng=makeRng(seed);
  for(const w of C.wordList){
    if(w.tier==='epen')continue;
    for(const unit of new Set([w.u,38])){
      const make=w.tier==='silly'?[Q.pseudoWord]:[Q.blendChoose,...(w.morph?[Q.wordSum]:[]),...(w.syl?[Q.syllableChop]:[])];
      for(const f of make){
        const q=f(C,w.id,unit,rng);if(!q)continue;asked++;
        for(const [i,o] of q.options.entries()){assert(!isUnsafe(o.label),w.id);if(i!==q.answer)for(const part of o.label.split('·'))assert(part.length<3 || !isUnsafe(part),w.id+' '+f.name);}
        assert(q.options.length>=(f===Q.syllableChop?2:3),w.id+' lost its choices');
      }
    }
  }
}
let links=0;
for(let unit=2;unit<=46;unit++){
  const rng=makeRng(unit);
  for(let i=0;i<60;i++)for(const q of Q.wordChains(C,unit,rng,4)){
    links++;assert(q.options.length>=2,unit+' '+q.to+' has one choice');
    for(const o of q.options)assert(!isUnsafe(q.start.map((l,k)=>k===q.pos?o.label:l).join('')),q.to+' with '+o.label);
  }
}
console.log('PASS',links,'word-chain links have a choice and no unsafe result');
console.log('PASS no unsafe text in',n,'generated swaps and',asked,'sampled questions');
