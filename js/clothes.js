// The dressing-up wardrobe: loose pieces that fit everyone in the family and can all be worn together.
//   GARMENTS       every piece, by id. `slot` says where it goes, `rail` in which part of the wardrobe it hangs.
//   dress(worn)    { slot: id } → what a Character wants in its `clothes`
//   garment(id)    the piece by itself, as a sticker to drag
// A piece can set colours of the body itself (`kid`) and paint in layers: `back` (wings), `body` (skirts, badges),
// `neck`, `eyes` and `head`. Painters get (pen, m): m holds the measures of whoever wears it, so nothing here knows who that is.
import { C, shade, sprite } from './art.js';
import { TAU } from './core.js';
import { paperPen, hatArt, maskArt } from './character.js';
import { neckArt, lastNecklace } from './beads.js';

const P = (d) => new Path2D(d), flat = { flat: 1 }, KEYCOLS = [C.red, C.orange, C.yellow, C.green, C.blue, C.purple];
const oval = (x, y, rx, ry = rx, a = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, a, 0, TAU); return p; };
/** A path in halves of the head: 1 is half its width or height. Only for M, L, Q and C. */
const S = (m, d) => { let i = 0; return P(d.replace(/-?\d*\.?\d+/g, (n) => (n * (i++ % 2 ? m.H : m.W)).toFixed(2))); };
const star = (x, y, r, a = 0) => { let d = ''; for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.52 : r, b = (i * TAU) / 10 - TAU / 4 + a; d += `${i ? 'L' : 'M'}${x + Math.cos(b) * q},${y + Math.sin(b) * q}`; } return P(d + 'Z'); };
const heart = (x, y, r) => P(`M${x},${y + r * 0.95}C${x - r * 1.5},${y - r * 0.1} ${x - r},${y - r * 1.05} ${x - r * 0.42},${y - r}Q${x},${y - r * 0.95} ${x},${y - r * 0.55}Q${x},${y - r * 0.95} ${x + r * 0.42},${y - r}C${x + r},${y - r * 1.05} ${x + r * 1.5},${y - r * 0.1} ${x},${y + r * 0.95}Z`);
const mirror = (fn) => { for (const d of [-1, 1]) fn(d); };
const bloom = (pen, x, y, r, col, eye = '#FFF3C4') => { for (let i = 0; i < 5; i++) pen.fill(oval(x + Math.cos(i * TAU / 5 - 1.57) * r * 0.62, y + Math.sin(i * TAU / 5 - 1.57) * r * 0.62, r * 0.46), col, flat); pen.fill(oval(x, y, r * 0.34), eye, flat); };

/** The trunk without its arms, to paint patterns inside. */
const trunk = (m) => P(`M${-m.sh},${m.neckY + 10}Q${-m.sh},${m.neckY} ${-m.sh * 0.5},${m.neckY - 1}H${m.sh * 0.5}Q${m.sh},${m.neckY} ${m.sh},${m.neckY + 10}C${m.sh + 2},${m.neckY + m.T * 0.45} ${m.hp * 0.98},${m.neckY + m.T * 0.55} ${m.hp * 0.98},${m.hipY - 14}Q${m.hp * 0.98},${m.hipY - 7} ${m.hp * 0.6},${m.hipY - 6}Q0,${m.hipY - 2} ${-m.hp * 0.6},${m.hipY - 6}Q${-m.hp * 0.98},${m.hipY - 7} ${-m.hp * 0.98},${m.hipY - 14}C${-m.hp * 0.98},${m.neckY + m.T * 0.55} ${-m.sh - 2},${m.neckY + m.T * 0.45} ${-m.sh},${m.neckY + 10}Z`);
const inside = (pen, p, fn) => { const c = pen.c; c.save(); c.clip(p); fn(c); c.restore(); };
/**
 * A skirt from the waist down. len: to where on the legs (1 is the ground), flare: how wide at the hem, in hips,
 * waves: scallops along the hem.
 */
