// The bathroom of the daily routine games: the room, and everything that lies on the shelf.
// Tools are drawn with their working end at 0,0, so what a child points at is what gets brushed.
import { C, shade, fill, line, circ, oval, box, paper, starPath, sprite } from './art.js';

const shine = (c, d, w = 7) => line(c, d, 'rgba(255,255,255,.6)', w);

const DRAW = {
  // shaving
  foamer(c) { // a shaving brush, loaded with foam
    c.save(); c.rotate(-0.6);
    fill(c, 'M-26,96Q-34,70 -20,62L20,62Q34,70 26,96L30,150Q30,172 0,172Q-30,172 -30,150Z', C.red); box(c, -28, 74, 56, 14, 6, '#FFE9A8'); shine(c, 'M-14,104L-15,144', 8);
    fill(c, 'M-20,64L-46,0L46,0L20,64Z', '#D9C3A0'); line(c, 'M-10,60L-22,10M0,60L0,10M10,60L22,10', '#B99B6B', 5);
    for (const [x, y, r] of [[-34, 0, 24], [34, 0, 24], [-14, -16, 28], [18, -14, 27], [0, 6, 26]]) circ(c, x, y, r, '#fff');
    for (const [x, y, r] of [[-28, 8, 12], [20, 8, 14]]) circ(c, x, y, r, '#E6F1FA');
    c.restore();
  },
  razor(c) { // rounded like a toy: no blade to see
    c.save(); c.rotate(-0.5);
    fill(c, 'M-13,20L13,20L17,150Q17,172 0,172Q-17,172 -17,150Z', C.blue); line(c, 'M-8,88L8,88M-8,106L8,106M-8,124L8,124', '#8DB9F0', 7);
    box(c, -58, -22, 116, 46, 20, '#C9D8E6'); box(c, -48, -12, 96, 12, 6, '#fff'); box(c, -48, 6, 96, 9, 4, '#7FD0DC');
    c.restore();
  },
  towel(c, col) { fill(c, 'M-86,-54Q-90,-70 -72,-72L66,-66Q86,-66 84,-46L90,44Q90,64 70,64L-66,72Q-86,72 -86,54Z', col); line(c, 'M-82,34L86,28M-84,50L88,44', shade(col, 0.6), 9); line(c, 'M-40,-60Q-30,-20 -42,18M30,-56Q40,-20 28,14', shade(col, -0.14), 6); },
  // teeth
  toothbrush(c, col, paste) {
    c.save(); c.rotate(-0.95);
    fill(c, 'M-14,-34Q-14,-46 0,-46Q14,-46 14,-34L14,44Q9,70 13,96L18,196Q18,214 0,214Q-18,214 -18,196L-13,96Q-9,70 -14,44Z', col); shine(c, 'M-4,110L-5,180', 7);
    for (let i = 0; i < 5; i++) box(c, -40, -38 + i * 16, 30, 13, 4, i % 2 ? '#fff' : '#CDEBF7');
    if (paste) { line(c, 'M-44,-28Q-58,-14 -46,-4Q-60,10 -44,26', paste, 22); line(c, 'M-48,-24Q-58,-14 -50,-8', '#fff', 7); }
    c.restore();
  },
  tube(c, col) {
    fill(c, 'M-44,-72L44,-72L34,44L-34,44Z', col); box(c, -52, -92, 104, 26, 6, shade(col, -0.2)); box(c, -22, 44, 44, 12, 4, '#fff'); fill(c, 'M-26,56L26,56L22,84L-22,84Z', '#fff');
    fill(c, 'M-22,-26C-26,-44 -6,-48 0,-38C6,-48 26,-44 22,-26C18,-8 14,18 6,18C2,18 3,-2 0,-2C-3,-2 -2,18 -6,18C-14,18 -18,-8 -22,-26Z', '#fff'); circ(c, -7, -24, 3.5, C.ink); circ(c, 7, -24, 3.5, C.ink); line(c, 'M-6,-15Q0,-9 6,-15', C.ink, 3.5);
  },
  cup(c, col) { fill(c, 'M-54,-60L54,-60L42,66Q40,78 26,78L-26,78Q-40,78 -42,66Z', col); oval(c, 0, -60, 54, 15, shade(col, -0.25)); oval(c, 0, -57, 45, 10, '#8FD8F5'); c.save(); c.translate(0, 8); c.scale(0.9, 0.9); fill(c, starPath(28), '#fff'); c.restore(); },
  // hair
  spray(c) { // the bottle stands to the right of what it wets; the mist is drawn by the game
    c.save(); c.translate(96, 0); c.rotate(0.16);
    box(c, -24, -20, 48, 34, 7, C.ink); box(c, -34, -8, 14, 14, 4, C.ink); box(c, -17, 10, 34, 20, 3, '#4B3A5C'); box(c, -34, 28, 68, 40, 9, C.ink); line(c, 'M-22,36L-22,60', 'rgba(255,255,255,.3)', 6);
    fill(c, 'M-40,96Q-40,68 -20,66L20,66Q40,68 40,96L40,232Q40,250 22,250L-22,250Q-40,250 -40,232Z', '#DB2F66'); box(c, -34, 98, 68, 128, 6, C.ink);
    c.save(); c.translate(0, 158); c.scale(0.48, 0.48); fill(c, 'M0,-74C40,-24 56,0 56,24C56,54 30,72 0,72C-30,72 -56,54 -56,24C-56,0 -40,-24 0,-74Z', '#8FD8F5'); c.restore(); line(c, 'M-14,212L14,212', '#F277A8', 8);
    c.restore();
  },
  hairbrush(c, col) { // an open brush: the air blows through between the ribs
    c.save(); c.rotate(-0.75);
    fill(c, 'M-13,66L13,66L20,180Q20,204 0,204Q-20,204 -20,180Z', col); shine(c, 'M-6,100L-9,170', 7);
    oval(c, 0, 0, 60, 82, col); oval(c, 0, -2, 47, 68, shade(col, -0.38));
    c.save(); c.beginPath(); c.ellipse(0, -2, 48, 69, 0, 0, 7); c.clip(); for (const x of [-34, -12, 12, 34]) line(c, `M${x * 0.55},78Q${x * 1.5},0 ${x * 0.55},-82`, shade(col, 0.12), 9); c.restore();
    for (let y = -46; y <= 46; y += 23) for (const x of [-26, -9, 9, 26]) circ(c, x * (1 - Math.abs(y) / 150), y, 4, '#5B2B45');
    c.restore();
  },
  scrunchie(c, col) { for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; circ(c, Math.cos(a) * 42, Math.sin(a) * 30, 21, i % 2 ? col : shade(col, 0.18)); } oval(c, 0, 0, 27, 15, shade(col, -0.4)); },
  // clips from the family's own box, all about 110 across
  tulle(c, col) { for (const s of [-1, 1]) { c.save(); c.scale(s, 1); fill(c, 'M4,-6C10,-58 58,-66 66,-40C70,-18 40,6 4,6Z', shade(col, 0.45)); fill(c, 'M4,-4C16,-40 44,-48 52,-34C54,-16 30,2 4,4Z', col); fill(c, 'M4,2C44,0 58,22 44,40C28,52 8,30 4,8Z', shade(col, 0.25)); circ(c, 46, -44, 4, '#fff'); circ(c, 38, 26, 4, '#fff'); circ(c, 24, -22, 3, '#fff'); c.restore(); } for (let y = -20; y <= 24; y += 11) circ(c, 0, y, 7, '#fff'); for (let y = -20; y <= 24; y += 11) circ(c, 0, y, 4, '#BFD3E6'); },
  ribbon(c, col) { fill(c, 'M0,-6C-24,-40 -62,-36 -62,-26L-56,0L-62,28C-60,38 -24,40 0,10C24,40 60,38 62,28L56,0L62,-26C62,-36 24,-40 0,-6Z', col); for (const s of [-1, 1]) line(c, `M${s * 18},-10L${s * 54},-20M${s * 18},4L${s * 52},4M${s * 18},16L${s * 54},24`, shade(col, 0.25), 4); box(c, -14, -20, 28, 42, 9, shade(col, -0.22)); },
  fawn(c) { for (const s of [-1, 1]) { c.save(); c.scale(s, 1); line(c, 'M16,-34L22,-56M20,-48L32,-54', '#8C5A3C', 7); fill(c, 'M24,-24Q46,-52 58,-36Q56,-12 34,-6Z', '#D9A65B'); fill(c, 'M32,-22Q46,-38 51,-31Q48,-16 36,-12Z', '#F7C9C9'); c.restore(); } fill(c, 'M0,-40C34,-40 44,-16 38,8C32,30 16,46 0,46C-16,46 -32,30 -38,8C-44,-16 -34,-40 0,-40Z', '#D9A65B'); fill(c, 'M0,2C16,-14 36,-4 36,12C30,32 16,46 0,46C-16,46 -30,32 -36,12C-36,-4 -16,-14 0,2Z', '#FFF9EF'); for (const [x, y] of [[-12, -28], [12, -28], [0, -20]]) circ(c, x, y, 4.5, '#FFF9EF'); line(c, 'M-26,4Q-19,12 -12,4M12,4Q19,12 26,4', C.ink, 5); oval(c, 0, 26, 9, 7, C.ink); },
  mermaid(c) { fill(c, 'M-6,-8C30,-2 34,28 12,34C26,34 44,40 46,54C30,52 20,50 6,40C-10,30 -20,10 -6,-8Z', '#2FA9C9'); line(c, 'M4,8Q14,6 18,12M4,20Q14,18 18,24', '#8FE0EA', 4); circ(c, -14, -24, 27, '#2F7FD1'); fill(c, 'M-40,-24Q-46,10 -30,22Q-22,4 -28,-14Z', '#2F7FD1'); circ(c, -10, -20, 19, '#FAD9C3'); fill(c, 'M-30,-26Q-10,-24 -6,-42Q4,-28 12,-26Q8,-46 -12,-46Q-30,-44 -30,-26Z', '#2F7FD1'); circ(c, -15, -17, 3, C.ink); circ(c, -1, -17, 3, C.ink); line(c, 'M-12,-9Q-8,-5 -4,-9', C.ink, 3); fill(c, starPath(10), '#FFC93C'); },
  flower(c, col) { for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; circ(c, Math.cos(a) * 28, Math.sin(a) * 28, 21, col); } circ(c, 0, 0, 17, '#FFE07A'); circ(c, -4, -4, 5, '#fff'); },
  snap(c, col) { c.save(); c.rotate(-0.35); fill(c, 'M-58,0C-50,-24 20,-24 56,-6Q62,0 56,6C20,24 -50,24 -58,0Z', col); fill(c, 'M-40,0C-34,-10 10,-10 34,0C10,10 -34,10 -40,0Z', shade(col, -0.3)); box(c, -40, -4, 78, 8, 4, shade(col, 0.4)); c.restore(); },
  star(c, col) { line(c, starPath(38), col, 14); fill(c, starPath(38), col); shine(c, 'M-10,-16L-4,-26', 7); },
  strawberry(c) { fill(c, 'M0,48C-34,36 -48,-2 -36,-20C-22,-34 22,-34 36,-20C48,-2 34,36 0,48Z', C.red); for (const [x, y] of [[-18, -4], [4, 2], [20, -8], [-8, 20], [12, 22]]) oval(c, x, y, 3.5, 5.5, '#FFE07A'); fill(c, 'M0,-14L-34,-22L-14,-32L0,-50L14,-32L34,-22Z', C.green); },
};
/** What can be in the box: a kind and the colours it comes in. */
export const CLIPS = [['tulle', ['#F7A3B8', '#B9A4E8', '#F9C48A']], ['ribbon', ['#E8A6B4', '#8E2A5B', '#B79E8A']], ['fawn', ['orange']], ['mermaid', ['blue']], ['flower', ['pink', 'yellow', '#7FB4F0']], ['snap', ['#7FD0C4', '#F7D25A', 'pink']], ['star', ['yellow', 'purple']], ['strawberry', ['red']]];

