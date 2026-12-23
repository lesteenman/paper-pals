/* Character rig: a kid is data (KIDS), a look is data (STYLES), a movement is data (ANIMS).
   Only uses calls that exist one-to-one on android.graphics.Canvas:
   path move/line/quad/cubic/oval, fill, stroke with round caps, gradients, clip, save/translate/rotate/scale.
   Units: feet at (0,0), y goes up as negative, a kid is about 300 units tall. Angles in degrees. */
const RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(lerp(v, q[i], t)).toString(16).padStart(2, '0')).join(''); };
const alpha = (c, a) => { const p = hex(c); return `rgba(${p[0]},${p[1]},${p[2]},${a})`; };

const STYLES = {
  sticker: { name: 'Sticker', reach: 0.42, headW: 90, headH: 80, torso: 74, shoulder: 35, hip: 43, leg: 44, limb: 24, legW: 28, arm: [34, 32], hand: 15.5, scale: 1.04,
    ink: '#33203f', deep: '#5a2350', eye: 'big',
    scene: { sky: ['#7fd6f5', '#c9f1fb'], sun: '#ffd84a', cloud: '#ffffff', far: '#8fd96b', near: '#5cc053', trunk: '#a8683a', leaf: '#3fa650' } },
  paper: { name: 'Paper cut-out', reach: 0.32, headW: 80, headH: 82, torso: 92, shoulder: 30, hip: 50, leg: 52, limb: 20, legW: 20, arm: [38, 36], hand: 13, scale: .98,
    ink: '#3a2a35', deep: '#4b2340', eye: 'dot',
    scene: { sky: ['#f7c8a0', '#f7c8a0'], sun: '#ef6a4a', cloud: '#fff3df', far: '#5f9ea0', near: '#2f6f78', trunk: '#7a4a35', leaf: '#e2a33b' } },
  story: { name: 'Storybook', reach: 0.12, headW: 62, headH: 63, torso: 88, shoulder: 28, hip: 36, leg: 78, limb: 16, legW: 18, arm: [40, 38], hand: 11, scale: 1.0,
    ink: '#5b3a3f', deep: '#6b3550', eye: 'soft',
    scene: { sky: ['#fbe9c6', '#fdf6e6'], sun: '#f6c667', cloud: '#fffdf6', far: '#c5d6a4', near: '#9dbb7c', trunk: '#a57e5b', leaf: '#7fa468' } },
  clay: { name: 'Clay', reach: 0.5, headW: 92, headH: 84, torso: 76, shoulder: 37, hip: 45, leg: 40, limb: 28, legW: 32, arm: [32, 30], hand: 17.5, scale: 1.04,
    ink: '#3b2236', deep: '#6a1f4a', eye: 'gloss',
    scene: { sky: ['#8fa8ff', '#ffd3ec'], sun: '#ffe07a', cloud: '#ffffff', far: '#7fd8b4', near: '#48bd93', trunk: '#b97a4e', leaf: '#35a57f' } },
};

const HAIRS = { tousled: 'Tousled', sidepart: 'Side part', bob: 'Bob', long: 'Long', curly: 'Curly', pigtails: 'Bunches', bun: 'Top knot', wisps: 'Baby wisps' };

/* Invented stand-ins, not real children. */
const KIDS = {
  pip: { name: 'Pip', skin: '#f8cfae', hair: '#c4622d', hairStyle: 'tousled', eye: '#3f8fb5', faceW: 1, cheeks: 1.05, eyeSize: 1, eyeGap: 1, ears: 1.1, nose: 1, brows: 1, freckles: true, glasses: false,
    wear: 'dungarees', top: '#ffd34d', bottom: '#3c78c9', shoes: '#e8483f' },
  noor: { name: 'Noor', skin: '#c98a5c', hair: '#33202a', hairStyle: 'pigtails', eye: '#5a3420', faceW: .97, cheeks: 1, eyeSize: 1.08, eyeGap: 1, ears: .9, nose: .9, brows: 1.1, freckles: false, glasses: false, lashes: true,
    wear: 'dress', top: '#f0567a', bottom: '#f0567a', shoes: '#6c4bb8' },
  bo: { name: 'Bo', skin: '#8a5638', hair: '#2a1a1c', hairStyle: 'curly', eye: '#4a2b1c', faceW: 1.03, cheeks: 1.15, eyeSize: .95, eyeGap: 1.05, ears: 1, nose: 1.15, brows: .9, freckles: false, glasses: true,
    wear: 'tee', top: '#36b39a', bottom: '#e9854a', shoes: '#f4f0e6' },
};

const REST = { x: 0, y: 0, rot: 0, squash: 0, hr: 0, hy: 0, turn: 0, nod: 0, aL: 16, eL: 8, aR: 16, eR: 8, frontL: 0, frontR: 0, lL: 0, lR: 0,
  open: 1, squeeze: 0, happy: 0, lookX: 0, lookY: 0, brow: 0, tilt: 0, smile: .8, mOpen: 0, mWide: 1, nose: 1, blush: .5, swing: 0, lift: 0, wipe: 0 };

/* Tracks: [seconds, value]. Smooth between keys; a third item 'snap' accelerates into that key. */
const ANIMS = {
  wave: { name: 'Wave', dur: 2.3, t: { aR: [[0, 16], [.3, 98], [1.9, 98], [2.3, 16]], eR: [[0, 8], [.3, 30], [.5, 72], [.75, 14], [1, 72], [1.25, 14], [1.5, 72], [1.8, 30], [2.3, 8]],
    hr: [[0, 0], [.4, -7], [1.8, -7], [2.3, 0]], mOpen: [[0, 0], [.3, .75], [1.7, .75], [2.1, 0]], brow: [[0, 0], [.3, 1], [1.8, 1], [2.3, 0]], rot: [[0, 0], [.4, -3], [1.8, -3], [2.3, 0]] } },
  cheer: { name: 'Cheer', dur: 2.2, ev: [[.42, 'stars'], [1.12, 'stars']], t: {
    y: [[0, 0], [.25, 0], [.5, -62], [.75, 0, 'snap'], [.95, 0], [1.2, -62], [1.45, 0, 'snap'], [2.2, 0]],
    squash: [[0, 0], [.22, -.16], [.36, .1], [.6, .04], [.75, 0], [.83, -.16], [1.05, .1], [1.3, .04], [1.45, 0], [1.54, -.14], [1.75, .03], [2.2, 0]],
    aL: [[0, 16], [.22, -6], [.45, 116], [1.6, 112], [2.2, 16]], aR: [[0, 16], [.22, -6], [.45, 116], [1.6, 112], [2.2, 16]],
    lL: [[0, 0], [.3, 0], [.5, 16], [.75, 0], [1, 0], [1.2, 16], [1.45, 0], [2.2, 0]], lR: [[0, 0], [.3, 0], [.5, 16], [.75, 0], [1, 0], [1.2, 16], [1.45, 0], [2.2, 0]],
    mOpen: [[0, 0], [.35, 1], [1.7, 1], [2.1, 0]], happy: [[0, 0], [.38, 0], [.4, 1], [1.7, 1], [1.72, 0]], brow: [[0, 0], [.3, 1], [1.7, 1], [2.2, 0]] } },
  sneeze: { name: 'Sneeze', dur: 3.7, ev: [[1.5, 'spray']], t: {
    hr: [[0, 0], [.35, 5], [.55, 3], [.95, 10], [1.4, 13], [1.52, -13, 'snap'], [1.85, -7], [2.3, 0], [3.7, 0]],
    nod: [[0, 0], [.35, -.5], [.55, -.35], [.95, -.9], [1.4, -1.1], [1.52, 1.2, 'snap'], [1.85, .7], [2.15, 0], [2.45, .5], [3.05, .5], [3.4, 0]],
    hy: [[0, 0], [.35, -3], [.95, -6], [1.4, -9], [1.52, 14, 'snap'], [2.1, 0]],
    squash: [[0, 0], [.95, .03], [1.4, .06], [1.53, -.15, 'snap'], [1.8, .03], [2.1, 0]],
    y: [[0, 0], [1.48, 0], [1.62, -14], [1.76, 0], [3.7, 0]], rot: [[0, 0], [.95, 3], [1.4, 5], [1.52, -7, 'snap'], [2.1, 0]],
    open: [[0, 1], [.35, .7], [.55, .9], [.85, 0], [1.46, 0], [2, 0], [2.12, 1.1], [2.6, 1]], squeeze: [[0, 0], [1.44, 0], [1.46, 1], [1.98, 1], [2, 0]],
    mOpen: [[0, 0], [.35, .4], [.55, .2], [.95, .7], [1.4, .95], [1.53, .55, 'snap'], [1.9, .1], [2.2, 0]], mWide: [[0, 1], [.35, .6], [1.4, .55], [1.53, .85], [2, .6], [2.8, .7], [3.2, 1]],
    smile: [[0, .8], [.35, 0], [2.9, -.1], [3.3, .9], [3.7, .8]], brow: [[0, 0], [.35, .8], [.95, 1.3], [1.4, 1.6], [1.5, -.7, 'snap'], [2, .5], [3.2, 0]], tilt: [[0, 0], [.35, .7], [1.4, 1], [1.5, -.9], [2, .4], [3.1, 0]],
    nose: [[0, 1], [.3, 1.2], [.45, 1], [.6, 1.25], [.75, 1.02], [.95, 1.35], [1.4, 1.5], [1.55, 1.2], [2.6, 1.15], [3.7, 1]], blush: [[0, .5], [1.4, .9], [2.4, 1], [3.7, .5]],
    aL: [[0, 16], [.95, 34], [1.4, 44], [1.55, 62, 'snap'], [2.1, 16]], aR: [[0, 16], [.95, 34], [1.4, 44], [1.55, 62, 'snap'], [2.1, 24], [3.45, 16]], wipe: [[0, 0], [2.15, 0], [2.42, 1], [2.58, .84], [2.74, 1], [2.9, .84], [3.05, 1], [3.35, 0]],
    eL: [[0, 8], [1.4, 50], [1.55, 4], [2.1, 8]], eR: [[0, 8], [1.4, 50], [1.55, 4], [2.1, 8]], frontR: [[0, 0], [2.22, 0], [2.24, 1], [3.24, 1], [3.26, 0]] } },
  giggle: { name: 'Giggle', dur: 1.8, t: { squash: [[0, 0], [.15, -.06], [.3, .03], [.45, -.06], [.6, .03], [.75, -.06], [.9, .03], [1.05, -.05], [1.2, .02], [1.5, 0]],
    hr: [[0, 0], [.2, 7], [.5, -6], [.8, 7], [1.1, -5], [1.5, 0]], happy: [[0, 0], [.05, 1], [1.4, 1], [1.42, 0]], mOpen: [[0, 0], [.15, .8], [1.2, .7], [1.6, 0]],
    aL: [[0, 16], [.25, 30], [1.3, 30], [1.7, 16]], eL: [[0, 8], [.25, -95], [1.3, -95], [1.7, 8]], aR: [[0, 16], [.25, 30], [1.3, 30], [1.7, 16]], eR: [[0, 8], [.25, -95], [1.3, -95], [1.7, 8]], blush: [[0, .5], [.3, 1], [1.3, 1], [1.8, .5]] } },
  dance: { name: 'Dance', dur: 3.2, t: { x: [[0, 0], [.4, -13], [.8, 13], [1.2, -13], [1.6, 13], [2, -13], [2.4, 13], [2.8, 0], [3.2, 0]], rot: [[0, 0], [.4, 7], [.8, -7], [1.2, 7], [1.6, -7], [2, 7], [2.4, -7], [2.9, 0]],
    hr: [[0, 0], [.4, -9], [.8, 9], [1.2, -9], [1.6, 9], [2, -9], [2.4, 9], [2.9, 0]], squash: [[0, 0], [.2, -.07], [.4, .03], [.6, -.07], [.8, .03], [1, -.07], [1.2, .03], [1.4, -.07], [1.6, .03], [1.8, -.07], [2, .03], [2.2, -.07], [2.4, .03], [2.8, 0]],
    aL: [[0, 16], [.4, 98], [.8, 40], [1.2, 98], [1.6, 40], [2, 98], [2.4, 40], [2.9, 16]], aR: [[0, 16], [.4, 40], [.8, 98], [1.2, 40], [1.6, 98], [2, 40], [2.4, 98], [2.9, 16]], eL: [[0, 8], [.4, 50], [2.4, 50], [2.9, 8]], eR: [[0, 8], [.4, 50], [2.4, 50], [2.9, 8]],
    lR: [[0, 0], [.4, 14], [.8, 0], [1.2, 14], [1.6, 0], [2, 14], [2.4, 0]], lL: [[0, 0], [.4, 0], [.8, 14], [1.2, 0], [1.6, 14], [2, 0], [2.4, 14], [2.8, 0]], mOpen: [[0, 0], [.3, .5], [2.5, .5], [2.9, 0]], turn: [[0, 0], [.4, -.5], [.8, .5], [1.2, -.5], [1.6, .5], [2, -.5], [2.4, .5], [2.9, 0]] } },
  oops: { name: 'Oops', dur: 2.4, t: { hr: [[0, 0], [.35, 9], [.7, -8], [1.05, 8], [1.4, -4], [1.8, 0]], turn: [[0, 0], [.35, -.6], [.7, .6], [1.05, -.6], [1.4, .3], [1.8, 0]], smile: [[0, .8], [.2, -.7], [1.6, -.7], [2.1, .8]], mWide: [[0, 1], [.2, .6], [1.6, .6], [2.1, 1]],
    tilt: [[0, 0], [.2, 1.1], [1.6, 1.1], [2.1, 0]], brow: [[0, 0], [.2, .7], [1.6, .7], [2.1, 0]], aL: [[0, 16], [.3, 48], [1.6, 48], [2.1, 16]], eL: [[0, 8], [.3, 62], [1.6, 62], [2.1, 8]], aR: [[0, 16], [.3, 48], [1.6, 48], [2.1, 16]], eR: [[0, 8], [.3, 62], [1.6, 62], [2.1, 8]], squash: [[0, 0], [.3, -.04], [1.6, -.04], [2.1, 0]] } },
};

