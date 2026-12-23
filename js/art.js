// The look: cut paper. Flat shapes with a soft drop shadow. Anything a child can pick up
// is a sticker with a white edge, so "white edge" always means "you can move this".
import { stage, W, H, EDGE, TAU, rand } from './core.js';

export const C = {
  red: '#E8483F', orange: '#F58A2C', yellow: '#FFC93C', green: '#4FB45A', blue: '#3B7DD8',
  purple: '#8A56C2', pink: '#F277A8', white: '#FFF9EF', ink: '#3A2A4A', grey: '#B9B2C4', brown: '#8C5A3C',
};
/** Colours that small children can name and tell apart. */
export const KEYS = ['red', 'yellow', 'blue', 'green', 'pink', 'orange', 'purple'];

const mixCache = new Map();
/** Lighter (k > 0) or darker (k < 0). */
export function shade(hex, k) {
  const id = hex + k;
  if (!mixCache.has(id)) {
    const n = parseInt(hex.slice(1), 16), to = k > 0 ? [255, 250, 235] : [45, 20, 70], a = Math.abs(k);
    mixCache.set(id, `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v + (to[i] - v) * a)).join()})`);
  }
  return mixCache.get(id);
}
const paths = new Map();
export const P = (d) => { let p = paths.get(d); if (!p) paths.set(d, (p = new Path2D(d))); return p; };

export const fill = (c, d, col) => { c.fillStyle = col; c.fill(typeof d === 'string' ? P(d) : d); };
export const line = (c, d, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(typeof d === 'string' ? P(d) : d); };
export const circ = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
export const oval = (c, x, y, rx, ry, col, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); };
export const box = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
export function starPath(r, n = 5, k = 0.52) {
  let d = '';
  for (let i = 0; i < n * 2; i++) { const q = i % 2 ? r * k : r, a = (i / (n * 2)) * TAU - TAU / 4; d += `${i ? 'L' : 'M'}${(Math.cos(a) * q).toFixed(1)},${(Math.sin(a) * q).toFixed(1)}`; }
  return d + 'Z';
}
/** Paper with a shadow under it, for scenery. */
export function paper(c, d, col, lift = 8) {
  c.save(); c.translate(0, lift); fill(c, d, 'rgba(45,20,70,.18)'); c.restore();
  fill(c, d, col);
}
/** The face that makes a thing alive. */
export function face(c, x, y, s = 1, mood = 'happy', blink = false) {
  c.save(); c.translate(x, y); c.scale(s, s);
  if (blink) { line(c, 'M-34,0q10,8 20,0M14,0q10,8 20,0', C.ink, 6); }
  else { oval(c, -24, 0, 9, 12, C.ink); oval(c, 24, 0, 9, 12, C.ink); circ(c, -21, -4, 3.5, '#fff'); circ(c, 27, -4, 3.5, '#fff'); }
  oval(c, -44, 18, 11, 7, 'rgba(240,80,110,.4)'); oval(c, 44, 18, 11, 7, 'rgba(240,80,110,.4)');
  if (mood === 'happy') fill(c, 'M-15,14Q0,20 15,14Q12,36 0,36Q-12,36 -15,14Z', '#8E2140');
  else if (mood === 'grumpy') line(c, 'M-12,26Q0,14 12,26M-36,-20L-14,-13M36,-20L14,-13', C.ink, 6);
  else line(c, 'M-12,18Q0,30 12,18', C.ink, 6);
  c.restore();
}

