// The kitchen: the room, the food, the tools, and what a pizza or a cake looks like.
import { H, TAU } from './core.js';
import { C, P, shade, fill, line, circ, oval, box, paper, put, sprite, starPath } from './art.js';
import { SHAPES } from './props.js';

export const at = (c, x, y, s, fn, rot = 0) => { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(s, s); fn(c); c.restore(); };

// ---- rooms: the family's own kitchen, with nothing on it that says whose it is
const CREAM = '#F3E7CE', EDGE = '#D8C7A6', PANEL = '#FFFCF3', STEEL = '#C3CAD2', GRIP = '#8D949C';
/** Speckled stone: n specks, always in the same places. */
function stone(c, w, y, h, n, size) {
  c.fillStyle = '#CFC6B4'; c.fillRect(0, y, w, h);
  const cols = ['#F4EFE3', '#8F8576', '#E9DFC9', '#A8794F', '#FBF8F0', '#6F675D', '#D9B98C'];
  for (let i = 0; i < n; i++) { const x = fixed(i) * w, q = y + fixed(i + 0.37) * h, r = size * (0.5 + ((i * 7) % 10) / 9); oval(c, x, q, r, r * 0.7, cols[i % 7], fixed(i + 0.7) * TAU); }
}
const grip = (c, x, y, h = 62) => line(c, `M${x},${y}q9,${h / 2} 0,${h}`, GRIP, 8);
/** A cupboard door: a cream frame with a white panel, or with glass. side: where the grip is, low or high up. */
function door(c, x, y, w, h, side, gripY, glass) {
  box(c, x + 2, y + 2, w - 4, h - 4, 5, EDGE); box(c, x + 3, y + 2, w - 7, h - 7, 5, CREAM);
  const m = Math.min(30, w * 0.17); box(c, x + m - 3, y + m - 3, w - m * 2 + 5, h - m * 2 + 5, 3, EDGE); box(c, x + m, y + m, w - m * 2, h - m * 2, 3, glass ? '#8FA0A6' : PANEL);
  if (glass) {
    const l = x + m, k = w - m * 2, t = y + m, b = h - m * 2;
    for (const [q, tall] of [[t + b * 0.52, 44], [t + b, 48]]) { for (let i = 0; i < 4; i++) { const a = l + ((i + 0.5) * k) / 4; if ((i + glass) % 4 === 1) for (let j = 0; j < 3; j++) box(c, a - 14, q - 10 - j * 9, 28, 7, 3, '#E2B98A'); else box(c, a - 9, q - tall + (i % 2) * 12, 18, tall - (i % 2) * 12, 4, 'rgba(255,255,255,.42)'); } c.fillStyle = 'rgba(225,240,240,.7)'; c.fillRect(l, q - 3, k, 4); }
    c.save(); c.beginPath(); c.rect(l, t, k, b); c.clip(); line(c, `M${l},${t + b * 0.7}L${l + k * 0.7},${t - 10}`, 'rgba(255,255,255,.2)', 26); c.restore();
  }
  if (side) grip(c, side < 0 ? x + m / 2 : x + w - m / 2, gripY);
}
const metro = (c, w, y, h) => { c.fillStyle = '#8A857E'; c.fillRect(0, y, w, h); for (let r = 0; r * 40 < h; r++) for (let x = r % 2 ? -52 : 0; x < w; x += 104) { box(c, x + 2, y + r * 40 + 2, 100, Math.min(36, h - r * 40 - 2), 2, '#FAFAF7'); box(c, x + 8, y + r * 40 + 6, 60, 4, 2, '#fff'); } };
/** Spoons and whisks in a black holder on the wall. */
function spoons(c, x, y) {
  for (const [a, b, col] of [[-26, -84, '#7A4226'], [-6, -104, '#5E2F1B'], [18, -92, '#8D5230']]) { line(c, `M${x + a * 0.4},${y}L${x + a},${y + b}`, col, 9); oval(c, x + a, y + b, 14, 21, col, a / 90); }
  line(c, `M${x + 22},${y}L${x + 38},${y - 62}`, STEEL, 6); for (const q of [-9, 0, 9]) line(c, `M${x + 38},${y - 58}q${q - 2},-24 4,-44`, STEEL, 3);
  fill(c, `M${x - 33},${y - 18}h68l-8,88h-52Z`, '#2F2D33');
}
const mixer = (c, x, y, s) => at(c, x, y, s, () => { // the stand mixer, its head tipped up
  box(c, -86, -20, 176, 22, 10, '#8E98A3'); fill(c, 'M34,-14L20,-104Q14,-128 40,-134L74,-130Q88,-60 84,-14Z', '#A3ADB8');
  at(c, 44, -128, 1, () => { box(c, -104, -46, 150, 64, 30, '#B4BDC7'); box(c, -92, -38, 110, 12, 6, '#D9DFE5'); circ(c, -86, -14, 17, '#7E8893'); line(c, 'M-86,2V22', '#7E8893', 9); }, 0.62);
  line(c, 'M-46,-92q-22,-34 0,-46M-30,-92q22,-34 0,-46M-38,-92v-46', '#8E98A3', 4); fill(c, 'M-94,-92H16Q12,-34 -14,-20H-64Q-90,-34 -94,-92Z', '#D3DAE1'); box(c, -98, -98, 118, 12, 6, '#EEF2F5'); line(c, 'M-76,-74Q-72,-46 -58,-34', '#fff', 7);
});
const fryer = (c, x, y) => { box(c, x - 84, y - 118, 168, 118, 16, '#2F2D33'); box(c, x - 78, y - 102, 156, 38, 6, STEEL); for (const q of [-40, 40]) { box(c, x + q - 34, y - 58, 68, 50, 8, '#AEB6BF'); box(c, x + q - 9, y - 52, 18, 38, 9, '#EEF2F5'); } };
const dome = (c, x, y) => { box(c, x - 100, y - 14, 200, 14, 4, '#C08A55'); fill(c, `M${x - 86},${y - 14}Q${x - 78},${y - 96} ${x},${y - 104}Q${x + 78},${y - 96} ${x + 86},${y - 14}Z`, 'rgba(236,240,240,.8)'); line(c, `M${x - 86},${y - 14}Q${x - 78},${y - 96} ${x},${y - 104}Q${x + 78},${y - 96} ${x + 86},${y - 14}M${x},${y - 104}v-12M${x},${y - 104}Q${x - 34},${y - 70} ${x - 40},${y - 14}M${x},${y - 104}Q${x + 34},${y - 70} ${x + 40},${y - 14}`, '#B9B9B4', 4); };
export function kitchen(c, w) {
  c.fillStyle = '#EFEBE6'; c.fillRect(0, 0, w, H);
  metro(c, w, 380, 224);
  // cupboards on the wall: closed, two with glass and little drawers under them, closed
  const l = w * 0.13, u = w * 0.74, d = u / 4, top = 64, low = 372;
  box(c, l - 8, low + 2, u + 16, 24, 4, 'rgba(45,20,70,.16)'); c.fillStyle = CREAM; c.fillRect(l, top, u, low - top);
  door(c, l, top, d, low - top, 1, low - 96); door(c, l + d * 3, top, d, low - top, -1, low - 96);
  door(c, l + d, top, d, 238, 1, top + 148, 1); door(c, l + d * 2, top, d, 238, -1, top + 148, 2);
  for (let i = 0; i < 6; i++) { const q = l + d + (i * d) / 3; box(c, q + 2, 304, d / 3 - 4, 64, 4, EDGE); box(c, q + 3, 304, d / 3 - 7, 61, 4, CREAM); circ(c, q + d / 6, 336, 7, '#6F7276'); circ(c, q + d / 6 - 2, 334, 2.5, '#D5D9DD'); }
  box(c, l - 14, 34, u + 28, 32, 5, EDGE); box(c, l - 14, 32, u + 28, 27, 5, CREAM); box(c, l - 6, 370, u + 12, 18, 4, EDGE); box(c, l - 6, 368, u + 12, 15, 4, CREAM);
  fill(c, `M0,0H${w * 0.075}V250L${w * 0.1},300V336H0Z`, '#F7F4EF'); box(c, -10, 300, w * 0.1 + 10, 36, 3, CREAM); // the cooker hood
  // a painting by one of the children
  const px = w * 0.94; line(c, `M${px},130v40`, '#7BC043', 9); c.save(); c.translate(px, 228); c.rotate(0.04); box(c, -46, -56, 92, 116, 3, 'rgba(45,20,70,.15)'); box(c, -46, -60, 92, 116, 3, '#FFF6DF'); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 6 + i * 1.7; oval(c, Math.cos(a) * r, Math.sin(a) * r, 15, 7, [C.pink, C.purple, '#E58BD0'][i % 3], a); } c.restore();
  stone(c, w, 604, 44, Math.round(w * 0.55), 4.5); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0, 604, w, 5); c.fillStyle = 'rgba(45,20,70,.2)'; c.fillRect(0, 644, w, 6);
  spoons(c, w * 0.045, 470); spoons(c, w * 0.098, 492);
  fryer(c, w * 0.17, 604); box(c, w * 0.262 - 19, 506, 38, 98, 8, '#D9D3C8'); box(c, w * 0.262 - 16, 508, 27, 94, 6, '#FFFEFA'); line(c, `M${w * 0.262},506v-20`, GRIP, 8);
  dome(c, w * 0.7, 604); mixer(c, w * 0.87, 604, 1.02);
  // cupboards below, and drawers on the left
  c.fillStyle = CREAM; c.fillRect(0, 650, w, 230); const e = w * 0.16, f = (w - e) / 4;
  for (const [y, h] of [[650, 66], [716, 82], [798, 82]]) { box(c, 2, y + 2, e - 4, h - 4, 4, EDGE); box(c, 3, y + 2, e - 7, h - 7, 4, CREAM); line(c, `M${e / 2 - 34},${y + 28}q34,9 68,0`, GRIP, 8); }
  for (let i = 0; i < 4; i++) door(c, e + i * f, 650, f, 230, i === 2 ? -1 : i === 3 ? -1 : 1, 672);
  c.fillStyle = EDGE; c.fillRect(0, 880, w, 26);
  c.fillStyle = '#D9A67E'; c.fillRect(0, 906, w, 94); for (let r = 0; r < 2; r++) for (let x = r ? -70 : 0; x < w; x += 140) box(c, x + 3, 909 + r * 48, 134, 43, 4, (x / 70 + r) % 3 ? '#E8BC95' : '#E3B188');
}
/** The same speckled worktop from above, where the cooking happens. */
export function worktop(c, w) {
  stone(c, w, 0, H, Math.round(w * 1.9), 6.5);
  c.fillStyle = 'rgba(210,199,180,.55)'; c.fillRect(0, 0, w, H); // calmer, so the food stands out
}
/** The laid table in front of everyone. */
export const TABLE_Y = 640;
export function diningTable(c, w) {
  paper(c, `M-10,${TABLE_Y}H${w + 10}V1010H-10Z`, '#F6F0E2', -12);
  c.save(); c.beginPath(); c.rect(0, TABLE_Y, w, H); c.clip(); c.globalAlpha = 0.32; c.fillStyle = C.red;
  for (let x = 0; x < w; x += 120) c.fillRect(x, TABLE_Y, 60, H); for (let y = TABLE_Y; y < H; y += 120) c.fillRect(0, y, w, 60);
  c.restore();
}

