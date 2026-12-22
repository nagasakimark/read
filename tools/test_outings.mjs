import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadCurriculumNode } from '../src/learn/loader.node.js';
import { pool, available, makeRun } from '../src/learn/outings.js';
import { makeRng } from '../src/learn/rng.js';
import { understands, bookChecks } from '../src/learn/questions.js';
import * as M from '../src/learn/mastery.js';
const manifest=JSON.parse(fs.readFileSync('audio/manifest.json','utf8'));
for(const [k,file] of Object.entries(manifest)){
  if(/^[wb]:/.test(k))manifest[k.toLowerCase()]??=file;
}
const C=loadCurriculumNode(),rng=makeRng(123), app={C,rng,audio:{manifest}};
const ids=['hop','pond','trail','race'];
const audio=k=>assert.ok(manifest[k]&&fs.existsSync('audio/'+manifest[k]),k);
for(const w of C.wordList)audio('w:'+w.id);
for(const s of C.sentences)audio('sent:'+s.text);
for(const s of C.storyList){
  for(const p of s.pages)audio('sent:'+p.text);
  for(const q of s.questions)audio('sent:'+q.q);
}
for(const id of ids)assert.equal(available(pool(app,0),id),false);
for(let unit=1;unit<=46;unit++){
  const p=pool(app,unit);
  const checks=bookChecks(C,unit,rng);
  assert.equal(checks.length,2);
  for(const q of checks){
    assert.ok(q.independent&&!q.prompt.pic&&q.options.length>=2);
    q.prompt.talk.forEach(audio);
  }
  for(const id of ids){
    assert.ok(available(p,id),id+' '+unit);
    for(const q of makeRun(app,id,p)){
      audio(q.audio);
      for(const s of q.strokes||[q]){
        assert.equal(s.choices.filter(x=>x===s.g).length,1);
        assert.equal(new Set(s.choices.map(g=>g.ph.join())).size,s.choices.length);
        assert.equal(new Set(s.choices.map(g=>g.g)).size,s.choices.length);
        assert.ok(s.choices.every(g=>g.unit<=unit));
      }
    }
  }
}
assert.equal(understands([true,false]),false);
assert.equal(understands([false,true,true]),true);
const state=M.newState();
M.recordStory(state,1,'s1a',1,{helpRate:0});
assert.ok(!state.units[1].stories.s1a.decoded);
M.recordStory(state,1,'s1a',1,{decoded:true,helpRate:.9});
assert.ok(state.units[1].stories.s1a.decoded);
console.log('PASS activity pools, audio files and independent book checks');


// Correcting a paddle clears that hint, but cannot make the word a first try.
import {Outing} from '../src/game/outing.js';
const race=Object.create(Outing.prototype);
const round=makeRun(app,'race',pool(app,6),null,1)[0];
const stateRace={};
Object.assign(race,{app:{state:stateRace,eng:{wait:async()=>{}},
  audio:{play:async()=> 'played',sfx(){}}},token:0,boats:[],index:0,step:0,
  rounds:[round],score:0,ready:true,controls(){},start(){}});
await race.choose({g:race.prompt.choices.find(g=>g!==race.prompt.g)});
assert(race.ready && race.miss && round.miss);
await race.choose({g:race.prompt.g});
assert.equal(race.step,1);
assert(!race.miss && round.miss);
while(race.index===0)await race.choose({g:race.prompt.g});
assert.equal(race.score,0);
assert.deepEqual(stateRace.rowingReview,[round.word.id]);
console.log('PASS Peiron per-stroke correction and whole-word review');
