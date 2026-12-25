// Writing small letters: trace a few different ones every time, or the name of someone in the family.
// The shapes are plain print, in the order and direction children learn to write them.
import { W, TAU, Track, clamp, dist, lerp, shuffle, ease } from './core.js';
import { C, shade, fill, line, circ, box, put } from './art.js';
import { Follow, Play } from './games.js';
import { sfx, sayWord } from './audio.js';
import { wordFor, picture } from './words.js';
import { Ship, SPACE } from './space.js';

/** The name game: who is who, in the order of the first screen. */
const NAMES = { little: 'mia', big: 'hailey', mum: 'mama', dad: 'papa', dog: 'nala', cat: 'azrael' };
const PET = { dog: true, cat: true };
/** Someone from NAMES, person or pet, dressed for space. */
function someone(app, who, { pet = 1, ...o }) { const k = PET[who] ? app.pet({ ...o, who, scale: o.scale * pet }) : app.kid({ ...o, who }); SPACE.wear(k); return k; }

/**
 * Every letter: w is its width, d its strokes in order, each drawn from where the pencil starts.
 * 0 is the line you write on, -100 the top of a small letter, -200 the top of a tall one, 90 the end of a tail.
 */
const BOWL = 'M88,-78C72,-108 0,-112 0,-50C0,12 72,8 88,-24';
export const LETTERS = {
  a: { w: 88, d: [BOWL + 'L88,-100L88,0'] },
  b: { w: 88, d: ['M0,-200L0,0L0,-70C14,-110 88,-110 88,-50C88,10 14,10 0,-24'] },
  c: { w: 84, d: ['M84,-80C66,-112 0,-108 0,-50C0,8 66,12 84,-20'] },
  d: { w: 88, d: [BOWL + 'L88,-200L88,0'] },
  e: { w: 86, d: ['M4,-52L86,-52C86,-118 0,-118 0,-50C0,12 62,12 82,-20'] },
  f: { w: 66, d: ['M70,-184C52,-208 26,-200 26,-158L26,0', 'M0,-100L60,-100'] },
  g: { w: 88, d: [BOWL + 'L88,-100L88,40C88,94 22,98 4,66'] },
  h: { w: 80, d: ['M0,-200L0,0L0,-62C14,-112 80,-114 80,-56L80,0'] },
  i: { w: 0, d: ['M0,-100L0,0', 'M0,-148l0,4'] },
  j: { w: 30, d: ['M30,-100L30,44C30,84 10,92 -10,78', 'M30,-148l0,4'] },
  k: { w: 70, d: ['M0,-200L0,0', 'M66,-100L4,-42L70,0'] },
  l: { w: 0, d: ['M0,-200L0,0'] },
  m: { w: 120, d: ['M0,-100L0,0L0,-62C10,-112 60,-114 60,-58L60,0L60,-62C70,-112 120,-114 120,-58L120,0'] },
  n: { w: 80, d: ['M0,-100L0,0L0,-62C14,-112 80,-114 80,-56L80,0'] },
  o: { w: 90, d: ['M62,-97C30,-112 0,-90 0,-50C0,18 90,18 90,-50C90,-80 80,-92 62,-97'] },
  p: { w: 88, d: ['M0,-100L0,90L0,-66C14,-110 88,-110 88,-50C88,10 14,10 0,-24'] },
  q: { w: 88, d: [BOWL + 'L88,-100L88,90'] },
  r: { w: 56, d: ['M0,-100L0,0L0,-58C8,-94 32,-108 56,-96'] },
  s: { w: 74, d: ['M70,-82C56,-112 4,-108 6,-74C8,-42 74,-58 74,-26C74,10 16,12 0,-20'] },
  t: { w: 56, d: ['M24,-160L24,-26C24,4 44,8 60,-6', 'M0,-100L54,-100'] },
  u: { w: 80, d: ['M0,-100L0,-40C0,12 66,12 80,-36L80,-100L80,0'] },
  v: { w: 76, d: ['M0,-100L38,0L76,-100'] },
  w: { w: 120, d: ['M0,-100L30,0L60,-100L90,0L120,-100'] },
  x: { w: 72, d: ['M0,-100L72,0', 'M72,-100L0,0'] },
  y: { w: 80, d: ['M0,-100L40,0', 'M80,-100L4,90'] },
  z: { w: 72, d: ['M0,-100L70,-100L0,0L72,0'] },
};
const INKS = [C.red, C.orange, C.green, C.blue, C.purple, C.pink], GAP = 54, PEN = 30;
const lay = (word) => { let x = 0; const ls = [...word].map((ch) => { const l = { ch, x, ...LETTERS[ch] }; x += l.w + GAP; return l; }); return { ls, w: x - GAP }; };
/** A finished word, middle of the small letters at 0,0. */
export function word(c, text, s, { edge = 0, ink } = {}) {
  const { ls, w } = lay(text);
  c.save(); c.scale(s, s); c.translate(-w / 2, 50);
  for (const pass of edge ? [1, 0] : [0]) ls.forEach((l, i) => { c.save(); c.translate(l.x, 0); for (const d of l.d) line(c, d, pass ? '#FFFDF6' : ink ?? INKS[i % INKS.length], PEN + pass * edge); c.restore(); });
  c.restore();
}
function crayon(c, col) { // its point is at 0,0
  c.save(); c.rotate(0.62); fill(c, 'M0,0L-19,-48L19,-48Z', '#F6D9AE'); fill(c, 'M0,0L-8,-20L8,-20Z', col); box(c, -20, -190, 40, 144, 8, col); box(c, -20, -160, 40, 14, 0, shade(col, -0.25)); box(c, -20, -74, 40, 14, 0, shade(col, -0.25)); line(c, 'M-9,-140L-9,-88', 'rgba(255,255,255,.45)', 6); c.restore();
}