// ---- food, each about 90 across
const seeds = (c, col, pts) => { for (const [x, y, a] of pts) oval(c, x, y, 5, 3, col, a); };
export const FOOD = {
  tomato: (c) => { circ(c, 0, 0, 44, '#D93A32'); circ(c, 0, 0, 36, '#F0685A'); for (let i = 0; i < 5; i++) at(c, 0, 0, 1, () => { oval(c, 0, -20, 11, 11, '#D93A32'); seeds(c, '#FFE08A', [[-4, -20, 1], [5, -23, 2]]); }, (i / 5) * TAU); },
  mushroom: (c) => { fill(c, 'M-44,2C-46,-46 46,-46 44,2C44,14 22,12 15,10L18,36Q0,46 -18,36L-15,10C-22,12 -44,14 -44,2Z', '#EBDCC4'); fill(c, 'M-34,0C-34,-32 34,-32 34,0Q0,10 -34,0Z', '#C9AB88'); line(c, 'M-20,-4v-10M-7,-1v-16M7,-1v-16M20,-4v-10', '#A98560', 4); },
  salami: (c) => { circ(c, 0, 0, 46, '#A82F33'); circ(c, 0, 0, 40, '#CF4A48'); for (const [x, y, r] of [[-18, -14, 7], [12, -22, 5], [22, 4, 7], [-4, 6, 6], [-22, 16, 5], [8, 25, 6]]) circ(c, x, y, r, '#F3B4A6'); },
  pepper: (c) => { const d = 'M0,-38C16,-50 40,-36 36,-12C50,6 38,36 14,34C4,44 -18,42 -24,30C-46,24 -46,-4 -34,-14C-36,-38 -14,-50 0,-38Z'; line(c, d, '#3E9B49', 15); line(c, d, '#66BF5B', 6); },
  olive: (c) => { c.beginPath(); c.ellipse(0, 0, 30, 27, 0, 0, TAU); c.ellipse(0, 0, 12, 11, 0, 0, TAU, true); c.fillStyle = '#4A3F52'; c.fill(); line(c, 'M-18,-10Q-10,-19 2,-19', '#85788F', 5); },
  pineapple: (c) => { fill(c, 'M-40,-24Q0,-48 40,-24L18,34Q0,42 -18,34Z', '#FFD44D'); line(c, 'M-24,-22L-10,30M0,-30V32M24,-22L10,30', '#E9AE2B', 5); },
  corn: (c) => { for (const [x, y, a] of [[-24, -14, 0.3], [6, -24, 1], [28, -2, 2], [-8, 8, 0], [-30, 20, 1.2], [16, 24, 0.5]]) at(c, x, y, 1, () => { fill(c, 'M-11,-9Q0,-16 11,-9L7,10Q0,15 -7,10Z', '#FFC928'); oval(c, 0, -6, 6, 4, '#FFE68A'); }, a); },
  basil: (c) => { for (const a of [-0.8, 0.8]) at(c, 0, 26, 1, () => { fill(c, 'M0,0C-30,-18 -28,-54 0,-68C28,-54 30,-18 0,0Z', '#3F9A48'); line(c, 'M0,-4V-52M0,-20L-11,-32M0,-20L11,-32', '#7CC870', 4); }, a); },
  strawberry: (c) => { fill(c, 'M0,46C-26,34 -46,0 -36,-20C-28,-36 -8,-32 0,-24C8,-32 28,-36 36,-20C46,0 26,34 0,46Z', '#E63E46'); seeds(c, '#FFE08A', [[-18, -6, 1.4], [2, -4, 1.4], [20, -6, 1.4], [-9, 14, 1.4], [11, 14, 1.4], [0, 30, 1.4]]); fill(c, 'M0,-20L-28,-30L-10,-36L0,-50L10,-36L28,-30Z', '#4FB45A'); },
  cherry: (c) => { line(c, 'M-18,8Q-10,-32 14,-46Q18,-20 22,14', '#4E8C3E', 6); circ(c, -20, 20, 23, '#C5203A'); circ(c, 22, 24, 21, '#DB3048'); circ(c, -27, 13, 6, '#F9A3AE'); circ(c, 16, 17, 5, '#F9A3AE'); },
  blueberry: (c) => { for (const [x, y] of [[-20, 12], [20, 14], [0, -18]]) { circ(c, x, y, 21, '#4A62B8'); at(c, x, y - 4, 0.9, () => fill(c, starPath(10, 5, 0.5), '#2C3E86')); } },
  choco: (c) => { box(c, -36, -28, 72, 58, 10, '#6B3F2A'); box(c, -29, -22, 27, 44, 6, '#8A5638'); box(c, 3, -22, 27, 44, 6, '#8A5638'); },
  sprinkles: (c) => { [[-26, -20, 0.4], [4, -30, 1.7], [28, -14, 2.6], [-32, 10, 1.2], [-4, -2, 0.1], [24, 14, 0.9], [-14, 28, 2.4], [12, 34, 1.5]].forEach(([x, y, a], i) => at(c, x, y, 1, () => box(c, -11, -5, 22, 10, 5, [C.red, C.yellow, C.blue, C.green, C.pink, C.orange, C.purple][i % 7]), a)); },
  heart: (c) => at(c, 0, 4, 0.17, () => { fill(c, SHAPES.heart, C.pink); line(c, 'M-170,-90Q-160,-160 -100,-165', '#fff', 34); }),
  star: (c) => { fill(c, starPath(42), C.yellow); line(c, starPath(42), C.yellow, 10); circ(c, 0, 0, 9, '#fff'); },
  candle: (c) => { box(c, -9, -72, 18, 92, 6, '#FFF9EF'); line(c, 'M-5,-52L5,-62M-5,-28L5,-38M-5,-4L5,-14', C.blue, 7); line(c, 'M0,-74v-10', C.ink, 4); },
};
export const PIZZA_TOPS = ['tomato', 'mushroom', 'salami', 'pepper', 'olive', 'pineapple', 'corn', 'basil'];
export const CAKE_TOPS = ['strawberry', 'candle', 'sprinkles', 'cherry', 'blueberry', 'choco', 'heart', 'star'];
/** A loose piece, with the white edge that means "you can move this". */
export const bit = (id) => sprite('food|' + id, id === 'candle' ? 180 : 110, FOOD[id], { edge: 6 });
/** A bowl full of one kind, seen from above. */
export const bowl = (id) => sprite('bowl|' + id, 184, (c) => {
  circ(c, 0, 0, 86, '#FFFDF6'); circ(c, 0, 0, 74, '#8CC7CE'); circ(c, 0, 4, 68, '#A9DBE0');
  c.save(); c.beginPath(); c.arc(0, 0, 80, 0, TAU); c.clip();
  for (const [x, y, r] of id === 'candle' ? [[-30, 26, -0.35], [2, 30, 0], [32, 26, 0.3]] : [[-26, -24, 0.3], [28, -18, -0.5], [-22, 28, 1], [26, 30, -0.1], [2, 2, 0.1]]) at(c, x, y, id === 'candle' ? 0.95 : 0.74, FOOD[id], r);
  c.restore();
});

