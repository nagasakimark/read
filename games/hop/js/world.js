"use strict";
/* ============================== THEMES ============================== */
const THEMES={
  morning:{sky:['#8ccbea','#cfe9ef','#f7efd9'],sun:{x:.8,y:86,r:34,c:'#fff3c4'},hillFar:'#a8c8c6',hillNear:'#86b4a2',
    houses:['#f4ece2','#e9ddd0','#dde6ec','#f1e0cc','#e8e2f0'],roofs:['#7d6a60','#65788a','#9b5f50','#6e6a82'],
    water:['#b3dcd6','#5fa7a3','#2f7c80'],streak:'#eafaf7',wall:'#a39888',wallDark:'#6e6558',coping:'#c7bdad',moss:'#6f8757',
    stoneTop:'#dcd5c8',stoneSide:'#9a9185',stoneDark:'#5e574e',bridge:'#a9a093',fog:'#cfe6ea',fogAmt:.75,leaf:'#8cbf5a',leafDark:'#5e9a45',clouds:true},
  day:{sky:['#5fb4e6','#a9daf2','#e6f5f5'],sun:{x:.64,y:58,r:30,c:'#fffbe0'},hillFar:'#9cc3b8',hillNear:'#6fa98b',
    houses:['#f6f1ea','#ece2d6','#dfe9ef','#f4e4cf','#ebe5f2'],roofs:['#6e5d55','#5a6f84','#9b5f50','#5f5b76'],
    water:['#9fd8d0','#3f9c98','#1f6f75'],streak:'#effcfa',wall:'#ab9f8f',wallDark:'#6f6659',coping:'#cfc5b5',moss:'#6a8a52',
    stoneTop:'#e2dccf',stoneSide:'#9f968a',stoneDark:'#5e574e',bridge:'#b0a699',fog:'#c8e6ee',fogAmt:.7,leaf:'#7fbf4f',leafDark:'#4f9140',clouds:true},
  afternoon:{sky:['#79b3d9','#cfe3e6','#fbe7c2'],sun:{x:.2,y:112,r:38,c:'#ffe7a6'},hillFar:'#b3c1b4',hillNear:'#8aa991',
    houses:['#f5eadb','#ecdcc6','#e2e6e2','#f3dcc2','#e9e0ea'],roofs:['#7d624f','#5f6f7d','#a15c46','#6c6178'],
    water:['#cfe0cf','#6aa39b','#3a7676'],streak:'#fff6e2',wall:'#ad9f89',wallDark:'#6f6456',coping:'#d4c7b1',moss:'#71844f',
    stoneTop:'#e6dccb',stoneSide:'#a59884',stoneDark:'#62584b',bridge:'#b3a791',fog:'#efe5cc',fogAmt:.72,leaf:'#93b957',leafDark:'#65903f',clouds:true},
  sunset:{sky:['#4d5aa8','#e98f7a','#ffd29a'],sun:{x:.5,y:186,r:48,c:'#ffcf80'},hillFar:'#8f7aa3',hillNear:'#6b5f86',
    houses:['#e9c9b8','#dcb8b0','#c9b7c9','#e8c2a4','#d4bfd0'],roofs:['#5b4450','#4a4d6a','#7a4040','#51466a'],
    water:['#f3bf9e','#9a85a6','#4e517f'],streak:'#ffe2c6',wall:'#9d8a86',wallDark:'#5f5055',coping:'#bfa8a0',moss:'#6d6f55',
    stoneTop:'#dcc4b6',stoneSide:'#957f7a',stoneDark:'#54464a',bridge:'#a38f8a',fog:'#f2b797',fogAmt:.7,leaf:'#7a9a55',leafDark:'#556f3f',vignette:.25,lamps:true},
  night:{sky:['#0f1638','#26306a','#4a4282'],moon:{x:.8,y:78,r:26},stars:true,hillFar:'#2d3566',hillNear:'#212a52',
    houses:['#3a3f6a','#343962','#40406e'],roofs:['#1c2040','#232748'],windows:true,
    water:['#4a4f8a','#1e2b52','#101a36'],streak:'#ffd79a',wall:'#5d5a6e',wallDark:'#34324a',coping:'#76738b',moss:'#3f4a4c',
    stoneTop:'#b2afc2',stoneSide:'#6d6a80',stoneDark:'#3a3850',bridge:'#7d7a90',fog:'#2c3468',fogAmt:.78,leaf:'#3f5f4a',leafDark:'#2d4639',vignette:.4,lanterns:true,lamps:true}
};
for(const k in THEMES){const T=THEMES[k];T.name=k;T.c={};['wall','wallDark','coping','moss','stoneTop','stoneSide','stoneDark','bridge','fog','streak'].forEach(n=>T.c[n]=hex(T[n]));}

/* ============================== WORLD CONSTANTS ============================== */
const W=Math.max(1280,Math.min(1644,Math.round(720*innerWidth/innerHeight))),H=720,HY=212,F=539,CAM_BACK=3.5,CAM_Y=2.8;
const ROW_DZ=2.3,TOP_Y=0.28,STONE_R=0.56,RIVAL_R=0.46,RIVAL_X=3.32;
const RH=4.8,WALL_H=3.5,SLAB_TOP=0.22,CAT_H=0.82;
let ROWS=10;            // stones per level
let FZ=(ROWS+1)*ROW_DZ,ZB=FZ+2.7;   // finish slab and landmark; pushed far away in River Run

