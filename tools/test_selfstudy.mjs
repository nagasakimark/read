// A child alone with the app: nothing may leave them stuck, and rewards must match what they did.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {loadCurriculumNode} from '../src/learn/loader.node.js';
import {makeRng} from '../src/learn/rng.js';
import {newState,skipUnit,gateStatus,gateNeeds,nextLesson,afterCourse,record,recordStory,completeLesson,isUnitPassed} from '../src/learn/mastery.js';
import {planLesson,stepQuestions,practiceSpec} from '../src/learn/lessonplan.js';
import {audioOrder} from '../src/learn/audioorder.js';
import {repair} from '../src/game/store.js';
import {needLine} from '../src/game/unitinfo.js';
import {stickerList,hasSticker,markDay,daysPractised} from '../src/game/rewards.js';
import {hatsUnlocked,HAT_LIST,HAT_UNIT} from '../src/game/monster.js';
import {LessonScene} from '../src/game/lesson.js';
const C=loadCurriculumNode(), last=C.units.at(-1).id;

// Damaged and old records.
assert.equal(repair(null),null);assert.equal(repair({id:'x',state:{v:1}}),null);
const old=repair({id:'x',state:{v:1,items:{'gpc:s':{a:[]},bad:null,'gpc:a':{}},units:null}});
assert.deepEqual(Object.keys(old.state.items),['gpc:s']);
assert(old.state.units && old.state.stats && Array.isArray(old.state.reteach));
console.log('PASS old and damaged records keep what can be read');

// The reason shown always exists while a finished unit is closed, and never when it is open.
{
  let shown=new Set(), n=0;
  for(const u of C.units.slice(1)){
    const rng=makeRng(u.id);
    for(let i=0;i<40;i++){
      const s=newState();
      for(let v=0;v<u.id;v++)skipUnit(s,v);
      (s.units[u.id]??={lessonsDone:{},stories:{}});
      for(const l of u.lessons)s.units[u.id].lessonsDone[l.id]=1;
      const p=rng.next();
      for(const g of u.newGpcs)s.items['gpc:'+g]={id:'gpc:'+g,kind:'gpc',rung:rng.next()<p?4:2,hl:500,last:Date.now(),a:[]};
      for(const g of u.newPatterns||[])s.items['pat:'+g]={id:'pat:'+g,kind:'pat',rung:rng.next()<p?4:2,hl:500,last:Date.now(),a:[]};
      for(const w of u.vocab||[])s.items['voc:'+w]={id:'voc:'+w,kind:'voc',rung:rng.next()<p?4:1,hl:500,last:Date.now(),a:[]};
      for(const b of u.stories)recordStory(s,u.id,b,1,{decoded:rng.next()<p,helpRate:0});
      for(const b of u.stories)if(rng.next()<p)recordStory(s,u.id,b,3,{qOk:true});
      if(i%5===0&&u.id>1)s.items['gpc:s']={id:'gpc:s',kind:'gpc',rung:4,hl:12,last:Date.now()-90*864e5,a:[]};
      const open=gateStatus(C,s,u.id).open, need=gateNeeds(C,s,u.id);
      const closed=!!(need.lessons||need.sounds.length||need.words||need.patterns.length||need.books||need.quizzes||need.review);
      assert.equal(open,!closed,u.id+JSON.stringify(need));
      if(closed){const line=needLine(C,need);assert.match(line,/[ぁ-ん]/);assert(!line.includes('undefined')&&line.length<24,line);shown.add(line.replace(/「.*」/,'「x」'));n++;}
    }
  }
  console.log('PASS',n,'closed units explain themselves in',shown.size,'ways');
}

// Two misses in a row bring a worked example, then a turn alone. One example per activity, and it always ends.
{
  const rng=makeRng(77);let shown=0,steps=0;
  const kinds=new Set();
  for(const unit of [2,8,14,20,27,33,37,40,45])for(const lesson of [...C.unitById[unit].lessons,practiceSpec(unit)]){
    const state=newState();for(let v=0;v<unit;v++)skipUnit(state,v);
    for(const step of planLesson(C,state,lesson,rng)){
      if(['close','concept','story','meet','heart'].includes(step.type))continue;
      const asked=[], scene=Object.create(LessonScene.prototype);
      Object.assign(scene,{app:{C,state,rng},ctx:{unit,used:new Set(),now:1},spec:lesson,results:[],alive(){},shouldStop(){return false;},
        async ask(q){asked.push(q);const own=!q.model;if(own)this.results.push(false);return {ok:false,assisted:!own};}});
      const before=stepQuestions(C,state,step,makeRng(1),{unit,used:new Set(),now:1}).length;
      await scene.runQuestions(step);
      assert(asked.length<=before+4,step.type+' '+asked.length+' from '+before);
      steps++;
      const firstPair=asked.findIndex((q,i)=>i&&!q.model&&!asked[i-1].model);
      if(firstPair<0)continue;
      const rest=asked.slice(firstPair+1), at=rest.findIndex(q=>q.model);
      if(at<0)continue;
      shown++;kinds.add(step.type);
      assert(rest.length>at+1||['chain','dictation'].includes(step.type)||rest[at].act==='pseudo',step.type+' ends on an example '+asked.map(q=>q.act+(q.model?'*':'')));
    }
  }
  assert(shown>steps*.7,shown+' of '+steps);
  console.log('PASS repeated misses lead to an example in',shown,'of',steps,'blocks,',kinds.size,'kinds');
}

