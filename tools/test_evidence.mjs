// Milestone 3, box 1. Recognition, recall, blending, spelling, transfer and
// delayed retention are separate evidence. Fixed clock and seeds throughout.
import assert from 'node:assert/strict';
import {loadCurriculumNode} from '../src/learn/loader.node.js';
import * as M from '../src/learn/mastery.js';
import * as Q from '../src/learn/questions.js';
import {planLesson,stepQuestions,practiceSpec} from '../src/learn/lessonplan.js';
import {makeRng} from '../src/learn/rng.js';

const C=loadCurriculumNode(), start=Date.UTC(2026,10,9), min=60000, hour=60*min;
const apply=(state,q,ok,now,extra={})=>Q.applyResult(state,C,q,{ok,...extra},now,M.record);
const strand=(state,id,name)=>M.strandOf(state.items[id],name);

// --- One child recognises s every time and never spells it.
function recogniser(){
  const state=M.newState(), rng=makeRng(4);
  let now=start;
  for(let i=0;i<4;i++){
    apply(state,Q.listenPick(C,'s',3,rng),true,now+=min);
    apply(state,Q.recallFlash(C,'s',3,rng),true,now+=min);
    apply(state,Q.blendChoose(C,'sit',3,rng),true,now+=min);
    apply(state,Q.readMatchPicture(C,'sun',4,rng)||Q.blendChoose(C,'sat',3,rng),true,now+=min);
    // Only the first tile, s, is misplaced.
    const q=Q.spellTiles(C,'sit',3,rng);
    apply(state,q,false,now+=min,{partOk:[false,true,true]});
  }
  return {state,now,rng};
}
{
  const {state,now,rng}=recogniser();
  assert.equal(strand(state,'gpc:s','recog').status,'strong');
  assert.equal(strand(state,'gpc:s','recall').status,'strong');
  assert.equal(strand(state,'gpc:s','blend').status,'strong');
  assert.equal(strand(state,'gpc:s','spell').status,'weak');
  assert.equal(strand(state,'gpc:s','transfer').status,'new');
  // Correctly placed tiles in the same word are not blamed.
  assert.equal(strand(state,'gpc:t','spell').status,'new');
  assert.deepEqual([M.weakSkills(C,state,3)[0].id,M.weakSkills(C,state,3)[0].strand],['gpc:s','spell']);

  // The next visit practises spelling s, starting from Mikan's example.
  for(const spec of [C.lessons.L3_1,practiceSpec(3)]){
    const steps=planLesson(C,state,spec,makeRng(2),now+20*hour);
    const weak=steps.filter(s=>s.type==='weak');
    assert.equal(weak.length,1,'one weak skill per plan');
    assert.deepEqual([weak[0].id,weak[0].strand],['gpc:s','spell']);
    const qs=stepQuestions(C,state,weak[0],makeRng(3),{used:new Set(),unit:3,now});
    assert(qs.length>=3);
    assert(qs.every(q=>q.act==='spell-tiles' && q.credits.some(c=>c.id==='gpc:s')));
    assert(qs[0].model && qs.slice(1).every(q=>!q.model));
    assert.equal(new Set(qs.map(q=>q.word)).size,qs.length);
  }

  // A helped completion changes nothing. LessonScene never records one, and a
  // model is dropped here as well.
  const before=JSON.stringify(state);
  apply(state,{...Q.spellTiles(C,'sat',3,rng),model:true},true,now+hour);
  assert.equal(JSON.stringify(state),before);
  // One later solo answer counts, without erasing the weakness.
  apply(state,Q.spellTiles(C,'sat',3,rng),true,now+24*hour);
  assert.equal(strand(state,'gpc:s','spell').status,'weak');
  assert.equal(strand(state,'gpc:s','recog').status,'strong');
  for(let i=1;i<4;i++)apply(state,Q.spellTiles(C,'sat',3,rng),true,now+(24+i)*hour);
  assert.equal(strand(state,'gpc:s','spell').status,'strong');
  assert(!M.weakSkills(C,state,3).some(w=>w.id==='gpc:s'));
}
console.log('PASS recognises but cannot spell: spelling stays weak and is practised next');

