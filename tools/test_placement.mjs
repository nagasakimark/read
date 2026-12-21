// Milestone 3, box 3. Run the real placement scene with simulated children, then
// continue the course from where each was placed, and after long absences.
import assert from 'node:assert/strict';
import {loadCurriculumNode} from '../src/learn/loader.node.js';
import * as M from '../src/learn/mastery.js';
import * as Q from '../src/learn/questions.js';
import {LEVELS,confirmBand} from '../src/learn/placement.js';
import {planLesson,stepQuestions,practiceSpec} from '../src/learn/lessonplan.js';
import {LessonScene} from '../src/game/lesson.js';
import {makeRng} from '../src/learn/rng.js';

const C=loadCurriculumNode(), DAY=86400000, start=Date.UTC(2026,10,9);

// Every band has four usable questions that show no picture and repeat nothing.
for(let i=0;i<LEVELS.length;i++)for(let seed=0;seed<40;seed++){
  const qs=confirmBand(C,i,makeRng(seed));
  assert.deepEqual(qs.map(q=>q.act),['pseudo','spell-tiles','pseudo','pseudo'],'band '+LEVELS[i]);
  assert.equal(new Set(qs.map(q=>q.word)).size,4);
  for(const q of qs){
    const w=C.words[q.word];
    assert(!q.prompt.pic && w.u<=LEVELS[i] && w.u>(LEVELS[i-1]??0));
    if(q.options)assert.equal(new Set(q.options.map(o=>o.label)).size,3);
  }
}
console.log('PASS picture-free checks in all',LEVELS.length,'bands');

async function place(seed,answer){
  const state=M.newState(), rng=makeRng(seed), child=makeRng(seed+900);
  state.pendingStart=true;
  let asked=0;
  const app={C,state,rng,save:async()=>{},goHome(){}};
  const scene=new LessonScene(app,{kind:'placement'});
  Object.assign(scene,{sfx(){},speak(){},parts:{burst(){}},askChoice:async()=>{},askBuild:async()=>{},
    async ask(q){asked++;return {ok:answer(q,child)};}});
  await scene.placement();
  assert(!Object.keys(state.items).length,'placement answers entered the learner evidence');
  await scene.ui[0].onTap();
  return {state,asked,start:state.placed.start};
}
const known=(q,unit)=>C.words[q.word].u<=unit;
const many=async(f,n=300)=>{const r=[];for(let s=0;s<n;s++)r.push(await place(s,f));return r;};
const share=(list,f)=>list.filter(f).length/list.length;

// Accurate readers of any level land right after the last band they know.
for(const unit of [0,...LEVELS]){
  const r=await many(q=>known(q,unit),20);
  assert(r.every(x=>x.start===(unit?unit+1:0)),'reader of '+unit);
}
// A child who knows picture words but not letter sounds is no longer skipped ahead.
const pictures=await many((q,r)=>q.act==='read-match'?true:q.act==='spell-tiles'?r.chance(.05):r.chance(1/3));
const guess=await many((q,r)=>q.type==='choice'?r.chance(1/3):r.chance(.05));
// Reads accurately up to Unit 14, cannot spell.
const nospell=await many(q=>q.act!=='spell-tiles' && known(q,14),100);
const careful=await many((q,r)=>known(q,18)?r.chance(.93):r.chance(1/3));
assert(share(guess,x=>x.start>0)<.02);
assert(share(pictures,x=>x.start>0)<.35);
assert(nospell.every(x=>x.start===15),'spelling alone lowered a reader');
assert(share(careful,x=>x.start>LEVELS[4]+1)<.05);
assert(share(careful,x=>x.start===19)>.6,'careful reader placed low');
const longest=Math.max(...[...pictures,...guess,...nospell,...careful].map(x=>x.asked));
assert(longest<=36+16,'placement took '+longest);
const mean=r=>(r.reduce((t,x)=>t+x.start,0)/r.length).toFixed(1);
console.log('PASS placement. Mean start: guessing',mean(guess),'· pictures only',mean(pictures),'(32 before) · Unit 18 reader at 93%',mean(careful),'(10.1 when one slip ended the climb)','· longest',longest,'questions');