// Stickers, hats and days.
{
  const list=stickerList(C), s=newState();
  assert.equal(list.length,Object.keys(C.lessons).length);
  assert.equal(new Set(list.map(x=>x.pic)).size,list.length);
  const audio=JSON.parse(fs.readFileSync('audio/manifest.json','utf8'));
  for(const x of list)assert(audio[x.key]||audio['w:'+x.text]||audio['b:'+x.text],x.key);
  assert(!list.some(x=>hasSticker(s,x)));
  skipUnit(s,0);skipUnit(s,1);
  assert(!list.some(x=>hasSticker(s,x)),'a skipped lesson gives no sticker');
  assert.equal(hatsUnlocked(s),1);
  assert.equal(HAT_LIST.length,HAT_UNIT.length);
  assert.equal(hatsUnlocked({hatFloor:5,units:{}}),5,'hats already won stay');
  markDay(s);markDay(s);assert.equal(daysPractised(s),1);
  s.days.last='2020-01-01';markDay(s);assert.equal(daysPractised(s),2,'a long break takes nothing away');
  for(const u of C.units)skipUnit(s,u.id);
  assert.equal(hatsUnlocked(s),HAT_LIST.length-1);
  console.log('PASS',list.length,'lesson stickers, hats up to Unit',last,'and days that only go up');
}

// After the last unit: fading sounds come back, books stay varied, and nothing is ever locked again.
{
  const s=newState(), rng=makeRng(9);let now=Date.now()-400*864e5;
  for(const u of C.units){
    for(const g of u.newGpcs)for(let i=0;i<8;i++)record(s,'gpc:'+g,'gpc',{ok:true,ev:i%2?'transfer':'recall',act:i%2?'pseudo':'recall-flash',opts:4,t:now+=6e4});
    skipUnit(s,u.id,now);
  }
  assert.equal(nextLesson(C,s),null);
  const books=new Set();let visits=0;
  now=Date.now();
  for(let day=0;day<60;day+=3){
    const t=now+day*864e5, next=afterCourse(C,s,t);
    if(!next)continue;
    visits++;
    const steps=planLesson(C,s,practiceSpec(last),rng,t);
    const review=stepQuestions(C,s,steps.find(x=>x.type==='retrieval'),rng,{unit:last,used:new Set(),now:t});
    assert(new Set(review.map(q=>q.gpc||q.tricky||q.item)).size>=3);
    const book=steps.filter(x=>x.type==='story');assert.equal(book.length,1);
    books.add(book[0].story);recordStory(s,book[0].unit,book[0].story,2,{now:t});
    for(const it of Object.values(s.items))if(rng.chance(.3))record(s,it.id,it.kind,{ok:true,ev:'recall',act:'recall-flash',opts:4,t});
    completeLesson(C,s,practiceSpec(last),t);
    assert(isUnitPassed(s,last));
  }
  assert(visits>=10&&books.size===visits,visits+' '+books.size);
  // A sound that is failed later is offered again.
  for(let i=0;i<4;i++)record(s,'gpc:igh','gpc',{ok:false,ev:'recall',act:'recall-flash',opts:4,t:now+61*864e5+i});
  assert(planLesson(C,s,practiceSpec(last),rng,now+61*864e5).some(x=>x.type==='weak'||x.type==='retrieval'));
  console.log('PASS review continues after graduation in',visits,'visits with a different book each time');
}

// Everything the page loads must be in the offline list.
{
  const sw=fs.readFileSync('sw.js','utf8');
  const HOP_FILES=vm.runInNewContext(fs.readFileSync('games/hop-cache.js','utf8')+';HOP_FILES');
  const core=new Set(vm.runInNewContext(sw.match(/const CORE = (\[[\s\S]*?\]);\r?\n/)[1],{HOP_FILES}));
  const listed=p=>core.has(p);
  for(const f of core)assert(f==='./'||fs.existsSync(f),f+' does not exist');
  const seen=new Set();
  const walk=f=>{if(seen.has(f))return;seen.add(f);
    for(const m of fs.readFileSync(f,'utf8').replace(/^\s*\/\/.*$/gm,'').matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g))walk(path.posix.join(path.posix.dirname(f),m[1]));};
  walk('src/game/main.js');
  for(const f of seen)assert(listed(f),f+' is missing from sw.js');
  for(const m of fs.readFileSync('index.html','utf8').matchAll(/url\(([^)]+)\)/g))assert(sw.includes(m[1]),m[1]);
  console.log('PASS',seen.size,'modules and every font available offline');
}

// The clips for the next lesson are downloaded before the rest of the course.
{
  const manifest=JSON.parse(fs.readFileSync('audio/manifest.json','utf8')), total=new Set(Object.values(manifest)).size;
  for(const k of Object.keys(manifest))manifest[k.toLowerCase()]??=manifest[k];      // as audio.js does
  for(const u of C.units){
    const first=audioOrder(C,manifest,u.id), have=new Set(first), rng=makeRng(u.id);
    assert(u.id>25||first.length<total*.7,u.id+' '+first.length);
    const state=newState();for(let v=0;v<u.id;v++)skipUnit(state,v);
    for(const l of u.lessons){
      const ctx={unit:u.id,used:new Set(),now:1};
      for(const step of planLesson(C,state,l,rng)){
        if(['close','concept','story'].includes(step.type))continue;
        for(const q of stepQuestions(C,state,step,rng,ctx))for(const k of [...(q.prompt?.audio||[]),...(q.prompt?.talk||[])]){
          const f=manifest[k]||manifest[k.toLowerCase()];
          assert(!f||have.has('audio/'+f),l.id+' '+k);
        }
      }
    }
  }
  console.log('PASS the next lessons download first');
}
