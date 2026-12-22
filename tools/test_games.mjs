// Milestone 6: contrasts, thinking time, explanations, review and a fresh check afterwards.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadCurriculumNode} from '../src/learn/loader.node.js';
import * as M from '../src/learn/mastery.js';
import * as Q from '../src/learn/questions.js';
import {pool,available,makeRun,noteGame,freshCheck} from '../src/learn/outings.js';
import {planLesson,stepQuestions} from '../src/learn/lessonplan.js';
import {Dash,THINK} from '../src/game/dash.js';
import {Flock} from '../src/game/flock.js';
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

// Time to think in the runner, measured by playing it at each speed.
globalThis.document={hidden:false,addEventListener(){},removeEventListener(){}};
globalThis.addEventListener=globalThis.removeEventListener=()=>{};
const a={g:'a',id:'a'},s={g:'s',id:'s'};
const host=(state={})=>({rounds:[a,s,a,s].map(g=>({g,choices:[a,s],audio:'gpc:'+g.id})),index:0,score:0,ui:[],get current(){return this.rounds[this.index];},
  app:{state,audio:{sfx(){},play:async()=>'played',stop(){}},rng:{shuffle:l=>l.slice()}},listen(){this.heard=0;},finish(){this.finished=true;}});
const measured=[];
for(const speed of [0,1,2]){
  const h=host(),d=new Dash(h);d.speed=speed;
  for(let i=0;i<600;i++)d.update(1/60);                          // the sound is still loading
  assert.equal(d.route,null,'ran past without a sound');
  h.ready=true;let t=0;
  while(d.route===null){d.update(1/60);t+=1/60;}
  assert(t>=THINK[speed]-.05,speed+' gives '+t);
  measured.push(t.toFixed(1)+' s');d.dispose();
}
assert.equal(new Dash(host()).speed,0,'first run is slow');
assert.equal(new Dash(host({games:{trail:{last:8,total:8}}})).speed,1);
assert.equal(new Dash(host({games:{trail:{last:2,total:8}}})).speed,0);
assert.equal(new Dash(host({dash:{speed:2}})).speed,2,'own choice is kept');
console.log('PASS thinking time in Hydrangea Dash:',measured.join(', '));

// A duck in the wrong pond: hear that pond's sound, the word, then the right first sound.
{
  const played=[],h=host();
  h.app.audio.play=async k=>{played.push(k);return 'played';};h.listen=()=>{h.ready=true;};h.token=0;
  const f=new Flock(h);
  h.ready=true;f.select(f.group[0]);h.ready=true;
  f.tap(1019,235);
  for(let i=0;i<400;i++)f.update(1/60);
  await new Promise(r=>setTimeout(r));
  assert.deepEqual(played[0],['gpc:s','gpc:a','gpc:a']);
  assert(f.why===f.group[0]&&h.rounds[0].miss&&h.score===0&&!h.rounds[0].saved);
  for(let i=0;i<3&&!h.ready;i++)await 0;
  f.tap(347,235);for(let i=0;i<400;i++)f.update(1/60);
  assert(h.rounds[0].saved&&h.score===0,'a corrected duck is not a first try');
}
console.log('PASS Duck Pond explains the wrong pond and does not count the correction');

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
    if(id==='pond')assert(!hit.audio.endsWith(':'+q.options[q.answer].word),'same picture word again');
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
