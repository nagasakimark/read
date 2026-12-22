import {icon,starShape} from './sprites.js';
import {background,title} from './ui.js';
import {unitInfo} from './unitinfo.js';
import {pose,art} from './paint.js';
import {drawMonster,hatOf} from './monster.js';
import { text, JP, UIF, Btn, drawUI, view } from './engine.js';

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
// Four optional outings surround one clearly marked next lesson.
export const stops=[
  ['hop','めがねばし','Megane Hop',235,228],
  ['pond','あひるの いけ','Duck Pond',235,462],
  ['trail','あじさいダッシュ','Hydrangea Dash',1131,228],
  ['race','ペーロン','Peiron Race',1131,462]
];

function paper(c,x,y,w,h,r,fill){
  c.save();
  c.shadowColor='rgba(28,52,64,.34)';c.shadowBlur=22;c.shadowOffsetY=8;
  box(c,x,y,w,h,r,fill);c.restore();
}

export function town(scene,c){
  const {t,app,where}=scene;
  background(c,t,'town');
  title(c,'ミカンと えいご',683,43-view.top*.5,38);
  text(c,'Let’s Read English',683,80-view.top*.5,{size:19,font:UIF,weight:'900',color:'#23505a',stroke:{w:6,c:'rgba(255,255,255,.85)'}});
  paper(c,463,116,440,456,32,'#fffcf3');
  c.save();c.beginPath();c.roundRect(477,130,412,244,22);c.clip();
  if(art.hill)c.drawImage(art.hill,70,40,960,569,477,130,412,244);else box(c,477,130,412,244,0,'#cfe6ec');
  drawMonster(c,683,264,204,{t,hat:hatOf(app.state)});
  c.restore();
  const review=where?.kind==='practice', after=!where||where.after;
  const goal=!where?'すきな ほんを よもう':where.after?'きょうの ふくしゅう':where.need||(review?'もういちど れんしゅう':unitInfo(scene.cur).ja);
  let size=30;c.font='900 30px '+JP;size=Math.min(30,30*400/c.measureText(goal).width);
  label(c,goal,683,406,size,'#174850');
  const step=after?'コース クリア！':review?'ユニット '+scene.cur+'　ふくしゅう':'ユニット '+scene.cur+'　レッスン '+where.no+' / '+where.total;
  label(c,step,683,440,18,'#4c6a72');
  drawUI(c,scene.ui);
}

const order=['hop','pond','trail','race'];
/** A game card with a scene from the game itself. */
export function marker(id,ja,en,x,y,open,go,count){
  const w=390,h=220,i=order.indexOf(id);
  return new Btn({x:x-w/2,y:y-h/2,w,h,onTap:go,customDraw(c,u){
    c.save();c.translate(0,u.press*4);
    paper(c,0,0,w,h,28,'#fffcf3');
    c.save();c.beginPath();c.roundRect(10,10,w-20,142,20);c.clip();
    if(art.cards)c.drawImage(art.cards,i%2*780+10,Math.floor(i/2)*300+4,760,292,10,10,w-20,142);
    else box(c,0,0,w,160,0,'#cfe6ec');
    if(!open){c.fillStyle='rgba(38,62,72,.46)';c.fillRect(0,0,w,160);}
    c.restore();
    if(!open){oval(c,w/2,81,34,34,'#fffcf3');icon(c,'lock',w/2,80,36,{color:'#4c6a72',color2:'#fffcf3',shadow:0});}
    text(c,ja,24,176,{size:25,font:JP,weight:'900',color:'#184950',align:'left'});
    text(c,open?en:'レッスンで ひらく',24,203,{size:16,font:open?UIF:JP,weight:'800',color:'#56737a',align:'left'});
    if(open){oval(c,w-40,186,22,22,'#10806e');icon(c,'play',w-38,186,22,{shadow:0});}
    if(open&&count)for(let k=0;k<Math.min(3,count);k++)starShape(c,w-84-k*25,188,22,true);
    c.restore();
  }});
}