function sample(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const a = keys[i - 1], b = keys[i]; let u = (t - a[0]) / (b[0] - a[0] || 1);
    u = b[2] === 'snap' ? u * u * u : u * u * (3 - 2 * u);
    return lerp(a[1], b[1], u);
  }
  return keys[keys.length - 1][1];
}

/* ---------- pen: the only place that knows how a style paints ---------- */
let grain, hatch;
function textures(ctx) {
  if (grain) return;
  const make = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; f(g, r, n); return ctx.createPattern(c, 'repeat'); };
  grain = make(96, (g, r, n) => { for (let i = 0; i < 1500; i++) { g.fillStyle = r() > .5 ? 'rgba(255,255,255,.10)' : 'rgba(60,20,30,.05)'; g.fillRect(r() * n, r() * n, 1 + r() * 2, 1 + r()); } });
  hatch = make(64, (g, r, n) => { g.lineWidth = 1.1; for (let i = 0; i < 70; i++) { const x = r() * n, y = r() * n, l = 8 + r() * 12; g.strokeStyle = r() > .45 ? 'rgba(255,255,255,.22)' : 'rgba(90,40,40,.10)';
    for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + l, y + oy - l * .8); g.stroke(); } } });
}
class Pen {
  constructor(ctx, id, sil) { this.c = ctx; this.id = id; this.s = STYLES[id]; this.sil = sil; textures(ctx); ctx.lineCap = ctx.lineJoin = 'round'; }
  /* o.g = [cx, cy, r] rough centre and size for shading; o.flat = small detail, no outline or shading */
  fill(p, col, o = {}) {
    const c = this.c, s = this.s, g = o.g;
    if (this.sil) { if (o.flat) return; c.strokeStyle = c.fillStyle = this.sil; c.lineWidth = 19; c.stroke(p); c.fill(p); return; }
    if (o.flat) { c.fillStyle = col; c.fill(p); return; }
    if (this.id === 'sticker') {
      c.strokeStyle = s.ink; c.lineWidth = o.thin ? 5 : 7.5; c.stroke(p);
      if (g) { c.save(); c.clip(p); c.fillStyle = mix(col, s.deep, .24); c.fill(p); const d = clamp(g[2] * .13, 2.5, 11); c.translate(-d * .8, -d); c.fillStyle = col; c.fill(p); c.restore(); }
      else { c.fillStyle = col; c.fill(p); }
    } else if (this.id === 'paper') {
      c.save(); c.translate(2.2, 5); c.fillStyle = 'rgba(50,20,40,.13)'; c.fill(p); c.translate(-.8, -2); c.fillStyle = 'rgba(50,20,40,.16)'; c.fill(p); c.restore();
      c.fillStyle = mix(col, '#ffffff', .38); c.fill(p); c.save(); c.clip(p); c.translate(.9, 1.5); c.fillStyle = col; c.fill(p); c.restore(); if (!o.skin) { c.fillStyle = grain; c.fill(p); }
    } else if (this.id === 'story') {
      const l = mix(col, s.ink, .62); c.strokeStyle = l; c.lineWidth = o.thin ? 2.6 : 3.6; c.stroke(p); c.save(); c.translate(1.2, -1.1); c.globalAlpha *= .45; c.stroke(p); c.restore();
      let f = col; if (g) { f = c.createLinearGradient(g[0] - g[2] * .5, g[1] - g[2], g[0] + g[2] * .5, g[1] + g[2]); f.addColorStop(0, mix(col, '#fff6e0', .28)); f.addColorStop(.55, col); f.addColorStop(1, mix(col, s.deep, .2)); }
      c.fillStyle = f; c.fill(p); if (!o.skin) { c.fillStyle = hatch; c.fill(p); }
    } else {
      let f = col; if (g) { f = c.createRadialGradient(g[0] - g[2] * .38, g[1] - g[2] * .48, g[2] * .05, g[0] - g[2] * .1, g[1] - g[2] * .12, g[2] * 1.28); f.addColorStop(0, mix(col, '#ffffff', .36)); f.addColorStop(.42, col); f.addColorStop(.8, mix(col, s.deep, .2)); f.addColorStop(1, mix(col, s.deep, .38)); }
      c.fillStyle = f; c.fill(p);
    }
  }
  /* thick rounded line: arms, legs, straps */
  limb(p, w, col, o = {}) {
    const c = this.c, s = this.s; const st = (k, lw) => { c.strokeStyle = k; c.lineWidth = lw; c.stroke(p); };
    if (this.sil) { if (!o.flat) st(this.sil, w + 19); return; }
    if (o.flat) { st(col, w); return; }
    if (this.id === 'sticker') { st(s.ink, w + 7.5); st(mix(col, s.deep, .24), w); c.save(); c.translate(-w * .09, -w * .06); st(col, w * .8); c.restore(); }
    else if (this.id === 'paper') { c.save(); c.translate(2, 4); st('rgba(50,20,40,.2)', w); c.restore(); st(col, w); if (!o.skin) st(grain, w); }
    else if (this.id === 'story') { st(mix(col, s.ink, .62), w + 3.6); st(col, w); if (!o.skin) st(hatch, w); }
    else { st(mix(col, s.deep, .32), w); c.save(); for (const [k, q] of [[.1, .84], [.05, .64], [-.1, .44], [-.22, .22]]) { c.translate(-w * .045, -w * .03); st(k >= 0 ? mix(col, s.deep, k * 1.6) : mix(col, '#ffffff', -k), w * q); } c.restore(); }
  }
  line(p, w, col) { if (this.sil) return; const c = this.c; c.strokeStyle = col; c.lineWidth = w; c.stroke(p); }
}
const oval = (x, y, rx, ry = rx, r = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, r, 0, 7); return p; };
const P = d => new Path2D(d);
/* scale a path written in head units (1 = half head width / height) */
const S = (W, H, str) => { let i = 0; return new Path2D(str.replace(/-?\d*\.?\d+/g, n => ((i++ % 2) ? n * H : n * W).toFixed(2))); };

