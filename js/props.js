// Things: everything that gets dragged, filled, cut out or driven. Each is drawn around 0,0,
// roughly 150 units across, and used through thing(name, colour, ...) as a cached sticker.
import { C, KEYS, shade, fill, line, circ, oval, box, starPath, face, sprite, P } from './art.js';
import { TAU } from './core.js';

const CROSS = 'M-14,-40h28v26h26v28h-26v26h-28v-26h-26v-28h26Z';
const shine = (c, d, w = 7) => line(c, d, 'rgba(255,255,255,.6)', w);

export const SHAPES = {
  // Big outlines, about 520 across, for cutting out and for drawing in the sky.
  heart: 'M0,230C-300,20 -290,-210 -130,-220C-60,-224 -14,-180 0,-130C14,-180 60,-224 130,-220C290,-210 300,20 0,230Z',
  circle: 'M0,-220C121,-220 220,-121 220,0C220,121 121,220 0,220C-121,220 -220,121 -220,0C-220,-121 -121,-220 0,-220Z',
  star: 'M0,-250Q26,-240 72,-98Q90,-84 236,-80Q250,-60 118,34Q112,56 150,200Q136,222 0,128Q-136,222 -150,200Q-112,56 -118,34Q-250,-60 -236,-80Q-90,-84 -72,-98Q-26,-240 0,-250Z',
  fish: 'M250,0C190,-150 20,-190 -120,-60C-160,-110 -210,-140 -250,-130C-230,-60 -230,60 -250,130C-210,140 -160,110 -120,60C20,190 190,150 250,0Z',
  house: 'M0,-240L230,-40Q236,-20 196,-20L190,200Q188,214 170,214L-170,214Q-188,214 -190,200L-196,-20Q-236,-20 -230,-40Z',
  moon: 'M70,-230C-120,-230 -220,-110 -220,10C-220,140 -110,235 40,235C120,235 180,205 215,150C90,170 0,90 0,-20C0,-110 40,-170 110,-205Q100,-228 70,-230Z',
  car: 'M-240,60C-250,-20 -210,-50 -150,-56C-110,-150 -70,-170 20,-168C100,-166 130,-120 160,-54C230,-46 250,-10 244,60Q240,86 200,86L-200,86Q-236,86 -240,60Z',
  cloud: 'M-170,130C-270,130 -280,0 -180,-20C-190,-130 -50,-170 0,-90C50,-150 170,-120 160,-20C270,-20 270,130 170,130Z',
  egg: 'M0,-240C130,-240 200,-60 200,50C200,160 110,235 0,235C-110,235 -200,160 -200,50C-200,-60 -130,-240 0,-240Z',
};
export const SHAPE_COLOR = { heart: C.red, circle: C.orange, star: C.yellow, fish: C.blue, house: C.pink, moon: C.yellow, car: C.green, cloud: '#9FD3EE', egg: C.purple };
/** What makes a cut-out shape a thing: fins, windows, wheels. */
export function dress(c, name, col) {
  if (name === 'fish') { line(c, 'M-40,-60Q-10,0 -40,60M10,-50Q36,0 10,50', shade(col, -0.2), 12); }
  if (name === 'house') { box(c, -40, 90, 80, 124, 12, shade(col, -0.3)); box(c, -140, 100, 70, 70, 10, '#FFF3C4'); box(c, 70, 100, 70, 70, 10, '#FFF3C4'); }
  if (name === 'car') { fill(c, 'M-116,-60C-90,-120 -60,-134 -4,-134L-4,-60ZM20,-134C70,-134 96,-110 120,-60L20,-60Z', '#D8F1FA'); for (const x of [-130, 130]) { circ(c, x, 86, 54, C.ink); circ(c, x, 86, 24, '#E7E0EE'); } }
  if (name === 'egg') line(c, 'M-184,20L-120,-30L-60,20L0,-30L60,20L120,-30L184,20M-170,110Q0,170 170,110', shade(col, 0.45), 18);
  if (name === 'circle') for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; line(c, new Path2D(`M${Math.cos(a) * 170},${Math.sin(a) * 170}L${Math.cos(a) * 196},${Math.sin(a) * 196}`), shade(col, 0.4), 14); }
}
export const FACE_AT = { heart: [0, -50], circle: [0, -10], star: [0, 0], fish: [120, -30], house: [0, 0], moon: [-120, 20], car: [0, 10], cloud: [0, 20], egg: [0, -70] };

