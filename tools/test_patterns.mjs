// Milestone 4, box 3: spelling patterns, syllables and word parts are practised in varied
// words and more than one way, and come back in later units. Uses the real planner.
import assert from 'node:assert/strict';
import {loadCurriculumNode} from '../src/learn/loader.node.js';
import * as M from '../src/learn/mastery.js';
import * as Q from '../src/learn/questions.js';
import {planLesson,stepQuestions,practiceSpec} from '../src/learn/lessonplan.js';
import {makeRng} from '../src/learn/rng.js';
const C=loadCurriculumNode(), all=process.argv.includes('--report');
const state=M.newState(), rng=makeRng(12), child=makeRng(5);
for(let u=0;u<11;u++)M.skipUnit(state,u,0);
const seen={}; let now=0;
for(let n=0;n<700;n++){
  const next=M.nextLesson(C,state);if(!next)break;
  const spec=next.kind==='practice'?practiceSpec(next.unit):C.lessons[next.lessonId], ctx={used:new Set(),unit:spec.unit,now};
  for(const step of planLesson(C,state,spec,rng,now)){
    if(step.type==='story'){M.recordStory(state,step.unit??spec.unit,step.story,step.read,{decoded:true,qOk:true,now});continue;}
    for(const q of stepQuestions(C,state,step,rng,ctx)){
      now+=2e4;
      if(!q.model)Q.applyResult(state,C,q,{ok:child.chance(.9),lat:2000},now,M.record);
      const w=C.words[q.word||q.to];
      for(const p of w?.pat||[]){const s=seen[p]??={words:new Set(),acts:new Set(),units:new Set()};s.words.add(w.id);s.acts.add(q.act);s.units.add(spec.unit);}
    }
  }
  M.completeLesson(C,state,spec,now);now+=864e5;
}
assert(!M.nextLesson(C,state),'course not finished');
const weak=[];
for(const u of C.units)for(const p of u.newPatterns||[]){
  const s=seen[p], bank=C.wordList.filter(w=>w.pat?.includes(p)&&['common','loanword'].includes(w.tier)).length;
  const later=[...s?.units||[]].filter(x=>x>u.id+1).length;
  if(all)console.log(p.padEnd(12),'unit',u.id,'words',s.words.size,'of',bank,'activities',s.acts.size,'later units',later);
  if(!s||s.words.size<Math.min(5,bank)||s.acts.size<3)weak.push(p+' practice');
  if(u.id<=34&&later<1)weak.push(p+' never returns');
}
assert.deepEqual(weak,[]);
console.log('PASS',Object.keys(seen).length,'patterns practised in varied words and activities, and met again later');