/* ---------- hair ---------- */
function pigtail(pen, k, W, H, d) {
  pen.fill(S(W, H, d > 0 ? 'M 0 -.12 C .35 -.4 .85 -.2 .8 .35 C .78 .75 .55 1 .38 1.12 C .36 .8 .1 .7 .04 .3 Z' : 'M 0 -.12 C -.35 -.4 -.85 -.2 -.8 .35 C -.78 .75 -.55 1 -.38 1.12 C -.36 .8 -.1 .7 -.04 .3 Z'), k.hair, { g: [d * W * .4, H * .3, W * .55] });
  pen.fill(oval(d * W * .05, 0, W * .13), k.top, { thin: 1 });
}
function topknot(pen, k, W, H) {
  pen.fill(oval(0, -H * .28, W * .4, H * .38), k.hair, { g: [0, -H * .28, W * .42] });
  if (!pen.sil) pen.line(S(W, H, 'M -.2 -.3 C -.1 -.52 .2 -.48 .2 -.26 C .18 -.1 -.04 -.12 -.02 -.26'), W * .035, mix(k.hair, pen.s.deep, .22));
  pen.fill(oval(0, H * .02, W * .24, H * .09), k.top, { thin: 1 });
}
function hairBack(pen, k, W, H, q) {
  const h = k.hair, c = pen.c, g = [0, 0, W * 1.15], dk = mix(h, pen.s.deep, .22), sw = q.swing, up = q.lift;
  if (k.hairStyle === 'bob') { const a = sw * .012; pen.fill(S(W, H, `M 0 -1.16 C .8 -1.16 1.2 -.6 1.2 0 C 1.22 .4 ${1.3 + a} .7 ${1.12 + a} ${.88 - up} C .7 1.02 -.7 1.02 ${-1.12 + a} ${.88 - up} C ${-1.3 + a} .7 -1.22 .4 -1.2 0 C -1.2 -.6 -.8 -1.16 0 -1.16 Z`), dk, { g }); }
  if (k.hairStyle === 'long') { const a = sw * .02; pen.fill(S(W, H, `M 0 -1.16 C .8 -1.16 1.18 -.6 1.18 0 C 1.2 .7 ${1.42 + a} 1.1 ${1.12 + a} ${1.78 - up} C ${.7 + a} 1.98 ${-.7 + a} 1.98 ${-1.12 + a} ${1.78 - up} C ${-1.42 + a} 1.1 -1.2 .7 -1.18 0 C -1.18 -.6 -.8 -1.16 0 -1.16 Z`), dk, { g: [0, H * .5, W * 1.4] }); }
  if (k.hairStyle === 'curly') { const p = new Path2D(); for (let i = 0; i < 13; i++) { const a = (-205 + i * 230 / 12) * RAD, r = W * .33; p.moveTo(Math.cos(a) * W * 1.02 + r + sw * .2, Math.sin(a) * H * .98 - H * .08); p.arc(Math.cos(a) * W * 1.02 + sw * .2, Math.sin(a) * H * .98 - H * .08 - up * 6, r, 0, 7); } pen.fill(p, dk, { g: [0, -H * .2, W * 1.4] }); }
  if (k.hairStyle === 'pigtails') for (const d of [-1, 1]) { c.save(); c.translate(d * W * .98, -H * .42); c.rotate((sw * .9 - d * up * 40) * RAD); pigtail(pen, k, W, H, d); c.restore(); }
  if (k.hairStyle === 'bun') { c.save(); c.translate(0, -H * 1.02 - up * 8); c.rotate(sw * .5 * RAD); topknot(pen, k, W, H); c.restore(); }
}
function hairFront(pen, k, W, H, q) {
  const c = pen.c, h = k.hair, g = [0, -H * .55, W * 1.05], hi = mix(h, '#ffffff', pen.id === 'clay' ? .4 : .24), dk = mix(h, pen.s.deep, .3), t = q.turn * .1, sw = q.swing * .006;
  const outer = 'M -1.05 .06 C -1.16 -.72 -.66 -1.2 0 -1.2 C .66 -1.2 1.16 -.72 1.05 .06 ';
  const strand = (d, col = dk, w = .03) => pen.line(S(W, H, d), W * w, col);
  const f = { tousled: () => { pen.fill(S(W, H, `M -1.05 .06 C -1.18 -.6 -.86 -1.06 -.4 -1.14 C -.36 -1.3 ${-.2 + sw} -1.42 ${-.02 + sw} -1.42 C -.08 -1.32 -.06 -1.26 .02 -1.22 C .12 -1.36 ${.34 + sw} -1.4 ${.5 + sw} -1.32 C .4 -1.26 .4 -1.2 .44 -1.12 C .9 -.98 1.16 -.56 1.05 .06 C 1.0 -.14 .94 -.26 .85 -.38 C ${.72 + t} -.3 ${.6 + t} -.3 ${.5 + t} -.52 C ${.38 + t} -.3 ${.16 + t} -.26 ${.06 + t} -.52 C ${-.06 + t} -.28 ${-.34 + t} -.24 ${-.44 + t} -.5 C ${-.54 + t} -.3 -.7 -.24 -.84 -.32 C -.94 -.2 -1.0 -.1 -1.05 .06 Z`), h, { g }); strand(`M -.42 -.98 C -.62 -.88 -.74 -.74 -.8 -.56`, hi, .05); strand(`M .1 -1 C .08 -.88 .08 -.78 .1 -.68`); strand(`M .5 -.92 C .56 -.82 .6 -.76 .6 -.66`); },
    sidepart: () => { pen.fill(S(W, H, outer + `C .98 -.2 .92 -.36 .8 -.5 C ${.5 + t} -.42 ${-.1 + t} -.5 ${-.42 + t} -.86 C ${-.5 + t} -.6 -.7 -.42 -.88 -.34 C -.96 -.2 -1.02 -.08 -1.05 .06 Z`), h, { g }); strand(`M -.4 -.86 C -.3 -1 -.16 -1.08 0 -1.1`); strand('M -.1 -.84 C .2 -.66 .5 -.6 .72 -.62', hi, .05); strand('M .1 -.98 C .4 -.84 .6 -.8 .82 -.76'); },
    bob: () => { pen.fill(S(W, H, `M -1.14 .5 C -1.2 -.1 -1.2 -1.2 0 -1.2 C 1.2 -1.2 1.2 -.1 1.14 .5 C 1.06 .6 .94 .56 .9 .42 C .96 .1 .94 -.12 .86 -.3 C ${.5 + t} -.22 ${-.5 + t} -.22 -.86 -.3 C -.94 -.12 -.96 .1 -.9 .42 C -.94 .56 -1.06 .6 -1.14 .5 Z`), h, { g }); strand(`M ${-.3 + t} -.44 C -.32 -.36 -.32 -.32 -.3 -.28`); strand(`M ${.12 + t} -.46 C .12 -.36 .12 -.32 .14 -.28`); strand('M -.74 -.66 C -.4 -.86 .2 -.9 .6 -.78', hi, .07); },
    long: () => { pen.fill(S(W, H, `M -1.12 .62 C -1.2 -.1 -1.2 -1.2 0 -1.2 C 1.2 -1.2 1.2 -.1 1.12 .62 C 1.02 .5 .96 .1 .88 -.14 C ${.7 + t} -.4 ${.34 + t} -.6 ${.2 + t} -.92 C ${.02 + t} -.5 ${-.5 + t} -.3 -.84 -.2 C -.94 .1 -1.02 .5 -1.12 .62 Z`), h, { g }); strand('M .2 -.92 C .2 -1.02 .16 -1.1 .1 -1.16'); strand('M .02 -.9 C -.2 -.66 -.5 -.54 -.76 -.48', hi, .05); strand('M .4 -.88 C .56 -.66 .74 -.54 .9 -.4'); },
    curly: () => { const p = new Path2D(); for (const [x, y, r] of [[-.86, -.5, .27], [-.6, -.72, .3], [-.28, -.8, .3], [.06, -.84, .31], [.4, -.78, .3], [.68, -.66, .28], [.9, -.44, .25], [-.5, -.98, .28], [0, -1.06, .3], [.5, -.98, .28]]) { p.moveTo((x + t + r) * W, y * H); p.arc((x + t * .8 + sw) * W, y * H - q.lift * 5, r * W, 0, 7); } pen.fill(p, h, { g }); for (const [x, y] of [[-.6, -.72], [-.1, -.92], [.36, -.8], [.72, -.62], [-.42, -1.04], [.3, -1.06]]) strand(`M ${x - .1} ${y} C ${x - .1} ${y - .16} ${x + .12} ${y - .16} ${x + .12} ${y} C ${x + .1} ${y + .1} ${x - .02} ${y + .08} ${x} ${y - .02}`, x < 0 ? hi : dk, .035); },
    pigtails: () => { pen.fill(S(W, H, outer + `C .98 -.24 .84 -.5 ${.6 + t} -.62 C ${.36 + t} -.74 ${.14 + t} -.86 ${.02 + t} -1 C ${-.1 + t} -.86 ${-.34 + t} -.74 ${-.6 + t} -.62 C -.84 -.5 -.98 -.24 -1.05 .06 Z`), h, { g }); strand(`M ${.02 + t} -1 C .02 -1.08 0 -1.14 0 -1.19`, mix(k.skin, h, .4)); strand('M -.3 -.98 C -.56 -.84 -.76 -.66 -.88 -.46', hi, .05); strand('M .3 -.98 C .56 -.84 .76 -.66 .88 -.46'); },
    bun: () => { pen.fill(S(W, H, outer + `C .98 -.3 .7 -.66 ${.3 + t} -.7 C ${.1 + t} -.72 ${-.1 + t} -.72 ${-.3 + t} -.7 C -.7 -.66 -.98 -.3 -1.05 .06 Z`), h, { g }); strand('M -.7 -.62 C -.56 -.86 -.34 -1.02 -.14 -1.12', hi, .05); strand('M .7 -.62 C .56 -.86 .34 -1.02 .14 -1.12'); strand('M 0 -.76 C 0 -.9 0 -1 0 -1.1'); },
    wisps: () => { pen.fill(S(W, H, `M -1.0 -.16 C -1.06 -.76 -.62 -1.12 0 -1.12 C .62 -1.12 1.06 -.76 1.0 -.16 C .9 -.5 ${.6 + t} -.7 ${.24 + t} -.7 C ${.2 + t} -.6 ${.04 + t} -.52 ${-.1 + t} -.54 C ${-.04 + t} -.6 ${-.04 + t} -.68 ${-.1 + t} -.72 C -.6 -.68 -.9 -.5 -1.0 -.16 Z`), mix(h, k.skin, .12), { g }); strand(`M 0 -1.1 C ${-.04 + sw} -1.3 ${.16 + sw} -1.42 ${.26 + sw} -1.28`, h, .06); strand(`M -.12 -1.1 C ${-.2 + sw} -1.24 ${-.14 + sw} -1.34 ${-.04 + sw} -1.36`, h, .05); } };
  f[k.hairStyle]();
  if (pen.id === 'clay' && !pen.sil && k.hairStyle !== 'curly') { c.save(); c.globalAlpha = .28; pen.fill(oval(-W * .42, -H * .92, W * .26, H * .08, -.5), '#ffffff', { flat: 1 }); c.restore(); }
}