const cam={x:0,y:CAM_Y,z:-CAM_BACK};
function P(x,y,z){const dz=z-cam.z;if(dz<0.12)return null;const s=F/dz;return{x:W/2+(x-cam.x)*s,y:HY+(cam.y-y)*s,s,dz};}
function gEll(x,y,z,rx,rz){const c=P(x,y,z),n=P(x,y,z-rz),f=P(x,y,z+rz);if(!c||!n||!f)return null;return{x:c.x,y:(n.y+f.y)/2,rx:rx*c.s,ry:Math.max(0.4,(n.y-f.y)/2),s:c.s,dz:c.dz};}
function fogF(dz,T){return clamp((dz-7)/55,0,1)*T.fogAmt;}
function poly(pts,fill){const p=[];for(const a of pts){const q=P(a[0],a[1],a[2]);if(!q)return false;p.push(q);}ctx.beginPath();ctx.moveTo(p[0].x,p[0].y);for(let i=1;i<p.length;i++)ctx.lineTo(p[i].x,p[i].y);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}return true;}

/* ============================== CANVAS ============================== */
const cv=$('#cv');
let ctx=cv.getContext('2d');          // pointed at the scenery cache while that is being drawn
const stage=$('#stage');
let viewScale=1;
/* Picture quality. The canvas is drawn at one of these pixel scales (1 = one canvas
   pixel per screen pixel of the 1280x720 stage). 'auto' starts sharp and steps down
   on computers that can't keep up, and remembers the step for next time. */
function gfxLevels(){
  const dpr=Math.min(2,window.devicePixelRatio||1),l=[dpr];
  if(dpr>1.01)l.push(1);
  [0.85,0.72,0.6].forEach(v=>{if(v<l[l.length-1]-0.01)l.push(v);});
  return l;
}
const GFX={i:0,n:0,sum:0,bad:0,good:0,floor:0,fn:0};
function gfxIndex(){
  const L=gfxLevels();
  if(save.gfx==='high')return 0;
  if(save.gfx==='fast')return L.length-1;
  return clamp(GFX.i,0,L.length-1);
}
function fit(){
  stage.style.width=cv.style.width=W+"px";
  const vw=window.innerWidth||1280,vh=window.innerHeight||720;
  const s=Math.min(vw/W,vh/H);viewScale=s;
  stage.style.transform=`translate(${(vw-W*s)/2}px,${(vh-H*s)/2}px) scale(${s})`;
  const q=gfxLevels()[gfxIndex()];
  const bw=Math.round(Math.min(2560,W*s*q)),bh=Math.round(bw*H/W);
  if(cv.width!==bw||cv.height!==bh){cv.width=bw;cv.height=bh;}
}
/* start one step sharper than last time, so a computer that got faster (or a
   one-off slow moment) doesn't stay blurry forever */
GFX.i=Math.max(0,(save.gfxBudget|0)-1);
/* Called every frame with the time since the last frame.
   - Cheap frames (scenery copied from the cache) show how fast the screen/browser lets
     us go at best: 16.7 ms on a normal 60 Hz screen, 33 ms with a 30 Hz screen or
     Chrome's battery saver. That is the "floor".
   - Full frames (camera moving) are the slow ones. Only if they are well above the
     floor is the computer struggling, and the resolution steps down.
   - A level that has run well for a while is remembered, so the sharper start sticks. */
function gfxSample(ms,full){
  if(save.gfx!=='auto'||document.hidden||ms>200)return;
  if(G.screen!=='play'){GFX.n=0;GFX.sum=0;return;}
  // floor = the low end of cheap-frame times (follows fast frames quickly, slow ones slowly)
  if(!full){GFX.fn++;GFX.floor=GFX.fn===1?ms:GFX.floor+(ms-GFX.floor)*(ms<GFX.floor?0.3:0.01);return;}
  if(GFX.fn<30)return;                             // don't judge until the floor is known
  GFX.n++;GFX.sum+=ms;
  if(GFX.n<45)return;
  const avg=GFX.sum/GFX.n;GFX.n=0;GFX.sum=0;
  const limit=Math.max(24,GFX.floor*1.4);         // ~40 fps on a 60 Hz screen
  if(avg>limit){GFX.bad++;GFX.good=0;}else{GFX.bad=0;GFX.good++;}
  if(GFX.bad>=2&&GFX.i<gfxLevels().length-1){
    GFX.i++;GFX.bad=0;save.gfxBudget=GFX.i;persist();fit();
  }else if(GFX.good>=4&&(save.gfxBudget|0)>GFX.i){
    save.gfxBudget=GFX.i;persist();              // this sharper level is fine here: keep it
  }
}
window.addEventListener('resize',fit);

/* ============================== SPRITES ============================== */

function makeCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
// The distant, planted shore is cached while the player considers a sound.
const SC={cv:null,g:null,key:'',still:0,lx:NaN,ly:NaN,lz:NaN};
function oval(x,y,w,h,color,angle=0){
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,angle,0,TAU);ctx.fill();
}
function drawScenery(T){
  const night=T.name==='night', dusk=T.name==='sunset';
  const water=ctx.createLinearGradient(0,HY,0,H);
  water.addColorStop(0,night?'#4776a7':dusk?'#f9ae92':'#77e9df');
  water.addColorStop(1,night?'#193b6d':'#009db6');
  ctx.fillStyle=water;ctx.fillRect(0,HY,W,H);
  // Rounded hills, willows and cattails. Leave the centre open for the flower.
  ctx.save();ctx.beginPath();ctx.rect(0,0,W,HY);ctx.clip();
  for(let i=-1;i<10;i++){
    const x=i*W/8-cam.x*3;
    oval(x,HY,154,52+34*Math.sin(i*4),'#7ad6ba');
    oval(x+60,HY,126,40+24*Math.cos(i*3),'#39b497');
  }
  ctx.restore();
  for(const side of [-1,1]){
    ctx.save();ctx.translate(side<0?0:W,HY);ctx.scale(-side,1);
    for(const [x,h] of [[W*.21,82],[W*.12,128],[32,164]]){
      ctx.fillStyle='#996046';ctx.fillRect(x-10,-h,20,h);
      for(let j=-2;j<=2;j++){
        const y=-h+j*j*9;
        oval(x+j*24,y,28,51,j%2?'#088b79':'#16a87b');
        oval(x+j*24,y-17,26,35,j%2?'#39be7c':'#65d875');
      }
    }
    oval(12,0,W*.34,19,'#24986e');oval(12,-6,W*.34,16,'#9cdb53');
    for(let i=0;i<18;i++){
      const x=12+i*W*.016,h=25+hash(i,7)*42;
      oval(x,-14,6,h*.62,-side===1?'#128965':'#159869',Math.sin(i)*.5);
      if(i%3===1){
        ctx.fillStyle='#226d54';ctx.fillRect(x,-h,4,h);
        oval(x+2,-h,7,18,'#ad5736');
      }
    }
    ctx.restore();
  }
  if(dusk||night){ctx.fillStyle=night?'#13245588':'#fb775339';ctx.fillRect(0,0,W,HY+23);}
  drawPondEdges(T);
}
function sceneryCached(T,k){
  const key=[cam.x,cam.y,cam.z,G.sceneId,T.name,cv.width,cv.height,G.dest,FZ].join('|');
  if(!SC.cv||SC.cv.width!==cv.width||SC.cv.height!==cv.height){SC.cv=makeCanvas(cv.width,cv.height);SC.g=SC.cv.getContext('2d');SC.key='';}
  if(key!==SC.key){
    const g=SC.g;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,SC.cv.width,SC.cv.height);g.setTransform(k,0,0,k,0,0);
    const main=ctx;ctx=g;
    try{drawScenery(T);}finally{ctx=main;}
    SC.key=key;
  }
  ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(SC.cv,0,0);ctx.setTransform(k,0,0,k,0,0);
}
let lastFrameFull=true;
function render(){
  const k=cv.width/W;ctx.setTransform(k,0,0,k,0,0);
  const T=G.T;
  drawSky(T);
  const still=cam.x===SC.lx&&cam.y===SC.ly&&cam.z===SC.lz;
  SC.lx=cam.x;SC.ly=cam.y;SC.lz=cam.z;SC.still=still?SC.still+1:0;
  if(SC.still>=2){sceneryCached(T,k);lastFrameFull=false;}
  else{drawScenery(T);lastFrameFull=true;}
  // moving things on the water, drawn over the scenery
  drawWaterLife(T);
  drawHeartTwinkle();
  // sorted world drawables
  const D=[];
  const zmin=cam.z+0.25,zmax=cam.z+42;
  const addStone=s=>{
    if(s.z<=zmin||s.z>=zmax||s.gone&&s.sink>=1)return;
    D.push({z:s.z,f:()=>{
      const distance=s.z-cam.z;
      if(distance>17&&!s.active)return;
      if(distance<7||s.active)return drawStone(s,T);
      ctx.save();ctx.globalAlpha=clamp(1-(distance-7)/10,0,1);
      drawStone(s,T);ctx.restore();
    }});
  };
  G.starts.forEach((s,i)=>{if(i===0||G.rivals.length)addStone(s);});
  G.rows.forEach(r=>{r.stones.forEach(addStone);if(G.rivals.length)r.rival.forEach(addStone);});
  if(G.mode!=='run')D.push({z:FZ,f:()=>drawFlower()});
  const cats=[G.player].concat(G.rivals);
  cats.forEach(c=>{if(c.z>zmin-0.2)D.push({z:c.z-0.06,f:()=>drawCatWorld(c,T)});});
  G.parts.forEach(p=>{if(p.z>zmin)D.push({z:p.z-0.07,f:()=>drawDrop(p)});});
  D.sort((a,b)=>b.z-a.z);
  for(const d of D)d.f();
  // labels on top of the sorted scene would ignore occlusion; they are drawn inside drawStone instead
  drawScreenParts();
}
/* The darker edges at sunset and night. Blending a full-screen gradient over the canvas
   every frame was the most expensive single draw, so it is a CSS layer over the canvas
   instead (same centre and radii), which the browser composites almost for free. */