// --- Each strand can be the only weak one, and gets its own kind of practice.
const makers={
  recog:(rng)=>Q.listenPick(C,'m',4,rng), recall:(rng)=>Q.recallFlash(C,'m',4,rng),
  blend:(rng)=>Q.blendChoose(C,'mat',4,rng), spell:(rng)=>Q.spellTiles(C,'mat',4,rng),
  transfer:(rng)=>Q.pseudoWord(C,C.sillyAt(4).find(w=>w.g.includes('m')).id,4,rng)
};
const drills={recog:['listen-pick'],recall:['recall-flash'],blend:['blend-choose','read-match'],
  spell:['spell-tiles'],transfer:['pseudo'],retention:['recall-flash']};
for(const bad of Object.keys(makers)){
  const state=M.newState(), rng=makeRng(6);
  let now=start;
  for(let i=0;i<4;i++)for(const [name,make] of Object.entries(makers))apply(state,make(rng),name!==bad,now+=min);
  for(const name of Object.keys(makers))
    assert.equal(strand(state,'gpc:m',name).status,name===bad?'weak':'strong',bad+' / '+name);
  const [step]=planLesson(C,state,C.lessons.L4_2,makeRng(1),now+hour).filter(s=>s.type==='weak');
  assert.equal(step.strand,bad);
  const qs=stepQuestions(C,state,step,makeRng(1),{used:new Set(),unit:4,now});
  assert(qs.length>=2 && qs.every(q=>drills[bad].includes(q.act)),bad+' got '+qs.map(q=>q.act));
}
console.log('PASS recognition, recall, blending, spelling and transfer are weak independently');

// --- Retention is the first answer after a day away, not a repeat within a visit.
{
  const state=M.newState(), rng=makeRng(6);
  let now=start;
  for(let i=0;i<6;i++)apply(state,Q.recallFlash(C,'m',4,rng),true,now+=min);
  assert.equal(strand(state,'gpc:m','retention').n,0);
  for(let day=1;day<=3;day++){
    now=start+day*26*hour;
    apply(state,Q.recallFlash(C,'m',4,rng),false,now);
    for(let i=0;i<4;i++)apply(state,Q.recallFlash(C,'m',4,rng),true,now+=min);
  }
  assert.equal(strand(state,'gpc:m','retention').n,3);
  assert.equal(strand(state,'gpc:m','retention').status,'weak');
  assert.equal(strand(state,'gpc:m','recall').status,'strong');
  const [step]=planLesson(C,state,C.lessons.L4_2,makeRng(1),now+hour).filter(s=>s.type==='weak');
  assert.equal(step.strand,'retention');
  assert(stepQuestions(C,state,step,makeRng(1),{used:new Set(),unit:4,now}).every(q=>q.act==='recall-flash'));
}
console.log('PASS delayed retention is separate from same-day recall');

// --- Tricky words: choosing and building are different.
{
  const state=M.newState(), rng=makeRng(6);
  let now=start;
  for(let i=0;i<4;i++){
    apply(state,Q.trickyChoose(C,'the',4,rng),true,now+=min);
    apply(state,Q.heartBuild(C,'the',4,rng),false,now+=min);
  }
  assert.equal(strand(state,'tr:the','recog').status,'strong');
  assert.equal(strand(state,'tr:the','spell').status,'weak');
  const qs=stepQuestions(C,state,{type:'weak',id:'tr:the',strand:'spell',n:3},makeRng(1),{used:new Set(),unit:4,now});
  assert(qs.length>=2 && qs.every(q=>q.act==='heart-build'));
}
console.log('PASS tricky words separate choosing from building');

