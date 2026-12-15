import { hills, bloom } from './hills.js';
import { cat } from './cat.js';
import { text, JP, UIF, Btn, drawUI } from './engine.js';

export const ink='#213952';
export function oval(c,x,y,w,h,col){
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
}
export function box(c,x,y,w,h,r,col){
  c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
export function label(c,s,x,y,size=26,color=ink,font=JP){
  text(c,s,x,y,{font,size,color,weight:900});
}
export function duck(c,x,y,k,t=0){
  c.save();c.translate(x,y+3*Math.sin(t*3+x));c.scale(k,k);
  oval(c,0,12,45,7,'#ffffff88');oval(c,0,0,33,17,'#ffba31');
  oval(c,-7,-4,25,13,'#ffe463');oval(c,31,-19,14,6,'#f37931');
  oval(c,15,-22,18,18,'#ffdd42');oval(c,20,-25,3,4,ink);
  oval(c,23,-18,5,2,'#fa985d');oval(c,-9,0,14,8,'#fff186');c.restore();
}
export function river(c,t,y=305){
  const g=c.createLinearGradient(0,y,0,598);g.addColorStop(0,'#78dfde');g.addColorStop(1,'#2088bc');
  c.fillStyle=g;c.fillRect(0,y,1366,598-y);
  for(let i=0;i<65;i++)oval(c,(i*197+t*14)%1400,y+(i*73)%(598-y),12+10*Math.sin(i+t),1.8,'#e4ffff70');
}
function bridge(c,x,y){
  c.save();c.translate(x,y);
  for(const d of [-63,63]){
    oval(c,d,0,53,34,'#236b8c88');
    for(let i=0;i<15;i++){
      c.save();c.translate(d,0);c.rotate((i+.5)*Math.PI/15);
      box(c,-61,-7,18,14,2,i%2?'#977d74':'#b89d84');c.restore();
    }
  }
  box(c,-130,-65,260,10,4,'#775455');
  for(let i=-5;i<=5;i++)box(c,i*24-3,-88,6,25,3,'#a64137');
  box(c,-132,-89,264,7,3,'#d95938');c.restore();
}
function boat(c,x,y){
  c.save();c.translate(x,y);oval(c,0,8,117,10,'#19649788');
  box(c,-105,-28,210,33,16,'#b93834');box(c,-110,-33,220,9,4,'#ffca48');
  for(let i=-3;i<=3;i++){
    oval(c,i*26,-48,10,12,'#ffcc99');box(c,i*26-12,-57,24,6,3,'#c93937');
    c.save();c.translate(i*26,-36);c.rotate(.48);box(c,-3,0,6,59,3,'#743e32');c.restore();
  }c.restore();
}
export const stops=[
  ['hop','めがねばし','Megane Hop',210,272],
  ['pond','あひるの いけ','Duck Pond',348,426],
  ['trail','あじさいダッシュ','Hydrangea Dash',913,256],
  ['race','ペーロン','Peiron Race',1152,423]
];
export function town(scene,c){
  const {t,app}=scene, progress=app.state.town||{};
  hills(c,t);river(c,t,285);
  oval(c,950,278,250,51,'#6cb562');oval(c,950,269,225,43,'#a8d765');
  bridge(c,210,286);boat(c,1150,407+4*Math.sin(t*2));
  for(let i=0;i<7+Math.min(5,progress.trail||0);i++)bloom(800+i*26,228-32*Math.sin(i*.5),31,t,i);
  oval(c,673,397,160,37,'#2b87a6');oval(c,673,382,164,40,'#91c358');
  oval(c,673,375,156,33,'#c9e481');cat(c,677,379,1.65,t,true);
  for(let i=0;i<1+Math.min(4,(progress.pond||0)+(progress.hop||0));i++)duck(c,272+i*46,386-15*Math.sin(i),.88,t);
  for(let i=0;i<8;i++)bloom(i<4?i*37:1366-(i-4)*38,570-10*Math.cos(i),49,t,i);
  box(c,448,15,470,82,36,'#fff9e8');label(c,'ながさき  おとたんけん',683,42,31);
  label(c,'NAGASAKI   •   UNIT '+scene.cur,683,75,17,'#34718b',UIF);
  drawUI(c,scene.ui);
  if(scene.notice>t){box(c,328,120,710,58,22,ink);label(c,'レッスンを すすめると あそべるよ！',683,149,24,'white');}
}
export function marker(id,ja,en,x,y,open,go,count){
  return new Btn({x:x-119,y:y-100,w:238,h:176,onTap:go,customDraw(c,u){
    box(c,0,100,238,76,23,'#19516a');box(c,0,94+u.press*4,238,76,23,open?'#fff9e6':'#dae6e8');
    label(c,ja,119,117,24);label(c,open?en:'レッスンで ひらく',119,149,18,'#35647a',open?UIF:JP);
    if(count){oval(c,222,99,17,17,'#198267');label(c,'✓',222,100,20,'white');}
  }});
}

// Recurring children have distinct hair, clothing and silhouettes across spreads.
export function storyArt(c,id,i,x,y){
  if(!['s1a','s2a'].includes(id))return false;
  c.save();c.translate(x,y);
  for(const a of [-139,122])box(c,a,7,15,72,6,'#804334');
  for(const a of [-34,-6,20])box(c,-157,a,314,21,6,'#bb6b40');
  const nap=id==='s2a'&&i===3;
  const kids=id==='s1a'?[0]:nap?[1,2,0]:[[1,2,0][i]];
  kids.forEach((n,j)=>{
    c.save();c.translate(nap?(j-1)*94:id==='s1a'&&i?-73:0,id==='s1a'&&!i?-4:0);
    const coat=['#347ec1','#139578','#ef6656'][n],hair=['#402c30','#82442d','#38293a'][n];
    for(const a of [-19,19]){box(c,a-9,15,18,46,9,'#233952');oval(c,a,61,16,9,coat);}
    box(c,-34,-47,68,74,19,coat);box(c,-29,-15,58,8,3,'#fff6d6');
    c.translate(0,-71);if(nap)c.rotate(.25);
    if(n===2)for(const a of [-40,40])oval(c,a,-8,18,25,hair);
    oval(c,0,-7,46,49,hair);oval(c,0,3,43,39,'#ffc695');oval(c,-5,-26,39,15,hair);
    for(const a of [-17,17]){oval(c,a,4,4,nap?1.5:6,ink);oval(c,a*1.5,14,7,3,'#fa9372');}
    if(n===1)box(c,-46,-39,100,15,7,'#f1ae35');
    if(nap)label(c,'z',25,-67,24);
    oval(c,0,20,6,nap?5:3,ink);c.restore();
  });
  if(id==='s1a')for(let j=0;j<i*2;j++)duck(c,10+j%2*69,12-46*Math.floor(j/2),.93);
  c.restore();return true;
}