function skirtPath(m, { len = 0.5, flare = 1.4, waist = 0.8, waves = 6, deep = 9 } = {}) {
  const y0 = m.neckY + m.T * waist, y1 = m.hipY + m.leg * len, a = m.hp * (waist < 0.7 ? 0.86 : 0.95), b = m.hp * flare, w = (b * 2) / waves;
  let d = `M${-a},${y0}Q0,${y0 + 6} ${a},${y0}Q${a * 1.12},${(y0 + y1) / 2} ${b},${y1}`;
  for (let i = 0; i < waves; i++) d += `Q${b - w * (i + 0.5)},${y1 + deep * 2} ${b - w * (i + 1)},${y1}`;
  return P(d + `Q${-a * 1.12},${(y0 + y1) / 2} ${-a},${y0}Z`);
}
const skirt = (pen, m, col, o) => { const p = skirtPath(m, o); pen.fill(p, col, { g: [0, m.hipY, m.hp] }); return p; };
const belt = (pen, m, col, y = 0.8, h = 9, a = 0.96) => { const q = m.neckY + m.T * y, w = m.hp * a; pen.fill(P(`M${-w},${q - h / 2}Q0,${q + 6 - h / 2} ${w},${q - h / 2}V${q + h / 2}Q0,${q + 6 + h / 2} ${-w},${q + h / 2}Z`), col, flat); };
const collar = (pen, m, col, w = 5) => pen.line(P(`M${-m.sh * 0.6},${m.neckY + 1}Q0,${m.neckY + 32} ${m.sh * 0.6},${m.neckY + 1}`), w, col);
/** Tiger stripes: little wedges from both sides. */
const wedges = (pen, m, y0, y1, n, w) => mirror((d) => { for (let i = 0; i < n; i++) { const y = y0 + ((y1 - y0) * (i + 0.5)) / n; pen.fill(P(`M${d * w},${y - 5}Q${d * w * 0.7},${y - 4} ${d * w * 0.42},${y + 3}Q${d * w * 0.7},${y + 5} ${d * w},${y + 5}Z`), '#3A2A35', flat); } });
/** Both trouser legs, to paint patterns inside. */
const legs = (m) => { const p = new Path2D(), w = 14; mirror((d) => p.addPath(P(`M${d * m.hp * 0.52 - w},${m.hipY - 4}h${w * 2}L${d * m.hp * 0.56 + w},-16h${-w * 2}Z`))); return p; };

const band = (pen, m, col) => pen.limb(S(m, 'M-.99,-.3C-.86,-1.36 .86,-1.36 .99,-.3'), m.W * 0.12, col, flat);
const ears = (pen, m, col, inner, d2) => { mirror((d) => { pen.fill(S(m, d2.replace(/-?\d*\.?\d+(?=,)/g, (n) => n * d)), col, { g: [d * m.W * 0.6, -m.H * 1.3, m.W * 0.3] }); }); mirror((d) => pen.fill(oval(d * m.W * inner[0], m.H * inner[1], m.W * inner[2], m.H * inner[3], d * inner[4]), inner[5], flat)); band(pen, m, col); };

const cape = (pen, m, col, hem) => {
  const y = m.neckY, b = -m.leg * 0.32, h = m.hp;
  pen.fill(P(`M${-m.sh * 0.8},${y + 2}H${m.sh * 0.8}C${m.sh * 1.4},${y + 30} ${h * 1.6},${b - 50} ${h * 1.8},${b}Q${h * 1.3},${b + 14} ${h * 0.9},${b + 2}Q${h * 0.45},${b + 16} 0,${b + 3}Q${-h * 0.45},${b + 16} ${-h * 0.9},${b + 2}Q${-h * 1.3},${b + 14} ${-h * 1.8},${b}C${-h * 1.6},${b - 50} ${-m.sh * 1.4},${y + 30} ${-m.sh * 0.8},${y + 2}Z`), col, { g: [0, y + 60, h * 1.6] });
  pen.line(P(`M${-h * 1.72},${b - 5}Q${-h * 1.3},${b + 7} ${-h * 0.9},${b - 5}Q${-h * 0.45},${b + 9} 0,${b - 4}Q${h * 0.45},${b + 9} ${h * 0.9},${b - 5}Q${h * 1.3},${b + 7} ${h * 1.72},${b - 5}`), 4, hem);
};
const wings = (pen, m) => mirror((d) => {
  const y = m.neckY + m.T * 0.42, u = m.hp / 50, q = (x, v) => `${d * x * u},${y + v * u}`;
  pen.fill(P(`M0,${y}C${q(20, -70)} ${q(95, -118)} ${q(128, -72)}C${q(142, -28)} ${q(70, 18)} 0,${y}Z`), '#F277A8', { g: [d * 70 * u, y - 45, 60] });
  pen.fill(P(`M0,${y}C${q(60, -6)} ${q(122, 14)} ${q(104, 62)}C${q(86, 98)} ${q(24, 66)} 0,${y}Z`), '#8A56C2', { g: [d * 60 * u, y + 40, 50] });
  pen.fill(oval(d * 92 * u, y - 60 * u, 22 * u, 15 * u, -d * 0.5), '#FFD3E4', flat); pen.fill(oval(d * 112 * u, y - 34 * u, 7 * u), '#FFC93C', flat);
  pen.fill(oval(d * 74 * u, y + 44 * u, 14 * u, 17 * u, d * 0.5), '#D9C3F0', flat); pen.fill(oval(d * 48 * u, y - 26 * u, 6 * u), '#FFC93C', flat);
});
const glasses = (shape, frame, glass) => (pen, m) => {
  const x = m.gap * m.W, y = m.H * 0.1, r = m.W * 0.33;
  pen.line(P(`M${-x + r * 0.7},${y - 2}Q0,${y - 9} ${x - r * 0.7},${y - 2}M${-x - r * 0.8},${y - 4}L${-m.W * 0.97},${y - 7}M${x + r * 0.8},${y - 4}L${m.W * 0.97},${y - 7}`), 5, frame);
  mirror((d) => { const p = shape(d * x, y, r); pen.c.fillStyle = glass; pen.c.fill(p); pen.line(p, 5.5, frame); });
};

