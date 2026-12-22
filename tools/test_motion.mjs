// Play Duck Pond and Hydrangea Dash without a screen: they must be winnable, fair and impossible to get stuck in.
import assert from 'node:assert/strict';
import {Dash,SPEED} from '../src/game/dash.js';
import {section,at,DS} from '../src/game/dashtrack.js';
import {Flock,depth} from '../src/game/flock.js';
import {makeRng} from '../src/learn/rng.js';

globalThis.document={hidden:false,addEventListener(){},removeEventListener(){}};
globalThis.addEventListener=globalThis.removeEventListener=()=>{};
const L=['a','s','t','m'].map(g=>({g,id:g}));
function host(n,{seed=1,done=false,state={}}={}){
  const rng=makeRng(seed);
  return {rounds:Array.from({length:n},(_,i)=>{const g=L[i%4],o=L.filter(x=>x!==g).slice(0,i>2?2:1);return {g,audio:'gpc:'+g.id,choices:rng.shuffle([g,...o])};}),index:0,score:0,token:0,ui:[],done,
    get current(){return this.rounds[this.index];},played:[],
    app:{state,save(){},rng,audio:{sfx(){}}},
    listen(){this.token++;this.ready=!this.failAudio;this.failed=!!this.failAudio;},finish(){this.finished=true;}};
}
const make=(n,o)=>{const h=host(n,o);h.app.audio.play=k=>{h.played.push(k);return Promise.resolve('played');};return h;};

// ---- the track: smooth, never backwards outside a loop, and it always ends in a ramp or the goal
for(const kind of ['start','good','slow'])for(let n=0;n<10;n++)for(const last of [false,true]){
  const t=section(kind,0,0,n,{last});
  for(let i=1;i<t.p.length;i++){
    const a=t.p[i-1],b=t.p[i];assert(Math.hypot(b.x-a.x,b.y-a.y)<DS*2.2,kind+n+' jumps at '+i);
    if(b.k!=='loop')assert(b.x>=a.x-1e-6||a.k==='loop',kind+n+' runs backwards');
    let d=Math.abs(b.a-a.a)%(Math.PI*2);d=Math.min(d,Math.PI*2-d);if(b.k!=='gap'&&a.k!=='gap')assert(d<.12,kind+n+' has a corner of '+d);
  }
  assert(last?t.goal>0:t.sing>0&&at(t,t.len).a<-.5);
  for(const o of t.items.filter(o=>o.type==='hurdle'))for(const l of t.loops)assert(Math.abs(o.x-l.x)>l.r,'hurdle in a loop');
}
console.log('PASS every stretch of track is smooth and ends in a ramp or the goal');

const dashTo=(h,d,max,play)=>{let t=0;for(;t<max&&!h.finished;t+=1/60){play?.(t);d.update(1/60);}return t;};
const report=[];
for(const speed of [0,1,2])for(const wrong of [0,3]){
  const h=make(8,{seed:speed+4,state:{dash:{speed}}}),d=new Dash(h);assert.equal(d.speed,speed,'own choice is kept');let top=0,glide=0,n=0;
  const t=dashTo(h,d,300,()=>{top=Math.max(top,d.v);
    if(d.mode==='glide'&&d.heard){glide++;if(d.up.t>.8){const q=h.current,k=q.choices.indexOf(q.g);d.choose(n++<wrong?(k+1)%q.choices.length:k);}}
    else if(d.mode==='run'&&Math.random()<.02)d.jump();});
  assert(h.finished,'speed '+speed+' never reaches the goal');
  assert.equal(h.rounds.length,wrong?10:8,'missed sounds come back, up to ten rounds');assert.equal(h.score,h.rounds.length-wrong);
  assert.equal(h.rounds.filter(q=>q.miss).length,wrong);
  assert(top>SPEED[speed]*1.4,'no real rush');if(!wrong)report.push(['ゆっくり','ふつう','はやい'][speed]+' '+Math.round(t)+' s, up to '+(top/SPEED[1]).toFixed(1)+'x');
}
{
  // Nothing is chosen for the learner, a lost sound blocks the choice, and きく brings it back.
  const h=make(2),d=new Dash(h);h.failAudio=true;dashTo(h,d,40);
  assert(d.mode==='glide'&&d.picked===null&&!d.heard);d.choose(0);assert.equal(d.picked,null);
  h.failAudio=false;d.replay();dashTo(h,d,40);assert(d.mode==='glide'&&d.picked===null&&h.score===0,'chose by itself');
  const k=h.current.choices.findIndex(g=>g!==h.current.g);d.choose(k);d.choose(1-k);d.choose(1-k);dashTo(h,d,2);
  assert(h.score===0&&h.rounds[0].miss&&h.rounds.length===3,'only the first lantern counts');
  assert.deepEqual(h.played.at(-1),['gpc:'+h.rounds[0].choices[k].id,h.rounds[0].audio],'hears the lantern it tapped, then the right sound');
}
console.log('PASS Hydrangea Dash:',report.join(' · '),'· waits for a choice, and explains a wrong one');