/* ---------- face ---------- */
function face(pen, k, W, H, q) {
  const c = pen.c, s = pen.s, id = pen.id, ox = q.turn * W * .2, oy = q.nod * H * .13, ink = s.ink, skD = mix(k.skin, s.deep, .3);
  c.save(); c.translate(ox, oy);
  const dx = W * .43 * k.eyeGap, ey = H * .1;
  const blush = mix(k.skin, '#ff4a5e', .5);
  for (const d of [-1, 1]) {
    c.save(); c.translate(d * W * .62, H * .43);
    if (id === 'clay' || id === 'story') { const g = c.createRadialGradient(0, 0, 0, 0, 0, W * .27); g.addColorStop(0, alpha(blush, .35 + q.blush * .5)); g.addColorStop(1, alpha(blush, 0)); c.fillStyle = g; c.fillRect(-W * .3, -W * .3, W * .6, W * .6); }
    else { c.globalAlpha = .3 + q.blush * .5; c.fillStyle = blush; c.fill(oval(0, 0, W * .17, H * .115)); }
    c.restore();
    if (k.freckles) for (const [fx, fy] of [[-.1, -.03], [.02, -.09], [.11, 0], [0, .05]]) { c.fillStyle = alpha(mix(k.skin, '#a04a20', .62), .85); c.fill(oval(d * W * .47 + fx * W, H * .37 + fy * H, W * .021)); }
  }
  // eyes
  const z = k.eyeSize, lw = W * (id === 'story' ? .045 : .055);
  for (const d of [-1, 1]) {
    c.save(); c.translate(d * dx, ey);
    const o = clamp(q.open, 0, 1.15), lk = [q.lookX, q.lookY];
    if (q.squeeze > .5) { pen.line(S(W, H, d < 0 ? 'M -.15 -.13 L .13 0 L -.15 .13' : 'M .15 -.13 L -.13 0 L .15 .13'), lw * 1.15, ink); }
    else if (q.happy > .5) pen.line(S(W, H, 'M -.16 .07 C -.1 -.13 .1 -.13 .16 .07'), lw * 1.15, ink);
    else if (o < .5) pen.line(S(W, H, 'M -.16 0 C -.08 .08 .08 .08 .16 0'), lw, ink);
    else if (id === 'dot' || s.eye === 'dot') { c.save(); c.scale(1, o); c.fillStyle = ink; c.fill(oval(lk[0] * W * .05, lk[1] * H * .04, W * .1 * z, H * .125 * z)); c.fillStyle = mix(k.eye, '#ffffff', .15); c.fill(oval(lk[0] * W * .05, lk[1] * H * .04 + H * .035, W * .062 * z, H * .065 * z)); c.fillStyle = '#fff'; c.fill(oval(lk[0] * W * .05 - W * .03, lk[1] * H * .04 - H * .055, W * .03)); c.restore(); }
    else if (s.eye === 'soft') { c.save(); c.scale(1, o); const x = lk[0] * W * .05, y = lk[1] * H * .04; c.fillStyle = mix(ink, '#1c1016', .5); c.fill(oval(x, y, W * .125 * z, H * .155 * z)); c.fillStyle = mix(k.eye, '#ffffff', .12); c.fill(oval(x, y + H * .045, W * .09 * z, H * .09 * z)); c.fillStyle = '#fff'; c.fill(oval(x - W * .035, y - H * .06, W * .038)); c.restore();
      if (k.lashes) for (const a of [.5, .85]) pen.line(P(`M ${d * W * .1 * z} ${-H * .11 * o * z} l ${d * W * .07 * a} ${-H * .07 * (1.3 - a)}`), W * .026, ink); }
    else { const big = s.eye === 'big', rx = W * (big ? .185 : .19) * z, ry = H * (big ? .235 : .235) * z; c.save(); c.scale(1, o);
      const e = oval(0, 0, rx, ry); c.fillStyle = '#fff'; if (big) { c.strokeStyle = ink; c.lineWidth = 5; c.stroke(e); } else { c.fillStyle = mix(k.skin, s.deep, .32); c.fill(oval(0, -H * .012, rx * 1.09, ry * 1.07)); c.fillStyle = '#fff'; } c.fill(e); c.save(); c.clip(e);
      const x = lk[0] * rx * .36 - d * rx * .08, y = lk[1] * ry * .3 + ry * .06, ir = rx * .9; c.fillStyle = mix(k.eye, '#1a1020', .35); c.fill(oval(x, y, ir, ir * 1.08)); c.fillStyle = k.eye; c.fill(oval(x, y + ir * .1, ir * .86, ir * .92)); if (!big) { c.fillStyle = mix(k.eye, '#ffffff', .4); c.fill(oval(x, y + ir * .52, ir * .56, ir * .34)); }
      c.fillStyle = '#1a1020'; c.fill(oval(x, y, ir * .52, ir * .56)); c.fillStyle = 'rgba(40,20,50,.18)'; c.fillRect(-rx, -ry, rx * 2, ry * .42); c.fillStyle = '#fff'; c.fill(oval(x - ir * .34, y - ir * .42, ir * .27)); c.fill(oval(x + ir * .36, y + ir * .4, ir * .12)); c.restore(); c.restore();
      const yy = -ry * o; pen.line(P(`M ${-rx * .98} ${yy * .38} Q 0 ${yy * 1.52} ${rx * .98} ${yy * .38}`), W * .055, ink); if (k.lashes) pen.line(P(`M ${d * rx * .95} ${yy * .42} l ${d * W * .07} ${-H * .05}`), W * .045, ink); }
    // brows
    c.translate(d * W * .015, -H * (s.eye === 'dot' ? .26 : s.eye === 'soft' ? .31 : .37) - q.brow * H * .075); c.rotate(d * (4 + q.tilt * 17) * RAD);
    pen.line(S(W, H, 'M -.14 .02 C -.06 -.045 .08 -.045 .15 .02'), W * .058 * k.brows, mix(k.hair, ink, .25)); c.restore();
  }
  // nose
  const n = W * .085 * k.nose * q.nose; c.save(); c.translate(q.turn * W * .06, H * .34);
  if (id === 'clay') { const g = c.createRadialGradient(-n * .4, -n * .5, 0, 0, 0, n * 1.5); g.addColorStop(0, mix(k.skin, '#ffffff', .45)); g.addColorStop(.6, mix(k.skin, '#ff6a6a', .22)); g.addColorStop(1, mix(k.skin, s.deep, .3)); c.fillStyle = g; c.fill(oval(0, 0, n * 1.35, n * 1.08)); }
  else if (id === 'paper') pen.fill(oval(0, 0, n * 1.1, n * .9), mix(k.skin, '#ff5a4a', .32), { flat: 1 });
  else pen.line(P(`M ${-n} ${-n * .1} Q 0 ${n * 1.25} ${n} ${-n * .1}`), W * .045, id === 'sticker' ? mix(skD, ink, .45) : skD);
  c.restore();
  // mouth
  c.save(); c.translate(q.turn * W * .03, H * .57); const mw = W * .28 * q.mWide, up = -q.smile * H * .065, bow = q.smile * H * .13, op = q.mOpen * H * .42;
  if (q.mOpen < .06) pen.line(P(`M ${-mw} ${up} Q 0 ${bow * 1.5} ${mw} ${up}`), W * .052, id === 'sticker' ? ink : mix(ink, '#a0304a', .35));
  else { const m = P(`M ${-mw} ${up} Q 0 ${bow * .7} ${mw} ${up} C ${mw * 1.02} ${up + op} ${-mw * 1.02} ${up + op} ${-mw} ${up} Z`); if (id === 'sticker') { c.strokeStyle = ink; c.lineWidth = 5.5; c.stroke(m); }
    c.fillStyle = '#7d1f36'; c.fill(m); c.save(); c.clip(m); c.fillStyle = '#ff7f8c'; c.fill(oval(0, up + op * .82, mw * .66, op * .34)); if (q.smile > .3) { c.fillStyle = '#fff'; c.fill(P(`M ${-mw} ${up - 3} Q 0 ${bow * .7 - 3} ${mw} ${up - 3} L ${mw * .8} ${up + H * .045} Q 0 ${bow * .7 + H * .07} ${-mw * .8} ${up + H * .045} Z`)); } c.restore(); }
  c.restore();
  if (k.glasses) { const r = W * .3; for (const d of [-1, 1]) { const e = oval(d * dx, ey, r, r * .95); c.fillStyle = 'rgba(255,255,255,.07)'; c.fill(e); pen.line(e, W * .055, '#e2453c'); } pen.line(P(`M ${-dx + r} ${ey - 2} Q 0 ${ey - H * .08} ${dx - r} ${ey - 2}`), W * .055, '#e2453c'); }
  c.restore();
}