// ---- the pieces
const TOP = (top, o = {}) => ({ top, wear: 'plain', ...o });
const GOWN = (top, o = {}) => ({ top, ...o });
const BODY = {
  gown: { kid: GOWN('#F07BAA', { sleeves: 'puff' }), whole: true, body(pen, m) {
    skirt(pen, m, '#F07BAA', { len: 0.78, flare: 1.75, waves: 5, deep: 8 }); const p = skirt(pen, m, '#FFC2DA', { len: 0.6, flare: 1.02, waves: 3, deep: 7 });
    inside(pen, p, () => { for (const [x, y] of [[-0.5, 0.05], [0.45, 0.12], [0, 0.34], [-0.62, 0.45], [0.6, 0.5]]) pen.fill(heart(x * m.hp, m.hipY + m.leg * y - 4, 5), '#F07BAA', flat); });
    belt(pen, m, C.yellow, 0.8, 8); pen.fill(heart(0, m.neckY + m.T * 0.84, 9), C.yellow, flat); collar(pen, m, '#FFF9EF'); } },
  fairy: { kid: GOWN('#8FCB5B'), whole: true, body(pen, m) { petals(pen, m, ['#6FB544', '#A5DB6B'], 0.52); vine(pen, m); collar(pen, m, '#FFF9EF', 4); } },
  rainbow: { kid: GOWN(C.red, { sleeves: 'puff' }), whole: true, body(pen, m) {
    const o = { len: 0.55, flare: 1.55, waist: 0.3, waves: 6 }, p = skirt(pen, m, C.red, o), y0 = m.neckY + m.T * 0.3, y1 = m.hipY + m.leg * 0.55 + 12, h = (y1 - y0) / 6;
    inside(pen, p, () => KEYCOLS.forEach((col, i) => pen.line(P(`M${-m.hp * 2},${y0 + h * (i + 0.5) - 6}Q0,${y0 + h * (i + 0.5) + 10} ${m.hp * 2},${y0 + h * (i + 0.5) - 6}`), h + 1.5, col)));
    mirror((d) => pen.fill(oval(d * 11, m.neckY + m.T * 0.24, 11, 9), '#FFF9EF', flat)); pen.fill(oval(0, m.neckY + m.T * 0.2, 10), '#FFF9EF', flat); } },
  stars: { kid: TOP('#FFC93C'), body(pen, m) { pen.fill(star(0, m.neckY + m.T * 0.5, m.sh * 0.62), '#FFF9EF', flat); pen.fill(star(0, m.neckY + m.T * 0.5, m.sh * 0.42), C.pink, flat); collar(pen, m, C.orange); } },
  sailor: { kid: TOP('#FFF9EF', { sleeves: 'long' }), body(pen, m) { inside(pen, trunk(m), () => { for (let y = 0.2; y < 1; y += 0.19) pen.line(P(`M${-m.hp * 1.1},${m.neckY + m.T * y}Q0,${m.neckY + m.T * y + 7} ${m.hp * 1.1},${m.neckY + m.T * y}`), m.T * 0.085, '#DD4B45'); }); collar(pen, m, '#DD4B45'); } },
  hero: { kid: TOP('#3B7DD8', { sleeves: 'long' }), body(pen, m) { pen.fill(oval(0, m.neckY + m.T * 0.47, m.sh * 0.56), C.yellow, flat); pen.fill(P(`M4,${m.neckY + m.T * 0.24}l-14,24h9l-5,20l17,-27h-9l8,-17Z`), C.red, flat); belt(pen, m, C.yellow, 0.88, 10); } },
  armour: { kid: TOP('#B9C6D6', { sleeves: 'long' }), body(pen, m) {
    inside(pen, trunk(m), () => { for (let y = 0.66; y < 1; y += 0.12) for (let x = -5; x <= 5; x++) pen.line(oval(x * 11 + (Math.round(y * 100) % 24 ? 0 : 5), m.neckY + m.T * y, 5), 1.8, '#8393A8'); });
    pen.fill(P(`M${-m.sh * 0.86},${m.neckY + 12}Q0,${m.neckY + 30} ${m.sh * 0.86},${m.neckY + 12}L${m.sh * 0.92},${m.neckY + m.T * 0.5}Q0,${m.neckY + m.T * 0.78} ${-m.sh * 0.92},${m.neckY + m.T * 0.5}Z`), '#DDE6F0', { g: [0, m.neckY + 40, m.sh] });
    pen.fill(heart(0, m.neckY + m.T * 0.45, 11), C.red, flat); mirror((d) => pen.fill(oval(d * m.sh * 0.98, m.neckY + 11, 14, 11, d * 0.5), '#DDE6F0', { g: [d * m.sh, m.neckY + 11, 12] })); belt(pen, m, '#8C5A3C', 0.88, 9); } },
  tiger: { kid: TOP('#F59A3C', { sleeves: 'long' }), body(pen, m) { inside(pen, trunk(m), () => { pen.fill(oval(0, m.neckY + m.T * 0.72, m.hp * 0.56, m.T * 0.46), '#FFF1D6', flat); wedges(pen, m, m.neckY + 8, m.hipY - 4, 4, m.hp); }); } },
  berry: { kid: GOWN('#E8483F'), whole: true, body(pen, m) {
    const p = skirt(pen, m, '#E8483F', { len: 0.42, flare: 1.3, waist: 0.3, waves: 5, deep: 7 });
    inside(pen, p, () => { for (let r = 0; r < 5; r++) for (let x = -4; x <= 4; x++) pen.fill(oval((x + (r % 2 ? 0.5 : 0)) * 19, m.neckY + m.T * (0.42 + r * 0.19), 2.4, 3.6), '#FFE9A8', flat); });
    let d = `M${-m.sh * 0.95},${m.neckY + 6}`; for (let i = 0; i < 5; i++) { const w = (m.sh * 1.9) / 5, x = -m.sh * 0.95 + w * i; d += `L${x + w / 2},${m.neckY + 34}L${x + w},${m.neckY + 8}`; } pen.fill(P(d + `Q0,${m.neckY - 8} ${-m.sh * 0.95},${m.neckY + 6}Z`), C.green, {}); } },
};
/** Petals or leaves hanging from the waist. */
function petals(pen, m, cols, len) {
  const y0 = m.neckY + m.T * 0.8, L = m.hipY + m.leg * len - y0;
  for (const row of [0, 1]) for (let n = 6 - row, i = 0; i < n; i++) {
    const u = (i / (n - 1)) * 2 - 1, a = -u * 0.55, l = L * (row ? 0.82 : 1.08), c = pen.c; c.save(); c.translate(u * m.hp * 0.74, y0); c.rotate(a);
    pen.fill(P(`M-12,-2C-26,${l * 0.45} -17,${l * 0.8} 0,${l}C17,${l * 0.8} 26,${l * 0.45} 12,-2Z`), cols[(i + row) % cols.length], {}); c.restore();
  }
}
function vine(pen, m) { for (let i = -3; i <= 3; i++) bloom(pen, i * m.hp * 0.29, m.neckY + m.T * 0.82 + 6 - Math.abs(i) * 1.6, 8.5, i % 2 ? '#FFF9EF' : C.pink, C.yellow); }

