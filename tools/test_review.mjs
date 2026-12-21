import assert from 'node:assert/strict';
import {loadCurriculumNode} from '../src/learn/loader.node.js';
import {getItem,newState} from '../src/learn/mastery.js';
import {makeRng} from '../src/learn/rng.js';
import {stepQuestions} from '../src/learn/lessonplan.js';

const C=loadCurriculumNode(), day=86400000, now=100*day;
function visit(gap,skill,n=6){
  const state=newState();
  function seen(key,rung,days){
    const item=getItem(state,key,key.startsWith('tr:')?'tricky':'gpc');
    item.last=now-days*day;
    item.rung=rung;
    item.a.push({at:item.last,ok:true});
  }
  for(const g of C.unitById[6].newGpcs)seen('gpc:'+g,0,0);
  seen(skill,4,gap);
  seen('gpc:ee',4,90); // later unit, unavailable
  state.reteach=['gpc:j'];
  return stepQuestions(C,state,{type:'retrieval',n},makeRng(8),{now,unit:6,used:new Set()});
}
for(const skill of ['tr:the','gpc:s']){
  const covers=q=>q.credits.some(c=>c.id===skill);
  for(const gap of [1,7,28]){
    const questions=visit(gap,skill);
    assert.equal(questions.length,6);
    assert.equal(questions[0].item,'gpc:j');
    assert(questions.some(covers),'Overdue '+skill+' missed after '+gap+' days');
    assert(!questions.some(q=>q.credits.some(c=>c.id==='gpc:ee')));
  }
  assert(!visit(0,skill).some(covers));
  assert.equal(visit(7,skill,2).length,2);
}
console.log('PASS delayed review after 1, 7 and 28 days');

// Exercise the new transfer words through the actual retrieval path.
const additions=['nin','mip','cug','heg','lom','leck','jup','yut','zup'];
for(const id of additions){
  const w=C.words[id];
  assert.equal(w.tier,'silly');
  assert(!C.wordList.some(other=>other!==w && other.ph.join()===w.ph.join()),id+' has a sound-alike');
  const state=newState();
  const skill=id==='leck'?'ck':w.g[0]==='m'?'p':w.g[0];
  const item=getItem(state,'gpc:'+skill,'gpc');
  item.rung=3;item.a.push({at:now,ok:true});item.last=now;
  const used=new Set(C.sillyAt(w.u).filter(x=>x.id!==id).map(x=>x.id));
  const [q]=stepQuestions(C,state,{type:'retrieval',n:1},makeRng(9),{now,unit:w.u,used});
  assert.equal(q.act,'pseudo');
  assert.equal(q.options[q.answer].label,id);
  assert.equal(new Set(q.options.map(x=>x.label)).size,3);
  assert.deepEqual(q.prompt.audio,['w:'+id]);
}
assert(C.sillyAt(4).filter(w=>w.g.includes('c')).length>=2);
assert(C.wordsWithGpc('e_e',24).filter(w=>w.tier!=='name').length>=3);
console.log('PASS transfer bank and split-e coverage');
