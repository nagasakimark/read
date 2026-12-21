import {icon} from './sprites.js';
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

// Four optional outings surround one clearly marked next lesson.
export const stops=[
  ['hop','めがねばし','Megane Hop',270,222],
  ['pond','あひるの いけ','Duck Pond',270,454],
  ['trail','あじさいダッシュ','Hydrangea Dash',1096,222],
  ['race','ペーロン','Peiron Race',1096,454]
];

function paper(c,x,y,w,h,r,fill){
  c.save();
  c.shadowColor='#25444822';c.shadowBlur=14;c.shadowOffsetY=6;
  box(c,x,y,w,h,r,fill);c.restore();
}

export function town(scene,c){
  const {t,app,where}=scene;
  const wash=c.createLinearGradient(0,0,0,598);
  wash.addColorStop(0,'#fff9e9');wash.addColorStop(1,'#f6eddb');
  box(c,0,0,1366,598,0,wash);
  label(c,'ミカンと えいご',683,39,34,'#134952');
  label(c,"LET’S READ ENGLISH",683,76,16,'#567578',UIF);
  paper(c,459,110,448,455,38,'#fffdf5');
  box(c,474,125,418,258,30,'#ffedbb');
  oval(c,683,257,118,118,'#ffda83');
  for(const [x,y] of [[530,190],[822,313],[551,326],[841,206]]){
    label(c,'✦',x,y,22+4*Math.sin(t*2+x),'#fffdf1',UIF);
  }
  drawMonster(c,683,253,220,{t,hat:hatOf(app.state)});
  const review=where?.kind==='practice';
  const goal=!where?'すきな ほんを よもう':review?'もういちど れんしゅう':unitInfo(scene.cur).ja;
  label(c,goal,683,411,Math.min(29,376/goal.length),'#174850');
  const step=!where?'COURSE COMPLETE':review?'REVIEW':'LESSON '+where.no+' / '+where.total;
  label(c,where?'UNIT '+scene.cur+'    •    '+step:step,683,445,18,'#567578',UIF);
  drawUI(c,scene.ui);
  for(const [x,ja] of [[49,'きりかえ'],[129,'ヘルプ'],[209,'シール'],[1317,'きろく']])
    label(c,ja,x,98,15,'#365963');
  label(c,'ゲーム',60,561,17,'#365963');
  if(scene.notice>t){
    box(c,423,9,528,83,28,'#154e56');
    label(c,'ミカンと れんしゅうして ひらこう！',683,50,25,'white');
  }
}

function vignette(c,id){
  if(id==='hop'){
    box(c,0,77,300,42,0,'#77c6c7');
    c.save();c.translate(150,86);c.scale(.8,.8);bridge(c,0,0);c.restore();
    pose(c,'guide',3,1,150,34,69);
  }else if(id==='pond'){
    oval(c,150,110,155,36,'#69c4c1');
    duck(c,98,73,.84);duck(c,181,64,1.15);
  }else if(id==='trail'){
    for(const x of [29,68,236,272])pose(c,'friends',2,0,x,94,67);
    pose(c,'run',4,0,148,58,155);
  }else{
    box(c,0,82,300,34,0,'#64b9c7');boat(c,150,85);
    for(let i=0;i<6;i++)oval(c,34+i*46,99+i%2*5,13,2,'#e4fbf9');
  }
}

export function marker(id,ja,en,x,y,open,go,count){
  return new Btn({x:x-150,y:y-103,w:300,h:206,onTap:go,customDraw(c,u){
    c.save();c.translate(0,u.press*4);
    paper(c,0,0,300,206,27,'#fffdf7');
    c.save();c.beginPath();c.roundRect(8,8,284,110,21);c.clip();
    box(c,0,0,300,120,0,{hop:'#d2eaf1',pond:'#dceecb',trail:'#e2def2',race:'#f8d6bc'}[id]);
    vignette(c,id);c.restore();
    label(c,ja,150,144,24,'#184950');
    label(c,open?en:'レッスンで ひらく',150,178,18,'#4a696e',open?UIF:JP);
    if(count){oval(c,266,35,18,18,'#147665');label(c,'✓',266,35,21,'white');}
    if(!open)icon(c,'lock',267,35,31,{color:ink});
    c.restore();
  }});
}