// ---- sprites: a picture is drawn once at screen resolution, then only copied each frame
const sprites = new Map();
let spriteGen = -1, spriteBytes = 0;
const SPRITE_LIMIT = 48e6; // Android closes apps in the background that use much memory
/** `draw` paints around 0,0 inside a square of `size` units. */
export function sprite(key, size, draw, { edge = 0 } = {}) {
  if (spriteGen !== stage.cacheId) { sprites.clear(); spriteBytes = 0; spriteGen = stage.cacheId; }
  let s = sprites.get(key);
  if (s) { sprites.delete(key); sprites.set(key, s); return s; } // most recently used last
  const pad = edge + 6, full = size + pad * 2, k = Math.min(stage.px * 1.25, 1400 / full), n = Math.max(2, Math.ceil(full * k));
  const mk = () => { const v = document.createElement('canvas'); v.width = v.height = n; return v; };
  const art = mk(), a = art.getContext('2d');
  a.setTransform(k, 0, 0, k, n / 2, n / 2);
  draw(a);
  const solid = mk(), so = solid.getContext('2d');
  if (edge) for (let i = 0; i < 24; i++) so.drawImage(art, Math.cos((i / 24) * TAU) * edge * k, Math.sin((i / 24) * TAU) * edge * k);
  so.drawImage(art, 0, 0);
  so.globalCompositeOperation = 'source-in';
  const tint = (col) => { so.fillStyle = col; so.fillRect(0, 0, n, n); };
  let img = art;
  if (edge) {
    tint('#fffdf6');
    img = mk();
    const m = img.getContext('2d');
    m.drawImage(solid, 0, 0); m.drawImage(art, 0, 0);
  }
  tint('#2d1446');
  s = { img, shadow: solid, full, bytes: n * n * 8 };
  sprites.set(key, s); spriteBytes += s.bytes;
  for (const [k2, o] of sprites) { if (spriteBytes <= SPRITE_LIMIT || o === s) break; sprites.delete(k2); spriteBytes -= o.bytes; }
  return s;
}
export function put(c, s, x, y, { scale = 1, rot = 0, lift = 8, sx = 1, sy = 1, alpha = 1 } = {}) {
  const f = s.full;
  if (lift) {
    c.save(); c.globalAlpha = 0.2 * alpha; c.translate(x, y + lift); c.rotate(rot); c.scale(scale * sx, scale * sy);
    c.drawImage(s.shadow, -f / 2, -f / 2, f, f); c.restore();
  }
  c.save(); c.globalAlpha = alpha; c.translate(x, y); c.rotate(rot); c.scale(scale * sx, scale * sy);
  c.drawImage(s.img, -f / 2, -f / 2, f, f); c.restore();
}
export function silhouette(c, s, x, y, { scale = 1, alpha = 0.35, rot = 0 } = {}) {
  c.save(); c.globalAlpha = alpha; c.translate(x, y); c.rotate(rot); c.scale(scale, scale);
  c.drawImage(s.shadow, -s.full / 2, -s.full / 2, s.full, s.full); c.restore();
}

/** A backdrop that is painted once, with paper grain on top. `paint(c, width)` fills the whole screen from x = 0. */
export class Backdrop {
  constructor(paint) { this.paint = paint; this.gen = -1; }
  draw(c) {
    if (this.gen !== stage.cacheId) {
      this.gen = stage.cacheId;
      const k = stage.px, v = this.cv = document.createElement('canvas');
      v.width = Math.ceil((W + EDGE * 2) * k); v.height = Math.ceil(H * k);
      const b = v.getContext('2d', { alpha: false });
      b.setTransform(k, 0, 0, k, 0, 0);
      this.paint(b, W + EDGE * 2);
      b.setTransform(1, 0, 0, 1, 0, 0);
      b.globalAlpha = 0.045; b.fillStyle = b.createPattern(grain(), 'repeat'); b.fillRect(0, 0, v.width, v.height);
    }
    c.drawImage(this.cv, -EDGE, 0, W + EDGE * 2, H);
  }
}
let grainCv;
function grain() {
  if (grainCv) return grainCv;
  grainCv = document.createElement('canvas'); grainCv.width = grainCv.height = 220;
  const g = grainCv.getContext('2d'), d = g.createImageData(220, 220);
  for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() < 0.5 ? 0 : 255; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0);
  g.strokeStyle = 'rgba(0,0,0,.5)';
  for (let i = 0; i < 60; i++) { const x = rand(220), y = rand(220), a = rand(TAU); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); g.stroke(); }
  return grainCv;
}
