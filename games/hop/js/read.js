// The standalone scenes, map, rivals, camera, wardrobe and river are Hop's.
// In a Read outing only the prompts, row count and completion callback change.
let serial=0;
async function readPrompt(slow){
 const q=G.q, id=++serial;
 G.accept=false;hostRun.ready=false;
 const result=await parent.__app.audio.play(q.clip,{rate:slow ? .74 : 1});
 if(id!==serial||G.q!==q||G.paused||G.finished)return;
 G.accept=result==='played';
 hostRun.ready=G.accept;hostRun.failed=!G.accept;
 if(G.accept)setChip(q);
 else $('#chip').textContent='「きく」で もういちど';
}
function completeRead(){
 if(hostRun.dead||hostRun.finished)return;
 save.fish+=G.firstTry;persist();
 hostRun.score=G.firstTry;
 // Sounds missed on the river return in the next warm-up.
 for(const q of hostRun.rounds)if(G.missed.includes(q.audio.slice(q.audio.indexOf(':')+1)))q.miss=true;
 hostRun.closeRiver();
 hostRun.finish();
}
function openOriginal(){
 if(hostRun.done)return hostRun.exit();
 ++serial;parent.__app.audio.stop();guided=false;
 ROWS=10;$('#rowMax').textContent=ROWS;
 goTitle();
}
if(guided){
 const app=parent.__app;
 save.sfx=!app.audio.effectsOff;
 const readRows=hostRun.rounds.map(q=>({
   type:q.edge?(q.edge==='はじめ'?'first':'last'):'sound',
   clip:q.audio,letter:true,say:q.audio.slice(q.audio.indexOf(':')+1),
   ans:q.g.g,opts:q.choices.map(g=>g.g)
 }));
 ROWS=readRows.length;$('#rowMax').textContent=ROWS;
 const visit=app.state.town?.hop||0;
 const L=LEVELS[visit%LEVELS.length];
 startLevel({...L,readRows,dest:visit?L.dest:'mega',theme:['morning','sunset','night'][visit%3]});
 window.focus();
}else $('#readExit').hidden=true;