export const flame = (c, x, y, t) => { const s = 1 + Math.sin(t * 13) * 0.12; at(c, x, y, 1, () => { c.scale(1, s); circ(c, 0, -14, 34, 'rgba(255,220,110,.35)'); fill(c, 'M0,-42C16,-20 14,2 0,4C-14,2 -16,-20 0,-42Z', C.orange); fill(c, 'M0,-24C8,-12 7,1 0,2C-7,1 -8,-12 0,-24Z', '#FFF0A0'); }, Math.sin(t * 7) * 0.12); };

// ---- what goes into the cake
const ING = {
  flour: (c) => { fill(c, 'M-62,-70L62,-70L68,78Q0,90 -68,78Z', '#F3E4C6'); fill(c, 'M-62,-70L62,-70L58,-42L-58,-42Z', '#D9BF92'); circ(c, 0, 18, 34, '#fff'); line(c, 'M0,42V-6M0,8L-13,-4M0,8L13,-4M0,24L-14,12M0,24L14,12', '#D9A441', 6); },
  milk: (c) => { fill(c, 'M-26,-88h52v32L48,-22V74Q48,86 36,86H-36Q-48,86 -48,74V-22L-26,-56Z', '#E4F3FA'); fill(c, 'M-40,-14H40V72Q40,78 34,78H-34Q-40,78 -40,72Z', '#fff'); box(c, -30, -98, 60, 22, 8, C.blue); },
  butter: (c) => { fill(c, 'M-72,-10L-44,-36H78L52,-10Z', '#FFF0A8'); box(c, -72, -10, 124, 56, 6, '#FFD95C'); fill(c, 'M52,-10L78,-36V18L52,46Z', '#EFBF3C'); line(c, 'M-34,-6V42', '#EFBF3C', 5); },
  sugar: (c) => { fill(c, 'M-60,-34H60L50,66Q48,78 36,78H-36Q-48,78 -50,66Z', '#F9A8C6'); fill(c, 'M-54,-36Q-28,-88 0,-78Q30,-88 54,-36Z', '#fff'); oval(c, 0, -34, 62, 13, '#fff'); for (const [x, y] of [[-20, -54], [8, -62], [28, -48], [-4, -44]]) box(c, x, y, 8, 8, 2, '#DCE8F2'); },
  egg: (c) => { fill(c, 'M0,-62C34,-62 52,-14 52,14C52,44 30,62 0,62C-30,62 -52,44 -52,14C-52,-14 -34,-62 0,-62Z', '#F3C9A0'); oval(c, -18, -20, 9, 16, '#FBE3CB', 0.4); },
};
export const ingredient = (id) => sprite('ing|' + id, 220, ING[id], { edge: 8 });
/** The mixing bowl from above. had: what is in it; k: how well it is mixed; turn: how far it was stirred. */
export function mixBowl(c, had, k, turn, r = 262) {
  circ(c, 0, 14, r + 26, 'rgba(45,20,70,.2)'); circ(c, 0, 0, r + 26, '#F6F0E6'); circ(c, 0, 0, r + 8, '#5B9BD0'); circ(c, 0, 6, r, '#79B4E2');
  if (!had.size) return;
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
  const raw = 1 - k;
  if (k > 0) { c.globalAlpha = Math.min(1, k * 4); circ(c, 0, 10, r * 0.88, '#F0CF8B'); circ(c, 0, 4, r * 0.86, '#FBE3AC'); c.globalAlpha = 1; }
  c.rotate(turn);
  c.globalAlpha = raw;
  if (had.has('milk')) oval(c, 10, 40, 205, 160, '#fff', 0.3);
  if (had.has('flour')) { oval(c, -50, -40, 140, 118, '#F2E5CE', 0.4); oval(c, -58, -54, 104, 84, '#FFF9EC', 0.4); }
  if (had.has('sugar')) { oval(c, 92, -78, 72, 56, '#fff', 0.5); for (let i = 0; i < 12; i++) box(c, 50 + (i * 37) % 86, -112 + (i * 29) % 66, 9, 9, 2, '#D3E2EE'); }
  if (had.has('butter')) at(c, 96, 74, 0.9, ING.butter, 0.3);
  for (const [n, x, y] of [['egg1', -76, 92], ['egg2', 10, 128]]) if (had.has(n)) { oval(c, x, y, 62, 50, 'rgba(255,255,255,.85)'); circ(c, x, y, 28, '#FFB52E'); circ(c, x - 8, y - 9, 8, '#FFE08A'); }
  if (k > 0) { c.globalAlpha = Math.min(1, k * 3) * (0.25 + raw * 0.75); c.lineCap = 'round'; for (let i = 0; i < 5; i++) { c.beginPath(); for (let a = 0; a < 3.4; a += 0.2) { const q = 40 + a * 48, b = a + (i / 5) * TAU; c.lineTo(Math.cos(b) * q, Math.sin(b) * q); } c.strokeStyle = ['#fff', '#FFB52E', '#fff', '#FFD95C', '#F2E5CE'][i]; c.lineWidth = 8 + raw * 18; c.stroke(); } }
  c.restore();
}
/** The same bowl from the side, for pouring. */
export const sideBowl = () => sprite('sidebowl', 330, (c) => { oval(c, 0, -46, 150, 26, '#FBE3AC'); fill(c, 'M-158,-46H158C152,60 80,106 0,106C-80,106 -152,60 -158,-46Z', '#5B9BD0'); box(c, -164, -58, 328, 26, 13, '#F6F0E6'); line(c, 'M-116,0Q-98,50 -50,74', 'rgba(255,255,255,.4)', 12); }, { edge: 8 });

