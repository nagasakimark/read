// Drawings shared by Duck Pond and Hydrangea Dash, in the ink-line style of Megane Hop. Everything is drawn in code.
export const INK='#1f2a44', TAU=Math.PI*2;
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
export const near=(a,b,rate,dt)=>a+(b-a)*(1-Math.exp(-rate*dt));      // the same easing at any frame rate
/** A repeatable random stream, so scenery stays where it was drawn. */
export function seeded(a){return ()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
export function sheet(w,h,paint,k=1){const c=document.createElement('canvas');c.width=Math.ceil(w*k);c.height=Math.ceil(h*k);const g=c.getContext('2d');g.scale(k,k);g.lineJoin=g.lineCap='round';paint(g);c.w=w;c.h=h;return c;}
export function ell(c,x,y,rx,ry,fill,line=0,rot=0){c.beginPath();c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),rot,0,TAU);if(fill){c.fillStyle=fill;c.fill();}if(line){c.lineWidth=line;c.strokeStyle=INK;c.stroke();}}
export function shape(c,fill,line,draw){c.beginPath();draw(c);if(fill){c.fillStyle=fill;c.fill();}if(line){c.lineWidth=line;c.strokeStyle=INK;c.stroke();}}
export function round(c,x,y,w,h,r,fill,line=0){shape(c,fill,line,g=>g.roundRect(x,y,w,h,r));}

