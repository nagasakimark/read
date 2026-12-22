import {pose} from './paint.js';
import {hills,drawStar} from './hills.js';
import {box,oval,label,ink} from './town.js';
import {Btn,JP} from './engine.js';

const X=292, clamp=x=>Math.max(0,Math.min(1,x));
const floor=x=>472+19*Math.sin(x*.005)+23*Math.sin(x*.0022);
const rise=d=>175*clamp((d+180)/200)*clamp((1090-d)/350);
const speeds=[320,470,640];
// Seconds to decide once the sound has been heard, before the paths divide.
export const THINK=[2.9,2.0,1.5];

function path(c,a,b,height,colors){
  const points=new Path2D();
  for(let x=a;x<=b;x+=6)points.lineTo(x,height(x));
  c.lineCap='round';c.lineJoin='round';
  for(const [w,y,col] of [[54,24,'#253e52'],[46,24,colors[0]],[23,12,colors[1]],[6,4,colors[2]]]){
    c.save();c.translate(0,y);c.lineWidth=w;c.strokeStyle=col;c.stroke(points);c.restore();
  }
}
function pennant(c,x,y,g,upper,bright){
  c.save();c.translate(x,y);
  const col=bright?'#43ac61':upper?'#da5236':'#156986';
  box(c,-6,-8,12,94,6,'#654138');
  c.fillStyle=col;c.strokeStyle='#263b51';c.lineWidth=5;
  c.beginPath();c.roundRect(-86,-42,172,84,22);c.fill();c.stroke();
  box(c,-78,-35,96,70,18,'#fff9de');
  label(c,g.g,-30,-6,g.g.length>2?35:48,ink,'Andika');
  c.translate(49,1);if(upper)c.rotate(-.8);
  c.lineWidth=9;c.lineCap='round';c.strokeStyle='white';c.beginPath();c.moveTo(-16,0);c.lineTo(16,0);c.moveTo(2,-14);c.lineTo(16,0);c.lineTo(2,14);c.stroke();c.restore();
}