// ---- tools; the point that works is at 0,0
const TOOLS = {
  pin: (c) => { for (const s of [-1, 1]) box(c, s > 0 ? 150 : -218, -15, 68, 30, 15, '#B9583C'); box(c, -160, -37, 320, 74, 30, '#E3AE72'); box(c, -146, -26, 292, 13, 6, '#F4CE9C'); },
  ladle: (c) => { line(c, 'M34,-34L142,-152', '#8FA3B8', 20); circ(c, 0, 0, 54, '#B8C6D4'); circ(c, 0, 0, 43, '#D9402F'); oval(c, -12, -14, 14, 9, '#F08070', -0.6); },
  grater: (c) => { box(c, -52, -128, 104, 32, 16, C.red); fill(c, 'M-46,-104H46L66,38H-66Z', '#C9D3DE'); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) oval(c, -34 + x * 23, -76 + y * 29, 6, 9, '#8795A6', 0.4); fill(c, 'M38,-60L118,-84L126,-12L50,0Z', '#FFD34F'); circ(c, 88, -52, 9, '#EDB52E'); circ(c, 106, -30, 6, '#EDB52E'); },
  whisk: (c) => { line(c, 'M40,-40L138,-138', C.red, 26); for (const [a, b] of [[-46, 12], [-22, 34], [0, 0], [12, -46], [34, -22]]) line(c, `M44,-44Q${a},${b - 30} ${-28 + a * 0.2},${28 + b * 0.2}Q${b + 14},${a + 14} 44,-44`, '#8FA3B8', 6); },
  wheel: (c) => { line(c, 'M20,-26L112,-132', C.red, 32); circ(c, 0, 0, 50, '#AAB7C5'); circ(c, 0, 0, 42, '#DCE4EC'); circ(c, 0, 0, 11, C.ink); },
  knife: (c) => { line(c, 'M44,-60L104,-142', C.brown, 32); fill(c, 'M-16,18L30,-72L62,-48L4,22Q-10,30 -16,18Z', '#DCE4EC'); line(c, 'M-8,18L52,-54', '#AAB7C5', 5); },
};
export const kitchenTool = (n) => sprite('tool|' + n, 470, TOOLS[n], { edge: 8 });
export const spatula = (col) => sprite('spat|' + col, 340, (c) => { line(c, 'M50,-62L118,-146', C.brown, 28); fill(c, 'M-34,8L34,-74L66,-48L4,38Q-30,42 -34,8Z', '#C9D3DE'); fill(c, 'M-46,8Q-20,-36 2,-34L40,-8Q26,34 0,48Q-40,48 -46,8Z', col); oval(c, -14, 8, 12, 6, 'rgba(255,255,255,.6)', -0.8); }, { edge: 8 });