// ------------------------------------------------------------------ Mikan, from the side
const FUR='#f59a45', FURD='#cf6627', CREAM='#fff1df', SCARF='#2f9a72', SCARFD='#1f7657';
/** pose: run | jump | ball | glide | sit | oops. (x,y) is where the feet meet the ground; angle follows the slope. */
export function mikan(c,x,y,s,{pose='run',phase=0,angle=0,flip=false,t=0,scarf=true,tails=false}={}){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(flip?-s:s,s);c.lineJoin=c.lineCap='round';
  if(pose==='ball'){ball(c,phase);c.restore();return;}
  const air=pose==='jump'||pose==='glide', sit=pose==='sit', bob=air||sit?0:-Math.abs(Math.sin(phase))*5;
  c.translate(0,bob);
  if(pose==='glide')c.rotate(-.16+Math.sin(t*3)*.05);
  const leg=(hx,hy,a,len,far)=>{
    const kx=hx+Math.sin(a)*len*.55, ky=hy+Math.cos(a)*len*.55, fx=kx+Math.sin(a*1.25)*len*.5, fy=ky+Math.abs(Math.cos(a*1.1))*len*.5;
    const line=()=>{c.beginPath();c.moveTo(hx,hy);c.quadraticCurveTo(kx,ky,fx,fy);c.stroke();};
    c.strokeStyle=INK;c.lineWidth=15.5;line();c.strokeStyle=far?FURD:FUR;c.lineWidth=9.5;line();
    ell(c,fx+3,fy,7.5,5,CREAM,3);
  };
  let a=[0,0,0,0];
  if(air)a=[1.25,1.05,-1.15,-.95];
  else if(!sit)a=[Math.sin(phase)*1.05,Math.sin(phase+.7)*1.05,Math.sin(phase+Math.PI)*1.05,Math.sin(phase+Math.PI+.7)*1.05];
  const L=25;
  leg(20,-25,a[1],L,true);leg(-24,-25,a[3],L,true);
  // the hooked tail of a Nagasaki cat
  c.save();c.translate(-38,-37);c.rotate(air?-.75:-.2+Math.sin(phase*.5+t*3)*.16);
  const tail=()=>{c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-20,-4,-30,-24,-23,-46);c.quadraticCurveTo(-18,-57,-8,-52);};
  c.strokeStyle=INK;c.lineWidth=16;tail();c.stroke();c.strokeStyle=FUR;c.lineWidth=10;tail();c.stroke();
  c.strokeStyle=FURD;c.lineWidth=3.6;c.beginPath();for(const [p,q,r,v] of [[-15,-9,-22,-14],[-22,-24,-30,-26],[-21,-39,-28,-41]]){c.moveTo(p,q);c.lineTo(r,v);}c.stroke();
  c.restore();
  ell(c,-2,-35,42,22,FUR);
  c.save();c.beginPath();c.ellipse(-2,-35,42,22,0,0,TAU);c.clip();
  ell(c,6,-16,32,11,CREAM);
  c.strokeStyle=FURD;c.lineWidth=5.5;for(const p of [-26,-11,4]){c.beginPath();c.moveTo(p-4,-59);c.quadraticCurveTo(p+3,-46,p-2,-35);c.stroke();}
  c.restore();
  ell(c,-2,-35,42,22,null,4.2);
  leg(23,-23,a[0],L+1,false);leg(-22,-23,a[2],L+1,false);
  // scarf round the neck
  if(tails)for(const k of [1,0]){const w=Math.sin(t*9+k*1.3)*(pose==='run'?6:2),y=pose==='run'?0:16;shape(c,k?SCARFD:SCARF,3.4,g=>{g.moveTo(18,-54);g.quadraticCurveTo(-4,-66+w+k*7+y,-26,-60-w+k*12+y);g.lineTo(-24,-48-w+k*12+y);g.quadraticCurveTo(-2,-50+w+k*7+y,20,-41);g.closePath();});}
  if(scarf){round(c,14,-53,34,17,8,SCARF,3.6);c.strokeStyle='#8fe0bd';c.lineWidth=2.4;c.beginPath();c.moveTo(20,-48);c.lineTo(41,-46);c.stroke();}
  head(c,38,-66,pose,air?-.08:Math.sin(phase*2)*.03,t);
  c.restore();
}
function head(c,x,y,pose,rot,t){
  c.save();c.translate(x,y);c.rotate(rot);
  for(const [p,r] of [[-15,-.35],[13,.28]]){c.save();c.translate(p,-17);c.rotate(r);
    shape(c,FUR,4.2,g=>{g.moveTo(-12,6);g.quadraticCurveTo(-6,-14,1,-20);g.quadraticCurveTo(9,-12,12,6);});
    shape(c,'#f7a9b6',0,g=>{g.moveTo(-6,3);g.quadraticCurveTo(-2,-8,1,-11);g.quadraticCurveTo(6,-6,7,3);});c.restore();}
  ell(c,0,0,31,26.5,FUR);
  c.save();c.beginPath();c.ellipse(0,0,31,26.5,0,0,TAU);c.clip();
  c.strokeStyle=FURD;c.lineWidth=4.4;c.beginPath();for(const [p,q] of [[-8,-14],[1,-12],[10,-14]]){c.moveTo(p,-30);c.lineTo(p+1,q);}c.moveTo(-34,-1);c.lineTo(-22,2);c.moveTo(-33,9);c.lineTo(-22,9);c.stroke();
  ell(c,14,13,20,13,CREAM);c.restore();
  ell(c,0,0,31,26.5,null,4.2);
  // eyes behind round glasses
  const eye=(p,q,rx)=>{
    if(pose==='oops'){c.strokeStyle=INK;c.lineWidth=3.2;c.beginPath();c.moveTo(p-5,q-5);c.lineTo(p+4,q);c.lineTo(p-5,q+5);c.stroke();}
    else{ell(c,p,q,rx,6.6,INK);ell(c,p+1.6,q-2.6,2,2.3,'#fff');}
  };
  eye(5,-1,4.6);eye(23,-1,3.8);
  c.lineWidth=2.8;c.strokeStyle='#b9791c';for(const [p,rx] of [[5,11.5],[23.5,8.5]]){c.beginPath();c.ellipse(p,-1,rx,11.5,0,0,TAU);c.fillStyle='rgba(222,244,255,.28)';c.fill();c.stroke();}
  c.beginPath();c.moveTo(-6.5,-2);c.lineTo(-27,-5);c.stroke();
  shape(c,'#ef7d92',0,g=>{g.moveTo(19,9);g.lineTo(26,9);g.lineTo(22.5,13);g.closePath();});
  c.strokeStyle=INK;c.lineWidth=2.6;c.beginPath();
  if(pose==='oops'){c.ellipse(17,18,4,3,0,0,TAU);c.stroke();}
  else{c.moveTo(22,13);c.quadraticCurveTo(20,20,12,17);c.stroke();}
  ell(c,1,13,6,3.6,'rgba(239,125,146,.5)');
  c.restore();
}
function ball(c,phase){
  c.translate(0,-36);c.rotate(phase);
  ell(c,0,0,36,36,FUR);
  c.save();c.beginPath();c.arc(0,0,36,0,TAU);c.clip();
  c.strokeStyle=FURD;c.lineWidth=7;for(let i=0;i<5;i++){c.beginPath();c.arc(0,0,27,i*1.05+.2,i*1.05+.75);c.stroke();}
  c.strokeStyle=SCARF;c.lineWidth=11;c.beginPath();c.arc(4,2,15,-2.4,1.4);c.stroke();
  c.strokeStyle=CREAM;c.lineWidth=8;c.beginPath();c.arc(0,0,34,2.6,4);c.stroke();c.restore();
  ell(c,0,0,36,36,null,4.4);
  c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=4;c.beginPath();c.arc(0,0,24,-1.5,-.4);c.stroke();
}
/** A ribbon through points in the world, thick at the neck and thin at the end. */
export function ribbon(c,pts,width=15){
  if(pts.length<3)return;
  const side=k=>pts.map((p,i)=>{const q=pts[Math.min(pts.length-1,i+1)],o=pts[Math.max(0,i-1)],a=Math.atan2(q.y-o.y,q.x-o.x)+Math.PI/2,w=width*(1-.45*i/pts.length)*.5*k;return [p.x+Math.cos(a)*w,p.y+Math.sin(a)*w];});
  const trace=g=>{const a=side(1),b=side(-1).reverse();a.concat(b).forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();};
  shape(c,SCARF,4,trace);
  c.strokeStyle=SCARFD;c.lineWidth=2.5;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p.x,p.y+2):c.moveTo(p.x,p.y+2));c.stroke();
}

