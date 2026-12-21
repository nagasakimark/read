import {backdrop} from './sprites.js';
import {unitInfo} from './unitinfo.js';
import {pose} from './paint.js';
import {drawMonster,hatOf} from './monster.js';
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
  pose(c,'ducks',4,4+Math.floor(t*5)%4,x,y-10*k,87*k);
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
  ['hop','めがねばし','Megane Hop',210,302],
  ['pond','あひるの いけ','Duck Pond',335,497],
  ['trail','あじさいダッシュ','Hydrangea Dash',1022,246],
  ['race','ペーロン','Peiron Race',1171,458]
];
export function town(scene,c){
  const {t,app}=scene;
  backdrop(c,t,'outdoors');
  river(c,t,254);
  oval(c,685,423,403,150,'#429b9a');
  oval(c,685,411,403,150,'#ffdc93');
  oval(c,685,401,400,146,'#b4d986');
  oval(c,302,492,219,118,'#84bf7c');
  oval(c,302,489,181,90,'#ffe1a1');
  oval(c,302,489,175,84,'#46b3c4');
  bridge(c,210,279);boat(c,1171,426+3*Math.sin(t*2));
  oval(c,1020,238,186,36,'#74b982');
  for(let i=0;i<5;i++)pose(c,'friends',2,0,906+i*56,204-21*Math.sin(i*.8),89);
  if(!app.state.town?.pond&&!app.state.town?.hop)duck(c,303,454,.84,t);
  const where=scene.where;
  if(where){
    box(c,510,398,346,47,22,'#fff9e6');
    const goal=where.kind==='practice'?'もういちど れんしゅう':unitInfo(scene.cur).ja;
    label(c,goal,683,420,Math.min(23,300/goal.length));
  }
  const visits=app.state.town||{};
  const flock=Math.min(4,(visits.pond||0)+(visits.hop||0));
  for(let i=0;i<flock;i++)duck(c,246+i*49,450+13*Math.sin(t+i*2),.62,t);
  for(let i=0;i<Math.min(5,visits.trail||0);i++)
    pose(c,'friends',2,0,1185+i*35,240-i*8,52);
  drawMonster(c,654,298,161,{t,hat:hatOf(app.state)});
  box(c,448,15,470,82,36,'#fff9e8');label(c,'ながさき  おとたんけん',683,42,31);
  label(c,where ? 'UNIT '+scene.cur+(where.kind==='practice'?'   •   REVIEW':'   •   LESSON '+where.no+' / '+where.total) : 'おめでとう！',683,75,17,'#34718b',UIF);
  drawUI(c,scene.ui);
  if(scene.notice>t){box(c,328,120,710,58,22,ink);label(c,'ミカンを タップして レッスンを すすめよう！',683,149,24,'white');}
}
export function marker(id,ja,en,x,y,open,go,count){
  return new Btn({x:x-119,y:y-100,w:238,h:176,onTap:go,customDraw(c,u){
    box(c,-4,92,246,84,26,'#663723');box(c,-2,92,242,80,24,'#f8c471');box(c,0,94+u.press*4,238,76,23,open?'#fff9e6':'#dae6e8');
    label(c,ja,119,117,24);label(c,open?en:'レッスンで ひらく',119,149,18,'#35647a',open?UIF:JP);
    if(count){oval(c,222,99,17,17,'#198267');label(c,'✓',222,100,20,'white');}
  }});
}