/* ---------- whole character ---------- */
const wears = (k, outfit) => { const doc = outfit === 'doctor', hd = outfit === 'hair', wear = doc || hd ? 'tee' : k.wear; return { doc, hd, wear, top: doc ? '#7fd0dc' : k.top, legs: wear === 'dress' ? k.skin : k.bottom }; };
function legArt(pen, k, outfit, d, lift, cx) {
  const s = pen.s, hipY = -s.leg, { wear, legs } = wears(k, outfit);
  const hx = d * s.hip * .48, fx = d * s.hip * .56, fy = -8 - lift, p = P(`M ${hx + cx * .4} ${hipY - 6} Q ${hx + d * lift * .55} ${(hipY + fy) / 2} ${fx} ${fy - 4}`);
    pen.limb(p, s.legW, k.skin, { skin: 1 }); if (wear !== 'dress') pen.limb(P(`M ${hx + cx * .4} ${hipY - 6} L ${lerp(hx, fx, .42) + d * lift * .25} ${lerp(hipY, fy, .42)}`), s.legW * 1.14, legs);
    const w = s.legW; pen.fill(P(`M ${fx - w * .56} ${fy + 8} L ${fx - w * .56} ${fy - w * .12} Q ${fx - w * .5} ${fy - w * .42} ${fx} ${fy - w * .42} Q ${fx + w * .5} ${fy - w * .42} ${fx + w * .56} ${fy - w * .12} L ${fx + w * .56} ${fy + 8} Z`), k.shoes, { g: [fx, fy - 2, w * .6] });
    pen.fill(P(`M ${fx - w * .6} ${fy + 4} h ${w * 1.2} v 4 q 0 3 -4 3 h ${-w * 1.2 + 8} q -4 0 -4 -3 Z`), mix(k.shoes, '#ffffff', .7), { flat: 1 }); 
}
function torsoArt(pen, k, outfit) {
  const c = pen.c, s = pen.s, T = s.torso, hipY = -s.leg, neckY = hipY - T, coat = '#fbfdff', { doc, hd, wear, top, legs } = wears(k, outfit);
  const sh = s.shoulder, hp = s.hip, g = [0, neckY + T * .5, T * .62];
  const body = (a, b, y0, y1, f = 0) => P(`M ${-a} ${y0 + 10} Q ${-a} ${y0} ${-a * .5} ${y0 - 1} L ${a * .5} ${y0 - 1} Q ${a} ${y0} ${a} ${y0 + 10} C ${a + 2} ${lerp(y0, y1, .5)} ${b} ${lerp(y0, y1, .6)} ${b} ${y1 - 8} Q ${b} ${y1 + f} ${b * .6} ${y1 + 2 + f} Q 0 ${y1 + 6 + f} ${-b * .6} ${y1 + 2 + f} Q ${-b} ${y1 + f} ${-b} ${y1 - 8} C ${-b} ${lerp(y0, y1, .6)} ${-a - 2} ${lerp(y0, y1, .5)} ${-a} ${y0 + 10} Z`);
  if (wear === 'dress') { pen.fill(body(sh, hp * 1.28, neckY, hipY + s.leg * .3, 2), top, { g: [0, neckY + T * .6, T * .8] }); const wy = lerp(neckY, hipY, .98); if (!pen.sil) for (const x of [-.72, -.24, .24, .72]) pen.fill(oval(x * hp, wy + 2 - Math.abs(x) * 3, 4.6), '#fff', { flat: 1 }); pen.fill(P(`M ${-sh * .55} ${neckY} Q 0 ${neckY + 22} ${sh * .55} ${neckY} Q 0 ${neckY + 6} ${-sh * .55} ${neckY} Z`), '#fff', { flat: 1 }); }
  else { pen.fill(body(hp * .9, hp, hipY - 22, hipY + 4), legs, { g: [0, hipY - 8, hp] }); pen.fill(body(sh, hp * .98, neckY, hipY - 8), top, { g });
    if (wear === 'tee' && !doc && !hd && !pen.sil) { const y = neckY + T * .5; for (const j of [0, 1]) pen.fill(P(`M ${-sh * .97} ${y + j * 17} Q 0 ${y + 6 + j * 17} ${sh * .97} ${y + j * 17} l 1 8 Q 0 ${y + 14 + j * 17} ${-sh * .97 - 1} ${y + 8 + j * 17} Z`), mix(top, '#ffffff', .72), { flat: 1 }); }
    if (wear === 'dungarees') { const y = neckY + T * .42; for (const d of [-1, 1]) pen.limb(P(`M ${d * sh * .62} ${neckY + 3} L ${d * sh * .5} ${y + 8}`), 8, k.bottom, { flat: pen.id === 'sticker' ? 0 : 1 }); pen.fill(P(`M ${-sh * .66} ${y} H ${sh * .66} L ${hp * .98} ${hipY - 14} Q ${hp} ${hipY + 4} ${hp * .5} ${hipY + 6} H ${-hp * .5} Q ${-hp} ${hipY + 4} ${-hp * .98} ${hipY - 14} Z`), k.bottom, { g: [0, hipY - T * .3, hp] });
      for (const d of [-1, 1]) pen.fill(oval(d * sh * .48, y + 7, 4.4), '#ffd34d', { flat: 1 }); pen.line(P(`M ${-sh * .34} ${y + 17} H ${sh * .34} v 9 q 0 7 -7 7 H ${-sh * .34 + 7} q -7 0 -7 -7 Z`), 2.4, mix(k.bottom, '#ffffff', .5)); } }
  if (doc) { for (const d of [-1, 1]) pen.fill(P(`M ${d * sh * .35} ${neckY - 1} Q ${d * (sh + 3)} ${neckY} ${d * (sh + 3)} ${neckY + 12} L ${d * hp * 1.12} ${hipY + 14} Q ${d * hp * .7} ${hipY + 20} ${d * 7} ${hipY + 18} L ${d * 5} ${neckY + T * .5} Z`), coat, { g: [d * sh * .5, neckY + T * .5, T * .55] });
    if (!pen.sil) { pen.line(P(`M ${-sh * .5} ${neckY + 2} C ${-sh * .6} ${neckY + T * .4} ${-sh * .1} ${neckY + T * .42} ${-sh * .02} ${neckY + T * .44} M ${sh * .5} ${neckY + 2} C ${sh * .6} ${neckY + T * .4} ${sh * .1} ${neckY + T * .42} ${sh * -.02} ${neckY + T * .44} V ${neckY + T * .66}`), 4.4, '#44506b'); pen.fill(oval(-sh * .02, neckY + T * .72, 7.5), '#c9d2e0', { thin: 1 }); pen.fill(P(`M ${hp * .42} ${hipY - 10} h 14 v -5 h 5 v 5 h 0 Z`), '#e8483f', { flat: 1 }); pen.fill(P(`M ${hp * .48} ${hipY - 6} h 6 v -6 h 6 v 6 h 6 v 6 h -6 v 6 h -6 v -6 h -6 Z`), '#e8483f', { flat: 1 }); } }
  if (hd) { const ap = '#7a4fc4', y = neckY + T * .32; for (const d of [-1, 1]) pen.limb(P(`M ${d * sh * .5} ${neckY + 2} L ${d * sh * .5} ${y + 6}`), 6, ap, { flat: 1 }); pen.fill(P(`M ${-sh * .6} ${y} H ${sh * .6} Q ${sh * .7} ${neckY + T * .55} ${hp * 1.03} ${neckY + T * .62} L ${hp * 1.05} ${hipY + 10} Q 0 ${hipY + 20} ${-hp * 1.05} ${hipY + 10} L ${-hp * 1.03} ${neckY + T * .62} Q ${-sh * .7} ${neckY + T * .55} ${-sh * .6} ${y} Z`), ap, { g: [0, hipY - 20, hp * 1.1] });
    if (!pen.sil) { const y2 = hipY - 16; pen.line(P(`M -13 ${y2 + 2} V ${y2 - 20}`), 5, '#ffd34d'); for (let i = 0; i < 4; i++) pen.line(P(`M -13 ${y2 - 19 + i * 5} h 7`), 2.2, '#ffd34d'); pen.line(P(`M 7 ${y2} L 13 ${y2 - 12} M 15 ${y2} L 9 ${y2 - 12}`), 3, '#dfe6f0'); for (const x of [6, 16]) pen.line(oval(x, y2 - 16, 4), 3, '#e8483f'); pen.fill(P(`M -22 ${y2} H 22 V ${y2 + 14} Q 22 ${y2 + 20} 15 ${y2 + 20} H -15 Q -22 ${y2 + 20} -22 ${y2 + 14} Z`), mix(ap, '#ffffff', .22), { flat: 1 }); } }
}
/* shoulder, elbow and hand of one arm, in body units */
function armJoints(s, k, q, d) {
  const W = s.headW * k.faceW, H = s.headH, sh = s.shoulder, ny = -s.leg - s.torso;
  const a = (d < 0 ? q.aL : q.aR) * RAD, e = a + (d < 0 ? q.eL : q.eR) * RAD, up = 1 + s.reach * clamp(((d < 0 ? q.aL : q.aR) - 55) / 45, 0, 1), l1 = s.arm[0] * up, l2 = s.arm[1] * up, x0 = d * (sh - s.limb * .22), y0 = ny + s.limb * .62; let x1 = x0 + d * Math.sin(a) * l1, y1 = y0 + Math.cos(a) * l1, x2 = x1 + d * Math.sin(e) * l2, y2 = y1 + Math.cos(e) * l2;
    if (d > 0 && q.wipe) { const u = q.wipe, hxT = W * .1, hyT = ny + H * .1 - H * .96 + H * (.44 + q.nod * .13) + q.hy; x2 = lerp(x2, hxT, u); y2 = lerp(y2, hyT, u); x1 = lerp(x1, x0 + s.limb * 1.5, u); y1 = lerp(y1, y0 - s.limb * .1, u); }
  return [x0, y0, x1, y1, x2, y2];
}
function armArt(pen, k, q, outfit, d) {
  const c = pen.c, s = pen.s, coat = '#fbfdff', { doc, top } = wears(k, outfit), [x0, y0, x1, y1, x2, y2] = armJoints(s, k, q, d);
    const path = (t = 1) => `M ${x0} ${y0} L ${lerp(x0, x1, .5)} ${lerp(y0, y1, .5)} Q ${x1} ${y1} ${lerp(x1, x2, .5 * t + (t < 1 ? .1 : 0))} ${lerp(y1, y2, .5 * t + (t < 1 ? .1 : 0))}` + (t < 1 ? '' : ` L ${x2} ${y2}`);
    const th = Math.atan2(y2 - y1, x2 - x1); const hx = x2 + Math.cos(th) * s.hand * .35, hy = y2 + Math.sin(th) * s.hand * .35, hand = new Path2D(); hand.arc(hx, hy, s.hand, 0, 7); const ta = th - d * 1.15, tx = hx + Math.cos(ta) * s.hand * .92, ty = hy + Math.sin(ta) * s.hand * .92; hand.moveTo(tx + s.hand * .42, ty); hand.arc(tx, ty, s.hand * .42, 0, 7);
    if (doc) { pen.fill(hand, k.skin, { g: [hx, hy, s.hand] }); pen.limb(P(path()), s.limb * 1.12, coat); }
    else { pen.limb(P(path()), s.limb * .94, k.skin, { skin: 1 }); pen.fill(hand, k.skin, pen.id === 'sticker' ? { g: [hx, hy, s.hand] } : { g: [hx, hy, s.hand * 1.1], skin: 1 }); if (pen.id === 'sticker' && !pen.sil) { c.strokeStyle = k.skin; c.lineWidth = s.limb * .8; c.stroke(P(`M ${lerp(x1, x2, .7)} ${lerp(y1, y2, .7)} L ${x2} ${y2}`)); }
      pen.limb(P(`M ${x0} ${y0} L ${lerp(x0, x1, .52)} ${lerp(y0, y1, .52)}`), s.limb * 1.2, top); } 
}
function headArt(pen, k, W, H, q) {
  const s = pen.s;
  const er = W * .17 * k.ears, earY = H * .14 - q.nod * H * .06; for (const d of [-1, 1]) { const x = d * W * .99 - q.turn * W * .07; pen.fill(oval(x, earY, er, er * 1.15), k.skin, { g: [x, earY, er], skin: 1 }); if (!pen.sil) pen.line(P(`M ${x + d * er * .35} ${earY - er * .4} Q ${x - d * er * .5} ${earY - er * .2} ${x + d * er * .1} ${earY + er * .5}`), W * .03, mix(k.skin, s.deep, .32)); }
  const ch = k.cheeks; pen.fill(S(W, H, `M 0 -1 C .62 -1 1 -.6 1 -.04 C 1 .26 ${.98 * ch} .42 ${.9 * ch} .6 C ${.76 * ch} .9 .4 1.02 0 1.02 C -.4 1.02 ${-.76 * ch} .9 ${-.9 * ch} .6 C ${-.98 * ch} .42 -1 .26 -1 -.04 C -1 -.6 -.62 -1 0 -1 Z`), k.skin, { g: [0, 0, W], skin: 1 });
}
function headband(pen, W, H, q) {
  const c = pen.c;
  c.save(); c.translate(q.turn * W * .1, 0); pen.limb(S(W, H, 'M -1 -.42 C -.5 -.72 .5 -.72 1 -.42'), 8, '#44506b', { flat: 1 }); pen.fill(oval(0, -H * .68, W * .2), '#dbe6f2', { g: [0, -H * .68, W * .2] }); pen.fill(oval(0, -H * .68, W * .06), '#44506b', { flat: 1 }); c.restore(); 
}
function figure(pen, k, q, outfit) {
  const c = pen.c, s = pen.s, W = s.headW * k.faceW, H = s.headH, T = s.torso;
  c.save(); c.translate(q.x, q.y); c.scale(1 - q.squash * .8, 1 + q.squash);
  const hipY = -s.leg, neckY = hipY - T, R = q.rot * RAD, cx = Math.sin(R) * -T * .4;
  const hipT = () => { c.translate(0, hipY); c.rotate(R); c.translate(0, -hipY); };
  const headAt = () => { hipT(); c.translate(0, neckY + H * .1 + q.hy); c.rotate(q.hr * RAD); c.translate(0, -H * .96); };
  c.save(); headAt(); hairBack(pen, k, W, H, q); c.restore();
  legArt(pen, k, outfit, -1, q.lL, cx); legArt(pen, k, outfit, 1, q.lR, cx); // legs stay planted while the body leans
  c.save(); hipT(); torsoArt(pen, k, outfit); if (!q.frontL) armArt(pen, k, q, outfit, -1); if (!q.frontR) armArt(pen, k, q, outfit, 1); c.restore();
  c.save(); headAt(); headArt(pen, k, W, H, q); if (!pen.sil) face(pen, k, W, H, q); hairFront(pen, k, W, H, q); if (outfit === 'doctor') headband(pen, W, H, q); c.restore();
  c.save(); hipT(); if (q.frontL) armArt(pen, k, q, outfit, -1); if (q.frontR) armArt(pen, k, q, outfit, 1); c.restore();
  c.restore();
}
function drawKid(ctx, styleId, kid, q, outfit) {
  const s = STYLES[styleId]; ctx.save(); ctx.scale(s.scale, s.scale);
  const k = 1 + q.y / 180; ctx.fillStyle = alpha(s.deep, .24); ctx.fill(oval(q.x + 4, 3, s.hip * 1.5 * k, 9 * k));
  if (styleId === 'sticker') figure(new Pen(ctx, styleId, '#ffffff'), kid, q, outfit);
  figure(new Pen(ctx, styleId), kid, q, outfit); ctx.restore();
}

