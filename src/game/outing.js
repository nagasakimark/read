import {Btn,drawUI,JP,UIF} from './engine.js';
import {hills,bloom,runner,drawTerrace} from './hills.js';
import {cat} from './cat.js';
import {box,oval,label,duck,river,ink,stops,banks} from './town.js';
import {picText} from './ui.js';
import {makeRun} from '../learn/outings.js';

export class Outing {
  constructor(app,id,p,focus,done){
    Object.assign(this,{app,id,done,t:0,index:0,score:0,step:0,token:0,ui:[],swum:[],travel:0});
    this.rounds=makeRun(app,id,p,focus,done?2:5);
    this.still=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.title=stops.find(s=>s[0]===id)[2];
  }
  async enter(){
    const {app,id}=this;
    this.home=new Btn({x:18,y:14,w:80,h:70,icon:this.done?'fwd':'home',onTap:()=>this.exit()});
    this.ui=[this.home];
    if(id==='race'){
      const {Scene}=await import('./port.js');
      if(this.dead)return;
      this.port=Scene;this.canvas=document.createElement('canvas');
      Scene.init(this.canvas);Scene.resize(1);
      this.boats=[['#397ed7','#194492','青'],['#ec4646','#922828','赤'],['#25b175','#167146','緑']].map(([color,dark,kanji],lane)=>
        Scene.Course.pose({color,dark,kanji,lane,leg:1,a:0,phi:0,v:0,extra:0,stumble:0,nice:0,phase:lane,cyc:0,beat:0,boost:0,streak:0,isPlayer:lane===1,name:['あお','きみ','みどり'][lane]}));
      Scene.setRace({boats:this.boats});
    }
    this.start();
  }
  leave(){this.dead=true;this.token++;this.app.audio.stop();this.done?.();}
  exit(){if(this.done)this.app.eng.pop();else this.app.goHome();}
  get current(){return this.rounds[this.index];}
  get prompt(){return this.current?.strokes?.[this.step]||this.current;}
  start(){
    if(this.index>=this.rounds.length)return this.finish();
    this.miss=false;this.step=0;this.failed=false;this.move=null;
    if(this.id==='pond'){this.selected=null;this.ready=false;this.controls();}
    else {this.controls();this.listen();}
  }
  async listen(){
    if(this.dead||this.move||this.finished||!this.current)return;
    const token=++this.token;this.ready=false;this.failed=false;this.clock=0;
    const status=await this.app.audio.play(this.current.audio);
    if(this.dead||token!==this.token)return;
    this.ready=status==='played';this.failed=!this.ready;
  }
  controls(){
    this.ui=[this.home];
    if(this.id==='trail'&&!this.done&&!this.still){
      const modes=['じっくり','ラン','はやい'];
      this.speed??=0;
      this.ui.push(new Btn({x:1100,y:105,w:232,h:62,font:JP,size:23,label:'はやさ  '+modes[this.speed],onTap:u=>{
        if(this.move)return;
        this.speed=(this.speed+1)%3;
        this.clock=0;u.label='はやさ  '+modes[this.speed];
      }}));
    }
    if(this.id==='pond'){
      this.rounds.forEach((q,j)=>{
        if(q.saved)return;
        const x=338+j*230;
        this.ui.push(new Btn({x:x-87,y:123,w:174,h:169,customDraw:()=>{},onTap:()=>{
          if(this.move||this.finished)return;
          this.selected=j;this.index=j;this.miss=!!q.miss;
          for(const u of this.ui)if(u.g)u.bad=this.miss&&u.g!==q.g;
          this.listen();
        }}));
      });
    }
    this.ui.push(new Btn({x:1220,y:14,w:124,h:69,label:'きく',font:JP,size:25,color:'#388dd9',onTap:()=>{
      if(this.failed&&this.app.audio.muted){
        this.app.audio.muted=false;this.app.state.settings.sound=true;
      }
      if(this.id!=='pond'||this.selected!=null)this.listen();
    }}));
    this.prompt.choices.forEach((g,j,list)=>{
      let x=683+(j-(list.length-1)/2)*335,y=275;
      if(this.id==='trail'){x=922;y= j?418:250;}
      if(this.id==='pond'){x=j?1000:366;y=450;}
      if(this.id==='race'){x=j?965:401;y=509;}
      const btn=new Btn({x:x-112,y:y-61,w:224,h:122,g,onTap:()=>this.choose(btn),customDraw:(c,u)=>{
        const good=u===this.move?.button||this.miss&&g===this.prompt.g;
        const col=good?'#b5f89d':u.bad?'#ffcab9':'#fffbed';
        if(this.id==='hop'){
          oval(c,112,91,134,51,'#ffffff66');
          oval(c,112,77,127,59,'#526980');
          oval(c,112,58+u.press*4,126,60,good||u.bad?col:'#ebe6d2');
        }else{
          box(c,0,10,224,118,38,this.id==='pond'?'#875934':'#435673');
          box(c,0,5*u.press,224,114,38,col);
        }
        label(c,g.g,112,49,67,ink,'Andika');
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
      const token=++this.token;
      await app.audio.play(['gpc:'+button.g.id,'gpc:'+g.id]);
      if(!this.dead&&this.token===token)this.listen();
      return;
    }
    this.move={at:this.t,button};app.audio.sfx('good');
    const last=q.strokes&&this.step===q.strokes.length-1;
    const keys=['gpc:'+g.id];if(last)keys.push(q.audio);
    await Promise.all([app.audio.play(keys),app.eng.wait(this.still?180:700)]);
    if(this.dead)return;
    this.move=null;
    if(q.strokes&&!last){this.step++;this.controls();this.ready=true;return;}
    if(!this.miss)this.score++;
    else if(this.id!=='pond'&&!q.review&&this.rounds.length<7){
      const again={...q,review:true,miss:false};
      if(q.strokes)again.strokes=q.strokes.map(s=>({...s,choices:app.rng.shuffle(s.choices)}));
      else again.choices=app.rng.shuffle(q.choices);
      this.rounds.push(again);
    }
    if(this.id==='pond'){
      q.saved=true;this.swum.push(button.x+112);
      this.index=this.rounds.findIndex(r=>!r.saved);
      if(this.index<0)return this.finish();
    }else this.index++;
    this.start();
  }
  finish(){
    this.finished=true;this.ready=false;this.move=null;
    const {app,id}=this,town=app.state.town??={};
    town[id]=(town[id]||0)+1;
    const games=app.state.games??={},old=games[id]||{};
    games[id]={plays:town[id],best:Math.max(old.best||0,this.score),last:this.score,total:this.rounds.length};
    app.save(true);app.audio.sfx('win');
    this.ui=[new Btn({x:513,y:362,w:340,h:90,label:this.done?'つづける':'まちに もどる',font:JP,color:'#27b57d',onTap:()=>this.exit()})];
  }
  update(dt){
    this.t+=dt;
    if(this.move)this.travel+=dt*290;
    if(this.speed&&this.ready&&!document.hidden){
      this.clock+=dt/(this.speed===1?6:3.5);
      this.travel+=dt*110*this.speed;
      if(this.clock>=1){
        // Coasting in free run is a navigation choice only. No mastery evidence.
        this.clock=0;
        const routes=this.ui.filter(u=>u.g);
        if(routes[1].bad)this.listen();
        else this.choose(routes[1]);
      }
    }
    if(!this.port)return;
    for(const b of this.boats){
      b.v=this.move?(b.isPlayer?(this.miss?4:9):5.5):0;
      b.a+=dt*b.v;b.phase+=dt*(b.v||1);b.boost=b.v>7?1:0;
      this.port.Course.pose(b);
    }
    this.port.update(dt,this.boats[1]);
  }
  draw(c){
    const {id,t,move}=this, time=this.still?0:t;
    const f=move?Math.min(1,(t-move.at)/.65):0;
    const x=move?move.button.x+112:683;
    const arc=this.still?0:Math.sin(f*Math.PI);
    if(this.port){
      this.port.render(1/60);c.drawImage(this.canvas,0,0,1366,420);
      box(c,0,419,1366,179,0,ink);
      if(this.current&&!this.finished){
        const slots=this.current.strokes.map(({g},i)=>i<this.step||i===this.step&&move?g.g:'_');
        label(c,slots.join(' '),683,501,41,'white','Andika');
      }
    }else{
      hills(c,time,this.still?0:this.travel);
      if(id==='trail'){
        drawTerrace(735,1366);
        bloom(530,300,52,time,1);
        if(this.speed)box(c,218,95,930*(1-this.clock),12,6,"#197f76");
        runner(240+450*f,480-(move?.button.y<300?162*f:0)-110*arc,time,!!move);
        for(let j=0;j<this.index;j++)bloom(90+j*79,530,31,time,j);
      }else{
        river(c,time,id==='pond'?183:210);
        banks(c,time,id==='pond',this.still?0:this.travel);
        if(id==='hop'){
          oval(c,683,526,141,35,'#486782');oval(c,683,510,139,30,'#e6dfc4');
          cat(c,683+(x-683)*f,507-283*f-80*arc,1.4,time,!!move);
          for(let j=0;j<this.index;j++)duck(c,119+j*75,488,.94,time);
        }else{
          this.rounds.forEach((q,j)=>{
            if(q.saved)return;
            const selected=this.selected===j, k=selected?f:0, a=338+j*230;
            if(!k){
              oval(c,a,174,65,55,selected?'#fff284':'white');
              picText(c,q.pic,a,173,66);
            }
            duck(c,a+(x-a)*k,266+126*k,1.38,time);
          });
          this.swum.forEach((a,j)=>duck(c,a+70*(j%2)-30,554,.8,time));
        }
      }
    }
    if(this.finished){
      box(c,375,124,616,366,40,'#fffbed');label(c,'やったね！',683,199,51);
      label(c,this.title+'   '+this.score+' / '+this.rounds.length,683,271,34,ink,UIF);
      label(c,'ヒントなしで できた かず',683,319,21);
    }else{
      const guide={hop:this.current?.edge?this.current.edge+'の おとは？':'きこえた おとに ジャンプ！',trail:'はなの おとを きいて みちを えらぼう',pond:'あひるを おして はじめの おとの もんへ',race:'おとを ならべて こごう！'};
      box(c,205,12,954,77,31,'#fffcf1');
      label(c,this.failed?'おとが でないよ。「きく」で もういちど':guide[id],633,50,28);
      label(c,(id==='pond'?this.swum.length+1:this.index+1)+' / '+this.rounds.length,1067,49,26,'#217b80',UIF);
    }
    drawUI(c,this.ui);
  }
}
