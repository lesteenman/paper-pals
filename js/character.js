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

const HAIRS = { tousled: 'Tousled', sidepart: 'Side part', bob: 'Bob', long: 'Long', curly: 'Curly', pigtails: 'Bunches', bun: 'Top knot', wisps: 'Baby wisps', braids: 'Braided back', wavy: 'Wavy', short: 'Short, swept', shoulder: 'Shoulder length', loose: 'Loose', ponytail: 'Ponytail', braid: 'Side braid' };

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
  open: 1, squeeze: 0, happy: 0, lookX: 0, lookY: 0, brow: 0, tilt: 0, smile: .8, mOpen: 0, mWide: 1, nose: 1, blush: .5, swing: 0, lift: 0, wipe: 0, teeth: 0 };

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
  pen.fill(oval(0, -H * .2, W * .33, H * .085), k.tie ?? k.top, { thin: 1 });
}
/* Right half of the loose hair, in head widths and heights; the left half is its mirror. */
const LOOSE_BACK = [[0, -1.16], [.8, -1.16, 1.16, -.6, 1.14, 0], [1.14, .5, 1.26, .9, 1.22, 1.3], [1.2, 1.52, 1.02, 1.6, .84, 1.56], [.3, 1.5, .1, 1.51, 0, 1.51]];
const LOOSE_FRONT = [[0, -1.2], [.84, -1.2, 1.18, -.72, 1.12, 0], [1.1, .5, 1.2, .9, 1.16, 1.24]];
const LOOSE_INNER = [[1.16, 1.24], [1.1, 1.4, .98, 1.4, .92, 1.24], [.86, .8, .96, .3, .92, -.04], [.86, -.36, .5, -.66, 0, -.98]];
function looseHair(W, H, outer, inner, tidy) {
  const path = new Path2D(), pts = [], mess = 1 - tidy;
  const run = (curve, step, reach, seed) => {
    const line = [curve[0]];
    for (let i = 1; i < curve.length; i++) { const [x0, y0] = curve[i - 1].slice(-2), [a, b, d, e, x, y] = curve[i]; for (let n = 1; n <= 40; n++) { const u = n / 40, v = 1 - u; line.push([v ** 3 * x0 + 3 * v * v * u * a + 3 * v * u * u * d + u ** 3 * x, v ** 3 * y0 + 3 * v * v * u * b + 3 * v * u * u * e + u ** 3 * y]); } }
    let far = 0;
    return line.map(([x, y], i) => {
      const [px, py] = line[Math.max(0, i - 1)], [nx, ny] = line[Math.min(line.length - 1, i + 1)], dx = nx - px, dy = ny - py, L = Math.hypot(dx, dy) || 1;
      if (i) far += Math.hypot(x - px, y - py);
      const n = Math.floor(far / step), u = far / step - n, spike = u < .62 ? u / .62 : (1 - u) / .38, size = .55 + ((n * 7 + seed) % 5) * .13;
      const d = mess * reach * spike * size * clamp((Math.abs(x) - .02) / .22, 0, 1); // nothing moves at the parting, so the halves always meet
      return [x + dy / L * d, y - dx / L * d];
    });
  };
  for (const m of [1, -1]) { const half = [...run(outer, .3, .34, m > 0 ? 1 : 3), ...(inner ? run(inner, .27, .26, m > 0 ? 2 : 4) : [])].map(([x, y]) => [x * m * W, y * H]); pts.push(m > 0 ? half : half.reverse()); }
  pts.flat().forEach(([x, y], i) => i ? path.lineTo(x, y) : path.moveTo(x, y)); path.closePath(); return path;
}
function ponytail(pen, k, W, H) {
  const h = k.hair, dk = mix(h, pen.s.deep, .3);
  pen.fill(S(W, H, 'M -.06 .1 C -.1 -.3 .3 -.56 .74 -.4 C 1.24 -.2 1.5 .4 1.36 1.02 C 1.32 1.26 1.4 1.4 1.5 1.5 C 1.2 1.56 .96 1.36 .98 1.02 C 1 .6 .84 .24 .5 .16 C .3 .1 .1 .14 -.06 .1 Z'), h, { g: [W * .7, H * .2, W] });
  if (!pen.sil) { pen.line(S(W, H, 'M .24 -.16 C .7 -.3 1.16 .1 1.18 .7'), W * .03, dk); pen.line(S(W, H, 'M .3 .02 C .7 -.04 1.04 .3 1.1 .9'), W * .025, dk); }
  pen.fill(oval(W * .42, -H * .27, W * .1, H * .2, -.35), k.tie ?? k.top, { flat: 1 });
}
function hairBack(pen, k, W, H, q) {
  const h = k.hair, c = pen.c, g = [0, 0, W * 1.15], dk = mix(h, pen.s.deep, .22), sw = q.swing, up = q.lift;
  if (k.hairStyle === 'bob') { const a = sw * .012; pen.fill(S(W, H, `M 0 -1.16 C .8 -1.16 1.2 -.6 1.2 0 C 1.22 .4 ${1.3 + a} .7 ${1.12 + a} ${.88 - up} C .7 1.02 -.7 1.02 ${-1.12 + a} ${.88 - up} C ${-1.3 + a} .7 -1.22 .4 -1.2 0 C -1.2 -.6 -.8 -1.16 0 -1.16 Z`), dk, { g }); }
  if (k.hairStyle === 'long') { const a = sw * .02; pen.fill(S(W, H, `M 0 -1.16 C .8 -1.16 1.18 -.6 1.18 0 C 1.2 .7 ${1.42 + a} 1.1 ${1.12 + a} ${1.78 - up} C ${.7 + a} 1.98 ${-.7 + a} 1.98 ${-1.12 + a} ${1.78 - up} C ${-1.42 + a} 1.1 -1.2 .7 -1.18 0 C -1.18 -.6 -.8 -1.16 0 -1.16 Z`), dk, { g: [0, H * .5, W * 1.4] }); }
  if (k.hairStyle === 'curly') { const p = new Path2D(); for (let i = 0; i < 13; i++) { const a = (-205 + i * 230 / 12) * RAD, r = W * .33; p.moveTo(Math.cos(a) * W * 1.02 + r + sw * .2, Math.sin(a) * H * .98 - H * .08); p.arc(Math.cos(a) * W * 1.02 + sw * .2, Math.sin(a) * H * .98 - H * .08 - up * 6, r, 0, 7); } pen.fill(p, dk, { g: [0, -H * .2, W * 1.4] }); }
  if (k.hairStyle === 'loose') pen.fill(looseHair(W, H, LOOSE_BACK, null, q.tidy ?? 1), dk, { g: [0, H * .2, W * 1.4] });
  if (k.hairStyle === 'ponytail') { c.save(); c.translate(0, -H * .98 - up * 8); c.rotate(sw * .8 * RAD); ponytail(pen, k, W, H); c.restore(); }
  if (k.hairStyle === 'shoulder') pen.fill(S(W, H, `M 0 -1.14 C .8 -1.14 1.14 -.6 1.12 0 C 1.12 .4 1.2 .8 1.3 1.16 C 1.14 1.24 .96 1.24 .82 1.18 L -.82 1.18 C -.96 1.24 -1.14 1.24 -1.3 1.16 C -1.2 .8 -1.12 .4 -1.12 0 C -1.14 -.6 -.8 -1.14 0 -1.14 Z`), dk, { g: [0, H * .1, W * 1.3] });
  if (k.hairStyle === 'braids') { // tied back, with loose loops of the tail peeking out behind the ears
    pen.fill(S(W, H, 'M -.86 .02 C -1.2 -.14 -1.5 .06 -1.44 .38 C -1.42 .6 -1.3 .74 -1.12 .8 C -1.2 .66 -1.14 .6 -1.06 .66 C -.9 .7 -.78 .5 -.8 .3 Z'), h, { g: [-W * 1.1, H * .35, W * .4] });
    pen.fill(S(W, H, 'M .88 .1 C 1.1 0 1.3 .16 1.26 .4 C 1.24 .56 1.16 .64 1.04 .7 C 1.08 .56 1 .5 .86 .5 Z'), h, { g: [W * 1.05, H * .35, W * .3] });
    if (!pen.sil) for (const [d, w] of [['M -.96 .14 C -1.2 .06 -1.34 .2 -1.3 .4 C -1.28 .5 -1.2 .54 -1.14 .5', .04], ['M -1 .28 C -1.12 .22 -1.18 .3 -1.16 .4', .035], ['M .98 .2 C 1.1 .14 1.18 .26 1.14 .4', .035]]) pen.line(S(W, H, d), W * w, dk);
  }
  if (k.hairStyle === 'wavy') pen.fill(S(W, H, `M 0 -1.14 C .8 -1.14 1.14 -.6 1.12 -.04 C 1.12 .2 1.3 .34 1.24 .58 C 1.2 .74 1.36 .86 1.28 1.04 C 1.24 1.16 1.1 1.2 1 1.12 C .96 1.24 .8 1.26 .7 1.14 L -.7 1.14 C -.8 1.26 -.96 1.24 -1 1.12 C -1.1 1.22 -1.26 1.16 -1.28 1.02 C -1.34 .86 -1.18 .74 -1.24 .58 C -1.3 .34 -1.12 .2 -1.12 -.04 C -1.14 -.6 -.8 -1.14 0 -1.14 Z`), dk, { g: [0, H * .1, W * 1.3] });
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
  f.braids = () => {
    pen.fill(S(W, H, 'M -1.04 .02 C -1.14 -.7 -.64 -1.18 0 -1.18 C .64 -1.18 1.14 -.7 1.04 .02 C .99 -.3 .84 -.56 .56 -.68 C .3 -.79 .1 -.83 0 -.84 C -.1 -.83 -.3 -.79 -.56 -.68 C -.84 -.56 -.99 -.3 -1.04 .02 Z'), h, { g });
    for (const d of ['M -.1 -.88 C -.14 -1 -.12 -1.08 -.06 -1.15', 'M .16 -.88 C .2 -1 .18 -1.08 .12 -1.15', 'M -.92 -.32 C -1 -.4 -1.02 -.46 -1.02 -.54', 'M .92 -.32 C 1 -.4 1.02 -.46 1.02 -.54']) strand(d, dk, .022);
    for (const d of [-1, 1]) for (let i = 0; i < 7; i++) { const u = i / 6, a = lerp(-1.24, -.3, u), x = d * Math.cos(a) * .99, y = Math.sin(a) * 1.02 + .06; // a plait along each side
      for (const e of [-1, 1]) { const p = new Path2D(); p.ellipse(x * W + e * Math.cos(a) * d * W * .045, y * H + e * Math.sin(a) * H * .045, W * .1, W * .062, (d > 0 ? a + Math.PI / 2 : -a - Math.PI / 2) + e * d * .62, 0, 7); if (!pen.sil) pen.line(p, W * .022, dk); pen.fill(p, e < 0 ? mix(h, '#ffffff', .16) : h, { flat: 1 }); } }
    strand('M -.5 -.7 C -.58 -.62 -.6 -.54 -.58 -.46', h, .02); strand('M .98 .02 C 1.02 .14 .98 .24 .92 .3', h, .025); strand('M -.98 .02 C -1.03 .12 -1 .22 -.94 .3', h, .025);
  };
  f.loose = () => { // parted in the middle: room for clips on both sides
    const tidy = q.tidy ?? 1;
    pen.fill(looseHair(W, H, LOOSE_FRONT, LOOSE_INNER, tidy), h, { g });
    strand('M 0 -.98 C .02 -1.06 0 -1.14 0 -1.19', mix(k.skin, h, .45));
    if (tidy > .4) for (const m of [-1, 1]) { strand(`M ${m * .16} -1.02 C ${m * .56} -.84 ${m * .88} -.6 ${m * 1} -.14`); strand(`M ${m * 1.02} .1 C ${m * 1.04} .5 ${m * 1.02} .8 ${m * 1.05} 1.2`, dk, .025); }
    if (tidy < .7) for (const m of [-1, 1]) for (const [x, y, z] of tidy < .4 ? [[.42, -.92, 1], [.78, -.66, .8], [1.02, -.1, .7], [1.04, .5, .8], [1.05, .95, .6]] : [[.78, -.66, .6], [1.04, .5, .6]]) strand(`M ${m * (x - .1 * z)} ${y} C ${m * (x - .1 * z)} ${y - .16 * z} ${m * (x + .12 * z)} ${y - .16 * z} ${m * (x + .12 * z)} ${y} C ${m * (x + .1 * z)} ${y + .1 * z} ${m * (x - .03)} ${y + .08 * z} ${m * x} ${y - .02}`, dk, .03);
    strand('M -.3 -1.06 C -.62 -.94 -.86 -.74 -.98 -.46', hi, .06);
    if (q.wet && !pen.sil) for (const m of [-1, 1]) for (const [x, y] of [[.5, -.98], [.9, -.6], [1.03, .1], [1.05, .62], [1.04, 1.06]].slice(0, q.wet > .7 ? 5 : 3)) { pen.fill(S(W, H, `M ${m * x} ${y - .1} C ${m * x + .07} ${y} ${m * x + .06} ${y + .08} ${m * x} ${y + .08} C ${m * x - .06} ${y + .08} ${m * x - .07} ${y} ${m * x} ${y - .1} Z`), '#a9def5', { flat: 1 }); }
  };
  f.ponytail = () => f.bun();
  f.braid = () => { // swept to one side, plait over the shoulder
    f.bun();
    for (let i = 9; i >= 0; i--) { const y = -.04 + i * .19, x = 1.02 - Math.sin(i / 9 * 1.6) * .2, z = 1 - i * .045;
      for (const e of [1, -1]) { const p = new Path2D(); p.ellipse((x + e * .085 * z) * W, y * H, W * .165 * z, H * .105 * z, e * -.62, 0, 7); if (!pen.sil) pen.line(p, W * .026, dk); pen.fill(p, e < 0 ? mix(h, '#ffffff', .12) : h, { flat: 1 }); } }
    pen.fill(S(W, H, 'M .74 1.76 C .7 1.94 .76 2.06 .84 2.12 C .92 2.04 .96 1.92 .92 1.76 Z'), h, { flat: 1 });
    pen.fill(oval(W * .83, H * 1.76, W * .13, H * .06), k.tie ?? k.top, { flat: 1 });
  };
  f.short = () => { // short back and sides, front swept up and across
    pen.fill(S(W, H, `M -1.05 .04 C -1.12 -.3 -1.12 -.62 -.98 -.86 C -.82 -1.16 -.46 -1.34 -.02 -1.34 C .4 -1.36 .8 -1.22 .97 -.88 C 1.1 -.62 1.12 -.3 1.05 .04 C 1.01 -.06 .98 -.2 .94 -.34 C .9 -.5 .84 -.6 .74 -.68 C .5 -.66 .2 -.68 -.06 -.76 C -.24 -.82 -.38 -.86 -.5 -.88 C -.6 -.76 -.74 -.68 -.86 -.6 C -.92 -.46 -.96 -.26 -.97 -.14 C -.99 -.06 -1.02 0 -1.05 .04 Z`), h, { g });
    strand('M -.46 -.94 C -.2 -.96 .3 -.86 .66 -.86'); strand('M -.36 -1.08 C 0 -1.12 .4 -1.04 .74 -.96'); strand('M -.5 -.98 C -.62 -.9 -.74 -.82 -.84 -.78', dk, .025); strand('M -.3 -1.22 C 0 -1.27 .34 -1.24 .6 -1.12', hi, .05);
  };
  f.shoulder = () => { // straight, parted, tucked back from the face
    pen.fill(S(W, H, `M -.24 -1.2 C -.86 -1.22 -1.18 -.74 -1.12 -.04 C -1.1 .4 -1.16 .74 -1.24 1.02 C -1.12 1.08 -1 1.06 -.92 1 C -.88 .7 -.94 .3 -.92 -.02 C -.88 -.34 -.6 -.66 -.22 -.92 C .2 -.72 .72 -.52 .9 -.06 C .95 .3 .88 .7 .92 1 C 1 1.06 1.12 1.08 1.24 1.02 C 1.16 .74 1.1 .4 1.12 -.04 C 1.18 -.8 .7 -1.2 -.24 -1.2 Z`), h, { g });
    strand('M -.22 -.94 C -.24 -1.04 -.24 -1.12 -.26 -1.18', mix(k.skin, h, .45)); strand('M -.08 -.98 C .4 -.84 .82 -.6 .98 -.2'); strand('M -.4 -.94 C -.74 -.74 -.94 -.46 -1 -.14'); strand('M .1 -1.08 C .5 -1 .8 -.8 .96 -.54', hi, .05); strand('M 1.02 .1 C 1.04 .4 1.02 .7 1.08 .94', dk, .025); strand('M -1.02 .1 C -1.04 .4 -1.02 .7 -1.08 .94', dk, .025);
  };
  f.wavy = () => { // thin fringe swept across from a side part, loose waves in front of the ears
    for (const [m, x0] of [[1, 0], [-1, 0]]) pen.fill(S(W, H, m > 0 ? 'M .82 -.62 C 1.1 -.4 .98 -.1 1.06 .1 C 1.14 .3 .98 .42 1.06 .62 C 1.12 .78 1.24 .8 1.26 .92 C 1.12 1 .92 .9 .9 .7 C .88 .5 .98 .42 .92 .22 C .88 .04 .92 -.16 .8 -.36 Z' : 'M -.82 -.62 C -1.1 -.4 -.98 -.1 -1.06 .1 C -1.14 .3 -.98 .42 -1.06 .62 C -1.12 .78 -1.24 .8 -1.26 .92 C -1.12 1 -.92 .9 -.9 .7 C -.88 .5 -.98 .42 -.92 .22 C -.88 .04 -.92 -.16 -.8 -.36 Z'), h, { g: [m * W, H * .2, W * .5] });
    pen.fill(S(W, H, `M -1.06 -.02 C -1.18 -.72 -.66 -1.2 0 -1.2 C .66 -1.2 1.18 -.72 1.06 -.02 C 1 -.28 .88 -.5 .66 -.68 C .52 -.78 .4 -.88 .34 -.98 C .3 -.72 .2 -.5 .02 -.36 C .02 -.46 0 -.5 -.04 -.54 C -.1 -.42 -.22 -.32 -.36 -.28 C -.34 -.38 -.36 -.44 -.4 -.48 C -.5 -.34 -.64 -.24 -.78 -.2 C -.76 -.28 -.78 -.34 -.82 -.38 C -.92 -.26 -1 -.14 -1.06 -.02 Z`), h, { g });
    strand('M .3 -.96 C .14 -.72 -.1 -.6 -.3 -.5'); strand('M .2 -1.02 C -.1 -.84 -.46 -.72 -.7 -.5'); strand('M .4 -.98 C .6 -.84 .84 -.68 .96 -.4'); strand('M -.1 -1.04 C -.42 -.98 -.68 -.82 -.82 -.6', hi, .05);
    strand('M .98 .12 C 1.06 .32 .92 .46 .99 .66 C 1.02 .76 1.08 .82 1.14 .85', dk, .025); strand('M -.98 .12 C -1.06 .32 -.92 .46 -.99 .66 C -1.02 .76 -1.08 .82 -1.14 .85', dk, .025);
  };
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
  if (q.teeth) { // a wide "eee": two rows of teeth to brush
    const w = W * .37, h = H * .15, y = H * .03, m = P(`M ${-w} ${y - h * .7} Q 0 ${y - h * 1.05} ${w} ${y - h * .7} Q ${w * 1.12} ${y} ${w * .84} ${y + h * .8} Q 0 ${y + h * 1.6} ${-w * .84} ${y + h * .8} Q ${-w * 1.12} ${y} ${-w} ${y - h * .7} Z`);
    pen.line(m, W * .075, '#d9697a'); c.save(); c.clip(m); c.fillStyle = '#7d1f36'; c.fill(m);
    for (const [n, a, b] of [[6, -1.1, .06], [6, .14, 1.35]]) for (let i = 0; i < n; i++) { const tw = w * 2 / n; c.fillStyle = '#fffdf6'; c.beginPath(); c.roundRect(-w + i * tw + .7, y + h * a, tw - 1.4, h * (b - a), 3.4); c.fill(); }
    c.restore(); }
  else if (q.mOpen < .06) pen.line(P(`M ${-mw} ${up} Q 0 ${bow * 1.5} ${mw} ${up}`), W * .052, id === 'sticker' ? ink : mix(ink, '#a0304a', .35));
  else { const m = P(`M ${-mw} ${up} Q 0 ${bow * .7} ${mw} ${up} C ${mw * 1.02} ${up + op + bow * (1 - q.mOpen)} ${-mw * 1.02} ${up + op + bow * (1 - q.mOpen)} ${-mw} ${up} Z`); if (id === 'sticker') { c.strokeStyle = ink; c.lineWidth = 5.5; c.stroke(m); }
    c.fillStyle = '#7d1f36'; c.fill(m); c.save(); c.clip(m); c.fillStyle = '#ff7f8c'; c.fill(oval(0, up + op * .82, mw * .66, op * .34)); if (q.smile > .3) { c.fillStyle = '#fff'; c.fill(P(`M ${-mw} ${up - 3} Q 0 ${bow * .7 - 3} ${mw} ${up - 3} L ${mw * .8} ${up + H * .045} Q 0 ${bow * .7 + H * .07} ${-mw * .8} ${up + H * .045} Z`)); } c.restore(); }
  c.restore();
  if (k.glasses === 'square') { const col = '#33463f', w = W * .31, y0 = ey - H * .19, y1 = ey + H * .22; for (const d of [-1, 1]) { const e = P(`M ${d * dx - w} ${y0} H ${d * dx + w} Q ${d * dx + w * 1.06} ${y0} ${d * dx + w * 1.02} ${y0 + 9} L ${d * dx + w * .9} ${y1 - 10} Q ${d * dx + w * .82} ${y1} ${d * dx + w * .5} ${y1} H ${d * dx - w * .5} Q ${d * dx - w * .82} ${y1} ${d * dx - w * .9} ${y1 - 10} L ${d * dx - w * 1.02} ${y0 + 9} Q ${d * dx - w * 1.06} ${y0} ${d * dx - w} ${y0} Z`); c.fillStyle = 'rgba(255,255,255,.12)'; c.fill(e); pen.line(e, W * .055, col); pen.line(P(`M ${d * (dx + w)} ${y0 + 5} L ${d * W * .97 - ox} ${y0 + 3}`), W * .055, col); } pen.line(P(`M ${-dx + w} ${y0 + 6} Q 0 ${y0 + 1} ${dx - w} ${y0 + 6}`), W * .055, col); }
  else if (k.glasses) { const r = W * .3; for (const d of [-1, 1]) { const e = oval(d * dx, ey, r, r * .95); c.fillStyle = 'rgba(255,255,255,.07)'; c.fill(e); pen.line(e, W * .055, '#e2453c'); } pen.line(P(`M ${-dx + r} ${ey - 2} Q 0 ${ey - H * .08} ${dx - r} ${ey - 2}`), W * .055, '#e2453c'); }
  c.restore();
}

