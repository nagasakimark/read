// あひるの いけ. The ducks have escaped. Hear a sound, get behind the flock and drive it into the pond with that letter.
// The cat runs to the finger. Ducks keep together and run from the cat, as real ones do.
import {view} from './engine.js';
import {label} from './town.js';
import {INK,TAU,clamp,near,seeded,sheet,ell,shape,round,mikan,duckling,bush,tree,stoneLamp,hydrangea} from './inkart.js';

const W=1366, WALL=132, BOTTOM=566;
// Where the ponds lie in each field, and where the flock starts.
const FIELDS={
  2:[[[318,318],[1048,318]],[[300,430],[1056,300]],[[330,300],[1050,432]],[[640,298],[1100,430]],[[270,430],[740,298]]],
  3:[[[236,372],[683,298],[1130,372]],[[236,306],[683,402],[1130,306]]]
};
const FEAR=178;      // a duck runs when the cat is this near
const RX=172, RY=82;
/** How far inside a pond a point is: below 1 is in the water. */
export const depth=(p,x,y)=>Math.hypot((x-p.x)/RX,(y-p.y)/RY);
const len=(x,y)=>Math.hypot(x,y)||1e-6;

export class Flock{
  constructor(h){
    this.h=h;this.t=0;this.cam=0;this.fx=[];this.field=0;this.demo=0;
    this.cat={x:683,y:520,vx:0,vy:0,phase:0,flip:false};
    this.keys=new Set();
    this.key=e=>{const k={ArrowLeft:'l',ArrowRight:'r',ArrowUp:'u',ArrowDown:'d'}[e.code];if(!k)return;e.preventDefault();this.keys[e.type==='keydown'?'add':'delete'](k);};
    addEventListener('keydown',this.key);addEventListener('keyup',this.key);
    this.open();
  }
  dispose(){removeEventListener('keydown',this.key);removeEventListener('keyup',this.key);}
  /** Lay out the field for this round. */
  layout(i){
    const q=this.h.rounds[i];if(!q)return null;
    const list=FIELDS[q.choices.length], spots=list[(i*3+(q.choices.length===3?0:i>>1))%list.length];
    return {i,ponds:spots.map(([x,y],k)=>({x,y,g:q.choices[k],shake:0,shut:0,seed:i*7+k*3+1}))};
  }
  open(){
    const h=this.h, i=h.index;
    this.now=this.next||this.layout(i);this.next=this.layout(i+1);
    const n=[3,4,5,5,6][Math.min(4,i)], r=h.app.rng?.next?()=>h.app.rng.next():Math.random;
    const clear=(x,y)=>this.now.ponds.every(p=>depth(p,x,y)>2);
    let cx=683,cy=470;for(let k=0;k<60;k++){const x=300+r()*766,y=330+r()*180;if(clear(x,y)&&len(x-this.cat.x,y-this.cat.y)>230){cx=x;cy=y;break;}}
    this.ducks=Array.from({length:n},(_,k)=>({x:cx+Math.cos(k*2.4)*(18+13*k),y:cy+Math.sin(k*2.4)*(14+9*k),vx:0,vy:0,phase:r()*6,flip:r()<.5,state:'walk',size:.86+.12*((k*5)%4)/3,peck:r()*4,seed:k,away:null,swim:null}));
    this.aim=null;this.heard=false;this.wrong=0;this.saved=0;this.won=0;this.quiet=0;this.said=0;this.long=0;
    h.listen();
  }
  aimAt(x,y){
    // A finger on the water means the nearest bank.
    for(const p of this.now?.ponds||[]){const e=depth(p,x,y-4);if(e<1.45){const k=1.45/Math.max(e,.05);x=p.x+(x-p.x)*k;y=p.y+(y-p.y)*k;}}
    this.aim={x:clamp(x,46,W-46),y:clamp(y,WALL+22,BOTTOM+view.bottom*.6)};
  }
  tap(x,y){if(!this.pan)this.aimAt(x,y);}
  move(x,y){if(this.aim||this.held)this.aimAt(x,y);}
  replay(){if(!this.pan&&!this.won){this.quiet=0;this.h.listen();}}
  update(dt){
    const h=this.h;this.t+=dt;
    this.fx=this.fx.filter(f=>(f.t+=dt)<f.life);
    for(const p of [...this.now.ponds,...(this.next?.ponds||[])]){p.shake=Math.max(0,p.shake-dt*1.6);}
    if(h.ready)this.heard=true;
    if(this.pan)return this.panning(dt);
    this.runCat(dt);
    for(const d of this.ducks)this.runDuck(d,dt);
    if(this.won){if((this.won+=dt)>1.75)this.leave();return;}
    // Say the sound again when nothing has happened for a while.
    this.long+=dt;this.quiet+=dt;if(this.heard&&h.ready&&this.quiet>9){this.quiet=0;h.listen();}
    if(this.saved===this.ducks.length){
      this.won=.001;const q=h.current;if(!q.miss)h.score++;
      h.ready=false;h.token++;h.app.audio.sfx('win');h.app.audio.play([q.audio]);
      for(const d of this.ducks)d.joy=true;
      const p=this.goal;for(let k=0;k<26;k++)this.fx.push({kind:'star',x:p.x,y:p.y-20,vx:(Math.random()-.5)*620,vy:-260-Math.random()*340,t:0,life:1.1+Math.random()*.4,hue:k%5});
    }
  }
  get goal(){return this.now.ponds.find(p=>p.g===this.h.current.g);}
  runCat(dt){
    const c=this.cat;let wx=0,wy=0;
    if(this.keys.size){this.aim=null;wx=(this.keys.has('r')?1:0)-(this.keys.has('l')?1:0);wy=(this.keys.has('d')?1:0)-(this.keys.has('u')?1:0);const l=len(wx,wy);wx*=470/l;wy*=400/l;}
    else if(this.aim){const dx=this.aim.x-c.x,dy=this.aim.y-c.y,l=len(dx,dy),v=Math.min(500,l*6);if(l>5){wx=dx/l*v;wy=dy/l*v;}}
    // Cats do not like water: slide round the edge of a pond.
    for(const p of this.now.ponds){
      const e=depth(p,c.x,c.y-4);if(e>1.42){if(this.round===p)this.round=null;continue;}
      const nx=(c.x-p.x)/RX/RX,ny=(c.y-p.y)/RY/RY,l=len(nx,ny),ux=nx/l,uy=ny/l,into=wx*ux+wy*uy;
      if(into<0){const speed=len(wx,wy),tx=-uy,ty=ux,along=wx*tx+wy*ty,dir=this.round===p&&Math.abs(along)<speed*.6?this.way:Math.sign(along)||1;this.round=p;this.way=dir;      // once round one side, stay on it
        wx=tx*dir*speed*.92;wy=ty*dir*speed*.92;}
      if(e<1.26){wx+=ux*200*(1.26-e)*6;wy+=uy*200*(1.26-e)*6;}
    }
    c.vx=near(c.vx,wx,11,dt);c.vy=near(c.vy,wy,11,dt);
    c.x=clamp(c.x+c.vx*dt,46,W-46);c.y=clamp(c.y+c.vy*dt,WALL+22,BOTTOM+view.bottom*.6);
    c.v=len(c.vx,c.vy);c.phase+=dt*(c.v>25?6+c.v*.028:0);if(Math.abs(c.vx)>24)c.flip=c.vx<0;
    if(c.v>300&&Math.random()<dt*22)this.fx.push({kind:'dust',x:c.x-c.vx*.05,y:c.y,vx:-c.vx*.1,vy:-16,t:0,life:.45});
  }
  runDuck(d,dt){
    const h=this.h,c=this.cat;
    if(d.state==='swim'){
      const s=d.swim;s.a+=dt*s.w;const x=s.p.x+Math.cos(s.a)*RX*.56,y=s.p.y+6+Math.sin(s.a)*RY*.48;
      d.flip=x<d.x;d.x=near(d.x,x,4,dt);d.y=near(d.y,y,4,dt);d.phase+=dt*(this.won?14:5);
      if((s.wake-=dt)<0){s.wake=.55;this.fx.push({kind:'ring',x:d.x,y:d.y+3,t:0,life:1.3});}
      return;
    }
    if(d.state==='fly'){
      const f=d.fly;f.t+=dt/f.d;const k=Math.min(1,f.t);d.x=f.x+(f.tx-f.x)*k;d.y=f.y+(f.ty-f.y)*k;d.z=Math.sin(Math.PI*k)*f.h;d.phase+=dt*26;d.flip=f.tx<f.x;
      if(k===1){d.z=0;d.state='walk';d.vx=d.vy=0;if(f.pond)this.land(d,f.pond);else d.calm=.5;}
      return;
    }
    const cx=d.x-c.x,cy=(d.y-c.y)*1.25,cd=len(cx,cy);let ax=0,ay=0,fear=0;
    d.calm=Math.max(0,(d.calm||0)-dt);
    d.hot=cd<FEAR?2.2:Math.max(0,(d.hot||0)-dt);
    if(cd<FEAR){fear=(1-cd/FEAR);const f=520+fear*1500;ax+=cx/cd*f;ay+=cy/cd*f;}
    // Keep with the others, not on top of them.
    let gx=0,gy=0,gn=0,mx=0,my=0;
    for(const o of this.ducks){
      if(o===d||o.state==='swim'||o.state==='fly')continue;
      const ox=o.x-d.x,oy=o.y-d.y,l=len(ox,oy*1.3);
      if(l<58){const f=(1-l/58)*1150;ax-=ox/l*f;ay-=oy/l*f;}
      if(l<330){gx+=o.x;gy+=o.y;mx+=o.vx;my+=o.vy;gn++;}
    }
    if(gn){const ox=gx/gn-d.x,oy=gy/gn-d.y,l=len(ox,oy);if(l>70){const f=Math.min(230,l*1.1)*(fear?1.7:1);ax+=ox/l*f;ay+=oy/l*f;}
      if(fear){ax+=(mx/gn-d.vx)*1.8;ay+=(my/gn-d.vy)*1.8;}}
    // A little wandering, a little pecking.
    if(!fear){d.peck-=dt;if(d.peck<-1.4)d.peck=1.5+((d.seed*1.7+this.t)%3);const a=Math.sin(this.t*.6+d.seed*2.1)*3.2;if(d.peck>0){ax+=Math.cos(a)*46;ay+=Math.sin(a)*30;}}
    // A stray looks for the others. Late in a round it hears its friends on the water and goes to them.
    let called=false;
    if(!fear){
      const rest=this.ducks.filter(o=>o!==d&&o.state==='walk');called=this.saved>0&&this.long>24;
      const to=called?this.goal:!gn&&rest.length?{x:rest.reduce((n,o)=>n+o.x,0)/rest.length,y:rest.reduce((n,o)=>n+o.y,0)/rest.length}:null;
      if(to){const l=len(to.x-d.x,to.y-d.y);ax+=(to.x-d.x)/l*560;ay+=(to.y-d.y)/l*560;d.stray=true;}else d.stray=false;
    }
    // Fences and wall. In a corner the push is towards the middle, so nobody gets stuck.
    const edge=(v,lo,hi)=>v<lo+80?(1-(v-lo)/80):v>hi-80?-(1-(hi-v)/80):0;
    const ex=edge(d.x,40,W-40),ey=edge(d.y,WALL+16,BOTTOM);
    ax+=ex*1900;ay+=ey*1900;if(ex&&ey){ax+=(683-d.x)*2.4;ay+=(360-d.y)*2.4;}
    else if(fear&&ex)ay+=(Math.sign(cy)||1)*700*Math.abs(ex);else if(fear&&ey)ax+=(Math.sign(cx)||1)*700*Math.abs(ey);
    for(const p of this.now.ponds){
      const e=depth(p,d.x,d.y);
      // On their own the ducks stay on the grass. Only a chased duck jumps in.
      if(!this.heard||!(d.hot||called&&p===this.goal)||p.shut>=2||(d.away===p&&d.shy>0)){if(e<1.5){const l=len(d.x-p.x,(d.y-p.y)*2);ax+=(d.x-p.x)/l*2300*(1.5-e);ay+=(d.y-p.y)*2/l*2300*(1.5-e);}continue;}
      const reach=1.5+clamp((this.long-16)/20)*1.1;      // a round that drags on gets easier
      if(e<reach){const l=len(p.x-d.x,p.y-d.y);ax+=(p.x-d.x)/l*300;ay+=(p.y-d.y)/l*300;}      // ducks like water, whatever the letter
      if(e<1.09){this.hop(d,p);return;}
    }
    d.shy=Math.max(0,(d.shy||0)-dt);
    const top=fear?200+fear*190:d.stray?120:48, drag=fear?2.4:4.5;
    d.vx+=(ax-d.vx*drag)*dt;d.vy+=(ay-d.vy*drag)*dt;const v=len(d.vx,d.vy);if(v>top){d.vx*=top/v;d.vy*=top/v;}
    d.x=clamp(d.x+d.vx*dt,40,W-40);d.y=clamp(d.y+d.vy*dt,WALL+16,BOTTOM);
    d.v=Math.min(v,top);d.run=d.v>95;d.phase+=dt*(2+d.v*.085);if(Math.abs(d.vx)>9)d.flip=d.vx<0;
    if(fear>.35&&(this.said-=dt)<0){this.said=.5+Math.random()*.5;h.app.audio.sfx('quack');}
  }
  jumpTo(d,x,y,h,time,pond=null){d.state='fly';d.fly={x:d.x,y:d.y,tx:x,ty:y,t:0,d:time,h,pond};}
  hop(d,p){const a=Math.atan2((d.y-p.y)/RY,(d.x-p.x)/RX);this.jumpTo(d,p.x+Math.cos(a)*RX*.6,p.y+Math.sin(a)*RY*.5,46,.34,p);}
  land(d,p){
    const h=this.h,q=h.current;this.quiet=0;
    this.fx.push({kind:'splash',x:d.x,y:d.y,t:0,life:.6},{kind:'ring',x:d.x,y:d.y+3,t:0,life:1.2});h.app.audio.sfx('splash');
    if(p.g===q.g){
      d.state='swim';d.swim={p,a:Math.atan2((d.y-p.y)/RY,(d.x-p.x)/RX),w:(d.seed%2?1:-1)*(.55+.1*d.seed),wake:0};this.saved++;h.app.audio.sfx('good');return;
    }
    // One duck slipping in is an accident. A flock driven there, or the very first duck, is a wrong answer.
    this.wrong++;p.shake=1;p.shut++;if(!this.saved&&this.wrong===1||this.wrong>=2){q.miss=true;(q.missed??=[]).includes(q.g.id)||q.missed.push(q.g.id);}
    if(p.g.id&&this.wrong===1){const st=h.app.state;if(st){const k=q.g.id+'>'+p.g.id;(st.confusions??={})[k]=(st.confusions[k]||0)+1;}}
    h.app.audio.sfx('bad');
    const dx=683-p.x,dy=430-p.y,l=len(dx,dy);d.away=p;d.shy=3;
    this.jumpTo(d,clamp(p.x+dx/l*(RX+110)+(d.seed%3-1)*36,90,W-90),clamp(p.y+dy/l*(RY+90)+(d.seed%2)*26,WALL+60,BOTTOM-20),120,.75);
    this.explain(p);
  }
  // Say the pond it tried, then the sound to look for.
  async explain(p){
    const h=this.h;if(this.telling)return;this.telling=true;this.why=p.g;
    const token=++h.token;h.ready=false;h.failed=false;
    await h.app.audio.play(['gpc:'+p.g.id,h.current.audio]);this.telling=false;
    if(!h.dead&&token===h.token)h.ready=true;
  }
  leave(){
    const h=this.h;if(h.index+1>=h.rounds.length){this.dispose();h.finish();return;}
    this.pan={t:0,x:this.cat.x,y:this.cat.y};this.aim=null;h.app.audio.sfx('whoosh');
  }
  panning(dt){
    const p=this.pan;p.t+=dt/1.15;const k=clamp(p.t),e=k*k*(3-2*k);this.cam=e*W;
    this.cat.x=p.x+(W+110-p.x)*e;this.cat.y=p.y+(500-p.y)*e;this.cat.phase+=dt*17;this.cat.flip=false;
    for(const d of this.ducks)this.runDuck(d,dt);
    if(k<1)return;
    this.pan=null;this.cam=0;this.cat.x-=W;this.cat.vx=this.cat.vy=0;this.h.index++;this.why=null;this.open();
  }
  // ---------------------------------------------------------------- drawing
  draw(c){
    const h=this.h,t=h.still?0:this.t,cam=Math.round(this.cam);
    for(const [f,x] of [[this.now,-cam],[this.next,W-cam]]){
      if(!f||x>=W||x<=-W)continue;
      c.save();c.translate(x,0);c.drawImage(meadow(f),0,-view.top-1,W,770);for(const p of f.ponds)water(c,p,t);c.restore();
    }
    c.save();c.translate(-cam,0);
    for(const f of this.fx)if(f.kind==='ring'){const k=f.t/f.life;c.strokeStyle=`rgba(255,255,255,${.75*(1-k)})`;c.lineWidth=3;c.beginPath();c.ellipse(f.x,f.y,16+k*46,(16+k*46)*.42,0,0,TAU);c.stroke();}
    // Nearest last, so that whatever stands lower on the screen is in front.
    const things=[];
    for(const p of this.now.ponds)things.push([p.y-RY-4,()=>board(c,p,t,this.h.current?.miss&&p.g===this.h.current.g||this.won&&p===this.goal)],[p.y+RY-6,()=>{rim(c,p,true);if(p.shut>=2)fence(c,p);}]);
    for(const d of this.ducks)things.push([d.y+(d.state==='swim'?-1:0),()=>this.drawDuck(c,d)]);
    const k=this.cat;things.push([k.y,()=>{ell(c,k.x,k.y+2,40,9,'rgba(28,52,44,.26)');mikan(c,k.x,k.y,.98,{pose:k.v>25||this.pan?'run':'sit',phase:k.phase,flip:k.flip,t,tails:true});}]);
    things.sort((a,b)=>a[0]-b[0]).forEach(x=>x[1]());
    if(this.next&&cam){c.translate(W,0);for(const p of this.next.ponds){board(c,p,t);rim(c,p,true);}c.translate(-W,0);}
    this.effects(c);this.hint(c,t);
    c.restore();
    this.hud(c);
  }
  drawDuck(c,d){
    const s=d.size*.9;
    if(d.state!=='swim')ell(c,d.x,d.y+2,26*s*(1-(d.z||0)/300),7*s,'rgba(28,52,44,.26)');
    duckling(c,d.x,d.y-(d.z||0)+(d.state==='swim'?Math.sin(d.phase)*1.5:0),s,{phase:d.phase,flip:d.flip,state:d.state==='walk'?(d.run?'run':'walk'):d.state,joy:d.joy,look:!d.run&&d.peck<0?Math.min(1.6,-d.peck*2.5):0});
    if(d.run&&d.state==='walk'){c.strokeStyle='#5fb7e8';c.lineWidth=3;c.lineCap='round';const f=d.flip?-1:1;for(const k of [0,1]){c.beginPath();c.moveTo(d.x-f*(2+k*11),d.y-76*s-k*2);c.lineTo(d.x-f*(9+k*13),d.y-88*s+k*3);c.stroke();}}
  }
  effects(c){
    for(const f of this.fx){
      const k=f.t/f.life;
      if(f.kind==='dust')ell(c,f.x+f.vx*f.t,f.y+f.vy*f.t,5+k*13,4+k*9,`rgba(255,250,228,${.75*(1-k)})`);
      else if(f.kind==='splash')for(let i=0;i<9;i++){const a=-Math.PI*(i+.5)/9,v=70+(i*37%40);ell(c,f.x+Math.cos(a)*v*k*1.1,f.y+Math.sin(a)*v*k*1.6+150*k*k,6*(1-k)+1,8*(1-k)+1,'#e9fbff',2);}
      else if(f.kind==='star'){const x=f.x+f.vx*f.t,y=f.y+f.vy*f.t+440*f.t*f.t;c.save();c.translate(x,y);c.rotate(f.t*6);c.globalAlpha=Math.min(1,3*(1-k));shape(c,['#ffd23f','#ff7a59','#7be0ad','#6ec6ff','#ff8fd0'][f.hue],2.5,g=>{for(let i=0;i<10;i++){const a=i*Math.PI/5,r=i%2?5:12;g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}g.closePath();});c.restore();}
    }
  }
  /** The first time, a hand shows where to stand: behind the ducks, on the far side from the pond. */
  hint(c,t){
    const h=this.h,st=h.app.state;
    if(this.pan||this.won||this.saved||h.index||!this.heard||st?.games?.pond&&!h.showGuide||this.t>26)return;
    const list=this.ducks.filter(d=>d.state==='walk');if(!list.length)return;
    const gx=list.reduce((n,d)=>n+d.x,0)/list.length,gy=list.reduce((n,d)=>n+d.y,0)/list.length;
    if(this.cat.v>60&&len(gx-this.cat.x,gy-this.cat.y)<210)return;
    // The hint teaches the push, and does not give the answer: arrows run to every pond.
    const mid=this.now.ponds.reduce((n,p)=>n+p.y,0)/this.now.ponds.length,x=gx,y=Math.min(BOTTOM-6,gy+Math.max(105,(gy-mid)*.4));
    const k=(t*.8)%1;c.save();c.globalAlpha=.9;c.setLineDash([4,13]);c.lineWidth=7;c.lineCap='round';c.strokeStyle='#fff';
    for(const p of this.now.ponds){c.beginPath();c.moveTo(gx,gy-40);c.lineTo(gx+(p.x-gx)*.5,gy+(p.y-gy)*.5);c.stroke();}
    c.setLineDash([]);c.lineWidth=4;c.strokeStyle='#ffd23f';c.beginPath();c.arc(x,y,18+k*24,0,TAU);c.globalAlpha=1-k;c.stroke();c.globalAlpha=1;hand(c,x+6,y+8+Math.sin(t*6)*5);c.restore();
  }
  hud(c){
    const h=this.h,n=this.ducks.length,y=14;
    round(c,268,y,830,62,31,'#fffaf0',4);
    const msg=h.failed?'「きく」で もういちど':!this.heard?'よく きいてね…':this.won?'やったね！':this.telling?`それは「${this.why.g}」。もういちど きいてね`:h.index===0&&!this.saved?'うしろから おして、おとの いけへ！':'おなじ おとの いけへ！';
    label(c,msg,640,y+33,25,'#1f3f4a');
    for(let i=0;i<n;i++){c.save();c.globalAlpha=i<this.saved?1:.28;duckling(c,1066-(n-1-i)*34,y+49,.42,{});c.restore();}
    for(let i=0;i<h.rounds.length;i++)ell(c,298+i*21,y+31,7,7,i<h.index||this.won&&i===h.index?'#ffc83d':i===h.index?'#7fd3a8':'#ece6d6',3);
  }
}
function hand(c,x,y){
  c.save();c.translate(x,y);c.rotate(-.25);c.lineJoin='round';
  shape(c,'#fff',4,g=>{g.moveTo(-7,0);g.arc(0,0,7,Math.PI,0);g.lineTo(7,20);g.quadraticCurveTo(26,20,28,32);g.quadraticCurveTo(28,52,16,60);g.lineTo(-6,60);g.quadraticCurveTo(-22,44,-20,32);g.quadraticCurveTo(-14,28,-7,36);g.closePath();});c.restore();
}

