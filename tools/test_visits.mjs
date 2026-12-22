// Milestone 3, box 2. Play whole courses as ten-minute visits with breaks, using
// the same planning, pausing and resuming code as the game.
import assert from 'node:assert/strict';
import {loadCurriculumNode} from '../src/learn/loader.node.js';
import * as M from '../src/learn/mastery.js';
import * as Q from '../src/learn/questions.js';
import {planLesson,stepQuestions,practiceSpec} from '../src/learn/lessonplan.js';
import {VISIT,PLAY_SECONDS,stepSeconds,pauseBefore,roomForPlay,resumeVisit,noteStop} from '../src/learn/visit.js';
import {makeRng} from '../src/learn/rng.js';

const C=loadCurriculumNode(), start=Date.UTC(2026,10,9), HOUR=3600e3;

// pace 1 uses the estimates. A slow child takes longer over everything.
function course({seed=1,accuracy=.9,pace=1,budget=VISIT.minutes,maxVisits=900,until=99,gap=()=>24}={}){
  const state=M.newState(), rng=makeRng(seed), child=makeRng(seed+50), visits=[];
  let now=start;
  while(visits.length<maxVisits){
    const next=M.nextLesson(C,state);
    if(!next || next.unit>=until)break;
    const spec=next.kind==='practice'?practiceSpec(next.unit):C.lessons[next.lessonId];
    const saved=resumeVisit(C,state,spec,now);
    const steps=saved?.steps||planLesson(C,state,spec,rng,now), first=saved?.start||0, plan=JSON.stringify(steps);
    const visit={lesson:spec.id,kind:spec.kind,unit:spec.unit,resumed:!!saved,steps:[],play:false,minutes:0};
    const ctx={used:new Set(),unit:spec.unit,now}, results=[];
    let min=0, stopped=null, inStep=false;
    const spend=s=>{min+=s*pace/60;};
    for(let i=first;i<steps.length;i++){
      const step=steps[i];
      if(step.type==='close')break;
      const old=state.bookmark;
      state.bookmark={lesson:spec.id,plan,step:i,at:now+min*60000,...((saved||i>first)&&old?.stopped?{stopped:old.stopped}:{})};
      inStep=false;
      const tired=()=>results.length>=6 && results.slice(-6).filter(r=>!r).length>=4;
      if(tired()){stopped='tired';break;}
      if(i>first && pauseBefore(C,steps,i,min,budget)){stopped='time';break;}
      inStep=true;
      visit.steps.push(step);
      if(step.type==='story'){
        spend(stepSeconds(C,step));
        const ok=()=>child.chance(accuracy);
        M.recordStory(state,step.unit??spec.unit,step.story,step.read,{decoded:step.read===1?ok()&&ok():null,qOk:step.read===3?ok():null,now:now+min*60000});
        continue;
      }
      const qs=stepQuestions(C,state,step,rng,ctx), each=stepSeconds(C,step)/Math.max(1,qs.length);
      for(const q of qs){
        if(tired()){stopped='tired';break;}
        if(min>budget+VISIT.overrun){stopped='time';break;}
        if(!q.model && !visit.play && step.type!=='weak' && ['listen-pick','blend-choose','spell-tiles'].includes(q.act) && roomForPlay(min,budget)){visit.play=true;spend(PLAY_SECONDS);}
        spend(each);
        if(q.model)continue;
        const ok=child.chance(accuracy);
        results.push(ok);
        Q.applyResult(state,C,q,{ok,lat:2500},now+min*60000,M.record);
      }
      if(stopped)break;
    }
    if(stopped){if(inStep)noteStop(state.bookmark,steps);}
    else{delete state.bookmark;M.completeLesson(C,state,spec,now+min*60000);}
    Object.assign(visit,{minutes:min,stopped});
    visits.push(visit);
    now+=min*60000+gap(visits.length)*HOUR;
  }
  return {state,visits,done:!M.nextLesson(C,state)};
}
const has=(v,...types)=>v.steps.some(s=>types.includes(s.type));
const pct=(list,f)=>Math.round(100*list.filter(f).length/list.length);
// Longest run of visits without completing a lesson.
function longestRun(visits){let run=0,max=0;for(const v of visits){run=v.stopped?run+1:0;max=Math.max(max,run);}return max;}

