import {pose} from './paint.js';
import { shade, rr } from './engine.js';

const HATS = ['none', 'cap', 'crown', 'party', 'flower', 'tophat', 'star', 'halo', 'grad'];
/** The unit that opens each hat. They are spread over the course so there is always a next one. */
export const HAT_UNIT = [null, 1, 4, 7, 10, 16, 22, 31, 46];
export const hatFor = unitsPassed => HATS[Math.min(unitsPassed, HATS.length - 1)];
export const HAT_LIST = HATS;
/** The child can choose which open hat to wear (state.hat). hatFloor keeps hats won under the older rule. */
export const hatsUnlocked = st => st?.graduated ? HATS.length - 1 : Math.max(st?.hatFloor || 0, HAT_UNIT.filter(u => u != null && st?.units?.[u]?.passed).length);
export const hatOf = st => { const i = HATS.indexOf(st?.hat); return i >= 0 && i <= hatsUnlocked(st) ? st.hat : HATS[hatsUnlocked(st)]; };

/** mood: idle|happy|oops|think. mouth: phoneme mouth pose or null. t: time in seconds for idle motion. */
export function drawMonster(c, x, y, size, { color = '#58c46a', mouth = null, mood = 'idle', t = 0, hat = 'none', action = null, jump = 0 } = {}) {
  const s = size / 200;
  const bob = Math.sin(t * 2.4) * 3.5, breathe = 1 + Math.sin(t * 2.4) * 0.018;
  const hop = mood === 'happy' && !action ? -Math.abs(Math.sin(t * 7)) * 10 : 0;
  c.save(); c.translate(x, y);
  // ground shadow (stays on the ground while the body bobs)
  c.save(); c.translate(0, 104 * s); c.fillStyle = 'rgba(20,60,50,.22)'; const sh = 1 - (bob + hop + jump) / -90; c.beginPath(); c.ellipse(0, 0, 88 * s * Math.min(1.1, sh), 13 * s * Math.min(1.1, sh), 0, 0, 7); c.fill(); c.restore();
  c.translate(0, (bob + hop + jump) * s); c.scale(s, s * breathe);
  const frame = mouth || action === 'speak' ? 1 : mood === 'oops' ? 3 :
    action === 'read' || mood === 'think' ? 5 : action === 'point' ? 4 : mood === 'happy' ? 2 : 0;
  pose(c, 'guide', 3, frame, 4, 5, 224);
  if (mouth) {
    // Keep the original articulation demo beside the guide.
    c.save(); c.translate(83, -54); c.scale(.84,.84);
    c.fillStyle = '#fff8e3'; c.beginPath(); c.arc(0,0,45,0,7); c.fill();
    drawMouth(c, 0, 0, mouth, color, t);
    c.restore();
  }
  if (hat !== 'none') drawHat(c, hat);
  c.restore();
}

function drawMouth(c, x, y, m, color, t) {
  c.save(); c.translate(x, y);
  const dark = '#3b1620', tongue = '#ff7f95', teeth = '#fff';
  const lipLine = shade(color, -0.5);
  c.lineWidth = 5; c.lineCap = 'round';
  switch (m) {
    case 'lips': // m b p: lips pressed
      c.strokeStyle = lipLine; c.beginPath(); c.moveTo(-26, 0); c.quadraticCurveTo(0, 8, 26, 0); c.stroke();
      c.fillStyle = shade(color, -0.1); rr(c, -22, -7, 44, 14, 7); c.fill(); c.strokeStyle = lipLine; c.stroke(); break;
    case 'teeth': // s z: teeth together, smile
      c.fillStyle = dark; rr(c, -34, -10, 68, 26, 10); c.fill(); c.fillStyle = teeth; rr(c, -30, -10, 60, 11, 4); c.fill(); rr(c, -30, 6, 60, 9, 4); c.fill(); break;
    case 'teethLip': // f v: top teeth on lower lip
      c.fillStyle = dark; rr(c, -32, -8, 64, 24, 10); c.fill(); c.fillStyle = teeth; rr(c, -26, -8, 52, 12, 4); c.fill();
      c.fillStyle = shade(color, -0.1); rr(c, -26, 5, 52, 12, 6); c.fill(); break;
    case 'tongue': // t d n l: tongue up behind teeth
      c.fillStyle = dark; rr(c, -32, -8, 64, 32, 12); c.fill(); c.fillStyle = teeth; rr(c, -26, -8, 52, 9, 3); c.fill();
      c.fillStyle = tongue; c.beginPath(); c.ellipse(0, -1, 20, 12, 0, 0, 7); c.fill(); break;
    case 'tongueOut': // th: tongue between the teeth
      c.fillStyle = dark; rr(c, -30, -8, 60, 24, 10); c.fill(); c.fillStyle = teeth; rr(c, -26, -8, 52, 9, 3); c.fill(); rr(c, -26, 8, 52, 8, 3); c.fill();
      c.fillStyle = tongue; c.beginPath(); c.ellipse(0, 6, 17, 9, 0, 0, 7); c.fill(); break;
    case 'round': // w oo: small round
      c.fillStyle = dark; c.beginPath(); c.ellipse(0, 4, 15, 18, 0, 0, 7); c.fill(); c.strokeStyle = lipLine; c.stroke(); break;
    case 'open': // a: wide open
      c.fillStyle = dark; c.beginPath(); c.ellipse(0, 6, 34, 30, 0, 0, 7); c.fill(); c.fillStyle = tongue; c.beginPath(); c.ellipse(0, 24, 22, 11, 0, 0, 7); c.fill(); break;
    case 'mid': // o u e: medium
      c.fillStyle = dark; c.beginPath(); c.ellipse(0, 5, 26, 20, 0, 0, 7); c.fill(); c.fillStyle = tongue; c.beginPath(); c.ellipse(0, 17, 16, 7, 0, 0, 7); c.fill(); break;
    case 'smile': // i ee, happy
      c.fillStyle = dark; c.beginPath(); c.moveTo(-40, -4); c.quadraticCurveTo(0, 46, 40, -4); c.quadraticCurveTo(0, 8, -40, -4); c.fill();
      c.fillStyle = teeth; c.beginPath(); c.moveTo(-34, -2); c.quadraticCurveTo(0, 14, 34, -2); c.quadraticCurveTo(0, 6, -34, -2); c.fill(); break;
    case 'throat': // k g h: mouth open slightly, throat
      c.fillStyle = dark; c.beginPath(); c.ellipse(0, 6, 22, 22, 0, 0, 7); c.fill(); c.fillStyle = tongue; c.beginPath(); c.ellipse(10, 14, 11, 8, 0, 0, 7); c.fill(); break;
    case 'flat': c.strokeStyle = lipLine; c.beginPath(); c.moveTo(-22, 10); c.quadraticCurveTo(0, 2, 22, 10); c.stroke(); break;
    default: // rest: gentle smile
      c.strokeStyle = lipLine; c.beginPath(); c.moveTo(-30, 0); c.quadraticCurveTo(0, 26 + Math.sin(t * 2) * 2, 30, 0); c.stroke();
  }
  c.restore();
}