// ---- the flock. This herder walks to the far side of the ducks, with an unsteady hand, and pushes.
function herd(f,pond,r,wobble){
  const live=f.ducks.filter(d=>d.state==='walk');if(!live.length)return;
  const mx=live.reduce((n,d)=>n+d.x,0)/live.length,my=live.reduce((n,d)=>n+d.y,0)/live.length,far=live.slice().sort((a,b)=>Math.hypot(b.x-mx,b.y-my)-Math.hypot(a.x-mx,a.y-my))[0];
  const g=Math.hypot(far.x-mx,far.y-my)>130?far:{x:mx,y:my},dx=g.x-pond.x,dy=g.y-pond.y,l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l,c=f.cat;
  let x=g.x+ux*120,y=g.y+uy*120;const side=(c.x-g.x)*ux+(c.y-g.y)*uy;
  if(side<30){const k=Math.sign((c.x-g.x)*-uy+(c.y-g.y)*ux)||1;x=g.x-uy*k*210+ux*70;y=g.y+ux*k*210+uy*70;}
  f.aimAt(x+(r()-.5)*wobble,y+(r()-.5)*wobble);
}
const times=[];
for(let seed=1;seed<=24;seed++){
  const h=make(5,{seed}),r=makeRng(seed+90),f=new Flock(h);let t=0,at0=0,last=0;
  for(;t<400&&!h.finished;t+=1/60){
    if(h.index!==last){times.push(t-at0);at0=t;last=h.index;}
    if(!f.pan&&!f.won&&Math.floor(t*60)%14===0)herd(f,f.goal,()=>r.next(),110);
    f.update(1/60);
    for(const d of f.ducks||[])assert(Number.isFinite(d.x+d.y)&&d.x>=30&&d.x<=1336&&d.y>=100&&d.y<=700,'duck lost');
    if(!f.pan)for(const p of f.now.ponds)assert(depth(p,f.cat.x,f.cat.y)>.9,'the cat is in the water');
    if(t%1<1/60)await 0;
  }
  assert(h.finished,'round '+h.index+' of game '+seed+' cannot be finished');
}
times.sort((a,b)=>a-b);assert(times.at(-1)<90,'a round took '+times.at(-1));
{
  // Ducks run from the cat, together. Left alone they never go in by themselves.
  const h=make(3),f=new Flock(h),d0=f.ducks.map(d=>({x:d.x,y:d.y})),m=()=>f.ducks.reduce((n,d)=>n+d.x,0)/f.ducks.length;
  f.cat.x=60;f.cat.y=540;for(let i=0;i<60*60;i++)f.update(1/60);assert.equal(f.saved+f.wrong,0,'ducks solved it alone');
  const x=m();f.cat.x=x-120;f.cat.y=f.ducks[0].y;f.aim=null;for(let i=0;i<45;i++)f.update(1/60);assert(m()>x+25,'the flock did not run from the cat');
  // Into the wrong pond: out again, that pond's sound and then the right one, and no point for the round.
  const bad=f.now.ponds.find(p=>p!==f.goal);h.played.length=0;f.hop(f.ducks[0],bad);for(let i=0;i<40;i++)f.update(1/60);
  assert(h.current.miss&&!f.saved);assert.deepEqual(h.played.at(-1),['gpc:'+bad.g.id,h.current.audio]);
  await new Promise(r=>setTimeout(r));f.hop(f.ducks[1],bad);for(let i=0;i<120;i++)f.update(1/60);
  assert(bad.shut>=2,'guessing closes the pond');assert(f.ducks.every(d=>d.state==='walk'));
  // A lost sound: no pond takes a duck until it has been heard.
  const g=make(1);g.failAudio=true;const w=new Flock(g),p=w.goal;w.ducks.forEach(d=>{d.x=p.x+230;d.y=p.y+40;});w.cat.x=p.x+330;w.cat.y=p.y+60;w.aimAt(p.x+200,p.y+50);
  for(let i=0;i<300;i++)w.update(1/60);assert.equal(w.saved,0);g.failAudio=false;w.replay();w.update(1/60);assert(w.heard);
}
console.log('PASS Duck Pond:',times.length,'rounds herded, half within',Math.round(times[times.length>>1])+' s, the slowest',Math.round(times.at(-1))+' s; ducks flee together and wrong ponds send them back');
