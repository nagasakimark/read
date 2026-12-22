import assert from 'node:assert/strict';
import {Dash} from '../src/game/dash.js';
import {Flock} from '../src/game/flock.js';

globalThis.document={hidden:false,addEventListener(){},removeEventListener(){}};
globalThis.addEventListener=globalThis.removeEventListener=()=>{};
const a={g:'a'},s={g:'s'};
function host(){
  const choices=[a,s];
  return {
    rounds:[a,s,a,s].map(g=>({g,choices})),index:0,score:0,token:0,ui:[],
    get current(){return this.rounds[this.index];},
    app:{audio:{sfx(){},play(){}},rng:{shuffle:list=>list.slice().reverse()}},
    listen(){this.ready=!this.failAudio;},finish(){this.finished=true;}
  };
}
function advance(scene,frames){
  for(let j=0;j<frames&&!scene.h.finished;j++)scene.update(1/60);
}
for(const speed of [0,1,2]){
  const h=host(),dash=new Dash(h);
  dash.speed=speed;
  h.failAudio=true;advance(dash,300);
  assert.equal(dash.route,null,'no silent coast');
  assert.equal(h.score,0);
  h.failAudio=false;dash.replay();
  dash.jump();dash.jump();
  assert.equal(h.score,1,'double jump counts once');
  for(let i=0;i<2700&&!h.finished;i++){
    if(h.ready&&dash.route===null&&h.current.g===a)dash.jump();
    dash.update(1/60);
  }
  assert.ok(h.finished);assert.equal(h.score,4);assert.equal(dash.stars,20);
}
{
  const h=host(),dash=new Dash(h);
  dash.speed=2;advance(dash,135);
  assert.equal(dash.route,1);assert.equal(h.score,0);
  assert.equal(h.rounds.at(-1).review,true);
  dash.dispose();
}
{
  const h=host(),flock=new Flock(h);
  flock.select(flock.group[0]);flock.select(flock.group[1]);
  flock.tap(347,235);advance(flock,240);
  assert.equal(flock.saved,1);assert.equal(flock.pick.i,1);
  await new Promise(r=>setTimeout(r));      // the wrong pond is explained first
  flock.tap(1019,235);advance(flock,240);
  assert.equal(flock.saved,2);assert.equal(h.score,1,'assisted duck earns no first-try point');
}
console.log('PASS runner timing, replay, retries, grouped pond and assisted scoring');