const PANTS = (bottom, long = true) => ({ bottom, long });
const LEGS = {
  tutu: { skirt: true, body(pen, m) { skirt(pen, m, '#C9B1EC', { len: 0.4, flare: 1.8, waves: 8, deep: 6 }); skirt(pen, m, '#DCCBF5', { len: 0.2, flare: 1.62, waves: 7, deep: 6 }); skirt(pen, m, '#F1E8FC', { len: 0.02, flare: 1.4, waves: 6, deep: 5 }); belt(pen, m, '#8A56C2', 0.8, 9); } },
  petals: { skirt: true, body(pen, m) { petals(pen, m, KEYCOLS, 0.6); belt(pen, m, C.green, 0.8, 11); } },
  dots: { skirt: true, body(pen, m) { const p = skirt(pen, m, '#35B5B0', { len: 0.52, flare: 1.42, waves: 5, deep: 6 }); inside(pen, p, () => { for (let r = 0; r < 4; r++) for (let x = -4; x <= 4; x++) pen.fill(oval((x + (r % 2 ? 0.5 : 0)) * 23, m.neckY + m.T * 0.94 + r * 17, 4.6), '#FFF9EF', flat); }); belt(pen, m, '#1F8783', 0.8, 9); } },
  mermaid: { skirt: true, kid: { shoes: '#2A9D8F' }, body(pen, m) {
    const h = m.hp, y0 = m.neckY + m.T * 0.8, y = -m.leg * 0.22; // the fin covers the feet
    pen.fill(P(`M0,${y - 14}C${h * 0.5},${y - 6} ${h * 1.3},${y - 26} ${h * 1.62},${y - 12}C${h * 1.5},${y + 22} ${h * 0.6},20 0,2C${-h * 0.6},20 ${-h * 1.5},${y + 22} ${-h * 1.62},${y - 12}C${-h * 1.3},${y - 26} ${-h * 0.5},${y - 6} 0,${y - 14}Z`), '#7ADBC8', { g: [0, y, h] });
    const p = P(`M${-h * 0.95},${y0}Q0,${y0 + 6} ${h * 0.95},${y0}C${h * 1.12},${m.hipY + 6} ${h * 0.86},${y - 22} ${h * 0.5},${y}Q0,${y + 12} ${-h * 0.5},${y}C${-h * 0.86},${y - 22} ${-h * 1.12},${m.hipY + 6} ${-h * 0.95},${y0}Z`); pen.fill(p, '#2A9D8F', { g: [0, m.hipY, h] });
    inside(pen, p, () => { for (let r = 0; r < 9; r++) for (let x = -5; x <= 5; x++) { const a = (x + (r % 2 ? 0.5 : 0)) * 15, b = y0 + 10 + r * 11; pen.line(P(`M${a - 7},${b}q7,10 14,0`), 2.4, r % 3 ? '#7ADBC8' : '#F3C4E6'); } }); belt(pen, m, '#F3C4E6', 0.8, 8); } },
  jeans: { kid: PANTS('#3E6FA8'), body(pen, m) { belt(pen, m, '#8C5A3C', 0.88, 8); mirror((d) => pen.line(P(`M${d * m.hp * 0.8},${m.hipY - 3}q${-d * 4},12 ${-d * 20},11`), 2, '#A9C6E8')); pen.fill(P(`M${m.hp * 0.56 - 9},${-m.leg * 0.55}h18v16h-18Z`), C.yellow, flat); } },
  zebra: { kid: PANTS('#FFF9EF'), body(pen, m) { inside(pen, legs(m), () => { for (let y = m.hipY + 6; y < 0; y += 13) pen.line(P(`M${-m.hp * 1.3},${y}H${m.hp * 1.3}`), 5.5, C.purple); }); belt(pen, m, C.purple, 0.9, 8); } },
  shorts: { kid: PANTS(C.red, false), body(pen, m) { belt(pen, m, C.yellow, 0.88, 9); mirror((d) => pen.fill(star(d * m.hp * 0.62, m.hipY + 7, 6), C.yellow, flat)); } },
  tail: { kid: PANTS('#F59A3C'), back(pen, m) { const c = pen.c, y = m.hipY; pen.limb(P(`M0,${y}C${m.hp * 1.4},${y + 22} ${m.hp * 2},${y - 10} ${m.hp * 1.75},${y - 62}`), 17, '#F59A3C'); c.save(); c.lineCap = 'butt'; pen.line(P(`M${m.hp * 1.28},${y - 4}l6,20M${m.hp * 1.62},${y - 26}l19,10M${m.hp * 1.62},${y - 46}l19,0`), 6, '#3A2A35'); c.restore(); }, body(pen, m) { inside(pen, legs(m), () => mirror((d) => { for (const u of [0.25, 0.5]) pen.fill(P(`M${d * (m.hp * 0.55 + 15)},${m.hipY + m.leg * u - 4}l${-d * 20},4l${d * 20},5Z`), '#3A2A35', flat); })); } },
  mail: { kid: PANTS('#9FB0C4'), body(pen, m) { mirror((d) => pen.fill(oval(d * m.hp * 0.54, -m.leg * 0.5, 13, 12), '#DDE6F0', { g: [d * m.hp * 0.54, -m.leg * 0.5, 12] })); } },
};