/* ---------- motion: idle + one clip at a time + springy hair ---------- */
class Actor {
  constructor(kid, seed = 0) { this.kid = kid; this.t = seed * 1.7; this.blink = 1.5 + seed; this.anim = null; this.look = [0, 0]; this.lookTo = null; this.nextLook = 1 + seed; this.sv = this.s = this.lv = this.l = 0; this.q = { ...REST }; this.events = []; }
  play(name) { this.anim = name; this.at = 0; this.from = { ...this.q }; }
  step(dt) {
    this.t += dt; const t = this.t, q = { ...REST }; this.events = [];
    q.squash = Math.sin(t * 2.2) * .012; q.hr = Math.sin(t * 1.1) * 1.8; q.aL = 16 + Math.sin(t * 2.2) * 2.5; q.aR = 16 + Math.sin(t * 2.2 + .5) * 2.5; q.rot = Math.sin(t * .9) * .8;
    if ((this.nextLook -= dt) < 0) { this.nextLook = 1.4 + Math.random() * 2.4; this.idle = Math.random() < .4 ? [0, 0] : [Math.random() * 1.6 - .8, Math.random() - .5]; }
    const lk = this.lookTo || this.idle || [0, 0], f = 1 - Math.exp(-dt * 9); this.look = this.look.map((v, i) => lerp(v, lk[i], f)); q.lookX = this.look[0]; q.lookY = this.look[1]; q.turn = this.look[0] * .45; q.nod = this.look[1] * .3;
    if ((this.blink -= dt) < 0) this.blink = 2 + Math.random() * 3; if (this.blink < .16) q.open = Math.abs(this.blink - .08) / .08;
    if (this.anim) { const A = ANIMS[this.anim], p = this.at; this.at += dt; for (const n in A.t) { const v = sample(A.t[n], this.at), isF = ['open', 'happy', 'squeeze', 'frontL', 'frontR'].includes(n); const u = isF ? 1 : clamp(this.at / .12, 0, 1); q[n] = lerp(this.from[n], v + (['hr', 'turn', 'rot', 'squash', 'nod'].includes(n) ? q[n] - REST[n] : 0) * .4, u); } for (const [et, e] of A.ev || []) if (p < et && this.at >= et) this.events.push(e); if (this.at >= A.dur) this.anim = null; }
    const o = this.q, k = Math.max(dt, .001); this.sv += (-(q.hr - o.hr) - (q.rot - o.rot) - (q.x - o.x) * .8) * 9 + (-this.s * 130 - this.sv * 9) * k; this.s = clamp(this.s + this.sv * k, -26, 26); this.lv += ((q.y - o.y) * .1 + (q.hy - o.hy) * .06) * -1 * .9 + (-this.l * 150 - this.lv * 10) * k; this.l = clamp(this.l + this.lv * k, -.25, .4); q.swing = this.s; q.lift = this.l;
    this.q = q;
  }
}