// ------------------------------------------------------------------ ducklings
const YEL='#ffd84d', YELD='#eeb02c', BEAK='#f58a2c';
/** state: walk | run | swim | fly. (x,y) is the ground or the water line. */
export function duckling(c,x,y,s,{phase=0,flip=false,state='walk',look=0,joy=false,up=false}={}){
  c.save();c.translate(x,y);c.scale(flip?-s:s,s);c.lineJoin=c.lineCap='round';
  const swim=state==='swim', fly=state==='fly', run=state==='run', sway=swim?0:Math.sin(phase)*(run?.17:.1);
  if(!swim){
    for(const k of [0,1]){const w=fly?.6:Math.sin(phase+k*Math.PI),fx=(k?8:-7)+w*8,fy=fly?-3:-Math.max(0,w)*7;
      c.strokeStyle=INK;c.lineWidth=8;c.beginPath();c.moveTo(k?7:-6,-15);c.lineTo(fx,fy-4);c.stroke();c.strokeStyle=BEAK;c.lineWidth=4;c.stroke();
      shape(c,BEAK,2.6,g=>{g.moveTo(fx-5,fy-4);g.lineTo(fx+10,fy-1);g.quadraticCurveTo(fx+4,fy+3,fx-5,fy);g.closePath();});}
    c.translate(0,-12-(fly?0:Math.abs(Math.sin(phase))*(run?5:2)));c.rotate(sway);
  }else c.translate(0,3);
  c.save();
  if(swim){c.beginPath();c.rect(-60,-100,120,99);c.clip();}
  shape(c,YEL,4,g=>{g.moveTo(-34,-27);g.quadraticCurveTo(-24,-24,-16,-27);g.quadraticCurveTo(4,-34,20,-24);g.quadraticCurveTo(28,-6,10,3);g.quadraticCurveTo(-12,8,-26,-4);g.quadraticCurveTo(-34,-14,-34,-27);g.closePath();});
  c.strokeStyle=YELD;c.lineWidth=5;c.beginPath();c.moveTo(-20,-3);c.quadraticCurveTo(-2,5,14,-3);c.stroke();
  const flap=run||fly||joy;
  c.save();c.translate(-3,-18);c.rotate(flap?-.9-Math.sin(phase*2)*.55:.05);
  shape(c,'#ffe98f',3.4,g=>{g.moveTo(8,-4);g.quadraticCurveTo(-4,-12,-21,-3);g.quadraticCurveTo(-15,1,-17,5);g.quadraticCurveTo(0,13,9,5);g.closePath();});c.restore();
  c.restore();
  c.save();c.translate(15,-43);c.rotate(run?.12:look*.25);
  shape(c,YEL,3.4,g=>{g.moveTo(-6,-17);g.quadraticCurveTo(-13,-31,-3,-28);g.quadraticCurveTo(-3,-35,6,-19);g.closePath();});
  ell(c,0,0,21,20,YEL,4);
  if(up){c.restore();c.restore();return;}      // seen from behind
  shape(c,BEAK,3.2,g=>{g.moveTo(17,-4);g.quadraticCurveTo(28,-7,36,0);g.quadraticCurveTo(28,3,18,3);g.closePath();});
  if(run||joy||fly)shape(c,'#d9642a',3,g=>{g.moveTo(18,3);g.quadraticCurveTo(26,12,33,4);g.quadraticCurveTo(26,4,18,3);g.closePath();});
  ell(c,7,-4,3.8,joy?1.4:5.2,INK);if(!joy)ell(c,8.4,-6,1.6,1.8,'#fff');
  ell(c,1,6,5,3.2,'rgba(245,120,70,.5)');
  c.restore();c.restore();
}