function cauldron(c, col, n) {
  line(c, 'M-60,84L-72,112M60,84L72,112', shade(C.ink, 0.1), 20);
  fill(c, 'M-104,-58C-150,30 -110,104 0,104C110,104 150,30 104,-58Z', col);
  fill(c, 'M-104,-58C-150,30 -110,104 0,104C-60,90 -90,30 -66,-58Z', 'rgba(255,255,255,.14)');
  oval(c, 0, -60, 116, 26, shade(col, -0.35)); oval(c, 0, -58, 96, 18, '#A9E34B');
  circ(c, -40, -62, 9, '#D8F79A'); circ(c, 22, -54, 12, '#D8F79A'); circ(c, 58, -62, 7, '#D8F79A');
  if (n) pips(c, 0, 26, n);
}
/** 1, 2, 3 as dots on a plate, so no reading is needed. */
export function pips(c, x, y, n, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const w = n < 4 ? n * 40 + 26 : 106, h = n < 4 ? 62 : 100;
  box(c, -w / 2, -h / 2, w, h, 26, C.white);
  const at = n < 4 ? Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * 40, 0]) : [[-22, -22], [22, -22], [-22, 22], [22, 22]].slice(0, n);
  for (const [px, py] of at) circ(c, px, py, 14, C.ink);
  c.restore();
}

