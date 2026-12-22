import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadCurriculumNode} from '../src/learn/loader.node.js';
import {makeRng} from '../src/learn/rng.js';
import {spellTiles,dictation} from '../src/learn/questions.js';
import {buildLayout,LessonScene} from '../src/game/lesson.js';
import {correction,buildHint,canGuide,nextExample,storyClue} from '../src/game/coaching.js';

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
const practice={kind:'lesson'};
const q={act:'listen-pick',type:'choice',prompt:{audio:['s']}};
const fresh={...q,prompt:{audio:['m']}};
const duplicate=structuredClone(q);
assert.equal(canGuide(q,practice,false),true);
for(const kind of ['placement','checkpoint'])assert.equal(canGuide(q,{kind},false),false);
assert.equal(canGuide({...q,independent:true},practice,false),false);
assert.equal(canGuide(q,practice,true),false);
for(const barrier of [{...fresh,act:'pseudo'},{...fresh,independent:true}]){
  assert.equal(nextExample([q,duplicate,barrier,fresh],0),false);
}
assert.equal(nextExample([{...q,type:'chain'},fresh],0),false);
for(const result of [{assisted:true,ok:true},{ok:false},{ok:true}]){
  const scene=Object.create(LessonScene.prototype);
  scene.ask=async()=>result;
  const queue=[q,duplicate,fresh];
  await scene.askPlanned(queue,0);
  const retry=result.assisted||!result.ok;
  assert.deepEqual(queue,retry?[q,fresh,duplicate]:[q,duplicate,fresh]);
  assert.equal(scene.tryNext,retry?fresh:undefined);
}
console.log('PASS coaching and '+count+' tile layouts');

import {planLesson} from '../src/learn/lessonplan.js';
import {newState} from '../src/learn/mastery.js';

const introduced=new Set();
let blocks=0;
for(const unit of C.units)for(const lesson of unit.lessons){
  for(const step of planLesson(C,newState(),lesson,rng,1)){
    if(step.type!=='meet' && !(step.type==='heart' && step.intro))continue;
    blocks++;
    for(const mode of ['guided','solo','missThenHelp','firstDemo']){
      const scene=Object.create(LessonScene.prototype);
      const seen=new Map(), retries=new Set();
      Object.assign(scene,{app:{C,state:newState(),rng},ctx:{unit:lesson.unit,used:new Set(),now:1},
        results:[],alive(){},shouldStop(){return false;},async ask(item){
          const key=item.act+'|'+item.item;
          introduced.add(item.item);
          if(this.tryNext===item){
            assert(!retries.has(key));
            retries.add(key);
            const old=seen.get(key);
            if(item.options){
              assert(item.options.length>1,key);
              assert.notEqual(item.answer,old.answer,key);
              const target=item.options[item.answer];
              if(item.gpc)assert.equal(target.gpc,item.gpc);
              else assert.equal(target.label,C.tricky[item.tricky].t);
              if(item.act==='recall-flash'){
                const g=C.gpcs[item.gpc], bank=g.vbank||g.bank||g.fbank;
                if(new Set(bank.map(b=>b[0])).size>1)assert.notEqual(target.word,old.options[old.answer].word);
              }
            }else{
              assert.deepEqual(item.slots,old.slots);
              assert.notDeepEqual(item.tray,old.tray);
            }
          }
          this.tryNext=null;
          const assisted=mode==='firstDemo'?!seen.has(key):mode!=='solo';
          seen.set(key,item);
          if(!assisted || mode==='missThenHelp')this.results.push(!assisted);
          return {ok:mode!=='missThenHelp',assisted};
        }});
      await scene.runQuestions(step);
      assert.equal(retries.size,mode==='guided'?seen.size:mode==='firstDemo'?seen.size-(step.type==='meet'?1:0):0);
    }
  }
}
assert(blocks>0);
console.log('PASS bounded introduction retries across',blocks,'blocks and',introduced.size,'items');

import {freshDictation} from '../src/game/lesson.js';
import {wordChains,extendChain} from '../src/learn/questions.js';

