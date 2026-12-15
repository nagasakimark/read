import {box,oval,ink} from './town.js';

// Early listening cards share the same silhouettes on ChromeOS, iOS and Windows.
export function picture(c,key,x,y,size){
  const red='#f0554a',leaf='#3caa68',peach='#ffb2a0',gold='#ffc535',brown='#97542e',blue='#4798c3';
  const dot=(x,y,r,color)=>oval(c,x,y,r,r,color);
  const eyes=(d,y)=>{for(const k of [-d,d])dot(k,y,3,ink)};
  const line=(a,b,d,e,w,col)=>{
    c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.lineWidth=w;c.lineCap='round';c.strokeStyle=col;c.stroke();
  };
  c.save();c.translate(x,y);c.scale(size/100,size/100);
  switch(key){
    case '☀️':
      for(let i=0;i<12;i++){c.rotate(Math.PI/6);line(0,34,0,44,6,'#f79a16');}
      dot(0,0,27,gold);break;
    case '🍎':case '🍅':
      line(0,0,4,-37,6,brown);oval(c,14,-31,14,7,leaf);
      for(const k of [-12,12])oval(c,k,6,25,31,red);
      oval(c,-22,-8,5,8,'#ffb59a');
      if(key==='🍅')for(let i=-1;i<=1;i++)line(0,-23,i*23,-12,7,leaf);
      break;
    case '🌳':
      box(c,-7,0,14,45,4,brown);dot(-17,-6,22,leaf);dot(15,-6,23,leaf);dot(0,-21,24,'#6fbb51');break;
    case '🌙':
      c.fillStyle=gold;c.beginPath();c.arc(0,0,40,-.85,2.35);
      c.bezierCurveTo(8,39,38,6,26,-30);c.closePath();c.fill();break;
    case '🧼':
      box(c,-39,-9,78,43,19,'#de77ab');box(c,-39,-16,78,41,19,'#ffa4ce');
      for(const [a,b,r] of [[19,-26,12],[-1,-36,8],[-24,-21,8]]){dot(a,b,r,'#80d7ed');dot(a-2,b-2,r*.42,'#edffff');}break;
    case '🥛':
      box(c,-27,-39,54,82,9,blue);box(c,-23,-35,46,74,6,'#ceefff');
      box(c,-22,-16,44,54,5,'#fffef2');oval(c,0,-16,22,6,'white');break;
    case '🐍':
      oval(c,-6,28,35,12,leaf);oval(c,-5,16,28,12,'#8fd450');line(12,15,10,-21,17,leaf);
      oval(c,12,-21,23,17,'#8fd450');dot(22,-26,4,ink);line(27,-15,45,-11,3,red);break;
    case '🐜':
      for(const a of [-20,-6,5])for(const b of [-1,1])line(a,2,a-9,b*22,4,ink);
      for(const a of [-24,-4,17])dot(a,0,a===-4?10:15,brown);
      line(20,-8,35,-23,3,brown);dot(23,-4,3,ink);break;
    case '🐭':case '🐷':case '🐼':case '🐯':
      {const mouse=key==='🐭',panda=key==='🐼',pig=key==='🐷',fur=mouse?'#95a0b6':pig?'#ff9ca5':panda?'#fffbee':'#ffac36';
      for(const k of [-28,28]){dot(k,-23,16,panda?ink:fur);if(!panda)dot(k,-23,10,peach);}
      oval(c,0,4,39,35,panda?ink:fur);oval(c,0,4,36,32,fur);
      if(panda)for(const k of [-16,16])dot(k,0,11,ink);
      if(key==='🐯')for(const k of [-15,0,15])line(k,-24,k*.7,-14,5,ink);
      if(panda)for(const k of [-16,16])dot(k,0,3,'white');else eyes(16,0);
      oval(c,0,15,pig?16:8,pig?11:5,pig?'#e36c88':ink);if(pig)eyes(6,15);break;}
    case '🧑‍🚀':
      box(c,-26,7,52,37,10,blue);dot(0,-9,36,'#a5c3dc');dot(0,-9,32,'#edfaff');
      oval(c,0,-8,28,22,ink);oval(c,-12,-17,8,4,'#9be1ef');dot(11,34,4,red);break;
    case '🐛':
      for(let i=0;i<5;i++){dot(-32+i*15,16-9*Math.sin(i),12,i%2?leaf:'#92cf4a');}
      dot(23,-8,18,leaf);dot(29,-11,3,ink);line(26,-24,32,-36,3,ink);break;
    case '👃':
      line(4,-32,-7,16,25,peach);oval(c,0,17,29,14,peach);
      for(const k of [-15,15])oval(c,k,22,6,4,brown);break;
    case '🦎':
      line(-36,28,0,0,8,leaf);oval(c,0,0,27,12,leaf);
      for(const i of [-1,1])for(const j of [-1,1])line(i*12,0,i*18,j*22,6,leaf);
      dot(25,-5,14,'#96cd50');dot(30,-9,4,ink);break;
    case '📏':
      c.rotate(-.65);box(c,-46,-14,92,28,3,gold);for(let i=-4;i<5;i++)line(i*10,-13,i*10,i%2?-4:2,2,ink);break;
    case '🍕':
      c.fillStyle=gold;c.beginPath();c.moveTo(0,43);c.lineTo(-38,-30);c.lineTo(38,-30);c.fill();
      line(-37,-30,37,-30,13,brown);for(const k of [-15,15])dot(k,-12,8,red);dot(0,11,7,red);break;
    case '🪺':
      for(const k of [-17,0,17])oval(c,k,-5,11,16,'#73c2d8');
      oval(c,0,14,42,16,brown);for(let i=-2;i<=2;i++)line(i*12-10,10,i*12+5,22,4,'#d89443');break;
    case '🥜':
      c.rotate(.74);for(const y of [-17,17])oval(c,0,y,20,25,'#daa264');
      for(const a of [-9,0,9])line(a,-28,a,28,3,'#b37a45');break;
    default:c.restore();return false;
  }
  c.restore();return true;
}