function syncVignette(T){
  const v=$('#vig');if(!v)return;
  v.style.background=T.vignette?`radial-gradient(circle at ${W/2}px ${H*.55}px, rgba(10,10,40,0) ${H*.35}px, rgba(10,10,40,${T.vignette}) ${H*.95}px)`:'none';
}
function drawSky(T){
  const g=ctx.createLinearGradient(0,0,0,HY+20);g.addColorStop(0,T.sky[0]);g.addColorStop(0.6,T.sky[1]);g.addColorStop(1,T.sky[2]);
  ctx.fillStyle=g;ctx.fillRect(0,0,W,HY+30);
  if(T.stars){const R=mulberry(3);for(let i=0;i<90;i++){const a=.35+.65*Math.abs(Math.sin(G.time*1.3+i));ctx.fillStyle=`rgba(255,255,240,${a*.8})`;ctx.fillRect(R()*W,R()*HY*.8,R()<.2?2.4:1.5,R()<.2?2.4:1.5);}}
  if(T.sun){const sx=T.sun.x*W,sy=T.sun.y;const h=ctx.createRadialGradient(sx,sy,T.sun.r*.6,sx,sy,T.sun.r*3.4);h.addColorStop(0,'rgba(255,248,210,.75)');h.addColorStop(1,'rgba(255,248,210,0)');ctx.fillStyle=h;ctx.fillRect(sx-T.sun.r*3.5,sy-T.sun.r*3.5,T.sun.r*7,T.sun.r*7);
    ctx.fillStyle=T.sun.c;ctx.beginPath();ctx.arc(sx,sy,T.sun.r,0,TAU);ctx.fill();}
  if(T.moon){const mx=T.moon.x*W,my=T.moon.y;const h=ctx.createRadialGradient(mx,my,10,mx,my,90);h.addColorStop(0,'rgba(255,240,200,.35)');h.addColorStop(1,'rgba(255,240,200,0)');ctx.fillStyle=h;ctx.fillRect(mx-90,my-90,180,180);
    ctx.fillStyle='#fff3cf';ctx.beginPath();ctx.arc(mx,my,T.moon.r,0,TAU);ctx.fill();ctx.fillStyle=T.sky[0];ctx.beginPath();ctx.arc(mx+11,my-7,T.moon.r*.85,0,TAU);ctx.fill();}
  if(T.clouds){for(let i=0;i<5;i++){const cx=((G.time*(5+i*1.7)+i*330)%(W+360))-180,cy=38+i*27;ctx.fillStyle='rgba(255,255,255,.75)';ctx.beginPath();
    ctx.ellipse(cx,cy,56,15,0,0,TAU);ctx.ellipse(cx-28,cy+4,32,12,0,0,TAU);ctx.ellipse(cx+26,cy-6,34,15,0,0,TAU);ctx.fill();}}
}
function clipOpenWater(){
  const zn=cam.z+0.15,far=cam.z+140;
  let pts;
  if(G.dest==='steps'){const zs=FZ+0.75,xi=RH-1.25;
    pts=[[-RH,zn],[-RH,zs],[-xi,zs],[-xi,far],[xi,far],[xi,zs],[RH,zs],[RH,zn]];}
  else{const zf=G.dest?ZB-0.5:far;pts=[[-RH,zn],[-RH,zf],[RH,zf],[RH,zn]];}
  ctx.beginPath();let first=true;
  for(const[x,z]of pts){const q=P(x,0,Math.max(z,zn));if(!q)continue;if(first){ctx.moveTo(q.x,q.y);first=false;}else ctx.lineTo(q.x,q.y);}
  ctx.closePath();ctx.clip();
}
/* ============================== KOI ==============================
   Low-poly koi seen from above, a little under the surface. The body is a strip of
   flat-shaded facets along a spine that swings in an S as the fish swims; fins and a
   forked tail are separate translucent triangles. Varieties are the classic ones. */