// ---- the pizza and the cake, from above
const CAKE = { circle: 1.36, heart: 1.2, star: 1.3 };
export const SHAPE_IDS = Object.keys(CAKE);
export const PIZZA_R = 318;
const outs = new Map();
/** The outline of a dish around 0,0, about 640 across. */
export function outline(shape) {
  if (!outs.has(shape)) {
    const p = new Path2D();
    if (shape === 'pizza') { for (let i = 0; i <= 60; i++) { const a = (i / 60) * TAU, r = PIZZA_R + Math.sin(a * 5) * 5 + Math.sin(a * 3 + 1) * 6; p.lineTo(Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); } else p.addPath(P(SHAPES[shape]), new DOMMatrix().scale(CAKE[shape]));
    outs.set(shape, p);
  }
  return outs.get(shape);
}
const probe = document.createElement('canvas').getContext('2d');
export const inside = (shape, x, y) => probe.isPointInPath(outline(shape), x, y);
/** Where sauce, cheese or icing may go. */
export const rim = (shape) => { if (shape !== 'pizza') return outline(shape); const p = new Path2D(); p.arc(0, 0, PIZZA_R - 34, 0, TAU); return p; };
const solid = (c, p, dy, col) => { c.save(); c.translate(0, dy); c.fillStyle = col; c.fill(p); c.restore(); };
export const DEEP = 64;
/** Without anything on it. flat: only the top, for cutting slices from. */
export const base = (shape, baked, flat = false) => sprite(`base|${shape}|${baked}|${flat}`, 780, (c) => {
  const p = outline(shape);
  if (shape === 'pizza') {
    if (!flat) solid(c, p, 14, baked ? '#B9742F' : '#DCC08C');
    solid(c, p, 0, baked ? '#E2A150' : '#F6E0B4'); c.save(); c.clip(p); c.lineWidth = 16; c.strokeStyle = baked ? 'rgba(255,214,140,.55)' : 'rgba(255,255,255,.5)'; c.stroke(p);
    if (baked) for (let i = 0; i < 16; i++) { const a = i * 0.41 + Math.sin(i * 7) * 0.2; oval(c, Math.cos(a) * (PIZZA_R - 14), Math.sin(a) * (PIZZA_R - 14), 18, 9, 'rgba(140,70,20,.4)', a + 1.57); }
    c.restore(); circ(c, 0, 0, PIZZA_R - 30, baked ? '#F3CD8C' : '#FBEDCB');
    return;
  }
  if (!flat) for (let j = DEEP; j > 0; j -= 3) solid(c, p, j, j > 40 ? '#D9974E' : j > 26 ? '#FFF3E2' : '#E5A75E'); // two layers, with cream between them
  solid(c, p, 0, '#F2C57F'); c.save(); c.clip(p); c.strokeStyle = 'rgba(190,115,50,.35)'; c.lineWidth = 20; c.stroke(p); c.restore();
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 40 + ((i * 61) % 210); if (inside(shape, Math.cos(a) * r, Math.sin(a) * r)) circ(c, Math.cos(a) * r, Math.sin(a) * r, 4 + (i % 3) * 2, 'rgba(190,115,50,.28)'); }
});
/** A baking tin with batter in it: full from 0 to 1, baked from 0 to 1. */
export function tin(c, shape, full, baked = 0) {
  put(c, sprite('tin|' + shape, 800, (d) => { const p = outline(shape); d.lineJoin = 'round'; for (let j = 54; j >= 0; j -= 3) { d.save(); d.translate(0, j); d.strokeStyle = j ? '#8795A6' : '#C9D3DE'; d.lineWidth = 34; d.stroke(p); d.restore(); } solid(d, p, 0, '#A3B0BE'); d.save(); d.clip(p); solid(d, p, 16, '#B6C2CE'); d.restore(); }), 0, 0, { lift: 14 });
  if (full <= 0) return;
  const p = outline(shape), s = 1 + baked * 0.05;
  c.save(); c.scale(s, s); c.clip(p); circ(c, 0, 0, 420 * full, '#F0CF8B'); circ(c, 0, -5, 412 * full, '#FBE3AC'); if (baked) { c.globalAlpha = baked; solid(c, p, 0, '#E5A75E'); solid(c, p, -8, '#F2C57F'); } c.restore();
}
/** One piece where it lies on the dish. */
export const putTop = (c, o, loose) => { if (loose) put(c, bit(o.id), o.x, o.y, { scale: o.s * (o.k ?? 1), rot: o.r, lift: 5 }); else { at(c, o.x + 2, o.y + 6, o.s, () => { c.globalAlpha = 0.18; oval(c, 0, o.id === 'candle' ? 16 : 8, o.id === 'candle' ? 18 : 40, o.id === 'candle' ? 8 : 34, '#2d1446'); c.globalAlpha = 1; }, o.r); at(c, o.x, o.y, o.s, FOOD[o.id], o.r); } };

