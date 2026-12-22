// Milestone 6: contrasts, thinking time, explanations, review and a fresh check afterwards.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadCurriculumNode} from '../src/learn/loader.node.js';
import * as M from '../src/learn/mastery.js';
import * as Q from '../src/learn/questions.js';
import {pool,available,makeRun,noteGame,freshCheck} from '../src/learn/outings.js';
import {planLesson,stepQuestions} from '../src/learn/lessonplan.js';
import {makeRng} from '../src/learn/rng.js';

const C=loadCurriculumNode(), manifest=JSON.parse(fs.readFileSync('audio/manifest.json','utf8'));
const has=new Proxy(manifest,{get:(m,k)=>m[k]||'pending'});      // sounds are checked in test_outings
const ids=['hop','pond','trail','race'];

// Wrong choices are taught sounds that are easily confused, and the learner's own mix-ups first.
for(const unit of [3,6,12,20,31]){
  let near=0,n=0,own=0;
  const state=M.newState();state.confusions={'m>n':5};
  const app={C,state,rng:makeRng(unit),audio:{manifest:has}}, p=pool(app,unit);
  for(let i=0;i<150;i++)for(const id of ids){
    if(!available(p,id))continue;
    for(const q of makeRun(app,id,p))for(const s of q.strokes||[q]){
      const wrong=s.choices.find(g=>g!==s.g);
      assert(s.choices.every(g=>g.unit<=unit));
      n++;if((Q.GPC_LURES[s.g.id]||[]).includes(wrong.id))near++;
      if(s.g.id==='m'&&wrong.id==='n')own++;
    }
  }
  assert(near/n>.5,'unit '+unit+' uses unrelated sounds: '+near/n);
  assert(own>10);
}
console.log('PASS games contrast taught sounds that are easily confused');

// A miss is reviewed in the next lesson, leaves no mark on mastery, and goes once it is right.
for(const id of ids){
  const state=M.newState();
  for(let u=0;u<5;u++)M.skipUnit(state,u,0);
  for(const g of ['s','a','t','m'])for(let i=0;i<4;i++)M.record(state,'gpc:'+g,'gpc',{ok:true,ev:'recall',act:'recall-flash',opts:4,t:i});
  const before=JSON.stringify(state.items);
  const app={C,state,rng:makeRng(4),audio:{manifest:has}}, p=pool(app,5), rounds=makeRun(app,id,p,id==='race'?p.words.find(w=>w.g.includes('m')).id:'m',5);
  const hit=rounds.find(q=>q.word?q.word.g.includes('m'):q.g.id==='m');
  assert(hit,id);hit.miss=true;if(hit.word)hit.missed=['m'];
  const missed=noteGame(state,rounds);
  assert.deepEqual(missed,['gpc:m'],id);
  assert.equal(JSON.stringify(state.items),before,'a game changed the evidence');
  const plan=planLesson(C,state,C.lessons.L5_1,makeRng(1),1e9);
  const warm=stepQuestions(C,state,plan.find(x=>x.type==='retrieval'),makeRng(1),{used:new Set(),unit:5,now:1e9});
  assert.equal(warm[0].item,'gpc:m',id+' miss not reviewed first');
  // Straight after the game: a new question on the missed sound, not one already played.
  for(let i=0;i<40;i++){
    const q=freshCheck(C,id,rounds,missed,5,makeRng(i));
    assert(q&&q.credits.some(c=>c.id==='gpc:m'),id);
    if(id==='race')assert(q.act==='spell-tiles'&&!rounds.some(r=>r.word.id===q.word));
    else assert.equal(q.act,'recall-flash');
  }
  Q.applyResult(state,C,Q.recallFlash(C,'m',5,makeRng(1)),{ok:true},2e9,M.record);
  assert.deepEqual(state.gameReview,[]);
  assert(freshCheck(C,id,rounds,[],5,makeRng(1)),'no fresh question after a perfect game');
}
console.log('PASS missed sounds return in the next warm-up, with a fresh question after each game');

// Megane Hop keeps its own progress. What later units leave out is written down.
const hop=fs.readFileSync('games/hop/js/save.js','utf8');
assert(hop.includes('state.megane')&&!/state\.(items|units)\s*=/.test(hop+fs.readFileSync('games/hop/js/read.js','utf8')));
const app={C,state:M.newState(),rng:makeRng(1),audio:{manifest:has}};
const out=C.gpcList.filter(g=>!pool(app,38).sounds.includes(g)), shown=g=>g.type==='split'?g.g+'_e':g.g;
const by={};for(const g of out)(by[['silent','split','suffix','ending','schwa'].includes(g.type)?g.type:'two sounds']??=[]).push(shown(g));
const doc=fs.readFileSync('docs/MIKAN_GUIDANCE.md','utf8');
for(const list of Object.values(by))for(const g of list)assert(doc.includes('`'+g+'`'),'Document the excluded spelling '+g);
console.log('PASS separate Megane Hop progress and',out.length,'documented exclusions');
if(process.argv.includes('--list'))console.log(by);
