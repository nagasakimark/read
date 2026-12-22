"use strict";
/* small shared helpers (same as Megane Hop) */
const $ = s => document.querySelector(s);
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, rand=(a,b)=>a+Math.random()*(b-a);
const TAU=Math.PI*2;
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;const t=a[i];a[i]=a[j];a[j]=t;}return a;}
function pick(a){return a[Math.random()*a.length|0];}
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const easeOutBack=t=>{const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(t-1,3)+c1*Math.pow(t-1,2);};
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
"use strict";
/* ============================== ART ==============================
   Everything is drawn in code (no image files).
   World: a Nagasaki hillside path lined with hydrangeas (あじさい, the city flower).
   Stage is 1366 x 598 = the usable screen on the students' Chromebooks. */
const W=1366,H=598;
const LOW=480;          // y of the lower path (ground)
const UP=318;           // y of the top of the upper path (floating terrace)
const SLAB=34;          // terrace thickness
const INK='#1f2a44';
const LETTER_FONT='700 58px Andika, "Comic Sans MS", sans-serif';

let ctx;
let RES=1;
function makeCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}

/* ---------- background layers (drawn once, then scrolled) ---------- */
const TW=2048;    // tile width; every layer repeats seamlessly every TW pixels
const BG={};
function wave(x,parts){let y=0;for(const p of parts)y+=Math.sin((x/TW)*TAU*p[0]+p[2])*p[1];return y;}
function buildBackground(){
  // sky
  const sky=makeCanvas(W,H),g=sky.getContext('2d');
  const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#6cc3ef');gr.addColorStop(0.55,'#bfe7f7');gr.addColorStop(1,'#eaf7f0');
  g.fillStyle=gr;g.fillRect(0,0,W,H);
  g.fillStyle='rgba(255,236,170,.45)';g.beginPath();g.arc(1130,96,70,0,TAU);g.fill();
  g.fillStyle='#ffe58a';g.beginPath();g.arc(1130,96,44,0,TAU);g.fill();
  BG.sky=sky;

  // clouds
  const cl=makeCanvas(TW,240),c=cl.getContext('2d'),r=mulberry(7);
  for(let i=0;i<7;i++){
    const x=i*TW/7+r()*120,y=40+r()*110,s=0.7+r()*0.7;
    for(const dx of[-TW,0,TW])cloud(c,x+dx,y,s);
  }
  BG.clouds=cl;

  // far mountains (like Inasayama across the harbour)
  const fm=makeCanvas(TW,H),f=fm.getContext('2d');
  f.fillStyle='#a9d9cb';f.beginPath();f.moveTo(0,H);
  for(let x=0;x<=TW;x+=8)f.lineTo(x,250+wave(x,[[1,40,0.3],[3,26,1.2],[7,10,2.1]]));
  f.lineTo(TW,H);f.closePath();f.fill();
  BG.far=fm;

  // harbour water strip + town hill with houses
  const tn=makeCanvas(TW,H),t=tn.getContext('2d'),r2=mulberry(42);
  t.fillStyle='#7cc2e0';t.fillRect(0,330,TW,40);
  t.fillStyle='rgba(255,255,255,.55)';for(let i=0;i<40;i++){const x=r2()*TW,y=338+r2()*26;t.fillRect(x,y,18+r2()*30,2);}
  const hill=x=>330+wave(x,[[2,34,0.8],[5,14,0.2],[1,20,2.4]]);
  t.fillStyle='#8fcf8f';t.beginPath();t.moveTo(0,H);for(let x=0;x<=TW;x+=8)t.lineTo(x,hill(x)-40);t.lineTo(TW,H);t.closePath();t.fill();
  const roofs=['#e0714f','#7f8fa6','#4e6e8e','#c9563c','#5b8f6a'];
  const houses=[];
  for(let i=0;i<120;i++){const x=r2()*TW;houses.push({x,y:hill(x)-34+r2()*90,w:22+r2()*16,h:14+r2()*8,roof:pick2(r2,roofs),tree:r2()<0.28});}
  houses.sort((a,b)=>a.y-b.y);
  for(const h of houses)for(const dx of[-TW,0,TW]){
    const x=h.x+dx;if(x<-60||x>TW+60)continue;
    if(h.tree){t.fillStyle='#6fb57a';t.beginPath();t.arc(x,h.y,12,0,TAU);t.arc(x+10,h.y+4,10,0,TAU);t.fill();continue;}
    t.fillStyle='#fffaf0';t.fillRect(x,h.y,h.w,h.h);
    t.fillStyle=h.roof;t.beginPath();t.moveTo(x-4,h.y+1);t.lineTo(x+h.w/2,h.y-9);t.lineTo(x+h.w+4,h.y+1);t.closePath();t.fill();
    t.fillStyle='#9fb3c8';t.fillRect(x+5,h.y+5,4,4);t.fillRect(x+h.w-9,h.y+5,4,4);
  }
  BG.town=tn;

  // hedge of hydrangea bushes right behind the path
  const hd=makeCanvas(TW,140),d=hd.getContext('2d'),r3=mulberry(99);
  const bush=x=>{
    d.fillStyle='#4f9a5a';d.beginPath();d.ellipse(x,118,70,46,0,Math.PI,0);d.fill();
    d.fillStyle='#5fae68';d.beginPath();d.ellipse(x-8,112,52,34,0,Math.PI,0);d.fill();
  };
  for(let x=0;x<TW;x+=110)for(const dx of[-TW,0,TW])bush(x+dx);
  const cols=[['#7d9cf0','#a9bdfa'],['#a387e6','#c6b2f3'],['#f093b8','#f7bfd5'],['#78b6f0','#a8d2fa']];
  const balls=[];for(let i=0;i<60;i++)balls.push({x:r3()*TW,y:70+r3()*44,r:11+r3()*8,c:cols[r3()*cols.length|0]});
  for(const b of balls)for(const dx of[-TW,0,TW]){
    const x=b.x+dx;d.fillStyle=b.c[0];d.beginPath();d.arc(x,b.y,b.r,0,TAU);d.fill();
    d.fillStyle=b.c[1];for(let k=0;k<5;k++){const a=k*1.3;d.beginPath();d.arc(x+Math.cos(a)*b.r*0.5,b.y+Math.sin(a)*b.r*0.5,b.r*0.28,0,TAU);d.fill();}
  }
  d.globalCompositeOperation='source-atop';d.fillStyle='rgba(230,244,236,.32)';d.fillRect(0,0,TW,140);d.globalCompositeOperation='source-over';
  BG.hedge=hd;

  // ground tile: grass lip + Nagasaki stone paving (ishidatami)
  const GT=512,gt=makeCanvas(GT,H-LOW+90),q=gt.getContext('2d'),r4=mulberry(5);
  q.fillStyle='#cdbfa5';q.fillRect(0,0,GT,H-LOW+90);
  const rowH=26;
  for(let row=0,y=14;y<H-LOW+90;row++,y+=rowH){
    let x=-(row%2)*30;
    while(x<GT){const w=46+((r4()*24)|0);
      q.fillStyle=pick2(r4,['#e3d7c1','#dbcdb4','#d5c6aa','#e8ddc9']);
      roundRect(q,x+2,y+2,w-4,rowH-4,7);q.fill();
      q.strokeStyle='#ad9c80';q.lineWidth=2;q.stroke();
      x+=w;}
  }
  q.fillStyle='#78c16b';q.fillRect(0,0,GT,12);
  q.fillStyle='#5aa452';for(let x=0;x<GT;x+=9)q.fillRect(x,10,5,4);
  q.fillStyle=INK;q.fillRect(0,0,GT,3);
  BG.ground=gt;
}
function pick2(r,a){return a[r()*a.length|0];}
function cloud(g,x,y,s){
  g.fillStyle='rgba(255,255,255,.95)';g.beginPath();
  g.arc(x,y,26*s,0,TAU);g.arc(x+28*s,y-12*s,30*s,0,TAU);g.arc(x+60*s,y,24*s,0,TAU);g.arc(x+30*s,y+8*s,26*s,0,TAU);g.fill();
}
function roundRect(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function tiled(img,off,y){
  const w=img.width;let x=-(((off%w)+w)%w);
  for(;x<W;x+=w)ctx.drawImage(img,x,y);
}
function drawBackground(camX,t){
  ctx.fillStyle='#6cc3ef';ctx.fillRect(0,-90,W,91);      // sky above the stage in full screen
  ctx.drawImage(BG.sky,0,0);
  tiled(BG.clouds,camX*0.05+t*8,0);
  tiled(BG.far,camX*0.1,0);
  tiled(BG.town,camX*0.25,0);
  tiled(BG.hedge,camX*0.6,LOW-132);
  tiled(BG.ground,camX,LOW);
}

/* ---------- the floating terrace (upper path) ---------- */
function drawTerrace(x0,x1){
  const y=UP,w=x1-x0;
  // soft shadow on the lower path
  ctx.fillStyle='rgba(31,42,68,.10)';ctx.beginPath();ctx.ellipse(x0+w/2,LOW+6,w/2,7,0,0,TAU);ctx.fill();
  // stone body
  roundRect(ctx,x0,y,w,SLAB,14);ctx.fillStyle='#ddd0b9';ctx.fill();
  ctx.save();ctx.clip();
  ctx.strokeStyle='#b8a68a';ctx.lineWidth=2;
  for(let x=x0+40;x<x1;x+=52){ctx.beginPath();ctx.moveTo(x,y+12);ctx.lineTo(x,y+SLAB);ctx.stroke();}
  ctx.fillStyle='rgba(31,42,68,.12)';ctx.fillRect(x0,y+SLAB-8,w,8);
  ctx.restore();
  // grass top
  roundRect(ctx,x0-4,y-8,w+8,18,9);ctx.fillStyle='#7cc46e';ctx.fill();
  ctx.lineWidth=4;ctx.strokeStyle=INK;ctx.stroke();
  roundRect(ctx,x0,y,w,SLAB,14);ctx.stroke();
  // hanging vines
  ctx.strokeStyle='#4f9a5a';ctx.lineWidth=3;
  for(let x=x0+30,i=0;x<x1-20;x+=70,i++){
    const len=16+(i*37%28);ctx.beginPath();ctx.moveTo(x,y+SLAB-2);ctx.quadraticCurveTo(x+6,y+SLAB+len/2,x,y+SLAB+len);ctx.stroke();
    ctx.fillStyle='#5fae68';ctx.beginPath();ctx.ellipse(x+3,y+SLAB+len,5,3.5,0.5,0,TAU);ctx.fill();
  }
}

/* ---------- jump zone: little spring flowers on the ground before the fork ---------- */
function drawZone(x0,x1,t,active){
  const p=0.5+0.5*Math.sin(t*6);
  ctx.save();
  ctx.globalAlpha=active?0.75+0.25*p:0.6;
  roundRect(ctx,x0,LOW-4,x1-x0,22,11);ctx.fillStyle='#ffd84a';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=INK;ctx.stroke();
  for(let x=x0+34;x<x1-20;x+=64){
    const b=active?Math.sin(t*8+x*0.04)*4:0;
    ctx.beginPath();ctx.moveTo(x-16,LOW+12+b-8);ctx.lineTo(x,LOW-4+b-8);ctx.lineTo(x+16,LOW+12+b-8);
    ctx.lineWidth=7;ctx.strokeStyle=INK;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();
    ctx.lineWidth=3.5;ctx.strokeStyle='#fff';ctx.stroke();
  }
  ctx.restore();
}

/* ---------- signpost with two arrows (upper path / lower path) ---------- */
function arrowBoard(cx,cy,ang,letter,state,t){
  ctx.save();ctx.translate(cx,cy);
  let wob=0;if(state==='good')wob=Math.sin(t*14)*0.06;
  ctx.rotate(ang+wob);
  const w=128,h=70,tip=30;
  ctx.beginPath();ctx.moveTo(-w/2,-h/2);ctx.lineTo(w/2-tip,-h/2);ctx.lineTo(w/2,0);ctx.lineTo(w/2-tip,h/2);ctx.lineTo(-w/2,h/2);ctx.closePath();
  ctx.fillStyle=state==='good'?'#d9f7cf':state==='dim'?'#e7e2d8':'#fff7e6';ctx.fill();
  ctx.lineWidth=state==='good'?7:4.5;ctx.strokeStyle=state==='good'?'#3fb068':INK;ctx.stroke();
  ctx.rotate(-(ang+wob));
  ctx.fillStyle=state==='dim'?'#9aa3b5':INK;ctx.font=LETTER_FONT;ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(letter,-10*Math.cos(ang),2-10*Math.sin(ang));
  ctx.restore();
}
function drawSign(x,upL,lowL,upState,lowState,t){
  // post
  ctx.fillStyle='#a8743f';ctx.strokeStyle=INK;ctx.lineWidth=4;
  roundRect(ctx,x-8,LOW-215,16,220,6);ctx.fill();ctx.stroke();
  arrowBoard(x+30,LOW-176,-0.5,upL,upState,t);
  arrowBoard(x+30,LOW-86,0.12,lowL,lowState,t);
}

/* ---------- hydrangea flower (the one that says the sound) ---------- */
const FLOWER_COLS=[
  {base:'#6f8de8',pet:['#8aa6f2','#a9bdfa','#7d9cf0'],mid:'#e8eeff'},
  {base:'#9a7ddc',pet:['#b39ae9','#c8b6f3','#a68be4'],mid:'#f3edff'},
  {base:'#e57fa8',pet:['#f39cbe','#f8bfd5','#ec8fb4'],mid:'#fff0f6'}
];
const FLORETS=(()=>{const a=[];const n=9;for(let i=0;i<n;i++){const r=Math.sqrt((i+0.5)/n),an=i*2.399963;a.push({x:Math.cos(an)*r,y:Math.sin(an)*r,k:i%3,rot:i*0.7});}return a;})();
function drawFlower(x,y,R,col,open,t,glow){
  ctx.save();ctx.translate(x,y);
  if(glow){const p=0.5+0.5*Math.sin(t*4);ctx.fillStyle=`rgba(255,250,210,${0.45+0.25*p})`;ctx.beginPath();ctx.arc(0,0,R+14+p*6,0,TAU);ctx.fill();}
  // leaves
  ctx.fillStyle='#5fae68';ctx.strokeStyle=INK;ctx.lineWidth=3;
  ctx.beginPath();ctx.ellipse(-R*0.75,R*0.78,R*0.55,R*0.26,-0.5,0,TAU);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.ellipse(R*0.75,R*0.78,R*0.55,R*0.26,0.5,0,TAU);ctx.fill();ctx.stroke();
  // ball
  ctx.beginPath();ctx.arc(0,0,R,0,TAU);ctx.fillStyle=col.base;ctx.fill();ctx.lineWidth=4;ctx.strokeStyle=INK;ctx.stroke();
  const pr=R*(open?0.46:0.42);
  ctx.save();ctx.beginPath();ctx.arc(0,0,R-2,0,TAU);ctx.clip();
  for(const f of FLORETS){
    const fx=f.x*R*0.7,fy=f.y*R*0.7;
    ctx.save();ctx.translate(fx,fy);ctx.rotate(f.rot+(open?Math.sin(t*3+f.rot)*0.12:0));
    ctx.fillStyle=col.pet[f.k];ctx.strokeStyle='rgba(31,42,68,.28)';ctx.lineWidth=1.5;
    for(let k=0;k<4;k++){ctx.rotate(TAU/4);ctx.beginPath();ctx.ellipse(pr*0.5,0,pr*0.52,pr*0.4,0,0,TAU);ctx.fill();ctx.stroke();}
    ctx.fillStyle=col.mid;ctx.beginPath();ctx.arc(0,0,pr*0.2,0,TAU);ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  // shine
  ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.ellipse(-R*0.35,-R*0.45,R*0.28,R*0.16,-0.6,0,TAU);ctx.fill();
  ctx.restore();
}
/* little music-note badge that floats over a flower that hasn't sung yet */
function drawNote(x,y,t){
  const b=Math.sin(t*5)*4;
  ctx.save();ctx.translate(x,y+b);
  ctx.beginPath();ctx.arc(0,0,17,0,TAU);ctx.fillStyle='#fff';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=INK;ctx.stroke();
  ctx.fillStyle=INK;ctx.font='800 22px "Baloo 2", sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('♪',0,2);
  ctx.restore();
}

/* ---------- stars ---------- */
function starPath(g,x,y,r,rot){
  g.beginPath();
  for(let i=0;i<10;i++){const a=rot-Math.PI/2+i*Math.PI/5,rr=i%2?r*0.48:r;g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}
  g.closePath();
}
function drawStar(x,y,r,rot,alpha){
  ctx.save();ctx.globalAlpha=alpha==null?1:alpha;
  starPath(ctx,x,y,r,rot);ctx.fillStyle='#ffc83d';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=INK;ctx.stroke();
  ctx.fillStyle='rgba(255,255,255,.6)';ctx.beginPath();ctx.arc(x-r*0.22,y-r*0.25,r*0.18,0,TAU);ctx.fill();
  ctx.restore();
}

/* ---------- goal arch ---------- */
function drawGoal(x,t){
  ctx.save();ctx.lineWidth=5;ctx.strokeStyle=INK;
  ctx.fillStyle='#e5544a';
  roundRect(ctx,x-110,LOW-250,22,255,8);ctx.fill();ctx.stroke();
  roundRect(ctx,x+88,LOW-250,22,255,8);ctx.fill();ctx.stroke();
  roundRect(ctx,x-140,LOW-280,280,34,12);ctx.fill();ctx.stroke();
  roundRect(ctx,x-118,LOW-226,236,20,8);ctx.fill();ctx.stroke();
  // board
  roundRect(ctx,x-62,LOW-246,124,46,10);ctx.fillStyle='#fff7e6';ctx.fill();ctx.stroke();
  ctx.fillStyle=INK;ctx.font='800 34px "Baloo 2", sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('GOAL',x,LOW-221);
  // hydrangea garland
  for(let i=0;i<7;i++){const c=FLOWER_COLS[i%3];drawFlower(x-120+i*40,LOW-284+Math.sin(t*3+i)*2,14,c,true,t);}
  ctx.restore();
}

/* ---------- the cat (side view, running right; hook tail like Nagasaki cats) ----------
   coat: {base, dark, light, line} · pose: {phase, air, vy, squash, expr} */
const DEFAULT_COAT={base:'#f4a259',dark:'#d0692f',light:'#fff1df',line:'#5a3422',stripes:true};
function drawCat(x,y,s,coat,pose){
  const C=coat||DEFAULT_COAT,ph=pose.phase||0,air=pose.air,sq=pose.squash||0;
  ctx.save();ctx.translate(x,y);ctx.scale(s*(1+sq*0.25),s*(1-sq*0.25));
  ctx.lineJoin='round';ctx.lineCap='round';
  const bob=air?0:Math.abs(Math.sin(ph))*-4;
  const leg=(hx,hy,ang,len,far)=>{
    const fx=hx+Math.sin(ang)*len,fy=hy+Math.cos(ang)*len;
    ctx.strokeStyle=INK;ctx.lineWidth=13;ctx.beginPath();ctx.moveTo(hx,hy);ctx.lineTo(fx,fy);ctx.stroke();
    ctx.strokeStyle=far?C.dark:C.base;ctx.lineWidth=7.5;ctx.beginPath();ctx.moveTo(hx,hy);ctx.lineTo(fx,fy);ctx.stroke();
    ctx.fillStyle=C.light;ctx.strokeStyle=INK;ctx.lineWidth=2.5;ctx.beginPath();ctx.ellipse(fx+3,fy,6,4,0,0,TAU);ctx.fill();ctx.stroke();
  };
  let a1,a2,a3,a4;
  if(air){const up=pose.vy<0;a1=up?0.9:0.5;a2=up?0.7:0.3;a3=up?-0.8:-0.5;a4=up?-0.6:-0.3;}
  else{a1=Math.sin(ph)*0.8;a2=Math.sin(ph+Math.PI)*0.8;a3=Math.sin(ph+0.6)*0.8;a4=Math.sin(ph+0.6+Math.PI)*0.8;}
  ctx.translate(0,bob);
  // far legs
  leg(20,-24,a2,22,true);leg(-22,-24,a4,22,true);
  // tail with the hook
  const tw=air?-0.2:Math.sin(ph*0.5)*0.15;
  ctx.save();ctx.translate(-34,-34);ctx.rotate(tw);
  const tail=()=>{ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-18,-6,-26,-26,-20,-44);ctx.quadraticCurveTo(-16,-54,-8,-50);};
  ctx.strokeStyle=INK;ctx.lineWidth=14;tail();ctx.stroke();
  ctx.strokeStyle=C.base;ctx.lineWidth=8.5;tail();ctx.stroke();
  if(C.stripes){ctx.strokeStyle=C.dark;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-14,-10);ctx.lineTo(-21,-14);ctx.moveTo(-21,-24);ctx.lineTo(-27,-27);ctx.moveTo(-21,-38);ctx.lineTo(-27,-38);ctx.stroke();}
  ctx.restore();
  // body
  ctx.beginPath();ctx.ellipse(0,-32,38,19,0,0,TAU);ctx.fillStyle=C.base;ctx.fill();
  ctx.save();ctx.clip();
  ctx.fillStyle=C.light;ctx.beginPath();ctx.ellipse(6,-16,26,10,0,0,TAU);ctx.fill();
  if(C.stripes){ctx.strokeStyle=C.dark;ctx.lineWidth=5;for(const sx of[-20,-6,8]){ctx.beginPath();ctx.moveTo(sx-4,-52);ctx.quadraticCurveTo(sx+2,-40,sx-2,-30);ctx.stroke();}}
  ctx.restore();
  ctx.lineWidth=4.2;ctx.strokeStyle=INK;ctx.beginPath();ctx.ellipse(0,-32,38,19,0,0,TAU);ctx.stroke();
  // near legs
  leg(22,-22,a1,23,false);leg(-20,-22,a3,23,false);
  // head
  ctx.save();ctx.translate(38,-50);ctx.rotate(air?(pose.vy<0?-0.12:0.1):Math.sin(ph*2)*0.03);
  const ear=(px,tilt)=>{ctx.save();ctx.translate(px,-14);ctx.rotate(tilt);
    ctx.beginPath();ctx.moveTo(-9,4);ctx.lineTo(0,-16);ctx.lineTo(9,4);ctx.closePath();ctx.fillStyle=C.base;ctx.fill();ctx.lineWidth=4;ctx.strokeStyle=INK;ctx.stroke();
    ctx.beginPath();ctx.moveTo(-4,2);ctx.lineTo(0,-8);ctx.lineTo(4,2);ctx.closePath();ctx.fillStyle='#f6a5b5';ctx.fill();ctx.restore();};
  ear(-9,-0.25);ear(9,0.25);
  ctx.beginPath();ctx.ellipse(0,0,23,20,0,0,TAU);ctx.fillStyle=C.base;ctx.fill();
  ctx.save();ctx.clip();
  if(C.stripes){ctx.strokeStyle=C.dark;ctx.lineWidth=3.5;ctx.beginPath();ctx.moveTo(-4,-20);ctx.lineTo(-2,-11);ctx.moveTo(4,-20);ctx.lineTo(4,-12);ctx.stroke();}
  ctx.fillStyle=C.light;ctx.beginPath();ctx.ellipse(12,8,13,10,0,0,TAU);ctx.fill();
  ctx.restore();
  ctx.lineWidth=4.2;ctx.strokeStyle=INK;ctx.beginPath();ctx.ellipse(0,0,23,20,0,0,TAU);ctx.stroke();
  // face
  const ex=9,ey=-3;
  ctx.fillStyle=INK;ctx.strokeStyle=INK;ctx.lineWidth=3;
  if(pose.expr==='happy'){ctx.beginPath();ctx.arc(ex,ey+2,5,Math.PI*1.1,Math.PI*1.9);ctx.stroke();}
  else if(pose.expr==='oops'){ctx.beginPath();ctx.moveTo(ex-4,ey-4);ctx.lineTo(ex+4,ey+4);ctx.moveTo(ex+4,ey-4);ctx.lineTo(ex-4,ey+4);ctx.stroke();}
  else{ctx.beginPath();ctx.ellipse(ex,ey,4.2,5.6,0,0,TAU);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(ex+1.4,ey-2,1.6,0,TAU);ctx.fill();}
  ctx.fillStyle='#f07f93';ctx.beginPath();ctx.moveTo(20,2);ctx.lineTo(25,2);ctx.lineTo(22.5,5.5);ctx.closePath();ctx.fill();
  ctx.strokeStyle=INK;ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(22.5,6);ctx.quadraticCurveTo(21,11,16,10);ctx.stroke();
  if(pose.expr==='oops'){ctx.beginPath();ctx.arc(17,14,3,0,TAU);ctx.stroke();}
  ctx.fillStyle='rgba(240,127,147,.45)';ctx.beginPath();ctx.ellipse(6,9,5,3,0,0,TAU);ctx.fill();
  ctx.restore();
  ctx.restore();
}