// ---- the oven
export const OVEN = { w: 640, h: 700, win: { x: 0, y: 66, w: 500, h: 380 } };
export function oven(c, hot, t) {
  const { w, h, win } = OVEN, l = -w / 2, top = -h / 2;
  box(c, l, top + 16, w, h, 40, 'rgba(45,20,70,.22)'); box(c, l, top, w, h, 40, '#AEB6BF'); box(c, l + 22, top + 22, w - 44, 108, 24, '#EEF2F5');
  for (let i = 0; i < 4; i++) at(c, -200 + i * 90 + (i > 1 ? 130 : 0), top + 76, 1, () => { circ(c, 0, 0, 30, C.ink); line(c, 'M0,-4V-22', '#fff', 7); }, hot * (1 + i * 0.3));
  circ(c, 0, top + 76, 30, hot ? '#FFC93C' : '#D9CBB4');
  box(c, win.x - win.w / 2 - 24, win.y - win.h / 2 - 24, win.w + 48, win.h + 48, 34, '#7E8893');
  box(c, win.x - win.w / 2, win.y - win.h / 2, win.w, win.h, 22, '#4A2F3E');
  if (hot) { c.globalAlpha = hot * (0.75 + Math.sin(t * 5) * 0.12); box(c, win.x - win.w / 2, win.y - win.h / 2, win.w, win.h, 22, '#F58A2C'); c.globalAlpha = 1; }
  for (let i = 0; i < 5; i++) line(c, `M${win.x - win.w / 2 + 14},${win.y - 60 + i * 52}h${win.w - 28}`, 'rgba(255,255,255,.22)', 6);
}
/** The glass goes in front of what is inside. The door lies open below it. */
export function ovenDoor(c, open) {
  const { win } = OVEN, x = win.x - win.w / 2 - 24, y = win.y - win.h / 2 - 24, w = win.w + 48, h = win.h + 48;
  if (open > 0.02) { const d = 96 * open; fill(c, new Path2D(`M${x},${y + h - 8}H${x + w}L${x + w + 34 * open},${y + h + d}H${x - 34 * open}Z`), '#69737E'); return; }
  line(c, `M${win.x - 200},${win.y + 130}L${win.x - 40},${win.y - 150}M${win.x - 130},${win.y + 150}L${win.x + 40},${win.y - 150}`, 'rgba(255,255,255,.16)', 34);
  box(c, win.x - 150, y - 6, 300, 24, 12, '#FFF3DE');
}