// ------------------------------------------------------------------ plants and stone
const PETALS=[['#7f97ee','#a9bbfb','#6079d6'],['#a883e2','#cbb2f5','#8661c7'],['#ee8fb6','#f9bdd4','#d46a98'],['#79bdf0','#aedcfb','#4f9bd6']];
export function hydrangea(c,x,y,r,i=0){
  const [base,light,dark]=PETALS[i%4];
  ell(c,x,y,r,r*.92,dark,3);
  for(let k=0;k<13;k++){const d=Math.sqrt((k+.4)/13)*r*.82,a=k*2.4,px=x+Math.cos(a)*d,py=y+Math.sin(a)*d*.9,q=r*.17;
    c.fillStyle=k%3?base:light;for(let m=0;m<4;m++){c.beginPath();c.arc(px+Math.cos(a+m*1.571)*q*.9,py+Math.sin(a+m*1.571)*q*.9,q*.92,0,TAU);c.fill();}
    ell(c,px,py,q*.42,q*.42,'#fff7d8');}
}
/** A bush of hydrangeas, about 150 wide, standing on y=0 of its own sheet. */
export const bush=seed=>sheet(200,130,c=>{const r=seeded(seed);
  for(const [x,y,s] of [[52,92,44],[148,92,46],[100,78,54]])ell(c,x,y+4,s,s*.72,'#2f7a4b',4);
  for(const [x,y,s] of [[52,90,38],[148,90,40],[100,76,47]])ell(c,x-3,y,s*.86,s*.56,'#469b57');
  for(let i=0;i<13;i++){const a=r()*TAU;c.save();c.translate(100+Math.cos(a)*78*r(),84+Math.sin(a)*28);c.rotate(a);shape(c,'#66b761',0,g=>{g.moveTo(-13,0);g.quadraticCurveTo(0,-9,13,0);g.quadraticCurveTo(0,9,-13,0);});c.restore();}
  const k=seed%4;[[46,72,21],[92,48,23],[140,64,22],[74,94,18],[120,92,20],[166,92,17],[22,98,15]].forEach(([x,y,s],i)=>hydrangea(c,x,y,s,k+(i%3===1?1:0)));},1.5);