const SHOES = (shoes, boots = 0, trim) => ({ kid: { shoes, boots, trim, socks: '' }, shoe: true });
const FEET = {
  ballet: SHOES('#F7A8C4', 0, '#E0487F'), gold: SHOES('#FFC93C', 0, '#FFF9EF'), sneakers: SHOES('#3B7DD8', 0, '#FFF9EF'),
  red: SHOES('#E8483F', 1.1), wellies: SHOES('#FFC93C', 1.2, '#E8483F'), star: SHOES('#8A56C2', 1.2, '#FFC93C'),
  pirate: SHOES('#6B4630', 1.2), steel: SHOES('#C3CFDD', 1.15, '#8393A8'), paws: SHOES('#F59A3C', 0.5, '#FFF1D6'),
};

const HEAD = {
  crown: { head: (pen, m) => hatArt(pen, 'royal', m.W, m.H) },
  wreath: { head(pen, m) { pen.limb(S(m, 'M-.98,-.5C-.6,-.98 .6,-.98 .98,-.5'), m.W * 0.13, '#5FA83F', flat); [[-0.92, -0.52, 0.2, 0], [-0.58, -0.76, 0.23, 1], [-0.2, -0.88, 0.26, 2], [0.2, -0.88, 0.26, 3], [0.58, -0.76, 0.23, 0], [0.92, -0.52, 0.2, 1]].forEach(([x, y, r, i]) => bloom(pen, x * m.W, y * m.H, r * m.W, [C.pink, '#FFF9EF', C.purple, C.orange][i], C.yellow)); } },
  pirate: { head: (pen, m) => hatArt(pen, 'pirate', m.W, m.H) },
  helmet: { head(pen, m) {
    pen.fill(S(m, 'M-.1,-1.5C-.5,-2 -.2,-2.36 .5,-2.3C1.1,-2.24 1.3,-1.9 1.22,-1.5C.9,-1.8 .5,-1.8 .1,-1.46Z'), C.red, { g: [m.W * 0.5, -m.H * 1.9, m.W * 0.5] });
    pen.fill(S(m, 'M-1.1,.36C-1.22,-1 -.82,-1.56 0,-1.56C.82,-1.56 1.22,-1 1.1,.36L.86,.42C.94,-.3 .84,-.6 .6,-.62L-.6,-.62C-.84,-.6 -.94,-.3 -.86,.42Z'), '#C3CFDD', { g: [0, -m.H, m.W] });
    pen.line(S(m, 'M-.9,-.74C-.5,-.86 .5,-.86 .9,-.74'), 6, '#FFC93C'); for (const x of [-0.72, -0.3, 0.3, 0.72]) pen.fill(oval(x * m.W, -m.H * 0.98, 3.6), '#8393A8', flat); } },
  tiger: { head: (pen, m) => { ears(pen, m, '#F59A3C', [0.66, -1.24, 0.12, 0.14, 0.3, '#FFD9C2'], 'M.3,-1.12C.36,-1.62 .92,-1.68 1.02,-1.24C1.06,-1 .98,-.84 .9,-.74Z'); mirror((d) => pen.fill(P(`M${d * m.W * 0.1},${-m.H * 1.15}l${d * 9},0l${-d * 3},13Z`), '#3A2A35', flat)); } },
  bunny: { head: (pen, m) => ears(pen, m, '#FFF9EF', [0.5, -1.62, 0.1, 0.34, 0.16, '#F7A8C4'], 'M.24,-1.08C.18,-1.8 .3,-2.24 .58,-2.24C.88,-2.2 .9,-1.6 .7,-.96Z') },
  wizard: { head(pen, m) { pen.fill(S(m, 'M-.86,-.8C-.5,-1.5 -.2,-2.1 .3,-2.5C.42,-2.56 .5,-2.44 .44,-2.3C.5,-1.8 .66,-1.3 .86,-.8Q0,-.98 -.86,-.8Z'), '#5B3FA0', { g: [0, -m.H * 1.5, m.W * 0.8] }); pen.fill(S(m, 'M-1.34,-.64C-1.2,-.92 -.7,-1 0,-1C.7,-1 1.2,-.92 1.34,-.64C.8,-.84 -.8,-.84 -1.34,-.64Z'), '#4A3288', { g: [0, -m.H * 0.8, m.W] }); [[-0.25, -1.25, 0.14, 0], [0.3, -1.4, 0.1, 1], [0.14, -1.9, 0.12, 0.5], [0.5, -1.06, 0.08, 0]].forEach(([x, y, r, a]) => pen.fill(star(x * m.W, y * m.H, r * m.W, a), '#FFD95E', flat)); } },
  sun: { head(pen, m) { pen.fill(S(m, 'M-1.56,-.56C-1.4,-.96 -.8,-1.04 0,-1.04C.8,-1.04 1.4,-.96 1.56,-.56C1,-.8 -1,-.8 -1.56,-.56Z'), '#F0D08A', { g: [0, -m.H * 0.8, m.W * 1.4] }); pen.fill(S(m, 'M-.8,-.86C-.86,-1.6 -.4,-1.72 0,-1.72C.4,-1.72 .86,-1.6 .8,-.86Q0,-1.02 -.8,-.86Z'), '#F7DEA2', { g: [0, -m.H * 1.3, m.W * 0.8] }); pen.limb(S(m, 'M-.78,-.98Q0,-1.14 .78,-.98'), m.W * 0.17, C.blue, flat); bloom(pen, m.W * 0.5, -m.H * 1.08, m.W * 0.27, C.red, C.yellow); } },
  bow: { head(pen, m) { const c = pen.c; band(pen, m, C.red); c.save(); c.translate(0, -m.H * 1.22); mirror((d) => { const p = P(`M0,0C${d * m.W * 0.3},${-m.H * 0.5} ${d * m.W * 0.86},${-m.H * 0.5} ${d * m.W * 0.8},${-m.H * 0.1}L${d * m.W * 0.8},${m.H * 0.16}C${d * m.W * 0.8},${m.H * 0.42} ${d * m.W * 0.3},${m.H * 0.32} 0,0Z`); pen.fill(p, C.red, { g: [d * m.W * 0.5, 0, m.W * 0.4] }); for (const [x, y] of [[0.4, -0.16], [0.62, 0.02], [0.4, 0.12], [0.66, -0.24]]) pen.fill(oval(d * x * m.W, y * m.H, 4), '#FFF9EF', flat); }); pen.fill(oval(0, 0, m.W * 0.17), '#C93A33', {}); c.restore(); } },
};