const PINK = '#F7B5BC', ROSE = '#F2808C';
/** The hair box with its see-through lid, bead handle and big bow, covered in stickers. Closed, or folded open in steps. */
const BOX = {
  closed(c) {
    fill(c, 'M-250,20Q-262,-150 -180,-170L180,-170Q262,-150 250,20Z', '#F6E3EC'); fill(c, 'M-226,6Q-236,-120 -168,-144L168,-144Q236,-120 226,6Z', '#FBF1F5');
    line(c, 'M-196,-20Q-200,-100 -160,-122', '#fff', 14);
    for (let i = 0; i < 11; i++) { const a = Math.PI + (i / 10) * Math.PI; circ(c, Math.cos(a) * 112, -168 + Math.sin(a) * 74, 20, ROSE); circ(c, Math.cos(a) * 112 - 6, -174 + Math.sin(a) * 74, 5, '#fff'); }
    [['pawd', -176, -76, C.blue], ['star', -100, -108, C.yellow], ['heart', -20, -100, C.purple], ['pawd', 64, -112, C.red], ['star', 146, -104, C.green], ['heart', 190, -44, C.orange], ['pawd', 112, -44, C.pink], ['heart', -112, -34, C.red], ['star', -190, -10, C.orange], ['pawd', -36, -40, '#3FB5B0'], ['star', 44, -58, C.blue]].forEach(([k, x, y, col], i) => badge(c, k, x, y, col, i));
    fill(c, 'M-266,8L266,8L262,40L236,150Q230,172 206,172L-206,172Q-230,172 -236,150L-262,40Z', PINK); box(c, -274, 0, 548, 36, 18, shade(PINK, -0.1));
    fill(c, 'M0,20C-50,-40 -160,-46 -166,4L-160,96C-150,132 -50,112 0,70C50,112 150,132 160,96L166,4C160,-46 50,-40 0,20Z', ROSE); line(c, 'M-62,18Q-110,12 -136,20M62,18Q110,12 136,20M-62,68Q-104,84 -132,82M62,68Q104,84 132,82', shade(ROSE, -0.16), 7); circ(c, 0, 44, 50, shade(ROSE, -0.1)); circ(c, 0, 42, 44, shade(ROSE, 0.12)); badge(c, 'pawd', 0, 42, C.yellow, 0);
  },
  open(c) {
    fill(c, 'M-240,-250Q-246,-380 -180,-388L180,-388Q246,-380 240,-250Z', '#F6E3EC'); fill(c, 'M-216,-250Q-222,-356 -168,-364L168,-364Q222,-356 216,-250Z', '#FBF1F5');
    [['pawd', -150, -318, C.blue], ['star', -52, -330, C.yellow], ['heart', 48, -320, C.purple], ['pawd', 146, -322, C.red]].forEach(([k, x, y, col], i) => badge(c, k, x, y, col, i));
    for (const s of [-1, 1]) line(c, `M${s * 236},-120L${s * 252},60M${s * 244},40L${s * 262},200`, shade(PINK, -0.12), 14);
    for (const [y, w] of [[-262, 250], [-72, 262]]) { box(c, -w, y, w * 2, 178, 20, shade(PINK, -0.1)); box(c, -w + 14, y + 12, w * 2 - 28, 134, 12, '#FCE1E4'); box(c, -w, y + 146, w * 2, 36, 14, PINK); circ(c, -w + 4, y + 160, 11, ROSE); circ(c, w - 4, y + 160, 11, ROSE); }
    fill(c, 'M-276,120L276,120L252,320Q246,344 222,344L-222,344Q-246,344 -252,320Z', PINK); box(c, -250, 132, 500, 40, 10, shade(PINK, -0.22)); box(c, -282, 112, 564, 26, 13, shade(PINK, 0.15));
  },
};
/** A sticker on the lid: a paw print, a star or a heart. No brands: these are our own. */
function badge(c, kind, x, y, col, i) {
  c.save(); c.translate(x, y); c.rotate(((i * 37) % 60 - 30) / 100);
  circ(c, 0, 0, 33, '#fff'); circ(c, 0, 0, 28, col);
  if (kind === 'star') fill(c, starPath(19), '#fff'); else if (kind === 'heart') { c.scale(0.42, 0.42); fill(c, 'M0,44C-62,2 -54,-44 -24,-44C-10,-44 -2,-34 0,-24C2,-34 10,-44 24,-44C54,-44 62,2 0,44Z', '#fff'); } else { oval(c, 0, 6, 11, 9, '#fff'); for (const [px, py] of [[-14, -3], [-5, -12], [5, -12], [14, -3]]) circ(c, px, py, 4.5, '#fff'); }
  c.restore();
}
export const hairbox = (open) => sprite('hairbox|' + open, 800, BOX[open ? 'open' : 'closed']);

