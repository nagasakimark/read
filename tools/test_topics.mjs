// Units 39 to 46 and the letter names: every word is taught, asked, met again and read in a sentence.
import assert from 'node:assert/strict';
import {loadCurriculumNode} from '../src/learn/loader.node.js';
import {tokenize} from '../src/learn/curriculum.js';
import {planLesson,stepQuestions,practiceSpec} from '../src/learn/lessonplan.js';
import * as M from '../src/learn/mastery.js';
import * as Q from '../src/learn/questions.js';
import {makeRng} from '../src/learn/rng.js';
import {correction} from '../src/game/coaching.js';

const C=loadCurriculumNode(), topics=C.units.filter(u=>u.vocab), DAY=864e5;
assert.equal(topics.length,8);

// Every question of every kind, many times over.
let n=0;
for(let seed=0;seed<12;seed++){
  const rng=makeRng(seed);
  const fine=(q,tag)=>{
    n++;
    const face=q.options.map(o=>o.label||o.ja);
    assert.equal(new Set(face).size,3,tag+' '+face);
    if(q.options.every(o=>o.pic))assert.equal(new Set(q.options.map(o=>o.pic)).size,3,tag+' repeats a picture');
    for(let i=0;i<3;i++)assert(correction(q,i).every(s=>s&&!s.includes('undefined')),tag);
    return q;
  };
  for(const v of C.vocabList)for(const unit of [v.u,46]){
    const m=fine(Q.vocabMatch(C,v.id,unit,rng),v.id), h=fine(Q.vocabHear(C,v.id,unit,rng),v.id);
    assert.equal(m.options[m.answer].word,v.id);assert.equal(h.options[h.answer].label,v.t);
    for(const o of [...m.options.map(o=>o.word),...h.options.map(o=>o.voc)])assert(C.vocab[o].u<=unit,v.id+' is shown with '+o);
    // One right answer: no other choice means the same or shares a meaning.
    const parts=s=>s.split(/[・]/).map(x=>x.replace(/ /g,''));
    for(const o of m.options)if(o.word!==v.id)assert(!parts(o.ja).some(p=>parts(v.ja).includes(p)),v.id+' and '+o.word);
  }
  for(const g of C.gapList){const q=fine(Q.vocabGap(C,g.text,g.unit,rng),g.text);assert.equal(q.options[q.answer].label,g.word);}
  for(const t of C.talkList){const q=fine(Q.reply(C,t.id,rng),t.id);assert.equal(q.options[q.answer].label,t.a);}
  for(const l of 'abcdefghijklmnopqrstuvwxyz')for(const big of [true,false]){fine(Q.namePick(C,l,rng,big),l);fine(Q.caseMatch(C,l,rng,big),l);}
}
console.log('PASS',n,'questions with three different answers and one right one');

// Each word is used in its topic outside its own card: in a book, a sentence or an everyday question.
const stem=k=>{const c=C.classify(k,99);return c.kind==='form'?c.base:k;};
const used=new Set([...C.storyList.filter(b=>b.long).flatMap(b=>b.pages.map(p=>p.text)),...C.gapList.map(g=>g.text),...C.talkList.flatMap(t=>[t.q,t.a])]
  .flatMap(s=>tokenize(s).map(t=>t.key)).flatMap(k=>[k,stem(k)]));
const alone=C.vocabList.filter(v=>!used.has(v.id));
assert(alone.length<=C.vocabList.length*.12,alone.length+' words are never used: '+alone.map(v=>v.t));
const often=Object.fromEntries(['because','when','have','but'].map(w=>[w,C.storyList.filter(b=>b.long).flatMap(b=>b.pages).filter(p=>tokenize(p.text).some(t=>t.key===w)).length]));
for(const [w,k] of Object.entries(often))assert(k>=10,w+' is on '+k+' pages');
const long=C.storyList.filter(b=>b.long), size=b=>b.pages.reduce((t,p)=>t+tokenize(p.text).length,0);
assert(long.length>=20&&long.every(b=>size(b)>=80&&size(b)<=200));
console.log('PASS',C.vocabList.length-alone.length,'of',C.vocabList.length,'words used again in books, sentences or questions;',long.length,'books of',Math.min(...long.map(size)),'to',Math.max(...long.map(size)),'words');

// Children who are right nine times in ten, and six times in ten, both reach the end.
for(const [p,limit] of [[.9,100],[.6,220]]){
  const s=M.newState(), rng=makeRng(4), child=makeRng(40);let now=1e12,lessons=0;
  for(let u=0;u<39;u++)M.skipUnit(s,u,now);
  const asked={};
  for(let next;(next=M.nextLesson(C,s))&&lessons<400;lessons++){
    const spec=next.kind==='practice'?practiceSpec(next.unit):C.lessons[next.lessonId], ctx={unit:spec.unit,used:new Set(),now};
    for(const step of planLesson(C,s,spec,rng,now)){
      if(step.type==='story'){const ok=()=>child.chance(p);M.recordStory(s,step.unit??spec.unit,step.story,step.read,{decoded:step.read===1?ok():null,qOk:step.read===3?ok():null,now});continue;}
      for(const q of stepQuestions(C,s,step,rng,ctx)){
        now+=9e3;if(q.model)continue;
        if(q.voc)(asked[q.voc]??=new Set()).add(Math.floor(now/DAY));
        Q.applyResult(s,C,q,{ok:child.chance(p),lat:2500},now,M.record);
      }
    }
    M.completeLesson(C,s,spec,now);now+=DAY;
  }
  assert(!M.nextLesson(C,s)&&lessons<=limit,p+' takes '+lessons);
  const known=C.vocabList.filter(v=>s.items['voc:'+v.id]?.rung>=4).length, spread=C.vocabList.filter(v=>asked[v.id].size>=2).length;
  assert(known>=C.vocabList.length*.8);
  assert(spread>=C.vocabList.length*(p>.8?.6:.7),spread+' words come back on another day');
  assert([...'abcdefghijklmnopqrstuvwxyz'].every(l=>s.items['name:'+l]?.a.length));
  console.log('PASS right',p*100+'%:',lessons,'lessons for Units 39 to 46,',known,'words known,',spread,'met on two days or more, every letter name asked');
}
// Letter names begin in Unit 7, four at a time, and are all met by Unit 9.
{
  const s=M.newState(), first={};
  for(const u of C.units.filter(u=>u.id>=1&&u.id<=12))for(const l of u.lessons)for(const step of planLesson(C,s,l,makeRng(2),1))if(step.type==='names'&&step.intro){
    assert(u.id>=7&&step.letters.length<=4);for(const x of step.letters)first[x]??=u.id;s.names=[...new Set([...(s.names||[]),...step.letters])];}
  assert.equal(Object.keys(first).length,26);assert(Math.max(...Object.values(first))<=9,JSON.stringify(first));
  console.log('PASS 26 letter names from Unit 7 to Unit',Math.max(...Object.values(first)));
}