const EXTRA = {
  starglasses: { slot: 'eyes', kid: { glasses: false }, eyes: glasses((x, y, r) => star(x, y, r * 1.22), '#F58A2C', 'rgba(150,110,220,.38)') },
  heartglasses: { slot: 'eyes', kid: { glasses: false }, eyes: glasses((x, y, r) => heart(x, y, r * 1.02), '#E0487F', 'rgba(255,150,190,.38)') },
  patch: { slot: 'eyes', kid: { glasses: false }, eyes(pen, m) { const x = m.gap * m.W, y = m.H * 0.1; pen.line(P(`M${-m.W * 0.94},${-m.H * 0.34}L${x - 8},${y - 14}M${x + 14},${y + 2}L${m.W * 0.97},${y + m.H * 0.12}`), 5, '#33293F'); pen.fill(P(`M${x - m.W * 0.27},${y - m.H * 0.2}Q${x},${y - m.H * 0.32} ${x + m.W * 0.27},${y - m.H * 0.2}C${x + m.W * 0.28},${y + m.H * 0.12} ${x + 10},${y + m.H * 0.3} ${x},${y + m.H * 0.3}C${x - 10},${y + m.H * 0.3} ${x - m.W * 0.28},${y + m.H * 0.12} ${x - m.W * 0.27},${y - m.H * 0.2}Z`), '#33293F', { g: [x, y, 16] }); pen.fill(heart(x, y - 1, 6), '#FFF9EF', flat); } },
  mask: { slot: 'eyes', kid: { glasses: false }, eyes(pen, m) { const c = pen.c; maskArt(pen, m.W, m.H, m.gap); mirror((d) => { const p = oval(d * m.gap * m.W, m.H * 0.1, m.W * 0.2, m.H * 0.2); pen.fill(p, '#FFF9EF', flat); }); for (const d of [-1, 1]) { c.fillStyle = '#3A2A35'; c.fill(oval(d * m.gap * m.W, m.H * 0.1, m.W * 0.1, m.H * 0.12)); c.fillStyle = '#fff'; c.fill(oval(d * m.gap * m.W + 2.5, m.H * 0.06, 3)); } } },
  wings: { slot: 'back', back: wings },
  cape: { slot: 'back', back: (pen, m) => cape(pen, m, C.red, '#FFC93C'), body(pen, m) { pen.line(P(`M${-m.sh * 0.72},${m.neckY + 3}Q0,${m.neckY + 34} ${m.sh * 0.72},${m.neckY + 3}`), 8, C.red); pen.fill(oval(0, m.neckY + 19, 7), C.yellow, flat); } },
  necklace: { slot: 'neck', key: () => lastNecklace().join(''), neck: (pen, m) => neckArt(pen.c, lastNecklace(), m) },
  scarf: { slot: 'neck', neck(pen, m) { const c = pen.c, y = m.neckY; pen.fill(P(`M${m.sh * 0.18},${y + 14}l${m.sh * 0.62},4l-3,${m.T * 0.5}l${-m.sh * 0.62},-3Z`), C.green, { g: [m.sh * 0.5, y + 34, 20] }); c.save(); c.lineCap = 'butt'; for (const u of [0.24, 0.42]) pen.line(P(`M${m.sh * 0.19},${y + 8 + m.T * u}l${m.sh * 0.58},4`), 6, C.yellow); c.restore(); pen.limb(P(`M${-m.sh * 0.86},${y + 9}Q0,${y + 30} ${m.sh * 0.86},${y + 9}`), 19, C.green); c.save(); c.lineCap = 'butt'; pen.line(P(`M${-m.sh * 0.6},${y + 4}l-4,18M${m.sh * 0.6},${y + 4}l4,18M${-8},${y + 11}v19`), 6, C.yellow); c.restore(); } },
  medal: { slot: 'neck', neck(pen, m) { const y = m.neckY + m.T * 0.52; pen.line(P(`M${-m.sh * 0.6},${m.neckY + 1}L0,${y - 10}L${m.sh * 0.6},${m.neckY + 1}`), 7, C.blue); pen.fill(oval(0, y, 15), C.yellow, { g: [0, y, 15] }); pen.fill(star(0, y, 9.5), '#FFF9EF', flat); } },
};

