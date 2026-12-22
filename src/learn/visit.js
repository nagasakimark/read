// One visit = a review, one weak skill, something new, optional play and reading.
// A lesson longer than a visit pauses between activities and carries on next time.
// Pure logic: the game and tools/test_visits.mjs run the same code.
import * as M from './mastery.js';
import {MEET_Q,stepQuestions,weakStep} from './lessonplan.js';
import {makeRng} from './rng.js';

const MIN=60, HOUR=3600e3;
export const VISIT={
  minutes:10,          // starting budget, to be checked with children
  overrun:3,           // stop inside a long activity only after this many extra minutes
  tail:1.5,            // finish the lesson rather than leave less than this over budget
  nextDayHours:18,     // later than this, warm up before carrying on
  staleDays:14         // later than this, begin the lesson again
};
// Seconds per question. Estimates, not measurements of children.
const SECONDS={revisit:16,retrieval:16,weak:22,oldpat:22,minpair:13,blend:17,patterns:18,spell:24,readmatch:14,
  vocab:12,gap:18,reply:20,
  chain:19,pseudo:15,syllchop:17,wordsum:17,affix:24,samediff:12,beats:13,initial:15,syllable:12};
export const PLAY_SECONDS=70;
export function stepSeconds(C,step){
  switch(step.type){
    case 'close': return 0;
    case 'meet': return 25+MEET_Q*15+(C.gpcs[step.gpc]?.type==='single' && !step.reteach?25:0);      // a new letter is traced twice
    case 'heart': return step.words.length*((step.intro?15:0)+34);
    case 'dictation': return 45;
    case 'words': return step.words.length*(6+2*11);
    case 'names': return step.letters.length*(step.intro?13:9)+(step.intro?18:0);
    case 'gap': return step.texts.length*SECONDS.gap;
    case 'reply': return step.talk.length*SECONDS.reply;
    case 'concept': return step.n*15;
    case 'story': {
      const book=C.stories[step.story];
      return 15+book.pages.length*(step.read===4?7:12)*(book.long?1.6:1)+(step.read===1?36:0)+
        (step.read===3?Math.min(3,book.questions?.length||0)*18:0);
    }
    default: return (step.n||0)*(SECONDS[step.type]||16);
  }
}
const seconds=(C,steps)=>steps.reduce((t,s)=>t+stepSeconds(C,s),0);

/** Pause before step i? Only between activities, and never for a short remainder. */
export function pauseBefore(C,steps,i,elapsedMin,budgetMin){
  const spent=elapsedMin*MIN, budget=budgetMin*MIN;
  if(spent<budget/2)return false;
  if(spent+seconds(C,steps.slice(i))<=budget+VISIT.tail*MIN)return false;
  return spent+stepSeconds(C,steps[i])>budget;
}
/** The optional game waits for another day once most of the visit is used. */
export const roomForPlay=(elapsedMin,budgetMin)=>elapsedMin*MIN+PLAY_SECONDS<=budgetMin*MIN*.75;

/** Continue the saved plan. The saved steps are used as they are: a new plan would
 *  differ as soon as one answer changed the learner's evidence. */
export function resumeVisit(C,state,spec,now=Date.now()){
  const mark=state.bookmark;
  if(!mark || mark.lesson!==spec.id)return null;
  let steps;
  try{steps=JSON.parse(mark.plan);}catch{return null;}
  const at=mark.step;
  if(!Array.isArray(steps) || !Number.isInteger(at) || at<=0 || at>=steps.length || steps[at].type==='close')return null;
  const seen=mark.at ?? Math.max(0,...Object.values(state.items).map(i=>i.last||0));
  const away=now-seen;
  if(away>=VISIT.staleDays*24*HOUR || !playable(C,state,steps.slice(at),spec.unit,now))return null;
  if(away>=VISIT.nextDayHours*HOUR && spec.kind!=='oral'){
    const rest=steps.slice(at), extra=[];
    if(!['revisit','retrieval'].includes(rest[0].type))extra.push({type:'retrieval',n:4,keep:true});
    const weak=!rest.some(s=>s.type==='weak') && weakStep(C,state,spec);
    if(weak)extra.push(weak);
    steps.splice(at,0,...extra);
  }
  return {steps,start:at};
}
// The course may have changed since the plan was saved.
function playable(C,state,steps,unit,now){
  try{
    const ctx={used:new Set(),unit,now}, rng=makeRng(1);
    for(const step of steps){
      if(['close','concept'].includes(step.type))continue;
      if(step.type==='story'){if(!C.stories[step.story])return false;continue;}
      if(!stepQuestions(C,state,step,rng,ctx).length && step.type==='weak')return false;
    }
    return true;
  }catch{return false;}
}
/** After stopping inside the same activity on two visits, move past it. Its answers
 *  are kept, the unit gate still applies and the weak skill returns by itself. */
export function noteStop(mark,steps){
  // Remember the activity, not its number: a warm-up may be inserted before it.
  const here=JSON.stringify(steps[mark.step]);
  if(mark.stopped!==here){mark.stopped=here;return;}
  if(!steps[mark.step+1] || steps[mark.step+1].type==='close')return;
  mark.step++;
  delete mark.stopped;
}
