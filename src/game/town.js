import {icon,starShape} from './sprites.js';
import {background,title} from './ui.js';
import {unitInfo} from './unitinfo.js';
import {art} from './paint.js';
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
export function river(c,t,y=305){
  const g=c.createLinearGradient(0,y,0,598);g.addColorStop(0,'#78dfde');g.addColorStop(1,'#2088bc');
  c.fillStyle=g;c.fillRect(0,y,1366,598-y);
  for(let i=0;i<65;i++)oval(c,(i*197+t*14)%1400,y+(i*73)%(598-y),12+10*Math.sin(i+t),1.8,'#e4ffff70');
}
// Four optional outings surround one clearly marked next lesson.
export const stops=[
  ['hop','すいれんの いけ','Lily Pad Hop',237,224],
  ['pond','あひるの いけ','Duck Pond',237,455],
  ['trail','はなぞのダッシュ','Blossom Dash',1129,224],
  ['race','ドラゴンレース','Dragon Lake',1129,455]
];

function paper(c,x,y,w,h,r,fill){
  c.save();
  box(c,x,y+6,w,h,r,'#0a575c40');
  box(c,x,y,w,h,r,fill);c.restore();
}

export function town(scene,c){
  const {t,app,where}=scene;
  background(c,t,'town');
  title(c,'ミカンと えいご',683,43-view.top*.5,38);
  text(c,'Let’s Read English',683,80-view.top*.5,{size:19,font:UIF,weight:'900',color:'#23505a',stroke:{w:6,c:'rgba(255,255,255,.85)'}});
  paper(c,452,342,462,232,44,'#fffaf0');
  drawMonster(c,683,226,246,{t,hat:hatOf(app.state)});
  const review=where?.kind==='practice', after=!where||where.after;
  const goal=!where?'すきな ほんを よもう':where.after?'きょうの ふくしゅう':where.need||(review?'もういちど れんしゅう':unitInfo(scene.cur).ja);
  let size=30;c.font='900 30px '+JP;size=Math.min(30,30*400/c.measureText(goal).width);
  if(where&&!after&&!review&&where.total){
    const step=Math.min(34,320/where.total);
    for(let i=0;i<where.total;i++){
      const x=683+(i-(where.total-1)*.5)*step;
      box(c,x-step*.4,445,step*.8,7,5,i<where.done?'#008371':i===where.done?'#ff9d38':'#d3e6df');
    }
  }
  label(c,goal,683,390,size,'#174850');
  const step=after?'コース クリア！':review?'ユニット '+scene.cur+'　ふくしゅう':'ユニット '+scene.cur+'　レッスン '+where.no+' / '+where.total;
  label(c,step,683,423,20,'#4c6a72');
  drawUI(c,scene.ui);
}

const order=['hop','pond','trail','race'];
/** A game card with a scene from the game itself. */
export function marker(id,ja,en,x,y,open,go,count){
  const w=270,h=200,i=order.indexOf(id);
  return new Btn({x:x-w/2,y:y-h/2,w,h,onTap:go,customDraw(c,u){
    c.save();c.translate(0,u.press*4);
    paper(c,0,0,w,h,28,'#fffcf3');
    c.save();c.beginPath();c.roundRect(10,10,w-20,120,20);c.clip();
    if (id==='hop' && art.runner) {
      box(c,10,10,250,120,0,'#95ebee');
      for(let j=0;j<8;j++)oval(c,12+j*37,49,32,18+9*Math.cos(j*2),'#35b78c');
      box(c,10,48,250,84,0,'#39cfd2');
      for(const [px,py,r] of [[83,112,57],[150,87,24],[203,69,40]]){
        oval(c,px,py+4,r,r*.27,'#008a80');
        c.fillStyle='#a5e44e';c.beginPath();c.moveTo(px,py);
        c.ellipse(px,py,r,r*.27,0,.56,Math.PI*2);c.closePath();c.fill();
      }
      for(let j=-2;j<=2;j++){
        c.save();c.translate(203,65);c.rotate(j*.58);
        oval(c,0,-16,10,18,j%2?'#ff9db4':'#fb5589');c.restore();
      }
      oval(c,203,63,12,5,'#ffe075');
      c.drawImage(art.runner,10,520,492,454,45,14,104,96);
    } else if (art.cards) {
      const sw = art.cards.width / 2, sh = art.cards.height / 2;
      const height = (sw - 12) * 120 / (w - 20);
      c.drawImage(art.cards, i % 2 * sw + 6, Math.floor(i / 2) * sh + (sh-height)/2,
        sw-12, height, 10, 10, w-20, 120);
    }
    else box(c,0,0,w,160,0,'#cfe6ec');
    c.restore();
    if(!open){oval(c,w-40,163,23,23,'#dceee9');icon(c,'lock',w-40,162,26,{color:'#4c6a72',color2:'#fffcf3',shadow:0});}
    text(c,ja,16,151,{size:23,font:JP,weight:'900',color:'#184950',align:'left'});
    text(c,open?en:'レッスンで ひらく',16,180,{size:16,font:open?UIF:JP,weight:'800',color:'#56737a',align:'left'});
    if(open){oval(c,w-40,163,22,22,'#10806e');icon(c,'play',w-38,163,22,{shadow:0});}
    if(open&&count)for(let k=0;k<Math.min(3,count);k++)starShape(c,31+k*25,107,22,true);
    c.restore();
  }});
}
