// Use only taught, unambiguous continuous spellings. Never award mastery here.
export function pool(app,cap,allowed){
  const C=app.C, has=k=>!!app.audio.manifest[k];
  const sounds=C.gpcsUpTo(cap).filter(g=>g.ph.length===1 &&
    !['silent','split','suffix','ending','schwa'].includes(g.type) &&
    (!allowed||allowed.has(g.id))&&has('gpc:'+g.id));
  const ids=new Set(sounds.map(g=>g.id));
  const words=C.wordsAt(cap,{names:false,functionWords:false}).filter(w=>
    w.g.length>=2&&w.g.length<=5&&w.g.every(g=>ids.has(g))&&
    w.g.map(g=>C.gpcs[g].g).join('')===w.t.toLowerCase()&&has('w:'+w.id));
  const banks=sounds.filter(g=>!['ch_k','thv','qu'].includes(g.id)&&g.bank?.filter(([w])=>w!=='zoo'&&w!=='jam'&&has('b:'+w)).length>=2);
  return {sounds,words,banks};
}
const different=(a,b)=>a.g!==b.g && a.ph[0]!==b.ph[0];
export function available(p,id){
  const gs=id==='pond'?p.banks:p.sounds;
  return (id!=='race'||p.words.length>0)&&gs.some(g=>gs.some(h=>different(g,h)));
}
export function makeRun(app,id,p,target,n=5){
  if(!available(p,id))return [];
  const {rng,C}=app;
  const pair=g=>rng.shuffle([g,rng.pick(p.sounds.filter(h=>different(g,h)))]);
  if(id==='pond'){
    const a=rng.pick(p.banks.filter(g=>p.banks.some(h=>different(g,h))));
    const gates=rng.shuffle([a,rng.pick(p.banks.filter(h=>different(a,h)))]);
    const flock=gates.flatMap(g=>rng.sample(g.bank.filter(([w])=>w!=='zoo'&&w!=='jam'&&app.audio.manifest['b:'+w]),2)
      .map(([w,pic])=>({audio:'b:'+w,pic,g,choices:gates})));
    return rng.shuffle(flock);
  }
  const queue=rng.shuffle(id==='race'?p.words:p.sounds);
  if(target)queue.sort((a,b)=>Number(b.id===target)-Number(a.id===target));
  return Array.from({length:n},(_,i)=>{
    const item=queue[i%queue.length];
    if(id==='race')return {audio:'w:'+item.id,word:item,strokes:item.g.map(key=>{
      const g=C.gpcs[key];return {g,choices:pair(g)};
    })};
    const choices=pair(item);
    if(id==='hop'&&i>=2){
      const extra=p.sounds.filter(g=>choices.every(h=>different(g,h)));
      if(extra.length)choices.splice(rng.int(3),0,rng.pick(extra));
      const end=i%2===1;
      const w=rng.pick(p.words.filter(w=>w.g.at(end?-1:0)===item.id));
      if(w)return {audio:'w:'+w.id,g:item,choices,edge:end?'さいご':'はじめ'};
    }
    return {audio:'gpc:'+item.id,g:item,choices};
  });
}
