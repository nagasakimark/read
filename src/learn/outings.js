import * as Q from './questions.js';
import * as M from './mastery.js';
// Use only taught, unambiguous continuous spellings. Never award mastery here.
export function pool(app,cap,allowed){
  const C=app.C, has=k=>!!app.audio.manifest[k];
  const sounds=C.gpcsUpTo(cap).filter(g=>g.ph.length===1 &&
    !['silent','split','suffix','ending','schwa'].includes(g.type) &&
    (!allowed||allowed.has(g.id))&&has('gpc:'+g.id));
  const ids=new Set(sounds.map(g=>g.id));
  const words=C.wordsAt(cap,{names:false,functionWords:false}).filter(w=>
    w.g.length>=2&&w.g.length<=5&&w.g.every((g,i)=>g!==w.g[i-1])&&w.g.every(g=>ids.has(g))&&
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
  // Offer the sound this learner mixes up with g, then one often confused with it.
  const rival=(g,from=p.sounds)=>{
    const ok=from.filter(h=>different(g,h)), mixed=app.state?.confusions||{};
    const own=ok.filter(h=>mixed[g.id+'>'+h.id]).sort((a,b)=>mixed[g.id+'>'+b.id]-mixed[g.id+'>'+a.id])[0];
    if(own&&rng.chance(.6))return own;
    const near=(Q.GPC_LURES[g.id]||[]).map(id=>ok.find(h=>h.id===id)).filter(Boolean).slice(0,2);
    return near.length&&rng.chance(.75)?rng.pick(near):rng.pick(ok);
  };
  const pair=g=>rng.shuffle([g,rival(g)]);
  if(id==='pond'){
    const a=p.banks.find(g=>g.id===target&&p.banks.some(h=>different(g,h)))||rng.pick(p.banks.filter(g=>p.banks.some(h=>different(g,h))));
    const gates=rng.shuffle([a,rival(a,p.banks)]);
    const flock=gates.flatMap(g=>rng.sample(g.bank.filter(([w])=>w!=='zoo'&&w!=='jam'&&app.audio.manifest['b:'+w]),2)
      .map(([w,pic])=>({audio:'b:'+w,pic,g,choices:gates})));
    return rng.shuffle(flock);
  }
  const due=new Set(app.state?.gameReview||[]);        // missed in a game before
  const queue=rng.shuffle(id==='race'?p.words:p.sounds)
    .sort((a,b)=>Number(due.has(M.keys.gpc(b.id)))-Number(due.has(M.keys.gpc(a.id))));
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

/** Sounds missed in a game come back in the next warm-up. They never lower a score:
 *  a slow tap or a late jump is not proof that a child does not know a sound. */
export function noteGame(state,rounds){
  const missed=[...new Set(rounds.filter(q=>q.miss).flatMap(q=>q.missed?.length?q.missed:q.word?q.word.g:[q.g.id]))].map(M.keys.gpc);
  const list=(state.gameReview||[]).filter(id=>!missed.includes(id));
  state.gameReview=[...missed,...list].slice(0,8);
  return missed;
}
/** A new question outside the game, on a missed sound if there was one. */
export function freshCheck(C,id,rounds,missed,unit,rng){
  const played=[...new Set(rounds.flatMap(q=>q.word?q.word.g:[q.g.id]))];
  const g=missed[0]?.slice(4)||rng.pick(played);
  if(!g||!C.gpcs[g])return null;
  if(id==='race'){
    const used=new Set(rounds.map(q=>q.word.id));
    const words=C.wordsAt(unit,{names:false,functionWords:false}).filter(w=>w.g.includes(g)&&!used.has(w.id)&&w.g.length<=4);
    if(words.length)return Q.spellTiles(C,rng.pick(words).id,unit,rng);
  }
  const seen=rounds.map(q=>q.audio?.slice(2));      // the pond has already said these picture words
  return Q.recallFlash(C,g,unit,rng,3,seen.find(w=>[...C.gpcs[g].bank||[]].some(b=>b[0]===w))||null);
}
