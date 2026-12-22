import {Btn,JP,drawUI} from './engine.js';
import {drawMonster} from './monster.js';
import {pose} from './paint.js';
import {box,label,ink,duck,stops} from './town.js';
import {picText,title} from './ui.js';
import {panel} from './sprites.js';
import {hills} from './hills.js';
import {makeRun} from '../learn/outings.js';

// A separate sample never changes the round, score, or review queue.
export class GameGuide {
  constructor(host){
    const {app,id,source}=host;
    this.host=host;
    this.id=id;
    const sample=makeRun(app,id,source,null,2);
    const first=host.rounds[0];
    this.q=sample.find(q=>q.audio!==first.audio)||sample[0];
    this.stroke=0;
    this.target=this.q.strokes?.[0]||this.q;
    this.choices=this.target.choices;
    this.phase=id==='pond'?'duck':'listen';
    this.version=0;
    this.buttons();
    if(this.phase==='listen')this.listen();
  }
  buttons(){
    const h=this.host;
    const launch=new Btn({x:990,y:482,w:302,h:84,font:JP,size:27,color:'#21885d',
      label:this.phase==='done'?'あそぶ！':'スキップ',onTap:()=>h.launch()});
    h.ui=[h.home,launch];
    if(this.phase==='done'){
      h.ui.push(new Btn({x:605,y:482,w:317,h:84,font:JP,size:25,color:'#267bb0',label:'もういちど',onTap:()=>{
        this.stroke=0;
        this.target=this.q.strokes?.[0]||this.q;
        this.choices=this.target.choices;
        this.low=false;this.wrong=false;
        this.phase=this.id==='pond'?'duck':'listen';
        this.buttons();
        if(this.phase==='listen')this.listen();
      }}));
      return;
    }
    if(this.phase==='duck'){
      h.ui.push(new Btn({x:720,y:250,w:220,h:180,customDraw:()=>{},onTap:()=>this.listen()}));
      return;
    }
    h.ui.push(new Btn({x:380,y:482,w:200,h:84,font:JP,size:26,color:'#267bb0',label:'きく',onTap:()=>this.listen()}));
    if(this.id!=='trail')this.choices.forEach((g,i)=>h.ui.push(new Btn({
      x:515+340*i,y:this.id==='race'?199:235,w:255,h:160,g,customDraw:()=>{},onTap:()=>this.pick(g)
    })));
  }
  async listen(){
    const {app}=this.host;
    const version=++this.version;
    if(this.phase==='failed'){app.audio.muted=false;app.audio.unlock();}
    this.phase='listen';this.buttons();
    const other=this.choices.find(g=>g!==this.target.g);
    const clip=this.id==='race'?[this.q.audio,'gpc:'+this.target.g.id]:
      this.low?'gpc:'+other.id:this.q.audio;
    const status=await app.audio.play(clip);
    if(this.host.dead||this.host.guide!==this||version!==this.version)return;
    this.phase=status==='played'?'try':'failed';
    this.start=this.host.t;
  }
  pick(g){
    if(this.phase!=='try')return;
    if(this.low){this.start=this.host.t;this.wrong=true;return;}
    if(g!==this.target.g){this.wrong=true;this.host.app.audio.sfx('bad');return;}
    this.wrong=false;this.host.app.audio.sfx('good');
    if(this.q.strokes?.[this.stroke+1]){
      this.target=this.q.strokes[++this.stroke];
      this.choices=this.target.choices;
      this.listen();
      return;
    }
    this.phase=this.id==='trail'?'jump':'done';
    this.start=this.host.t;
    this.buttons();
  }
  update(){
    const elapsed=this.host.t-this.start;
    if(this.phase==='jump'&&elapsed>1.1){this.low=true;this.listen();}
    else if(this.low && this.phase==='try' && elapsed>2.6){
      this.host.app.audio.sfx('good');
      this.phase='done';this.buttons();
    }
  }
  draw(c){
    const {id,phase,host:h,target,choices}=this;
    const t=h.still?0:h.t;
    hills(c,t);
    panel(c,339,40,976,412,{r:36});
    label(c,stops.find(s=>s[0]===id)[1]+'　れんしゅう',826,89,31,'#17677a');
    drawMonster(c,173,340,254,{t,mood:phase==='done'?'happy':'idle',action:phase==='listen'?'speak':'point'});
    const tips={hop:'きこえた おとの いしを タップ！',pond:'はじめの おとと おなじ いけを タップ！',
      race:this.stroke?'つぎの おとを えらんで こごう！':'さいしょの おとの オールを タップ！',trail:'うえの おとだよ。タップして ジャンプ！'};
    const msg=phase==='duck'?'あひるを タップして ことばを きこう！':
      phase==='listen'?'よく きいてね':phase==='failed'?'おとが でないよ。「きく」で もういちど':
      phase==='done'?(id==='trail'?'したの おとなら タップしないで すすもう！':'できたね！ つぎは ひとりで やってみよう！'):
      this.low?(this.wrong?'ジャンプしないで まってみよう！':'しただよ。タップしないで まとう！'):this.wrong?'みどりの ほうを タップしてね！':tips[id];
    label(c,msg,826,160,32);
    if(phase==='duck'){
      box(c,720,250,220,180,54,'#bcf1eb');duck(c,830,355,1.45,t);
    }else if(id==='trail'){
      const progress=phase==='done'?1:this.low?(phase==='try'?Math.min(1,(h.t-this.start)/2.6):0):phase==='jump'?Math.min(1,(h.t-this.start)/.9):0;
      const k=h.still?Math.round(progress):progress;
      for(let i=0;i<2;i++){
        box(c,800,223+i*106,360,87,35,i===(this.low?1:0)?'#b6edb8':'#e5edf3');
        label(c,(i?choices.find(g=>g!==target.g):target.g).g,1040,264+i*106,53,ink,'Andika');
      }
      pose(c,'run',4,Math.floor(t*7)%4,630+260*k,this.low?355:355-112*k-48*Math.sin(k*Math.PI),140);
    }else{
      c.save();
      if(id==='race')c.translate(0,-36);
      choices.forEach((g,i)=>{
        const x=515+340*i,good=g===target.g;
        if(id==='race'){
          box(c,x-35,291,325,28,12,'#80472d');
          box(c,x-35,293,325,9,4,'#e4a86e');
        }
        box(c,x,235,255,158,id==='pond'?78:36,good?'#209567':'#94aabb');
        box(c,x+6,240,243,141,id==='pond'?70:32,good?'#c8f5b9':'#edf2f5');
        label(c,g.g,x+128,304,68,ink,'Andika');
      });
      c.restore();
      if(id==='race')this.q.strokes.forEach(({g},i)=>{
        const x=825+(i-(this.q.strokes.length-1)/2)*88;
        const filled=i<this.stroke||phase==='done';
        box(c,x-40,369,80,64,15,filled?'#ffe199':'#e0edf4');
        label(c,filled?g.g:'_',x,398,g.g.length>2?24:32,ink,'Andika');
      });
      if(id==='pond')picText(c,this.q.pic,812,312,68);
    }
    title(c,h.done?'レッスンに もどる':'まちに もどる',212,50,20);
    drawUI(c,h.ui);
  }
}