/** Trace a word of one letter or more. `this.done` can add something once it is written, and says how long that takes. */
class Write extends Follow {
  hintAfter = 6;
  write(text, { x, y, s, kid, faint = false }) {
    const { ls, w } = lay(text), left = x - (w * s) / 2, strokes = [];
    this.sc = s; this.base = y; this.dance = 0;
    this.ls = ls.map((l, i) => ({ ...l, i, X: left + l.x * s, col: INKS[(i + this.round) % INKS.length], hop: 0 }));
    for (const l of this.ls) l.d.forEach((d, k) => strokes.push({ track: Track.svg(d, l.X, y, s, 5), l, last: k === l.d.length - 1 }));
    super.setup({
      kid, strokes, snd: 'brush', step: 55, reach: clamp(62 * s, 72, 95), ahead: clamp(82 * s, 90, 130), bias: 0.12, pause: this.pause,
      under: (c) => {
        const x0 = left - 95, x1 = left + w * s + 95, top = Math.min(...ls.map((l) => ('bdfhklt'.includes(l.ch) ? -200 : 'ij'.includes(l.ch) ? -160 : -100))) * s + y - 75, low = (ls.some((l) => 'gjpqy'.includes(l.ch)) ? 95 : 10) * s + y + 65;
        box(c, x0, top + 12, x1 - x0, low - top, 34, 'rgba(10,20,50,.25)'); box(c, x0, top, x1 - x0, low - top, 34, '#FFFDF6');
        c.fillStyle = '#A9CFE6'; c.fillRect(x0 + 24, y + PEN * s * 0.5, x1 - x0 - 48, 4); c.setLineDash([16, 14]); c.strokeStyle = '#C9DFEC'; c.lineWidth = 4; c.beginPath(); c.moveTo(x0 + 24, y - 100 * s - PEN * s * 0.5); c.lineTo(x1 - 24, y - 100 * s - PEN * s * 0.5); c.stroke(); c.setLineDash([]);
      },
      path: (c, st, i) => {
        const l = st.l, up = -Math.sin(l.hop * Math.PI) * 34 - this.dance * Math.abs(Math.sin(this.t * 5 + l.i * 0.7)) * 26, now = i === this.cur, t = st.track, wide = PEN * s;
        c.save(); c.translate(0, up); c.lineCap = c.lineJoin = 'round';
        if (!st.done) { c.beginPath(); t.trace(c); c.strokeStyle = now ? '#DAD6E6' : '#E9E6F0'; c.lineWidth = wide; c.stroke(); }
        if (st.s > 0) { c.beginPath(); t.trace(c, 0, st.s); c.strokeStyle = l.col; c.lineWidth = wide; c.stroke(); }
        if (now && !st.done) this.guide(c, st, wide, faint);
        c.restore();
      },
      tool: (c, h, st) => crayon(c, st.l.col),
      onStep: (h, st) => this.burst(h.x, h.y, 2, { kind: 'dot', color: st.l.col, speed: 150, size: 7 }),
      each: (st) => { if (!st.last) return; const l = st.l; sfx.yes(); this.tween(l, { hop: 1 }, 0.5, ease.lin, () => { l.hop = 0; }); this.kid?.play('nod'); },
      finish: () => { this.kid?.play('cheer'); this.tween(this, { dance: 1 }, 0.4); sfx.sparkle(); return this.done?.() ?? 0.8; },
    });
  }
  /** Which way: a green start, and arrows running on ahead of the pencil. */
  guide(c, st, wide, faint) {
    const t = st.track, far = Math.min(t.total, st.s + (faint ? 150 : 340)), gap = 46;
    if (t.total > 30) for (let s = st.s + 34 + ((this.t * 40) % gap); s < far; s += gap) {
      const p = t.at(s), k = clamp((far - s) / 90, 0, 1) * clamp((s - st.s - 20) / 30, 0, 1), r = Math.min(13, wide * 0.28); c.save(); c.globalAlpha = k; c.translate(p.x, p.y); c.rotate(p.a); line(c, new Path2D(`M${-r * 0.6},${-r}L${r * 0.6},0L${-r * 0.6},${r}`), '#5B4B78', 6); c.restore();
    }
    if (st.s < 4) { const p = t.at(0); circ(c, p.x, p.y, wide * 0.5 + 5 + Math.sin(this.t * 5) * 3, '#fff'); circ(c, p.x, p.y, wide * 0.42 + Math.sin(this.t * 5) * 3, C.green); }
  }
}

