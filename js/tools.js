// The doctor's bag: a toy vet set in blue, red and white. Every tool points left, because the
// patient is on the left, and TIP says which point of the picture has to touch the patient.
import { shade, fill, line, circ, oval, box, sprite } from './art.js';
import { TAU, clamp } from './core.js';

const BLUE = '#1F9BE3', DEEP = '#1579BD', RED = '#E2352C', WHITE = '#FBFAF6', TEAL = '#1C94B4', MILK = '#FFFFFF', TUBE = '#D3DEE6';
const gloss = (c, d, w = 8) => line(c, d, 'rgba(255,255,255,.5)', w);

export function paw(c, x, y, s, col, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  fill(c, 'M0,-6C22,-6 40,18 38,34C36,50 18,46 0,46C-18,46 -36,50 -38,34C-40,18 -22,-6 0,-6Z', col);
  oval(c, -42, -8, 11, 16, col, -0.45); oval(c, -16, -30, 12, 18, col, -0.1); oval(c, 16, -30, 12, 18, col, 0.1); oval(c, 42, -8, 11, 16, col, 0.45);
  c.restore();
}
function asterisk(c, x, y, r, col, w = r * 0.55) {
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI + TAU / 4, u = Math.cos(a) * r, v = Math.sin(a) * r; c.beginPath(); c.moveTo(x - u, y - v); c.lineTo(x + u, y + v); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'butt'; c.stroke(); }
}
/** Bandage cloth: paw prints on teal, filling a rectangle. */
export function cloth(c, x, y, w, h, r = 8) {
  c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip();
  c.fillStyle = TEAL; c.fillRect(x, y, w, h);
  for (let i = 0, px = x + 12; px < x + w + 20; px += 30, i++) for (let py = y + (i % 2 ? 4 : 20); py < y + h + 14; py += 34) paw(c, px, py, 0.26, WHITE, i % 2 ? 0.4 : -0.3);
  c.restore();
}