let freshCount=0,chains=0,extensions=0;
for(const s of C.sentences){
  const q=dictation(C,s.text,s.unit,rng,s.pic);
  const ctx={unit:s.unit,used:new Set([s.text])};
  const next=freshDictation(C,q,ctx,rng);
  assert(next,s.text);
  assert.notDeepEqual(next.tokens,q.tokens);
  assert(C.sentences.some(t=>t.text===next.text && t.unit<=s.unit));
  assert(ctx.used.has(next.text));
  freshCount++;
}
for(const {id:unit} of C.units){
  if(unit<2)continue;
  for(let i=0;i<10;i++){
    const chain=wordChains(C,unit,rng,3);
    if(!chain.length)continue;
    chains++;
    const extra=extendChain(C,chain,unit,rng);
    if(extra){chain.push(extra);extensions++;}
    const visited=new Set([chain[0].from]);
    for(const [index,q] of chain.entries()){
      if(index)assert.equal(q.from,chain[index-1].to);
      assert(!visited.has(q.to));
      visited.add(q.to);
      const tiles=[...q.start];
      tiles[q.pos]=q.options[q.answer].label;
      assert.equal(tiles.join(''),C.words[q.to].t.toLowerCase());
      assert(q.options.length>=2);
      assert.equal(new Set(q.options.map(o=>o.label)).size,q.options.length);
    }
  }
}
assert(chains && extensions);
console.log('PASS',freshCount,'fresh dictations,',chains,'chains,',extensions,'valid extensions');

async function exerciseStep(step,kind,mode){
  const scene=Object.create(LessonScene.prototype), turns=[];
  Object.assign(scene,{app:{C,state:newState(),rng:makeRng(27)},ctx:{unit:6,used:new Set(),now:1},
    results:[],spec:{kind},alive(){},shouldStop(){return false;},async ask(q){
      assert.equal(this.tryNext===q,turns.length>0 && kind==='practice' && mode!=='solo');
      this.tryNext=null;
      turns.push(q);
      return {ok:mode!=='miss',assisted:mode==='help'};
    }});
  await scene.runQuestions(step);
  return turns;
}
for(const step of [{type:'dictation'},{type:'chain',n:2,focus:[]}]){
  const solo=await exerciseStep(step,'practice','solo');
  assert(solo.length);
  assert.deepEqual(await exerciseStep(step,'checkpoint','miss'),solo);
  for(const mode of ['help','miss']){
    const assisted=await exerciseStep(step,'practice',mode);
    // Two misses turn a later link into an example. The questions and their order stay.
    const plain=q=>({...q,model:undefined,tip:undefined});
    assert.deepEqual(assisted.slice(0,solo.length).map(plain),solo.map(plain));
    assert(assisted.length<=solo.length+1);
    if(step.type==='dictation')assert.equal(assisted.length,2);
  }
}


// Placement may recommend a start, but cannot skip units until accepted.
for(const [bands,start] of [0,4,7,11,15,19,23,25,28,32].entries()){
  const state=newState();
  state.pendingStart=true;
  let saves=0,homes=0;
  const app={C,state,rng:makeRng(80+bands),save:async()=>saves++,goHome:()=>homes++};
  const scene=new LessonScene(app,{kind:'placement'});
  const targets=new Set();
  Object.assign(scene,{
    sfx(){},speak(){},parts:{burst(){}},
    async askChoice(q){
      assert(this.placementDemo && this.demo);
      assert.equal(q.word,'cat');
    },
    async askBuild(q){
      assert(this.placementDemo && this.demo);
      assert.equal(q.word,'cat');
    },
    async ask(q){
      assert(!this.demo && !this.placementDemo);
      assert.notEqual(q.word,'cat');
      assert(!targets.has(q.word));
      targets.add(q.word);
      return {ok:this.stepNo<bands};
    }
  });
  await scene.placement();
  assert.equal(targets.size,(bands<9?3*bands+2:27)+(bands?3:0));   // plus three without pictures
  assert(!state.placed && !saves && !Object.keys(state.units).length);
  if(start){
    assert.equal(scene.ui.length,2);
    scene.ui[1].onTap();
    assert(!state.placed && !Object.keys(state.units).length);
    homes=0;
  }
  await Promise.all([scene.ui[0].onTap(),scene.ui[0].onTap()]);
  assert.equal(state.placed.start,start);
  assert.equal(Object.keys(state.units).length,start);
  assert.equal(saves,1);
  assert.equal(homes,1);
}
console.log('PASS all placement recommendations, uncommitted preview and repeated taps');