function drawHat(c, hat) {
  c.save(); c.translate(13, -69); c.scale(.72,.72);
  if (hat === 'cap') { c.fillStyle = '#d93f46'; c.beginPath(); c.arc(0, 4, 50, Math.PI, 0); c.closePath(); c.fill(); c.fillStyle = '#ff6b6b'; c.beginPath(); c.arc(0, 0, 46, Math.PI * 1.05, Math.PI * 1.95); c.closePath(); c.fill(); c.fillStyle = '#d93f46'; c.beginPath(); c.ellipse(34, 8, 40, 9, 0.08, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -46, 6, 0, 7); c.fill(); }
  if (hat === 'crown') { c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(-46, 8); c.lineTo(-46, -30); c.lineTo(-23, -8); c.lineTo(0, -40); c.lineTo(23, -8); c.lineTo(46, -30); c.lineTo(46, 8); c.closePath(); c.fill(); c.strokeStyle = '#c9971c'; c.lineWidth = 4; c.stroke(); }
  if (hat === 'party') { c.fillStyle = '#ff7ac8'; c.beginPath(); c.moveTo(-34, 8); c.lineTo(0, -80); c.lineTo(34, 8); c.closePath(); c.fill(); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(0, -82, 9, 0, 7); c.fill(); }
  if (hat === 'flower') { for (let i = 0; i < 6; i++) { c.fillStyle = '#ff8fb8'; c.beginPath(); c.ellipse(Math.cos(i) * 20, -10 + Math.sin(i) * 20, 14, 14, 0, 0, 7); c.fill(); } c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(0, -10, 12, 0, 7); c.fill(); }
  if (hat === 'tophat') { c.fillStyle = '#2b2f4a'; c.fillRect(-30, -64, 60, 70); c.fillRect(-52, 0, 104, 12); c.fillStyle = '#e24b4b'; c.fillRect(-30, -16, 60, 12); }
  if (hat === 'star') { c.fillStyle = '#ffd23f'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 22 : 50; c.lineTo(Math.cos(a) * r, -30 + Math.sin(a) * r); } c.closePath(); c.fill(); }
  if (hat === 'grad') { c.fillStyle = '#23395b'; c.beginPath(); c.roundRect(-34, -22, 68, 30, 8); c.fill(); c.fillStyle = '#2f4d78'; c.beginPath(); c.moveTo(0, -52); c.lineTo(66, -28); c.lineTo(0, -4); c.lineTo(-66, -28); c.closePath(); c.fill(); c.strokeStyle = '#ffd23f'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, -28); c.lineTo(44, -20); c.lineTo(44, 8); c.stroke(); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(44, 12, 8, 0, 7); c.fill(); }
  if (hat === 'halo') { c.strokeStyle = '#ffe680'; c.lineWidth = 9; c.beginPath(); c.ellipse(0, -22, 46, 12, 0, 0, 7); c.stroke(); }
  c.restore();
}
