import {art as scenery} from './paint.js';
// The track of はなぞのダッシュ: how it bends, what stands on it and how it is drawn.
// A section is a line of points 8 px apart, drawn like a pen: go forward, turn. Speed and slope come from the line itself.
import {INK,TAU,clamp,lerp,seeded,sheet,ell,shape,round,bush,tree,hydrangea,fruit} from './inkart.js';

export const DS=8;
class Pen{
  constructor(x,y){this.x=x;this.y=y;this.a=0;this.k='ground';this.p=[{x,y,a:0,k:'ground'}];this.items=[];this.loops=[];}
  get s(){return (this.p.length-1)*DS;}
  step(da){this.a+=da/2;this.x+=Math.cos(this.a)*DS;this.y+=Math.sin(this.a)*DS;this.a+=da/2;this.p.push({x:this.x,y:this.y,a:this.a,k:this.k});}
  go(n){for(let i=Math.round(n/DS);i>0;i--)this.step(0);return this;}
  turn(to,r){const da=to-this.a,n=Math.max(1,Math.round(Math.abs(da)*r/DS));for(let i=0;i<n;i++)this.step(da/n);this.a=to;return this;}
  as(k){this.k=k;return this;}
  item(type,extra){this.items.push({type,s:this.s,x:this.x,y:this.y,a:this.a,...extra});return this;}
  /** Stars above the line that follows, set once the line exists. */
  stars(n,gap=64,h=46,ahead=60){(this.later??=[]).push({s:this.s+ahead,n,gap,h});return this;}
  hurdle(){this.item('hurdle');for(let i=-2;i<3;i++)(this.later??=[]).push({s:this.s+i*78,n:1,gap:0,h:175-i*i*24});return this;}
  loop(r){
    const x=this.x,y=this.y,s0=this.s;this.as('loop');const n=Math.round(TAU*r/DS);
    for(let i=1;i<=n;i++){const q=i/n*TAU;this.p.push({x:x+Math.sin(q)*r,y:y-r+Math.cos(q)*r,a:-q,k:'loop'});}
    this.p.at(-1).a=0;this.x=x;this.y=y;this.a=0;this.loops.push({x,y:y-r,r,s0,s1:this.s});
    for(let i=1;i<8;i++){const q=i/8*TAU;this.item('star',{x:x+Math.sin(q)*(r-46),y:y-r+Math.cos(q)*(r-46)});}
    return this.as('ground');
  }
  /** Fly across a gap: a parabola of the track that nobody has to steer. */
  gap(dx,dy,lift){
    const x=this.x,y=this.y,n=Math.round(Math.hypot(dx,dy)*1.12/DS),q=[];
    for(let i=1;i<=n;i++){const k=i/n;q.push([x+dx*k,y+dy*k-lift*4*k*(1-k)]);}
    q.forEach(([X,Y],i)=>{const [u,v]=i?q[i-1]:[x,y];this.p.push({x:X,y:Y,a:Math.atan2(Y-v,X-u),k:'gap'});});
    for(let i=1;i<9;i++){const [X,Y]=q[Math.round(n*i/9)];this.item('star',{x:X,y:Y-40});}
    [this.x,this.y]=q.at(-1);this.a=0;return this;
  }
  done(){
    for(const l of this.later||[])for(let i=0;i<l.n;i++){const p=this.p[Math.round((l.s+i*l.gap)/DS)];if(p&&p.k!=='loop')this.items.push({type:'star',x:p.x+Math.sin(p.a)*l.h,y:p.y-Math.cos(p.a)*l.h});}
    return this;
  }
}
const pad=p=>p.item('pad').go(90);
const ROUTES=[
  // the big drop and the big loop
  p=>{p.go(150).turn(.98,300).stars(6).go(430).turn(0,430);pad(p).go(170).loop(215).go(240).turn(-.42,520).turn(.42,520).turn(0,520).go(260).hurdle().go(520);},
  // two loops, one after the other
  p=>{p.go(130).turn(.75,300).go(300).turn(0,380);pad(p).go(120).loop(150).go(450).loop(210).go(160).as('bridge').stars(7,70).go(620).as('ground').turn(.5,420).go(120).turn(0,420).go(300);},
  // over the red bridge and across the gap
  p=>{p.go(130).turn(.85,320).stars(5).go(330).turn(0,400);pad(p).turn(-.62,460).go(70).gap(1050,170,190).as('bridge').go(420);pad(p).go(300).as('ground').turn(.6,380).go(200).turn(0,400).go(260).hurdle().go(480);},
  // waves, then the drop
  p=>{p.go(100).as('bridge');for(let i=0;i<2;i++)p.turn(.62,330).stars(4,70).turn(-.62,330);p.turn(0,330).as('ground').go(120).turn(1.02,280).stars(6).go(480).turn(0,440);pad(p).go(140).loop(185).go(420);},
  // jump, jump, loop
  p=>{p.go(140).turn(.7,300).go(260).turn(0,360);pad(p).go(150).hurdle().go(560).hurdle().go(420).turn(-.6,420).go(40).gap(820,60,170).go(220);pad(p).loop(200).go(300);}
];
/** kind: start | good | slow. The end is a ramp into the sky, or the goal. */
export function section(kind,x,y,n,{last=false,still=false}={}){
  const p=new Pen(x,y), r=seeded(n*77+13);
  if(kind==='start')p.go(620).stars(5).turn(.5,420).go(160).turn(0,420).go(240).hurdle().go(560);
  else if(kind==='slow'){p.go(170);for(let i=0;i<4;i++)p.turn(-.2,240).turn(.2,240);p.turn(0,240).item('puddle').go(330).stars(3).go(120);}
  else if(still)p.go(200).turn(.35,600).stars(6).go(300).turn(0,600).go(700).stars(5).go(500);
  else ROUTES[n%ROUTES.length](p);
  if(last){p.go(260).item('goal').go(1700);p.goal=p.items.at(-1).s;}
  else{p.go(150).item('flower');p.sing=p.s;p.go(420).turn(-.6,480).go(60);}
  p.done();p.kind=kind;p.len=p.s;p.x0=x;p.x1=Math.max(...p.p.map(q=>q.x));
  // Plants stand on the flatter ground, never on a hurdle or the flower.
  p.plants=[];for(let s=60;s<p.len-60;s+=185+r()*155){const q=p.p[Math.round(s/DS)];
    if(q.k!=='ground'||Math.abs(q.a)>.5||p.loops.some(l=>Math.abs(l.x-q.x)<l.r+40))continue;
    // Leave the area behind each collectible and hazard free of scenery.
    if(p.items.some(item=>Math.abs(item.x-q.x)<145))continue;
    const a=r();p.plants.push({x:q.x,y:q.y,t:a<.62?'bush':'tree',i:r()*4|0,k:.72+r()*.35});}
  return p;
}
export function at(sec,s){const f=clamp(s/DS,0,sec.p.length-1.001),i=f|0,k=f-i,a=sec.p[i],b=sec.p[i+1];let d=b.a-a.a;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return {x:lerp(a.x,b.x,k),y:lerp(a.y,b.y,k),a:a.a+d*k,k:b.k};}