/* ---------- whole character ---------- */
/* Dressing-up clothes: they replace everything someone wears, shoes included. */
const SUITS = {
  pyjamas: { top: '#7fb0e0', legs: '#7fb0e0', shoes: '#f5a9c0' }, hero: { top: '#e2413c', legs: '#2f5fbf', shoes: '#ffc93c' },
  pirate: { top: '#fbf4e6', legs: '#5b4a7a', shoes: '#33262a' }, royal: { top: '#fdf3dc', legs: '#7a3f9d', shoes: '#ffc93c' },
};
const wears = (k, outfit) => { const suit = SUITS[outfit]; if (suit) return { doc: false, hd: false, wear: outfit, top: suit.top, legs: suit.legs }; const doc = outfit === 'doctor', hd = outfit === 'hair', wear = doc || hd ? 'tee' : k.wear; return { doc, hd, wear, top: doc ? '#7fd0dc' : k.top, legs: wear === 'dress' || wear === 'bare' ? k.skin : k.bottom }; };
const LONG = { hoodie: 1, sweater: 1, pyjamas: 1, hero: 1, pirate: 1, royal: 1 };
const heart = (x, y, r, a = 0) => { const p = new Path2D(), m = new DOMMatrix().translate(x, y).rotate(a).scale(r); p.addPath(new Path2D('M 0 .95 C -1.5 -.1 -1 -1.05 -.42 -1 C -.16 -.98 0 -.78 0 -.6 C 0 -.78 .16 -.98 .42 -1 C 1 -1.05 1.5 -.1 0 .95 Z'), m); return p; };
const FLOWERS = [['#5f86c9', '#e8dccb'], ['#93aede', '#e8dccb'], ['#eaded0', '#c9507f']];
function flowerOn(pen, x, y, r, a, i) { if (pen.sil) return; const [p, m] = FLOWERS[i % 3], c = pen.c; c.save(); c.translate(x, y); c.rotate(a * RAD); if (i % 3 < 2) for (const e of [-.5, .9]) { c.save(); c.rotate(e * 2.4); pen.fill(oval(0, r * 1.35, r * .28, r * .55), i % 2 ? '#c08a5a' : '#eaded0', { flat: 1 }); c.restore(); } for (let j = 0; j < 5; j++) { c.save(); c.rotate(j * 72 * RAD); pen.fill(oval(0, -r * .56, r * .44, r * .54), p, { flat: 1 }); pen.line(P(`M 0 ${-r * .3} V ${-r * .66}`), r * .12, m); c.restore(); } pen.fill(oval(0, 0, r * .3), '#1d1a26', { flat: 1 }); pen.fill(oval(0, 0, r * .15), '#e04f8c', { flat: 1 }); c.restore(); }
const HEARTS = ['#c77f9d', '#dcaebf', '#94506e'];
function heartOn(pen, x, y, r, a, i) { if (pen.sil) return; const p = heart(x, y, r, a); pen.line(p, r * .34, '#f1dfe6'); pen.fill(p, HEARTS[i % 3], { flat: 1 }); }
function legArt(pen, k, outfit, d, lift, cx) {
  if (SUITS[outfit]) k = { ...k, shoes: SUITS[outfit].shoes, socks: '', long: true, wear: outfit };
  const s = pen.s, hipY = -s.leg, { wear, legs } = wears(k, outfit), w = s.legW, full = LONG[k.wear] || k.long;
  const hx = d * s.hip * .48, fx = d * s.hip * .56, fy = -8 - lift, x0 = hx + cx * .4;
  pen.limb(P(`M ${x0} ${hipY - 6} Q ${hx + d * lift * .55} ${(hipY + fy) / 2} ${fx} ${fy - 4}`), w, k.skin, { skin: 1 });
  if (k.socks) { pen.fill(P(`M ${fx - w * .46} ${fy - w * .5} L ${fx + w * .46} ${fy - w * .5} C ${fx + w * .5} ${fy - w * .2} ${fx + w * .74} ${fy} ${fx + w * .62} ${fy + 9} Q ${fx} ${fy + 13} ${fx - w * .62} ${fy + 9} C ${fx - w * .74} ${fy} ${fx - w * .5} ${fy - w * .2} ${fx - w * .46} ${fy - w * .5} Z`), k.shoes, { g: [fx, fy - 2, w * .6] });
    if (!pen.sil) for (const [x, y] of k.socks === 'dots' ? [[-.34, .2], [-.05, -.02], [.3, .12], [.08, .34], [-.2, -.24], [.26, -.22]] : [[-.26, .1], [.3, .22]]) if (k.socks === 'dots') pen.fill(oval(fx + x * w, fy + y * w, 1.1), '#8f93ad', { flat: 1 }); else { for (let i = 0; i < 4; i++) pen.fill(oval(fx + x * w + Math.cos(i * 1.57 + .5) * 2.3, fy + y * w + Math.sin(i * 1.57 + .5) * 2.3, 1.7), '#5a2f55', { flat: 1 }); pen.fill(oval(fx + x * w, fy + y * w, 1), '#e58a4a', { flat: 1 }); } }
  else { pen.fill(P(`M ${fx - w * .56} ${fy + 8} L ${fx - w * .56} ${fy - w * .12} Q ${fx - w * .5} ${fy - w * .42} ${fx} ${fy - w * .42} Q ${fx + w * .5} ${fy - w * .42} ${fx + w * .56} ${fy - w * .12} L ${fx + w * .56} ${fy + 8} Z`), k.shoes, { g: [fx, fy - 2, w * .6] });
    pen.fill(P(`M ${fx - w * .6} ${fy + 4} h ${w * 1.2} v 4 q 0 3 -4 3 h ${-w * 1.2 + 8} q -4 0 -4 -3 Z`), mix(k.shoes, '#ffffff', .7), { flat: 1 }); }
  if (wear !== 'dress' && wear !== 'bare') trousers();
  if (k.boots) { const y = fy - w * k.boots, a = w * .62; pen.fill(P(`M ${fx - a} ${y} Q ${fx} ${y + 4} ${fx + a} ${y} L ${fx + a * .95} ${fy + 2} L ${fx - a * .95} ${fy + 2} Z`), k.shoes, { g: [fx, fy - w * .5, w] }); if (!pen.sil) pen.line(P(`M ${fx - a} ${y + 2} Q ${fx} ${y + 6} ${fx + a} ${y + 2}`), 4, k.trim ?? mix(k.shoes, '#ffffff', .4)); }
  if (k.trim && !pen.sil) pen.fill(k.boots ? star(fx, fy - w * .1, w * .3) : heart(fx, fy - w * .08, w * .24), k.trim, { flat: 1 });
  function trousers() {
  if (!full) { pen.limb(P(`M ${x0} ${hipY - 6} L ${lerp(hx, fx, .42) + d * lift * .25} ${lerp(hipY, fy, .42)}`), w * 1.14, legs); return; }
  // long trousers with a flat turned-up hem
  const kx = hx + d * lift * .5, ky = lerp(hipY, fy, .5), hy = fy - w * .4, a = w * .6;
  pen.fill(P(`M ${x0 - a} ${hipY - 8} L ${x0 + a} ${hipY - 8} Q ${kx + a} ${ky} ${fx + a} ${hy} L ${fx - a} ${hy} Q ${kx - a} ${ky} ${x0 - a} ${hipY - 8} Z`), legs, { g: [kx, ky, w] });
  if (pen.sil) return;
  pen.line(P(`M ${fx - a + 1.5} ${hy - 4} L ${fx + a - 1.5} ${hy - 4}`), 1.5, mix(legs, '#ffffff', .4));
  if (k.wear === 'sweater') for (const [u, o] of [[.42, -.22], [.68, .26]]) { const x = lerp(kx, fx, u) + o * w, y = lerp(hipY, hy, u); pen.line(P(`M ${x} ${y} l -4 -2.4 l 0 4 Z l 4 -2.4 l 0 4 Z l -2 4.4 M ${x} ${y} l 2 4.4`), 1.3, '#dfe8ee'); }
  }
}
const BRUSH_BLUE = '#2b5c98', BRUSH_BLACK = '#1d1c22', BRUSH_RUST = '#b8662f';
const BRUSH = [[.13, .045, BRUSH_BLACK], [.175, .05, BRUSH_BLUE], [.265, .04, BRUSH_BLUE, 1], [.345, .05, BRUSH_RUST], [.425, .07, BRUSH_BLACK], [.485, .04, BRUSH_BLUE], [.575, .05, BRUSH_RUST], [.625, .035, BRUSH_BLACK], [.665, .035, BRUSH_BLUE, 1], [.745, .06, BRUSH_BLACK], [.82, .045, BRUSH_RUST, 1], [.89, .045, BRUSH_BLACK], [.935, .045, BRUSH_BLUE]]; // place down the shirt, thickness, colour, dry brush
function brushStripe(c, y, w, h, col, dry, seed) {
  const n = 22, r = i => { const v = Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453; return v - Math.floor(v); }, wave = u => Math.sin(u * 5 + seed * 1.7) * 1.3 + (u * 2 - 1) ** 2 * -2.5;
  const top = [], low = [];
  for (let i = 0; i <= n; i++) { const u = i / n, x = (u * 2 - 1) * w; top.push([x, y + wave(u) - h * (.4 + r(i) * .22)]); low.push([x + r(i + 90) * 1.5, y + wave(u) + h * (.36 + r(i + 40) * .34)]); }
  c.fillStyle = col; c.beginPath(); [...top, ...low.reverse()].forEach(([x, yy], i) => i ? c.lineTo(x, yy) : c.moveTo(x, yy)); c.fill();
  if (dry) { c.strokeStyle = '#ece5da'; c.lineCap = 'round'; for (let i = 0; i < 26; i++) { const u = r(i + 200), x = (u * 2 - 1) * w, yy = y + wave(u) + (r(i + 300) - .5) * h * .9; c.lineWidth = .7 + r(i + 400) * .7; c.beginPath(); c.moveTo(x, yy); c.lineTo(x + 2 + r(i + 500) * 6, yy + .4); c.stroke(); } }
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
  if (SUITS[outfit] && !pen.sil) suitArt(pen, outfit, neckY, hipY, sh, hp, T);
  if (wear === 'sweater') { pen.fill(P(`M ${-sh * .5} ${neckY - 1} Q 0 ${neckY + 15} ${sh * .5} ${neckY - 1} L ${sh * .62} ${neckY + 1} Q 0 ${neckY + 24} ${-sh * .62} ${neckY + 1} Z`), mix(top, '#ffffff', .14), { flat: 1 });
    [[-.62, .3, 6, -14], [-.18, .34, 5, 10], [.3, .28, 7, 14], [.72, .42, 5.5, -8], [-.42, .52, 7.5, 12], [.12, .54, 6, -12], [.52, .62, 7, 8], [-.8, .7, 5.5, -10], [-.2, .74, 7, -6], [.22, .82, 5, 12], [.74, .84, 5.5, -14], [-.56, .88, 6, 10]].forEach(([x, y, r, a], i) => heartOn(pen, x * sh * lerp(1, 1.3, y), neckY + T * y * .94, r, a, i)); }
  if (wear === 'blouse') { [[-.66, .2, 8, 10], [.62, .3, 9, 40], [-.2, .42, 10, 70], [.24, .6, 8, 20], [-.76, .56, 9, 0], [.78, .62, 8, 50], [-.34, .78, 9, 30], [.5, .86, 10, 10], [-.86, .9, 7, 60], [.04, .93, 7, 0]].forEach(([x, y, r, a], i) => flowerOn(pen, x * sh * lerp(1, 1.25, y), neckY + T * y * .92, r, a, i)); pen.fill(P(`M ${-sh * .42} ${neckY - 3} L 0 ${neckY + T * .27} L ${sh * .42} ${neckY - 3} Z`), k.skin, { skin: 1 }); }
  if (wear === 'brush' && !pen.sil) { // rough paint-brush stripes
    c.save(); c.clip(body(sh, hp * .98, neckY, hipY - 8)); BRUSH.forEach(([y, h, col, dry], i) => brushStripe(c, neckY + T * y, sh * 1.35, T * h, col, dry, i)); c.restore();
    pen.line(P(`M ${-sh * .52} ${neckY + 1} Q 0 ${neckY + 13} ${sh * .52} ${neckY + 1}`), 5, mix(top, s.deep, .1)); pen.line(P(`M ${-sh * .5} ${neckY} Q 0 ${neckY + 12} ${sh * .5} ${neckY}`), 3.6, mix(top, '#ffffff', .35)); }
  if (wear === 'hoodie') { const lo = mix(top, s.deep, .3), hi = mix(top, '#ffffff', .1);
    if (!pen.sil) { pen.line(P(`M ${-sh * .98} ${neckY + T * .5} Q 0 ${neckY + T * .56} ${sh * .98} ${neckY + T * .5} M ${-hp * .78} ${neckY + T * .55} Q ${-hp * .74} ${hipY - 24} ${-hp * .8} ${hipY - 13} M ${hp * .78} ${neckY + T * .55} Q ${hp * .74} ${hipY - 24} ${hp * .8} ${hipY - 13}`), 1.8, lo); pen.line(P(`M ${-hp * .9} ${hipY - 9} Q 0 ${hipY - 3} ${hp * .9} ${hipY - 9}`), 6, lo); }
    for (const d of [-1, 1]) pen.fill(P(`M ${d * sh * .2} ${neckY - 6} C ${d * sh * .7} ${neckY - 9} ${d * sh * 1.2} ${neckY - 2} ${d * sh * 1.05} ${neckY + 11} C ${d * sh * .8} ${neckY + 18} ${d * sh * .3} ${neckY + 20} ${-d * sh * .04} ${neckY + 27} C ${d * sh * .16} ${neckY + 14} ${d * sh * .22} ${neckY + 4} ${d * sh * .2} ${neckY - 6} Z`), hi, { g: [d * sh * .6, neckY + 6, 14] });
    if (!pen.sil) { const x = sh * .12, y = neckY + T * .38; pen.fill(P(`M ${x} ${y} l -1.5 -7 l 4 3 l 3 -2 l 1 4 q 7 2 13 1 q 3 -1 5 -5 l 2 1 q -1 5 -4 7 l 1 6 l -3 0 l -2 -4 l -7 0 l -1 4 l -3 0 l -1 -5 q -5 1 -7.5 -3 Z`), '#17151c', { flat: 1 }); pen.fill(P(`M ${x + 5} ${y + 2} l 2.5 0 l 0 5 l -2 0 Z`), '#e9e4dc', { flat: 1 }); } }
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
  const c = pen.c, s = pen.s, coat = '#fbfdff', { doc, top, wear } = wears(k, outfit), [x0, y0, x1, y1, x2, y2] = armJoints(s, k, q, d);
    const path = (t = 1) => `M ${x0} ${y0} L ${lerp(x0, x1, .5)} ${lerp(y0, y1, .5)} Q ${x1} ${y1} ${lerp(x1, x2, .5 * t + (t < 1 ? .1 : 0))} ${lerp(y1, y2, .5 * t + (t < 1 ? .1 : 0))}` + (t < 1 ? '' : ` L ${x2} ${y2}`);
    const th = Math.atan2(y2 - y1, x2 - x1); const hx = x2 + Math.cos(th) * s.hand * .35, hy = y2 + Math.sin(th) * s.hand * .35, hand = new Path2D(); hand.arc(hx, hy, s.hand, 0, 7); const ta = th - d * 1.15, tx = hx + Math.cos(ta) * s.hand * .92, ty = hy + Math.sin(ta) * s.hand * .92; hand.moveTo(tx + s.hand * .42, ty); hand.arc(tx, ty, s.hand * .42, 0, 7);
    if (doc) { pen.fill(hand, k.skin, { g: [hx, hy, s.hand] }); pen.limb(P(path()), s.limb * 1.12, coat); }
    else if (LONG[wear] || k.sleeves === 'long') { pen.fill(hand, k.skin, { g: [hx, hy, s.hand], skin: 1 }); pen.limb(P(path()), s.limb * 1.2, top); if (pen.sil) return;
      const nx = -Math.sin(th), ny = Math.cos(th), w = s.limb * .5; pen.line(P(`M ${x2 - Math.cos(th) * 3 + nx * w} ${y2 - Math.sin(th) * 3 + ny * w} L ${x2 - Math.cos(th) * 3 - nx * w} ${y2 - Math.sin(th) * 3 - ny * w}`), 1.8, mix(top, wear === 'sweater' ? '#ffffff' : s.deep, .3));
      if (wear === 'pirate') for (const [a, b, e, f] of [[x0, y0, x1, y1], [x1, y1, x2, y2]]) { const t1 = Math.atan2(f - b, e - a), mx = -Math.sin(t1) * s.limb * .56, my = Math.cos(t1) * s.limb * .56; for (const u of [.3, .72]) { const x = lerp(a, e, u), y = lerp(b, f, u); c.save(); c.lineCap = 'butt'; c.lineWidth = 5; c.strokeStyle = '#dd4b45'; c.stroke(P(`M ${x + mx} ${y + my} L ${x - mx} ${y - my}`)); c.restore(); } }
      if (wear === 'sweater') { const a2 = th / RAD - 90; heartOn(pen, lerp(x0, x1, .45) - d * 2, lerp(y0, y1, .45), 5, a2 * .5 + 12, d + 1); heartOn(pen, lerp(x0, x1, .95) + d * 2, lerp(y0, y1, .95), 5.6, a2 - 10, 1); heartOn(pen, lerp(x1, x2, .62), lerp(y1, y2, .62), 4.6, a2 + 14, 2); } }
    else { pen.limb(P(path()), s.limb * .94, k.skin, { skin: 1 }); pen.fill(hand, k.skin, pen.id === 'sticker' ? { g: [hx, hy, s.hand] } : { g: [hx, hy, s.hand * 1.1], skin: 1 }); if (pen.id === 'sticker' && !pen.sil) { c.strokeStyle = k.skin; c.lineWidth = s.limb * .8; c.stroke(P(`M ${lerp(x1, x2, .7)} ${lerp(y1, y2, .7)} L ${x2} ${y2}`)); }
      if (wear === 'blouse') { pen.limb(P(`M ${x0} ${y0} L ${lerp(x0, x1, .5)} ${lerp(y0, y1, .5)} Q ${x1} ${y1} ${lerp(x1, x2, .3)} ${lerp(y1, y2, .3)}`), s.limb * 1.24, top); flowerOn(pen, lerp(x0, x1, .35), lerp(y0, y1, .35), 6.5, d * 20, 1 + d); flowerOn(pen, lerp(x0, x1, .95), lerp(y0, y1, .95), 6.5, d * 50, 1); }
      else pen.limb(P(`M ${x0} ${y0} L ${lerp(x0, x1, wear === 'brush' ? .72 : .52)} ${lerp(y0, y1, wear === 'brush' ? .72 : .52)}`), s.limb * 1.2, top);
      if (k.sleeves === 'puff') pen.fill(oval(lerp(x0, x1, .3), lerp(y0, y1, .3), s.limb * .86, s.limb * .8), top, { g: [x0, y0, s.limb] });
      if (wear === 'brush' && !pen.sil) { const t1 = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(t1), ny = Math.cos(t1), w = s.limb * .56; c.save(); [[.12, 3.6, 1], [.27, 2.6, 0], [.41, 4.2, 2], [.52, 2.4, 1], [.67, 2.8, 0], [.8, 3.4, 2]].forEach(([t, h, col]) => { const x = lerp(x0, x1, t * .98), y = lerp(y0, y1, t * .98), b = Math.cos(t1) * 2.4, e = Math.sin(t1) * 2.4; c.strokeStyle = [BRUSH_RUST, BRUSH_BLUE, BRUSH_BLACK][col]; c.lineWidth = h; c.lineCap = 'butt'; c.stroke(P(`M ${x + nx * w} ${y + ny * w} Q ${x + b} ${y + e} ${x - nx * w} ${y - ny * w}`)); }); c.restore(); } }
    if (k.watch && d > 0 && !pen.sil && !doc && !LONG[wear]) { const nx = -Math.sin(th), ny = Math.cos(th), wx = lerp(x1, x2, .72), wy = lerp(y1, y2, .72), w = s.limb * .46; pen.line(P(`M ${wx + nx * w} ${wy + ny * w} L ${wx - nx * w} ${wy - ny * w}`), 6, '#1b1a20'); pen.line(P(`M ${wx + nx * 3} ${wy + ny * 3} L ${wx - nx * 3} ${wy - ny * 3}`), 3.4, '#5a7fd0'); } 
}
function headArt(pen, k, W, H, q) {
  const s = pen.s;
  const er = W * .17 * k.ears, earY = H * .14 - q.nod * H * .06; for (const d of [-1, 1]) { const x = d * W * .99 - q.turn * W * .07; pen.fill(oval(x, earY, er, er * 1.15), k.skin, { g: [x, earY, er], skin: 1 }); if (!pen.sil) pen.line(P(`M ${x + d * er * .35} ${earY - er * .4} Q ${x - d * er * .5} ${earY - er * .2} ${x + d * er * .1} ${earY + er * .5}`), W * .03, mix(k.skin, s.deep, .32)); }
  const ch = k.cheeks; pen.fill(S(W, H, `M 0 -1 C .62 -1 1 -.6 1 -.04 C 1 .26 ${.98 * ch} .42 ${.9 * ch} .6 C ${.76 * ch} .9 .4 1.02 0 1.02 C -.4 1.02 ${-.76 * ch} .9 ${-.9 * ch} .6 C ${-.98 * ch} .42 -1 .26 -1 -.04 C -1 -.6 -.62 -1 0 -1 Z`), k.skin, { g: [0, 0, W], skin: 1 });
  if (k.stubble && !k.shaved && !pen.sil) { const c = pen.c; c.save(); c.clip(S(W, H, 'M -.98 .3 C -.9 .62 -.76 .9 -.4 1 C -.2 1.03 .2 1.03 .4 1 C .76 .9 .9 .62 .98 .3 C .84 .36 .7 .5 .56 .6 C .44 .42 .2 .42 0 .43 C -.2 .42 -.44 .42 -.56 .6 C -.7 .5 -.84 .36 -.98 .3 Z')); c.fillStyle = alpha(mix(k.hair, k.skin, .3), .1); c.fillRect(-W, 0, W * 2, H * 1.1); c.fillStyle = alpha(k.hair, .28); let n = 11; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 190; i++) { const x = (rnd() * 2 - 1) * W, y = H * (.3 + rnd() * .75); c.fillRect(x, y, 1, 1.7); } c.restore(); }
}
const star = (x, y, r, a = 0) => { let d = ''; for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .5 : r, b = i * Math.PI / 5 - Math.PI / 2 + a; d += `${i ? 'L' : 'M'} ${(x + Math.cos(b) * q).toFixed(2)} ${(y + Math.sin(b) * q).toFixed(2)} `; } return P(d + 'Z'); };
/* What a suit adds to the plain top and trousers. */
function suitArt(pen, outfit, neckY, hipY, sh, hp, T) {
  const c = pen.c, s = pen.s, flat = { flat: 1 }, at = (x, y) => [x * lerp(sh, hp, y), neckY + T * y];
  if (outfit === 'pyjamas') {
    [[-.6, .3], [.5, .24], [-.3, .58], [.66, .54], [-.72, .84], [.36, .82]].forEach(([x, y], i) => pen.fill(star(...at(x, y), i % 2 ? 4.6 : 6, i), i % 3 ? '#fff3c4' : '#ffd95e', flat));
    pen.line(P(`M 0 ${neckY + 8} V ${hipY - 8}`), 1.8, '#5d8fc4'); for (const y of [.26, .5, .74]) pen.fill(oval(0, neckY + T * y, 3.6), '#fff', flat);
    for (const d of [-1, 1]) pen.fill(P(`M 0 ${neckY + 14} L ${d * sh * .2} ${neckY - 3} L ${d * sh * .66} ${neckY - 1} L ${d * sh * .5} ${neckY + 17} Z`), '#a9cdf0', flat);
  }
  if (outfit === 'hero') {
    pen.fill(oval(0, neckY + T * .42, sh * .5), '#ffc93c', flat); pen.fill(star(0, neckY + T * .43, sh * .4), '#fffdf4', flat);
    pen.fill(P(`M ${-hp * .99} ${hipY - 17} Q 0 ${hipY - 10} ${hp * .99} ${hipY - 17} L ${hp} ${hipY - 6} Q 0 ${hipY + 2} ${-hp} ${hipY - 6} Z`), '#ffc93c', flat); pen.fill(oval(0, hipY - 8, 8), '#fffdf4', flat);
  }
  if (outfit === 'pirate') {
    c.save(); c.clip(P(`M ${-sh * 1.02} ${neckY} H ${sh * 1.02} L ${hp} ${hipY - 9} H ${-hp} Z`)); for (let y = .1; y < 1; y += .17) pen.line(P(`M ${-hp * 1.1} ${neckY + T * y} Q 0 ${neckY + T * y + 7} ${hp * 1.1} ${neckY + T * y}`), T * .075, '#dd4b45'); c.restore();
    for (const d of [-1, 1]) pen.fill(P(`M ${d * sh * .4} ${neckY - 1} L ${d * sh} ${neckY + 2} Q ${d * (sh + 4)} ${neckY + T * .5} ${d * hp * 1.03} ${hipY - 6} L ${d * hp * .56} ${hipY - 4} Q ${d * sh * .4} ${neckY + T * .5} ${d * sh * .4} ${neckY - 1} Z`), '#3b3148', flat);
    pen.fill(P(`M ${-hp} ${hipY - 17} Q 0 ${hipY - 10} ${hp} ${hipY - 17} L ${hp} ${hipY - 5} Q 0 ${hipY + 3} ${-hp} ${hipY - 5} Z`), '#8a5636', flat); pen.line(P(`M -7 ${hipY - 14} h 14 v 11 h -14 Z`), 3, '#ffc93c');
  }
  if (outfit === 'royal') {
    pen.fill(P(`M ${-hp * .9} ${hipY - 20} Q 0 ${hipY - 13} ${hp * .9} ${hipY - 20} V ${hipY - 10} Q 0 ${hipY - 3} ${-hp * .9} ${hipY - 10} Z`), '#ffc93c', flat); for (const y of [.36, .56]) pen.fill(oval(0, neckY + T * y, 3.6), '#ffc93c', flat);
    for (const d of [-1, 1]) {
      pen.fill(P(`M ${d * sh * .3} ${neckY - 2} Q ${d * (sh + 3)} ${neckY - 2} ${d * (sh + 3)} ${neckY + 12} L ${d * hp * 1.22} ${hipY + 20} Q ${d * hp * .9} ${hipY + 26} ${d * hp * .5} ${hipY + 25} Q ${d * hp * .52} ${neckY + T * .5} ${d * sh * .3} ${neckY - 2} Z`), '#b8354f', { g: [d * sh * .6, neckY + T * .5, T * .5] });
      const edge = `M ${d * sh * .34} ${neckY + 2} Q ${d * hp * .55} ${neckY + T * .5} ${d * hp * .5} ${hipY + 22}`; pen.line(P(edge), 11, '#fffaf0');
      for (const u of [.2, .42, .64, .86]) { const v = 1 - u, x = v * v * sh * .34 + 2 * v * u * hp * .55 + u * u * hp * .5, y = v * v * (neckY + 2) + 2 * v * u * (neckY + T * .5) + u * u * (hipY + 22); pen.fill(oval(d * x, y, 2, 3), '#3b3148', flat); }
    }
    pen.fill(P(`M ${-sh * 1.04} ${neckY + 9} Q ${-sh} ${neckY - 5} 0 ${neckY - 3} Q ${sh} ${neckY - 5} ${sh * 1.04} ${neckY + 9} Q ${sh * .5} ${neckY + 21} 0 ${neckY + 18} Q ${-sh * .5} ${neckY + 21} ${-sh * 1.04} ${neckY + 9} Z`), '#fffaf0', flat); for (const x of [-.7, -.3, .3, .7]) pen.fill(oval(x * sh, neckY + 10, 2, 3), '#3b3148', flat);
    pen.fill(oval(0, neckY + 15, 6), '#ffc93c', flat);
  }
}
function capeArt(pen) { const s = pen.s, y = -s.leg - s.torso, sh = s.shoulder, hp = s.hip, b = -s.leg * .42; pen.fill(P(`M ${-sh * .8} ${y + 2} H ${sh * .8} C ${sh * 1.3} ${y + 30} ${hp * 1.5} ${b - 50} ${hp * 1.62} ${b} Q ${hp * 1.2} ${b + 12} ${hp * .8} ${b + 2} Q ${hp * .4} ${b + 14} 0 ${b + 3} Q ${-hp * .4} ${b + 14} ${-hp * .8} ${b + 2} Q ${-hp * 1.2} ${b + 12} ${-hp * 1.62} ${b} C ${-hp * 1.5} ${b - 50} ${-sh * 1.3} ${y + 30} ${-sh * .8} ${y + 2} Z`), '#ffb92e', { g: [0, lerp(y, b, .5), hp * 1.6] }); }
/* Hats sit on top of the hair; W and H are half the head, so pets can wear them too. */
function hatArt(pen, outfit, W, H) {
  const flat = { flat: 1 };
  if (outfit === 'pyjamas') {
    pen.fill(S(W, H, 'M -.98 -.6 C -1 -1.34 -.5 -1.72 .1 -1.68 C .86 -1.62 1.36 -1.16 1.44 -.5 C 1.3 -.46 1.22 -.5 1.16 -.58 C 1.1 -.86 1 -.96 .9 -1 L .98 -.6 Z'), '#7fb0e0', { g: [0, -H * 1.1, W] });
    for (const [x, y, z, a] of [[-.5, -1.12, .13, 0], [.06, -1.36, .1, 1], [.42, -1.02, .13, 2], [1.02, -1.14, .09, 3]]) pen.fill(star(x * W, y * H, z * W, a), '#fff3c4', flat);
    pen.limb(S(W, H, 'M -.94 -.62 Q 0 -1.02 .94 -.62'), W * .24, '#fffaf0'); pen.fill(oval(W * 1.31, -H * .4, W * .19), '#fffaf0', {});
  }
  if (outfit === 'pirate') {
    pen.fill(S(W, H, 'M -1.34 -.62 C -1.36 -.86 -1.12 -.98 -.94 -1.06 C -.7 -1.62 -.36 -1.78 0 -1.78 C .36 -1.78 .7 -1.62 .94 -1.06 C 1.12 -.98 1.36 -.86 1.34 -.62 C .8 -.88 -.8 -.88 -1.34 -.62 Z'), '#33293f', { g: [0, -H * 1.2, W * 1.2] });
    pen.line(S(W, H, 'M -1.24 -.7 C -.76 -.95 .76 -.95 1.24 -.7'), W * .06, '#ffc93c'); pen.fill(heart(0, -H * 1.3, W * .23), '#fffaf0', flat);
  }
  if (outfit === 'royal') {
    pen.fill(S(W, H, 'M -.66 -.86 L -.82 -1.52 L -.4 -1.24 L 0 -1.72 L .4 -1.24 L .82 -1.52 L .66 -.86 Q 0 -1.04 -.66 -.86 Z'), '#ffc93c', { g: [0, -H * 1.2, W * .8] });
    for (const [x, y, z, col] of [[-.82, -1.54, .08, '#fffaf0'], [0, -1.74, .09, '#fffaf0'], [.82, -1.54, .08, '#fffaf0'], [0, -1.16, .12, '#e2413c'], [-.4, -1.08, .09, '#3f9ad6'], [.4, -1.08, .09, '#3f9ad6']]) pen.fill(oval(x * W, y * H, z * W), col, flat);
  }
}
/* The hero's mask, under the eyes. */
function maskArt(pen, W, H, gap = .43, eye = .1) {
  c0(pen, H * eye); pen.fill(S(W, H, 'M -.96 -.06 C -.94 -.4 -.52 -.42 -.2 -.28 Q 0 -.2 .2 -.28 C .52 -.42 .94 -.4 .96 -.06 C .92 .32 .52 .4 .2 .22 Q 0 .1 -.2 .22 C -.52 .4 -.92 .32 -.96 -.06 Z'), '#e2413c', { flat: 1 });
  for (const m of [-1, 1]) pen.fill(oval(m * gap * W, 0, W * .22, H * .25), '#fffaf0', { flat: 1 }); pen.c.restore();
}
const c0 = (pen, y) => { pen.c.save(); pen.c.translate(0, y); };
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
/* grown-ups: longer legs, trunk and arms under a head as big as a child's */
const ADULT = { headW: 70, leg: 86, torso: 106, shoulder: 37, hip: 43, limb: 20, legW: 25, hand: 12.5, arm: [47, 45], reach: .14 };
const gameStyle = (id, size = 1, adult = false) => { const s = adult ? { ...STYLES[id], ...ADULT, ...adult } : STYLES[id], headH = s.headW * HEAD_H / HEAD_W; return { ...s, id, headH, unit: size * 650 / (s.leg + s.torso + headH * 2.12), hs: HEAD_W / s.headW }; };

