// Structural release checks. Generated data cannot establish learner comprehension.
import fs from 'node:fs';
import {loadCurriculumNode} from '../src/learn/loader.node.js';
import {planLesson,stepQuestions} from '../src/learn/lessonplan.js';
import {makeRng} from '../src/learn/rng.js';
import {newState} from '../src/learn/mastery.js';
import {SYLL_BANK,blendChoose,BLEND_ALTERNATIVES} from '../src/learn/questions.js';

const C=loadCurriculumNode(), rng=makeRng(42);
const errors=[];
function check(pass,message){ if(!pass)errors.push(message); }
const manifest=JSON.parse(fs.readFileSync('audio/manifest.json','utf8'));
const files=new Set(Object.values(manifest));
for(const file of files)check(fs.statSync('audio/'+file,{throwIfNoEntry:false})?.size>0,'Missing or empty '+file);
const keys=new Set(Object.keys(manifest));
for(const key of keys)if(/^[wb]:/.test(key))keys.add(key.toLowerCase());
const audio=k=>check(keys.has(k),'Missing audio key '+k);
const lessons=C.units.flatMap(u=>u.lessons);
for(const list of [C.units,lessons,C.gpcList,C.wordList,C.trickyList,C.storyList]){
  const seen=new Set();
  for(const {id} of list){
    check(!seen.has(id),'Duplicate ID '+id);
    seen.add(id);
  }
}
for(const w of C.wordList){
  audio('w:'+w.id);
  if(w.tier==='common')check(w.ja?.trim(),'Missing Japanese gloss '+w.id);
}
check(C.words.use.ph.at(-1)==='z','Verb use needs final /z/');
for(const g of C.gpcList){
  if(g.type!=='silent')audio('gpc:'+g.id);
  for(const bank of [g.bank,g.vbank,g.fbank])for(const [word] of bank||[])audio('b:'+word);
}
for(const [word] of [...SYLL_BANK,...C.meta.sFinalBank])audio('b:'+word);
for(const w of C.trickyList)audio('w:'+w.id);
for(const s of C.sentences)audio('sent:'+s.text);
for(const v of C.vocabList)audio('w:'+v.id);
for(const t of C.talkList){audio('sent:'+t.q);audio('sent:'+t.a);}
for(const l of 'abcdefghijklmnopqrstuvwxyz')audio('name:'+l);
for(const [id,choices] of Object.entries(BLEND_ALTERNATIVES)){
  const w=C.words[id];
  for(const other of choices){
    const x=C.words[other];
    check(x && x.u<=w.u && x.tier==='common' && x.ph.join()!==w.ph.join(),id+' invalid alternative '+other);
  }
  for(let trial=0;trial<20;trial++){
    const q=blendChoose(C,id,w.u,rng);
    const labels=q.options.map(o=>o.label);
    check(labels[q.answer]===w.t && new Set(labels).size===3 && labels.every(x=>x===w.t||choices.includes(x)),id+' ambiguous blend');
  }
}
const rows=[], repeated=[], allReads=[];
const activities=new Map();
const sampleRng=makeRng(42);
function exerciseSample(steps,lesson){
  const ctx={unit:lesson.unit,used:new Set(),now:1},state=newState();
  for(const step of steps){
    if(['close','concept','story','retrieval'].includes(step.type))continue;
    for(const q of stepQuestions(C,state,step,sampleRng,ctx)){
      activities.set(q.act,(activities.get(q.act)||0)+1);
      const tag=lesson.id+' '+q.act+' '+q.item;
      for(const keys of [q.prompt.audio,q.prompt.talk,q.prompt.after])
        for(const key of keys||[])audio(key);
      if(q.options){
        const labels=q.options.map(o=>o.label??o.pic??o.ja??o.word);
        check(labels.length>=2 && labels.every(Boolean) && new Set(labels).size===labels.length,'Ambiguous options '+tag);
        check(Number.isInteger(q.answer)&&!!q.options[q.answer],'Invalid answer '+tag);
      }
      if(q.slots){
        const available=q.tray.map(t=>t.label);
        for(const slot of q.slots){
          const index=available.indexOf(slot);
          check(index>=0,'Missing tile '+tag);
          if(index>=0)available.splice(index,1);
        }
      }
    }
  }
}
for(const u of C.units){
  const plans=u.lessons.map(l=>planLesson(C,newState(),l,rng,0));
  const steps=plans.flat(),reads=steps.filter(s=>s.type==='story');
  allReads.push(...reads);
  for(const g of u.newGpcs)check(steps.some(s=>s.type==='meet'&&s.gpc===g),'No introduction '+g);
  for(const w of u.newTricky)check(steps.some(s=>s.type==='heart'&&s.intro&&s.words.includes(w)),'No tricky introduction '+w);
  for(const r of reads)check(C.stories[r.story]?.unit<=u.id,'Invalid story in unit '+u.id+' '+r.story);
  plans.forEach((plan,i)=>{
    exerciseSample(plan,u.lessons[i]);
    const ids=plan.filter(s=>s.type==='story').map(s=>s.story);
    if(ids.some(id=>ids.filter(x=>x===id).length>=3))repeated.push(u.lessons[i].id);
  });
  const books=C.storyList.filter(s=>s.unit===u.id);
  const words=C.wordList.filter(w=>w.u===u.id);
  const common=words.filter(w=>w.tier==='common');
  rows.push([u.id,u.lessons.length,u.newGpcs.length,u.newTricky.length,words.length,
    common.filter(w=>!w.pic).length,books.length,books.flatMap(s=>s.questions).length,
    C.sentences.filter(s=>s.unit===u.id).length,...[1,2,3,4].map(n=>reads.filter(r=>r.read===n).length)]);
}
for(const s of C.storyList){
  for(const read of s.long?[1,3]:[1,2,3])check(allReads.some(r=>r.story===s.id&&r.read===read),'Missing reading '+s.id+' '+read);
  check(s.pages.length && s.questions.length,'Incomplete book '+s.id);
  for(const page of s.pages)audio('sent:'+page.text);
  for(const q of s.questions){
    audio('sent:'+q.q);
    if(!q.answer)continue;      // sentence questions are checked in test_books.mjs
    const pics=[q.answer,...q.distractors].map(a=>a[0]);
    check(pics.every(Boolean)&&new Set(pics).size===pics.length,'Repeated or empty answer image '+s.id);
  }
}
const questions=C.storyList.flatMap(s=>s.questions);
const lines=[
  '# Self-study coverage audit','',
  'Generated by `npm run audit`. Edit the curriculum sources and regenerate. `npm test` checks this report for drift.',
  '',
  '## Course inventory','',
  '- '+C.units.length+' units, '+lessons.length+' lessons, '+C.wordList.length+' word entries, '+C.trickyList.length+' tricky words and '+C.sentences.length+' dictation sentences.',
  '- '+C.storyList.length+' books, '+C.storyList.flatMap(s=>s.pages).length+' pages and '+questions.length+' questions. '+questions.filter(q=>q.type==='literal').length+' questions are literal.',
  '- '+Object.keys(manifest).length+' audio keys point to '+files.size+' distinct files. File presence does not establish pronunciation, recording quality or complete Mikan dialogue.',
  '',
  '## Review queue','',
  '- '+C.storyList.filter(s=>s.questions.length===1).length+' books have one question.',
  '- '+repeated.length+' lesson plans schedule at least three passes through the same book.',
  '- '+C.wordList.filter(w=>w.tier==='common'&&!w.pic).length+' common words lack pictures. Review only where a picture is required to learn the meaning or distinguish answers.',
  '- '+C.wordList.filter(w=>w.tier==='common'&&!w.ja).length+' common words lack Japanese glosses. Check senses against each story before recording.',
  '- Hand-picked contrast sets for '+Object.keys(BLEND_ALTERNATIVES).join(', ')+'. These supplement missing one-tile alternatives. The original warnings remain visible.',
  '',
  '## Unit inventory','',
  'Counts use the planner with a fresh profile and fixed seed. GPC means new spelling–sound correspondences. No picture counts common words only. Passes 1–4 mean self-reading, read-along, comprehension and timed practice. Dictation counts available texts. These figures do not measure child performance or guarantee that adaptive activities reach every item.',
  '',
  '| Unit | Lessons | GPC | Tricky | Words | No picture | Books | Questions | Dictation | Pass 1 | Pass 2 | Pass 3 | Pass 4 |',
  '|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|',
  ...rows.map(row=>'| '+row.join(' | ')+' |'),'',
  '## Generated activity sample','',
  'One deterministic sample from each planned exercise step. Checks prompt audio references, distinct option labels or pictures, valid answer indices and enough tiles for repeated letters. Retrieval depends on prior history and is covered separately by learner simulations. Story and concept screens require browser checks.','',
  '| Activity | Sampled questions |','|---|---:|',
  ...[...activities].sort().map(([act,n])=>'| '+act+' | '+n+' |'),'',
  '## Lessons to reschedule','',repeated.join(', ')||'None.',''
];
const file='docs/CONTENT_AUDIT.md',report=lines.join('\n');
if(process.argv.includes('--check')){
  check(fs.existsSync(file)&&fs.readFileSync(file,'utf8').replaceAll('\r','')===report,'Run npm run audit to refresh the report');
}else if(!errors.length)fs.writeFileSync(file,report);
if(errors.length){
  console.error([...new Set(errors)].join('\n'));
  process.exitCode=1;
}else console.log('PASS course coverage, audio references and curated choices');