const audio=JSON.parse(fs.readFileSync('audio/manifest.json'));
let clues=0;
// In the longer books every main word of the answer stands in the clue, except where the text says it another way.
const SAID={'fall':'october','an officer':'police'};
function longEvidence(book,q,clue){
  const has=' '+clue.lines.join(' ').toLowerCase().replace(/[^a-z' ]/g,'')+' ', a=q.answer[1].toLowerCase();
  const need=(SAID[a]||a).replace(/[^a-z' ]/g,'').split(' ').filter(w=>!['a','an','the','his','her','my','in','on'].includes(w));
  for(const w of need)assert(has.includes(' '+w)||has.includes(' '+w.replace(/s$/,'')),book.id+' '+q.q+' '+w+' |'+has);
}
for(const book of Object.values(C.stories)){
  for(const [index,q] of book.questions.entries()){
    const clue=storyClue(book,index);
    assert(clue,book.id+' '+q.q);
    for(const line of clue.lines)assert(audio['sent:'+line],book.id+' '+line);
    // Later questions are checked against their pages in tools/test_books.mjs.
    if(q.type!=='literal'){clues++;continue;}
    if(book.long){longEvidence(book,q,clue);clues++;continue;}
    const answer=({s1a:'sam',s15b:'jumping'})[book.id] ||
      (q.answer[1]==='helped'?'help':q.answer[1].toLowerCase());
    const words=clue.lines.join(' ').toLowerCase().replace(/[^a-z ]/g,'');
    assert((' '+words+' ').includes(' '+answer+' '),book.id+' '+q.q+' '+words);
    clues++;
  }
}
assert(clues>=162);
console.log('PASS',clues,'story passages with audio and answer evidence');


// An interrupted page must not clear a newer page's highlight or speaking state.
const reader=Object.create(LessonScene.prototype);
reader.app={audio:{stop(){},play:async()=> 'unavailable'},eng:{wait:async()=>{}}};
assert.equal(await reader.readAlong('Sam.',[{raw:'Sam.'}],()=>{}),false);
assert(!reader.speaking);
let release;
reader.app.audio.play=()=>new Promise(resolve=>{release=resolve;});
const oldPage=reader.readAlong('Sam.',[{raw:'Sam.'}],()=>{});
reader.stopSpeak();
reader.speaking=true;
release('cancelled');
assert.equal(await oldPage,undefined);
assert(reader.speaking);
console.log('PASS unavailable and interrupted page narration');

import {stepQuestions} from '../src/learn/lessonplan.js';
import {freshPractice} from '../src/game/lesson.js';
const sampled=new Set(), random=makeRng(68);
for(const unit of C.units)for(const lesson of unit.lessons){
  const ctx={unit:lesson.unit,used:new Set(),now:1};
  for(const step of planLesson(C,newState(),lesson,random,1)){
    if(['close','concept','story','retrieval'].includes(step.type))continue;
    for(const item of stepQuestions(C,newState(),step,random,ctx)){
      if(item.model || item.independent)continue;
      sampled.add(item.act);
      for(const [i] of (item.options||[]).entries()){
        if(i===item.answer)continue;
        assert.doesNotMatch(correction(item,i).join(' '),/undefined|NaN/,item.act);
      }
      if(['chain','dictation','meet','heart'].includes(step.type))continue;
      const extra=freshPractice(C,[item],step,ctx,random);
      if(!extra)continue;
      assert.equal(extra.act,item.act);
      assert(!extra.independent && !extra.model);
      if(item.word && C.words[item.word]){
        assert.notEqual(extra.word,item.word);
        assert(C.words[extra.word] ? C.words[extra.word].u<=ctx.unit : extra.nonsense || extra.prompt.oral,extra.act);
      }
    }
  }
}
console.log('Checked corrections across',sampled.size,'activities');
assert.equal(sampled.size,23);
for(const kind of ['lesson','checkpoint'])for(const result of [{ok:false},{ok:true,assisted:true},{ok:true}]){
  const scene=Object.create(LessonScene.prototype), turns=[];
  Object.assign(scene,{app:{C,state:newState(),rng:random},ctx:{unit:6,used:new Set(),now:1},
    spec:{kind},results:[],alive(){},shouldStop(){return false;},
    async ask(item){turns.push(item.word);return result;}});
  await scene.runQuestions({type:'spell',n:1,focus:[]});
  // A second miss in a row adds one example and one last solo turn.
  assert.equal(turns.length,kind!=='lesson'||(result.ok&&!result.assisted)?1:result.ok?2:4);
  assert.equal(new Set(turns).size,turns.length);
}
console.log('PASS bounded last-question recovery');

// Keep the deferred recording sheet aligned with activities and book modes.
const scripts=new Map();
for(const line of fs.readFileSync('docs/MIKAN_LINES.md','utf8').split(/\r?\n/).slice(6)){
  if(!line.trim())continue;
  const [,id,start,help]=line.split('|').map(s=>s.trim());
  assert(!scripts.has(id),id);
  for(const cue of [start,help])assert.match(cue,/[ぁ-ん]/u,id);
  scripts.set(id,[start,help]);
}
for(const id of [...sampled,'placement','placement-spell','continue','welcome','start','book-1','book-2','book-3','book-4',
  'book-solo','storyq','story','meet','heart','syl','morph','hop','race','trail','pond',
  'retry','pause','model','finish'])assert(scripts.has(id),id);
console.log('PASS',scripts.size*2,'Japanese recording cues');
