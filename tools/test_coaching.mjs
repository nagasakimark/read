import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadCurriculumNode} from '../src/learn/loader.node.js';
import {makeRng} from '../src/learn/rng.js';
import {spellTiles,dictation} from '../src/learn/questions.js';
import {buildLayout} from '../src/game/lesson.js';
import {correction,buildHint} from '../src/game/coaching.js';

const C=loadCurriculumNode(), rng=makeRng(27);
let count=0;
function check(q){
  const {slotItems,trayItems,slotH}=buildLayout(q);
  for(const t of [...slotItems,...trayItems]){
    assert(t.x>=300 && t.x+t.w<=1366 && t.y+slotH<=598,JSON.stringify([q.item,t]));
  }
  assert(Math.max(...slotItems.map(t=>t.y+slotH)) < Math.min(...trayItems.map(t=>t.y)));
  assert(buildHint(q,0)[0].includes(q.slots[0]));
  count++;
}
for(const w of C.wordList)if(w.g?.length)check(spellTiles(C,w.id,w.unit,rng));
for(const s of JSON.parse(fs.readFileSync('curriculum/sentences.json')))check(dictation(C,s.text,s.unit,rng,s.pic));
assert.match(correction({act:'listen-pick',options:[{label:'s'},{label:'m'}],answer:0},1)[0],/m.*s/);
console.log('PASS coaching and '+count+' tile layouts');