/* ---------- the letter badge: pops up over the cat after each choice ---------- */
function drawBadge(x,y,letter,ok,k){
  const s=easeOutBack(clamp(k,0,1));
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  roundRect(ctx,-48,-48,96,96,24);ctx.fillStyle='#fff';ctx.fill();
  ctx.lineWidth=7;ctx.strokeStyle=ok?'#3fb068':'#ff7a3d';ctx.stroke();
  ctx.fillStyle=ok?'#257a45':'#c7521c';ctx.font=LETTER_FONT;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(letter,0,0);
  // little speaker mark: "this is the sound you heard"
  ctx.beginPath();ctx.arc(38,-38,15,0,TAU);ctx.fillStyle=ok?'#3fb068':'#ff7a3d';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=INK;ctx.stroke();
  ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(31,-42);ctx.lineTo(35,-42);ctx.lineTo(41,-47);ctx.lineTo(41,-29);ctx.lineTo(35,-34);ctx.lineTo(31,-34);ctx.closePath();ctx.fill();
  ctx.restore();
}

export function hills(c,t,scroll=0){
 ctx=c;
 if(!BG.sky)buildBackground();
 drawBackground(scroll,t);
}
export function bloom(x,y,r,t,i=0){drawFlower(x,y,r,FLOWER_COLS[i%3],true,t,false)}
export function runner(x,y,t,air){drawCat(x,y,1.2,null,{phase:t*10,air,vy:-1})}
export {drawTerrace};

export {drawStar,drawCat};