const KOI_TYPES=[
  {name:'kohaku', base:'#fbf3e8', patch:'#e0432e', fin:'#fff8f0', cover:.45},
  {name:'sanke',  base:'#fbf3e8', patch:'#e0432e', spot:'#2b2a33', fin:'#fff8f0', cover:.35},
  {name:'ogon',   base:'#f0b23a', patch:'#ffd977', fin:'#ffe5a3', cover:.3},
  {name:'showa',  base:'#2b2a33', patch:'#e0432e', spot:'#fbf3e8', fin:'#5b5a66', cover:.4},
  {name:'chagoi', base:'#ff8a3d', patch:'#ffc48f', fin:'#ffd7b0', cover:.3},
  {name:'yamabuki',base:'#ffd04a', patch:'#fff1c2', fin:'#fff1c2', cover:.25}
];
KOI_TYPES.forEach(t=>{['base','patch','spot','fin'].forEach(n=>{if(t[n])t[n+'C']=hex(t[n]);});});
// spine from nose (u>0) to tail root, in metres, with the body's half-width at each point
const KS=1.25,KOI_U=[0.31,0.23,0.12,0.0,-0.11,-0.2,-0.25].map(v=>v*KS),KOI_W=[0.0,0.07,0.1,0.092,0.062,0.034,0.022].map(v=>v*KS);
function drawKoi(k,T){
  const ty=KOI_TYPES[k.pat||0],seed=k.seed||0;
  const ch=Math.cos(k.h),sh=Math.sin(k.h);                 // forward (x,z)
  const sw=G.time*(4.5+k.v*6)+k.ph;                        // swim beat speeds up with the fish
  // spine points with an S-shaped swing that grows towards the tail
  const n=KOI_U.length,c=[],L=[],R=[];
  for(let i=0;i<n;i++){
    const f=i/(n-1),d=Math.sin(sw-f*2.6)*0.065*KS*f*f;
    const cx=k.x+ch*KOI_U[i]-sh*d,cz=k.z+sh*KOI_U[i]+ch*d;
    c.push([cx,cz]);L.push([cx-sh*KOI_W[i],cz+ch*KOI_W[i]]);R.push([cx+sh*KOI_W[i],cz-ch*KOI_W[i]]);
  }
  const tailSwing=Math.sin(sw-3.1)*0.09,tc=c[n-1];
  const tdx=-ch+(-sh)*tailSwing*-1,tdz=-sh+ch*tailSwing;  // tail points back, swung sideways
  const tip=(len,side)=>[tc[0]+tdx*len-sh*side,tc[1]+tdz*len+ch*side];
  const tailL=tip(0.17*KS,0.11*KS),tailR=tip(0.17*KS,-0.11*KS),notch=tip(0.09*KS,0);
  const Y=-0.07,dz=k.z-cam.z,fog=fogF(dz,T);
  // the low camera would squash a flat fish into a sliver, so its plane is tipped
  // up towards the camera a little (further parts sit a touch higher)
  const pr=(pt,y)=>P(pt[0],y+(pt[1]-k.z)*0.55,pt[1]);
  const poly3=(pts,y)=>{const q=pts.map(p=>pr(p,y));if(q.some(v=>!v))return false;
    ctx.beginPath();ctx.moveTo(q[0].x,q[0].y);for(let i=1;i<q.length;i++)ctx.lineTo(q[i].x,q[i].y);ctx.closePath();return true;};
  // seen through a little water: tinted towards the water colour (more in the dark)
  const under=T.c.water1||(T.c.water1=hex(T.water[1])),tint=T.stars?0.38:T.vignette?0.26:0.18;
  const col=(rgbArr,shadeF,alpha)=>rgb(mix(mix(shade(rgbArr,shadeF),under,tint),T.c.fog,fog),alpha);
  // shadow on the riverbed (offset, soft) so the fish reads as under the surface
  ctx.save();ctx.translate(0,0);
  if(poly3([L[1],L[2],L[3],L[4],L[5],tailL,notch,tailR,R[5],R[4],R[3],R[2],R[1],c[0]].map(p=>[p[0]+0.04,p[1]-0.03]),-0.2)){
    ctx.fillStyle=`rgba(8,30,40,${(0.2*(1-fog)).toFixed(3)})`;ctx.fill();}
  // fins first (under the body): pectoral fins flap a little
  const flap=Math.sin(sw*0.7)*0.03;
  for(const sd of[1,-1]){
    const r=sd>0?L:R,base1=r[2],base2=r[3];
    // a short rounded paddle: four points angled back from the shoulder
    const out=(0.055+flap*0.6)*KS,back=0.05*KS;
    const f1=[base1[0]-sh*sd*out-ch*back*0.4,base1[1]+ch*sd*out-sh*back*0.4];
    const f2=[base1[0]-sh*sd*out*0.8-ch*back*1.25,base1[1]+ch*sd*out*0.8-sh*back*1.25];
    if(poly3([base1,f1,f2,base2],Y)){ctx.fillStyle=col(ty.finC,0,0.55);ctx.fill();}
  }
  // tail fin: two flat-shaded halves
  if(poly3([tc,tailL,notch],Y)){ctx.fillStyle=col(ty.finC,0.04,0.75);ctx.fill();}
  if(poly3([tc,notch,tailR],Y)){ctx.fillStyle=col(ty.finC,-0.1,0.75);ctx.fill();}
  // body facets: each segment is split along the spine; facets turned to the light are lighter
  const light=-sh*0.6+ch*0.8;  // which side faces the sun (fixed world direction)
  for(let i=0;i<n-1;i++){
    for(const sd of[1,-1]){
      const e=sd>0?L:R;
      const h1=hash(seed+i*3.1,sd>0?1:2),h2=hash(seed+i*5.7,sd>0?3:4);
      // which colour this facet is: base, patch, or (sanke/showa) a small dark/white spot
      let cc=ty.baseC;
      if(h1<ty.cover||(i===1&&hash(seed,9)<.5))cc=ty.patchC;
      if(ty.spotC&&h2<.18&&i>1)cc=ty.spotC;
      const lit=sd*light>0?0.1:-0.08;
      // two triangles per facet: outer edge a touch darker, so the body looks rounded
      if(poly3([c[i],e[i],e[i+1]],Y)){ctx.fillStyle=col(cc,lit-0.05,0.92);ctx.fill();}
      if(poly3([c[i],e[i+1],c[i+1]],Y)){ctx.fillStyle=col(cc,lit+0.04,0.92);ctx.fill();}
    }
  }
  // eyes, only when the fish is close enough to see them
  const head=pr(c[1],Y);
  if(head&&head.s>70){
    ctx.fillStyle=rgb(mix([25,25,35],T.c.fog,fog),0.85);
    for(const sd of[1,-1]){const ex=c[1][0]-sh*sd*0.05*KS+ch*0.02,ez=c[1][1]+ch*sd*0.05*KS+sh*0.02,q=pr([ex,ez],Y+0.01);
      if(q){ctx.beginPath();ctx.arc(q.x,q.y,Math.max(1,0.012*q.s),0,TAU);ctx.fill();}}
  }
  ctx.restore();
}