export const tree=(seed,leaf=['#3f8f4f','#5bb05c','#8ccf6a'])=>sheet(260,300,c=>{const r=seeded(seed);
  shape(c,'#8a5a3a',4.5,g=>{g.moveTo(112,292);g.quadraticCurveTo(122,230,112,170);g.lineTo(146,170);g.quadraticCurveTo(140,235,154,292);g.closePath();});
  c.strokeStyle='#643e29';c.lineWidth=4;c.beginPath();c.moveTo(124,280);c.quadraticCurveTo(130,240,124,200);c.stroke();
  const puffs=[[70,140,56],[190,140,58],[130,170,58],[130,80,66],[82,92,50],[180,90,52]];
  for(const [x,y,s] of puffs)ell(c,x,y,s+2,s*.86+2,leaf[0],5);
  for(const [x,y,s] of puffs)ell(c,x,y,s,s*.86,leaf[0]);
  for(const [x,y,s] of puffs)ell(c,x-6,y-8,s*.82,s*.66,leaf[1]);
  for(const [x,y,s] of puffs)ell(c,x-14,y-18,s*.42,s*.28,leaf[2]);
  c.strokeStyle=leaf[0];c.lineWidth=4;for(let i=0;i<16;i++){const x=50+r()*160,y=58+r()*110;c.beginPath();c.arc(x,y,9,.3,2);c.stroke();}},1.3);
/** 石灯籠 */
export const stoneLamp=()=>sheet(90,150,c=>{const S='#b9b3a6',D='#8f897d';
  round(c,20,128,50,16,4,D,4);round(c,34,78,22,52,3,S,4);round(c,24,68,42,12,3,D,4);round(c,27,38,36,32,4,S,4);round(c,37,45,16,18,3,'#ffd87a',3);
  shape(c,D,4,g=>{g.moveTo(6,40);g.quadraticCurveTo(28,30,34,16);g.lineTo(56,16);g.quadraticCurveTo(62,30,84,40);g.closePath();});ell(c,45,11,8,8,S,4);},1.3);
/** ちょうちん with a letter on it. */
export function lantern(c,x,y,r,label,{t=0,hue=0,sway=0,dim=false}={}){
  const [a,b,d]=dim?['#c9c4bb','#e6e2da','#9c968a']:hue?['#f0782e','#ffc56b','#b84e17']:['#e5483d','#ff9a75','#a82a2c'];
  c.save();c.translate(x,y);c.rotate(sway);c.lineJoin=c.lineCap='round';
  if(!dim){const g=c.createRadialGradient(0,0,r*.5,0,0,r*2);g.addColorStop(0,'rgba(255,214,120,.62)');g.addColorStop(1,'rgba(255,190,90,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,r*2,0,TAU);c.fill();}
  c.strokeStyle=INK;c.lineWidth=4;c.beginPath();c.moveTo(0,-r*1.5);c.lineTo(0,-r);c.stroke();
  for(const k of [-1,0,1]){c.strokeStyle=d;c.lineWidth=4;c.beginPath();c.moveTo(k*7,r*1.02);c.lineTo(k*9+Math.sin(t*4+k)*3,r*1.5);c.stroke();}
  ell(c,0,0,r*1.12,r,a,5);
  c.save();c.beginPath();c.ellipse(0,0,r*1.12,r,0,0,TAU);c.clip();
  ell(c,0,0,r*.86,r*1.1,b);c.strokeStyle=d;c.globalAlpha=.5;c.lineWidth=2.6;for(let i=-3;i<4;i++){c.beginPath();c.ellipse(0,i*r*.3,r*1.12,r*.1,0,0,Math.PI);c.stroke();}
  c.restore();
  ell(c,0,0,r*.7,r*.68,'#fffaf0',3.5);
  round(c,-r*.45,-r*1.08,r*.9,r*.22,4,'#3b3142',3.5);round(c,-r*.4,r*.88,r*.8,r*.2,4,'#3b3142',3.5);
  c.fillStyle=dim?'#8d8a86':INK;c.textAlign='center';c.textBaseline='middle';c.font=`700 ${label.length>2?r*.58:label.length>1?r*.74:r*.92}px Andika, sans-serif`;c.fillText(label,0,2);
  c.restore();
}
