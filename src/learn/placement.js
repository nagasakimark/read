// Finding a starting unit. Pictures alone can be matched from vocabulary or luck,
// so the highest band read with pictures is confirmed by reading made-up words
// and spelling, which need the letter sounds themselves.
import * as Q from './questions.js';

export const LEVELS=[3,6,10,14,18,22,24,27,31];
const inBand=(w,i)=>w.u<=LEVELS[i] && w.u>(LEVELS[i-1]??0);

/** Up to four questions without pictures from one band. Three right confirm it, so
 *  one slip or weak spelling alone does not lower a reader. */
export function confirmBand(C,i,rng,used=new Set()){
  const unit=LEVELS[i];
  const silly=rng.shuffle(C.sillyAt(unit).filter(w=>inBand(w,i) && !used.has(w.id)));
  const real=rng.shuffle(C.wordsAt(unit,{names:false,functionWords:false})
    .filter(w=>inBand(w,i) && !used.has(w.id) && w.id!=='cat' && w.g.length<=5));
  const say=make=>{const q=make();if(q){q.prompt.pic='';used.add(q.word);}return q;};
  const next=(list,make)=>{while(list.length){const w=list.pop(),q=say(()=>make(C,w.id,unit,rng));if(q)return q;}return null;};
  const read=()=>next(silly,Q.pseudoWord)||next(real,Q.blendChoose);
  return [read(),next(real,Q.spellTiles),read(),read()].filter(Boolean);
}
/** After a failed confirmation look lower, in growing steps, so it ends quickly. */
export const lowerBand=(i,tries)=>i-2**(tries-1);
