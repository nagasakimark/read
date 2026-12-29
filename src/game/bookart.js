// One composition per title, reused on the shelf, the choice card and the reader.
// Use the subject of the story when the opening page only sets the scene.
import {illustration} from './paint.js';
import {renderDrawing,splitPictures} from './vocabulary.js';

const subjects={
 s4a:'🐔🎩',s5c:'👦🤒',s6c:'🚐🏁',s7a:'👧🐔',s7c:'🍓🫙',
 s9c:'🦋',s11a:'⛺🌲',s11c:'🥛🍱',s13b:'💡🧑',s14a:'🐸🦀',s14c:'🥁💧',
 s15c:'🦐🍱',s16a:'⛺👦',s16b:'🐟🎣',s17a:'🌳🐝',s17d:'🦒👧',
 s18d:'⛵🐐',s19a:'💡🌙',s19d:'🦉🌙',s20d:'🚜🌩',s21a:'✉️👧',s21d:'🎡🎈',
 s22b:'🌌',s22a:'🐰',s22c:'🐶',s24b:'🫏',s25a:'⚽☀️',s25b:'🏺',s25d:'🪁☀️',
 s26b:'🌊⛵',s27a:'⛄❄️',s27d:'👦⛄',s28d:'🐦🪱',s29c:'🌅',s30d:'🎪',
 s31a:'📱👦',s31c:'🐑⛰️',s32c:'⛄🧣',s32d:'🐰🤖',s33a:'🐢',s33c:'🦓🐼',
 s33d:'🐢🫧',s34d:'🐌🐛',s35a:'📦🔑',s35c:'🧁',s36a:'🏃🐇',s36d:'🏃🏁',
 s37b:'🌱🦋',s38e:'🐱🌷',s38f:'📦🚀',s38c:'🌧️☀️',s38d:'🚀🌕',s39c:'👴',
 s40a:'👦⏰',s40b:'👵☀️',s41a:'🏫🎶',s41b:'👧🍰',s41c:'🌤️',s42a:'🍅🍅🍅',
 s42b:'🌈🍱',s42c:'🍫🌳',s43a:'🏛️🗺️',s43b:'🧑‍🚒🌙',s43c:'🚋🏘️',
 s44a:'📅🍁',s44b:'🐉🥁',s44c:'📦❄️',s45a:'🐘🦒',s45b:'✉️🇰🇪',
 s45c:'🛍️👦',s46a:'🦌🗺️',s46b:'🏃🏁',s46c:'🧑‍🎓🏫'
};
const palettes=[
 ['#83deef','#fff3c2','#6bc38c','#1a9879'],['#ffac99','#ffecad','#c78bc4','#82558e'],
 ['#9aa3eb','#ffdad1','#929adc','#5b66ac'],['#8fe3cd','#fff8ce','#94ce65','#228b72'],
 ['#243777','#716cba','#454984','#283561'],['#74cdf9','#fffad3','#47cace','#148cb3']
];
const coverKeys=new Map();
export function bookArt(c,story,page,x,y,w,h,cover=false){
  if(illustration(c,story.id,page,x,y,w,h))return;
  const value=(cover&&subjects[story.id])||story.pages[page].pic;
  if(!coverKeys.has(value))coverKeys.set(value,splitPictures(value));
  const cast=coverKeys.get(value), n=cast.length;
  const props={s4a:{'🎩':'Ⓗ'},s33a:{'🐢':'Ⓣ'},s25b:{'🏺':'Ⓒ'}};
  const item=(id,x,y,size)=>renderDrawing(c,props[story.id]?.[id]||id,x*w,y*h,size);
  const seed=story.unit*13+story.id.charCodeAt(story.id.length-1);
  const night=/[🌑🌕🌙🌌🌃🌠🚀]/u.test(value);
  const sea=/[⛵🌊🚢🐟🐬🐋🏝🏖🏊🐠]/u.test(value);
  const snow=/[⛄❄🥶]/u.test(value);
  const race=story.id==='s46b'||story.id==='s36d';
  const indoors=/[📖📚🍱📓✏🎹🧁🍰🎒🍜🥛🍽🛋]/u.test(value);
  const [top,base,hill,front]=snow?['#82cefa','#f6fbff','#e3f8ff','#badff4']:
    palettes[night?4:sea?5:seed%4];
  c.save();c.translate(x,y);
  c.beginPath();c.rect(0,0,w,h);c.clip();
  const sky=c.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,top);sky.addColorStop(1,base);c.fillStyle=sky;c.fillRect(0,0,w,h);
  const oval=(x,y,rx,ry,col)=>{
    c.fillStyle=col;c.beginPath();c.ellipse(w*x,h*y,w*rx,h*ry,0,0,7);c.fill();
  };
  if(night){
    for(let i=0;i<20;i++)oval((i*73%101)/100,(i*33%67)/100,.008,.01,'#fff8cb');
  }else{
    for(const [cx,cy] of [[.13,.19],[.9,.29]]){
      oval(cx,cy,.14,.048,'#ffffffbb');oval(cx,cy-.04,.068,.062,'#fff9e9');
    }
  }
  oval(.16,.98,.65,.33,hill);oval(.94,1,.64,.39,hill);
  if(sea){c.fillStyle=hill;c.fillRect(0,h*.65,w,h*.35);}
  oval(.5,1.18,.83,.4,front);
  const unit=Math.min(w,h);
  if(race){
    c.fillStyle='#de6953';c.fillRect(0,h*.65,w,h*.35);
    c.fillStyle='#fff7de';
    for(const f of [.69,.88])c.fillRect(0,h*f,w,h*.02);
    for(let i=0;i<10;i++){
      c.fillStyle=i%2?'#fff9d0':'#ed6053';c.beginPath();
      c.moveTo(i*w/10,0);c.lineTo((i+.5)*w/10,h*.11);c.lineTo((i+1)*w/10,0);c.fill();
    }
  }else if(indoors&&!sea&&!night){
    c.fillStyle='#ffe5b5';c.fillRect(0,0,w,h);
    c.fillStyle='#fff1d0';for(let i=0;i<10;i++)c.fillRect(w*i/10,0,w*.04,h);
    item('🪟',.16,.25,unit*.38);
    c.fillStyle='#ca7953';c.fillRect(0,h*.69,w,h*.31);
    c.fillStyle='#eda369';c.fillRect(0,h*.69,w,h*.08);
  }else if(snow){
    for(let i=0;i<19;i++)oval((i*37%97)/100,(i*13%57)/100,.009,.014,'#fff');
  }else if(sea){
    for(let i=0;i<9;i++)oval(i*.15,.75+.11*(i%2),.054,.01,'#a8fbff');
  }else if(!night){
    for(const edge of [.03,.97]){
      const size=unit*(.34+(seed%3)*.068);
      item(seed%2?'🌲':'🌳',edge,.60,size);
    }
  }
  if(story.id==='s4a'&&(cover||page===0)){
    item('🐔',.45,.59,.82*unit);item('Ⓗ',.54,.24,.44*unit);
    c.restore();return;
  }
  // Stand a character in front of a landmark. Keep the original order for
  // pages with speech, counts or a sequence of events.
  const big=cover&&n===2;
  const count=Math.max(1,n);
  const size=Math.min(.82*h, .94*w/count);
  for(let j=0;j<n;j++){
    const i=big?1-j:j;
    let span=n===1?.84*unit:size;
    let cx=(i+.5)/count,cy=.54;
    if(big){
      cx=i?.705:.327;cy=i?.432:.591;
      span=Math.min(i?.61*h:.76*h,i?.53*w:.617*w);
    }
    oval(cx,cy+.394*span/h,span*.35/w,.039,'#14365b26');
    item(cast[i],cx,cy,span);
  }
  if(!race&&!indoors&&!sea)for(let i=0;i<6;i++){
    const right=i>2,px=right?1-(i-3)*.052:i*.052;
    oval(px,.99,.064,.07+.033*((i+seed)%4),hill);
    if(i===1||i===4)oval(px,.93,.02,.027,'#fff2bc');
  }
  c.restore();
}
