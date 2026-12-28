// Every letter can be written by an untidy finger, cannot be finished by scribbling, and appears once in the course.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {LETTERS,LINES,letterStrokes,Follow} from '../src/game/letterpaths.js';
import {loadCurriculumNode} from '../src/learn/loader.node.js';
import {makeRng} from '../src/learn/rng.js';
const all=Object.keys(LETTERS), rng=makeRng(7), rand=()=>typeof rng==='function'?rng():rng.next();
assert.equal(all.length,52);
for(const k of 'abcdefghijklmnopqrstuvwxyz')assert(LETTERS[k]&&LETTERS[k.toUpperCase()],k);
const write=(f,strokes,{wobble=0,skip=1}={})=>{
  for(const s of strokes){
    const n=f.n, off=()=>[(rand()-.5)*2*wobble,(rand()-.5)*2*wobble]; let [dx,dy]=off();
    f.down(s[0][0]+dx,s[0][1]+dy);
    for(let i=0;i<s.length&&f.n===n;i+=skip){if(i%12<skip)[dx,dy]=off();f.move(s[i][0]+dx,s[i][1]+dy);}
    if(f.n===n)f.move(s.at(-1)[0],s.at(-1)[1]);
    if(f.n===n)f.up();
    if(f.n===n)return false;
  }
  return f.done;
};
for(const ch of all){
  const strokes=letterStrokes(ch), pts=strokes.flat();
  const low=ch>='a', ys=pts.map(p=>p[1]);
  assert(Math.min(...ys)>=LINES[0]-1&&Math.max(...ys)<=(low&&'gjpqy'.includes(ch)?LINES[3]:LINES[2])+5,ch+' stays on its lines');
  if(low&&!'bdfhijklt'.includes(ch))assert(Math.abs(Math.min(...ys)-LINES[1])<3,ch+' reaches the middle line');
  assert(write(new Follow(strokes),strokes),ch+' neat');
  for(let i=0;i<30;i++)assert(write(new Follow(strokes),strokes,{wobble:20}),ch+' wobbly');
  assert(write(new Follow(strokes),strokes,{wobble:8,skip:14}),ch+' fast, with few points');
  // Touching only the start, or only the end, does not finish a letter with a line in it.
  if(strokes.some(s=>s.length>1)){
    const f=new Follow(strokes);for(const s of strokes){f.down(s[0][0],s[0][1]);f.up();}assert(!f.done,ch+' taps');
    const e=new Follow(strokes), end=strokes[0].at(-1), len=end[2];
    if(Math.hypot(end[0]-strokes[0][0][0],end[1]-strokes[0][0][1])>60){e.down(end[0],end[1]);e.up();assert.equal(e.n,0,ch+' end only');}
    assert(len>60,ch);
  }
}
// The wrong direction leaves no letter, and the finger can lift and carry on.
{
  const s=letterStrokes('l'), f=new Follow(s);f.down(100,216);for(let y=216;y>120;y-=4)f.move(100,y);assert.equal(f.at,0);
  const g=new Follow(s);g.down(100,16);g.move(100,90);g.up();assert(!g.done&&g.at>0);g.down(100,92);g.move(100,216);assert(g.done);
  const o=letterStrokes('o'), h=new Follow(o);h.down(...o[0][0]);h.up();assert(!h.done,'a round letter is not finished where it starts');
  // Many children come straight down after the round part of a, without going back up.
  const a=letterStrokes('a'), k=new Follow(a), bowl=a[0].filter(p=>p[2]<300);k.down(bowl[0][0],bowl[0][1]);for(const p of bowl)k.move(p[0],p[1]);for(let y=155;y<=210;y+=5)k.move(146,y);assert(k.done,'a without the way back up');
}
// Each letter is traced once, when its sound is met.
const C=loadCurriculumNode(), src=fs.readFileSync('src/game/trace.js','utf8');
const traceLetter=new Function('C','id',src.match(/export function traceLetter\(C, id\) \{([\s\S]*?)\n\}/)[1]);
const taught=C.unitList?.flatMap(u=>u.newGpcs)??C.units.flatMap(u=>u.newGpcs), letters=taught.map(id=>traceLetter(C,id)).filter(Boolean);
assert.equal(letters.length,26,letters.join(''));assert.equal(new Set(letters).size,26);
console.log('PASS 52 letters traced neatly, untidily and fast; 26 in the course');
