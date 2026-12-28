import {pose} from './paint.js';
import {drawLake} from './port.js';
import {GameGuide} from './gameguide.js';
import {Dash} from './dash.js';
import {Flock} from './flock.js';
import {hills} from './hills.js';
import {panel} from './sprites.js';
import {box,label,ink,stops} from './town.js';
import {Btn,drawUI,JP,UIF,view} from './engine.js';
import {makeRun,noteGame} from '../learn/outings.js';

export class Outing {
  constructor(app,id,p,focus,done){
    Object.assign(this,{app,id,done,t:0,index:0,score:0,step:0,token:0,ui:[]});
    this.source=p;this.rounds=makeRun(app,id,p,focus,done?2:id==='hop'?10:id==='trail'?8:5);
    this.still=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.title=stops.find(s=>s[0]===id)[2];
  }
  async enter(){
    const {app,id}=this;
    this.home=new Btn({x:18,y:14,w:80,h:70,icon:this.done?'fwd':'home',onTap:()=>this.exit()});
    // Duck Pond and Blossom Dash teach themselves in the first round.
    if(['hop','race'].includes(id)&&(this.showGuide||!app.state.gameGuides?.[id])){
      this.guide=new GameGuide(this);
      return;
    }
    return this.launch();
  }
  async launch(){
    if(this.dead||this.launched)return;
    this.launched=true;
    const {app,id}=this;
    if(this.guide){
      app.audio.stop();
      if(!app.state.gameGuides?.[id]){
        (app.state.gameGuides??={})[id]=true;
        app.save(true);
      }
      this.guide=null;
    }
    this.ui=[this.home];
    const replay=new Btn({x:1220,y:14,w:124,h:66,label:'きく',font:JP,size:24,color:'#388dd9',onTap:()=>{
      if(this.failed)app.audio.unlock();
      if(this.failed&&app.audio.muted){app.audio.muted=false;app.state.settings.sound=true;}
      if(this.dash)this.dash.replay();
      else if(this.flock)this.flock.replay();
      else if(id==='race')this.listen();
    }});
    this.replay=replay;
    this.ui.push(replay);
    if(id==='hop'){
      const frame=this.river=document.createElement('iframe');
      frame.title=this.title;
      frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;background:#173350';
      frame.src='./games/hop/index.html';
      document.body.appendChild(frame);
      return;
    }
    if(id==='pond'){this.flock=new Flock(this);return;}
    if(id==='trail'){this.dash=new Dash(this);return;}
    if(id==='race'){
      const review=app.state.rowingReview||[];
      if(!this.done&&review.length){
        const word=this.source.words.find(w=>review.includes(w.id));
        if(word)this.rounds=makeRun(app,id,this.source,word.id,5);
      }
      this.length=7*this.rounds.reduce((n,q)=>n+q.strokes.length,0);
      this.boats=['#197bd9','#db3d43','#079567'].map((color,lane)=>({
        color,lane,a:0,isPlayer:lane===1,name:['あお','きみ','みどり'][lane]
      }));
    }
    this.start();
  }
  tapBackground(x,y){
    if(this.guide||this.finished||y<88)return;
    this.dash?.tap(x,y);if(this.flock){this.flock.held=true;this.flock.tap(x,y);}
  }
  pointerMove(x,y){if(!this.finished&&this.flock?.held)this.flock.move(x,y);}
  pointerUp(){this.flock?.release();}
  closeRiver(){this.river?.remove();this.river=null;}
  leave(){this.dead=true;this.closeRiver();this.dash?.dispose();this.flock?.dispose();this.token++;this.app.audio.stop();this.done?.();}
  exit(){if(this.dead)return;if(this.done)this.app.eng.pop();else this.app.goHome();}
  get current(){return this.rounds[this.index];}
  get prompt(){return this.current?.strokes?.[this.step]||this.current;}
  start(){
    if(this.index>=this.rounds.length)return this.finish();
    this.miss=false;this.step=0;this.failed=false;this.move=null;
    this.controls();this.listen();
  }
  async listen(){
    if(this.dead||this.move||this.finished||!this.current)return;
    const token=++this.token;this.ready=false;this.failed=false;
    const status=await this.app.audio.play(this.current.audio);
    if(this.dead||token!==this.token)return;
    this.ready=status==='played';this.failed=!this.ready;
  }
  controls(){
    this.ui=[this.home,this.replay];
    this.prompt.choices.forEach((g,j)=>{
      const x=j?1048:318,y=509;
      const btn=new Btn({x:x-152,y:y-61,w:304,h:122,g,onTap:()=>this.choose(btn),customDraw:(c,u)=>{
        const good=u===this.move?.button||this.miss&&g===this.prompt.g;
        const col=good?'#b5f89d':u.bad?'#ffcab9':'#fffbed';
        c.save();c.translate(40,u.press*7);
        box(c,-40,44,304,27,12,'#743a29');
        box(c,-40,44,304,8,4,'#f2b573');
        box(c,0,7,224,112,42,'#743a29');
        box(c,0,0,224,110,42,'#df894b');
        box(c,8,7,208,95,34,col);
        for(const x of [22,202])box(c,x,49,6,8,3,'#a05e42');
        label(c,g.g,112,49,63,ink,'Andika');
        if(good)label(c,'✓',190,26,25,'#168659');
        c.restore();
      }});
      this.ui.push(btn);
    });
  }
  async choose(button){
    if(!this.ready||this.move||this.dead||this.finished||button.bad)return;
    this.ready=false;
    const q=this.current, {g}=this.prompt, app=this.app;
    if(button.g!==g){
      this.miss=q.miss=button.bad=true;app.audio.sfx('bad');
      (q.missed??=[]).push(g.id);
      if(button.g.id){const k=g.id+'>'+button.g.id;(app.state.confusions??={})[k]=(app.state.confusions[k]||0)+1;}
      const token=++this.token;
      await app.audio.play(['gpc:'+button.g.id,'gpc:'+g.id]);
      if(!this.dead&&this.token===token)this.listen();
      return;
    }
    this.move={at:this.t,button};
    for(const b of this.boats){
      b.start=b.a;
      b.target=b.a+(b.isPlayer?7:b.lane===0?6.1:6.5)+(this.miss&&!b.isPlayer?2.6:0);
    }
    app.audio.sfx('good');
    const last=q.strokes&&this.step===q.strokes.length-1;
    const keys=['gpc:'+g.id];if(last)keys.push(q.audio);
    await Promise.all([app.audio.play(keys),app.eng.wait(750)]);
    if(this.dead)return;
    for(const b of this.boats)b.a=b.target;
    this.move=null;
    if(q.strokes&&!last){this.step++;this.miss=false;this.controls();this.ready=true;return;}
    if(!q.miss){
      this.score++;
      if(app.state.rowingReview)app.state.rowingReview=app.state.rowingReview.filter(w=>w!==q.word.id);
    }
    else {
      // Leave the finish line fixed. Missed words seed the next race.
      const review=app.state.rowingReview??=[];
      if(!review.includes(q.word.id))review.push(q.word.id);
      if(review.length>12)review.shift();
    }
    this.index++;
    this.start();
  }
  finish(){
    if(this.dead||this.finished)return;
    this.finished=true;this.ready=false;this.move=null;
    const {app,id}=this,town=app.state.town??={};
    town[id]=(town[id]||0)+1;
    this.missed=noteGame(app.state,this.rounds);
    const games=app.state.games??={},old=games[id]||{};
    games[id]={plays:town[id],best:Math.max(old.best||0,this.score),last:this.score,total:this.rounds.length};
    app.save(true);app.audio.sfx('win');
    this.ui=[new Btn({x:513,y:362,w:340,h:90,label:this.done?'つづける':'ホームに もどる',font:JP,color:'#27b57d',onTap:()=>this.exit()})];
    if(!this.done)this.ui.push(new Btn({x:558,y:467,w:250,h:67,label:'もういちど',font:JP,size:24,color:'#226788',
      onTap:()=>app.eng.go(new Outing(app,id,this.source))}));
  }
  update(dt){
    this.t+=dt;
    if(this.guide)return this.guide.update();
    if(this.river)return;
    if(this.finished){this.dash?.update(dt);return;}
    if(this.dash)return this.dash.update(dt);
    if(this.flock)return this.flock.update(dt);
    if(this.move){
      const k=Math.min(1,(this.t-this.move.at)/.7);
      for(const b of this.boats)b.a=b.start+(b.target-b.start)*k*k*(3-2*k);
    }
  }
  draw(c){
    const {t}=this;
    if(this.guide)return this.guide.draw(c);
    if(this.river)return;
    const own=this.dash||this.flock;
    if(own){
      own.draw(c);
      if(!this.finished){drawUI(c,this.ui);return;}
    }else if(this.boats){
      drawLake(c,this);
    }else hills(c,t);
    if(this.finished){
      box(c,0,-view.top,1366,598+view.top+view.bottom,0,'rgba(8,54,65,.46)');
      panel(c,335,63,696,this.done?420:492,{r:46});
      pose(c,'guide',3,2,470,212,213);
      label(c,'やったね！',788,127,42);
      label(c,this.title,788,188,28,'#126956',UIF);
      label(c,this.score+' / '+this.rounds.length,788,249,53,ink,UIF);
      const rank=this.boats&&1+this.boats.filter(b=>b.a>this.boats[1].a).length;
      const detail=rank?'ゴール！  '+rank+' い':this.dash?'あつめた ほし  '+this.dash.stars:'ヒントなしで できた かず';
      label(c,detail,683,321,23,'#35616a');
    }
    drawUI(c,this.ui);
  }
}