/** The parts of the wardrobe, each with nine pieces. */
export const RAILS = { head: Object.keys(HEAD), body: Object.keys(BODY), legs: Object.keys(LEGS), feet: Object.keys(FEET), extra: Object.keys(EXTRA) };
export const GARMENTS = {};
for (const [rail, set] of Object.entries({ head: HEAD, body: BODY, legs: LEGS, feet: FEET, extra: EXTRA })) for (const [name, g] of Object.entries(set)) { const id = `${rail}.${name}`; GARMENTS[id] = { slot: rail, ...g, rail, id }; }
for (const k in RAILS) RAILS[k] = RAILS[k].map((n) => `${k}.${n}`);

const VEST = { wear: 'plain', top: '#FFF9EF', bottom: '#BFD9EE', shoes: '#FFF9EF', socks: '', long: false, watch: false };
const ORDER = ['back', 'legs', 'body', 'neck', 'eyes', 'head', 'feet'];
/**
 * What a Character wears for { slot: id }. `own` keeps someone's own clothes under it (for only a necklace or a hat),
 * `beads` is for a necklace other than the last one made.
 */
export function dress(worn, { own = false, beads } = {}) {
  const on = ORDER.map((s) => worn[s] && GARMENTS[worn[s]]).filter(Boolean), layer = (n) => { const f = on.filter((g) => g[n]); return f.length ? (pen, m) => f.forEach((g) => (beads && g.id === 'extra.necklace' ? neckArt(pen.c, beads, m) : g[n](pen, m))) : undefined; };
  const kid = own ? {} : { ...VEST }; for (const g of on) Object.assign(kid, g.kid);
  if (worn.legs === 'legs.mermaid') { kid.wear = 'bare'; kid.boots = 0; }
  // Under a dress or skirt: bare legs, unless there are trousers too.
  else if (!own && (GARMENTS[worn.body]?.whole ? !worn.legs : GARMENTS[worn.legs]?.skirt)) kid.wear = 'bare';
  return { key: Object.entries(worn).sort().join() + (beads ?? (worn.neck === 'extra.necklace' ? lastNecklace() : '')) + own, kid, back: layer('back'), body: layer('body'), neck: layer('neck'), eyes: layer('eyes'), head: layer('head') };
}
/** Puts on a piece, and takes off what can't be under or over it. */
export function wear(worn, id) {
  const g = GARMENTS[id]; worn[g.slot] = id;
  if (g.whole && GARMENTS[worn.legs]?.skirt) delete worn.legs;
  if (g.skirt && GARMENTS[worn.body]?.whole) delete worn.body;
}

