// The one list of everything to record. Identical speech is recorded once and copied to every file that uses it.
//   node tools/recording_list.mjs          writes recordings/list.json, recordings/RECORDING_LIST.csv and docs/RECORDING.md
//   node tools/recording_list.mjs --check  fails if they are out of date or a recording no longer matches its script
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {loadCurriculumNode} from '../src/learn/loader.node.js';
import {tokenize} from '../src/learn/curriculum.js';
import {SOUNDS,LETTER_NAMES,wordTip,rhymer,extraVowel,sentenceTip} from './recording_cues.mjs';
import {SYLL_BANK} from '../src/learn/questions.js';
const C=loadCurriculumNode(), read=f=>fs.readFileSync(f,'utf8').replaceAll('\r','');
const manifest=JSON.parse(read('audio/manifest.json')), voice=JSON.parse(read('audio_src/voice.json'));
const add=(map,k,v)=>{if(!map.has(k))map.set(k,new Set());map.get(k).add(v);};

// Where each clip is heard.
const uses=new Map(), first=new Map();
const use=(key,unit,text)=>{add(uses,key,text);first.set(key,Math.min(first.get(key)??99,unit));};
const word=id=>'w:'+id;
for(const w of C.wordList)use(word(w.id),w.u,w.tier==='silly'?'made-up word, Unit '+w.u:'word, Unit '+w.u);
for(const t of C.trickyList)use(word(t.id),t.release,'tricky word, Unit '+t.release);
for(const g of C.gpcList){
  use('gpc:'+g.id,g.unit,`sound of “${g.g}”, Unit ${g.unit}`);
  for(const [w] of [...(g.bank||[]),...(g.fbank||[]),...(g.vbank||[])])use('b:'+w,g.unit,`picture word for “${g.g}”`);
}
for(const [w] of SYLL_BANK)use('b:'+w,0,'clapping beats');
for(const p of C.packs)for(const w of p.sets.flat())use(word(w),p.unit,'listening contrast '+p.name);
for(const s of C.sentences)use('sent:'+s.text,s.unit,'sentence to build, Unit '+s.unit);
for(const b of C.storyList){
  b.pages.forEach((p,i)=>{use('sent:'+p.text,b.unit,`${b.id} “${b.title}” page ${i+1}`);
    for(const t of tokenize(p.text))use(word(t.key),b.unit,'tapped in books');});
  for(const q of b.questions||[])use('sent:'+q.q,b.unit,`${b.id} “${b.title}” question`);
}

for(const v of C.vocabList)use(word(v.id),v.u,'word for meaning, Unit '+v.u);
for(const t of C.talkList){use('sent:'+t.q,t.u,'everyday question, Unit '+t.u);use('sent:'+t.a,t.u,'everyday answer, Unit '+t.u);}
for(const l of LETTER_NAMES.keys())use('name:'+l,7,'letter names, from Unit 7');

