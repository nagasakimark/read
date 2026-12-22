// Put finished recordings into the app.
//   node tools/apply_recordings.mjs FOLDER or FILE.zip     import rec_ID_TAKE.wav (or webm, m4a, mp3, ogg)
//   node tools/apply_recordings.mjs --mark "STATUS" ID...  recorded, reviewed, "revision needed" or "verified in app"
//   node tools/apply_recordings.mjs --undo ID...           bring back the clip that was replaced
// The highest take is used. Every take is kept in recordings/originals and the replaced clip in recordings/replaced.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import {execFileSync} from 'node:child_process';
const root=process.env.READ_ROOT||path.resolve(path.dirname(new URL(import.meta.url).pathname),'..'), at=(...p)=>path.join(root,...p);
const list=JSON.parse(fs.readFileSync(at('recordings/list.json'),'utf8')), byId=new Map(list.map(r=>[r.id,r]));
const statusFile=at('recordings/status.json'), status=fs.existsSync(statusFile)?JSON.parse(fs.readFileSync(statusFile,'utf8')):{};
const manifestFile=at('audio/manifest.json');
const today=()=>new Date().toISOString().slice(0,10);
const save=()=>fs.writeFileSync(statusFile,JSON.stringify(Object.fromEntries(Object.entries(status).sort()),null,1)+'\n');
const need=id=>{const r=byId.get(id);if(!r){console.error('Unknown ID',id);process.exit(1);}return r;};
const editManifest=fn=>{const m=JSON.parse(fs.readFileSync(manifestFile,'utf8'));fn(m);fs.writeFileSync(manifestFile,JSON.stringify(m,null,1).replace(/^ /gm,''));};
const STATES=['recorded','reviewed','revision needed','verified in app'];
/** Unpack the recorder's zip. Only files named as recordings are written, and never outside the folder. */
function unzip(file){
  const b=fs.readFileSync(file), dir=fs.mkdtempSync(path.join(os.tmpdir(),'read-takes-'));
  let end=b.length-22;while(end>=0&&b.readUInt32LE(end)!==0x06054b50)end--;
  if(end<0)throw new Error(file+' is not a complete zip file');
  let p=b.readUInt32LE(end+16);
  for(let n=b.readUInt16LE(end+10);n>0;n--){
    const how=b.readUInt16LE(p+10), size=b.readUInt32LE(p+20), len=b.readUInt16LE(p+28), at=b.readUInt32LE(p+42);
    const name=path.basename(b.toString('utf8',p+46,p+46+len)), from=at+30+b.readUInt16LE(at+26)+b.readUInt16LE(at+28), raw=b.subarray(from,from+size);
    if(/^rec_[\w-]+[.](webm|ogg|wav|m4a|mp3)$/i.test(name))fs.writeFileSync(path.join(dir,name),how===8?zlib.inflateRawSync(raw):raw);
    p+=46+len+b.readUInt16LE(p+30)+b.readUInt16LE(p+32);
  }
  return dir;
}
let [first,...rest]=process.argv.slice(2);
const packed=/[.]zip$/i.test(first||'')?first=unzip(first):null;

if(!first){console.log(fs.readFileSync(new URL(import.meta.url),'utf8').split('\n').slice(1,5).join('\n').replaceAll('//',''));process.exit(1);}
if(first==='--mark'){
  const [state,...ids]=rest;
  if(!STATES.includes(state)||!ids.length){console.error('Status must be one of',STATES.join(', '));process.exit(1);}
  for(const id of ids){need(id);if(!status[id]){console.error(id,'has not been recorded');process.exit(1);}status[id].status=state;status[id].on=today();}
  save();console.log(ids.length,'marked',state);
}else if(first==='--undo'){
  for(const id of rest){
    const r=need(id);
    for(const f of r.files){
      const old=at('recordings/replaced',path.basename(f));
      if(fs.existsSync(old)){fs.copyFileSync(old,at(f));fs.unlinkSync(old);}
      else if(r.lang==='ja-JP'){fs.rmSync(at(f),{force:true});editManifest(m=>{for(const k of r.keys)delete m[k];});}
    }
    delete status[id];
  }
  save();console.log(rest.length,'restored. The recordings are still in recordings/originals.');
}else{
  const takes=new Map();
  for(const f of fs.readdirSync(first).sort()){
    const m=f.match(/^rec_(.+?)(?:_(\d+))?\.(webm|ogg|wav|m4a|mp3)$/i);if(!m)continue;
    // An ID may itself end in a number, so prefer the whole name when it is one.
    const whole=f.replace(/^rec_|\.\w+$/g,''), id=byId.has(whole)?whole:m[1], take=byId.has(whole)?1:+(m[2]||1);
    if(!byId.has(id)){console.warn('Skipped, not in the list:',f);continue;}
    if(!takes.has(id))takes.set(id,[]);takes.get(id).push({f,take});
  }
  for(const d of ['originals','replaced'])fs.mkdirSync(at('recordings',d),{recursive:true});
  let done=0;const failed=[];
  for(const [id,all] of takes){
    const r=byId.get(id), best=all.sort((a,b)=>a.take-b.take).at(-1), src=path.join(first,best.f), tmp=at('recordings/replaced','.new.mp3');
    // Trim only the two ends (by reversing), so a pause inside the line survives.
    const trim='silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04';
    const limit=r.kind==='letter sound'?2:r.kind==='sentence'||r.lang==='ja-JP'?40:6;
    try{
      execFileSync('ffmpeg',['-y','-loglevel','error','-i',src,'-af',`highpass=f=70,${trim},areverse,${trim},areverse,loudnorm=I=-18:TP=-2,apad=pad_dur=0.05`,'-ar','22050','-ac','1','-b:a','56k',tmp]);
      const secs=+execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',tmp]).toString();
      if(!(secs>.12))throw new Error('silent');
      if(secs>limit)throw new Error(secs.toFixed(1)+' seconds is too long');
    }catch(e){failed.push(id+' ('+String(e.message).split('\n')[0]+')');continue;}
    for(const t of all){const ext=path.extname(t.f);let n=t.take,to;do to=at('recordings/originals',id+'_'+n+ext);while(fs.existsSync(to)&&!fs.readFileSync(to).equals(fs.readFileSync(path.join(first,t.f)))&&++n);fs.copyFileSync(path.join(first,t.f),to);}
    for(const f of r.files){
      const old=at('recordings/replaced',path.basename(f));
      if(!status[id]&&fs.existsSync(at(f)))fs.copyFileSync(at(f),old);      // keep the first placeholder, not an earlier take
      fs.copyFileSync(tmp,at(f));
    }
    if(r.lang==='ja-JP')editManifest(m=>{for(const k of r.keys)m[k]=path.basename(r.files[0]);});
    status[id]={status:'recorded',take:best.take,script:r.script,on:today()};
    fs.unlinkSync(tmp);done++;
  }
  save();
  if(packed)fs.rmSync(packed,{recursive:true,force:true});
  if(failed.length)console.warn('Not imported:\n  '+failed.join('\n  '));
  console.log(done,'recordings imported,',[...takes.values()].reduce((t,a)=>t+a.length-1,0),'earlier takes kept.');
}
// Devices download only the clips whose checksum changed.
if(first!=='--mark')execFileSync('node',[at('tools/audio_sums.mjs')],{cwd:root});
execFileSync('node',[at('tools/recording_list.mjs')],{cwd:root,stdio:'inherit'});
