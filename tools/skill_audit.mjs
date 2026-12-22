// Trace actual planner output, including models and review opportunities.
// This checks offered questions, not whether an individual child retained a skill.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {loadCurriculumNode} from '../src/learn/loader.node.js';
import {makeRng} from '../src/learn/rng.js';
import {unitSkills,planLesson} from '../src/learn/lessonplan.js';
import {newState} from '../src/learn/mastery.js';
import * as Q from '../src/learn/questions.js';
import {LessonScene} from '../src/game/lesson.js';
import {gLabel} from '../src/game/unitinfo.js';
import {segmentWord} from '../src/game/ui.js';
import {BANK_JA} from '../src/game/bankja.js';

const C=loadCurriculumNode(), manifest=JSON.parse(fs.readFileSync('audio/manifest.json'));
for(const [key,file] of Object.entries(manifest))if(/^[wb]:/.test(key))manifest[key.toLowerCase()]??=file;
const unique=(list,tag)=>assert.equal(new Set(list).size,list.length,tag+' '+list.join(', '));
const caption=id=>C.words[id]?.ja || C.vocab[id.toLowerCase()]?.ja || BANK_JA[id];
const clean=s=>s.toLowerCase().trim();
const key=q=>q.target||q.word||q.tricky||q.gpc||q.prompt.audio?.join(' / ')||q.item;
function inspect(q){
  const tag=q.act+' '+key(q);
  if(q.options){
    assert(q.options.length>=2 && q.options[q.answer],tag);
    unique(q.options.map(o=>clean(o.pic||o.label||o.ja)),tag);
    for(const o of q.options){
      if(o.audio)assert(manifest[o.audio],o.audio);
      if(o.pic && o.word)assert(caption(o.word),tag+' missing '+o.word);
    }
  }
  for(const clip of [...q.prompt.audio||[],...q.prompt.talk||[],...q.prompt.after||[]])
    assert(manifest[clip],clip);
}
unique(C.sentences.map(s=>clean(s.text)),'Dictation');
unique(C.storyList.map(s=>clean(s.title)),'Book titles');
unique(C.storyList.map(s=>clean(s.pages.map(p=>p.text).join(' '))),'Book texts');
unique(C.wordList.map(w=>clean(w.t)),'Spelling');
unique(C.packs.map(p=>p.id),'Pack IDs');
const usedBooks=new Set(),usedSkills=new Set(),examples=new Set(),words=new Set();
for(const book of C.storyList){
  for(const q of book.questions){
    if(q.type!=='literal')continue;      // the rest are checked in test_books.mjs
    const opts=[q.answer,...q.distractors];
    unique(opts.map(o=>o[0]),book.id);
    unique(opts.map(o=>o[2]||caption(o[1])),book.id);
    for(const [pic,w,ja] of opts)assert(pic && (ja||caption(w)),book.id+' '+w);
  }
}
for(const pack of C.packs)for(const set of pack.sets){
  unique(set,pack.id);
  for(const id of set){
    assert(C.words[id]?.u<=pack.unit,id);
    words.add(id);
  }
}
const rng=makeRng(523);
for(const g of C.gpcList){
  if(!C.unitById[g.unit].newGpcs.includes(g.id))continue;
  const bank=g.vbank||g.bank||g.fbank;
  assert(bank?.length>=2,g.id);
  unique(bank.map(x=>x[1]),g.id);
  for(const [w,pic] of bank){
    assert(pic && caption(w) && manifest['b:'+w],g.id+' '+w);
    const parts=segmentWord(w,gLabel(g),g.fbank?'final':'initial');
    assert(parts.some(x=>x.hot) && parts.map(x=>x.s).join('')===w,g.id+' '+w);
    examples.add(clean(w));
  }
  for(const unit of [g.unit,38])for(let i=0;i<40;i++){
    inspect(Q.recallFlash(C,g.id,unit,rng));inspect(Q.listenPick(C,g.id,unit,rng));
  }
}
for(const w of C.wordList){
  if(['common','loanword'].includes(w.tier)){
    assert(w.ja?.trim(),w.id);
    const blend=Q.blendChoose(C,w.id,w.u,rng);
    inspect(blend);
    for(const [i,o] of blend.options.entries())if(i!==blend.answer){
      assert.notEqual(C.words[clean(o.label)]?.ph.join(),w.ph.join(),'Sound-alike for '+w.id);
    }
    if(w.pic){
      const q=Q.readMatchPicture(C,w.id,w.u,rng)||Q.readMatchPicture(C,w.id,38,rng);
      assert(q,w.id);inspect(q);
    }
    words.add(w.id);
  }
  if(w.tier==='silly'){inspect(Q.pseudoWord(C,w.id,w.u,rng));words.add(w.id);}
}
const texts=[...C.storyList.flatMap(b=>b.pages),...C.sentences];
for(const t of texts)for(const w of clean(t.text).split(/[^a-z]+/))words.add(w);
for(const w of C.wordList.filter(w=>w.tier==='epen'))assert(words.has(w.id),'No contrast for '+w.id);
const reserves=C.wordList.filter(w=>!words.has(w.id)&&!examples.has(w.id));
assert(reserves.every(w=>['name','function'].includes(w.tier)),reserves.map(w=>w.id).join(','));
// Run the production question sequence twice. Only the input and rendering
// are stubbed. The second learner uses help on every unmodelled opportunity.
async function traceCourse(assisted){
  const families=new Map();
  const traces=new Map(),state=newState(),rng=makeRng(523);
  for(const u of C.units){
    const skills=unitSkills(C,u);
    unique(skills,'Unit '+u.id);
    for(const id of skills){
      assert(!traces.has(id),'Repeated introduction '+id);
      traces.set(id,[]);
    }
    for(const l of u.lessons){
      const scene=new LessonScene({C,state,rng,save(){}},l);
      scene.ctx={unit:l.unit,used:new Set(),now:1};
      scene.excursion=async()=>{};
      scene.shouldStop=()=>false;
      for(const step of planLesson(C,state,l,rng,1)){
        if(step.type==='story')usedBooks.add(step.story);
        if(['story','close','concept'].includes(step.type))continue;
        scene.askBuild=scene.askChoice=async q=>{
          inspect(q);
          const model=scene.demo;
          const family=families.get(q.act)||{};
          if(model)family.intro??=l.id;
          else if(family.intro && !family.solo)family.solo=l.id;
          else if(!model && family.solo && family.solo!==l.id)family.review??=l.id;
          families.set(q.act,family);
          for(const {id} of q.credits||[]){
            const direct=step.type==='revisit' && step.skills.includes(id) ||
              step.type==='meet' && id==='gpc:'+step.gpc ||
              step.type==='heart'&&step.intro || step.type==='patterns'&&step.pats.includes(id.slice(4)) ||
              step.type==='minpair'&&step.intro || u.oral;
            if(!direct)continue;
            assert(traces.has(id),'Unintroduced '+id);
            traces.get(id).push({l:l.id,q,model,review:step.type==='revisit'});
          }
          if(assisted && !model)scene.assisted=true;
          if(assisted || model)scene.record(q,{ok:true});
          else scene.results.push(true);
          return {ok:true};
        };
        await scene.runQuestions(step);
      }
    }
  }
  if(assisted)assert(!Object.values(state.items).some(i=>i.a.length),'Assisted progress counted');
  assert.equal(families.size,23);
  for(const [act,f] of families){
    assert(f.intro && f.solo && f.review,act+' '+JSON.stringify(f));
    if(!assisted)activityRows.push('| '+[act,f.intro,f.solo,f.review].join(' | ')+' |');
  }
  return traces;
}
const rows=[],activityRows=[];
const independent=await traceCourse(false),guided=await traceCourse(true);
for(const [id,events] of independent){
  for(const path of [events,guided.get(id)]){
    const intro=path.find(e=>!e.review && e.model);
    const solo=path.find(e=>!e.review && !e.model && path.indexOf(e)>path.indexOf(intro));
    const later=path.find(e=>e.review&&!e.model);
    assert(intro && solo && later,id+' '+JSON.stringify(path.map(e=>[e.l,e.q.act,e.model])));
    assert(path.indexOf(later)>path.indexOf(solo));
    if(id.startsWith('pat:'))unique([intro,solo,later].map(e=>e.q.word),id);
    usedSkills.add(id);
    if(path===events){
      const describe=e=>e.l+' '+e.q.act+' '+key(e.q);
      rows.push('| '+[id,describe(intro),describe(solo),describe(later)].join(' | ')+' |');
    }
  }
}
for(const b of C.storyList)assert(usedBooks.has(b.id),b.id);
for(const g of C.gpcList)assert(usedSkills.has('gpc:'+g.id)||g.id==='e_s'||usedSkills.has('pat:'+g.id+'$'),g.id);
for(const t of C.trickyList)assert(usedSkills.has('tr:'+t.id),t.id);
for(const p of C.packs)assert(usedSkills.has('pack:'+p.id),p.id);
const report=[
  '# Skill and content audit','',
  'Generated by node tools/skill_audit.mjs. The lesson runner offers each question to two simulated readers, one answering unaided after the model and one requesting help every time. Both start with empty evidence. The exercise trace leaves adaptive scoring to the separate progression tests. Each review is in the following unit and remains available even after fully assisted practice. Lesson order establishes spacing, not a minimum number of days or demonstrated retention.','',
  rows.length+' targets across '+C.units.length+' units. The silent e belongs to split spellings. The three past-tense endings are checked as patterns. The final unit combines existing skills.','',
  'All '+usedBooks.size+' books have planned readings. All '+C.sentences.length+' dictations are distinct. All common and loanword targets have glosses and generated blending choices. Picture-free words can still be used for listening and spelling. Name and function entries outside the checked texts, banks or contrasts are '+reserves.map(w=>w.id).join(', ')+'. They are dictionary reserves, not required skills.','',
  'The checks cover authored choices, release-level word exercises, and 80 generated recall and recognition sets per taught spelling. They cannot certify every random permutation or how children interpret a picture.','',
  '## Exercise formats','',
  '| Format | First model | Independent turn | Later lesson |','|---|---|---|---|',...activityRows,'',
  '## Curriculum targets','',
  '| Target | Introduction and model | Independent opportunity | Later review |','|---|---|---|---|',...rows,''
].join('\n');
const path='docs/SKILL_AUDIT.md';
if(process.argv.includes('--check'))assert(fs.readFileSync(path,'utf8').replaceAll('\r\n','\n')===report,'Refresh '+path);
else fs.writeFileSync(path,report);
console.log('PASS',rows.length,'skill paths and all authored word pools');