/* Game apps can load this file as a plain script: const kid = new Actor(KIDS.pip); each frame kid.step(dt); drawKid(ctx, 'sticker', kid.kid, kid.q, 'doctor'); kid.play('cheer'). */

/* ======================================================================================
   Games adapter: same public interface as games/js/character.js. This file is self-contained.
   Built by build.sh from rig.js + adapter.js; edit those, not this file.

   Space: feet at (0,0), about 650 units tall at scale 1. Head space is FORMAT.md's: head centre
   (0,-478), 132 wide each side, whatever size the head is really drawn, so hats, paint and hair
   made for that head fit here and grow with it.
   ====================================================================================== */
const HEAD_Y = -478, HEAD_W = 132, HEAD_H = 122;
const gameStyle = id => { const s = STYLES[id], headH = s.headW * HEAD_H / HEAD_W; return { ...s, id, headH, unit: 650 / (s.leg + s.torso + headH * 2.12), hs: HEAD_W / s.headW }; };

const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const T = (x, y) => [1, 0, 0, 1, x, y], Z = (x, y = x) => [x, 0, 0, y, 0, 0], Rot = r => { const c = Math.cos(r), s = Math.sin(r); return [c, s, -s, c, 0, 0]; };
const chain = (...ms) => ms.reduce(mul);

ANIMS.nod = { name: 'Nod', dur: .8, t: { nod: [[0, 0], [.2, 1], [.4, 0], [.6, 1], [.8, 0]], hy: [[0, 0], [.2, 5], [.4, 0], [.6, 5], [.8, 0]], squash: [[0, 0], [.2, -.02], [.4, 0], [.6, -.02], [.8, 0]], happy: [[0, 1], [.76, 1], [.8, 0]] } };
/* seconds at which play()'s `at` fires; dance repeats between two equal moments until stop() */
const FIRE = { sneeze: 1.5 }, LOOP = { dance: [.8, 2.4] };
const FLAGS = new Set(['open', 'happy', 'squeeze', 'frontL', 'frontR']), SWAY = new Set(['hr', 'turn', 'rot', 'squash', 'nod']);
const EYES = { open: {}, closed: { open: 0 }, happy: { happy: 1 } };
const MOUTH = { smile: {}, open: { mOpen: .8 }, ooh: { smile: 0, mOpen: .5, mWide: .5 }, sad: { smile: -.7, mWide: .65 } };

/* Parts that don't change shape are painted once at screen size, then copied. */
const baked = new Map();
const probe = document.createElement('canvas'); probe.width = probe.height = 48;
/* The box around what paint() really covers, found on a tiny copy, so no empty pixels are copied each frame. */
function trim([x, y, w, h], paint) {
  const c = probe.getContext('2d', { willReadFrequently: true }), n = 48;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, n, n); c.setTransform(n / w, 0, 0, n / h, -x * n / w, -y * n / h); paint(c);
  const d = c.getImageData(0, 0, n, n).data; let l = n, t = n, r = 0, b = 0;
  for (let i = 0; i < n * n; i++) if (d[i * 4 + 3]) { const px = i % n, py = i / n | 0; l = Math.min(l, px); r = Math.max(r, px + 1); t = Math.min(t, py); b = Math.max(b, py + 1); }
  if (r <= l) return [x, y, w, h];
  l = Math.max(0, l - .3); t = Math.max(0, t - .3); r = Math.min(n, r + .3); b = Math.min(n, b + .3);
  return [x + l * w / n, y + t * h / n, (r - l) * w / n, (b - t) * h / n];
}
function bake(key, box, res, paint) {
  let b = baked.get(key);
  if (b) { baked.delete(key); baked.set(key, b); return b; }
  const [x, y, w, h] = trim(box, paint), cv = document.createElement('canvas'), k = Math.min(res, 1600 / Math.max(w, h));
  cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k);
  const c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, -x * k, -y * k); paint(c);
  baked.set(key, b = { cv, x, y, w: cv.width / k, h: cv.height / k });
  if (baked.size > 80) baked.delete(baked.keys().next().value);
  return b;
}
const stamp = (c, b) => c.drawImage(b.cv, b.x, b.y, b.w, b.h);
const FACE_ANCHORS = new Set(['nose', 'mouth', 'cheekL', 'cheekR', 'eyeL', 'eyeR']);

function makeDef(kid) {
  const def = { format: 1, id: kid.id, kid, palette: { skin: kid.skin, hair: kid.hair, iris: kid.eye, top: kid.top, bottom: kid.bottom, shoes: kid.shoes, accent: '#FFC93C', lips: '#C9515F' }, style: 'paper' };
  const s = gameStyle(def.style), u = s.unit, k = kid, hip = -s.leg, hx = (x, y) => [x * HEAD_W, HEAD_Y + y * HEAD_H], ex = .43 * k.eyeGap * k.faceW;
  const head = (x, y) => ({ part: 'head', at: hx(x, y) }), a = { nose: head(0, .34), mouth: head(0, .6), chin: head(0, .96), cheekL: head(-.62 * k.faceW, .43), cheekR: head(.62 * k.faceW, .43), forehead: head(0, -.47), eyeL: head(-ex, .1), eyeR: head(ex, .1), hairTop: head(0, -1.18) };
  a.belly = { part: 'torso', at: [0, (hip - s.torso * .3) * u] };
  for (const [n, d] of [['L', -1], ['R', 1]]) { const j = armJoints(s, k, REST, d), l = Math.hypot(j[4] - j[2], j[5] - j[3]);
    a['elbow' + n] = { part: 'fore' + n, at: [(j[2] + (j[4] - j[2]) * .12) * u, (j[3] + (j[5] - j[3]) * .12) * u] };
    a['hand' + n] = { part: 'fore' + n, at: [(j[4] + (j[4] - j[2]) / l * s.hand * .35) * u, (j[5] + (j[5] - j[3]) / l * s.hand * .35) * u] };
    a['knee' + n] = { part: 'leg' + n, at: [d * s.hip * .53 * u, hip * .46 * u] }; }
  def.anchors = a; return def;
}

/* Invented kids. To add one, add an entry; `skin hair eye top bottom shoes` are the colours. */
export const CAST = [
  { id: 'pip', ...KIDS.pip },
  { id: 'noor', ...KIDS.noor },
  { id: 'bo', ...KIDS.bo },
  { id: 'mila', name: 'Mila', skin: '#fbdcc4', hair: '#e9bd5c', hairStyle: 'bob', eye: '#5f8f55', faceW: .98, cheeks: 1.05, eyeSize: 1.05, eyeGap: 1, ears: .9, nose: .9, brows: .9, freckles: false, glasses: false, lashes: true, wear: 'tee', top: '#7a5fd0', bottom: '#38456b', shoes: '#ff9a3c' },
].map(makeDef);

export class Character {
  /** Point this at an object with a sneeze() to give the sneeze its sound: Character.sound = sfx */
  static sound = null;
  /** opts: x, y (feet), scale, still (no swaying), palette (colour overrides), outfit ('', 'doctor', 'hair') */
  constructor(def, { x = 0, y = 0, scale = 1, still = false, palette = {}, outfit = '' } = {}) {
    Object.assign(this, { def, x, y, scale, still, outfit });
    this.palette = { ...def.palette, ...palette }; this.style = gameStyle(def.style);
    this.face = {}; this.hide = new Set(); this.hooks = {}; this.m = {}; this.action = null; this.gaze = null;
    this.t = Math.random() * 10; this.blink = 1 + Math.random() * 3; this.look = { x: 0, y: 0 }; this.glance = [0, 0]; this.nextGlance = 1 + Math.random() * 2;
    this.sw = { s: 0, v: 0, l: 0, lv: 0 }; this.q = { ...REST }; this.from = null; this.mix = 1; this.res = 0;
    this.update(0);
  }
  play(name, { at, done } = {}) { this.action = { name, t: 0, at, done, fired: false }; this.from = this.q; this.mix = 0; }
  stop() { if (this.action) { this.action = null; this.from = this.q; this.mix = 0; } }
  /** Look at a point on the stage, or null to look ahead. */
  lookAt(p) { this.gaze = p; }