// Continue from a state. Returns the lessons needed and what the units took.
function study(state,{seed=1,accuracy=1,lessons=400,until=99,now=start,skill}={}){
  const rng=makeRng(seed), child=makeRng(seed+7), per={};
  const right=q=>child.chance(skill?skill(q):accuracy);
  let n=0;
  for(;n<lessons;n++){
    const next=M.nextLesson(C,state);
    if(!next||next.unit>=until)break;
    const spec=next.kind==='practice'?practiceSpec(next.unit):C.lessons[next.lessonId];
    const ctx={used:new Set(),unit:spec.unit,now};
    for(const step of planLesson(C,state,spec,rng,now)){
      if(step.type==='story'){
        M.recordStory(state,step.unit??spec.unit,step.story,step.read,{decoded:step.read===1?right({})&&right({}):null,qOk:step.read===3?right({}):null,now});
        continue;
      }
      for(const q of stepQuestions(C,state,step,rng,ctx)){now+=20000;if(!q.model)Q.applyResult(state,C,q,{ok:right(q),lat:2000},now,M.record);}
    }
    M.completeLesson(C,state,spec,now);
    per[spec.unit]=(per[spec.unit]||0)+1;
    now+=DAY;
  }
  return {n,now,per,done:!M.nextLesson(C,state)};
}

// After placement the sounds that were skipped are checked, and never block.
for(const unit of [6,14,18,27]){
  const {state,start:first}=await place(5,q=>known(q,unit));
  const r=study(state,{until:first+3,lessons:60});
  assert(M.isUnitPassed(state,first+2),'placed at '+first+' stuck after '+r.n);
  const old=C.gpcList.filter(g=>g.unit<first&&!['suffix','silent'].includes(g.type));
  const checked=old.filter(g=>state.items['gpc:'+g.id]?.a.some(a=>a.act==='recall-flash'));
  assert(checked.length>=Math.min(8,old.length*.3),'skipped sounds not reviewed: '+checked.length);
}
// If one of them turns out to be unknown it is taught again.
{
  const {state,start:first}=await place(5,q=>known(q,14));
  study(state,{lessons:40,until:first+4,skill:q=>q.credits?.some(c=>c.id==='gpc:sh')?.1:.97});
  const it=state.items['gpc:sh'];
  assert(it && !M.assumed(C,state,'gpc:sh'));
  assert(it.a.filter(a=>['listen-pick','recall-flash'].includes(a.act)).length>=3,'unknown skipped sound not practised');
}
console.log('PASS skipped sounds are reviewed, retaught if unknown and never block a unit');

// Returning after weeks or months: same place, review first, nothing lost, no loop.
for(const [unit,accuracy] of [[4,.9],[12,.85],[22,.9],[30,.85]]){
  const base=M.newState();
  const first=study(base,{seed:unit,accuracy,until:unit,lessons:500});
  study(base,{seed:unit,accuracy,lessons:2,now:first.now});
  const saved=JSON.stringify(base);
  const steady=study(JSON.parse(saved),{seed:3,accuracy,until:unit+1,now:first.now+2*DAY});
  for(const days of [21,60,200]){
    const state=JSON.parse(saved), now=first.now+days*DAY;
    const before=M.nextLesson(C,state), passed=Object.values(state.units).filter(u=>u.passed).length;
    assert.equal(before.unit,unit);
    const next=before.kind==='practice'?practiceSpec(unit):C.lessons[before.lessonId];
    const plan=planLesson(C,state,next,makeRng(1),now);
    assert(['revisit','retrieval'].includes(plan[0].type));
    assert.equal(JSON.stringify(state),saved,'planning changed the save');
    const r=study(state,{seed:3,accuracy,until:unit+1,now,lessons:60});
    assert(M.isUnitPassed(state,unit),'unit '+unit+' not passed '+days+' days later');
    assert(r.n<=steady.n+8,'unit '+unit+' after '+days+' days took '+r.n+', without a break '+steady.n);
    assert(Object.values(state.units).filter(u=>u.passed).length>passed,'a passed unit was lost');
  }
}
console.log('PASS returning after 21, 60 and 200 days');

// A child whose memory has faded gets lower marks at first and still recovers.
{
  const state=M.newState();
  const first=study(state,{seed:2,accuracy:.9,until:10,lessons:300});
  const faded=study(state,{seed:2,accuracy:.55,lessons:6,now:first.now+120*DAY});
  assert(!M.isUnitPassed(state,11));
  const back=study(state,{seed:4,accuracy:.88,until:12,lessons:60,now:faded.now});
  assert(M.isUnitPassed(state,11),'did not recover in '+back.n);
}
console.log('PASS faded memory is practised without passing early or losing units');
