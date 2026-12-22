// Painted scenery and character atlases. Labels and targets stay in stage coordinates.
export const art = {};
export async function loadPaint(names) {
  await Promise.all(names.split(' ').map(async name => {
    if (art[name]) return;
    const image = new Image();
    image.src = new URL('../../assets/paint/' + name + '.webp', import.meta.url);
    await image.decode();
    if (name === 'run') {
      // The runner has a translucent paper margin. Apply the sprite's own
      // alpha as a mask once at load time so scenery shows through the gaps.
      const layer = document.createElement('canvas');
      layer.width = image.width;
      layer.height = image.height;
      const ctx = layer.getContext('2d');
      ctx.drawImage(image,0,0);
      ctx.globalCompositeOperation = 'destination-in';
      for (let i=0;i<9;i++) ctx.drawImage(image,0,0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(layer,0,0);
      ctx.drawImage(layer,0,0);
      art[name] = layer;
    } else art[name] = image;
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
  // The dragon's horns extend above the midpoint of the left column.
  const split = sheet === 'friends' && index % 2 === 0 ? h * .965 : h;
  const lower = index >= columns;
  if (sheet === 'friends' && index === 2) {      // a speck of the picture above sits in this corner
    c.beginPath(); c.rect(-width / 2, -height * .4, width, height); c.rect(-width * .34, -height / 2, width, height * .11); c.clip();
  }
  c.drawImage(image, index % columns * w, lower ? split : 0, w, lower ? image.height-split : split,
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