// `k` is how far the tool's job is, from 0 to 1.
const DRAW = {
  stethoscope(c) {
    for (const s of [-1, 1]) { line(c, `M${s * 8},-22C${s * 16},-52 ${s * 46},-50 ${s * 50},-76`, TUBE, 12); line(c, `M${s * 50},-72C${s * 54},-96 ${s * 34},-100 ${s * 24},-98`, BLUE, 15); circ(c, s * 22, -98, 12, BLUE); }
    line(c, 'M0,-10C4,40 84,20 78,58C74,88 20,60 -28,68', TUBE, 12);
    circ(c, 0, -14, 25, RED); circ(c, 0, -17, 18, shade(RED, 0.16)); paw(c, 0, -18, 0.26, RED);
    box(c, -36, 56, 24, 20, 6, DEEP); circ(c, -58, 66, 37, DEEP); circ(c, -58, 63, 35, BLUE); circ(c, -58, 63, 19, shade(BLUE, 0.28)); gloss(c, 'M-82,54Q-76,38 -62,37', 6);
  },
  thermometer(c, k) {
    box(c, -104, -11, 60, 22, 11, '#8E1D1A'); fill(c, 'M-62,-13L-34,-27L-34,27L-62,13Z', DEEP);
    box(c, -42, -29, 128, 58, 24, BLUE); fill(c, 'M74,-26Q104,-24 104,0Q104,24 74,26Z', TUBE);
    circ(c, -18, 0, 17, WHITE); line(c, 'M-18,0L-10,-9', RED, 4);
    box(c, 6, -9, 66, 18, 9, DEEP); box(c, 9, -6, 12 + 48 * k, 12, 6, RED); gloss(c, 'M-24,-21L62,-21', 6);
  },
  otoscope(c) {
    line(c, 'M34,-24L56,94', DEEP, 32); line(c, 'M33,-26L54,90', BLUE, 28); line(c, 'M26,-60L34,-20', BLUE, 22);
    fill(c, 'M-94,-66L-94,-48L-24,-26L-24,-92Z', BLUE); fill(c, 'M-94,-57L-94,-48L-24,-26L-24,-57Z', DEEP);
    box(c, -26, -98, 64, 76, 20, BLUE); box(c, 24, -94, 22, 68, 10, DEEP); circ(c, 4, -60, 15, '#FFF0A8'); gloss(c, 'M38,8L48,62', 6);
  },
  stick(c) { c.save(); c.rotate(0.42); box(c, -112, -17, 224, 34, 17, '#E9C48E'); box(c, -112, -17, 224, 28, 15, '#F6DCB2'); line(c, 'M-80,-6Q0,-12 84,-5M-60,4Q10,0 60,5', '#EACB9A', 3); c.restore(); },
  syringe(c, k) {
    const px = 66 - 44 * k;
    box(c, 20, -13, px + 26, 26, 4, TUBE); box(c, px + 38, -29, 13, 58, 6, TUBE);
    fill(c, 'M-104,-4L-104,4L-70,17L-70,-17Z', DEEP); box(c, -72, -26, 108, 52, 12, BLUE); box(c, 22, -45, 16, 90, 8, DEEP);
    box(c, -56, -8, 68, 16, 8, DEEP); box(c, -53, -5, 62 - 58 * k, 10, 5, '#FF8FB4'); box(c, 2 - 50 * k, -12, 12, 24, 4, WHITE); gloss(c, 'M-60,-18L16,-18', 6);
  },
  cream(c) {
    box(c, -100, -23, 46, 46, 8, TUBE); line(c, 'M-88,-16V16M-76,-16V16', '#B4C2CD', 4);
    fill(c, 'M-56,-31Q-52,-36 -44,-37L84,-49L84,49L-44,37Q-52,36 -56,31Z', WHITE);
    c.save(); c.beginPath(); c.moveTo(-34, -38); c.lineTo(66, -47.5); c.lineTo(66, 47.5); c.lineTo(-34, 38); c.closePath(); c.clip(); c.fillStyle = BLUE; c.fillRect(-40, -60, 110, 120);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) paw(c, -30 + i * 25, -40 + j * 26 + (i % 2) * 12, 0.2, DEEP, i - j);
    c.restore(); line(c, 'M70,-47V47', RED, 6); box(c, 84, -50, 20, 100, 5, '#EDF1F3');
    circ(c, 16, 0, 33, WHITE); c.save(); c.beginPath(); c.rect(-20, -34, 38, 68); c.clip(); circ(c, 16, 0, 28, RED); c.restore(); asterisk(c, 4, 0, 11, WHITE); paw(c, 30, 0, 0.17, BLUE);
  },
  bandage(c) {
    c.save(); c.rotate(-0.12); cloth(c, -104, -2, 150, 58); box(c, -108, -4, 18, 62, 6, WHITE); c.restore();
    circ(c, 46, -4, 57, DEEP); circ(c, 46, -8, 55, TEAL); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; paw(c, 46 + Math.cos(a) * 40, -8 + Math.sin(a) * 40, 0.24, WHITE, a); }
    circ(c, 46, -8, 24, shade(TEAL, 0.35)); line(c, 'M46,-8m-12,0a12,12 0 1 1 12,12', TEAL, 6);
  },
  bottle(c, k) {
    box(c, -34, -46, 138, 92, 30, '#BFD3DC'); c.save(); c.beginPath(); c.roundRect(-26, -38, 122, 76, 24); c.clip(); c.fillStyle = MILK; c.fillRect(-30, -40 + 78 * k, 130, 90); c.restore();
    fill(c, 'M-104,-12Q-110,0 -104,12L-76,17L-76,-17Z', BLUE); fill(c, 'M-80,-30L-62,-44L-30,-44L-30,44L-62,44L-80,30Z', BLUE); line(c, 'M-62,-34V34M-46,-36V36', DEEP, 5); gloss(c, 'M-8,-30L68,-30', 8);
  },
  clamp(c, k) { // two rings to hold, a crossing, and round claws that close as k grows
    const o = 0.2 * (1 - k);
    for (const s of [1, -1]) { c.save(); c.translate(18, 0); c.rotate(s * o); c.lineCap = 'round'; c.strokeStyle = s > 0 ? shade(RED, -0.14) : RED;
      c.lineWidth = 18; c.beginPath(); c.moveTo(42, -s * 28); c.lineTo(-34, s * 16); c.stroke();
      c.lineWidth = 14; c.beginPath(); c.arc(-74, 0, 40, s * 0.35, s * 2.75, s < 0); c.stroke();
      c.lineWidth = 13; c.beginPath(); c.arc(61, -s * 40, 23, 0, TAU); c.stroke(); c.restore(); }
    circ(c, 18, 0, 11, shade(RED, -0.3));
  },
};
export const TIP = { stethoscope: [-58, 63], thermometer: [-96, 0], otoscope: [-90, -57], stick: [-98, -44], syringe: [-100, 0], cream: [-98, 0], bandage: [-60, 26], bottle: [-104, 0], clamp: [-90, 0] };
/** A tool as a sticker. The moving part has a few positions, each painted once. */
export const tool = (name, k = 0) => { const n = Math.round(clamp(k, 0, 1) * 8) / 8; return sprite(`tool|${name}|${n}`, 236, (c) => DRAW[name](c, n), { edge: 8 }); };

const SIDE = 'M-132,-62L132,-74L142,104Q142,128 116,128L-118,132Q-144,132 -142,106Z';
/** The blue bag with red handles, paw print on the front. */
export const bag = () => sprite('tool|bag', 310, (c) => {
  line(c, 'M-72,-62C-64,-146 40,-146 52,-68', shade(RED, -0.22), 17);
  fill(c, 'M-132,-62L-112,-84L112,-94L132,-74Z', '#0F5F96');
  fill(c, SIDE, BLUE); fill(c, 'M112,-73L132,-74L142,104Q142,128 116,128L104,128Z', DEEP);
  line(c, 'M-64,-34L-64,-60C-58,-150 48,-158 60,-66L60,-40', RED, 19);
  for (const x of [-64, 60]) line(c, `M${x - 9},-52L${x + 9},-34M${x + 9},-52L${x - 9},-34`, shade(RED, -0.3), 3);
  paw(c, -6, 34, 1.32, WHITE); asterisk(c, -6, 66, 23, BLUE, 13); line(c, 'M-126,-48L104,-58', DEEP, 3);
}, { edge: 8 });