const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const T = (x, y) => [1, 0, 0, 1, x, y], Z = (x, y = x) => [x, 0, 0, y, 0, 0], Rot = r => { const c = Math.cos(r), s = Math.sin(r); return [c, s, -s, c, 0, 0]; };
const chain = (...ms) => ms.reduce(mul);

ANIMS.nod = { name: 'Nod', dur: .8, t: { nod: [[0, 0], [.2, 1], [.4, 0], [.6, 1], [.8, 0]], hy: [[0, 0], [.2, 5], [.4, 0], [.6, 5], [.8, 0]], squash: [[0, 0], [.2, -.02], [.4, 0], [.6, -.02], [.8, 0]], happy: [[0, 1], [.76, 1], [.8, 0]] } };
/* seconds at which play()'s `at` fires; dance repeats between two equal moments until stop() */
const FIRE = { sneeze: 1.5 }, LOOP = { dance: [.8, 2.4] };
const FLAGS = new Set(['teeth', 'open', 'happy', 'squeeze', 'frontL', 'frontR']), SWAY = new Set(['hr', 'turn', 'rot', 'squash', 'nod']);
const EYES = { open: {}, closed: { open: 0 }, happy: { happy: 1 } };
const MOUTH = { smile: {}, open: { mOpen: .8, mWide: 1 }, ooh: { smile: 0, mOpen: .5, mWide: .5 }, teeth: { teeth: 1 }, sad: { smile: -.7, mWide: .65, mOpen: 0 } };