/** A cached sticker of something in the bathroom. */
export const care = (name, col = C.red, extra) => {
  const hex = C[col] ?? col, big = { foamer: 400, razor: 380, toothbrush: 460, hairbrush: 460, spray: 560 }[name] ?? 210;
  return sprite(`care|${name}|${hex}|${extra}`, big, (c) => DRAW[name](c, hex, extra), { edge: 8 });
};

/** A tiled bathroom; in the evening the window is dark. */
export function bathroom(c, W, night = false) {
  c.fillStyle = '#BFE4F2'; c.fillRect(0, 0, W, 1000);
  for (let y = 0; y < 740; y += 92) for (let x = -((y / 92) % 2) * 46; x < W; x += 92) box(c, x + 4, y + 4, 84, 84, 10, ((x * 7 + y * 3) / 46 | 0) % 9 ? '#CDEBF6' : '#AEDBEE');
  const mw = Math.min(860, W * 0.56), mx = W / 2 - mw / 2; // the mirror everyone stands in front of
  box(c, mx - 20, 42, mw + 40, 690, 90, 'rgba(45,20,70,.16)'); box(c, mx - 20, 30, mw + 40, 690, 90, C.white); box(c, mx + 6, 56, mw - 12, 638, 68, '#E4F5F4');
  c.save(); c.beginPath(); c.roundRect(mx + 6, 56, mw - 12, 638, 68); c.clip(); line(c, `M${mx - 40},420L${mx + 330},40M${mx - 20},560L${mx + 480},50`, 'rgba(255,255,255,.65)', 42); c.restore();
  const wx = W * 0.05 + 40, ww = Math.min(210, mx - wx - 60); // window
  if (ww > 90) {
    box(c, wx - 14, 128, ww + 28, 292, 20, 'rgba(45,20,70,.15)'); box(c, wx - 14, 118, ww + 28, 292, 20, C.white); box(c, wx, 132, ww, 264, 10, night ? '#34346E' : '#8FD0F0');
    if (night) { circ(c, wx + ww * 0.62, 206, 36, '#FFE9A8'); circ(c, wx + ww * 0.62 - 17, 196, 31, '#34346E'); for (const [a, b] of [[0.2, 180], [0.3, 320], [0.75, 330], [0.5, 280]]) { c.save(); c.translate(wx + ww * a, b); fill(c, starPath(9), '#FFF3C4'); c.restore(); } } else { circ(c, wx + ww * 0.62, 212, 36, C.yellow); oval(c, wx + ww * 0.36, 320, ww * 0.26, 24, '#fff'); oval(c, wx + ww * 0.55, 306, ww * 0.18, 26, '#fff'); }
    box(c, wx + ww / 2 - 6, 132, 12, 264, 2, C.white);
  }
  const rx = Math.max(mx + mw + 60, W * 0.8), rw = W - rx - 70; // towel rail
  if (rw > 80) { line(c, `M${rx - 10},190L${rx + rw + 10},190`, '#8FA3B8', 16); paper(c, `M${rx + 10},186h${rw - 20}v220h-${rw - 20}Z`, '#F7A3B8'); box(c, rx + 10, 350, rw - 20, 14, 0, '#fff'); box(c, rx + 10, 374, rw - 20, 8, 0, '#fff'); }
  paper(c, `M0,738L${W},738L${W},1000L0,1000Z`, '#F3C98B', -8); for (let x = 60; x < W; x += 190) line(c, `M${x},760L${x - 40},1000`, 'rgba(160,95,40,.22)', 5);
  oval(c, W / 2, 934, Math.min(560, W * 0.38), 60, 'rgba(45,20,70,.12)'); oval(c, W / 2, 926, Math.min(560, W * 0.38), 60, '#7FC9A4'); oval(c, W / 2, 926, Math.min(500, W * 0.34), 44, '#94D6B4');
  c.save(); c.translate(W * 0.115 + 20, 800); oval(c, 0, 62, 80, 12, 'rgba(45,20,70,.16)'); fill(c, 'M-76,6Q-96,-22 -66,-20Q-40,-4 -14,-8Q50,-14 66,16Q62,62 0,62Q-66,62 -76,6Z', C.yellow); circ(c, 30, -40, 40, C.yellow); fill(c, 'M62,-46L96,-36Q84,-20 60,-24Z', C.orange); circ(c, 42, -50, 6, C.ink); fill(c, 'M-36,18Q0,4 22,20Q4,46 -20,40Z', '#F2B33D'); c.restore(); // the duck
}