/** The measures of the doll that pieces are drawn on when they hang on the rail: a child. */
const DOLL = { leg: 52, T: 92, sh: 30, hp: 50, hipY: -52, neckY: -144, W: 80, H: 74, gap: 0.42 };
const LONG_DOLL = { ...DOLL, leg: 92, hipY: -92, neckY: -184 };
const MIDDLE = { head: [0, -98, 0.74], body: [0, -92, 0.92], legs: [0, -60, 0.92], feet: [0, -24, 1.7], eyes: [0, 8, 0.86], neck: [0, -114, 1.5], back: [0, -88, 0.62] };
/** Where a piece sits on someone, as the name of a place for Character.at(). */
export const PLACE = { head: 'hairTop', body: 'belly', legs: 'belly', feet: 'kneeL', eyes: 'nose', neck: 'chin', back: 'belly' };
export function garment(id) {
  const g = GARMENTS[id], [x, y, k] = MIDDLE[g.slot];
  return sprite(`wear|${id}|${g.key?.() ?? ''}`, 180, (c) => {
    const pen = paperPen(c), m = g.slot === 'legs' ? LONG_DOLL : id === 'extra.necklace' ? { ...DOLL, sh: 46 } : DOLL; c.lineCap = c.lineJoin = 'round'; c.scale(k, k); c.translate(-x, -y); if (id === 'head.helmet') { c.translate(0, y); c.scale(0.82, 0.82); c.translate(0, 72); }
    if (g.slot === 'body') {
      const s = g.kid.sleeves, col = g.kid.top;
      mirror((d) => { if (s === 'puff') pen.fill(oval(d * 36, -126, 18, 16), col, {}); else pen.limb(P(s === 'long' ? `M${d * 25},-132L${d * 62},-78` : `M${d * 25},-132L${d * 42},-110`), 23, col); });
      pen.fill(trunk(m), col, { g: [0, -98, 57] });
    }
    if (g.slot === 'legs' && g.kid?.bottom) {
      const y1 = g.kid.long ? -14 : -58;
      pen.fill(P(`M${-m.hp * 0.95},${m.hipY - 18}Q0,${m.hipY - 12} ${m.hp * 0.95},${m.hipY - 18}L${m.hp * 0.94},${y1}H${m.hp * 0.2}L4,${m.hipY + 14}H-4L${-m.hp * 0.2},${y1}H${-m.hp * 0.94}Z`), g.kid.bottom, { g: [0, -60, 60] });
    }
    if (g.shoe) mirror((d) => {
      const { shoes, boots, trim } = g.kid, u = d * 22, w = 24; if (boots) { const q = -6 - w * boots * 1.4; pen.fill(P(`M${u - w * 0.62},${q}Q${u},${q + 4} ${u + w * 0.62},${q}L${u + w * 0.6},-2H${u - w * 0.6}Z`), shoes, { g: [u, -20, w] }); pen.line(P(`M${u - w * 0.62},${q + 2}Q${u},${q + 6} ${u + w * 0.62},${q + 2}`), 5, trim ?? shade(shoes, 0.4)); }
      pen.fill(P(`M${u - w * 0.72},1V-10Q${u - w * 0.7},-19 ${u},-19Q${u + w * 0.7},-19 ${u + w * 0.72},-10V1Z`), shoes, { g: [u, -9, w * 0.7] }); pen.fill(P(`M${u - w * 0.76},-1h${w * 1.52}v5h${-w * 1.52}Z`), shade(shoes, 0.65), flat);
      if (trim) pen.fill(boots ? star(u, -9, 7) : heart(u, -9, 6), trim, flat);
    });
    g.back?.(pen, m); if (g.id !== 'extra.cape') g.body?.(pen, m); g.neck?.(pen, m); g.eyes?.(pen, m); g.head?.(pen, m);
  }, { edge: 7 });
}

/** Complete costumes, for the game of finding the right pieces. */
export const COSTUMES = [
  ['head.wreath', 'body.fairy', 'extra.wings'], ['head.pirate', 'body.sailor', 'extra.patch', 'feet.pirate'], ['head.crown', 'body.gown', 'extra.heartglasses', 'feet.gold'],
  ['head.helmet', 'body.armour', 'legs.mail', 'feet.steel'], ['body.hero', 'extra.mask', 'extra.cape', 'feet.red'], ['head.tiger', 'body.tiger', 'legs.tail', 'feet.paws'],
  ['head.bow', 'body.berry', 'feet.wellies'], ['head.wizard', 'body.stars', 'legs.zebra', 'feet.star'], ['head.sun', 'body.sailor', 'legs.jeans', 'feet.sneakers'], ['head.bunny', 'legs.tutu', 'feet.ballet', 'extra.starglasses'],
];