/* Parts that don't change shape are painted once at screen size, then copied. */
const baked = new Map(); let bakedBytes = 0;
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
  baked.set(key, b = { cv, x, y, w: cv.width / k, h: cv.height / k }); bakedBytes += cv.width * cv.height * 4;
  // A screen full of small people needs far more than 80 parts: with too few kept, every frame paints them all again.
  while (baked.size > 80 && (bakedBytes > 40e6 || baked.size > 600)) { const [old, o] = baked.entries().next().value; baked.delete(old); bakedBytes -= o.cv.width * o.cv.height * 4; }
  return b;
}
const stamp = (c, b) => c.drawImage(b.cv, b.x, b.y, b.w, b.h);
const FACE_ANCHORS = new Set(['nose', 'mouth', 'teeth', 'cheekL', 'cheekR', 'eyeL', 'eyeR']);

function makeDef(kid) {
  const def = { format: 1, id: kid.id, kid, palette: { skin: kid.skin, hair: kid.hair, iris: kid.eye, top: kid.top, bottom: kid.bottom, shoes: kid.shoes, accent: '#FFC93C', lips: '#C9515F' }, style: 'paper' };
  const s = gameStyle(def.style, kid.size, kid.adult), u = s.unit, k = kid, hip = -s.leg, hx = (x, y) => [x * HEAD_W, HEAD_Y + y * HEAD_H], ex = .43 * k.eyeGap * k.faceW;
  const head = (x, y) => ({ part: 'head', at: hx(x, y) }), a = { nose: head(0, .34), mouth: head(0, .6), teeth: head(0, .6), chin: head(0, .96), cheekL: head(-.62 * k.faceW, .43), cheekR: head(.62 * k.faceW, .43), forehead: head(0, -.47), eyeL: head(-ex, .1), eyeR: head(ex, .1), hairTop: head(0, -1.18) };
  a.belly = { part: 'torso', at: [0, (hip - s.torso * .3) * u] };
  for (const [n, d] of [['L', -1], ['R', 1]]) { const j = armJoints(s, k, REST, d), l = Math.hypot(j[4] - j[2], j[5] - j[3]);
    a['elbow' + n] = { part: 'fore' + n, at: [(j[2] + (j[4] - j[2]) * .12) * u, (j[3] + (j[5] - j[3]) * .12) * u] };
    a['hand' + n] = { part: 'fore' + n, at: [(j[4] + (j[4] - j[2]) / l * s.hand * .35) * u, (j[5] + (j[5] - j[3]) / l * s.hand * .35) * u] };
    a['knee' + n] = { part: 'leg' + n, at: [d * s.hip * .53 * u, hip * .46 * u] }; }
  def.anchors = a; return def;
}