// ------------------------------------------------------------------ the field, painted once for each round
const edgeOf=(p,k=1)=>{const pts=[];for(let i=0;i<72;i++){const a=i*TAU/72,w=1+.045*Math.sin(3*a+p.seed)+.035*Math.cos(5*a+p.seed*2);pts.push([p.x+Math.cos(a)*RX*w*k,p.y+Math.sin(a)*RY*w*k]);}return pts;};
const trace=pts=>g=>{pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();};
let cache=[],kit;
const plants=()=>kit??={bush:[0,1,2,3].map(i=>bush(i+4)),tree:[tree(2),tree(5,['#4b9a4a','#72bf56','#b0df76']),tree(8,['#c8506f','#ee86a4','#ffc1d1'])],lamp:stoneLamp()};
function meadow(f){
  const got=cache.find(x=>x.f===f);if(got)return got.img;
  const K=plants(),img=sheet(W,770,c=>{
    const r=seeded(f.i*91+17);c.translate(0,view.top+1);
    const g=c.createLinearGradient(0,60,0,700);g.addColorStop(0,'#8fca62');g.addColorStop(.5,'#a6d76d');g.addColorStop(1,'#83c25c');c.fillStyle=g;c.fillRect(0,-90,W,870);
    // mown bands and worn patches
    for(let i=0;i<8;i++){c.fillStyle=i%2?'rgba(255,255,190,.13)':'rgba(40,120,60,.08)';c.beginPath();const x=i*200-120;c.moveTo(x,120);c.lineTo(x+200,120);c.lineTo(x+130,780);c.lineTo(x-110,780);c.fill();}
    const pen=(n,fn)=>{for(let i=0;i<n;i++){const x=r()*W,y=150+r()*560;if(f.ponds.every(p=>depth(p,x,y)>1.42))fn(x,y,i);}};
    // a stepping-stone path wanders through
    let py=470+r()*60;for(let x=-20;x<W+40;x+=47+r()*14){const y=py+Math.sin(x*.006+f.i)*46;if(f.ponds.some(p=>depth(p,x,y)<1.5))continue;ell(c,x,y+4,25,14,'#6f8f55');ell(c,x,y,24,13,'#cfc7b6',3.2,(r()-.5)*.3);ell(c,x-5,y-3,11,4.5,'#e8e2d4');}
    pen(150,(x,y)=>{c.strokeStyle=r()<.5?'#5fa648':'#6fb653';c.lineWidth=3;c.beginPath();for(const k of [-6,0,6]){c.moveTo(x+k*.4,y);c.quadraticCurveTo(x+k*.6,y-7,x+k*1.3,y-13+Math.abs(k)*.5);}c.stroke();});
    pen(46,(x,y,i)=>{const col=['#fff','#ffe27a','#f6b3d0'][i%3];for(let k=0;k<5;k++)ell(c,x+Math.cos(k*1.257)*5,y+Math.sin(k*1.257)*4,3.6,3,col);ell(c,x,y,2.6,2.3,i%3===1?'#e98a2e':'#ffc83d');});
    // stone wall, town and trees along the top
    wall(c,r);
    const back=[40,190,1175,1320,560+r()*230];back.forEach((x,i)=>{const im=K.tree[(i+f.i)%3];c.drawImage(im,x-125,-190,250,288);});
    const near=[...f.ponds];for(let x=-20;x<W;x+=128)c.drawImage(K.bush[(x/128+f.i+8|0)%4],x,30+Math.sin(x)*5,176,114);
    // each pond sits in a bank of its own
    for(const p of f.ponds){shape(c,'rgba(50,105,52,.38)',0,trace(edgeOf(p,1.33).map(([x,y])=>[x,y+9])));shape(c,'#b7a27a',0,trace(edgeOf(p,1.2)));rim(c,p,false);}
    for(const p of f.ponds){iris(c,p.x-RX*1.13,p.y+18,r);iris(c,p.x+RX*1.15,p.y-20,r);c.drawImage(K.lamp,p.x+(p.x<683?-1:1)*RX*1.2-30,p.y-RY-74,62,104);}
    // corners in front
    for(const [x,y,s] of [[-70,540,1],[1246,552,1],[1130,622,.9],[60,630,.9],[300,660,.9],[620,665,.9],[880,660,.9]])c.drawImage(K.bush[(x+y+f.i|0)%4],x,y,200*s,130*s);
  },Math.min(1.5,globalThis.devicePixelRatio||1));
  cache=[...cache.slice(-1),{f,img}];return img;
}
function wall(c,r){
  c.fillStyle='#bfe3ef';c.fillRect(0,-90,W,130);
  // roofs of the town behind the park
  for(let i=0;i<30;i++){const x=i*48-20+r()*18,y=-20+r()*50,w=46+r()*20;round(c,x,y,w,60,2,['#fbf4e6','#f3e3cd','#e6eef0'][i%3],3);shape(c,['#6f7f93','#c8694a','#59708a','#8d5f56'][i%4],3,g=>{g.moveTo(x-7,y+3);g.lineTo(x+w*.25,y-15);g.lineTo(x+w*.75,y-15);g.lineTo(x+w+7,y+3);g.closePath();});for(const k of [.2,.6])round(c,x+w*k,y+13,w*.2,12,1,'#8fb6c9',2);}
  c.fillStyle='#8d8578';c.fillRect(0,68,W,WALL-62);
  const rows=[72,95,118];rows.forEach((y,j)=>{let x=-(j%2)*22;while(x<W){const w=38+r()*30;round(c,x+1.5,y,w-3,21,6,['#c2b9a8','#b3aa99','#cdc5b4','#a9a08f'][r()*4|0],2.6);x+=w;}});
  round(c,-10,60,W+20,14,4,'#ded6c6',3.4);
  c.fillStyle='rgba(38,82,45,.32)';c.fillRect(0,139,W,12);
  c.strokeStyle='#4f9a45';c.lineWidth=4;c.beginPath();for(let x=0;x<W;x+=11){c.moveTo(x,146);c.lineTo(x+(r()-.5)*9,133-r()*7);}c.stroke();
}
/** Stones round the water. The near ones are drawn again in front of the ducks. */
function rim(c,p,front){
  const r=seeded(p.seed*13+5),n=30;
  for(let i=0;i<n;i++){
    const a=i*TAU/n-Math.PI/2,w=1+.045*Math.sin(3*a+p.seed)+.035*Math.cos(5*a+p.seed*2),x=p.x+Math.cos(a)*RX*w*1.1,y=p.y+Math.sin(a)*RY*w*1.13;
    const rx=21+r()*8,ry=13+r()*4,tone=r()*3|0,isFront=Math.sin(a)>.25;
    if(front!==isFront)continue;
    ell(c,x,y+7,rx,ry,'#7d776c',3.4);ell(c,x,y,rx,ry,['#c9c2b4','#b7b0a2','#d6d0c3'][tone],3.4);ell(c,x-rx*.25,y-ry*.35,rx*.45,ry*.3,'rgba(255,255,255,.5)');
    if(tone===1)ell(c,x+rx*.35,y+1,rx*.4,ry*.34,'#7fa85a');
  }
}
function iris(c,x,y,r){
  for(let i=0;i<9;i++){const k=(i-4)*7+r()*4,h=48+r()*34;shape(c,i%2?'#3f8f4f':'#5aab58',2.6,g=>{g.moveTo(x+k-4,y);g.quadraticCurveTo(x+k*1.2,y-h*.6,x+k*1.6,y-h);g.quadraticCurveTo(x+k*1.3+5,y-h*.5,x+k+5,y);g.closePath();});}
  for(const [k,h] of [[-14,74],[4,92],[20,68]]){for(const a of [-.9,0,.9]){c.save();c.translate(x+k*1.3,y-h);c.rotate(a);ell(c,0,-7,5.5,10,'#8c6bd6',2.6);c.restore();}ell(c,x+k*1.3,y-h+2,3,4,'#ffd65a',2);}
}
function water(c,p,t){
  const pts=edgeOf(p);c.save();c.beginPath();trace(pts)(c);c.clip();
  const g=c.createLinearGradient(0,p.y-RY,0,p.y+RY);g.addColorStop(0,'#1f7f95');g.addColorStop(.35,'#2f9fb0');g.addColorStop(1,'#7fd8d3');c.fillStyle=g;c.fillRect(p.x-RX*1.2,p.y-RY*1.3,RX*2.4,RY*2.6);
  // koi under the surface
  for(let i=0;i<3;i++){const a=t*(.35+i*.07)*(i%2?-1:1)+i*2.2+p.seed,x=p.x+Math.cos(a)*RX*(.5+.12*i),y=p.y+14+Math.sin(a)*RY*(.4+.1*i),d=Math.atan2(Math.cos(a)*RY*(i%2?-1:1),-Math.sin(a)*RX*(i%2?-1:1)),w=Math.sin(t*7+i)*.3;
    c.save();c.translate(x,y);c.scale(1,.62);c.rotate(d);c.globalAlpha=.8;shape(c,i===1?'#fff3e4':'#f47b3c',2.4,q=>{q.moveTo(22,0);q.bezierCurveTo(16,-14,-4,-13,-18,-3);q.quadraticCurveTo(-28,-8+w*14,-35,-11+w*22);q.quadraticCurveTo(-29,w*14,-34,11+w*22);q.quadraticCurveTo(-28,8+w*14,-18,3);q.bezierCurveTo(-4,13,16,14,22,0);});ell(c,3,0,8,7,i===1?'#ef5b35':'#fff3e4');c.restore();}
  // light moving on the water
  c.lineCap='round';c.lineWidth=3;for(let i=0;i<13;i++){const x=p.x-RX+((i*83+p.seed*31+t*9)%(RX*2)),y=p.y-RY*.55+(i*47%(RY*1.5)),w=13+8*Math.sin(t*1.7+i*2);c.strokeStyle=`rgba(255,255,255,${.28+.2*Math.sin(t*2+i)})`;c.beginPath();c.moveTo(x-w,y);c.quadraticCurveTo(x,y-5,x+w,y);c.stroke();}
  // the shade of the far bank
  c.strokeStyle='rgba(14,62,82,.55)';c.lineWidth=26;c.beginPath();trace(pts.map(([x,y])=>[x,y-6]))(c);c.stroke();c.restore();
  shape(c,null,4,trace(pts));
  for(const [k,j,s,f] of [[-.62,.42,1,1],[-.42,.62,.7,0],[.6,.5,.95,0],[.7,-.12,.7,1]]){
    const x=p.x+RX*k,y=p.y+RY*j+Math.sin(t*1.3+k*9)*1.5;c.save();c.translate(x,y);c.scale(s,s*.5);c.rotate(p.seed+k*4);
    shape(c,'#4fa257',3.6,g=>{g.moveTo(0,0);g.arc(0,0,27,.3,TAU-.25);g.closePath();});c.strokeStyle='#85c96f';c.lineWidth=3;c.beginPath();for(const a of [1.2,2.4,3.6,4.8]){c.moveTo(0,0);c.lineTo(Math.cos(a)*20,Math.sin(a)*20);}c.stroke();c.restore();
    if(f)for(const [a,q] of [[-1.05,'#f48fb4'],[1.05,'#f48fb4'],[-.5,'#ffb3cd'],[.5,'#ffb3cd'],[0,'#ffd9e6']]){c.save();c.translate(x+2,y-3);c.rotate(a);ell(c,0,-10,5.5,11,q,2.6);c.restore();}
  }
}
/** The notice board with the letter, roofed like a 高札. */
function board(c,p,t,glow){
  const x=p.x,y=p.y-RY+2,j=p.shake?Math.sin(p.shake*40)*7*p.shake:0;
  c.save();c.translate(x+j,y);c.rotate(j*.006);c.scale(.84,.84);
  if(glow){c.fillStyle=`rgba(255,226,110,${.5+.25*Math.sin(t*7)})`;c.beginPath();c.arc(0,-70,96,0,TAU);c.fill();}
  for(const k of [-50,42]){round(c,k,-104,11,118,3,'#8a5a3a',3.6);ell(c,k+5,14,15,6,'#6f8f55',0);}
  round(c,-68,-112,136,92,9,'#7b4f34',4);round(c,-60,-104,120,76,6,'#fffaf0',3.4);
  shape(c,'#4c5b73',4,g=>{g.moveTo(-90,-108);g.quadraticCurveTo(-60,-114,-46,-138);g.lineTo(46,-138);g.quadraticCurveTo(60,-114,90,-108);g.closePath();});
  c.strokeStyle='#7d8ea6';c.lineWidth=3.4;c.beginPath();for(const k of [-44,-22,0,22,44]){c.moveTo(k*.8,-134);c.lineTo(k*1.3,-112);}c.stroke();
  round(c,-52,-145,104,11,5,'#64748d',3.4);
  c.fillStyle=INK;c.textAlign='center';c.textBaseline='middle';const s=p.g.g;c.font=`700 ${s.length>2?48:s.length>1?60:68}px Andika, sans-serif`;c.fillText(s,0,-65);
  c.restore();
}
/** After two wrong ducks this pond is closed, so guessing stops working. */
function fence(c,p){
  const n=17;const at=i=>{const a=Math.PI*(.06+.88*i/(n-1));return [p.x+Math.cos(a)*RX*1.26,p.y+Math.sin(a)*RY*1.36];};
  for(const h of [15,29]){for(const [w,col] of [[10,INK],[5,'#d9b27a']]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();for(let i=0;i<n;i++){const [x,y]=at(i);c.lineTo(x,y-h);}c.stroke();}}
  for(let i=0;i<n;i++){const [x,y]=at(i);shape(c,'#e9c890',3.2,g=>{g.moveTo(x-6,y);g.lineTo(x-6,y-36);g.lineTo(x,y-44);g.lineTo(x+6,y-36);g.lineTo(x+6,y);g.closePath();});}
}