  update(dt) {
    this.t += dt; const t = this.t, idle = this.still ? 0 : 1, q = { ...REST, ...EYES[this.face.eyes], ...MOUTH[this.face.mouth] };
    q.squash = Math.sin(t * 2.2) * .012 * idle; q.hr = Math.sin(t * 1.1) * 1.8 * idle; q.rot = Math.sin(t * .9) * .8 * idle;
    q.aL += Math.sin(t * 2.2) * 2.5 * idle; q.aR += Math.sin(t * 2.2 + .5) * 2.5 * idle;
    let g = [0, 0];
    if (this.gaze) { const n = this.at('nose'), dx = this.gaze.x - n.x, dy = this.gaze.y - n.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 200) / d; g = [dx * k, dy * k]; }
    else if (idle) { if ((this.nextGlance -= dt) < 0) { this.nextGlance = 1.4 + Math.random() * 2.4; this.glance = Math.random() < .5 ? [0, 0] : [Math.random() * 1.4 - .7, Math.random() * .8 - .4]; } g = this.glance; }
    const f = Math.min(1, dt * 10); this.look.x = lerp(this.look.x, g[0], f); this.look.y = lerp(this.look.y, g[1], f);
    q.lookX = this.look.x; q.lookY = this.look.y; q.turn = this.look.x * .45 * idle; q.nod = this.look.y * .3 * idle;
    if ((this.blink -= dt) < -.13) this.blink = 1.8 + Math.random() * 3.2;
    let fire = null, done = null;
    const a = this.action;
    if (a) {
      const A = ANIMS[a.name], L = LOOP[a.name]; a.t += dt;
      if (!A || (!L && a.t >= A.dur)) { this.action = null; this.from = this.q; this.mix = 0; done = a.done; }
      else {
        const at = L && a.t > L[1] ? L[0] + (a.t - L[0]) % (L[1] - L[0]) : a.t;
        for (const n in A.t) q[n] = sample(A.t[n], at) + (SWAY.has(n) ? (q[n] - REST[n]) * .4 : 0);
        if (FIRE[a.name] && !a.fired && a.t >= FIRE[a.name]) { a.fired = true; fire = a; }
      }
    }
    if (this.blink < 0 && q.open > .5) q.open = 0;
    if (this.mix < 1) { this.mix = Math.min(1, this.mix + dt / .14); for (const n in q) if (!FLAGS.has(n)) q[n] = lerp(this.from[n], q[n], this.mix); }
    // hair trails behind the head
    const o = this.q, w = this.sw, k = Math.min(dt, .033);
    w.v += (-(q.hr - o.hr) - (q.rot - o.rot) - (q.x - o.x) * .8) * 9 - (w.s * 130 + w.v * 9) * k; w.s = clamp(w.s + w.v * k, -26, 26);
    w.lv += -((q.y - o.y) * .09 + (q.hy - o.hy) * .054) - (w.l * 150 + w.lv * 10) * k; w.l = clamp(w.l + w.lv * k, -.25, .4);
    q.swing = w.s; q.lift = w.l; this.q = q; this.solve();
    if (fire) { if (fire.name === 'sneeze') Character.sound?.sneeze?.(); fire.at?.(); }
    done?.();
  }
  /** this.m[part] takes a point of the standing character to the stage. */
  solve() {
    const s = this.style, q = this.q, k = this.def.kid, u = s.unit, H = s.headH, hip = -s.leg, I = Z(1 / u);
    const base = this.base = chain(T(this.x, this.y), Z(this.scale * u), T(q.x, q.y), Z(1 - q.squash * .8, 1 + q.squash));
    const torso = this.torso = chain(base, T(0, hip), Rot(q.rot * RAD), T(0, -hip));
    const head = this.headM = chain(torso, T(0, hip - s.torso + H * .1 + q.hy), Rot(q.hr * RAD), T(0, -H * .96)), canon = mul(Z(1 / s.hs), T(0, -HEAD_Y));
    const m = this.m = { root: mul(base, I), torso: mul(torso, I), head: mul(head, canon), face: chain(head, T(q.turn * s.headW * k.faceW * .2, q.nod * H * .13), canon) };
    m.hairBack = m.hairFront = m.head;
    this.rest ??= { L: armJoints(s, k, REST, -1), R: armJoints(s, k, REST, 1) };
    for (const [n, d] of [['L', -1], ['R', 1]]) {
      const r = this.rest[n], j = armJoints(s, k, q, d), seg = i => chain(torso, T(j[i], j[i + 1]), Rot(Math.atan2(j[i + 3] - j[i + 1], j[i + 2] - j[i]) - Math.atan2(r[i + 3] - r[i + 1], r[i + 2] - r[i])), T(-r[i], -r[i + 1]), I);
      m['arm' + n] = seg(0); m['fore' + n] = seg(2); const l = d < 0 ? q.lL : q.lR; m['leg' + n] = chain(base, T(d * l * .27, -l * .5), I);
    }
  }
  /** Where an anchor (or a point in character space on a part) is on the stage right now. */
  at(name, part) {
    const a = Array.isArray(name) ? { at: name, part } : this.def.anchors[name], m = this.m[FACE_ANCHORS.has(name) ? 'face' : a.part] ?? this.m.root;
    return { x: m[0] * a.at[0] + m[2] * a.at[1] + m[4], y: m[1] * a.at[0] + m[3] * a.at[1] + m[5] };
  }
  hit(x, y) { return Math.abs(x - this.x) < 165 * this.scale && y < this.y + 10 && y > this.y - 650 * this.scale; }

  /** hooks: behind (before everything), paint (on the skin, under the eyes), face (over the eyes, under the fringe), top (last). */
  draw(c, { shadow = true } = {}) {
    const q = this.q, s = this.style, p = this.palette, kid = this.kidNow = Object.assign(this.kidNow ?? { ...this.def.kid }, { skin: p.skin, hair: p.hair, eye: p.iris, top: p.top, bottom: this.def.kid.wear === 'dress' ? p.top : p.bottom, shoes: p.shoes });
    const W = s.headW * kid.faceW, H = s.headH, fit = this.outfit, hs = kid.hairStyle;
    const tr = c.getTransform(), want = Math.hypot(tr.a, tr.b) * this.scale * s.unit * 1.1;
    if (want > this.res || want < this.res * .6) this.res = Math.pow(1.25, Math.ceil(Math.log(want) / Math.log(1.25))); // steps, so a growing kid doesn't repaint every frame
    const res = this.res, id = `${s.id}|${this.def.id}|${res.toFixed(3)}|`, part = (n, col, box, fn) => stamp(c, bake(id + n + col, box, res, x => fn(this.pen(x))));
    const within = (m, fn) => { c.save(); c.transform(...m); fn(c); c.restore(); }, hook = (n, m) => this.hooks[n] && within(m, this.hooks[n]);
    c.save();
    if (shadow) { const up = clamp(-q.y / 90, 0, .6) * -1 + 1, w = s.hip * 1.35 * s.unit * this.scale; c.fillStyle = 'rgba(45,20,70,.18)'; c.beginPath(); c.ellipse(this.x + q.x * s.unit * this.scale, this.y + 4 * this.scale, w * up, w * .15 * up, 0, 0, 7); c.fill(); }
    hook('behind', this.m.head);
    const pen = this.pen(c), hair = kid.hair + kid.top;
    if (!this.hide.has('hairBack')) within(this.headM, () => {
      if (hs === 'pigtails') for (const d of [-1, 1]) { c.save(); c.translate(d * W * .98, -H * .42); c.rotate((q.swing * .9 - d * q.lift * 40) * RAD); part('tail' + d, hair, [d > 0 ? -W * .3 : -W, -H * .5, W * 1.3, H * 1.8], x => pigtail(x, kid, W, H, d)); c.restore(); }
      else if (hs === 'bun') { c.translate(0, -H * 1.02 - q.lift * 8); c.rotate(q.swing * .5 * RAD); part('bun', hair, [-W * .6, -H * .8, W * 1.2, H * 1.1], x => topknot(x, kid, W, H)); }
      else if (hs === 'bob' || hs === 'long' || hs === 'curly') { c.transform(1, 0, q.swing * .009, 1 - q.lift * .3, 0, 0); part('back', kid.hair, [-W * 1.55, -H * 1.5, W * 3.1, H * 3.7], x => hairBack(x, kid, W, H, { swing: 0, lift: 0 })); }
    });
    within(this.base, () => { const cx = Math.sin(q.rot * RAD) * -s.torso * .4; legArt(pen, kid, fit, -1, q.lL, cx); legArt(pen, kid, fit, 1, q.lR, cx); });
    within(this.torso, () => {
      const top = -s.leg - s.torso; part('torso' + fit, kid.top + kid.bottom + kid.skin, [-s.hip * 1.5, top - 10, s.hip * 3, s.torso + s.leg * .3 + 34], x => torsoArt(x, kid, fit));
      if (!q.frontL) armArt(pen, kid, q, fit, -1); if (!q.frontR) armArt(pen, kid, q, fit, 1);
    });
    within(this.headM, () => part('head', kid.skin, [-W * 1.35, -H * 1.1, W * 2.7, H * 2.3], x => headArt(x, kid, W, H, REST)));
    hook('paint', this.m.face);
    within(this.headM, () => face(pen, kid, W, H, q));
    hook('face', this.m.face);
    within(this.headM, () => {
      if (!this.hide.has('hairFront')) { c.save(); c.transform(1, 0, q.swing * .002, 1, 0, 0); part('front', kid.hair + (hs === 'wisps' || hs === 'pigtails' ? kid.skin : ''), [-W * 1.35, -H * 1.65, W * 2.7, H * 2.5], x => hairFront(x, kid, W, H, { swing: 0, lift: 0, turn: 0 })); c.restore(); }
      if (fit === 'doctor') headband(pen, W, H, q);
    });
    if (q.frontL || q.frontR) within(this.torso, () => { if (q.frontL) armArt(pen, kid, q, fit, -1); if (q.frontR) armArt(pen, kid, q, fit, 1); });
    hook('top', this.m.head);
    c.restore();
  }
  pen(c) { const p = new Pen(c, this.style.id); p.s = this.style; return p; }
}