/* The family who live in the games. */
export const FAMILY = [
  { id: 'big', skin: '#f8d6bf', hair: '#d8b47c', hairStyle: 'braids', eye: '#6090b8', faceW: .96, cheeks: 1, eyeSize: 1, eyeGap: .98, ears: 1.2, nose: 1, brows: .8, freckles: false, glasses: false, wear: 'sweater', top: '#25222c', bottom: '#33506f', shoes: '#f2f1ee', socks: 'dots', size: 1, mood: { mOpen: .34, smile: 1.1 } },
  { id: 'little', skin: '#fadac5', hair: '#ecd096', hairStyle: 'wavy', eye: '#5f8db5', faceW: 1, cheeks: 1.1, eyeSize: 1.12, eyeGap: 1, ears: .9, nose: .95, brows: .7, freckles: false, glasses: false, wear: 'hoodie', top: '#4a5575', bottom: '#2f4a60', shoes: '#c5a3c4', socks: 'flowers', size: .88, mood: { mOpen: .24, smile: .9, mWide: .8, blush: .75 } },
  { id: 'mum', skin: '#f6cfb8', hair: '#4a3530', hairStyle: 'shoulder', eye: '#6f93ad', faceW: .98, cheeks: .98, eyeSize: .9, eyeGap: .98, ears: .7, nose: 1.05, brows: 1, freckles: false, glasses: false, lashes: true, wear: 'blouse', top: '#1d1c2a', bottom: '#2a2830', shoes: '#f0ece4', long: true, watch: true, size: 1.26, adult: { shoulder: 39, hip: 48, limb: 22 }, mood: { smile: .95 } },
  { id: 'dad', skin: '#f5cdb6', hair: '#6a4c39', hairStyle: 'short', eye: '#6a8ea6', faceW: .94, cheeks: .94, eyeSize: .84, eyeGap: .98, ears: 1.05, nose: 1.15, brows: 1.15, freckles: false, glasses: 'square', stubble: true, wear: 'brush', top: '#ece5da', bottom: '#3d5d7d', shoes: '#2b3040', long: true, watch: true, size: 1.36, adult: { shoulder: 40, hip: 40 }, mood: { smile: .95 } },
].map(makeDef);

/* Invented kids. To add one, add an entry; `skin hair eye top bottom shoes` are the colours. */
export { HAIRS, SUITS, hatArt, maskArt };
/** A pen for drawing clothes on their own, as pictures on a rail. */
export const paperPen = c => new Pen(c, 'paper');
const HATS = new Set(['pyjamas', 'pirate', 'royal']);
export const CAST = [
  { id: 'pip', ...KIDS.pip },
  { id: 'noor', ...KIDS.noor },
  { id: 'bo', ...KIDS.bo },
  { id: 'mila', name: 'Mila', skin: '#fbdcc4', hair: '#e9bd5c', hairStyle: 'bob', eye: '#5f8f55', faceW: .98, cheeks: 1.05, eyeSize: 1.05, eyeGap: 1, ears: .9, nose: .9, brows: .9, freckles: false, glasses: false, lashes: true, wear: 'tee', top: '#7a5fd0', bottom: '#38456b', shoes: '#ff9a3c' },
].map(makeDef);

/** What loose clothes can set and nobody has by themselves. */
const NAKED = { sleeves: '', boots: 0, trim: undefined };
let hairCtx; const hairProbe = () => hairCtx ??= document.createElement('canvas').getContext('2d');
export class Character {
  /** Point this at an object with a sneeze() to give the sneeze its sound: Character.sound = sfx */
  static sound = null;
  /** opts: x, y (feet), scale, still (no swaying), palette (colour overrides; tie is the hair tie, the colour of the top if not set), outfit ('', 'doctor', 'hair', or dressing up: 'pyjamas', 'hero', 'pirate', 'royal'; change it at any time), hairStyle (any key of HAIRS). tidy {l, r}: how brushed 'loose' hair is on each side of the screen, 0 messy to 1 smooth. wet {l, r}: the same for how wet it is, 0 dry to 1 soaked */
  constructor(def, { x = 0, y = 0, scale = 1, still = false, palette = {}, outfit = '', hairStyle = def.kid.hairStyle } = {}) {
    Object.assign(this, { def, x, y, scale, still, outfit, hairStyle }); // hairStyle can be changed at any time
    this.palette = { ...def.palette, ...palette }; this.style = gameStyle(def.style, def.kid.size, def.kid.adult);
    this.tidy = { l: 1, r: 1 }; this.wet = { l: 0, r: 0 }; this.face = {}; this.hide = new Set(); this.hooks = {}; this.m = {}; this.action = null; this.gaze = null;
    this.t = Math.random() * 10; this.blink = 1 + Math.random() * 3; this.look = { x: 0, y: 0 }; this.glance = [0, 0]; this.nextGlance = 1 + Math.random() * 2;
    this.sw = { s: 0, v: 0, l: 0, lv: 0 }; this.q = { ...REST }; this.from = null; this.mix = 1; this.res = 0;
    this.update(0);
  }
  play(name, { at, done } = {}) { this.action = { name, t: 0, at, done, fired: false }; this.from = this.q; this.mix = 0; }
  stop() { if (this.action) { this.action = null; this.from = this.q; this.mix = 0; } }
  /** Look at a point on the stage, or null to look ahead. */
  lookAt(p) { this.gaze = p; }