// ---- a few letters, others every time
const ago = { get() { try { return JSON.parse(localStorage.getItem('letters')) ?? []; } catch { return []; } }, set(v) { try { localStorage.setItem('letters', JSON.stringify(v)); } catch { /* then they may come back sooner */ } } };
const RARE = ['c', 'q', 'x', 'y']; // hardly any words for a child, so at most one of these in a game
/** The letters of this game: none of the last sixteen. */
function draw(n) {
  const old = ago.get().slice(-16), free = shuffle(Object.keys(LETTERS).filter((l) => !old.includes(l))), rare = free.find((l) => RARE.includes(l));
  const some = free.filter((l) => l === rare || !RARE.includes(l)).slice(0, n);
  ago.set([...old, ...some].slice(-16)); return some;
}
export class Letters extends Write {
  setup() {
    this.set ??= draw(this.rounds);
    const ch = this.set[this.round], tall = /[bdfhklt]/.test(ch), tail = /[gjpqy]/.test(ch), s = tall && !tail ? 2.9 : 3.1;
    this.pause = 2.4; this.ch = ch; this.pic = { x: Math.min(W - 150, W / 2 + 10 + (LETTERS[ch].w * s) / 2 + 300), y: 470, born: 0, hop: 0 };
    this.after(0.35, () => { this.tween(this.pic, { born: 1 }, 0.5, ease.back); sfx.pop(); });
    this.done = () => { this.after(0.5, () => this.show()); return 0.8; };
    this.write(ch, { x: W / 2 + 10, y: tall ? 800 : tail ? 540 : 690, s, kid: this.app.kid({ x: 125, y: 965, scale: 0.66, host: true }) });
  }
  /** The picture hops and its word is spoken. */
  show() { sayWord(wordFor(this.ch)); this.pic.hop = 0; this.tween(this.pic, { hop: 1 }, 0.9, ease.lin, () => { this.pic.hop = 0; }); this.burst(this.pic.x, this.pic.y, 12, { kind: 'star', color: [C.yellow, '#fff'], speed: 380, size: 15 }); }
  down(p) { if (dist(p.x, p.y, this.pic.x, this.pic.y) < 115) { sfx.boing(); this.show(); } else super.down(p); }
  draw(c) {
    super.draw(c);
    const q = this.pic, h = Math.abs(Math.sin(q.hop * TAU)) * 50; if (q.born <= 0) return;
    put(c, picture(this.ch), q.x, q.y - h, { scale: 1.45 * q.born, rot: Math.sin(this.t * 1.8) * 0.05, lift: 12 + h * 0.3 });
  }
}

