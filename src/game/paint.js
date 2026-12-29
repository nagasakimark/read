// Painted scenery and character atlases. Labels and targets stay in stage coordinates.
export const art = {};
export async function loadPaint(names) {
  await Promise.all(names.split(' ').map(async name => {
    if (art[name]) return;
    const image = new Image();
    image.src = new URL('../../assets/paint/' + name + '.webp', import.meta.url);
    await image.decode();
    art[name] = image;
  }));
}

export function pose(c, sheet, columns, index, x, y, width, flip = false) {
  const image = art[sheet];
  if (!image) return;
  const w = image.width / columns, h = image.height / 2;
  const height = width * h / w;
  c.save();
  c.translate(x, y);
  if (flip) c.scale(-1, 1);
  c.drawImage(image, index % columns * w, index >= columns ? h : 0, w, h,
    -width / 2, -height / 2, width, height);
  c.restore();
}

// Each sheet contains four spreads in reading order. Extra panels are covers.
const spreads = {s1a:[0,0],s2a:[1,0],s2b:[2,0],s3a:[3,0],s3b:[3,3],s3c:[0,3]};
export function illustration(c,id,page,x,y,w,h){
  const entry=spreads[id];
  if(!entry || entry[1]+page>=4)return false;
  const sheet=art['pages'+entry[0]], i=entry[1]+page;
  if(!sheet)return false;
  const sw=sheet.width/2, sh=sheet.height/2;
  const scale=Math.max(w/(sw-12),h/(sh-12));
  c.drawImage(sheet,(i%2+.5)*sw-w/scale/2,(Math.floor(i/2)+.5)*sh-h/scale/2,
    w/scale,h/scale,x,y,w,h);
  return true;
}

// Shared by the activity cards, listening comparisons and live practice games.
export function friend(c,id,x,y,size,open=false){
  c.save();c.translate(x,y);c.scale(size/160,size/160);
  const ink='#263345',cream='#fff1d3';
  const dot=(x,y,w,h,col,a=0)=>{
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,a,0,7);c.fill();
  };
  const shape=(col,d)=>{c.fillStyle=col;c.fill(new Path2D(d));};
  const mirror=fn=>{for(const d of [1,-1]){c.save();c.scale(d,1);fn();c.restore();}};
  const eyes=(gap,h)=>{
    mirror(()=>{
      dot(gap,h,7,10,ink);dot(gap-2,h-4,2.6,3,'white');
      dot(gap+13,h+12,8,5,'#ff8477');
    });
  };
  const smile=h=>{
    dot(0,h,12,10,ink);dot(0,h+4,8,5,'#ff796c');
  };
  dot(0,69,51,7,'#154d641d');
  if(id===0){
    // A bubble with tiny fins and a translucent rim.
    mirror(()=>dot(54,16,21,13,'#109fbf',-.42));
    dot(0,0,60,60,'#138fbe');dot(0,-4,58,57,'#52dafa');
    dot(0,15,46,36,'#a3f4fa');dot(-28,-39,15,7,'#fff',-.56);
    dot(-9,-47,5,4,'#fff');eyes(19,-4);smile(16);
    for(const [x,y,r] of [[55,-56,14],[71,-32,7]]){
      dot(x,y,r,r,'#4cc8ed');dot(x-2,y-4,r*.36,r*.25,'#fff');
    }
  }else if(id===1){
    mirror(()=>{
      dot(37,-43,22,22,'#964b32');dot(37,-43,13,13,'#ffc289');
      dot(38,19,14,23,'#a95633',-.82);
    });
    dot(0,32,38,36,'#bc6936');dot(0,36,23,25,cream);
    mirror(()=>dot(24,58,18,13,'#93432c'));
    dot(0,-13,57,46,'#ca733e');dot(0,4,26,20,cream);
    eyes(23,-17);dot(0,-2,10,7,ink);smile(12);
    dot(0,8,16,3,cream);
  }else if(id===2){
    mirror(()=>{
      shape('#ffb042','M26 -33 Q55 -48 52 -73 Q71 -53 47 -22Z');
      shape('#007f77','M30 18 Q66 -11 77 8 L66 13 L76 28 L42 36Z');
      dot(49,-25,22,12,'#0b907e',-.44);
    });
    dot(0,27,38,42,'#009d82');dot(0,37,24,31,'#ffe3a4');
    mirror(()=>dot(29,58,17,11,'#008870'));
    dot(0,-14,56,44,'#12bd93');eyes(24,-22);
    dot(0,7,39,21,'#85e6a5');mirror(()=>dot(11,2,4,5,'#137665'));
    shape(cream,'M-24 18 L-16 32 L-10 19 M24 18 L16 32 L10 19');
    shape('#047567','M-26 12 Q0 26 26 12 Q0 34 -26 12');
  }else{
    const fur='#8953ce';
    mirror(()=>{
      dot(53,19,22,13,'#693cae',-.66);
      dot(28,58,20,12,'#52328a');
      shape('#ff9374','M23 -40 Q49 -46 46 -66 Q69 -52 49 -24Z');
    });
    dot(0,2,62,59,fur);
    for(let i=-2;i<=2;i++)dot(i*17,-48+4*i*i,15,17,fur);
    eyes(19,-21);
    const h=open?31:21;
    dot(0,16,42,h,'#482044');dot(0,16+h*.54,23,h*.42,'#ff6e88');
    mirror(()=>dot(18,19-h*.89,6,8,cream));
  }
  c.restore();
}
