// Checksums let a device keep the clips that did not change when the app is updated.
// node tools/audio_sums.mjs writes audio/sums.json. --check only compares.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const manifest=JSON.parse(fs.readFileSync('audio/manifest.json','utf8'));
const hop=[...fs.readFileSync('games/hop-cache.js','utf8').matchAll(/"([^"]+[.]mp3)"/g)].map(m=>m[1]);
const files=[...new Set([...Object.values(manifest).map(f=>'audio/'+f),...hop])].sort();
const sums=Object.fromEntries(files.map(f=>[f,createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0,8)]));
const text=JSON.stringify(sums,null,0).replaceAll('",','",\n')+'\n';
if(process.argv.includes('--check')){
  if(text!==fs.readFileSync('audio/sums.json','utf8').replaceAll('\r',''))throw new Error('Run node tools/audio_sums.mjs');
}else fs.writeFileSync('audio/sums.json',text);
console.log('PASS',files.length,'clip checksums');