// ---- names: first tap whose, then write it, with that person or pet beside it
export class Name extends Write {
  setup() {
    const who = this.who = this.g.guest, name = this.name = NAMES[who], { w } = lay(name), s = Math.min(/[bdfhklt]/.test(name) ? 1.75 : 2.2, (W - 250 - 230) / w);
    this.ship = null; this.pause = this.round ? 3.4 : 2;
    this.done = () => { this.ls.forEach((l, i) => this.after(0.2 + i * 0.18, () => { sfx.note(i + 3); this.burst(l.X + (l.w * this.sc) / 2, this.base - 50 * this.sc, 7, { kind: 'star', color: [l.col, C.yellow], speed: 360, size: 15 }); })); if (this.round) this.after(1.3, () => this.fly()); return 1.4; };
    this.write(name, { x: 250 + (W - 250) / 2, y: 610, s, kid: someone(this.app, who, { x: 122, y: 970, scale: 0.6, pet: 1.55 }), faint: this.round > 0 }); // the second time with less help
  }
  /** The rocket comes by, with the name behind it. */
  fly() { this.ship = new Ship(this.app, 0, 0, 0.5, { nose: C.pink, body: C.white, band: C.yellow, finL: C.purple, finR: C.purple }, { who: this.who }); this.kids = [this.kid, this.ship.kid]; this.ship.burn = 1; this.way = 0; sfx.toot(); this.tween(this, { way: 1 }, 3.3, ease.lin); }
  draw(c) {
    super.draw(c); if (!this.ship) return;
    const { w } = lay(this.name), long = w * 0.8 + 110, x = lerp(-300, W + long + 500, this.way), y = 250 + Math.sin(this.way * 9) * 24;
    c.save(); c.translate(x, y);
    line(c, 'M-120,0L-215,0', '#fff', 6); box(c, -210 - long, -124, long, 268, 30, 'rgba(10,20,50,.25)'); box(c, -210 - long, -134, long, 268, 30, C.yellow);
    c.save(); c.translate(-210 - long / 2, 4); word(c, this.name, 0.76, { edge: 16 }); c.restore();
    c.rotate(TAU / 4); this.ship.draw(c, this.t); c.restore();
  }
}
/** Whose name? Always in the same places, so that a child who can't read yet finds them again. */
export class Whose extends Play {
  begin() {
    this.idle = 1.5; this.r = 135; this.picked = null; const gap = Math.min(400, (W - 300) / 2 - 10);
    this.faces = Object.entries(NAMES).map(([id, name], i) => {
      const k = PET[id] ? this.app.pet({ who: id, scale: 1.15 }) : this.app.kid({ who: id, x: 0, y: 0, head: this.r / 172 }); k.still = true; k.update(0); k.still = false; // sit down first, then measure
      const n = k.at('nose'); k.x -= n.x; k.y += (PET[id] ? 34 : 26) - n.y;
      return { id, name, k, x: W / 2 + ((i % 3) - 1) * gap, y: i < 3 ? 265 : 700, born: 0, hop: 0 };
    });
    this.kids = this.faces.map((f) => f.k);
    this.faces.forEach((f, i) => this.after(0.2 + i * 0.1, () => { this.tween(f, { born: 1 }, 0.5, ease.back); sfx.note(i, 0.14); }));
    this.after(1.4, () => this.faces.forEach((f, i) => this.after(i * 0.25, () => { if (!this.picked) f.k.play(PET[f.id] ? 'nod' : 'wave'); })));
  }
  down(p) {
    const f = !this.picked && this.faces.find((o) => dist(p.x, p.y, o.x, o.y + 40) < this.r + 50);
    if (!f) { sfx.squeak(); return; }
    this.picked = f; sfx.yes(); f.k.play('cheer'); this.burst(f.x, f.y - 60, 24, { kind: 'star' }); this.tween(f, { hop: 1 }, 0.5, ease.lin);
    this.after(0.55, () => this.app.play(this.g, f.x, f.y, f.id));
  }
  draw(c) {
    const { r } = this;
    for (const f of this.faces) {
      const k = Math.max(0.01, f.born) * (1 + Math.sin(f.hop * Math.PI) * 0.15); c.save(); c.translate(f.x, f.y); c.scale(k, k);
      circ(c, 0, 10, r, 'rgba(10,20,50,.3)'); circ(c, 0, 0, r, '#FFFDF6'); circ(c, 0, 0, r - 12, '#8FC1F2');
      c.save(); c.beginPath(); c.arc(0, 0, r - 12, 0, TAU); c.clip(); f.k.draw(c, { shadow: false }); c.restore();
      c.translate(0, r + 66); word(c, f.name, 0.5, { edge: 24 }); c.restore();
    }
  }
  hint() { const f = this.faces[1]; return this.picked || f.born < 0.9 ? null : [{ x: f.x, y: f.y }]; }
}
export const lettersIcon = (c) => {
  box(c, -88, -72, 176, 144, 20, '#FFFDF6'); c.fillStyle = '#A9CFE6'; c.fillRect(-76, 46, 152, 4);
  c.save(); c.translate(-40, 12); word(c, 'a', 0.62, { ink: C.red }); c.restore();
  c.save(); c.translate(14, 40); c.scale(0.5, 0.5); c.lineCap = 'round'; line(c, LETTERS.b.d[0], '#DAD6E6', 32); line(c, 'M0,-200L0,-70', C.blue, 32); c.translate(0, -70); crayon(c, C.blue); c.restore();
};
export const nameIcon = (c) => { const { w } = lay(NAMES.big); word(c, NAMES.big, 184 / (w + PEN), { edge: 26 }); };