// ---- treats for the pets; pizza and cake aren't for them
export const treat = (who) => sprite('treat|' + who, 130, (c) => {
  if (who === 'dog') { fill(c, 'M-30,-14H30C24,-44 62,-44 56,-16C74,-8 74,10 56,16C62,44 24,44 30,14H-30C-24,44 -62,44 -56,16C-74,8 -74,-8 -56,-16C-62,-44 -24,-44 -30,-14Z', '#D9974E'); for (const x of [-26, 0, 26]) circ(c, x, 0, 5, '#A9682E'); } else { fill(c, 'M-52,0C-30,-38 16,-36 34,-6L60,-28V28L34,6C16,36 -30,38 -52,0Z', '#EE9A5A'); circ(c, -28, -6, 6, C.ink); line(c, 'M-6,-12Q2,0 -6,12M12,-10Q19,0 12,10', '#C26F33', 5); }
}, { edge: 7 });

/** A chef's hat, worn in the head's own space. */
export const chefHat = (c) => {
  fill(c, 'M-96,-580C-190,-600 -178,-724 -88,-712C-70,-784 70,-784 88,-712C178,-724 190,-600 96,-580Z', '#E6DDEB'); fill(c, 'M-94,-590C-180,-612 -168,-722 -86,-710C-66,-776 66,-776 86,-710C166,-720 172,-616 94,-590Z', '#FFFDF6');
  fill(c, 'M-104,-606Q0,-634 104,-606L108,-544Q0,-574 -108,-544Z', '#fff'); line(c, 'M-104,-606Q0,-634 104,-606', '#DDD2E4', 6); line(c, 'M-44,-640L-50,-690M0,-646V-700M44,-640L50,-690', '#E6DDEB', 7);
};
export const pizzaPic = () => sprite('pizzapic', 230, (c) => at(c, 0, 0, 0.32, () => { const b = base('pizza', true); put(c, b, 0, 0, { lift: 0 }); circ(c, 0, 0, 284, '#D9402F'); circ(c, 0, 0, 262, '#FFD873'); for (const [id, x, y, r] of [['salami', -120, -110, 0], ['tomato', 110, -120, 0.4], ['mushroom', 0, 10, 0.3], ['salami', 140, 70, 0], ['pepper', -140, 80, 0], ['basil', 30, -190, 0.4], ['tomato', 10, 175, 0], ['olive', -50, -30, 0], ['olive', 90, -10, 0]]) at(c, x, y, 1.45, FOOD[id], r); }));
export const cakePic = () => sprite('cakepic', 260, (c) => at(c, 0, 0, 0.32, () => { put(c, base('circle', true), 0, 0, { lift: 0 }); c.save(); c.scale(0.97, 0.97); solid(c, outline('circle'), 14, '#E88BB0'); solid(c, outline('circle'), 0, '#F9A8C6'); c.restore(); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; at(c, Math.cos(a) * 205, Math.sin(a) * 205, 1.4, FOOD.strawberry); } at(c, 0, 0, 1.7, FOOD.sprinkles); for (const x of [-60, 0, 60]) { at(c, x, 30, 1.6, FOOD.candle); flame(c, x, -108, 0); } }));
/** A number between 0 and 1 that only depends on n: the same spots every frame. */
export const fixed = (n) => { const v = Math.sin(n * 127.1) * 43758.5; return v - Math.floor(v); };