// One world coordinate drives the ground, signs, takeoff, landing and pickups.
// A cue must finish before the player can coast through a fork.
export class Dash {
  constructor(host){
    this.h=host;this.x=0;this.speed=host.still?0:this.startSpeed(host);this.v=0;this.stars=0;
    this.next();
    const modes=['ゆっくり','ふつう','はやい'];
    host.ui.push(new Btn({x:102,y:14,w:163,h:64,font:JP,size:22,color:'#287891',label:modes[this.speed],onTap:u=>{
      this.speed=(this.speed+1)%3;u.label=modes[this.speed];
      if(host.app.state)(host.app.state.dash??={}).speed=this.speed;
    }}));
    this.key=e=>{
      if(e.repeat||!['Space','ArrowUp','Enter'].includes(e.code)||host.finished)return;
      e.preventDefault();if(e.code==='Enter')this.replay();else this.jump();
    };
    this.hide=()=>{if(document.hidden&&!host.finished)this.paused=true;};
    addEventListener('keydown',this.key);document.addEventListener('visibilitychange',this.hide);
  }
  // Slow the first time and after a hard run. A learner's own choice is kept.
  startSpeed(host){
    const st=host.app.state||{}, chosen=st.dash?.speed, last=st.games?.trail;
    if(chosen!=null)return chosen;
    return last&&last.last>=last.total*.8?1:0;
  }
  dispose(){removeEventListener('keydown',this.key);document.removeEventListener('visibilitychange',this.hide);}
  next(){
    this.fork=this.x+1140;this.lift=null;this.route=null;this.h.ready=false;
    this.sung=false;this.gems=0;this.ok=false;this.held=false;
  }
  replay(){
    if(this.route!==null)return;
    this.paused=false;this.sung=true;
    this.h.listen();
  }
  jump(){
    if(this.paused){this.paused=false;return;}
    if(this.route!==null)return;
    if(!this.sung){this.held=true;return;}
    if(!this.h.ready){this.held=true;return;}
    this.lift=Math.max(this.x,this.fork-355);this.commit(0);this.h.app.audio.sfx('pop');
  }
  commit(route){
    const h=this.h,q=h.current;
    this.route=route;this.ok=q.choices[route]===q.g;
    if(this.ok){h.score++;h.app.audio.sfx('good');}
    else{
      q.miss=true;
      h.app.audio.sfx('bad');h.app.audio.play(q.audio);
      if(!q.review&&h.rounds.length<(h.done?3:10))h.rounds.push({...q,review:true,choices:h.app.rng.shuffle(q.choices)});
    }
  }
  update(dt){
    const h=this.h;if(this.paused||document.hidden)return;
    const distance=this.fork-this.x;
    if(distance<1040&&!this.sung)this.replay();
    if(this.held&&h.ready&&this.route===null)this.jump();
    const waiting=this.route===null&&!h.ready;
    const target=speeds[this.speed]*(this.ok&&distance<0?1.18:1);
    this.v+=(target-this.v)*(1-Math.exp(-dt*7));
    const limit=waiting?Math.max(this.x,this.fork-speeds[this.speed]*THINK[this.speed]):Infinity;
    this.x=Math.min(this.x+this.v*dt,limit);
    const d=this.x-this.fork;
    if(d>=0&&this.route===null&&h.ready)this.commit(1);
    if(this.ok&&this.gems<5&&d>=130+this.gems*118){
      this.gems++;this.stars++;h.app.audio.sfx('gem');
    }
    if(d>1170){
      if(h.index+1===h.rounds.length){this.dispose();h.finish();return;}
      h.index++;this.next();
    }
  }
  draw(c){
    const h=this.h,t=h.t,w=this.x,d=w-this.fork,origin=X-d;
    hills(c,t,h.still?0:w);
    const at=x=>floor(w+x-X);
    const top=x=>at(x)-rise(x-origin);
    for(let x=origin+112;x<origin+850;x+=212){
      box(c,x-10,top(x),20,at(x)-top(x),6,'#763d36');
      box(c,x-6,top(x),7,at(x)-top(x),3,'#ee9564');
    }
    path(c,-35,1410,at,['#32705c','#78cc65','#d9f99c']);
    path(c,origin-175,origin+1090,top,['#9d4430','#ed754a','#ffda7b']);
    if(this.route===0&&d<0){
      for(let i=0;i<3;i++)drawStar(X+50+i*25,at(X)-134-i*14,9,t*4+i);
    }
    const q=h.current,correct=q.choices[0]===q.g;
    const sx=origin+46;
    if(d<200){
      pennant(c,sx,top(sx)-84,q.choices[0],true,this.route!==null&&correct);
      pennant(c,sx,at(sx)-82,q.choices[1],false,this.route!==null&&!correct);
    }
    if(d>0||this.route!==null&&d>-280)for(let j=this.gems;j<5;j++){
      const x=origin+130+j*118;
      drawStar(x,(correct?top:at)(x)-46,20,t*3+j,.98);
    }
    const flower=origin-940;
    if(flower>-100)pose(c,'friends',2,0,flower,at(flower)-135,95);
    let y=at(X),air=false,vy=0;
    if(this.lift!==null&&w>=this.lift){
      const duration=Math.min(405,this.fork+128-this.lift);
      const k=clamp((w-this.lift)/Math.max(100,duration));
      const height=Math.max(rise(d),175*clamp((1090-d)/350));
      y-=height*k+102*Math.sin(Math.PI*k);air=k<1;vy=k-.5;
    }
    oval(c,X,at(X)-(this.route===0?rise(d):0),43,8,'#17263348');
    if(!h.still)for(let i=0;i<9;i++){
      const a=(w*.004+i/9)%1;
      oval(c,X-36-a*148,y-8-25*Math.sin(i*5)-12*a,22*a,2.4,'#fffce8aa');
    }
    const frame=air?(vy<.26?6:7):Math.floor(w/35)%6;
    pose(c,'run',4,frame,X-12,y-43,157);
    box(c,308,15,712,60,30,'#153751ef');
    const msg=this.paused?'タップで つづける':h.failed?'「きく」で もういちど':this.route===null?'上は タップ！　下は そのまま':this.ok?'いいね！':'もういちど きこう';
    label(c,msg,658,44,25,'white');
    box(c,1037,14,158,62,28,'#fff9df');drawStar(1069,45,20,0);label(c,this.stars,1131,44,30);
    box(c,328,82,674,8,4,'#16375255');box(c,328,82,674*(h.index+clamp((d+1140)/2310))/h.rounds.length,8,4,'#ffbe3d');
  }
}