// ------------------------------------------------------------------ drawing the track
let kit;
function art(c){
  if(kit)return kit;
  // Subtle leaf shapes in the soil, so hazards stand out on the running edge.
  const stone=sheet(420,280,g=>{
    g.fillStyle='#1d9382';g.fillRect(0,0,420,280);
    for(let i=0;i<14;i++){
      const x=(i*97)%374+22,y=(i*73)%222+29;
      ell(g,x,y,9,20,i%2?'#228977':'#299e84',0,.6);
      ell(g,x-13,y,6,14,'#278b76',0,-.6);
    }
  });
  return kit={stone:c.createPattern(stone,'repeat'),bush:[0,1,2,3].map(i=>bush(i+20)),tree:[tree(12),tree(15,['#4b9a4a','#72bf56','#b0df76']),tree(18,['#c8506f','#ee86a4','#ffc1d1']),tree(21,['#d9772e','#f5a644','#ffd37a'])]};
}
/** Everything behind the cat. (l, r) is the visible stretch of the world. */
export function drawTrack(c,sec,l,r,t,pass){
  const K=art(c);if(sec.x1<l-200||sec.x0>r+200)return;
  if(pass==='back'){
    for(const o of sec.plants){if(o.x<l-200||o.x>r+200)continue;const im=K[o.t],m=Array.isArray(im)?im[o.i]:im;c.drawImage(m,o.x-m.w*o.k/2,o.y-m.h*o.k+(o.t==='bush'?20:10),m.w*o.k,m.h*o.k);}
    for(const q of sec.loops)ring(c,q,0);
    return;
  }
  if(pass==='front'){for(const q of sec.loops)ring(c,q,1);return;}
  // split the line into ground and bridge; loops start and end on the ground
  const runs=[];let run=null;
  for(const q of sec.p){if(q.k==='loop')continue;if(q.k==='gap'){run=null;continue;}
    if(!run||run.k!==q.k){const prev=run?.pts.at(-1);run={k:q.k,pts:prev?[prev]:[],cut:!prev};runs.push(run);}
    run.pts.push(q);}
  runs.forEach((o,i)=>{o.end=!runs[i+1]||runs[i+1].cut;});
  for(const o of runs.filter(o=>o.k==='bridge'))bridge(c,o.pts,l,r);
  for(const o of runs.filter(o=>o.k==='ground')){
    let P=o.pts;const a=Math.max(0,P.findIndex(q=>q.x>l-60)-1);let b=P.findIndex(q=>q.x>r+60);if(b<0)b=P.length;const L=a===0&&o.cut,R=b===P.length&&o.end;P=P.slice(a,b+1);if(P.length<2)continue;
    const low=Math.max(...P.map(q=>q.y))+900, line=dy=>{c.beginPath();P.forEach((q,i)=>i?c.lineTo(q.x,q.y+dy):c.moveTo(q.x,q.y+dy));};
    const body=dy=>{line(dy);c.lineTo(P.at(-1).x,low);c.lineTo(P[0].x,low);c.closePath();};
    body(6);c.fillStyle=K.stone;c.fill();
    body(96);c.fillStyle='rgba(0,53,86,.14)';c.fill();
    body(214);c.fillStyle='rgba(0,53,86,.12)';c.fill();
    c.lineCap='butt';c.lineJoin='round';
    if(L||R){c.strokeStyle=INK;c.lineWidth=6;c.beginPath();if(L){c.moveTo(P[0].x,P[0].y);c.lineTo(P[0].x,low);}if(R){c.moveTo(P.at(-1).x,P.at(-1).y);c.lineTo(P.at(-1).x,low);}c.stroke();}
    c.lineCap='round';const phase=-(P[0].x%26);
    for(const [col,w,dy,dash] of [[INK,31,17,1],[INK,33,9],['#4aa254',23,17,1],['#4aa254',25,9],['#8ed564',12,4],['#d3f59b',4,0]]){c.strokeStyle=col;c.lineWidth=w;c.setLineDash(dash?[.1,26]:[]);c.lineDashOffset=dash?-phase:0;line(dy);c.stroke();}
    c.setLineDash([]);
  }
  for(const o of sec.items)if(o.x>l-260&&o.x<r+260)thing(c,o,t);
}
function bridge(c,pts,l,r){
  const P=pts.filter(q=>q.x>l-80&&q.x<r+80);if(P.length<2)return;c.lineJoin='round';c.lineCap='round';
  const line=dy=>{c.beginPath();P.forEach((q,i)=>i?c.lineTo(q.x,q.y+dy):c.moveTo(q.x,q.y+dy));};
  let lastX=null;for(const q of pts){const m=Math.floor(q.x/190);if(lastX!==null&&m!==lastX&&q.x>l-60&&q.x<r+60){
      round(c,q.x-13,q.y+10,26,1000,4,'#c23c31',4.5);c.fillStyle='rgba(255,170,120,.55)';c.fillRect(q.x-7,q.y+14,5,1000);
      for(let y=110;y<700;y+=170){round(c,q.x-24,q.y+y,48,17,4,'#8f2a2c',4);}}lastX=m;}
  // railing behind the runner
  c.strokeStyle=INK;c.lineWidth=10;c.beginPath();for(const q of P)if(Math.floor(q.x/48)!==Math.floor((q.x-DS)/48)){c.moveTo(q.x,q.y);c.lineTo(q.x,q.y-34);}c.stroke();
  c.strokeStyle='#ef6a45';c.lineWidth=5;c.stroke();
  for(const [w,col] of [[11,INK],[5.5,'#ff8d5c']]){c.strokeStyle=col;c.lineWidth=w;line(-35);c.stroke();}
  for(const [w,col,dy] of [[32,INK,11],[23,'#d9472f',11],[7,'#ffb27a',4]]){c.strokeStyle=col;c.lineWidth=w;line(dy);c.stroke();}
  c.strokeStyle='#ffd76a';c.lineWidth=5;c.setLineDash([.1,30]);line(17);c.stroke();c.setLineDash([]);
}
function ring(c,q,front){
  c.save();c.translate(q.x,q.y);c.lineCap='butt';if(front){c.beginPath();c.rect(0,-q.r,q.r+80,q.r*2);c.clip();}
  // the side the runner leaves by stands in front, so the runner goes through the loop and not over it
  const [a,b]=front?[.05,1.55]:[0,TAU];
  if(!front)for(const k of [-1,1]){c.strokeStyle=INK;c.lineWidth=30;c.beginPath();c.moveTo(k*q.r*.86,q.r*.6);c.lineTo(k*(q.r+64),q.r+30);c.stroke();c.strokeStyle='#8f2a2c';c.lineWidth=21;c.stroke();}
  for(const [w,col,d] of [[42,INK,20],[32,'#e04c33',20],[8,'#ffb27a',8],[5,'#a82f2a',31]]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(0,0,q.r+d,a,b);c.stroke();}
  c.strokeStyle='#ffe08a';c.lineCap='round';c.lineWidth=9;c.setLineDash([.1,q.r*TAU*1.1/28]);c.beginPath();c.arc(0,0,q.r+20,a,b);c.stroke();c.setLineDash([]);
  c.restore();
}
export function starShape(c,x,y,r,rot){
  c.save();c.translate(x,y);c.rotate(Math.sin(rot)*.16);
  c.beginPath();
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5-Math.PI/2,q=i%2?r*.57:r;
    c.lineTo(Math.cos(a)*q,Math.sin(a)*q);
  }
  c.closePath();c.lineJoin='round';
  c.strokeStyle='#fffdf1';c.lineWidth=9;c.stroke();
  c.strokeStyle='#ae5818';c.lineWidth=3;c.stroke();
  c.fillStyle='#ffcb31';c.fill();
  ell(c,-r*.16,-r*.28,r*.13,r*.18,'#fff8c7');
  c.restore();
}
function thing(c,o,t){
  if(o.type==='star'){if(!o.got)starShape(c,o.x,o.y+Math.sin(t*4+o.x*.01)*4,21,t*3+o.x*.004);return;}
  c.save();c.translate(o.x,o.y);c.rotate(o.a);c.lineJoin='round';
  if(o.type==='pad'){
    round(c,-6,-11,132,15,7,'#23607f',4);const k=(t*3)%1;
    for(let i=0;i<4;i++){const x=6+i*30+k*12;shape(c,i===Math.floor(t*9)%4?'#fffbe0':'#ffd23f',3,g=>{g.moveTo(x,-22);g.lineTo(x+16,-13);g.lineTo(x,-4);g.lineTo(x+7,-13);g.closePath();});}
  }else if(o.type==='hurdle'){
    if(o.hit){c.rotate(1.35);c.translate(-8,-4);}
    for(const k of [-20,16])round(c,k,-52,9,56,3,'#c98f4e',3.6);for(const y of [-47,-28]){round(c,-34,y,68,12,5,'#f4e6c8',3.6);c.fillStyle='#e5483d';for(const k of [-24,2,24])c.fillRect(k-3,y+2,13,8);}
  }else if(o.type==='puddle'){
    ell(c,150,3,150,13,'#6f5740',4);ell(c,140,0,118,7,'#9b7c5c');for(const k of [70,160,215])ell(c,k,0,16,3.5,'#c3a585');
  }else if(o.type==='flower'){
    c.strokeStyle='#3f8f4f';c.lineWidth=9;c.beginPath();c.moveTo(0,4);c.quadraticCurveTo(-7,-28,0,-58);c.stroke();
    for(const k of [-1,1])shape(c,'#5bb05c',3.6,g=>{g.moveTo(-2,-14);g.quadraticCurveTo(k*22,-42,k*46,-24);g.quadraticCurveTo(k*24,-6,-2,-14);});
    const b=o.sung?1+.12*Math.sin(t*22):1;hydrangea(c,0,-88,40*b,0);ell(c,-11,-90,4,5.5,INK);ell(c,11,-90,4,5.5,INK);ell(c,0,-76,o.sung?9:5,o.sung?10*b:3,'#a8324e',3);
    if(o.sung)for(const k of [0,1,2]){const q=(t*1.4+k/3)%1;c.globalAlpha=1-q;c.strokeStyle='#fff';c.lineWidth=5;c.beginPath();c.arc(0,-88,52+q*70,0,TAU);c.stroke();}
  }else if(o.type==='goal'){
    for(const k of [-150,132])round(c,k,-300,22,306,10,'#00998c',3);
    round(c,-178,-320,356,88,36,'#e64a32',3);
    round(c,-84,-306,168,58,10,'#fffaf0',5);c.fillStyle=INK;c.font='900 42px "Zen Maru Gothic", sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('ゴール',0,-275);
    for(const k of [-118,118])fruit(c,k,-196,26,'',{t,sway:Math.sin(t*2+k)*.06});
  }
  c.restore();
}


// Mirror neighbouring panels so the hills join smoothly at either edge.
export function backdrop(c,camX,alt,t,look,top,bottom){
  const pic=scenery.grove || scenery.hill;
  const w=1600, y=-110+clamp(alt,-420,900)*.04, dx=camX*.16;
  c.save();
  c.fillStyle='#ace682';c.fillRect(0,-top,1366,598+top+bottom);
  if(pic)for(let i=Math.floor(dx/w);i*w<dx+1366;i++){
    c.save();c.translate(i*w-dx+(i%2?w:0),y);
    if(i%2)c.scale(-1,1);
    c.drawImage(pic,0,0,w+1,800);c.restore();
  }
  c.fillStyle='rgba(255,249,217,.34)';c.fillRect(0,-top,1366,598+top+bottom);
  if(look>0){
    c.fillStyle='rgba(255,127,64,'+(.26*Math.min(look,2-look))+')';
    c.fillRect(0,-top,1366,598+top+bottom);
    if(look>1){c.fillStyle='rgba(43,35,115,'+(.54*(look-1))+')';c.fillRect(0,-top,1366,598+top+bottom);}
  }
  c.restore();
}
