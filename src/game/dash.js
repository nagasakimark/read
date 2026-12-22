// あじさいダッシュ. A fast run on slopes, loops and bridges. At the end of each stretch a ramp throws the cat into the sky,
// time slows down, and the learner taps the lantern with the sound the flower sang. Right: the fast route. Wrong: the muddy one.
// Nothing is ever chosen for the learner: the cat glides until a lantern is tapped.
import {label} from './town.js';
import {Btn,JP,view} from './engine.js';
import {INK,TAU,clamp,lerp,near,ell,shape,round,mikan,ribbon,lantern,duckling} from './inkart.js';
import {section,at,drawTrack,backdrop,starShape} from './dashtrack.js';

export const SPEED=[560,800,1040];
const GRAVITY=2500, MODES=['ゆっくり','ふつう','はやい'];
export const spots=n=>n===2?[[905,214],[905,452]]:[[770,212],[1050,330],[770,452]];

export class Dash{
  constructor(host){
    this.h=host;const st=host.app.state||{};
    this.speed=host.still?0:st.dash?.speed??1;
    this.t=0;this.stars=0;this.combo=0;this.fx=[];this.ghost=[];this.shake=0;this.slow=1;this.look=0;this.run=0;this.rope=[];
    this.order=host.app.rng?.shuffle?.([0,1,2,3,4])||[0,1,2,3,4];
    this.sec=section('start',0,0,0,{still:host.still});this.old=[];
    this.s=40;this.v=SPEED[this.speed]*.7;this.mode='run';this.pos=at(this.sec,this.s);this.base=0;
    this.cam={x:this.pos.x+150,y:-60,z:1};this.picked=null;this.heard=false;
    host.ui.push(new Btn({x:102,y:14,w:150,h:64,font:JP,size:22,color:'#287891',label:MODES[this.speed],onTap:u=>{
      this.speed=(this.speed+1)%3;u.label=MODES[this.speed];if(host.app.state){(host.app.state.dash??={}).speed=this.speed;host.app.save?.();}}}));
    this.key=e=>{
      if(e.repeat||host.finished||!['Space','ArrowUp','ArrowDown','ArrowRight','Enter','Digit1','Digit2','Digit3'].includes(e.code))return;
      e.preventDefault();if(e.code==='Enter')return this.replay();
      if(this.mode==='glide'){const n=host.current.choices.length,i=n===2?{ArrowUp:0,ArrowDown:1,Digit1:0,Digit2:1}[e.code]:{ArrowUp:0,ArrowRight:1,ArrowDown:2,Digit1:0,Digit2:1,Digit3:2}[e.code];if(i!=null)this.choose(i);}
      else if(e.code==='Space'||e.code==='ArrowUp')this.jump();
    };
    this.hide=()=>{if(document.hidden&&!host.finished)this.paused=true;};
    addEventListener('keydown',this.key);document.addEventListener('visibilitychange',this.hide);
  }
  dispose(){removeEventListener('keydown',this.key);document.removeEventListener('visibilitychange',this.hide);}
  get top(){return SPEED[this.speed];}
  replay(){this.paused=false;if((this.mode==='glide'||this.sung)&&this.picked===null){this.wait=0;this.sung=true;this.h.listen();}}
  tap(x,y){
    if(this.paused){this.paused=false;return;}
    if(this.mode==='glide'){
      const i=spots(this.h.current.choices.length).findIndex(([a,b])=>Math.hypot(a-x,b-y)<112);if(i>=0)this.choose(i);return;
    }
    this.jump();
  }
  jump(){
    if(this.paused){this.paused=false;return;}
    if(this.mode==='air'&&this.jumps<2){this.jumps++;this.vy=-760;this.h.app.audio.sfx('pop');this.puff(this.pos.x,this.pos.y,6);return;}
    if(this.mode!=='run'||this.pos.k==='loop'||this.pos.k==='gap')return;
    // Loops and gaps carry the cat by themselves. A jump just before one would only miss it.
    const soon=at(this.sec,this.s+this.v*.75);if(soon.k==='loop'||soon.k==='gap'||this.s+this.v*.7>this.sec.len)return;
    this.mode='air';this.jumps=1;this.vx=Math.max(this.v*Math.cos(this.pos.a),300);this.vy=Math.min(0,this.v*Math.sin(this.pos.a)*.5)-880;this.h.app.audio.sfx('pop');this.puff(this.pos.x,this.pos.y,5);
  }
  choose(i){
    const h=this.h,q=h.current,g=q.choices[i];
    if(this.mode!=='glide'||!this.heard||this.picked!==null||!g)return;
    this.picked=i;this.ok=g===q.g;h.ready=false;h.token++;
    const [x,y]=spots(q.choices.length)[i],to=this.toWorld(x,y);
    this.mode='dash';this.go={t:0,x:this.pos.x,y:this.pos.y,tx:to.x,ty:to.y+30,label:g.g};
    h.app.audio.sfx('whoosh');
  }
  hit(){
    const h=this.h,q=h.current,g=this.go;
    if(this.ok){h.score++;this.combo++;h.app.audio.sfx('good');h.app.audio.sfx('boost');h.app.audio.play([q.audio]);}
    else{
      q.miss=true;this.combo=0;const wrong=q.choices[this.picked];h.app.audio.sfx('bad');h.app.audio.play(wrong.id?['gpc:'+wrong.id,q.audio]:[q.audio]);
      if(wrong.id&&h.app.state){const k=q.g.id+'>'+wrong.id;(h.app.state.confusions??={})[k]=(h.app.state.confusions[k]||0)+1;}
      if(!q.review&&h.rounds.length<(h.done?3:10))h.rounds.push({...q,miss:false,review:true,choices:h.app.rng.shuffle(q.choices)});
    }
    const last=h.index+1>=h.rounds.length;
    this.old=[...this.old.slice(-1),this.sec];
    this.sec=section(this.ok?'good':'slow',g.tx+(this.ok?560:430),g.ty+(this.ok?120:430),this.ok?this.order[this.run++%5]:h.index+50,{last,still:h.still});
    this.base=this.sec.p[0].y;const land=at(this.sec,90);
    this.mode='leap';this.leap={t:0,d:this.ok?.68:.95,x:g.tx,y:g.ty,tx:land.x,ty:land.y,lift:this.ok?230:60,s:90};this.stop=.06;this.shake=1;
    for(let i=0;i<30;i++){const a=i*TAU/30,v=180+(i*67%260);this.fx.push({kind:this.ok?'bit':'smoke',x:g.tx,y:g.ty-30,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,life:this.ok?.8:.7,hue:i%5});}
    if(this.ok)this.fx.push({kind:'wave',x:g.tx,y:g.ty-30,t:0,life:.5});
    this.word={text:this.ok?['すごい！','ナイス！','さいこう！'][h.index%3]:'あれれ？',t:0,ok:this.ok};
  }
  puff(x,y,n){for(let i=0;i<n;i++)this.fx.push({kind:'smoke',x,y:y-4,vx:-60-Math.random()*160,vy:-20-Math.random()*70,t:0,life:.35+Math.random()*.25});}
  update(real){
    const h=this.h;if(this.paused||document.hidden)return;
    if(h.ready)this.heard=this.sung;
    this.t+=real;if((this.stop=(this.stop||0)-real)>0)return;
    const dt=real*this.slow;this.slow=near(this.slow,1,5,real);
    if(this.word&&(this.word.t+=real)>1.3)this.word=null;
    this['step_'+this.mode](dt,real);
    if(this.mode!=='glide'&&this.mode!=='dash')this.collect();
    // camera: look ahead of the cat, further when it is fast
    const p=this.pos,v=this.vis=near(this.vis??0,this.mode==='glide'?.35:this.v/this.top,4,real),still=h.still;
    const glide=this.mode==='glide'||this.mode==='dash',z=still?.94:glide?1:clamp(1.02-.17*v,.74,1);
    this.cam.z=near(this.cam.z,z,2.6,real);
    const loop=this.pos.k==='loop'&&this.sec.loops.find(l=>this.s>=l.s0-DSAFE&&this.s<=l.s1+DSAFE), tx=loop?loop.x+90:p.x+(glide?250:170+90*Math.min(1.6,v)),ty=loop?loop.y+40:p.y-(glide?0:66)+(this.mode==='run'?Math.sin(p.a)*150:0);
    this.cam.x=near(this.cam.x,tx,loop?5:9,real);this.cam.y=near(this.cam.y,ty,loop?5:7.5,real);
    // never let a big drop leave the picture behind
    this.cam.x=clamp(this.cam.x,p.x-40,p.x+430);this.cam.y=clamp(this.cam.y,p.y-250,p.y+170);
    this.alt=near(this.alt??0,this.base-this.cam.y,1.6,real);this.shake=Math.max(0,this.shake-real*2.6);
    this.look=near(this.look,Math.min(2,Math.floor(h.index/3)),.8,real);
    this.fx=this.fx.filter(f=>(f.t+=real)<f.life);
    if(this.mode==='run'&&v>1.12&&!still){this.ghost.unshift({...p,phase:this.phase});this.ghost.length=Math.min(this.ghost.length,14);}else this.ghost.length=Math.max(0,this.ghost.length-1);
    this.scarf(real);
  }
  /** What pulls on the cat while it runs: its own legs, the slope, pads, mud and stumbles. */
  pull(dt){
    const slow=this.sec.kind==='slow',want=this.top*(slow?.62:1)*(this.trip>0?.4:1);
    this.trip=Math.max(0,(this.trip||0)-dt);this.boost=Math.max(0,(this.boost||0)-dt);
    this.v+=(want*(this.boost?1.75:1)-this.v)*(1-Math.exp(-dt*(this.boost?5:1.5)));
    this.v+=Math.sin(this.pos.a)*(this.pos.k==='loop'?500:1150)*dt;
    this.v=clamp(this.v,this.top*(this.trip>0?.3:this.pos.k==='loop'?.95:slow?.4:.72),this.top*2);
  }
  scarf(dt){
    const p=this.pos,a=this.angle||0,nx=p.x+Math.cos(a)*20+Math.sin(a)*56,ny=p.y+Math.sin(a)*20-Math.cos(a)*56+(this.pose==='ball'?8:0),R=this.rope;
    if(!R.length)for(let i=0;i<12;i++)R.push({x:nx-i*13,y:ny});
    R[0]={x:nx,y:ny};
    // it streams back and up, over the tail
    const ux=-Math.cos(a)+Math.sin(a)*.42,uy=-Math.sin(a)-Math.cos(a)*.42,flap=Math.sin(this.t*19)*.2;
    for(let i=1;i<12;i++){const o=R[i-1],q=R[i],w=Math.sin(this.t*17-i*.85)*170;q.x+=(ux*520-uy*w)*dt;q.y+=(uy*520+ux*w)*dt;const dx=q.x-o.x,dy=q.y-o.y,l=Math.hypot(dx,dy)||1;q.x=o.x+dx/l*13;q.y=o.y+dy/l*13;}
  }
  collect(){
    const p=this.pos,cx=p.x+Math.sin(p.a)*34,cy=p.y-Math.cos(p.a)*34;
    for(const o of this.sec.items){
      if(o.type==='star'){if(!o.got&&Math.hypot(o.x-cx,o.y-cy)<62){o.got=true;this.stars++;this.fx.push({kind:'spark',x:o.x,y:o.y,t:0,life:.35});if(this.t-(this.rang||0)>.09){this.rang=this.t;this.h.app.audio.sfx('gem');}}continue;}
      if(o.done||this.s<o.s-18)continue;
      // The flower sings to a cat in the air too, and the goal waits for the landing. The rest can be jumped over.
      if(o.type!=='flower'&&this.mode!=='run')continue;
      if(this.s>o.s+80&&!['flower','goal'].includes(o.type)){o.done=true;continue;}
      if(o.type==='pad'){o.done=true;this.boost=.95;this.v=Math.max(this.v,this.top*1.5);this.shake=.5;this.h.app.audio.sfx('boost');this.puff(p.x,p.y,8);}
      else if(o.type==='hurdle'){o.done=o.hit=true;this.trip=.6;this.v*=.5;this.shake=.7;this.h.app.audio.sfx('land');this.puff(p.x,p.y,6);}
      else if(o.type==='flower'){o.done=o.sung=true;if(!this.sung){this.sung=true;this.wait=0;this.h.listen();}}
      else if(o.type==='puddle'){o.done=true;this.puff(p.x,p.y,5);}
      else if(o.type==='goal'){o.done=true;this.mode='goal';this.g=0;this.h.app.audio.sfx('win');}
    }
  }
  land(hard){this.mode='run';this.pos=at(this.sec,this.s);this.squash=1;if(hard)this.shake=Math.max(this.shake,.55);this.puff(this.pos.x,this.pos.y,hard?10:4);this.h.app.audio.sfx('land');}
  launch(){
    if(!this.sung){this.sung=true;this.wait=0;this.h.listen();}
    this.mode='glide';this.up={t:0,y:this.pos.y,vy:-this.v*.62};this.slow=.55;this.h.app.audio.sfx('whoosh');this.puff(this.pos.x,this.pos.y,12);
  }
  // ---- one method for each state
  step_run(dt){
    this.pull(dt);const was=this.pos.k;this.s+=this.v*dt;
    if(this.s>=this.sec.len){this.s=this.sec.len;this.pos=at(this.sec,this.s-1);return this.launch();}
    this.pos=at(this.sec,this.s);this.phase=(this.phase||0)+dt*(9+this.v*.021);
    if(was!=='gap'&&this.pos.k==='gap')this.h.app.audio.sfx('whoosh');else if(was==='gap'&&this.pos.k!=='gap')this.land(true);
    this.squash=Math.max(0,(this.squash||0)-dt*5);
    if(this.v>this.top*1.05&&Math.random()<dt*30&&this.pos.k!=='gap')this.fx.push({kind:'smoke',x:this.pos.x-20,y:this.pos.y-5,vx:-90,vy:-30-Math.random()*50,t:0,life:.4});
  }
  step_air(dt){
    const p=this.pos;p.x+=this.vx*dt;p.y+=this.vy*dt;this.vy+=GRAVITY*dt;this.phase=(this.phase||0)+dt*17;p.a=0;p.k='air';this.v=near(this.v,this.top,.8,dt);
    const P=this.sec.p;let i=Math.floor(this.s/8);while(i<P.length-1&&(P[i].x<p.x||P[i].k==='loop'))i++;this.s=i*8;
    if(i>=P.length-2){this.v=Math.max(this.v,this.top*.8);this.pos.y=Math.min(p.y,P.at(-1).y);return this.launch();}
    if(this.vy>0&&p.y>=P[i].y){this.v=Math.max(this.v,this.vx);this.land(this.vy>900);}
  }
  step_glide(dt,real){
    const h=this.h,p=this.pos,u=this.up;u.t+=real;
    this.vx=near(this.vx??this.v,260,2.4,real);if(u.t<.05)this.vx=this.v*.8;p.x+=this.vx*real;
    u.vy=near(u.vy,0,2.6,real);u.y+=u.vy*real;u.y=near(u.y,this.sec.p.at(-1).y-250,1.1,real);p.y=u.y+Math.sin(u.t*2.2)*13;p.a=0;p.k='glide';this.v=this.vx;this.phase+=real*3;
    if(this.heard&&h.ready&&(this.wait=(this.wait||0)+real)>4.5){this.wait=0;h.listen();}
  }
  step_dash(dt,real){const g=this.go;g.t+=real/.2;const k=Math.min(1,g.t),e=k*k;this.pos={x:lerp(g.x,g.tx,e),y:lerp(g.y,g.ty,e),a:0,k:'dash'};this.phase+=real*30;if(k===1)this.hit();}
  step_leap(dt,real){
    const l=this.leap;l.t+=real/l.d;const k=Math.min(1,l.t);this.pos={x:lerp(l.x,l.tx,k),y:lerp(l.y,l.ty,k)-l.lift*4*k*(1-k),a:0,k:'air'};this.phase+=real*(this.ok?19:9);
    this.v=(l.tx-l.x)/l.d;
    if(k===1){this.s=l.s;this.v=this.top*(this.ok?1.45:.5);if(this.h.index+1<this.h.rounds.length)this.h.index++;else this.over=true;this.picked=null;this.sung=this.heard=false;this.h.ready=false;this.land(true);}
  }
  step_goal(dt,real){
    this.g+=real;this.v=near(this.v,0,2.7,real);this.s=Math.min(this.sec.len-20,this.s+this.v*real);this.pos=at(this.sec,this.s);this.phase+=real*this.v*.02;
    if(!this.h.still&&Math.floor(this.g*3.4)!==Math.floor((this.g-real)*3.4)&&this.g<4){const x=this.pos.x+(Math.random()-.3)*900,y=this.pos.y-320-Math.random()*200,hue=Math.random()*5|0;for(let i=0;i<22;i++){const a=i*TAU/22,v=230;this.fx.push({kind:'bit',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,life:1.1,hue:(hue+i%2)%5});}}
    if(this.g>2.3&&!this.ended){this.ended=true;this.dispose();this.h.finish();}
  }
  toWorld(x,y){const {x:X,y:Y,z}=this.cam;return {x:(x-470)/z+X,y:(y-335)/z+Y};}
  // ---------------------------------------------------------------- drawing
  get pose(){return this.mode==='air'||this.mode==='dash'||this.mode==='leap'&&this.ok||this.pos.k==='gap'?'ball':this.mode==='leap'||this.trip>.15?'oops':this.mode==='glide'?'glide':this.mode==='goal'&&this.v<60?'sit':'run';}
  draw(c){
    const h=this.h,t=h.still?0:this.t,{x,y,z}=this.cam;
    backdrop(c,x,this.alt||0,this.t,this.look,view.top,view.bottom);
    c.save();if(this.shake&&!h.still)c.translate(Math.sin(this.t*71)*7*this.shake,Math.cos(this.t*83)*8*this.shake);
    c.translate(470,335);c.scale(z,z);c.translate(-x,-y);
    const l=x-470/z-20,r=x+896/z+20,all=[...this.old,this.sec];
    for(const s of all)drawTrack(c,s,l,r,t,'back');for(const s of all)drawTrack(c,s,l,r,t,'line');
    if(this.look>.05){c.fillStyle=`rgba(28,22,86,${.17*this.look})`;c.fillRect(l-50,y-900,r-l+100,1900);}
    const last=this.sec.goal&&this.sec.items.find(o=>o.type==='goal');if(last)for(let i=0;i<6;i++)duckling(c,last.x+430+i*74,last.y-6,.8,{phase:t*9+i,joy:true,flip:true,state:'walk'});
    this.effects(c,0);
    if(!h.still)for(const [w,col] of [[52,'255,168,72'],[26,'255,238,170']]){c.lineCap='round';this.ghost.forEach((g,i)=>{const o=i?this.ghost[i-1]:this.pos,X=Math.sin(g.a)*32,Y=-Math.cos(g.a)*32;c.strokeStyle=`rgba(${col},${.5*(1-i/this.ghost.length)})`;c.lineWidth=w*(1-i/this.ghost.length*.8);c.beginPath();c.moveTo(o.x+Math.sin(o.a)*32,o.y-Math.cos(o.a)*32);c.lineTo(g.x+X,g.y+Y);c.stroke();});}
    if(this.mode==='glide'||this.mode==='dash'){c.fillStyle='rgba(20,30,70,.16)';c.fillRect(l-50,y-900,r-l+100,1900);}
    const p=this.pos,pose=this.pose;this.angle=pose==='run'||pose==='sit'||this.pos.k==='gap'?p.a:pose==='oops'&&this.mode==='leap'?this.phase*.6:0;
    if(this.mode==='air'){const q=this.sec.p[Math.min(this.sec.p.length-1,Math.floor(this.s/8))];ell(c,p.x,q.y,34*clamp(1-(q.y-p.y)/500),6,'rgba(20,30,50,.3)');}
    if(this.mode==='dash'){const g=this.go;c.strokeStyle='rgba(255,255,255,.75)';c.lineCap='round';for(let i=0;i<4;i++){c.lineWidth=12-i*2;c.beginPath();c.moveTo(lerp(g.x,p.x,.25*i/3),lerp(g.y,p.y,.25*i/3)-50+i*14);c.lineTo(p.x,p.y-34+(i-1.5)*9);c.stroke();}}
    if(pose!=='sit')ribbon(c,this.rope);
    c.save();c.translate(p.x,p.y);const q=(this.squash||0)*.2;c.rotate(this.angle);c.scale(1+q,1-q);mikan(c,0,0,1.2,{pose,phase:this.phase||0,t});c.restore();
    for(const s of all)drawTrack(c,s,l,r,t,'front');
    this.effects(c,1);c.restore();
    if(!h.still&&(this.v>this.top*1.18&&this.mode==='run'||this.mode==='dash')){c.lineCap='round';for(let i=0;i<13;i++){const k=(this.t*(2.6+i%4*.5)+i*.37)%1,Y=100+(i*97)%470;c.strokeStyle=`rgba(255,255,255,${.6*Math.sin(k*Math.PI)})`;c.lineWidth=2+i%3*1.5;const X=1500-k*1900,L=150+i%5*50;c.beginPath();c.moveTo(X,Y);c.lineTo(X+L,Y);c.stroke();}}
    if(this.mode==='glide'||this.mode==='dash')this.lanterns(c,t);
    this.hud(c);
  }
  effects(c,front){
    for(const f of this.fx){
      const k=f.t/f.life,x=f.x+(f.vx||0)*f.t,y=f.y+(f.vy||0)*f.t;
      if((f.kind==='smoke')===!!front)continue;
      if(f.kind==='smoke')ell(c,x,y,8+k*17,7+k*14,`rgba(255,252,240,${.8*(1-k)})`);
      else if(f.kind==='bit'){c.save();c.globalAlpha=Math.min(1,2.5*(1-k));ell(c,x,y+160*f.t*f.t,9*(1-k*.6),9*(1-k*.6),['#ffd23f','#ff7a59','#7be0ad','#6ec6ff','#ff8fd0'][f.hue],2.5);c.restore();}
      else if(f.kind==='wave'){c.strokeStyle=`rgba(255,240,170,${1-k})`;c.lineWidth=18*(1-k);c.beginPath();c.arc(x,y,40+k*230,0,TAU);c.stroke();}
      else if(f.kind==='spark'){c.strokeStyle=`rgba(255,244,170,${1-k})`;c.lineWidth=5;c.lineCap='round';c.beginPath();for(let i=0;i<6;i++){const a=i*TAU/6;c.moveTo(x+Math.cos(a)*(12+k*18),y+Math.sin(a)*(12+k*18));c.lineTo(x+Math.cos(a)*(18+k*34),y+Math.sin(a)*(18+k*34));}c.stroke();}
    }
  }
  lanterns(c,t){
    const h=this.h,q=h.current,list=spots(q.choices.length),k=this.mode==='dash'?1:clamp((this.up.t-.1)/.45),e=1-(1-k)**3;
    list.forEach(([x,y],i)=>{
      const off=(1-e)*700,mine=this.picked===i;if(this.mode==='dash'&&!mine)c.globalAlpha=1-Math.min(1,this.go.t);
      const wait=!this.heard,r=80+(wait||h.still?0:Math.sin(t*4+i*1.6)*4);
      lantern(c,x+off,y+(h.still?0:Math.sin(t*2+i*2)*7),r,q.choices[i].g,{t,hue:i%2,sway:h.still?0:Math.sin(t*1.8+i)*.07});c.globalAlpha=1;
    });
  }
  hud(c){
    const h=this.h,y=14;round(c,264,y,696,62,31,'#fffaf0',4);
    const glide=this.mode==='glide';
    const msg=this.paused?'タップで つづける':h.failed&&(glide||this.sung)?'「きく」で もういちど':glide?(this.heard?'きこえた おとの ちょうちんを タップ！':'よく きいてね…'):this.mode==='goal'?'ゴール！':this.sec.kind==='slow'&&this.mode==='run'?'どろんこ みち… つぎは がんばろう！':h.index===0&&this.sec.kind==='start'?'タップで ジャンプ！':'はしれ はしれ！';
    label(c,msg,612,y+33,26,'#1f3f4a');
    round(c,980,y,146,62,31,'#fffaf0',4);starShape(c,1014,y+31,17,0);label(c,this.stars,1072,y+33,30,'#1f3f4a');
    const n=h.rounds.length,done=(h.index+(this.over?1:0)+(this.mode==='run'||this.mode==='air'?clamp(this.s/this.sec.len)*.9:this.mode==='goal'?1:.95))/(n+1),Y=y+80;
    round(c,300,Y-5,620,11,5,'rgba(255,250,240,.75)',3);round(c,300,Y-5,Math.max(11,620*clamp(done)),11,5,'#ffb52e',3);ell(c,300+620*clamp(done),Y,12,12,'#f59a45',3.4);
    if(this.word){const w=this.word,k=clamp(w.t/.18),s=(1.35-.35*k)*(w.t>1?1-(w.t-1)*2:1);c.save();c.translate(700,175);c.rotate(-.06);c.scale(s,s);c.font='900 78px "Zen Maru Gothic", sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=18;c.strokeStyle=INK;c.strokeText(w.text,0,0);c.lineWidth=8;c.strokeStyle='#fff';c.strokeText(w.text,0,0);c.fillStyle=w.ok?'#ff7a2e':'#5b86c9';c.fillText(w.text,0,0);c.restore();}
  }
}
const DSAFE=60;
