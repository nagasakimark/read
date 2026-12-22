// How much of the New Horizon Elementary 5-6 picture dictionary a learner can read. The word list is a copy of the
// one in the owner's Connections game. An entry counts when every word in it is taught somewhere in the course.
//   node tools/textbook_coverage.mjs [--missing]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadCurriculumNode} from '../src/learn/loader.node.js';
const C=loadCurriculumNode(), lists=JSON.parse(fs.readFileSync('curriculum/src/picture_dictionary.json','utf8'));
const knows=(entry,unit)=>entry.toLowerCase().replace(/[.’']s?/g,m=>m[0]==='.'?'':m).split(/[ -]/).filter(Boolean).every(w=>['word','tricky','vocab','form'].includes(C.classify(w,unit).kind)
  ||['vocab','word','tricky'].includes(C.classify(w.replace(/s$/,''),unit).kind));
let all=0,before=0,now=0;const rows=[];
for(const [name,words] of Object.entries(lists)){
  const old=words.filter(w=>knows(w,38)), have=words.filter(w=>knows(w,99));
  all+=words.length;before+=old.length;now+=have.length;
  rows.push([name,have.length+'/'+words.length,words.filter(w=>!have.includes(w)).join(', ')]);
}
if(process.argv.includes('--missing'))for(const r of rows)console.log(r.join('  '));
assert(now>=500,now+' entries');
console.log('PASS picture dictionary: '+now+' of '+all+' entries can be read after Unit '+C.units.at(-1).id+', '+before+' after Unit 38');