const report=[];
for(const [name,opts] of [['steady',{}],['slow',{pace:1.6,accuracy:.85,seed:3}],['very slow',{pace:2.4,accuracy:.8,seed:5,maxVisits:500}]]){
  const r=course(opts), later=r.visits.filter(v=>v.unit>=2);
  // The practice loop can legitimately continue at 80%, but every lesson ends.
  if(name!=='very slow')assert(r.done,name+' did not finish');
  // A single activity may run past the budget. Nothing may run far past it.
  const longest=Math.max(...r.visits.map(v=>v.minutes));
  const limit=VISIT.minutes+VISIT.overrun+Math.max(...C.storyList.map(s=>stepSeconds(C,{type:'story',story:s.id,read:1})))*(opts.pace||1)/60;
  assert(longest<=limit,name+' longest '+longest);
  assert(longestRun(r.visits)<=8,name+' unfinished run '+longestRun(r.visits));
  for(const v of later){
    assert(v.steps.filter(s=>s.type==='weak').length<=1,'two weak skills in '+v.lesson);
    assert(['revisit','retrieval'].includes(v.steps[0].type),'no review first in '+v.lesson+' '+v.steps[0].type);
  }
  report.push([name,r.visits.length+' visits',
    'median '+r.visits.map(v=>v.minutes).sort((a,b)=>a-b)[r.visits.length>>1].toFixed(1)+' min',
    'longest '+longest.toFixed(1), 'over 11 min '+pct(r.visits,v=>v.minutes>11)+'%',
    'weak skill '+pct(later,v=>has(v,'weak'))+'%', 'reading '+pct(later,v=>has(v,'story','dictation'))+'%',
    'book '+pct(later,v=>has(v,'story'))+'%', 'play '+pct(later,v=>v.play)+'%','paused '+pct(r.visits,v=>v.stopped)+'%']);
  if(name==='steady'){
    assert(pct(r.visits,v=>v.minutes>11)<=10,'steady visits run long');
    assert(pct(later,v=>has(v,'story','dictation'))>=85);
    // New material, a book and review meet in one lesson.
    const teach=later.filter(v=>v.kind==='teach');
    assert(teach.some(v=>has(v,'meet')&&has(v,'story')&&has(v,'revisit','retrieval')));
  }
}
for(const row of report)console.log('     ',row.join(' · '));
console.log('PASS review first, one weak skill at most, and visits within the budget');

// --- Resuming the same day, the next day and after a long gap.
{
  const state=M.newState(), rng=makeRng(2), spec=C.lessons.L6_4||C.lessons.L6_3;
  M.record(state,'gpc:s','gpc',{ok:true,ev:'recall',act:'recall-flash',opts:4,t:start});
  for(let i=0;i<4;i++)M.record(state,'gpc:m','gpc',{ok:false,ev:'apply',act:'spell-tiles',opts:4,t:start+i});
  const steps=planLesson(C,state,spec,rng,start), at=steps.findIndex(s=>s.type==='spell');
  state.bookmark={lesson:spec.id,plan:JSON.stringify(steps),step:at,at:start};
  const saved=JSON.stringify(state);
  // Evidence has moved on, so a fresh plan would differ. The saved one is kept.
  let r=resumeVisit(C,state,spec,start+2*HOUR);
  assert.deepEqual([r.start,r.steps],[at,steps]);
  r=resumeVisit(C,state,spec,start+24*HOUR);
  assert.equal(r.start,at);
  assert.equal(r.steps[at].type,'retrieval');
  assert.equal(r.steps.filter((s,i)=>i>=at && s.type==='weak').length,1);
  assert.deepEqual(r.steps.slice(-(steps.length-at)),steps.slice(at),'remaining work lost');
  assert.equal(resumeVisit(C,state,spec,start+20*24*HOUR),null);
  assert.equal(JSON.stringify(state),saved,'resuming changed the save');
  // A bookmark written by the previous version has no time of its own.
  delete state.bookmark.at;
  state.bookmark.plan=JSON.stringify(steps);
  assert.equal(resumeVisit(C,state,spec,start+HOUR).start,at);
  // Damaged or outdated plans start the lesson again.
  for(const bad of ['{','[]',JSON.stringify(steps.map(s=>s.type==='spell'?{type:'story',story:'gone',read:1}:s)),
    JSON.stringify(steps.map(s=>s.type==='spell'?{type:'weak',id:'gpc:gone',strand:'spell',n:3}:s)),
    JSON.stringify(steps.map(s=>s.type==='spell'?{type:'meet',gpc:'gone'}:s))]){
    state.bookmark={lesson:spec.id,plan:bad,step:Math.min(at,1),at:start};
    if(bad.startsWith('[{'))state.bookmark.step=at;
    assert.equal(resumeVisit(C,state,spec,start+HOUR),null,bad.slice(0,40));
  }
  state.bookmark={lesson:'other',plan:JSON.stringify(steps),step:at,at:start};
  assert.equal(resumeVisit(C,state,spec,start+HOUR),null);
}
console.log('PASS resume the same day, warm up after a night, restart after two weeks');

// --- The same activity cannot stop a child for ever.
{
  const steps=[{type:'retrieval',n:4},{type:'spell',n:3},{type:'dictation',n:1},{type:'close'}];
  const mark={step:1};
  noteStop(mark,steps);assert.equal(mark.step,1);
  noteStop(mark,steps);assert.equal(mark.step,2);
  noteStop(mark,steps);noteStop(mark,steps);assert.equal(mark.step,2);
  const r=course({accuracy:.45,seed:4,maxVisits:80});
  assert(longestRun(r.visits)<=12,'struggling child stuck for '+longestRun(r.visits));
  assert(r.visits.some(v=>v.kind==='practice' && !v.stopped));
}
console.log('PASS a struggling child always reaches the end of a lesson');