const byFile=new Map();
for(const [k,f] of Object.entries(manifest))if(!k.startsWith('ja:'))add(byFile,f,k);
const names={gpc:'letter sound',word:'word',silly:'made-up word',sentence:'sentence'};
const sayAs=C.phonemes, rows=new Map();
for(const [file,set] of byFile){
  const keys=[...set].sort(), key=keys.find(k=>uses.has(k))||keys.find(k=>k.startsWith('w:'))||keys[0];
  const [kind,...rest]=key.split(':'), text=rest.join(':');
  let id, row;
  if(kind==='gpc'){
    const g=C.gpcs[text], ph=g.ph||[];
    id='sound_'+(ph.join('_')||'none');
    const long=ph.every(p=>sayAs[p]?.cont);
    row={kind:'letter sound',say:ph.map(p=>'/'+(sayAs[p]?.ipa||p)+'/').join(' + '),ipa:ph.map(p=>sayAs[p]?.ipa||p).join(''),
      note:ph.length>1?'Say the sounds together, as in the example words.':long?'Hold it for about one second. No “uh” after it.':'Short and clipped. No “uh” after it.',
      example:(g.bank||g.vbank||g.fbank||[]).map(b=>b[0]).join(', ')};
  }else if(kind==='name'){
    id='name_'+text;
    row={kind:'letter name',say:text.toUpperCase()+' '+text,ipa:voice[key],note:'The name of the letter, not its sound. Falling tone.',example:''};
  }else{
    const ipa=voice[keys.find(k=>voice[k])]||'', silly=kind!=='sent' && C.words[text.toLowerCase()]?.tier==='silly';
    const plain=ipa.replace(/[ˈˌ\s.,!?"“”;:’'-]/g,'');
    // Same sounds, one recording: knight and night. Sentences stay apart, since their tone differs.
    id=kind==='sent'?'s_'+file.replace(/^sent_|[.]mp3$/g,''):'w_'+[...rows.values()].find(r=>r.plain===plain&&r.kind!=='sentence')?.id.slice(2)||'';
    if(kind!=='sent'&&(!plain||id==='w_undefined'))id='w_'+file.replace(/^\w_|[.]mp3$/g,'');
    row={kind:kind==='sent'?names.sentence:silly?names.silly:names.word,say:text,ipa,plain,
      note:silly?'Not a real word. Follow the sounds exactly.':kind==='sent'?'Natural and unhurried. Pause at full stops.':'One word, falling tone.',
      example:silly||kind==='sent'?'':C.words[text.toLowerCase()]?.ja||C.vocab[text.toLowerCase()]?.ja||''};
  }
  const old=rows.get(id);
  if(!old)rows.set(id,{id,lang:'en-US',...row,unit:99,context:new Set(),files:[],keys:[],spelled:new Set()});
  const r=rows.get(id);
  r.files.push('audio/'+file);r.keys.push(...keys);
  if(kind!=='gpc'&&kind!=='name')r.spelled.add(text);
  for(const k of keys){r.unit=Math.min(r.unit,first.get(k)??99);for(const c of uses.get(k)||[])r.context.add(c);}
}
// Japanese: Mikan's lines, then the tips and notes held in the course.
const ja=(id,say,context,unit=0)=>rows.set(id,{id,lang:'ja-JP',kind:'Mikan',say,ipa:'',note:'Gentle and conversational, to one child.',example:'',unit,context:new Set([context]),files:['audio/'+id+'.mp3'],keys:['ja:'+id.slice(3)],spelled:new Set()});
const clean=s=>s.replace(/♥/g,'ハート').replace(/🔊/g,'スピーカー').trim();
let section='';
for(const line of read('docs/MIKAN_LINES.md').split('\n')){
  if(line.startsWith('## '))section=line.slice(3);
  const cell=line.split('|').map(s=>s.trim());
  if(cell.length<4||cell[1]==='ID'||cell[1].startsWith('---'))continue;
  ja('ja_'+cell[1]+'_start',clean(cell[2]),(section||'activity')+' '+cell[1]+', at the start');
  if(cell[3])ja('ja_'+cell[1]+'_help',clean(cell[3]),(section||'activity')+' '+cell[1]+', when helping');
}
const tips=new Map();
for(const p of C.packs)add(tips,p.ja,'contrast '+p.name+', Unit '+p.unit);
let n=0;for(const p of C.packs){const c=tips.get(p.ja);if(c){ja('ja_tip_'+p.id,clean(p.ja),[...c].join('; '),p.unit);tips.delete(p.ja);n++;}}
for(const t of C.trickyList)ja('ja_note_'+t.id,clean(t.noteJa),`tricky word “${t.t}”, Unit ${t.release}`,t.release);

// What the recorder shows. Written cues for sounds, a rhyme for made-up words, and a tip only where a word needs one.
const plain=s=>s.replace(/[\[\]]/g,'');
const added=new Map(C.packs.filter(p=>p.epen).flatMap(p=>p.sets.map(([a,b])=>[b,extraVowel(a,b)])));
const real=[...rows.values()].filter(r=>r.kind==='word'&&!added.has(r.say)).map(r=>({say:r.say,ipa:r.ipa,also:[...r.spelled]}));
const rhyme=rhymer(real);
for(const r of rows.values()){
  r.cue=r.tip=r.more='';
  if(r.kind==='letter sound')[r.cue,r.more,r.tip]=SOUNDS[r.id.slice(6)];
  else if(r.kind==='letter name')[r.cue,r.tip]=LETTER_NAMES.get(r.id.slice(5));
  else if(r.kind==='made-up word')r.cue=rhyme(r.say,r.ipa);
  else if(r.kind==='sentence')r.tip=sentenceTip(r.say);
  else if(added.has(r.say)){r.cue=added.get(r.say);r.tip='Say the extra vowel on purpose. It is the wrong choice in a listening question.';}
  else if(r.kind==='word')r.tip=wordTip(r.say,r.ipa,[...r.spelled]);
  if(['letter sound','letter name','made-up word'].includes(r.kind)&&!r.cue)throw new Error('No cue for '+r.id+' '+r.say+' '+r.ipa);
}
const list=[...rows.values()].map(r=>{
  const alias=[...r.spelled].filter(s=>s.toLowerCase()!==r.say.toLowerCase()).sort();
  const script=createHash('sha1').update(r.lang+'|'+r.say+'|'+r.ipa).digest('hex').slice(0,8);
  return {id:r.id,lang:r.lang,kind:r.kind,unit:r.unit===99?null:r.unit,say:r.say,cue:r.cue,more:r.more,tip:r.tip,ipa:r.ipa,note:r.note,example:r.example,
    context:[...r.context].slice(0,6),alsoSpelled:alias,files:r.files.sort(),keys:r.keys.sort(),script};
});
const order={'letter sound':0,'letter name':.5,word:1,'made-up word':2,sentence:3,Mikan:4};
list.sort((a,b)=>order[a.kind]-order[b.kind]||(a.unit??99)-(b.unit??99)||a.id.localeCompare(b.id));

const statusFile='recordings/status.json', status=fs.existsSync(statusFile)?JSON.parse(read(statusFile)):{};
const STATES=['placeholder','recorded','reviewed','revision needed','verified in app'];
const known=new Map(list.map(r=>[r.id,r])), stale=[];
for(const [id,s] of Object.entries(status)){
  if(!known.has(id))stale.push(id+' is no longer in the script');
  else if(s.script!==known.get(id).script && s.status!=='revision needed')stale.push(id+' was recorded from an older script');
  if(!STATES.includes(s.status))stale.push(id+' has an unknown status');
}
const stateOf=r=>status[r.id]?.status||(r.files.every(f=>fs.existsSync(f))?'placeholder':'text only');
const cell=v=>/[",\n]/.test(v)?'"'+v.replaceAll('"','""')+'"':v;
const head=['ID','Status','Language','Type','Unit','Say','Hint','Sounds (IPA)','How','Meaning or example','Heard in','Also spelled','Files'];
const csv='\ufeff'+[head,...list.map(r=>[r.id,stateOf(r),r.lang,r.kind,r.unit??'',r.kind==='letter sound'?plain(r.cue):r.say,plain(r.kind==='letter sound'?r.more:r.cue),r.ipa,r.tip||r.note,r.example,r.context.join('; '),r.alsoSpelled.join(', '),r.files.join(' ')])].map(r=>r.map(x=>cell(String(x))).join(',')).join('\n')+'\n';
const kinds=Object.keys(order).map(k=>{const rs=list.filter(r=>r.kind===k);
  const per={'letter sound':6,'letter name':4,word:4,'made-up word':5,sentence:8,Mikan:9}[k];
  return {k,n:rs.length,files:rs.reduce((t,r)=>t+r.files.length,0),min:Math.round(rs.length*per/60)};});
const tally=STATES.concat('text only').map(s=>[s,list.filter(r=>stateOf(r)===s).length]).filter(x=>x[1]);
const doc=`# Recording list

Generated by \`node tools/recording_list.mjs\`. ${list.length} recordings cover ${Object.keys(manifest).filter(k=>!k.startsWith("ja:")).length} English clip names in the app. The full list is [RECORDING_LIST.csv](../recordings/RECORDING_LIST.csv), which opens in a spreadsheet.

| Type | Recordings | Files filled | About |
|---|---:|---:|---:|
${kinds.map(x=>`| ${x.k} | ${x.n} | ${x.files} | ${x.min} min |`).join('\n')}

The time allows for reading each item once with a pause. Retakes are extra.

**Status now** ${tally.map(([s,n])=>`${n} ${s}`).join(', ')}.

“Text only” means that the child reads the line on screen and there is no clip yet. The app plays these Japanese lines as soon as their files exist.

## How to record

1. Open the [recorder](https://nagasakimark.github.io/read/tools/recorder.html) in Chrome on a computer with a microphone, and choose a set. Every sound has an example (“ea as in learn”), every made-up word has a rhyme, and a word has a tip when American and British English differ.
2. Hands-free: press Start, read what you see, and the next one appears when you stop. Backspace goes back and records the last one again. For the letter sounds, hold the space bar while you speak. Takes are kept in the browser, so you can stop at any time.
3. Press Listen back to hear the new takes in a row and reject any with R. Then press Save and run \`node tools/apply_recordings.mjs FILE.zip\`. A folder of files named \`rec_ID_1.wav\` (or webm, m4a, mp3, ogg) also works. The highest take number is used. Silence at both ends is trimmed and pauses inside a line are kept. The originals go to \`recordings/originals\` and the clip that was replaced goes to \`recordings/replaced\`. Neither folder is uploaded, so back up the originals.
4. After listening, run \`node tools/apply_recordings.mjs --mark reviewed ID ID\`, or \`--mark "revision needed"\`, or \`--mark "verified in app"\`. \`--undo ID\` brings the earlier clip back.
5. Run \`npm test\`. If a script changed after it was recorded, the test names it.

**Accent** American English, as taught in the course, with the r sounded in car, bird, her and door. The hints are written for a British reader.

**Not in this list** Megane Hop has its own sounds in \`games/hop/sounds\` and is unchanged.
`;
const json='[\n'+list.map(r=>JSON.stringify(r)).join(',\n')+'\n]\n';
const out={'recordings/list.json':json,'recordings/RECORDING_LIST.csv':csv,'docs/RECORDING.md':doc};
// Every clip in the app has exactly one recording.
const filled=list.flatMap(r=>r.files);
if(new Set(filled).size!==filled.length)throw new Error('A file is filled twice');
for(const f of byFile.keys())if(!filled.includes('audio/'+f))throw new Error(f+' has no recording');
if(new Set(list.map(r=>r.id)).size!==list.length)throw new Error('Repeated ID');
for(const r of list)if(!r.say||!/^[\w-]+$/.test(r.id)||(r.lang==='en-US'&&!r.ipa))throw new Error('Incomplete '+r.id+' '+r.say);
if(process.argv.includes('--check')){
  for(const [f,t] of Object.entries(out))if(read(f)!==t)throw new Error(f+' is out of date. Run node tools/recording_list.mjs');
  if(stale.length)throw new Error(stale.slice(0,5).join('\n'));
}else for(const [f,t] of Object.entries(out))fs.writeFileSync(f,t);
if(stale.length)console.log(stale.join('\n'));
console.log('PASS',list.length,'recordings:',kinds.map(x=>x.n+' '+x.k).join(', '),'·',tally.map(x=>x.reverse().join(' ')).join(', '));
