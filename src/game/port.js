// Dragon Lake. All lanes share a single distance scale, including the finish.
import {art} from './paint.js';
import {view} from './engine.js';
import {box,oval,label,ink} from './town.js';

const START=286, FINISH=1176;
const ROW_HEIGHT=418;
function boat(c,b,x,y,time,stroke){
  const w=261,h=87;
  c.save();
  c.translate(x-w+10,y);
  oval(c,124,0,116,6,'#006b8c55');
  for(let i=0;i<3;i++){
    const k=(time*.65+i/3)%1;
    oval(c,25-k*48,-1+i*4,(1-k)*22,2,'#c6ffff');
  }
  c.translate(0,Math.sin(time*3+b.lane)*2);
  if(art.boats){
    const top=b.lane*ROW_HEIGHT;
    c.drawImage(art.boats,0,top,1254,ROW_HEIGHT,0,-h+4,w,h);
  }else{
    box(c,12,-40,237,40,20,b.color);
    label(c,b.name,130,-21,21,'#fff');
  }
  for(const px of [80,165]){
    c.save();c.translate(px,-29);
    c.rotate(.38+Math.sin(stroke*Math.PI*2)*.76);
    box(c,-3,-6,6,46,3,'#874223');
    box(c,-7,22,14,24,6,'#f99836');
    box(c,-5,24,4,17,2,'#ffcc73');
    c.restore();
  }
  c.restore();
}

export function drawLake(c,h){
  const time=h.still?0:h.t, player=h.boats[1];
  const top=-view.top;
  const shore=art.lake||art.hill;
  c.fillStyle='#55dbed';c.fillRect(0,top,1366,130-top);
  if(shore){
    const depth=130-top;
    c.drawImage(shore,0,shore.height*.71-depth*shore.width/1366,
      shore.width,depth*shore.width/1366,0,top,1366,depth);
  }
  const water=c.createLinearGradient(0,126,0,434);
  water.addColorStop(0,'#45d9dc');water.addColorStop(1,'#009cb3');
  c.fillStyle=water;c.fillRect(0,125,1366,314);
  for(let i=0;i<90;i++){
    const x=(i*137+14500-player.a*2-time%180*5)%1440-40;
    oval(c,x,132+(i*79)%292,6+i%16,2,'#e9fffb66');
  }
  for(const y of [225,326]){
    for(let i=0;i<25;i++){
      const x=12+i*56;
      box(c,x,y,28,5,3,'#ffffff99');
      if(i%4===0)oval(c,x+15,y,7,5,'#fff6d9');
    }
  }
  for(let i=0;i<22;i++)for(let j=0;j<2;j++)
    box(c,FINISH+j*14,125+i*14,14,14,0,(i+j)%2?'#136276':'#fff9df');
  box(c,FINISH-39,91,106,36,18,'#11495c');
  label(c,'ゴール',FINISH+14,109,19,'#fff');
  const stroke=h.move&&!h.still?Math.min(1,(h.t-h.move.at)/.7):0;
  for(const b of h.boats){
    const x=START+Math.min(1.1,b.a/h.length)*(FINISH-START);
    const y=206+101*b.lane;
    boat(c,b,x,y,time,stroke);
    if(b.isPlayer){
      box(c,x+10,y-58,84,40,20,'#c63539');
      label(c,'きみ',x+52,y-38,22,'white');
    }
  }
  box(c,0,432,1366,166+view.bottom,0,'#fff4db');
  box(c,0,432,1366,7,0,'#edc890');
  if(h.finished)return;
  const q=h.current,slots=q.strokes;
  const w=Math.min(86,404/slots.length);
  slots.forEach(({g},i)=>{
    const x=683+(i-(slots.length-1)/2)*w, filled=i<h.step||i===h.step&&h.move;
    box(c,x-w/2+3,472,w-6,74,18,filled?'#b6ebc9':i===h.step?'#ffe092':'#e0e8df');
    if(filled) label(c,g.g,x,505,g.g.length>2?25:36,ink,'Andika');
    else box(c,x-16,520,32,4,2,'#577879');
  });
  const msg=h.failed?'「きく」で もういちど':h.miss?'みどりの オールを タップ！':h.move?'その ちょうし！':!h.ready?'よく きいてね…':h.step?'つぎの おとで こごう！':'さいしょの おとで こごう！';
  box(c,371,14,624,64,32,'#fffaf0');
  label(c,msg,632,46,26);
  label(c,(h.index+1)+' / '+h.rounds.length,931,46,22,'#007567');
}
