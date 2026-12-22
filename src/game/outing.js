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
    // Duck Pond and Hydrangea Dash teach themselves in the first round.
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
      if(this.failed&&app.audio.muted){app.audio.muted=false;app.state.settings.sound=true;}
      if(this.dash)this.dash.replay();
      else if(this.flock)this.flock.replay();
      else if(id==='race')this.listen();
    }});
    this.replay=replay;
    this.ui.push(replay);
    if(id==='hop'){
      const frame=this.river=document.createElement('iframe');
      frame.title='Megane Hop';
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
      const {Scene}=await import('./port.js');
      if(this.dead)return;
      this.port=Scene;
      this.steps=this.rounds.reduce((n,q)=>n+q.strokes.length,0);
      this.length=7*this.steps;
      Scene.Course.setup(this.length/110);
      this.canvas=document.createElement('canvas');
      Scene.init(this.canvas);Scene.resize(1);
      this.boats=[['#397ed7','#194492','青'],['#ec4646','#922828','赤'],['#25b175','#167146','緑']].map(([color,dark,kanji],lane)=>
        Scene.Course.pose({color,dark,kanji,lane,leg:1,a:0,phi:0,v:0,extra:0,stumble:0,nice:0,phase:lane,cyc:0,beat:0,boost:0,streak:0,isPlayer:lane===1,name:['あお','きみ','みどり'][lane]}));
      Scene.setRace({boats:this.boats});
    }
    this.start();
  }
  tapBackground(x,y){
    if(this.guide||this.finished||y<88)return;
    this.dash?.tap(x,y);if(this.flock){this.flock.held=true;this.flock.tap(x,y);}
  }
  pointerMove(x,y){if(!this.finished&&this.flock?.held)this.flock.move(x,y);}
  pointerUp(){if(this.flock)this.flock.held=false;}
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
      const btn=new Btn({x:x-112,y:y-61,w:224,h:122,g,onTap:()=>this.choose(btn),customDraw:(c,u)=>{
        const good=u===this.move?.button||this.miss&&g===this.prompt.g;
        const col=good?'#b5f89d':u.bad?'#ffcab9':'#fffbed';
        c.save();c.translate(0,u.press*7);
        box(c,-40,44,304,27,12,'#743a29');
        box(c,-40,44,304,8,4,'#f2b573');
        box(c,0,7,224,112,42,'#743a29');
        box(c,0,0,224,110,42,'#df894b');
        box(c,8,7,208,95,34,col);
        for(const x of [22,202])box(c,x,49,6,8,3,'#a05e42');
        label(c,g.g,112,47,63,ink,'Andika');c.restore();
        if(good)label(c,'✓',190,26,25,'#168659');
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
    this.ui=[new Btn({x:513,y:362,w:340,h:90,label:this.done?'つづける':'まちに もどる',font:JP,color:'#27b57d',onTap:()=>this.exit()})];
  }
  update(dt){
    this.t+=dt;
    if(this.guide)return this.guide.update();
    if(this.river)return;
    if(this.finished){this.dash?.update(dt);return;}
    if(this.dash)return this.dash.update(dt);
    if(this.flock)return this.flock.update(dt);
    if(!this.port)return;
    for(const b of this.boats){
      const f=this.move?Math.min(1,(this.t-this.move.at)/.7):0;
      const before=b.a;
      if(this.move)b.a=b.start+(b.target-b.start)*(f*f*(3-2*f));
      b.v=(b.a-before)/Math.max(dt,.001);
      b.phase+=dt*(1+b.v*.6);b.boost=b.isPlayer&&b.v>8&&!this.miss?1:0;
      this.port.Course.pose(b);
    }
    this.dt=dt;this.port.update(dt,this.boats[1]);
  }
  draw(c){
    const {id,t,move}=this;
    if(this.guide)return this.guide.draw(c);
    if(this.river)return;
    const own=this.dash||this.flock;
    if(own){
      own.draw(c);
      if(!this.finished){drawUI(c,this.ui);return;}
    }else if(this.port){
      this.port.render(this.dt||1/60);if(view.top){      // carry the sky up to the top edge
        this.sky??=`rgb(${[...this.canvas.getContext('2d').getImageData(3,2,1,1).data].slice(0,3)})`;
        c.fillStyle=this.sky;c.fillRect(0,-view.top,1366,view.top+2);
      }
      c.drawImage(this.canvas,0,0,1366,420);
      const deck=c.createLinearGradient(0,419,0,598);
      deck.addColorStop(0,'#164f56');deck.addColorStop(1,'#092e40');
      c.fillStyle=deck;c.fillRect(0,419,1366,179+view.bottom);
      box(c,0,419,1366,8,0,'#975337');box(c,0,419,1366,3,0,'#ffcd83');
      if(this.current&&!this.finished){
        const slots=this.current.strokes.map(({g},i)=>i<this.step||i===this.step&&move?g.g:'_');
        const width=Math.min(330/slots.length,82);
        slots.forEach((part,i)=>{
          const x=683+(i-(slots.length-1)/2)*width;
          box(c,x-width/2+3,462,width-6,78,16,part==='_'?'#395671':'#fcdb79');
          label(c,part,x,497,part.length>2?24:32,part==='_'?'white':ink,'Andika');
        });
      }
    }else{
      hills(c,t);
    }
    if(this.finished){
      panel(c,375,124,616,366,{r:36});label(c,'やったね！',683,199,51);
      label(c,this.title+'   '+this.score+' / '+this.rounds.length,683,271,34,ink,UIF);
      const rank=this.boats&&1+this.boats.filter(b=>b.a>this.boats[1].a).length;
      label(c,rank?'ゴール！  '+rank+' い':this.dash?'★  '+this.dash.stars:'ヒントなしで できた かず',683,319,21);
    }else{
      const guide={race:'おとを ならべて こごう！'};
      box(c,this.failed?205:412,12,this.failed?954:542,57,26,'#fffcf1');
      if(this.boats){
        box(c,239,412,882,9,4,'#183958');
        for(const b of this.boats){
          const x=239+Math.min(1,b.a/this.length)*882,y=416+(b.lane-1)*10;
          box(c,x-14,y-7,28,14,7,'#fff');box(c,x-12,y-5,24,10,5,b.color);
        }
      }
      label(c,this.failed?'おとが でないよ。「きく」で もういちど':guide[id],633,40,25);
      label(c,(this.index+1)+' / '+this.rounds.length,this.failed?1067:892,41,23,'#217b80',UIF);
    }
    drawUI(c,this.ui);
  }
}