  update(dt) {
    this.t += dt; const t = this.t, idle = this.still ? 0 : 1, q = { ...REST, ...this.def.kid.mood, ...EYES[this.face.eyes], ...MOUTH[this.face.mouth] };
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

  /** The two rows of teeth of face.mouth = 'teeth', in the head units that hooks.face draws in. */
  get teethBox() { const s = this.style, [x, y] = this.def.anchors.teeth.at, w = s.headW * this.def.kid.faceW * .37 * s.hs, h = s.headH * s.hs; return { x: x - w, y: y - h * .135, w: w * 2, h: h * .31 }; }
  /** Is this point (head units, as in hooks.top) on hair? For clips and brushes. */
  onHair(x, y) {
    const s = this.style, k = { ...this.def.kid, hairStyle: this.hairStyle }, W = s.headW * k.faceW, H = s.headH, X = x / s.hs, Y = (y - HEAD_Y) / s.hs, c = hairProbe(), rest = { swing: 0, lift: 0, turn: 0, tidy: 1 };
    const pen = { c, s, id: s.id, sil: true, fill: p => { hit ||= c.isPointInPath(p, X, Y); }, line() {} }; let hit = false;
    hairFront(pen, k, W, H, rest); if (hit || (X / W) ** 2 + (Y / H) ** 2 < .95 || (Y > H * .8 && Math.abs(X) < W * .85)) return hit; // the back hair is behind the face and the body
    if (!['pigtails', 'bun', 'ponytail'].includes(k.hairStyle)) hairBack(pen, k, W, H, rest); return hit;
  }

  /** Loose clothes, made by dress() in clothes.js: { key, kid, back, body, neck, eyes, head }. `kid` replaces colours and wear, the rest
   *  are painters (pen, measures) that are kept as pictures under `key`. They go over an outfit, or over nothing but a vest. */
  clothes = null;
  /** hooks: behind (before everything), paint (on the skin, under the eyes), face (over the eyes, under the fringe), top (last). */
  draw(c, { shadow = true } = {}) {
    const q = this.q, s = this.style, p = this.palette, on = this.clothes, kid = this.kidNow = Object.assign(this.kidNow ?? {}, NAKED, this.def.kid, { skin: p.skin, hair: p.hair, eye: p.iris, top: p.top, tie: p.tie, bottom: this.def.kid.wear === 'dress' ? p.top : p.bottom, shoes: p.shoes, hairStyle: this.hairStyle, shaved: this.hide.has('stubble') }, on?.kid);
    const W = s.headW * kid.faceW, H = s.headH, fit = this.outfit, hs = kid.hairStyle;
    const tr = c.getTransform(), want = Math.hypot(tr.a, tr.b) * this.scale * s.unit * 1.1;
    if (want > this.res || want < this.res * .6) this.res = Math.pow(1.25, Math.ceil(Math.log(want) / Math.log(1.25))); // steps, so a growing kid doesn't repaint every frame
    const res = this.res, id = `${s.id}|${this.def.id}|${res.toFixed(3)}|`, part = (n, col, box, fn) => stamp(c, bake(id + n + col, box, res, x => fn(this.pen(x))));
    const within = (m, fn) => { c.save(); c.transform(...m); fn(c); c.restore(); }, hook = (n, m) => this.hooks[n] && within(m, this.hooks[n]);
    c.save();
    if (shadow) { const up = clamp(-q.y / 90, 0, .6) * -1 + 1, w = s.hip * 1.35 * s.unit * this.scale; c.fillStyle = 'rgba(45,20,70,.18)'; c.beginPath(); c.ellipse(this.x + q.x * s.unit * this.scale, this.y + 4 * this.scale, w * up, w * .15 * up, 0, 0, 7); c.fill(); }
    const at = { leg: s.leg, T: s.torso, sh: s.shoulder, hp: s.hip, hipY: -s.leg, neckY: -s.leg - s.torso, W, H, gap: .43 * kid.eyeGap };
    const worn = (n, box) => on?.[n] && part('on' + n + on.key, '', box, x => on[n](x, at)), around = [-s.hip * 3.4, at.neckY - s.torso, s.hip * 6.8, s.torso * 2 + s.leg + 12];
    hook('behind', this.m.head);
    if (on?.back) within(this.torso, () => { c.transform(1, 0, q.swing * .012, 1, 0, 0); worn('back', around); });
    // loose hair is cached per side in five steps of tidiness
    const halves = (n, fn) => { for (const d of ['l', 'r']) { const tidy = Math.round(clamp(this.tidy[d], 0, 1) * 4) / 4, wet = Math.round(clamp(this.wet[d], 0, 1) * 2) / 2, col = mix(kid.hair, '#3a2418', wet * .34); part(n + 'loose' + d + tidy + 'w' + wet, col, [d === 'l' ? -W * 1.75 : -W * .01, -H * 1.7, W * 1.76, H * 3.9], x => fn(x, { ...kid, hair: col }, { swing: 0, lift: 0, turn: 0, tidy, wet })); } };
    const pen = this.pen(c), hair = kid.hair + (kid.tie ?? kid.top);
    if (fit === 'hero') within(this.torso, () => { c.transform(1, 0, q.swing * .012, 1, 0, 0); part('cape', '', [-s.hip * 2, -s.leg - s.torso - 10, s.hip * 4, s.torso + s.leg + 20], capeArt); });
    if (!this.hide.has('hairBack')) within(this.headM, () => {
      if (hs === 'pigtails') for (const d of [-1, 1]) { c.save(); c.translate(d * W * .98, -H * .42); c.rotate((q.swing * .9 - d * q.lift * 40) * RAD); part('tail' + d, hair, [d > 0 ? -W * .3 : -W, -H * .5, W * 1.3, H * 1.8], x => pigtail(x, kid, W, H, d)); c.restore(); }
      else if (hs === 'bun') { c.translate(0, -H * 1.02 - q.lift * 8); c.rotate(q.swing * .5 * RAD); part('bun', hair, [-W * .6, -H * .8, W * 1.2, H * 1.1], x => topknot(x, kid, W, H)); }
      else if (hs === 'ponytail') { c.translate(0, -H * .98 - q.lift * 8); c.rotate(q.swing * .8 * RAD); part('pony', hair, [-W * .3, -H * .7, W * 2.1, H * 2.5], x => ponytail(x, kid, W, H)); }
      else if (hs === 'loose') { c.transform(1, 0, q.swing * .009, 1 - q.lift * .3, 0, 0); halves('back', (x, k, r) => hairBack(x, k, W, H, r)); }
      else if (['bob', 'long', 'curly', 'braids', 'wavy', 'shoulder'].includes(hs)) { c.transform(1, 0, q.swing * .009, 1 - q.lift * .3, 0, 0); part('back' + hs, kid.hair, [-W * 1.7, -H * 1.6, W * 3.4, H * 4.2], x => hairBack(x, kid, W, H, { swing: 0, lift: 0 })); }
    });
    within(this.base, () => { const cx = Math.sin(q.rot * RAD) * -s.torso * .4; legArt(pen, kid, fit, -1, q.lL, cx); legArt(pen, kid, fit, 1, q.lR, cx); });
    within(this.torso, () => {
      const top = -s.leg - s.torso; part('torso' + fit + kid.wear, kid.top + kid.bottom + kid.skin, [-s.hip * 1.5, top - 10, s.hip * 3, s.torso + s.leg * .3 + 34], x => torsoArt(x, kid, fit)); worn('body', around);
      if (!q.frontL) armArt(pen, kid, q, fit, -1); if (!q.frontR) armArt(pen, kid, q, fit, 1);
      worn('neck', around);
    });
    within(this.headM, () => part('head' + (kid.stubble ? kid.shaved ? 'shaved' : 'stubble' : ''), kid.skin + kid.hair, [-W * 1.35, -H * 1.1, W * 2.7, H * 2.3], x => headArt(x, kid, W, H, REST)));
    hook('paint', this.m.face);
    if (fit === 'hero') within(this.headM, () => { c.translate(q.turn * W * .2, q.nod * H * .13); maskArt(pen, W, H, .43 * kid.eyeGap); });
    within(this.headM, () => face(pen, kid, W, H, q));
    hook('face', this.m.face);
    if (on?.eyes) within(this.headM, () => { c.translate(q.turn * W * .2, q.nod * H * .13); worn('eyes', [-W * 1.4, -H, W * 2.8, H * 2]); });
    within(this.headM, () => {
      if (!this.hide.has('hairFront')) { c.save(); c.transform(1, 0, q.swing * .002, 1, 0, 0); if (hs === 'loose') halves('front', (x, k, r) => hairFront(x, k, W, H, r)); else part('front' + hs, hair + (hs === 'wisps' || hs === 'pigtails' ? kid.skin : ''), [-W * 1.4, -H * 1.65, W * 2.8, hs === 'braid' ? H * 3.9 : H * 2.95], x => hairFront(x, kid, W, H, { swing: 0, lift: 0, turn: 0 })); c.restore(); }
      if (fit === 'doctor') headband(pen, W, H, q); else if (HATS.has(fit)) part('hat' + fit, '', [-W * 1.6, -H * 1.95, W * 3.2, H * 1.9], x => hatArt(x, fit, W, H));
      worn('head', [-W * 2, -H * 3, W * 4, H * 3.6]);
    });
    if (q.frontL || q.frontR) within(this.torso, () => { if (q.frontL) armArt(pen, kid, q, fit, -1); if (q.frontR) armArt(pen, kid, q, fit, 1); });
    hook('top', this.m.head);
    c.restore();
  }
  pen(c) { const p = new Pen(c, this.style.id); p.s = this.style; return p; }
}

/* ======================================================================================
   Pets. Same way of working as Character: new Pet(def, { x, y, scale, still, flip }), update(dt), draw(c, { shadow }),
   play(name, { at, done }), stop(), lookAt(point), at(anchor), hit(x, y), hooks { paint, top } in head space (head centre 0,0).
   Space: feet at (0,0), facing right (flip: true faces left), same scale as the kids. pet.sit = true makes it sit.
   ====================================================================================== */
const PET_REST = { x: 0, y: 0, squash: 0, pitch: 0, hr: 0, hx: 0, hy: 0, turn: 0, nod: 0, tail: 0, curl: 0, earL: 0, earR: 0, fl: 0, fr: 0, bl: 0, br: 0, open: 1, happy: 0, squeeze: 0, mouth: 0, tongue: 0, lookX: 0, lookY: 0, sit: 0 };
const PET_ANIMS = {
  cheer: { dur: 1.8, t: { y: [[0, 0], [.18, 0], [.42, -95], [.68, 0, 'snap'], [.86, 0], [1.1, -95], [1.36, 0, 'snap'], [1.8, 0]], squash: [[0, 0], [.16, -.14], [.3, .1], [.55, .03], [.68, 0], [.77, -.14], [.98, .1], [1.36, 0], [1.45, -.12], [1.8, 0]], pitch: [[0, 0], [.35, -13], [.68, 4], [.86, 0], [1.05, -13], [1.36, 4], [1.8, 0]],
    fl: [[0, 0], [.35, -42], [.68, 0], [1.05, -42], [1.36, 0]], fr: [[0, 0], [.35, -58], [.68, 0], [1.05, -58], [1.36, 0]], bl: [[0, 0], [.35, 34], [.68, 0], [1.05, 34], [1.36, 0]], br: [[0, 0], [.35, 22], [.68, 0], [1.05, 22], [1.36, 0]], happy: [[0, 1], [1.7, 1], [1.72, 0]], mouth: [[0, 0], [.2, 1], [1.5, 1], [1.8, 0]], tongue: [[0, 0], [.2, 1], [1.5, 1], [1.8, 0]] } },
  sneeze: { dur: 2.6, t: { hr: [[0, 0], [.35, -8], [.55, -5], [1, -17], [1.12, 20, 'snap'], [1.5, 6], [1.9, 0]], hy: [[0, 0], [1, -10], [1.12, 26, 'snap'], [1.7, 0]], squash: [[0, 0], [1, .05], [1.13, -.13, 'snap'], [1.5, 0]], y: [[0, 0], [1.08, 0], [1.22, -20], [1.36, 0]], open: [[0, 1], [.5, .8], [.75, 0], [1.6, 0], [1.7, 1]], squeeze: [[0, 0], [1.04, 0], [1.06, 1], [1.5, 1], [1.52, 0]], mouth: [[0, 0], [.4, .4], [1, .9], [1.3, .3], [1.6, 0]],
    earL: [[0, 0], [1, 16], [1.12, -34, 'snap'], [1.8, 0]], earR: [[0, 0], [1, 16], [1.12, -34, 'snap'], [1.8, 0]], tail: [[0, 0], [1, 16], [1.14, -30, 'snap'], [1.8, 0]] } },
  wave: { dur: 2, t: { fr: [[0, 0], [.25, -88], [.5, -58], [.75, -92], [1, -58], [1.25, -92], [1.55, -60], [1.9, 0]], hr: [[0, 0], [.3, -8], [1.6, -8], [2, 0]], happy: [[0, 1], [1.8, 1], [1.82, 0]], mouth: [[0, 0], [.2, .6], [1.6, .6], [2, 0]] } },
  giggle: { dur: 1.3, t: { squash: [[0, 0], [.15, -.05], [.3, .03], [.45, -.05], [.6, .03], [.75, -.05], [.9, .02], [1.2, 0]], hr: [[0, 0], [.2, 9], [.5, -8], [.8, 9], [1.2, 0]], happy: [[0, 1], [1.2, 1], [1.22, 0]], mouth: [[0, 0], [.15, .7], [1, .7], [1.3, 0]], tongue: [[0, 0], [.15, 1], [1, 1], [1.3, 0]] } },
  oops: { dur: 1.7, t: { hr: [[0, 0], [.3, 19], [1.2, 19], [1.6, 0]], earL: [[0, 0], [.3, 14], [1.2, 14], [1.6, 0]], earR: [[0, 0], [.3, -26], [1.2, -26], [1.6, 0]], tail: [[0, 0], [.3, -26], [1.2, -26], [1.7, 0]] } },
  nod: { dur: .8, t: { hy: [[0, 0], [.2, 10], [.4, 0], [.6, 10], [.8, 0]], nod: [[0, 0], [.2, 1], [.4, 0], [.6, 1], [.8, 0]], happy: [[0, 1], [.76, 1], [.8, 0]] } },
  talk: { dur: .9, t: { mouth: [[0, 0], [.12, 1], [.3, .2], [.45, 1], [.7, 0]], hr: [[0, 0], [.12, -9], [.3, -3], [.45, -9], [.8, 0]], hy: [[0, 0], [.12, -6], [.3, 0], [.45, -6], [.8, 0]] } },
  walk: { dur: 9, t: { fl: [[0, -24], [.35, 24], [.7, -24]], br: [[0, -22], [.35, 22], [.7, -22]], fr: [[0, 24], [.35, -24], [.7, 24]], bl: [[0, 22], [.35, -22], [.7, 22]], y: [[0, 0], [.17, -7], [.35, 0], [.52, -7], [.7, 0]], hy: [[0, 0], [.17, 4], [.35, 0], [.52, 4], [.7, 0]] } },
  dance: { dur: 9, t: { y: [[0, 0], [.2, -26], [.4, 0], [.6, -26], [.8, 0]], pitch: [[0, 0], [.2, -7], [.4, 0], [.6, 7], [.8, 0]], hr: [[0, 0], [.2, 11], [.4, 0], [.6, -11], [.8, 0]], fl: [[0, 0], [.2, -32], [.4, 0], [.8, 0]], fr: [[0, 0], [.4, 0], [.6, -32], [.8, 0]], bl: [[0, 0], [.2, 20], [.4, 0], [.8, 0]], br: [[0, 0], [.4, 0], [.6, 20], [.8, 0]], happy: [[0, 1], [9, 1]], mouth: [[0, .6], [9, .6]] } },
};
const PET_FIRE = { sneeze: 1.1, talk: .1 }, PET_LOOP = { walk: .7, dance: .8 };

/* Every measure of an animal: legs, trunk, head, tail and coat. */
export const PETS = [
  { id: 'cat', kind: 'cat', leg: 92, axis: 128, sx: 62, hx: -72, legW: 31, head: [104, -92], W: 80, H: 66, tailAt: [-100, -26], tailLen: 215, tailW: 13, lean: -96, wag: 8, speed: 1.6,
    coat: { fur: '#7d7264', dark: '#2c2829', light: '#c9bba4', white: '#fbf8f2', iris: '#a9b45e', inner: '#d79c92', nose: '#b9756c', collar: '#e2342f' } },
  { id: 'dog', kind: 'dog', leg: 142, axis: 192, sx: 84, hx: -98, legW: 38, head: [128, -122], W: 80, H: 78, tailAt: [-126, -34], tailLen: 190, tailW: 30, lean: -128, wag: 22, speed: 7,
    coat: { fur: '#2b282e', dark: '#1d1b20', light: '#c9c4c1', white: '#fbf8f2', iris: '#7a4a2a', inner: '#6b5a58', nose: '#141217', tan: '#8a5a3a', grey: '#6d6870' } },
];

const TRUNK = {
  cat: 'M -112 -6 C -116 -46 -74 -56 -26 -52 C 14 -49 44 -60 78 -52 C 104 -42 108 6 86 36 C 62 56 -10 40 -56 44 C -94 46 -110 26 -112 -6 Z',
  dog: 'M -140 -8 C -144 -54 -96 -62 -40 -58 C 14 -56 50 -74 92 -70 C 132 -58 138 10 112 50 C 90 78 44 70 10 50 C -20 36 -60 36 -88 46 C -124 50 -138 28 -140 -8 Z',
};
function trunkArt(pen, d) {
  const c = pen.c, k = d.coat, p = P(TRUNK[d.kind]);
  pen.fill(p, k.fur, { g: [0, 0, 90] }); c.save(); c.clip(p);
  if (d.kind === 'cat') {
    pen.fill(P('M -130 -80 H 120 V -34 C 70 -26 40 -34 0 -32 C -50 -28 -90 -30 -130 -10 Z'), k.dark, { flat: 1 });
    for (const [x, l, b] of [[-88, 48, 7], [-64, 58, 5], [-38, 50, 8], [-12, 58, 5], [14, 48, 8], [40, 56, 6], [64, 40, 5]]) pen.fill(P(`M ${x - 9} -36 C ${x - 6 + b} ${-36 + l * .5} ${x - 4 - b * .3} ${-36 + l * .8} ${x + b * .4} ${-36 + l} C ${x + 7} ${-36 + l * .7} ${x + 7 + b} ${-36 + l * .4} ${x + 9} -36 Z`), k.dark, { flat: 1 });
    pen.fill(P('M 84 -34 C 112 -20 112 24 82 44 C 66 30 66 -10 84 -34 Z'), k.white, { flat: 1 });
  } else {
    pen.fill(P('M 98 -50 C 140 -40 142 20 110 60 C 96 68 84 60 86 44 C 78 20 82 -20 98 -50 Z'), k.white, { flat: 1 });
    for (const [x, y] of [[-96, -30], [-60, -38], [-20, -34], [24, -40]]) pen.line(P(`M ${x} ${y} q 9 6 20 5`), 3, mix(k.fur, '#ffffff', .13));
  }
  c.restore();
}
/* one leg, hanging from (0,0) down to the ground; far legs are a shade darker */
function petLeg(pen, d, front, far) {
  const k = d.coat, w = d.legW, L = d.leg + 4, sh = v => far ? mix(v, '#2a1a30', .2) : v, foot = L - 9;
  if (d.kind === 'cat') { pen.limb(P(`M 0 -6 Q ${front ? 3 : -8} ${L * .5} 0 ${foot - 8}`), w, sh(k.fur), { skin: 1 });
    for (let i = 0; i < 4; i++) { const y = L * (.16 + i * .17); pen.line(P(`M ${-w * .4 - (front ? 0 : 3)} ${y} Q 0 ${y + 7} ${w * .4 - (front ? 0 : 3)} ${y - 1}`), 6, sh(k.dark)); }
    if (!front) pen.limb(P(`M -1 ${L * .74} L 0 ${foot - 6}`), w * .9, sh(k.white), { flat: 1 }); }
  else { pen.limb(P(`M 0 -8 Q ${front ? 3 : -13} ${L * .45} 0 ${foot - 8}`), w, sh(k.fur), { skin: 1 });
    pen.limb(P(`M -1 ${L * (front ? .5 : .68)} L 0 ${L * .82}`), w * .84, sh(k.tan), { flat: 1 }); pen.limb(P(`M 0 ${L * (front ? .66 : .84)} L 0 ${foot - 6}`), w * .94, sh(k.white), { flat: 1 });
    if (front) for (const [x, y] of [[-6, .72], [7, .79], [-2, .87], [5, .69]]) pen.fill(oval(x, L * y, 1.9), sh('#a9a3a6'), { flat: 1 }); }
  pen.fill(P(`M ${-w * .55} ${foot + 9} C ${-w * .7} ${foot - 12} ${-w * .3} ${foot - 16} ${w * .1} ${foot - 15} C ${w * .7} ${foot - 14} ${w * .95} ${foot - 2} ${w * .82} ${foot + 9} Z`), sh(k.white), {});
  for (const x of [.3, .55]) pen.line(P(`M ${w * x} ${foot + 7} v -6`), 2, mix(k.white, '#6b5560', .4));
}
function haunch(pen, d) { const k = d.coat, r = d.kind === 'cat' ? 44 : 60; pen.fill(oval(0, 0, r * 1.05, r), k.fur, { g: [0, 0, r] }); if (d.kind === 'cat') for (const i of [0, 1, 2]) pen.line(P(`M ${-24 + i * 16} -30 Q ${-34 + i * 20} -4 ${-22 + i * 18} 22`), 7, k.dark); }
/* a tail is a bent line of points; its outline is that line made thick */
function petTail(pen, d, q, t) {
  const n = 12, pts = [[0, 0]], seg = d.tailLen / n, k = d.coat; let a = d.lean + q.tail;
  for (let i = 1; i <= n; i++) { const u = i / n; a += (d.kind === 'cat' ? (u > .72 ? 24 : 1.5) : 6.5) + q.curl * u + Math.sin(t * d.speed - u * 2.4) * d.wag * u * .32; const p = pts[i - 1]; pts.push([p[0] + Math.cos(a * RAD) * seg, p[1] + Math.sin(a * RAD) * seg]); }
  const wide = u => d.kind === 'cat' ? d.tailW * (1.05 - u * .22) : d.tailW * (.42 + Math.sin(Math.min(1, u * 1.08) * Math.PI * .86) * .78), edge = (i0, side) => { const o = []; for (let i = i0; i <= n; i++) { const A = pts[Math.max(0, i - 1)], B = pts[Math.min(n, i + 1)], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, w = wide(i / n) * side; o.push([pts[i][0] - (B[1] - A[1]) / l * w, pts[i][1] + (B[0] - A[0]) / l * w]); } return o; };
  const shape = i0 => { const p = new Path2D(), L = edge(i0, 1), R = edge(i0, -1).reverse(), [ex, ey] = pts[n], [px, py] = pts[n - 1], tip = [ex + (ex - px) * (d.kind === 'cat' ? .9 : 1.7), ey + (ey - py) * (d.kind === 'cat' ? .9 : 1.7)]; p.moveTo(...L[0]); for (let i = 1; i < L.length; i++) p.quadraticCurveTo(...L[i - 1], (L[i - 1][0] + L[i][0]) / 2, (L[i - 1][1] + L[i][1]) / 2); p.quadraticCurveTo(...L[L.length - 1], ...tip); p.quadraticCurveTo(...R[0], (R[0][0] + R[1][0]) / 2, (R[0][1] + R[1][1]) / 2); for (let i = 1; i < R.length; i++) p.lineTo(...R[i]); p.closePath(); return p; };
  pen.fill(shape(0), k.fur, {});
  if (d.kind === 'cat') { for (let i = 1; i < 9; i += 1.5) { const j = Math.floor(i), f = i - j, x = lerp(pts[j][0], pts[j + 1][0], f), y = lerp(pts[j][1], pts[j + 1][1], f), l = seg, nx = -(pts[j + 1][1] - pts[j][1]) / l, ny = (pts[j + 1][0] - pts[j][0]) / l, w = wide(i / n) * .86; pen.line(P(`M ${x - nx * w} ${y - ny * w} L ${x + nx * w} ${y + ny * w}`), 8, k.dark); } pen.fill(shape(9), k.dark, { flat: 1 }); }
  else { pen.fill(shape(7), k.white, { flat: 1 }); // a feathered edge between black and white
    const A = pts[7], B = pts[8], l = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / l, uy = (B[1] - A[1]) / l, w = wide(7 / n) * .98, z = new Path2D(); z.moveTo(A[0] - uy * w - ux * 3, A[1] + ux * w - uy * 3);
    for (let i = 0; i <= 8; i++) { const v = w - i * w / 4, o = i % 2 ? 24 : 2; z.lineTo(A[0] - uy * v + ux * o, A[1] + ux * v + uy * o); } z.lineTo(A[0] + uy * w - ux * 3, A[1] - ux * w - uy * 3); z.closePath(); pen.fill(z, k.fur, { flat: 1 }); }
  return pts[n];
}
function petEar(pen, d, side) {
  const k = d.coat, { W, H } = d;
  if (d.kind === 'cat') { pen.fill(S(W, H, side < 0 ? 'M -.34 .16 C -.4 -.3 -.34 -.66 -.22 -.76 C .02 -.6 .26 -.3 .38 .02 Z' : 'M .34 .16 C .4 -.3 .34 -.66 .22 -.76 C -.02 -.6 -.26 -.3 -.38 .02 Z'), k.fur, { g: [0, -20, 30] }); pen.fill(S(W, H, side < 0 ? 'M -.22 .08 C -.27 -.24 -.24 -.46 -.17 -.56 C 0 -.42 .14 -.2 .2 0 Z' : 'M .22 .08 C .27 -.24 .24 -.46 .17 -.56 C 0 -.42 -.14 -.2 -.2 0 Z'), k.inner, { flat: 1 }); }
  else if (side < 0) { pen.fill(S(W, H, 'M -.3 .2 C -.46 -.26 -.42 -.74 -.26 -.92 C .02 -.72 .26 -.34 .34 .04 Z'), k.fur, { g: [0, -25, 34] }); pen.fill(S(W, H, 'M -.16 .08 C -.27 -.24 -.27 -.5 -.2 -.68 C 0 -.5 .12 -.22 .17 .02 Z'), k.inner, { flat: 1 }); } // this ear stands up
  else { pen.fill(S(W, H, 'M -.32 .06 C -.2 -.36 .1 -.6 .34 -.52 C .62 -.4 .8 -.06 .82 .22 C .6 .2 .5 .12 .4 .02 C .36 .12 .3 .2 .26 .24 Z'), k.fur, { g: [15, -10, 34] }); for (const e of ['M .2 -.2 C .3 -.06 .34 .04 .32 .14', 'M .38 -.24 C .52 -.1 .6 0 .66 .1']) pen.line(S(W, H, e), 3.4, k.grey); } // and this one flops
}
function petHead(pen, d) {
  const c = pen.c, k = d.coat, { W, H } = d;
  if (d.kind === 'cat') {
    const p = S(W, H, 'M 0 -.98 C .5 -.98 .98 -.7 1 -.02 C 1.04 .5 .62 .98 0 .98 C -.62 .98 -1.04 .5 -1 -.02 C -.98 -.7 -.5 -.98 0 -.98 Z'); pen.fill(p, k.fur, { g: [0, 0, W] }); c.save(); c.clip(p);
    pen.fill(S(W, H, 'M -.6 -1.1 L .6 -1.1 C .54 -.7 .4 -.56 .34 -.38 C .28 -.56 .2 -.6 .14 -.36 C .08 -.56 -.08 -.56 -.14 -.36 C -.2 -.6 -.28 -.56 -.34 -.38 C -.4 -.56 -.54 -.7 -.6 -1.1 Z'), k.dark, { flat: 1 });
    for (const m of [-1, 1]) for (const [y, l] of [[-.06, .3], [.2, .36], [.46, .3]]) pen.line(S(W, H, `M ${m * 1.04} ${y} C ${m * .9} ${y + .06} ${m * (1 - l * .7)} ${y + .06} ${m * (1 - l)} ${y + .02}`), 6, k.dark);
    c.restore();
  } else {
    const p = S(W, H, 'M 0 -.94 C .52 -.94 .92 -.6 .94 -.06 C .96 .3 .8 .54 .56 .72 C .4 .92 .2 1 0 1 C -.2 1 -.4 .92 -.56 .72 C -.8 .54 -.96 .3 -.94 -.06 C -.92 -.6 -.52 -.94 0 -.94 Z'); pen.fill(p, k.fur, { g: [0, 0, W] });
  }
}
/* eyes, muzzle and mouth: these follow where the animal looks */
function petFace(pen, d, q) {
  const c = pen.c, k = d.coat, { W, H } = d, cat = d.kind === 'cat', ink = cat ? '#241f22' : '#0f0d11';
  c.save(); c.translate(q.turn * W * .16, q.nod * H * .1);
  const my = cat ? H * .42 : H * .4, op = q.mouth;
  if (op > .05) { const y = my + (cat ? H * .16 : H * .3), w = W * (cat ? .17 : .24), h = H * (cat ? .34 : .36) * op, m = P(`M ${-w} ${y} Q 0 ${y + 5} ${w} ${y} C ${w} ${y + h} ${-w} ${y + h} ${-w} ${y} Z`); pen.fill(P(`M ${-w * 1.35} ${y - 4} C ${-w * 1.3} ${y + h * 1.1} ${w * 1.3} ${y + h * 1.1} ${w * 1.35} ${y - 4} Z`), cat ? k.white : k.light, { flat: 1 }); pen.fill(m, '#7d1f36', { flat: 1 }); if (cat || !q.tongue) pen.fill(oval(0, y + h * .6, w * .6, h * .2), '#ff8f9b', { flat: 1 }); else pen.fill(P(`M ${-w * .55} ${y + h * .4} V ${y + h * .95} Q ${-w * .5} ${y + h * 1.35} 0 ${y + h * 1.35} Q ${w * .5} ${y + h * 1.35} ${w * .55} ${y + h * .95} V ${y + h * .4} Q 0 ${y + h * .2} ${-w * .55} ${y + h * .4} Z`), '#ff8f9b', { flat: 1 }); }
  if (cat) { pen.fill(S(W, H, 'M 0 .16 C .2 .16 .44 .34 .42 .54 C .4 .74 .14 .74 0 .62 C -.14 .74 -.4 .74 -.42 .54 C -.44 .34 -.2 .16 0 .16 Z'), k.light, { flat: 1 }); if (op < .1) pen.fill(S(W, H, 'M -.2 .68 Q 0 .6 .2 .68 Q .16 .86 0 .86 Q -.16 .86 -.2 .68 Z'), k.white, { flat: 1 }); }
  else { pen.fill(S(W, H, 'M 0 -.02 C .24 -.02 .44 .2 .46 .44 C .46 .66 .26 .78 0 .72 C -.26 .78 -.46 .66 -.46 .44 C -.44 .2 -.24 -.02 0 -.02 Z'), mix(k.fur, k.grey, .34), { flat: 1 });
    pen.fill(S(W, H, 'M -.44 .5 C -.3 .42 -.14 .4 0 .42 C .14 .4 .3 .42 .44 .5 C .42 .7 .24 .77 0 .72 C -.24 .77 -.42 .7 -.44 .5 Z'), k.light, { flat: 1 }); pen.fill(S(W, H, 'M -.02 -.74 C .06 -.5 .07 -.2 .17 .14 C .1 .26 -.1 .26 -.17 .14 C -.07 -.2 -.09 -.5 -.02 -.74 Z'), k.white, { flat: 1 }); }
  for (const m of [-1, 1]) { c.save(); c.translate(m * W * (cat ? .42 : .45), cat ? -H * .06 : -H * .16); const rx = W * .15, ry = H * .2, line = cat ? ink : '#e9e2dc';
    if (!cat) { c.save(); c.rotate(m * .25); pen.fill(oval(0, 0, rx * 1.34, ry * 1.22), k.grey, { flat: 1 }); c.restore(); }
    if (q.squeeze > .5) pen.line(P(m < 0 ? `M ${-rx} ${-ry * .6} L ${rx} 0 L ${-rx} ${ry * .6}` : `M ${rx} ${-ry * .6} L ${-rx} 0 L ${rx} ${ry * .6}`), 5, line);
    else if (q.happy > .5) pen.line(P(`M ${-rx} ${ry * .3} Q 0 ${-ry * .9} ${rx} ${ry * .3}`), 5, line);
    else if (q.open < .5) pen.line(P(`M ${-rx} 0 Q 0 ${ry * .6} ${rx} 0`), 5, line);
    else { pen.fill(oval(0, 0, rx * 1.1, ry * 1.06), cat ? k.dark : ink, { flat: 1 }); c.scale(1, q.open); pen.fill(oval(0, ry * .04, rx * .9, ry * .86), k.iris, { flat: 1 }); const x = q.lookX * rx * .3, y = q.lookY * ry * .25; pen.fill(oval(x, y, rx * (cat ? .5 : .62), ry * (cat ? .72 : .62)), ink, { flat: 1 }); pen.fill(oval(x - rx * .26, y - ry * .34, rx * .26), '#ffffff', { flat: 1 }); pen.fill(oval(x + rx * .26, y + ry * .3, rx * .12), '#ffffff', { flat: 1 }); }
    c.restore(); }
  if (cat) { pen.fill(P(`M -9 ${H * .24} Q 0 ${H * .19} 9 ${H * .24} Q 5 ${H * .36} 0 ${H * .37} Q -5 ${H * .36} -9 ${H * .24} Z`), k.nose, { flat: 1 }); pen.line(P(`M 0 ${H * .37} V ${H * .47} M -15 ${H * .5} Q -7 ${H * .6} 0 ${H * .47} Q 7 ${H * .6} 15 ${H * .5}`), 3.6, ink); for (const m of [-1, 1]) for (const y of [0, 1, 2]) pen.line(P(`M ${m * W * .4} ${H * (.4 + y * .1)} Q ${m * W * .8} ${H * (.3 + y * .13)} ${m * W * 1.12} ${H * (.26 + y * .2)}`), 2, 'rgba(255,255,255,.85)'); }
  else { pen.fill(S(W, H, 'M -.2 .22 C -.18 .1 .18 .1 .2 .22 C .2 .34 .08 .42 0 .42 C -.08 .42 -.2 .34 -.2 .22 Z'), k.nose, { flat: 1 }); pen.fill(oval(-5, H * .2, 6, 3, -.2), 'rgba(255,255,255,.55)', { flat: 1 }); pen.line(P(`M 0 ${H * .42} V ${H * .54} M -20 ${H * .55} Q -10 ${H * .65} 0 ${H * .54} Q 10 ${H * .65} 20 ${H * .55}`), 3.8, '#2a2228'); }
  c.restore();
}

/* A little blanket in the colours of each suit. */
const PET_COAT = { pyjamas: '#7fb0e0', hero: '#ffb92e', pirate: '#fbf4e6', royal: '#b8354f', doctor: '#fbfdff', hair: '#7a4fc4' };
function petCoat(pen, d, fit) {
  const a = d.hx + 6, b = d.sx - 6, m = (a + b) / 2, path = P(`M ${a} -58 Q ${m} -66 ${b} -62 Q ${b + 12} -20 ${b - 2} 16 Q ${m} 34 ${a + 2} 18 Q ${a - 12} -20 ${a} -58 Z`), c = pen.c, flat = { flat: 1 };
  pen.fill(path, PET_COAT[fit], { g: [m, -20, 70] }); c.save(); c.clip(path);
  if (fit === 'pyjamas') for (const [x, y, i] of [[-34, -36, 0], [4, -18, 1], [34, -40, 2], [-22, 4, 3], [30, 8, 4]]) pen.fill(star(m + x, y, 8, i), '#fff3c4', flat);
  if (fit === 'hero') { pen.fill(oval(m, -20, 24), '#e2413c', flat); pen.fill(star(m, -19, 19), '#fffaf0', flat); }
  if (fit === 'pirate') for (let y = -52; y < 34; y += 20) pen.line(P(`M ${a - 20} ${y} Q ${m} ${y + 8} ${b + 20} ${y}`), 9, '#dd4b45');
  if (fit === 'royal') { pen.line(path, 24, '#fffaf0'); for (let i = 0; i < 9; i++) pen.fill(oval(lerp(a + 2, b - 2, i / 8), 20 + Math.sin(i / 8 * Math.PI) * 5, 2.4, 3.6), '#3b3148', flat); }
  if (fit === 'doctor') { pen.fill(P(`M ${m - 6} -40 h 12 v 13 h 13 v 12 h -13 v 13 h -12 v -13 h -13 v -12 h 13 Z`), '#e8483f', flat); }
  if (fit === 'hair') { pen.line(P(`M ${m - 24} -20 H ${m + 24}`), 8, '#ffd34d'); for (let i = 0; i < 6; i++) pen.line(P(`M ${m - 21 + i * 8.4} -18 v 14`), 3.4, '#ffd34d'); }
  c.restore();
}
export class Pet {
  constructor(def, { x = 0, y = 0, scale = 1, still = false, flip = false, outfit = '' } = {}) {
    Object.assign(this, { def, x, y, scale, still, flip, outfit }); this.style = { ...STYLES.paper }; this.sit = false; this.hooks = {}; this.action = null; this.gaze = null; this.t = Math.random() * 9; this.blink = 1 + Math.random() * 3; this.look = [0, 0]; this.glance = [0, 0]; this.next = 1; this.twitch = 2; this.q = { ...PET_REST }; this.from = this.q; this.mix = 1; this.res = 0; this.update(0);
  }
  play(name, { at, done } = {}) { if (!PET_ANIMS[name]) name = 'nod'; this.action = { name, t: 0, at, done, fired: false }; this.from = this.q; this.mix = 0; }
  stop() { if (this.action) { this.action = null; this.from = this.q; this.mix = 0; } }
  lookAt(p) { this.gaze = p; }
  update(dt) {
    this.t += dt; const t = this.t, idle = this.still ? 0 : 1, q = { ...PET_REST };
    q.squash = Math.sin(t * 2.4) * .014 * idle; q.hr = Math.sin(t * 1.2) * 2 * idle; q.hy = Math.sin(t * 2.4 + .6) * 1.6 * idle; q.sit = lerp(this.q.sit, this.sit ? 1 : 0, this.still ? 1 : Math.min(1, dt * 8));
    let g = [0, 0];
    if (this.gaze) { const n = this.at('nose'), dx = this.gaze.x - n.x, dy = this.gaze.y - n.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 200) / d; g = [dx * k * (this.flip ? -1 : 1), dy * k]; }
    else if (idle) { if ((this.next -= dt) < 0) { this.next = 1.5 + Math.random() * 2.5; this.glance = Math.random() < .4 ? [0, 0] : [Math.random() * 1.6 - .8, Math.random() * .8 - .4]; } g = this.glance; }
    const f = Math.min(1, dt * 8); this.look = this.look.map((v, i) => lerp(v, g[i], f)); [q.lookX, q.lookY] = this.look; q.turn = this.look[0] * .6 * idle; q.nod = this.look[1] * .4 * idle;
    if ((this.twitch -= dt) < -.25) this.twitch = 1.5 + Math.random() * 4; if (idle && this.twitch < 0) q.earR = Math.sin(this.twitch / .25 * Math.PI * 2) * 11;
    if ((this.blink -= dt) < -.13) this.blink = 1.8 + Math.random() * 3.5;
    let fire = null, done = null; const a = this.action;
    if (a) { const A = PET_ANIMS[a.name], L = PET_LOOP[a.name]; a.t += dt; if (!L && a.t >= A.dur) { this.action = null; this.from = this.q; this.mix = 0; done = a.done; } else { const u = L ? a.t % L : a.t; for (const n in A.t) q[n] = sample(A.t[n], u); if (PET_FIRE[a.name] && !a.fired && a.t >= PET_FIRE[a.name]) { a.fired = true; fire = a; } } }
    if (this.blink < 0 && q.open > .5) q.open = 0;
    if (this.mix < 1) { this.mix = Math.min(1, this.mix + dt / .14); for (const n in q) if (!['open', 'happy', 'squeeze', 'sit'].includes(n)) q[n] = lerp(this.from[n], q[n], this.mix); }
    this.q = q; this.solve(); if (fire) { if (fire.name === 'sneeze') Character.sound?.sneeze?.(); fire.at?.(); } done?.();
  }
  solve() {
    const d = this.def, q = this.q, f = this.flip ? -1 : 1, ax = -d.axis, s = q.sit;
    const base = this.base = chain(T(this.x, this.y), Z(this.scale * f, this.scale), T(q.x, q.y), Z(1 - q.squash * .8, 1 + q.squash));
    // sitting: the trunk tips back around the shoulder until the rump rests on the ground
    this.trunk = chain(base, T(d.sx, ax), Rot((q.pitch - s * 36) * RAD), T(-d.sx, 0));
    const hp = chain(this.trunk, T(d.head[0], d.head[1])); this.headM = chain(T(hp[4], hp[5]), Z(this.scale), T(q.hx * f, q.hy), Rot(q.hr * f * RAD), T(0, 0)); // the head keeps upright and faces us
    this.rear = chain(this.trunk, T(d.hx, 0)); this.m = { root: base, body: this.trunk, head: this.headM };
  }
  at(name) {
    const d = this.def, q = this.q, H = d.H, W = d.W, F = { nose: [0, H * .28], mouth: [0, H * .5], eyeL: [-W * .43, -H * .1], eyeR: [W * .43, -H * .1] }, A = { forehead: ['head', 0, -H * .5], headTop: ['head', 0, -H * .98], chin: ['head', 0, H * .9], belly: ['body', -8, 34], back: ['body', -20, -50], chest: ['body', d.sx + 28, 8], tail: ['body', ...d.tailAt], pawFront: ['root', d.sx, -10], pawBack: ['root', d.hx, -10] }[name];
    const [m, x, y] = F[name] ? [this.headM, F[name][0] + q.turn * (this.flip ? -1 : 1) * W * .16, F[name][1] + q.nod * H * .1] : [this.m[A[0]], A[1], A[2]];
    return { x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] };
  }
  hit(x, y) { const d = this.def, u = this.scale; return Math.abs(x - this.x) < (d.sx + 100) * u && y < this.y + 10 && y > this.y - (d.axis - d.head[1] + d.H * 1.5) * u; }
  draw(c, { shadow = true } = {}) {
    const d = this.def, q = this.q, pen = this.pen(c), f = this.flip ? -1 : 1, tr = c.getTransform(), want = Math.hypot(tr.a, tr.b) * this.scale * 1.1;
    if (want > this.res || want < this.res * .6) this.res = Math.pow(1.25, Math.ceil(Math.log(want) / Math.log(1.25)));
    const part = (n, box, fn) => stamp(c, bake(`pet|${d.id}|${n}|${this.res.toFixed(3)}|${JSON.stringify(d.coat)}`, box, this.res, x => fn(this.pen(x)))), within = (m, fn) => { c.save(); c.transform(...m); fn(c); c.restore(); };
    const L = d.leg, fit = this.outfit, leg = (x, rot, front, far, back) => { c.save(); if (back) { c.transform(...this.rear); c.rotate(-(q.pitch) * RAD); c.translate(x - d.hx, d.axis - L); } else { c.transform(...this.base); c.translate(x, -L); } c.rotate(rot * RAD); part((front ? 'f' : 'b') + (far ? 'far' : ''), [-50, -40, 100, L + 60], p => petLeg(p, d, front, far)); c.restore(); };
    c.save(); if (shadow) { const u = clamp(1 + q.y / 260, .5, 1), w = (d.sx + 62) * this.scale * u; c.fillStyle = 'rgba(45,20,70,.18)'; c.beginPath(); c.ellipse(this.x, this.y + 3 * this.scale, w, w * .13, 0, 0, 7); c.fill(); }
    const sat = q.sit > .5;
    within(this.trunk, () => { c.save(); c.translate(...d.tailAt); c.rotate(q.sit * 36 * RAD); if (sat) c.rotate(-.5 * q.sit); petTail(pen, d, q, this.still ? 0 : this.t); c.restore(); });
    leg(d.sx + 20, q.fl, true, true); if (!sat) leg(d.hx + 24, q.bl, false, true, true);
    if (d.kind === 'dog') within(this.trunk, () => { const a = (q.pitch - q.sit * 36) * -RAD, hx = d.head[0] + (q.hx * Math.cos(a) - q.hy * Math.sin(a)), hy = d.head[1] + (q.hx * Math.sin(a) + q.hy * Math.cos(a)); pen.limb(P(`M ${d.sx - 14} -20 L ${hx - 12} ${hy + 18}`), 82, d.coat.fur, {}); });
    within(this.trunk, () => part('trunk', [-160, -90, 320, 180], p => trunkArt(p, d)));
    if (PET_COAT[fit]) within(this.trunk, () => part('coat' + fit, [-160, -90, 320, 180], p => petCoat(p, d, fit)));
    if (sat) { const r = d.kind === 'cat' ? 44 : 60, hx = d.hx + (d.kind === 'cat' ? 26 : 38); within(this.base, () => { c.save(); c.translate(hx, -r + 2); part('haunch', [-80, -80, 160, 160], p => haunch(p, d)); c.restore(); pen.limb(P(`M ${hx + 4} -13 L ${hx + r + 8} -13`), 25, d.coat.white); }); }
    else leg(d.hx - 6, q.br, false, false, true);
    leg(d.sx - 8, q.fr, true, false);
    within(this.headM, () => {
      const W = d.W, H = d.H, tilt = q.turn * f;
      if (d.coat.collar) { pen.fill(P(`M ${-W * .56 - f * 12} ${H * .8} Q ${-f * 12} ${H * 1.22} ${W * .56 - f * 12} ${H * .8} L ${W * .5 - f * 12} ${H * 1.02} Q ${-f * 12} ${H * 1.42} ${-W * .5 - f * 12} ${H * 1.02} Z`), d.coat.collar, {}); pen.fill(oval(-f * 12 + q.hr * .3, H * 1.36, 11), d.coat.collar, {}); pen.line(P(`M ${-f * 12 - 6} ${H * 1.38} h 12`), 2.4, '#7d1420'); pen.fill(oval(-f * 12 - 4, H * 1.3, 3), '#ffb0a8', { flat: 1 }); }
      for (const m of [-1, 1]) { c.save(); c.translate(m * W * (d.kind === 'cat' ? .58 : .56) - tilt * W * .05, -H * (d.kind === 'cat' ? .66 : .62)); c.rotate((m < 0 ? -q.earL : q.earR) * RAD); part('ear' + m, [-80, -90, 160, 130], p => petEar(p, d, m)); c.restore(); }
      part('head', [-W * 1.15, -H * 1.15, W * 2.3, H * 2.4], p => petHead(p, d)); this.hooks.paint?.(c); if (fit === 'hero') { c.save(); c.translate(tilt * W * .16, q.nod * H * .1); maskArt(pen, W, H, .43, -.1); c.restore(); } petFace(pen, d, { ...q, turn: tilt, lookX: q.lookX * f }); if (HATS.has(fit)) { c.save(); c.translate(0, -H * .3); c.scale(.66, .66); part('hat' + fit, [-W * 1.6, -H * 1.95, W * 3.2, H * 1.9], p => hatArt(p, fit, W, H)); c.restore(); } else if (fit === 'doctor') { c.save(); c.scale(.92, .92); headband(pen, W, H, { turn: 0 }); c.restore(); } else if (fit === 'hair') { c.save(); c.translate(W * .5, -H * .78); c.rotate(.3); part('bow', [-W * .5, -H * .4, W, H * .8], p => { for (const m of [-1, 1]) p.fill(S(W, H, `M 0 0 C ${m * .16} -.3 ${m * .44} -.32 ${m * .42} 0 C ${m * .44} .32 ${m * .16} .3 0 0 Z`), '#f277a8', {}); p.fill(oval(0, 0, W * .1), '#d9558a', { flat: 1 }); }); c.restore(); } this.hooks.top?.(c);
    });
    c.restore();
  }
  pen(c) { const p = new Pen(c, 'paper'); p.s = this.style; return p; }
}
