import {view} from './engine.js';
import {pose} from './paint.js';
import {box,oval,label,duck,ink} from './town.js';
import {drawMonster} from './monster.js';
import {picText} from './ui.js';

const gates=[347,1019],Y=235;
const distance=(a,x,y)=>Math.hypot(a.x-x,a.y-y);
function glide(b,x,y,dt,v){
  const d=distance(b,x,y),f=d?Math.min(1,v*dt/d):0;
  b.x+=(x-b.x)*f;b.y+=(y-b.y)*f;
}
function lake(c,x,y,t){
  c.save();c.translate(x,y);
  for(const [dy,fill] of [[13,'#6f9845'],[5,'#f3e1a3'],[0,'#28889b'],[-6,'#48bccc']]){
    c.beginPath();
    for(let i=0;i<85;i++){
      const a=i*Math.PI/42,r=1+.06*Math.sin(4*a)+.05*Math.cos(5*a);
      c.lineTo(195*Math.cos(a)*r,78*Math.sin(a)*r+dy);
    }
    c.fillStyle=fill;c.fill();
  }
  for(let j=0;j<9;j++)oval(c,Math.cos(j*7)*137,Math.sin(j*7)*47,10+Math.sin(t*3+j)*7,2,'#bcfffbb0');
  for(const side of [-1,1])for(let i=0;i<4;i++){
    const x=side*(163+i*13),y=32-i*11;
    box(c,x,y-39,5,48,2,'#327448');box(c,x-2,y-48,9,22,4,'#935838');
  }
  for(let j=0;j<3;j++)oval(c,-119+j*20,30+j*7,22,9,'#598d45');
  oval(c,-109,24,13,6,'#fff5e3');oval(c,-109,20,7,8,'#ff8cb6');
  c.restore();
}
export class Flock {
  constructor(h){
    this.h=h;this.cat={x:680,y:547};this.target=null;this.saved=0;this.pick=null;this.line=[];
    this.group=h.rounds.map((q,i)=>({q,x:238+i*296,y:411+27*Math.sin(i*3.5),i}));
  }
  select(b){
    const h=this.h;
    if(this.journey||b.q.saved)return;
    if(this.line.includes(b)){
      this.line=this.line.filter(d=>d!==b);
      this.pick=this.line.at(-1);
      if(!this.pick){h.token++;h.app.audio.stop();h.ready=false;h.failed=false;return;}
    }else{
      if(this.pick&&!h.ready&&!h.failed)return;
      if(h.failed)this.line=this.line.filter(d=>d!==this.pick);
      this.line.push(b);this.pick=b;
    }
    this.target=null;h.index=this.pick.i;h.listen();
  }
  // Say the pond it tried, then the word and the sound it starts with.
  async explain(b){
    const h=this.h;
    if(!b.wrong){h.listen();return;}
    this.why=b;h.ready=false;h.failed=false;
    const token=++h.token;
    await h.app.audio.play(['gpc:'+b.wrong.id,b.q.audio,'gpc:'+b.q.g.id]);
    b.wrong=null;
    if(h.dead||token!==h.token)return;
    h.listen();
  }
  tap(x,y){
    const h=this.h;
    if(this.journey)return;
    const b=this.group.find(b=>!b.q.saved&&distance(b,x,y+38)<85);
    if(b){this.select(b);return;}
    const gate=gates.findIndex(cx=>((x-cx)/211)**2+((y-Y)/105)**2<1);
    if(gate>=0){
      if(!this.pick||!h.ready)return;
      this.journey=true;h.ready=false;
      this.line.forEach((bird,i)=>{
        bird.gate=gate;bird.moving=true;bird.wait=i*.13;
        bird.goal={x:gates[gate]+(i-(this.line.length-1)/2)*58,y:Y+22};
      });
      this.target={x:gates[gate],y:Y+109};return;
    }
    if(y>285)this.target={x,y:Math.min(555,y)};
  }
  update(dt){
    const h=this.h;
    if(!this.target)return;
    glide(this.cat,this.target.x,this.target.y,dt,560);
    if(!this.journey){
      this.line.forEach((bird,i)=>{
        const leader=i===0?this.cat:this.line[i-1];
        const d=distance(bird,leader.x,leader.y);
        if(d>115)glide(bird,leader.x,leader.y,dt,Math.min(540,(d-110)*6));
      });
      return;
    }
    for(const b of this.line){
      if(!b.moving||(b.wait-=dt)>0)continue;
      glide(b,b.goal.x,b.goal.y,dt,495);
      if(distance(b,b.goal.x,b.goal.y)>2)continue;
      if(b.returning){b.moving=false;b.returning=false;continue;}
      if(b.q.choices[b.gate]!==b.q.g){
        b.q.miss=true;b.returning=true;b.wrong=b.q.choices[b.gate];h.app.audio.sfx('bad');
        b.goal={x:238+b.i*296,y:427};
      }else{
        b.q.saved=true;b.moving=false;if(!b.q.miss)h.score++;
        h.app.audio.sfx('good');this.saved++;
      }
    }
    if(this.line.some(b=>b.moving))return;
    this.journey=false;
    this.line=this.line.filter(d=>!d.q.saved);this.pick=this.line.at(-1);
    this.target=this.pick?null:{x:683,y:545};
    if(this.pick){h.index=this.pick.i;this.explain(this.pick);}
    if(this.saved===this.group.length)h.finish();
  }
  draw(c){
    const h=this.h,t=h.still?0:h.t;
    const grass=c.createLinearGradient(0,0,0,598);
    grass.addColorStop(0,'#9ecb79');grass.addColorStop(.55,'#e0eea7');grass.addColorStop(1,'#aed780');
    c.fillStyle=grass;c.fillRect(0,-view.top,1366,598+view.top+view.bottom);
    for(const side of [0,1366])for(let i=0;i<5;i++)
      pose(c,'friends',2,0,side+(side?-1:1)*i*42,580+view.bottom+18*Math.sin(i),95);
    const choices=h.rounds[0].choices;
    for(let j=0;j<2;j++){
      const x=gates[j];lake(c,x,Y,t);box(c,x-71,Y-113,142,103,38,"#81472c");
      const hint=this.pick?.q.miss&&this.pick.q.g===choices[j];
      box(c,x-67,Y-110,134,94,35,hint?'#ffdc59':'#fffae4');
      label(c,choices[j].g,x,Y-62,59,ink,'Andika');
      for(const b of this.group.filter(b=>b.q.saved&&b.gate===j))
        duck(c,x+Math.sin(b.i*2+t*.6)*100,Y+36+10*Math.sin(t+b.i),.85,t);
    }
    for(const b of this.group){
      if(b.q.saved)continue;
      if(this.line.includes(b)){
        oval(c,b.x,b.y+9,66,17,'#fffaad');oval(c,b.x,b.y+8,54,12,'#dfc748');
      }
      const dy=b.moving?Math.abs(Math.sin(t*18))*9:4*Math.sin(t*2+b.i);
      oval(c,b.x,b.y+10,48,8,'#21493644');
      pose(c,'ducks',4,b.moving?Math.floor(t*10)%4:0,b.x,b.y-dy-12,92,b.x>683);
      if(!b.moving){
        oval(c,b.x,b.y-98,43,42,this.line.includes(b)?'#fff0a1':'#fffff8');
        picText(c,b.q.pic,b.x,b.y-98,58);
      }
    }
    drawMonster(c,this.cat.x,this.cat.y-32,123,{t,mood:this.saved?'happy':'idle'});
    box(c,212,13,942,66,33,'#173e45ed');
    const last=this.why&&!this.why.q.saved&&this.line.includes(this.why)?this.why.q.g.g:null;
    const guide=h.failed?'「きく」で もういちど':!this.pick?'あひるを タップして ことばを きこう':this.line.some(b=>b.returning)?'はじめの おとを よく きいてね':last?'はじめの おとは 「'+last+'」。'+last+' の いけへ！':'なかまを えらんで おなじ おとの いけへ！';
    label(c,guide,620,46,27,'white');label(c,this.saved+' / '+this.group.length,1054,46,23,'#fff1ae');
  }
}