const DRAW = {
  // magic
  cauldron: (c, col, n) => cauldron(c, col, n),
  mushroom: (c, col) => { fill(c, 'M-22,0C-26,40 -34,62 0,62C34,62 26,40 22,0Z', '#FFF1D6'); fill(c, 'M-68,8C-70,-60 -30,-70 0,-70C30,-70 70,-60 68,8Q0,24 -68,8Z', col); circ(c, -28, -26, 12, C.white); circ(c, 18, -40, 14, C.white); circ(c, 42, -12, 9, C.white); },
  crystal: (c, col) => { fill(c, 'M-30,-66L30,-66L58,-20L0,70L-58,-20Z', col); fill(c, 'M-30,-66L0,-20L-58,-20ZM30,-66L58,-20L0,-20Z', shade(col, 0.35)); fill(c, 'M0,-20L58,-20L0,70Z', shade(col, -0.18)); },
  feather: (c, col) => { fill(c, 'M-48,64C-70,-10 -20,-76 56,-72C70,-10 20,50 -30,46Z', col); line(c, 'M-56,72Q-10,0 36,-46', shade(col, -0.3), 7); line(c, 'M-24,28L-38,4M-4,2L-14,-24M-14,14L16,16M8,-14L38,-14', shade(col, -0.3), 5); },
  drop: (c, col) => { fill(c, 'M0,-74C40,-24 56,0 56,24C56,54 30,72 0,72C-30,72 -56,54 -56,24C-56,0 -40,-24 0,-74Z', col); shine(c, 'M-30,22Q-28,44 -8,50', 10); },
  // potion bottles: same job, clearly different outline
  bottle0: (c, col) => { box(c, -18, -80, 36, 50, 8, '#CFE7F2'); circ(c, 0, 20, 62, '#CFE7F2'); fill(c, 'M-56,4A58,58 0 1 0 56,4Q28,-12 0,4Q-28,20 -56,4Z', col); box(c, -22, -92, 44, 22, 8, C.brown); shine(c, 'M-40,20Q-38,46 -14,58'); },
  bottle1: (c, col) => { box(c, -16, -80, 32, 50, 8, '#CFE7F2'); fill(c, 'M-16,-40L16,-40L70,62Q74,78 56,78L-56,78Q-74,78 -70,62Z', '#CFE7F2'); fill(c, 'M-38,8L38,8L64,60Q66,72 54,72L-54,72Q-66,72 -64,60Z', col); box(c, -22, -94, 44, 22, 8, C.brown); },
  bottle2: (c, col) => { box(c, -20, -84, 40, 30, 8, '#CFE7F2'); box(c, -34, -62, 68, 142, 18, '#CFE7F2'); box(c, -28, -16, 56, 90, 14, col); box(c, -26, -96, 52, 22, 8, C.brown); },
  bottle3: (c, col) => { box(c, -16, -88, 32, 50, 8, '#CFE7F2'); c.save(); c.translate(0, 18); c.scale(0.3, 0.3); fill(c, SHAPES.heart, col); line(c, SHAPES.heart, '#CFE7F2', 34); c.restore(); box(c, -22, -98, 44, 22, 8, C.brown); },
  bottle4: (c, col) => { box(c, -14, -88, 28, 46, 8, '#CFE7F2'); c.save(); c.translate(0, 18); c.scale(0.3, 0.3); fill(c, SHAPES.star, col); line(c, SHAPES.star, '#CFE7F2', 34); c.restore(); box(c, -20, -98, 40, 22, 8, C.brown); },
  ghost: (c) => { fill(c, 'M-58,64L-58,-10C-58,-90 58,-90 58,-10L58,64Q40,46 28,64Q14,82 0,64Q-14,46 -28,64Q-42,82 -58,64Z', '#F7F2FF'); face(c, 0, -14, 0.95, 'smile'); },
  wand: (c) => { line(c, 'M20,20L78,78', C.ink, 14); line(c, 'M64,64L78,78', C.white, 14); fill(c, starPath(46), C.yellow); line(c, starPath(46), C.yellow, 12); },
  door: (c) => { fill(c, 'M-62,74L-62,-16C-62,-94 62,-94 62,-16L62,74Z', '#5B3A2A'); fill(c, 'M-48,74L-48,-14C-48,-76 48,-76 48,-14L48,74Z', '#FFD773'); circ(c, 30, 14, 8, '#5B3A2A'); fill(c, 'M0,-40C-14,-40 -22,-28 -22,-14C-22,2 -10,12 6,10C-6,4 -10,-6 -8,-18C-6,-30 0,-36 0,-40Z', '#5B3A2A'); },
  // doctor
  jar: (c, col, n) => { fill(c, 'M-84,-64L84,-64Q102,-40 102,-10L102,82Q102,106 78,106L-78,106Q-102,106 -102,82L-102,-10Q-102,-40 -84,-64Z', '#D5ECF4'); box(c, -88, 6, 176, 84, 14, col); oval(c, 0, -66, 88, 18, '#9CC4D6'); oval(c, 0, -64, 74, 12, '#6C93A8'); pips(c, 0, 48, n); shine(c, 'M-84,-30L-84,0', 9); },
  plaster: (c, col) => { c.save(); c.rotate(-0.3); box(c, -78, -30, 156, 60, 28, col); box(c, -28, -30, 56, 60, 6, shade(col, 0.4)); for (const x of [-12, 12]) for (const y of [-12, 12]) circ(c, x, y, 4, shade(col, -0.1)); c.restore(); },
  germ: (c, col) => { for (let i = 0; i < 9; i++) { c.save(); c.rotate((i / 9) * TAU); line(c, 'M0,-46L0,-66', col, 14); circ(c, 0, -68, 11, col); c.restore(); } circ(c, 0, 0, 52, col); circ(c, -26, 24, 8, shade(col, -0.18)); circ(c, 30, -26, 7, shade(col, -0.18)); face(c, 0, -6, 0.85, 'grumpy'); },
  capsule: (c) => { box(c, -62, -34, 124, 68, 34, C.white); c.save(); c.beginPath(); c.rect(0, -40, 80, 80); c.clip(); box(c, -62, -34, 124, 68, 34, C.red); c.restore(); face(c, 6, -6, 0.62, 'happy'); },
  ambulance: (c) => { fill(c, 'M-86,34L-86,-40Q-86,-54 -72,-54L26,-54L58,-12L80,-6Q88,-2 88,10L88,34Z', C.white); fill(c, 'M26,-42L26,-10L50,-10Z', '#9FD3EE'); box(c, -86, 6, 174, 12, 0, C.red); c.save(); c.translate(-34, -22); c.scale(0.5, 0.5); fill(c, CROSS, C.red); c.restore(); box(c, -14, -68, 28, 14, 6, '#3B7DD8'); for (const x of [-48, 46]) { circ(c, x, 38, 22, C.ink); circ(c, x, 38, 9, '#D9D2E2'); } },
  hospital: (c) => { box(c, -80, -50, 160, 130, 12, C.white); box(c, -34, -84, 68, 60, 10, C.red); c.save(); c.translate(0, -54); c.scale(0.56, 0.56); fill(c, CROSS, C.white); c.restore(); box(c, -20, 26, 40, 54, 8, '#7FB9D6'); for (const x of [-64, 34]) box(c, x, -10, 30, 30, 6, '#9FD3EE'); },
  // hair
  comb: (c, col) => { fill(c, 'M-86,-48Q-90,-70 -66,-70L66,-70Q90,-70 86,-48L80,-14L-80,-14Z', col); for (let i = -3; i <= 3; i++) box(c, i * 23 - 7, -20, 14, 74, 7, col); shine(c, 'M-62,-54L20,-54', 8); },
  scissors: (c, col, open = 0.3) => { // points right, blades meet at 0,0
    for (const s of [1, -1]) { c.save(); c.rotate(s * open); fill(c, s > 0 ? 'M76,0L-30,-14L-40,6L-20,12Z' : 'M76,0L-30,14L-40,-6L-20,-12Z', s > 0 ? '#C9D3DE' : '#E6EDF3'); line(c, 'M-34,0L-62,0', col, 16); line(c, `M-88,${s * 6}m-26,0a26,22 0 1 0 52,0a26,22 0 1 0 -52,0Z`, col, 14); c.restore(); }
    circ(c, -14, 0, 7, C.ink); },
  bow: (c, col) => { fill(c, 'M0,0C-30,-60 -84,-60 -84,-34L-84,34C-84,60 -30,60 0,0ZM0,0C30,-60 84,-60 84,-34L84,34C84,60 30,60 0,0Z', col); line(c, 'M-20,-6L-60,-16M-20,8L-60,20M20,-6L60,-16M20,8L60,20', shade(col, -0.25), 6); circ(c, 0, 0, 22, shade(col, 0.25)); },
  hat0: (c, col) => { fill(c, 'M0,-92L74,60Q0,84 -74,60Z', col); circ(c, 0, -88, 18, C.white); line(c, 'M-34,-10L20,-36M-54,34L46,-2', shade(col, 0.5), 11); },
  hat1: (c, col) => { fill(c, 'M-66,-10L-58,-84Q0,-98 58,-84L66,-10Z', col); box(c, -62, -34, 124, 26, 4, shade(col, 0.5)); box(c, -96, -16, 192, 34, 17, col); },
  hat2: (c, col) => { fill(c, 'M-78,30C-84,-70 84,-70 78,30Z', col); circ(c, 0, -58, 22, C.white); box(c, -88, 10, 176, 38, 19, shade(col, 0.45)); },
  sponge: (c) => { box(c, -74, -44, 148, 88, 26, '#FFD66B'); for (const [x, y, r] of [[-44, -14, 9], [-10, 14, 12], [30, -18, 10], [48, 16, 7], [-40, 22, 6]]) circ(c, x, y, r, '#E9B23C'); },
  bottle: (c) => { box(c, -36, -40, 72, 118, 20, C.pink); box(c, -14, -66, 28, 30, 4, '#fff'); fill(c, 'M-14,-82L40,-82L44,-64L-14,-64Z', '#fff'); circ(c, 0, 20, 22, '#fff'); circ(c, -6, 14, 7, '#BFE6F5'); circ(c, 8, 26, 9, '#BFE6F5'); },
  shower: (c) => { line(c, 'M20,-10L78,60', '#8FA3B8', 22); c.save(); c.rotate(-0.7); box(c, -56, -20, 112, 44, 20, '#C9D8E6'); box(c, -48, 14, 96, 14, 7, '#7F93A8'); c.restore(); },
  // face paint
  brush: (c, col) => { c.save(); c.rotate(0.6); box(c, -11, -10, 22, 96, 11, '#D99A5B'); box(c, -15, -28, 30, 26, 4, '#C9D3DE'); fill(c, 'M-17,-26C-28,-56 -8,-70 2,-92C10,-70 28,-54 17,-26Z', col); c.restore(); },
  pot: (c, col) => { fill(c, 'M-84,-34L84,-34L70,78Q68,92 50,92L-50,92Q-68,92 -70,78Z', '#EDE6F5'); oval(c, 0, -36, 90, 26, '#D5CBE2'); oval(c, 0, -34, 74, 18, col); fill(c, 'M-60,4L60,4L54,54L-54,54Z', col); },
  gem: (c, col) => { fill(c, 'M-28,-50L28,-50L54,-14L0,56L-54,-14Z', col); fill(c, 'M-28,-50L0,-14L-54,-14ZM28,-50L54,-14L0,-14Z', shade(col, 0.4)); fill(c, 'M-22,-14L22,-14L0,50Z', shade(col, 0.2)); },
  crown: (c, col, n) => { fill(c, 'M-104,70L-116,-54L-58,-6L0,-84L58,-6L116,-54L104,70Q0,96 -104,70Z', C.yellow); for (const [x, y] of [[-116, -56], [0, -86], [116, -56]]) circ(c, x, y, 14, C.orange); pips(c, 0, 38, n, 0.9); },
  puff: (c, col, tint = '#FFC5D6') => { circ(c, 0, 0, 56, tint); for (let i = 0; i < 12; i++) circ(c, Math.cos((i / 12) * TAU) * 52, Math.sin((i / 12) * TAU) * 52, 13, tint); box(c, -34, -20, 68, 38, 18, '#F277A8'); },
  lipstick: (c, col) => { box(c, -24, 0, 48, 76, 8, C.ink); box(c, -20, -22, 40, 28, 4, C.yellow); fill(c, 'M-15,-20L-15,-62Q-10,-84 15,-76L15,-20Z', col); },
  // craft
  engine: (c, col) => { box(c, -76, -20, 118, 56, 12, col); box(c, -76, -72, 60, 70, 10, col); box(c, -66, -60, 40, 34, 6, '#D8F1FA'); box(c, 8, -52, 24, 36, 5, C.ink); fill(c, 'M42,36L42,-4Q70,0 78,36Z', C.ink); face(c, 10, 6, 0.42, 'happy'); for (const [x, r] of [[-50, 22], [2, 16], [36, 16]]) { circ(c, x, 42, r, C.ink); circ(c, x, 42, r * 0.4, C.yellow); } },
  wagon: (c, col) => { fill(c, 'M-60,-26L60,-26L52,34L-52,34Z', col); for (const x of [-30, 30]) { circ(c, x, 42, 16, C.ink); circ(c, x, 42, 6, C.yellow); } },
  station: (c) => { fill(c, 'M-100,-20L0,-86L100,-20Z', C.red); box(c, -78, -22, 156, 100, 6, '#FFE7B8'); box(c, -24, 14, 48, 64, 6, C.brown); circ(c, 0, -46, 16, C.white); line(c, 'M0,-46L0,-55M0,-46L6,-42', C.ink, 4); for (const x of [-64, 34]) box(c, x, 4, 30, 30, 5, '#9FD3EE'); },
  balloon: (c, col) => { fill(c, 'M0,-84C48,-84 66,-46 66,-14C66,28 26,60 0,68C-26,60 -66,28 -66,-14C-66,-46 -48,-84 0,-84Z', col); fill(c, 'M-10,66L10,66L15,80L-15,80Z', shade(col, -0.2)); shine(c, 'M-40,-22Q-38,-50 -16,-60', 11); },
  house3: (c, col, k = 1) => { c.scale(k, k); fill(c, 'M0,-80L84,-10L-84,-10Z', shade(col, -0.2)); box(c, -64, -14, 128, 92, 8, col); box(c, -18, 22, 36, 56, 18, C.ink); box(c, 26, 6, 26, 26, 5, '#FFF3C4'); },
  bear: (c, col, k = 1) => { c.scale(k, k); circ(c, -44, -48, 24, col); circ(c, 44, -48, 24, col); circ(c, -44, -48, 12, shade(col, 0.4)); circ(c, 44, -48, 12, shade(col, 0.4)); circ(c, 0, 0, 68, col); oval(c, 0, 22, 34, 26, shade(col, 0.5)); oval(c, 0, 10, 12, 9, C.ink); circ(c, -24, -10, 8, C.ink); circ(c, 24, -10, 8, C.ink); line(c, 'M-12,28Q0,40 12,28', C.ink, 5); },
  hand: (c) => { fill(c, 'M-20,-70C-20,-92 14,-92 14,-70L14,-14L40,-10Q64,-4 60,22L54,60Q50,84 24,84L-8,84Q-26,84 -38,64L-66,20Q-70,0 -48,2L-20,20Z', '#fff'); line(c, 'M-20,-70C-20,-92 14,-92 14,-70L14,-14L40,-10Q64,-4 60,22L54,60Q50,84 24,84L-8,84Q-26,84 -38,64L-66,20Q-70,0 -48,2L-20,20Z', C.ink, 8); },
  home: (c) => { fill(c, 'M0,-52L58,0L40,0L40,46Q40,54 32,54L-32,54Q-40,54 -40,46L-40,0L-58,0Z', C.ink); box(c, -13, 14, 26, 40, 8, C.white); },
};

const NO_EDGE = new Set(['cauldron', 'jar', 'pot', 'crown', 'hospital', 'station', 'door', 'germ', 'hand', 'home', 'ghost', 'balloon', 'house3', 'wagon']);
/** A cached picture of a thing. Movable things get their white sticker edge here. */
export const thing = (name, col = C.red, extra) => {
  const hex = C[col] ?? col, big = name === 'cauldron' || name === 'crown' || name === 'jar' || name === 'scissors';
  return sprite(`${name}|${hex}|${extra}`, big ? 270 : 210, (c) => DRAW[name](c, hex, extra), { edge: NO_EDGE.has(name) ? 0 : 8 });
};
export const drawThing = (c, name, col = C.red, extra) => DRAW[name](c, C[col] ?? col, extra);
/** A SHAPES outline as a sticker with a face. */
export const shapeSticker = (name, blink) => sprite(`shape|${name}|${blink}`, 570, (c) => {
  const col = SHAPE_COLOR[name];
  fill(c, SHAPES[name], col); dress(c, name, col); face(c, ...FACE_AT[name], 1.5, 'happy', blink);
}, { edge: 12 });
export { KEYS, P };
