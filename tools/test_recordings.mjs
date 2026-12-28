// The recording list covers everything spoken, and the import keeps originals, pauses and the best take.
// Works on a disposable copy, so no clip in the repository changes.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
const list=JSON.parse(fs.readFileSync('recordings/list.json','utf8'));

// Every fixed Japanese line that Mikan says has a recording. Lines built from changing letters and
// numbers use the general help line for their activity, since the letters stay on screen.
{
  const plain=s=>s.replace(/♥/g,'ハート').replace(/1つ/g,'ひとつ').replace(/[\s　。、！？!?「」]/g,'').replace(/上/g,'うえ').replace(/下/g,'した');
  const spoken=list.filter(r=>r.lang==='ja-JP').map(r=>plain(r.say));
  const says=new Map();
  for(const f of ['lesson','storybook','gameguide','flock','dash','outing','coaching','scenes']){
    const s=fs.readFileSync('src/game/'+f+'.js','utf8');
    const take=t=>{if(/[ぁ-ん]/.test(t))says.set(t,f);};
    for(const m of s.matchAll(/ja:\s*'([^']+)'/g))take(m[1]);
    for(const m of s.matchAll(/bookTip\s*=[^;]*?\['([^']+)'/g))take(m[1]);
    for(const m of s.matchAll(/say\('([^']+)'/g))take(m[1]);
    if(f==='gameguide')for(const m of s.slice(s.indexOf('const tips=')).matchAll(/'([^']*[ぁ-ん][^']*！)'/g))take(m[1]);
    if(f==='lesson')for(const m of s.slice(s.indexOf('const INSTR'),s.indexOf('const faceOfCol')).matchAll(/:\s*\['([^']+)'/g))take(m[1]);
    if(f==='storybook')for(const m of s.slice(s.indexOf('const tryTip'),s.indexOf('const model')).matchAll(/\d:\['([^']+)'/g))take(m[1]);
    if(f==='storybook')for(const m of s.matchAll(/tip: \['([^']+)'/g))take(m[1]);
  }
  // Titles and names on buttons, which are read, not spoken.
  const labels=new Set(['じぶんで よむ','いっしょに よむ','よんで こたえる','すらすら よむ']);
  const missing=[...says].filter(([t])=>!labels.has(t)&&!spoken.some(x=>x===plain(t)||x.includes(plain(t))));
  assert.deepEqual(missing,[],'Add these to docs/MIKAN_LINES.md');
  console.log('PASS',says.size-labels.size,'fixed Mikan lines are in the script');
}
if(spawnSync('ffmpeg',['-version']).status!==0){console.log('SKIP import test: ffmpeg is not installed');process.exit(0);}
{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'read-rec-')), at=(...p)=>path.join(dir,...p);
  try{
    for(const d of ['audio','recordings','docs','audio_src','tools','src','curriculum','games','takes'])fs.mkdirSync(at(d));
    for(const d of ['curriculum','src','tools'])fs.cpSync(d,at(d),{recursive:true});
    fs.cpSync('audio',at('audio'),{recursive:true});fs.cpSync('games',at('games'),{recursive:true});
    for(const f of ['recordings/list.json','docs/MIKAN_LINES.md','audio_src/voice.json','package.json'])fs.copyFileSync(f,at(f));
    const run=(...a)=>execFileSync('node',[at('tools/apply_recordings.mjs'),...a],{cwd:dir,env:{...process.env,READ_ROOT:dir},encoding:'utf8'});
    const secs=f=>+execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',f],{encoding:'utf8'});
    const ff=(expr,out)=>execFileSync('ffmpeg',['-y','-loglevel','error','-f','lavfi','-i',expr,'-ar','44100',at('takes',out)]);
    const tone=(on)=>`aevalsrc='0.4*sin(2*PI*300*t)*(${on})':d=4`;
    const night=list.find(r=>r.alsoSpelled.includes('knight')||r.say==='knight'), line=list.find(r=>r.kind==='sentence'), mikan=list.find(r=>r.id==='ja_nudge_start');
    assert(night.files.length>=2);
    // A second of silence, speech, a pause inside, speech, silence. Two takes: the second is shorter.
    ff(tone('between(t,1,1.6)+between(t,2.4,3)'),`rec_${line.id}_1.wav`);
    ff(tone('between(t,1,1.5)+between(t,2,2.4)'),`rec_${line.id}_2.wav`);
    ff(tone('between(t,1,1.5)'),`rec_${night.id}_1.wav`);
    ff(tone('between(t,.5,1.5)'),`rec_${mikan.id}_1.wav`);
    ff('anullsrc=d=2',`rec_${list.find(r=>r.id==='w_cat').id}_1.wav`);
    ff(tone('1'),'rec_not_a_word_1.wav');
    const before=fs.readFileSync(at(line.files[0])), cat=fs.readFileSync(at('audio/w_cat.mp3'));
    const manifest=fs.readFileSync(at('audio/manifest.json'),'utf8'), sums=JSON.parse(fs.readFileSync('audio/sums.json','utf8'));
    const said=run(at('takes'));
    assert.match(said,/3 recordings imported, 1 earlier takes kept/);
    const len=secs(at(line.files[0]));
    assert(len>1.35&&len<1.75,'ends trimmed, inner pause kept, second take used: '+len);
    for(const f of night.files.slice(1))assert(fs.readFileSync(at(f)).equals(fs.readFileSync(at(night.files[0]))),f);
    assert(fs.readFileSync(at('audio/w_cat.mp3')).equals(cat),'a silent take is refused');
    assert.equal(fs.readdirSync(at('recordings/originals')).filter(f=>f.startsWith(line.id)).length,2);
    assert(fs.readFileSync(at('recordings/originals',line.id+'_1.wav')).equals(fs.readFileSync(at('takes',`rec_${line.id}_1.wav`))));
    assert.equal(JSON.parse(fs.readFileSync(at('audio/manifest.json'),'utf8'))['ja:nudge_start'],'ja_nudge_start.mp3');
    const after=JSON.parse(fs.readFileSync(at('audio/sums.json'),'utf8'));
    const changed=Object.keys(after).filter(f=>after[f]!==sums[f]).sort();
    assert.deepEqual(changed,[...line.files,...night.files,...mikan.files].sort(),'only the new clips are downloaded again');
    const st=()=>JSON.parse(fs.readFileSync(at('recordings/status.json'),'utf8'));
    assert.equal(st()[line.id].status,'recorded');assert.equal(st()[line.id].take,2);
    run('--mark','revision needed',line.id);assert.equal(st()[line.id].status,'revision needed');
    run('--mark','verified in app',night.id);
    assert.match(fs.readFileSync(at('recordings/RECORDING_LIST.csv'),'utf8'),new RegExp(night.id+',verified in app'));
    // Importing a retake keeps the first placeholder safe.
    ff(tone('between(t,1,2)'),`rec_${line.id}_3.wav`);
    run(at('takes'));assert.equal(st()[line.id].take,3);
    run('--undo',line.id,mikan.id);
    assert(fs.readFileSync(at(line.files[0])).equals(before),'undo brings back the placeholder');
    assert.equal(fs.readFileSync(at('audio/manifest.json'),'utf8').replaceAll('\r\n','\n'),manifest.replaceAll('\r\n','\n'));
    // A script that changes after recording is reported.
    const s=st();s[night.id].script='00000000';fs.writeFileSync(at('recordings/status.json'),JSON.stringify(s));
    const check=spawnSync('node',[at('tools/recording_list.mjs'),'--check'],{cwd:dir,encoding:'utf8'});
    assert(check.status!==0&&/older script|out of date/.test(check.stderr));
    console.log('PASS import, retake, pause, shared clips, silence, status, undo and changed script');
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
}