function drawWaterLife(T){
  ctx.save();clipOpenWater();
  // koi under the surface
  for(const k of G.koi){if(Math.abs(k.x)>2.5&&k.z-cam.z>=1&&k.z<=ZB-1)drawKoi(k,T);}
  // current streaks drifting downstream (none behind a bridge: it hides that water)
  ctx.lineCap='round';
  const zHide=G.dest&&G.dest!=='steps'?ZB-0.5:1e9;
  for(const s of G.streaks){
    const dz=s.z-cam.z;if(dz<0.6||s.z>zHide||s.z>ZB-0.5&&s.z<ZB+1.5)continue;
    const a=P(s.x-s.len/2,0,s.z),b=P(s.x+s.len/2,0,s.z);if(!a||!b)continue;
    const al=s.a*clamp(1-dz/45,0,1)*clamp(dz/2,0,1)*0.55;if(al<0.02)continue;
    ctx.strokeStyle=rgb(T.c.streak,al);ctx.lineWidth=Math.max(1,0.035*a.s);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  }
  // rings
  for(const r of G.rings){const u=r.t/r.max;const e=gEll(r.x,0,r.z,r.r*(0.6+u*1.2),r.r*(0.6+u*1.2));if(!e)continue;
    ctx.strokeStyle=`rgba(255,255,255,${(1-u)*0.6})`;ctx.lineWidth=Math.max(1,0.04*e.s);ctx.beginPath();ctx.ellipse(e.x,e.y,e.rx,e.ry,0,0,TAU);ctx.stroke();}
  ctx.restore();
}
// Pads at the channel edge move with the camera. Leave the middle clear for answers.
function drawPondEdges(T){
  for(const side of [-1,1]){
    for(let i=Math.floor(cam.z/2.6)+15;i>=Math.floor(cam.z/2.6);i--){
      const z=i*2.6+hash(i,side);
      const p=gEll(side*(RH+1.3+hash(i,side+6)*1.6),.02,z,1,.84);
      if(!p||p.dz<2||p.dz>19||p.x<-p.rx||p.x>W+p.rx)continue;
      ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.rx,Math.max(2,p.ry));
      ctx.fillStyle='#159479';ctx.beginPath();ctx.ellipse(0,.14,1,1,0,0,TAU);ctx.fill();
      ctx.fillStyle=i%2?'#78ca57':'#a6dd54';ctx.beginPath();ctx.moveTo(0,0);
      ctx.arc(0,0,1,.34,TAU);ctx.closePath();ctx.fill();
      if(i%3===0){
        for(let j=-1;j<=1;j++){
          ctx.fillStyle=j?'#ff92ac':'#fff1cf';ctx.beginPath();
          ctx.ellipse(j*.22,-.42,.2,.65,j*.55,0,TAU);ctx.fill();
        }
      }
      ctx.restore();
    }
  }
  G.heartHit=null;G.heartTw=null;
  const hz=ZB-3.6,hy=1.25;const hc=G.dest==='mega'?P(-RH,hy,hz):null;
  if(hc&&hc.dz<26){
    ctx.beginPath();const pts=[];
    for(let i=0;i<=40;i++){const t=i/40*TAU;const hx=16*Math.pow(Math.sin(t),3),hyy=13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t);
      const p=P(-RH,hy+hyy*0.022,hz+hx*0.024);if(!p)continue;pts.push(p);}
    if(pts.length>10){ctx.moveTo(pts[0].x,pts[0].y);pts.forEach(p=>ctx.lineTo(p.x,p.y));ctx.closePath();
      ctx.fillStyle=rgb(mix(hex('#e3b2a8'),T.c.fog,fogF(hc.dz,T)*.8));ctx.fill();ctx.strokeStyle=rgb(T.c.wallDark,.8);ctx.lineWidth=Math.max(1,.03*hc.s);ctx.stroke();
      let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;pts.forEach(p=>{x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y);});
      G.heartHit={x0:x0-8,x1:x1+8,y0:y0-8,y1:y1+8};
      G.heartTw={x:x1-4,y:y0+6};
    }
  }
}
function drawHeartTwinkle(){
  if(!G.heartTw||save.heart||G.screen!=='play')return;
  const tw=Math.sin(G.time*4)*.5+.5;ctx.fillStyle=`rgba(255,255,255,${.4+tw*.5})`;ctx.beginPath();ctx.arc(G.heartTw.x,G.heartTw.y,3+tw*3,0,TAU);ctx.fill();
}
// Course IDs are kept stable for saved progress.
const blooms={mega:'#ff659b',wood:'#ff795e',arch:'#ad81fa',steps:'#ffb431'};
function lily(x,y,w,h,angle,bright){
  ctx.save();ctx.translate(x,y);ctx.scale(w,h);ctx.rotate(angle);
  for(const [dy,color] of [[.17,'#087e72'],[0,bright?'#bce957':'#6fd466']]){
    ctx.beginPath();ctx.moveTo(.07,dy);ctx.arc(0,dy,1,.44,TAU);ctx.closePath();
    ctx.fillStyle=color;ctx.fill();
  }
  ctx.strokeStyle='#20885255';ctx.lineWidth=.042;ctx.lineCap='round';
  for(let i=1;i<6;i++){
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(.81*Math.cos(i),.81*Math.sin(i));ctx.stroke();
  }
  ctx.strokeStyle='#ffffff88';ctx.lineWidth=.075;ctx.beginPath();ctx.arc(0,0,.87,3.6,4.55);ctx.stroke();
  ctx.restore();
}
function drawFlower(){
  const p=gEll(0,SLAB_TOP,FZ,4.4,1.15);
  if(!p)return;
  lily(p.x,p.y,p.rx,p.ry,.28,true);
  const r=p.s*1.22, y=p.y-p.ry*.52;
  for(let j=-3;j<=3;j++){
    const angle=j*.43;
    oval(p.x+Math.sin(angle)*r,y-Math.cos(angle)*r,.48*r,r,blooms[G.dest],angle);
    oval(p.x+Math.sin(angle)*r*.77,y-Math.cos(angle)*r*.77,.34*r,.74*r,'#fff1d9',angle);
  }
  oval(p.x,y,r*.8,r*.29,'#ffb22d');
  oval(p.x,y-r*.08,r*.61,r*.17,'#ffdf65');
}
function drawStone(st,T){
  const top=st.top-st.sink*0.95+(st.wobble?Math.sin(st.wobble*30)*0.03:0);
  const Tt=gEll(st.x,top,st.z,st.r*0.9,st.r*0.9),B=gEll(st.x,0,st.z,st.r*1.06,st.r*1.06);
  if(!Tt||!B)return;
  const f=fogF(B.dz,T);
  // ripple ring (behind the stone)
  const ph=(G.time*0.55+st.seed)%1;const rr=gEll(st.x,0,st.z,st.r*(1.12+ph*0.5),st.r*(1.12+ph*0.5));
  if(rr){ctx.strokeStyle=`rgba(255,255,255,${((1-ph)*(.35*(1-f))).toFixed(3)})`;ctx.lineWidth=Math.max(1,0.03*rr.s);ctx.beginPath();ctx.ellipse(rr.x,rr.y,rr.rx,rr.ry,0,0,TAU);ctx.stroke();}
  ctx.save();
  if(st.sink>0){ctx.beginPath();ctx.rect(0,0,W,B.y+B.ry*0.35);ctx.clip();ctx.globalAlpha=1-st.sink*0.4;}
  lily(Tt.x,Tt.y,Tt.rx*1.15,Tt.ry*1.12,st.x<0?2.74:-.38,(st.active||st.good)&&st.word);
  ctx.restore();
  if(st.word&&st.labelA>0.01&&!st.sinking)drawLabel(st,Tt);else st.hit=null;
}
/* text width at 100px, per word (text width grows in step with the font size) */
const labelW={};
function wordW100(w){
  let v=labelW[w];if(v!=null)return v;
  ctx.font='700 100px Andika, "Comic Sans MS", sans-serif';v=ctx.measureText(w).width;
  // don't remember widths measured before the font has loaded
  if(!document.fonts||document.fonts.check('700 100px Andika'))labelW[w]=v;
  return v;
}
function drawLabel(st,Tt){
  const s=Tt.s;
  const letter=st.letter;
  let fs=letter?clamp(0.6*s,22,74):clamp(0.42*s,16,58);
  const w100=wordW100(st.word);
  let tw=w100*fs/100;
  const maxW=(letter?1.19:1.32)*s;
  if(tw+fs*0.7>maxW){const k=maxW/(tw+fs*0.7);fs*=k;tw=w100*fs/100;}
  fs=Math.round(fs*2)/2;
  ctx.font=`700 ${fs}px Andika, "Comic Sans MS", sans-serif`;
  const ph=letter?fs*1.25:fs*1.3,pw=Math.max(tw+fs*0.75,ph*1.05);
  const cx=Tt.x,cy=Tt.y-ph*0.49-Tt.ry*0.2;
  const hov=G.hover===st&&G.accept;
  let sc=easeOutBack(clamp(st.labelT,0,1))*(hov?1.1:1);
  if(st.hint)sc*=1+Math.sin(G.time*8)*0.05;
  ctx.save();ctx.globalAlpha=clamp(st.labelA,0,1);ctx.translate(cx,cy);ctx.scale(sc,sc);
  const r=ph*.38;
  if(st.hint){ctx.shadowColor='rgba(255,200,61,.95)';ctx.shadowBlur=24;}
  rr(-pw/2,-ph/2+3,pw,ph,r);ctx.fillStyle='rgba(20,30,50,.35)';ctx.fill();ctx.shadowBlur=0;
  rr(-pw/2,-ph/2,pw,ph,r);ctx.fillStyle=st.good?'#dff6e7':'#fffdf6';ctx.fill();
  ctx.lineWidth=Math.max(2,fs*0.09);ctx.strokeStyle=st.good?'#3fb068':st.hint?'#f2a900':hov?'#ff7a3d':'#007c73';ctx.stroke();
  ctx.fillStyle='#113c48';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(st.word,0,fs*0.04);
  ctx.restore();
  const hw=Math.max(pw/2*sc,Tt.rx*1.15)+6;
  st.hit={x0:cx-hw,x1:cx+hw,y0:cy-ph/2*sc-6,y1:Tt.y+Tt.ry+(Tt.s*0.3)};
}
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function drawCatWorld(c,T){
  const p=P(c.x,c.y,c.z);if(!p||p.dz<0.5)return;
  // ground under the cat: stone top, slab, or water
  let gy=0;
  if(c.state==='air'&&c.jump){const u=clamp(c.t/c.jump.dur,0,1);gy=u<0.5?(c.jump.fy>0?c.jump.fy:0):(c.jump.ty>0?c.jump.ty:0);}
  else gy=Math.max(0,Math.min(c.y,c.state==='cheer'?SLAB_TOP:TOP_Y));
  if(c.y>-0.05){const hgt=Math.max(0,c.y-gy);const e=gEll(c.x,gy+0.005,c.z,0.3*(1-Math.min(.5,hgt*.4)),0.3*(1-Math.min(.5,hgt*.4)));
    if(e){ctx.fillStyle=`rgba(20,25,35,${0.28*(1-Math.min(.6,hgt*.5))})`;ctx.beginPath();ctx.ellipse(e.x,e.y,e.rx,e.ry,0,0,TAU);ctx.fill();}}
  const k=CAT_H*p.s/100;
  const sway=c.state==='air'?-0.3:Math.sin(G.time*2.2+c.ph)*0.14;
  ctx.save();
  if(c.y<0.02){const wy=P(c.x,0,c.z);if(wy){ctx.beginPath();ctx.rect(0,0,W,wy.y+2);ctx.clip();}}
  const front=G.screen==='title'||c.done||['cheer','swim','fall','shake'].includes(c.state);
  const lift=c.state==='air'?Math.sin(Math.PI*clamp(c.t/c.jump.dur,0,1)):0;
  const palette=!c.isPlayer?c.idx+1:guided?0:null;
  drawCat(ctx,p.x,p.y,k*(c.isPlayer?1:.84),{look:c.look,palette,lift,view:front?'face':'back',
    expr:c.expr,sq:c.sq,tilt:c.tilt,sway,ear:c.ear,blink:c.blink,wet:c.wet>.2});
  ctx.restore();
  if(c.state==='swim'){const e=gEll(c.x,0,c.z,0.42+Math.sin(G.time*6)*0.03,0.42);if(e){ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=Math.max(1,0.04*e.s);ctx.beginPath();ctx.ellipse(e.x,e.y,e.rx,e.ry,0,0,TAU);ctx.stroke();}}
}
function drawDrop(p){const q=P(p.x,p.y,p.z);if(!q)return;ctx.fillStyle=`rgba(235,248,255,${clamp(p.life/p.max,0,1)*.9})`;ctx.beginPath();ctx.arc(q.x,q.y,Math.max(1.2,0.045*q.s),0,TAU);ctx.fill();}
function drawScreenParts(){
  for(const p of G.sparts){const a=clamp(p.life/p.max,0,1);
    if(p.k==='star'){ctx.save();ctx.globalAlpha=a;ctx.translate(p.x,p.y);ctx.rotate(p.life*6);ctx.fillStyle=p.c;starPath(ctx,0,0,p.r,p.r*.45);ctx.fill();ctx.restore();}
    else if(p.k==='conf'){ctx.save();ctx.globalAlpha=Math.min(1,a*2);ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.fillStyle=p.c;ctx.fillRect(-p.r/2,-p.r/4,p.r,p.r/2);ctx.restore();}
    else if(p.k==='text'){ctx.save();ctx.globalAlpha=Math.min(1,a*2);const sc=easeOutBack(clamp((p.max-p.life)/0.3,0,1));ctx.translate(p.x,p.y);ctx.scale(sc,sc);
      ctx.font='800 38px "Baloo 2", "M PLUS Rounded 1c", sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=9;ctx.strokeStyle='#113c48';ctx.strokeText(p.text,0,0);ctx.fillStyle=p.c;ctx.fillText(p.text,0,0);ctx.restore();}
  }
}
function starPath(g,x,y,R,r){g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rad=i%2?r:R;g.lineTo(x+Math.cos(a)*rad,y+Math.sin(a)*rad);}g.closePath();}