// --- A missed blend or silly word blames the part that differed.
{
  const state=M.newState(), rng=makeRng(9);
  const q=Q.blendChoose(C,'mat',4,rng);
  const pick=q.options.findIndex(o=>o.pos!=null), part=C.words.mat.g[q.options[pick].pos];
  for(let i=0;i<4;i++)apply(state,q,false,start+i*min,{pick});
  for(const g of ['m','a','t'])assert.equal(strand(state,'gpc:'+g,'blend').status,g===part?'weak':'new',g);
}
console.log('PASS a wrong word blames the part that differed');

// --- Saves from before this change carry none of the new fields.
{
  const old=M.newState(), t=start-30*24*hour;
  const it=M.getItem(old,'gpc:s','gpc');
  Object.assign(it,{first:t,last:t,rung:4,r4:t});
  for(const [ev,act] of [['recog','listen-pick'],['recall','recall-flash'],['apply','spell-tiles']])
    for(let i=0;i<4;i++)it.a.push({t,ok:1,ev,act,o:3,lat:null});
  old.items['tr:the']={id:'tr:the',kind:'tricky',first:t,last:t,hl:12,rung:1,r4:null,a:[{t,ok:1}]};
  const state=JSON.parse(JSON.stringify(old));
  assert.equal(strand(state,'gpc:s','spell').status,'strong');
  assert.equal(strand(state,'gpc:s','retention').status,'new');
  for(const u of C.units)for(const l of u.lessons)planLesson(C,state,l,makeRng(1),start);
  assert.equal(state.items['gpc:s'].rung,4);
  apply(state,Q.recallFlash(C,'s',3,makeRng(1)),true,start);
  assert.equal(strand(state,'gpc:s','retention').n,1);
}
console.log('PASS earlier saves load and keep their progress');

// --- Attempts of one kind never push out another.
{
  const {state}=recogniser(), rng=makeRng(4);
  for(let i=0;i<200;i++)apply(state,Q.blendChoose(C,'sit',3,rng),true,start+10*hour+i*min);
  assert.equal(strand(state,'gpc:s','spell').status,'weak');
  assert(state.items['gpc:s'].a.length<90);
}
console.log('PASS frequent reading does not hide weak spelling');

// --- Weak spelling must not hold reading back, or read as strong spelling.
{
  const spelling=new Set(['spell-tiles','word-chain','heart-build','affix-build','word-sum']);
  const state=M.newState(), rng=makeRng(3), child=makeRng(8);
  let now=start, lessons=0, practised=0;
  while(M.nextLesson(C,state)?.unit<7){
    assert(++lessons<=70,'reading held back at unit '+M.nextLesson(C,state).unit);
    const next=M.nextLesson(C,state);
    const spec=next.kind==='practice'?practiceSpec(next.unit):C.lessons[next.lessonId];
    const ctx={used:new Set(),unit:spec.unit,now};
    for(const step of planLesson(C,state,spec,rng,now)){
      if(step.type==='weak' && step.strand==='spell')practised++;
      if(step.type==='story'){
        M.recordStory(state,spec.unit,step.story,step.read,{decoded:step.read===1?true:null,qOk:step.read===3?true:null,now});
        continue;
      }
      for(const q of stepQuestions(C,state,step,rng,ctx))apply(state,q,child.chance(spelling.has(q.act)?.1:.97),now+=20000);
    }
    M.completeLesson(C,state,spec,now);
    now+=24*hour;
  }
  const sounds=C.gpcsUpTo(6).map(g=>'gpc:'+g.id);
  const weak=sounds.filter(id=>strand(state,id,'spell').status==='weak').length;
  assert(weak>sounds.length*.6,'weak spelling was hidden: '+weak+' of '+sounds.length);
  assert(practised>lessons/2);
  console.log('PASS a reader who cannot spell passes Units 0-6 in',lessons,'lessons with',weak,'sounds still flagged for spelling');
}
