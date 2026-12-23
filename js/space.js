// The space world: the harder games, for a child of four who counts well past what the other worlds ask.
//   Countdown: press the numbers in order (forwards, past ten, and backwards), and the rocket takes off
//   Stars: join the stars in number order, and the picture comes alive
//   Gap: which number is missing from the train?
//   Mix: an alien asks for a colour; find the two paints that make it
//   Paintwork: mix whatever you like and paint the rocket with it
// The rules stay the same: nothing can be lost. A wrong number says its own name, a wrong mix becomes a baby alien.
// The ghost hand waits longer here (hintAfter), because it gives the answer away.
import { W, H, TAU, clamp, lerp, rand, pick, shuffle, scramble, dist, ease } from './core.js';
import { C, shade, fill, line, circ, oval, box, paper, put, sprite, starPath, face } from './art.js';
import { thing } from './props.js';
import { Play, Match } from './games.js';
import { rescue } from './mazes.js';
import { sfx, sayNumber } from './audio.js';

const range = (a, b) => Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => a + i * Math.sign(b - a || 1));
const at = (c, x, y, s, fn, rot = 0) => { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(s, s); fn(); c.restore(); };
/** Says the number, without falling behind when small fingers are fast. */
const say = (n) => { if (globalThis.speechSynthesis?.pending) speechSynthesis.cancel(); sayNumber(n); };

// ---- numbers, drawn as strokes, so that they look the same on every tablet and as a child learns to write them
const DIGITS = [
  'M0,-40C36,-40 36,40 0,40C-36,40 -36,-40 0,-40Z', 'M-16,-22L4,-40L4,40', 'M-25,-18C-25,-49 26,-49 25,-17C24,5 -12,18 -26,40L28,40',
  'M-23,-31C-8,-46 23,-43 22,-20C21,-4 6,-3 -5,-3C8,-3 27,1 26,18C25,45 -13,46 -26,29', 'M10,40L10,-40L-28,15L30,15',
  'M23,-40L-17,-40L-21,-5C2,-20 28,-9 27,14C26,43 -10,46 -25,30', 'M17,-40C-10,-34 -26,-8 -26,14C-26,49 26,49 26,14C26,-13 -17,-15 -26,10',
  'M-26,-40L26,-40L-6,40', 'M0,-4C-30,-9 -27,-40 0,-40C27,-40 30,-9 0,-4C-35,3 -32,40 0,40C32,40 35,3 0,-4Z',
  'M-17,40C10,34 26,8 26,-14C26,-49 -26,-49 -26,-14C-26,13 17,15 26,-10',
];
export function num(c, n, x, y, s = 1, col = C.ink, w = 17) {
  const ds = [...String(n)].map(Number), wide = ds.map((d) => (d === 1 ? 46 : 74)), all = wide.reduce((a, b) => a + b, 0);
  const k = ds.length > 1 ? s * 0.8 : s;
  at(c, x, y, k, () => { let left = -all / 2; ds.forEach((d, i) => { c.save(); c.translate(left + wide[i] / 2, 0); line(c, DIGITS[d], col, w); c.restore(); left += wide[i]; }); });
}
const RINGS = [C.red, C.orange, C.green, C.blue, C.purple, C.pink];
const button = (n, col) => sprite(`num|${n}|${col}`, 170, (c) => { circ(c, 0, 0, 80, col); circ(c, 0, 0, 63, C.white); num(c, n, 0, 0, 0.92); }, { edge: 8 });
const starNum = (n, lit) => sprite(`starnum|${n}|${lit}`, 170, (c) => { const col = lit ? C.yellow : '#DCE8F7'; fill(c, starPath(66, 5, 0.66), col); line(c, starPath(66, 5, 0.66), col, 16); num(c, n, 0, 3, 0.62, C.ink, 19); }, { edge: 5 });

// ---- the world
const helmet = (kid) => (c) => {
  c.save();
  if (kid.def.anchors) { const [x, y] = kid.def.anchors.nose.at; c.translate(x, y - 48); } // the head's middle is a little above the nose
  else { c.translate(0, -14); c.scale(0.72, 0.72); } // a pet's head is smaller
 c.beginPath(); c.arc(0, -6, 186, 0, TAU); c.fillStyle = 'rgba(190,230,255,.16)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.92)'; c.lineWidth = 13; c.stroke();
  line(c, 'M-142,-66Q-118,-122 -66,-146', 'rgba(255,255,255,.8)', 15); circ(c, -36, -156, 7, 'rgba(255,255,255,.8)'); c.restore();
};
function planet(c, x, y, r, col, ring) {
  circ(c, x, y + 8, r, 'rgba(10,15,50,.25)'); circ(c, x, y, r, col);
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); for (const k of [-0.5, 0.05, 0.55]) oval(c, x, y + r * k, r * 1.2, r * 0.13, shade(col, 0.22), -0.15); circ(c, x + r * 0.5, y + r * 0.35, r * 1.02, 'rgba(255,255,255,0)'); c.restore();
  if (ring) { c.save(); c.translate(x, y); c.rotate(-0.28); c.beginPath(); c.ellipse(0, 0, r * 1.65, r * 0.42, 0, -0.35, Math.PI + 0.35); c.strokeStyle = ring; c.lineWidth = r * 0.17; c.stroke(); c.restore(); }
}
function room(c, w) {
  const g = c.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, '#10264F'); g.addColorStop(1, '#2A7F9E'); c.fillStyle = g; c.fillRect(0, 0, w, H);
  for (let i = 0; i < 46; i++) { const x = ((i * 0.618) % 1) * w, y = (i * 137) % 760; if (i % 3) circ(c, x, y, 2 + (i % 4), 'rgba(255,255,255,.6)'); else at(c, x, y, 1, () => fill(c, starPath(9 + (i % 4) * 2, 4, 0.35), '#FFF3C4')); }
  planet(c, w * 0.87, 250, 86, '#E8745A', '#FFD98A'); planet(c, w * 0.16, 170, 46, '#7FCBB0'); planet(c, w * 0.52, 110, 30, '#C89BE0');
  paper(c, `M0,800Q${w * 0.25},715 ${w * 0.5},775T${w},750L${w},1000L0,1000Z`, '#B9C6DA', -10); paper(c, `M0,905Q${w * 0.35},850 ${w * 0.65},895T${w},880L${w},1000L0,1000Z`, '#CFD9E8', -8);
  for (let i = 0; i < 9; i++) { const x = ((i * 0.618 + 0.1) % 1) * w, y = 850 + ((i * 47) % 130), r = 26 + (i % 3) * 14; oval(c, x, y, r, r * 0.36, '#9FAFC8'); oval(c, x, y + 4, r * 0.84, r * 0.26, '#ABB9D0'); }
}

// ---- the rocket
const PARTS = {
  finL: { d: 'M-108,36C-190,88 -222,170 -214,262C-170,222 -130,206 -90,200Z', x: -158, y: 170 }, finR: { d: 'M108,36C190,88 222,170 214,262C170,222 130,206 90,200Z', x: 158, y: 170 },
  nose: { d: 'M0,-312C60,-262 96,-204 104,-140L-104,-140C-96,-204 -60,-262 0,-312Z', x: 0, y: -205 }, body: { d: 'M-104,-142L104,-142C118,-60 118,40 108,112L-108,112C-118,40 -118,-60 -104,-142Z', x: 0, y: -15 },
  band: { d: 'M-109,110L109,110L94,202L-94,202Z', x: 0, y: 156 },
};
const BLANK = '#EFEDF6';
function rocketArt(c, cols = {}) {
  fill(c, 'M-58,196L58,196L74,238L-74,238Z', '#77738C');
  for (const k in PARTS) { fill(c, PARTS[k].d, cols[k] ?? BLANK); line(c, PARTS[k].d, shade(cols[k]?.[0] === '#' ? cols[k] : BLANK, -0.13), 5); }
  line(c, 'M-78,-96C-86,-40 -86,20 -80,74', 'rgba(255,255,255,.4)', 11);
}
/** A rocket with someone at the window. */
export class Ship {
  constructor(app, x, y, scale, cols, who = {}) {
    Object.assign(this, { x, y, scale, cols, up: 0, burn: 0 });
    const pet = who.who === 'dog' || who.who === 'cat', k = this.kid = pet ? app.pet({ scale: 0.62, still: true, ...who }) : app.kid({ x: 0, y: 0, head: 0.4, still: true, ...who }); k.update(0); const n = k.at('nose');
    if (pet) k.x = -n.x; k.y = (pet ? -28 : -36) - n.y;
  }
  launch(sc) {
    this.kid.play('giggle'); sfx.whoosh(); sc.tween(this, { burn: 1 }, 0.5);
    for (let i = 0; i < 9; i++) sc.after(0.1 + i * 0.11, () => { sfx.brush(); sc.burst(this.x + rand(-60, 60), this.y + 260 * this.scale - this.up, 5, { kind: 'puff', color: ['#fff', '#DCE8F7', '#FFD98A'], speed: 420, g: -60, size: 34 }); });
    sc.after(0.6, () => { sfx.toot(); sc.tween(this, { up: 1500 }, 1.5, ease.in); });
  }
  draw(c, t) {
    const jig = this.burn ? Math.sin(t * 70) * 5 : 0, b = this.burn * (1 + Math.sin(t * 40) * 0.12);
    at(c, this.x + jig, this.y - this.up + (this.burn ? 0 : Math.sin(t * 1.6) * 5), this.scale, () => {
      if (b > 0) at(c, 0, 236, b, () => { fill(c, 'M-62,0C-84,90 -26,150 0,230C26,150 84,90 62,0Z', C.orange); fill(c, 'M-34,0C-46,60 -14,90 0,140C14,90 46,60 34,0Z', C.yellow); });
      rocketArt(c, this.cols);
      circ(c, 0, -48, 82, '#77738C'); circ(c, 0, -48, 70, '#BFE3F2');
      c.save(); c.beginPath(); c.arc(0, -48, 70, 0, TAU); c.clip(); this.kid.draw(c, { shadow: false }); c.restore();
      line(c, 'M-48,-74Q-36,-98 -12,-106', 'rgba(255,255,255,.75)', 9);
    });
  }
}

// ------------------------------------------------------------------ Countdown
export class Countdown extends Play {
  hintAfter = 9;
  setup() {
    // Up to nine; then past ten, starting somewhere else each time; then backwards.
    const from = pick([1, 4, 7, 9]), seq = this.round === 0 ? range(1, 9) : this.round === 1 ? range(from, from + 11) : range(10, 1);
    this.seq = seq; this.back10 = this.round === 2;
    this.next = this.round === 0 ? 0 : 1; // where to start is only given when it isn't one
    this.wrong = 0; this.done = false; this.glow = 0;
    this.ship = new Ship(this.app, 158, 690, 0.62, { nose: pick(RINGS), body: C.white, band: C.yellow, finL: C.red, finR: C.red }, { host: true }); this.kids = [this.ship.kid];
    const n = seq.length, step = Math.min(80, 760 / n);
    this.slots = seq.map((v, i) => ({ v, x: 356, y: this.back10 ? 180 + step * (i + 0.5) : 940 - step * (i + 0.5), s: step / 100 }));
    const todo = seq.slice(this.next), x0 = 430, x1 = W - 20, y0 = 165, y1 = 965, cols = Math.max(3, Math.min(6, Math.round(Math.sqrt((todo.length * (x1 - x0)) / (y1 - y0))))), rows = Math.ceil(todo.length / cols), cw = (x1 - x0) / cols, ch = (y1 - y0) / rows;
    const cells = shuffle(range(0, cols * rows - 1)).slice(0, todo.length), jx = Math.max(0, cw / 2 - 92), jy = Math.max(0, ch / 2 - 96);
    this.size = Math.min(1, cw / 178, ch / 178);
    this.btns = scramble(todo).map((v, i) => ({ v, x: x0 + ((cells[i] % cols) + 0.5) * cw + rand(-jx, jx), y: y0 + (((cells[i] / cols) | 0) + 0.5) * ch + rand(-jy, jy), sp: button(v, RINGS[i % RINGS.length]), col: RINGS[i % RINGS.length], born: 0, no: 0, fly: 0, state: 'idle' }));
    this.btns.forEach((b, i) => this.after(0.2 + i * 0.05, () => { this.tween(b, { born: 1 }, 0.45, ease.back); if (i % 2) sfx.note(i, 0.1); }));
    if (this.next) this.after(0.9, () => { say(seq[0]); this.glow = 1; this.tween(this, { glow: 0 }, 0.8, ease.lin); });
  }
  down(p) {
    if (this.done) return;
    let best = null, bd = 98;
    for (const b of this.btns) if (b.state === 'idle') { const d = dist(p.x, p.y, b.x, b.y); if (d < bd) { bd = d; best = b; } }
    if (!best) { if (dist(p.x, p.y, this.ship.x, this.ship.y) < 170) { sfx.giggle(); this.ship.kid.play('giggle'); } return; }
    say(best.v);
    if (best.v !== this.seq[this.next]) { this.wrong++; sfx.back(); best.no = 0; this.tween(best, { no: 1 }, 0.5, ease.lin, () => { best.no = 0; }); return; }
    const s = this.slots[this.next++]; best.state = 'fly'; this.wrong = 0; best.ox = best.x; best.oy = best.y;
    sfx.pop(); sfx.note(this.back10 ? this.seq.length - this.next : this.next);
    this.burst(best.x, best.y, 9, { kind: 'star', color: [best.col, '#fff'], speed: 380, size: 15 });
    const last = this.next === this.seq.length; if (last) this.done = true;
    this.tween(best, { fly: 1 }, 0.4, ease.io, () => { best.state = 'in'; best.slot = s; s.col = best.col; if (last) { this.after(0.35, () => this.ship.launch(this)); this.after(1.9, () => this.win(1.6)); } });
  }
  draw(c) {
    const { slots } = this, a = slots[0], z = slots[slots.length - 1], hi = Math.min(a.y, z.y), lo = Math.max(a.y, z.y), r = 50 * a.s;
    box(c, a.x - r - 12, hi - r - 10, r * 2 + 24, lo - hi + r * 2 + 28, r + 12, 'rgba(10,20,50,.3)'); box(c, a.x - r - 12, hi - r - 16, r * 2 + 24, lo - hi + r * 2 + 28, r + 12, '#77A6C4');
    slots.forEach((s, i) => {
      const on = i < this.next && (s.col || i === 0), now = i === this.next && !this.done, k = now ? 1 + Math.sin(this.t * 5) * 0.09 : i === 0 && this.glow ? 1 + Math.sin(this.glow * Math.PI) * 0.35 : 1;
      if (on) put(c, button(s.v, s.col ?? C.yellow), s.x, s.y, { scale: 0.56 * s.s * k, lift: 3 }); else circ(c, s.x, s.y, 41 * s.s * k, now ? C.yellow : 'rgba(255,255,255,.4)');
    });
    this.ship.draw(c, this.t);
    for (const b of this.btns) {
      if (b.state === 'in' || b.born <= 0) continue;
      const s = this.slots[this.seq.indexOf(b.v)], f = b.fly, nudge = this.wrong > 1 && b.v === this.seq[this.next] ? Math.abs(Math.sin(this.t * 5)) * 0.14 : 0;
      put(c, b.sp, lerp(b.x, s.x, f) + Math.sin(b.no * TAU * 3) * 14 * (1 - b.no), lerp(b.y, s.y, f) - Math.sin(f * Math.PI) * 90 + (f ? 0 : Math.sin(this.t * 1.7 + b.v) * 5), { scale: b.born * lerp(this.size + nudge, 0.56 * s.s, f), lift: 9 });
    }
  }
  hint() { if (this.done) return null; const b = this.btns.find((q) => q.v === this.seq[this.next]); return b?.born > 0.9 ? [{ x: b.x, y: b.y }] : null; }
}

// ------------------------------------------------------------------ Stars
// Corners of each picture in the order they are joined, about 700 across. `eyes` is where the face goes.
const SKY = {
  house: { col: C.pink, eyes: [0, 90], p: [[-230, 300], [-230, -20], [-115, -165], [0, -310], [115, -165], [230, -20], [230, 300]] },
  boat: { col: C.orange, eyes: [0, 180], p: [[-340, 110], [-220, 290], [0, 290], [220, 290], [340, 110], [40, 110], [40, -320], [-110, -170], [-240, -10]] },
  crown: { col: C.yellow, eyes: [0, 120], p: [[-90, 280], [-270, 280], [-310, 60], [-340, -180], [-170, -20], [0, -290], [170, -20], [340, -180], [310, 60], [270, 280], [90, 280]] },
  fish: { col: C.blue, eyes: [190, -30], p: [[340, 10], [190, -150], [0, -210], [-150, -100], [-320, -200], [-270, 0], [-320, 200], [-150, 100], [0, 210], [190, 160]] },
  heart: { col: C.red, eyes: [0, -60], p: [[0, 310], [-170, 150], [-310, -20], [-290, -200], [-140, -290], [0, -150], [140, -290], [290, -200], [310, -20], [170, 150]] },
  cat: { col: C.orange, eyes: [0, 20], p: [[0, 300], [-170, 260], [-300, 110], [-315, -90], [-290, -310], [-130, -190], [130, -190], [290, -310], [315, -90], [300, 110], [170, 260]], more: (c) => line(c, 'M-120,60L-240,40M-120,90L-240,100M120,60L240,40M120,90L240,100', C.ink, 9) },
  rocket: { col: C.red, eyes: [0, -20], p: [[0, -340], [-110, -220], [-135, -70], [-135, 90], [-280, 200], [-280, 340], [-120, 260], [0, 335], [120, 260], [280, 340], [280, 200], [135, 90], [135, -70], [110, -220]] },
  whale: { col: C.blue, eyes: [210, 40], p: [[-350, -220], [-220, -140], [-80, -230], [-120, -50], [30, -120], [180, -160], [310, -70], [350, 80], [270, 220], [120, 285], [-40, 285], [-190, 225], [-290, 90], [-310, -60]] },
  dino: { col: C.green, eyes: [225, -215], small: true, p: [[350, -200], [235, -325], [105, -260], [80, -115], [-40, -35], [-180, -20], [-290, 95], [-350, 250], [-220, 200], [-200, 335], [-70, 335], [-45, 205], [80, 205], [105, 335], [235, 335], [225, 120], [225, -90]] },
};
const NIGHTS = [['house', 'boat', 'crown'], ['fish', 'heart', 'cat'], ['rocket', 'whale', 'dino']];
export class Stars extends Play {
  hintAfter = 9;
  setup() {
    const name = pick(NIGHTS[this.round]), pic = this.pic = SKY[name], s = this.s = Math.min(1.16, (W - 420) / 700), x = this.x = W / 2 + 90, y = this.y = 545;
    this.pts = pic.p.map(([px, py], i) => ({ n: i + 1, x: x + px * s, y: y + py * s, born: 0, no: 0, hop: 0 }));
    this.next = 1; this.live = 0; this.done = false; this.finger = null; this.wrong = 0;
    this.shape = new Path2D(pic.p.map(([px, py], i) => `${i ? 'L' : 'M'}${px},${py}`).join('') + 'Z');
    this.kid = this.app.kid({ x: 100, y: 965, scale: 0.6, host: true });
    this.pts.forEach((q, i) => this.after(0.2 + i * 0.06, () => { this.tween(q, { born: 1 }, 0.4, ease.back); if (i % 2) sfx.note(i, 0.1); }));
    this.after(1.2, () => { if (this.next === 1) { say(1); this.hop(this.pts[0]); } });
  }
  hop(q) { q.hop = 0; this.tween(q, { hop: 1 }, 0.45, ease.lin, () => { q.hop = 0; }); }
  down(p) {
    if (this.done) return;
    if (this.finger) return;
    let best = null, bd = 88;
    for (const q of this.pts) { const d = dist(p.x, p.y, q.x, q.y); if (d < bd) { bd = d; best = q; } }
    if (!best) { if (this.kid.hit(p.x, p.y)) { this.kid.play('giggle'); sfx.giggle(); } else { this.burst(p.x, p.y, 4, { kind: 'star', color: '#fff', speed: 200, size: 12 }); } return; }
    if (best.n - 1 > this.next) { this.wrong++; say(best.n); sfx.back(); best.no = 0; this.tween(best, { no: 1 }, 0.5, ease.lin, () => { best.no = 0; }); return; }
    this.finger = { id: p.id, x: p.x, y: p.y }; sfx.pick();
    if (best.n - 1 === this.next) this.join(); else if (best.n === 1 && this.next === 1) say(1);
  }
  move(p) {
    const f = this.finger; if (f?.id !== p.id || this.done) return;
    // Fast fingers skip over a star between two touches, so look along the way too.
    const q = this.pts[this.next], ax = f.x, ay = f.y; f.x = p.x; f.y = p.y;
    const dx = p.x - ax, dy = p.y - ay, k = clamp(((q.x - ax) * dx + (q.y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    if (dist(q.x, q.y, ax + dx * k, ay + dy * k) < 80) this.join();
  }
  up(p) { if (this.finger?.id === p.id) this.finger = null; }
  join() {
    const q = this.pts[this.next++]; this.wrong = 0;
    say(q.n); sfx.note(q.n); this.hop(q); this.burst(q.x, q.y, 8, { kind: 'star', color: [C.yellow, '#fff'], speed: 340, size: 14 });
    if (this.next < this.pts.length) return;
    this.done = true; this.finger = null;
    this.after(0.55, () => { sfx.sparkle(); sfx.boing(); this.kid.play('cheer'); this.tween(this, { live: 1 }, 0.7, ease.back); this.after(1, () => this.win(2)); });
  }
  update() { this.kid.lookAt(this.done ? { x: this.x, y: this.y } : this.finger ?? this.pts[Math.min(this.next, this.pts.length - 1)]); }
  draw(c) {
    const { pts, live, pic, s } = this;
    this.kid.draw(c);
    const way = new Path2D(); pts.slice(0, this.next).forEach((q, i) => (i ? way.lineTo(q.x, q.y) : way.moveTo(q.x, q.y))); if (this.done) way.closePath();
    if (live < 0.5) { line(c, way, 'rgba(255,230,130,.28)', 36); line(c, way, '#FFE680', 13); }
    const f = this.finger, l = pts[this.next - 1];
    if (f && !this.done) { c.beginPath(); c.moveTo(l.x, l.y); c.lineTo(f.x, f.y); c.setLineDash([4, 26]); c.strokeStyle = '#FFE680'; c.lineWidth = 12; c.lineCap = 'round'; c.stroke(); c.setLineDash([]); }
    if (live > 0) {
      const b = Math.sin(this.t * 5) * 0.04 * live;
      at(c, this.x, this.y - Math.abs(Math.sin(this.t * 4)) * 26 * live, s * live, () => {
        c.save(); c.translate(0, 26); line(c, this.shape, 'rgba(10,15,50,.25)', 50); fill(c, this.shape, 'rgba(10,15,50,.25)'); c.restore();
        line(c, this.shape, '#FFFDF6', 62); line(c, this.shape, pic.col, 36); fill(c, this.shape, pic.col); pic.more?.(c); face(c, pic.eyes[0], pic.eyes[1], pic.small ? 1.1 : 1.9, 'happy', this.t % 2.2 < 0.13);
      }, b);
      return;
    }
    for (const q of pts) {
      if (q.born <= 0) continue;
      const lit = q.n <= this.next, now = q.n - 1 === this.next, start = q.n === 1 && this.next === 1, k = 1 + Math.sin(q.hop * Math.PI) * 0.3 + (start ? Math.sin(this.t * 5) * 0.09 : 0) + (now && this.wrong > 1 ? Math.abs(Math.sin(this.t * 5)) * 0.2 : 0);
      put(c, starNum(q.n, lit), q.x + Math.sin(q.no * TAU * 3) * 12 * (1 - q.no), q.y, { scale: 0.78 * q.born * k, lift: 6 });
    }
  }
  hint() { if (this.done || this.pts[this.pts.length - 1].born < 0.9) return null; const a = this.pts[this.next - 1], b = this.pts[this.next]; return [{ x: a.x, y: a.y }, { x: b.x, y: b.y }]; }
}

// ------------------------------------------------------------------ Gap
const wagon = (n, col) => sprite(`wagon|${n}|${col}`, 200, (c) => { box(c, -78, -62, 156, 116, 22, shade(col, -0.18)); box(c, -78, -66, 156, 112, 22, col); box(c, -56, -54, 112, 88, 18, n ? C.white : shade(col, -0.35)); if (n) num(c, n, 0, -10, 0.74); for (const x of [-42, 42]) { circ(c, x, 62, 23, C.ink); circ(c, x, 62, 9, C.yellow); } });
const plate = (n, col) => sprite(`plate|${n}|${col}`, 150, (c) => { box(c, -58, -46, 116, 92, 20, C.white); line(c, 'M-40,40L40,40', col, 7); num(c, n, 0, -4, 0.74); }, { edge: 9 });
export class Gap extends Match {
  hintAfter = 9;
  setup() {
    const lv = this.round, n = [5, 6, 6][lv], a = [pick([1, 2, 3, 4, 5]), pick([5, 6, 7, 8, 9]), pick([10, 11, 12, 13, 14])][lv], seq = range(a, a + n - 1), holes = this.holes([2, 2, 3][lv], n);
    const w = (W - 30) / (n + 1), k = this.k = Math.min(1.05, w / 176), x = (i) => 15 + w * (i + 1.5), y = 590, col = shuffle(RINGS);
    const others = shuffle([...new Set([a - 1, a + n, ...holes.map((h) => seq[h] + 10), ...holes.map((h) => seq[h] - 10)])].filter((v) => v > 0 && v <= 20 && !seq.includes(v))).slice(0, [1, 2, 2][lv]);
    const all = scramble([...holes.map((h) => seq[h]), ...others]), gap = Math.min(260, (W - 320) / all.length);
    super.setup({
      tray: false, cars: seq.map((v, i) => ({ v, x: x(i), y, hole: holes.includes(i), col: col[i % 6], hop: 0 })), out: 0, counted: false, engineX: 15 + w * 0.5,
      kid: this.app.kid({ x: W * 0.24, y: 990, scale: 0.4, host: true }),
      targets: holes.map((h) => ({ key: seq[h], x: x(h), y, r: 88 * k, drop: [0, -10 * k], stick: k, draw: () => {} })),
      items: all.map((v, i) => ({ key: v, x: W / 2 + (i - (all.length - 1) / 2) * gap, y: 285, sprite: plate(v, C.blue), scale: 1.25 })),
    });
  }
  /** Which places are empty: never the first, so that there is somewhere to start counting, and in the first round not side by side. */
  holes(k, n) { let h; do h = shuffle(range(1, n - 1)).slice(0, k).sort((p, q) => p - q); while (h.some((v, i) => i && v - h[i - 1] < (this.round ? 1 : 2)) || (k > 2 && h[2] - h[0] === 2)); return h; }
  down(p) { const had = this.held.size; super.down(p); if (this.held.size > had) say([...this.held.values()].pop().key); }
  check() {
    if (this.counted || this.targets.some((t) => !t.got)) { this.kid.play('nod'); return; }
    this.counted = true; // the whole train counts itself, then drives off
    this.cars.forEach((q, i) => this.after(0.3 + i * 0.55, () => { say(q.v); sfx.note(i + 2); this.tween(q, { hop: 1 }, 0.45, ease.lin, () => { q.hop = 0; }); }));
    this.after(0.5 + this.cars.length * 0.55, () => { sfx.toot(); this.tween(this, { out: 1 }, 1.5, ease.in); this.win(1.8); });
  }
  draw(c) {
    const { k, cars } = this, y = 590, go = -this.out * (W + 500);
    box(c, -90, y + 84 * k, W + 180, 13, 0, '#5E6C8C'); for (let x = -70; x < W + 90; x += 62) box(c, x, y + 95 * k, 34, 13, 4, '#8C7A6B');
    this.kid.draw(c);
    c.save(); c.translate(go, 0);
    line(c, new Path2D(`M${this.engineX},${y + 30 * k}L${cars[cars.length - 1].x},${y + 30 * k}`), C.ink, 12);
    put(c, thing('engine', C.red), this.engineX, y + 12 * k, { scale: 1.12 * k, sx: -1 });
    for (const q of cars) {
      const h = Math.sin(q.hop * Math.PI) * 34, t = q.hole && this.targets.find((o) => o.key === q.v), full = t?.got, sh = t ? Math.sin(t.shake * TAU * 3) * 10 : 0;
      put(c, wagon(q.hole && !this.counted ? 0 : q.v, C[q.col] ?? q.col), q.x + sh, q.y - h, { scale: k });
      if (q.hole && !full) { const g = 0.45 + Math.sin(this.t * 4 + q.x) * 0.25; at(c, q.x + sh, q.y - 10 * k, k, () => { c.beginPath(); c.roundRect(-56, -44, 112, 88, 18); c.setLineDash([16, 13]); c.strokeStyle = `rgba(255,255,255,${g + 0.2})`; c.lineWidth = 7; c.stroke(); c.setLineDash([]); }); }
    }
    c.restore();
    if (!this.counted) for (const o of this.items) if (o.state === 'stuck') this.drawItem(c, o);
    for (const o of this.items) if (o.state !== 'stuck') this.drawItem(c, o);
  }
  hint() {
    if (this.counted) return null;
    const t = this.targets.find((q) => !q.got), o = t && this.items.find((q) => q.key === t.key && q.state === 'idle' && q.born > 0.9);
    return o ? [{ x: o.x, y: o.y }, { x: (o.x + t.x) / 2, y: (o.y + t.y) / 2 }, { x: t.x, y: t.y + 10 }] : null;
  }
}

// ---- paint
export const PAINT = { R: C.red, Y: C.yellow, B: C.blue, W: '#FFFFFF', K: '#3B3548' };
const PAIR = { RY: C.orange, BR: C.purple, BY: C.green, RW: '#F7A3BE', BW: '#93C6F2', KW: '#A09DAE', WY: '#FFE9A0', KR: '#8E2A33', KY: '#86762B', BK: '#22407C' };
const hexes = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const blend = (a, b, k) => { const p = hexes(a), q = hexes(b); return '#' + p.map((v, i) => Math.round(lerp(v, q[i], k)).toString(16).padStart(2, '0')).join(''); };
/** What real paint does, near enough: `drops` is a list of the letters in PAINT, up to three. */
export function mix(drops) {
  const kinds = [...new Set(drops)].sort(), key = kinds.join('');
  if (kinds.length === 1) return PAINT[key];
  if (kinds.length === 2) { const more = drops.length > 2 && kinds.find((k) => drops.filter((d) => d === k).length > 1); return more ? blend(PAIR[key], PAINT[more], 0.38) : PAIR[key]; }
  if (key === 'BRY') return '#8A5A3B';
  const col = kinds.filter((k) => k !== 'W' && k !== 'K'), base = col.length === 1 ? PAINT[col[0]] : PAIR[col.join('')];
  return col.length === 1 ? blend(base, PAIR.KW, 0.6) : kinds.includes('W') ? blend(base, '#FFFFFF', 0.45) : blend(base, PAINT.K, 0.5);
}
const potOf = (k) => sprite('paint|' + k, 210, (c) => { fill(c, 'M-84,-34L84,-34L70,78Q68,92 50,92L-50,92Q-68,92 -70,78Z', '#8E9DBB'); oval(c, 0, -36, 92, 30, '#C6D0E3'); oval(c, 0, -33, 76, 21, PAINT[k]); oval(c, -26, -38, 20, 5, 'rgba(255,255,255,.5)'); circ(c, 0, 34, 33, PAINT[k]); }, { edge: 8 });
const DROP = 'M0,-46C26,-14 36,2 36,16C36,34 20,46 0,46C-20,46 -36,34 -36,16C-36,2 -26,-14 0,-46Z';
const ALIENS = [
  (c, col) => { line(c, 'M-26,-70Q-46,-110 -62,-122M26,-70Q46,-110 62,-122', col, 11); circ(c, -64, -126, 15, C.yellow); circ(c, 64, -126, 15, C.yellow); fill(c, 'M0,-88C74,-88 92,-20 92,40C92,92 70,104 48,92Q24,78 0,96Q-24,78 -48,92C-70,104 -92,92 -92,40C-92,-20 -74,-88 0,-88Z', col); },
  (c, col) => { fill(c, 'M-74,-60L-96,-118L-34,-86ZM74,-60L96,-118L34,-86Z', col); circ(c, 0, 0, 92, col); line(c, 'M-50,76L-56,104M50,76L56,104', col, 26); circ(c, -58, 40, 11, 'rgba(255,255,255,.35)'); circ(c, 62, 34, 8, 'rgba(255,255,255,.35)'); },
  (c, col) => { line(c, 'M0,-86L0,-122', col, 11); c.save(); c.translate(0, -128); fill(c, starPath(20), C.yellow); c.restore(); fill(c, 'M-60,-60Q-60,-96 0,-96Q60,-96 60,-60L70,70Q72,100 44,100L-44,100Q-72,100 -70,70Z', col); line(c, 'M-62,10Q-104,14 -110,-24M62,10Q104,14 110,-24', col, 20); },
];
const alien = (i, col) => sprite(`alien|${i}|${col}`, 300, (c) => { ALIENS[i](c, col); if (col === BLANK) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(120,110,160,.12)'; c.fillRect(-150, 30, 300, 120); c.globalCompositeOperation = 'source-over'; } });
function alienFace(c, i, mood, blink) {
  if (i === 0) { if (blink) line(c, 'M-26,-22Q0,-8 26,-22', C.ink, 8); else { circ(c, 0, -22, 34, '#fff'); circ(c, 0, -18, 19, C.ink); circ(c, 7, -26, 7, '#fff'); } } else for (const x of i === 1 ? [-36, 36] : [-34, 0, 34]) { const y = i === 1 ? -14 : x ? -44 : -58; if (blink) line(c, `M${x - 14},${y}q14,9 28,0`, C.ink, 7); else { circ(c, x, y, i === 1 ? 24 : 17, '#fff'); circ(c, x, y + 2, i === 1 ? 14 : 10, C.ink); circ(c, x + 5, y - 4, 5, '#fff'); } }
  if (mood) fill(c, 'M-26,28Q0,36 26,28Q22,62 0,62Q-22,62 -26,28Z', '#8E2140'); else line(c, 'M-14,40Q0,48 14,40', C.ink, 7);
}

/** Pots, a bowl and a spoon: what the two paint games share. A tap on a pot is enough, dragging it over works too. */
class Mixing extends Play {
  hintAfter = 8;
  bowl(keys, x, max) {
    this.max = max; this.b = { x, y: 690, rx: 205, ry: 98, hop: 0 };
    this.pots = keys.map((k, i) => ({ k, x: 108 + (i % 2) * 190, y: (keys.length > 4 ? 300 : 380) + ((i / 2) | 0) * 220, born: 0, hop: 0 }));
    if (keys.length % 2) this.pots[keys.length - 1].x = 203;
    this.pots.forEach((q, i) => this.after(0.15 + i * 0.09, () => { this.tween(q, { born: 1 }, 0.45, ease.back); sfx.note(i, 0.12); }));
    this.falling = []; this.held = new Map(); this.stirrer = null; this.spoon = { x: x + 40, y: 640 }; this.turn = 0; this.busy = false;
    this.empty();
  }
  empty() { this.tweens = this.tweens.filter((w) => w.o !== this || !('level' in w.to)); this.used = false; this.drops = []; this.stir = 0; this.level = 0; this.made = null; }
  get coming() { return this.drops.length + this.falling.length + this.held.size; }
  inBowl(p, pad = 40) { return Math.hypot((p.x - this.b.x) / (this.b.rx + pad), (p.y - this.b.y) / (this.b.ry + pad + 20)) < 1; }
  /** A finger on a pot or on the bowl; true if it was. */
  grab(p) {
    if (this.busy) return true;
    let q = null, bd = 100;
    for (const o of this.pots) { const d = dist(p.x, p.y, o.x, o.y); if (d < bd) { bd = d; q = o; } }
    if (q) {
      // Paint that was used is rinsed away first; paint that wasn't can still be mixed further.
      if (this.made && !this.held.size && !this.falling.length) { if (this.used || this.drops.length >= this.max) this.wash(); else this.made = null; }
      if (this.coming >= this.max) { this.tween(this.b, { hop: 1 }, 0.5, ease.lin, () => { this.b.hop = 0; }); sfx.squeak(); return true; }
      this.held.set(p.id, { k: q.k, x: p.x, y: p.y }); sfx.pick(); q.hop = 0; this.tween(q, { hop: 1 }, 0.35, ease.lin, () => { q.hop = 0; }); return true;
    }
    if (this.inBowl(p) && this.drops.length && !this.made && !this.stirrer) { this.stirrer = { id: p.id, x: p.x, y: p.y }; this.churn(60); return true; }
    return false;
  }
  wash() { this.empty(); sfx.splash(); this.burst(this.b.x, this.b.y, 12, { kind: 'bubble', color: '#BFE6F5', speed: 380, lift: 160, size: 17 }); }
  move(p) {
    const h = this.held.get(p.id); if (h) { h.x = p.x; h.y = p.y; }
    const s = this.stirrer; if (s?.id === p.id) { const d = dist(p.x, p.y, s.x, s.y); s.x = p.x; s.y = p.y; if (this.inBowl(p, 90)) this.churn(d); }
  }
  up(p) {
    if (this.stirrer?.id === p.id) this.stirrer = null;
    const h = this.held.get(p.id); if (!h) return; this.held.delete(p.id);
    const f = { k: h.k, x: h.x, y: h.y, x0: h.x, y0: h.y, f: 0 }; this.falling.push(f);
    this.tween(f, { f: 1 }, 0.36, ease.lin, () => { this.falling.splice(this.falling.indexOf(f), 1); this.land(f.k); });
  }
  land(k) {
    this.drops.push(k); this.stir = 0; this.tween(this, { level: this.drops.length / this.max }, 0.3);
    sfx.splash(); sfx.note(this.drops.length * 2); this.burst(this.b.x, this.b.y, 10, { kind: 'dot', color: PAINT[k], speed: 420, lift: 220, size: 11 });
    if (new Set(this.drops).size === 1 && this.readyAlone()) this.ready();
  }
  /** Does paint of one kind count as mixed already? */
  readyAlone() { return false; }
  churn(d) {
    if (this.busy || this.made || !this.drops.length) return;
    this.turn += d / 130; this.acc = (this.acc ?? 0) + d; if (this.acc > 110) { this.acc = 0; sfx.brush(); sfx.note(2 + Math.round(this.stir * 6), 0.1); }
    if (this.drops.length + this.falling.length < this.needed) return;
    if (this.falling.length) return;
    this.stir = Math.min(1, this.stir + d / 1500);
    if (this.stir >= 1) this.ready();
  }
  ready() { this.stir = 1; this.made = mix(this.drops); this.stirrer = null; sfx.sparkle(); this.burst(this.b.x, this.b.y, 16, { kind: 'star', color: [this.made, '#fff'], speed: 460, lift: 160, size: 17 }); this.onMade(); }
  onMade() {}
  tickBowl(dt) {
    const s = this.stirrer, k = Math.min(1, dt * 18), b = this.b, tx = s ? clamp(s.x, b.x - b.rx * 0.75, b.x + b.rx * 0.75) : b.x + 70, ty = s ? clamp(s.y, b.y - b.ry * 0.6, b.y + b.ry * 0.6) : b.y - 10;
    this.spoon.x = lerp(this.spoon.x, tx, k); this.spoon.y = lerp(this.spoon.y, ty, k);
  }
  drawBowl(c, nudge = []) {
    const b = this.b, wob = Math.sin(b.hop * TAU * 3) * 10, x = b.x + wob, { rx, ry } = b;
    oval(c, x, b.y + 205, 170, 26, 'rgba(10,20,50,.25)');
    fill(c, new Path2D(`M${x - rx - 14},${b.y}C${x - rx},${b.y + 130} ${x - 110},${b.y + 205} ${x},${b.y + 205}C${x + 110},${b.y + 205} ${x + rx},${b.y + 130} ${x + rx + 14},${b.y}Z`), '#E9EEF8');
    fill(c, new Path2D(`M${x - rx + 30},${b.y + 70}C${x - rx + 60},${b.y + 150} ${x - 100},${b.y + 180} ${x - 60},${b.y + 190}`), 'rgba(120,140,180,.12)');
    oval(c, x, b.y, rx + 16, ry + 14, '#FFFDF6'); oval(c, x, b.y + 3, rx, ry, '#B7C3DA');
    if (this.level > 0 && this.drops.length) {
      const w = rx * (0.62 + 0.34 * this.level), h = ry * (0.62 + 0.34 * this.level), end = mix(this.drops), y = b.y + 14 * (1 - this.level) + 6, n = this.drops.length;
      c.save(); c.beginPath(); c.ellipse(x, y, w, h, 0, 0, TAU); c.clip(); c.fillStyle = this.made ?? blend(PAINT[this.drops[0]], end, this.stir); c.fillRect(x - w, y - h, w * 2, h * 2);
      if (!this.made && n > 1) { // each paint keeps its own streaks until they are stirred away
        c.translate(x, y); c.scale(1, h / w); const arms = n * 2;
        for (let i = 0; i < arms; i++) { c.beginPath(); for (let j = 0; j <= 14; j++) { const r = (j / 14) * w * 1.05, a = (i / arms) * TAU + this.turn * 0.55 + (j / 14) * (0.5 + this.turn * 0.35 % 9); if (j) c.lineTo(Math.cos(a) * r, Math.sin(a) * r); else c.moveTo(0, 0); } c.strokeStyle = blend(PAINT[this.drops[i % n]], end, this.stir); c.lineWidth = (w * 2.6) / arms; c.lineCap = 'round'; c.stroke(); }
      }
      c.restore(); oval(c, x - w * 0.45, y - h * 0.5, w * 0.2, h * 0.09, 'rgba(255,255,255,.45)', -0.3);
    }
    const call = !this.made && this.drops.length >= this.needed && !this.stirrer && !this.falling.length ? Math.sin(this.t * 6) * 26 : 0; // the spoon asks to be stirred
    if (!this.made || this.stirrer) at(c, this.spoon.x + call, this.spoon.y, 1, () => { line(c, 'M0,0L62,-190', 'rgba(10,20,50,.2)', 26); line(c, 'M0,0L58,-196', '#D99A5B', 22); line(c, 'M2,-20L54,-186', '#EDB97F', 6); oval(c, 0, 4, 34, 20, '#D99A5B'); });
    for (const q of this.pots) put(c, potOf(q.k), q.x, q.y - Math.sin(q.hop * Math.PI) * 18 - (nudge.includes(q.k) ? Math.abs(Math.sin(this.t * 5)) * 22 : 0), { scale: 0.94 * Math.max(0.01, q.born) });
  }
  drawDrops(c) {
    const drop = (k, x, y, s) => at(c, x, y, s, () => { line(c, DROP, '#FFFDF6', 16); fill(c, DROP, PAINT[k]); if (k === 'W') line(c, DROP, '#C9C5DA', 4); line(c, 'M-18,16Q-16,30 -4,33', 'rgba(255,255,255,.6)', 6); });
    for (const f of this.falling) drop(f.k, lerp(f.x0, this.b.x, f.f), lerp(f.y0, this.b.y, f.f) - Math.sin(f.f * Math.PI) * 190, 1.15 * (1 - f.f * 0.3));
    for (const h of this.held.values()) drop(h.k, h.x, h.y - 50, 1.3);
  }
  potHint(k) { const q = this.pots.find((o) => o.k === k); return q.born > 0.9 ? [{ x: q.x, y: q.y }, { x: (q.x + this.b.x) / 2, y: q.y - 40 }, { x: this.b.x, y: this.b.y }] : null; }
  stirHint() { return range(0, 16).map((i) => ({ x: this.b.x + Math.cos(i * 0.8) * 110, y: this.b.y + Math.sin(i * 0.8) * 45 })); }
}

// ------------------------------------------------------------------ Mix
const ORDERS = [['RY', 'BR', 'BY'], ['RW', 'BW', 'RY', 'BR', 'BY'], ['KW', 'BK', 'RW', 'BW', 'KR', 'BR']];
export class Mix extends Mixing {
  setup() {
    const lv = this.round; this.needed = 2;
    this.seen ??= new Set();
    const fresh = shuffle(ORDERS[lv].filter((o) => !this.seen.has(o)));
    // The later rounds always bring in what's new: white, then black.
    const first = fresh.find((o) => o.includes(['', 'W', 'K'][lv])), orders = lv ? [first, fresh.find((o) => o !== first)] : fresh.slice(0, 2);
    orders.forEach((o) => this.seen.add(o));
    this.bowl([['R', 'Y', 'B'], ['R', 'Y', 'B', 'W'], ['R', 'Y', 'B', 'W', 'K']][lv], Math.max(620, W * 0.49), 2);
    this.queue = orders.map((o, i) => ({ want: o, col: PAIR[o], kind: (lv + i + ((Math.random() * 2) | 0)) % 3, k: 0, x: W + 260, hop: 0 }));
    this.babies = []; this.miss = 0; this.cur = -1;
    this.kid = this.app.kid({ x: this.b.x, y: 425, scale: 0.42, host: true });
    this.nextGuest();
  }
  get guest() { return this.queue[this.cur]; }
  nextGuest() { this.cur++; this.miss = 0; this.bubble = 0; const g = this.guest; this.after(0.3, () => { sfx.boing(); this.tween(g, { x: W - 165 }, 0.7, ease.out, () => { this.tween(this, { bubble: 1 }, 0.4, ease.back); sfx.pop(); }); }); }
  down(p) {
    if (this.grab(p)) return;
    const g = this.guest;
    const baby = this.babies.find((q) => dist(p.x, p.y, q.x, q.y) < 75);
    if (baby) { baby.v = -620; sfx.squeak(); } else if (dist(p.x, p.y, g.x, 770) < 150) { sfx.giggle(); this.tween(g, { hop: 1 }, 0.5, ease.lin, () => { g.hop = 0; }); } else if (this.kid.hit(p.x, p.y)) { this.kid.play('giggle'); sfx.giggle(); }
  }
  onMade() {
    this.busy = true; const g = this.guest;
    if (this.made === g.col) {
      this.after(0.35, () => { // over the alien with it
        sfx.splash(); this.tween(this, { level: 0 }, 0.5);
        for (let i = 0; i < 12; i++) this.after(i * 0.04, () => this.burst(lerp(this.b.x, g.x, i / 11), lerp(this.b.y - 60, 690, i / 11) - Math.sin((i / 11) * Math.PI) * 190, 4, { kind: 'dot', color: g.col, speed: 170, size: 17 }));
        this.tween(this, { bubble: 0 }, 0.3);
        this.after(0.45, () => this.tween(g, { k: 1 }, 0.8, ease.io, () => {
          sfx.yes(); sfx.giggle(); this.kid.play('cheer'); this.burst(g.x, 740, 22, { kind: 'star', color: [g.col, '#fff', C.yellow] }); this.tween(g, { hop: 3 }, 1.2, ease.lin, () => { g.hop = 0; });
          this.after(1.1, () => { this.empty(); if (this.cur === this.queue.length - 1) this.win(1.8); else { this.tween(g, { x: W + 300 }, 0.6, ease.in); this.busy = false; this.nextGuest(); } });
        }));
      });
    } else {
      this.miss++; const col = this.made; // not what was asked for, but a baby alien likes it
      this.after(0.4, () => { sfx.boing(); this.babies.push({ x: this.b.x, y: this.b.y - 30, v: -900, vx: rand(-120, 120), col, kind: (Math.random() * 3) | 0, floor: 925 + rand(0, 35), t: rand(9) }); if (this.babies.length > 5) this.babies.shift(); this.kid.play('giggle'); sfx.giggle(); this.empty(); this.busy = false; });
    }
  }
  update(dt) {
    this.tickBowl(dt); this.kid.y = 425 + Math.sin(this.t * 1.3) * 12; this.kid.lookAt(this.held.values().next().value ?? this.stirrer ?? { x: this.guest.x, y: 700 });
    for (const q of this.babies) { q.v += 1900 * dt; q.y += q.v * dt; q.x = clamp(q.x + q.vx * dt, 400, W - 330); if (q.y > q.floor && q.v > 0) { q.y = q.floor; q.v = -rand(180, 420); q.vx = rand(-130, 130); } }
  }
  draw(c) {
    const g = this.guest, blink = this.t % 2.7 < 0.13;
    this.kid.draw(c, { shadow: false });
    this.drawBowl(c, this.miss > 1 && !this.made ? this.wanted() : []);
    for (const q of this.queue) {
      if (q.x > W + 250) continue;
      const y = 770 - Math.abs(Math.sin(q.hop * Math.PI)) * 60 + Math.sin(this.t * 2.2) * 5, s = 1.32;
      oval(c, q.x, 912, 110, 18, 'rgba(10,20,50,.2)'); put(c, alien(q.kind, BLANK), q.x, y, { scale: s });
      if (q.k > 0) { c.save(); c.beginPath(); c.rect(q.x - 220, y - 220, 440, 440 * q.k); c.clip(); put(c, alien(q.kind, q.col), q.x, y, { scale: s, lift: 0 }); c.restore(); }
      at(c, q.x, y, s, () => alienFace(c, q.kind, q.k > 0.9, blink));
    }
    if (this.bubble > 0) { // "this colour, please"
      const x = g.x - 30, y = 400; circ(c, g.x + 26, 575, 13 * this.bubble, '#FFFDF6'); circ(c, g.x + 8, 540, 20 * this.bubble, '#FFFDF6');
      at(c, x, y, this.bubble * (1 + Math.sin(this.t * 3) * 0.02), () => { circ(c, 0, 9, 124, 'rgba(10,20,50,.25)'); circ(c, 0, 0, 124, '#FFFDF6'); fill(c, 'M-12,-86C40,-102 62,-66 84,-34C104,0 72,30 66,58C54,96 2,74 -26,82C-70,90 -92,50 -82,14C-76,-14 -96,-36 -66,-60C-46,-78 -34,-80 -12,-86Z', g.col); circ(c, 92, 66, 12, g.col); circ(c, -88, -66, 9, g.col); line(c, 'M-46,-34Q-34,-54 -12,-58', 'rgba(255,255,255,.55)', 11); });
    }
    for (const q of this.babies) at(c, q.x, q.y, 0.46, () => { put(c, alien(q.kind, q.col), 0, 0, { lift: 10 }); alienFace(c, q.kind, true, (this.t + q.t) % 2.4 < 0.13); });
    this.drawDrops(c);
  }
  /** The paints still to go in. */
  wanted() { const w = [...this.guest.want]; for (const d of [...this.drops, ...this.falling.map((f) => f.k)]) { const i = w.indexOf(d); if (i >= 0) w.splice(i, 1); } return w; }
  hint() {
    if (this.busy || this.bubble < 0.9 || this.falling.length) return null;
    return this.drops.length < 2 ? this.potHint(this.wanted()[0]) : this.stirHint();
  }
}

// ------------------------------------------------------------------ Paintwork
export class Paintwork extends Mixing {
  hintAfter = 6;
  setup() {
    this.needed = 1; this.bowl(['R', 'Y', 'B', 'W', 'K'], Math.max(590, W * 0.45), 3);
    const s = clamp((W - this.b.x - 235) / 440, 0.84, 1.12); // the fins stay clear of the bowl
    this.ship = new Ship(this.app, W - 20 - 220 * s, 560 + (1.12 - s) * 240, s, {}, { next: 0 }); this.kids = [this.ship.kid];
    this.brush = null; this.gone = false; this.pulse = {};
    this.ok = { x: this.b.x, y: 250, r: 84 };
  }
  readyAlone() { return true; }
  part(p) { let best = null, bd = 135; for (const k in PARTS) { const q = this.spot(k), d = dist(p.x, p.y, q.x, q.y); if (d < bd) { bd = d; best = k; } } return best; }
  spot(k) { return { x: this.ship.x + PARTS[k].x * this.ship.scale, y: this.ship.y + PARTS[k].y * this.ship.scale }; }
  get full() { return Object.keys(PARTS).every((k) => this.ship.cols[k]); }
  down(p) {
    if (this.gone) return;
    if (this.full && dist(p.x, p.y, this.ok.x, this.ok.y) < this.ok.r + 14) { this.gone = this.busy = true; this.ship.launch(this); this.after(1.6, () => this.win(1.9)); return; }
    if (this.made && !this.brush && (this.inBowl(p) || this.part(p))) { this.brush = { id: p.id, x: p.x, y: p.y }; sfx.pick(); this.dab(p); return; }
    if (this.grab(p)) return;
    if (this.part(p)) { sfx.squeak(); this.b.hop = 0; this.tween(this.b, { hop: 1 }, 0.5, ease.lin, () => { this.b.hop = 0; }); } // paint first
  }
  move(p) { if (this.brush?.id === p.id) { const b = this.brush; b.x = p.x; b.y = p.y; if (this.part(p)) b.last = { x: p.x, y: p.y }; } else super.move(p); }
  up(p) { if (this.brush?.id === p.id) { const b = this.brush; this.dab(this.part(b) ? b : b.last ?? b); this.brush = null; /* slid past the rocket: the last part it touched */ } else super.up(p); }
  /** Paints where the brush comes down and where it is lifted, not everything it passes on the way. */
  dab(p) {
    const k = this.part(p); if (!k || this.ship.cols[k] === this.made) return;
    this.used = true; this.ship.cols[k] = this.made; const q = this.spot(k); sfx.splash(); sfx.note(Object.values(this.ship.cols).length + 2); this.burst(q.x, q.y, 14, { kind: 'dot', color: this.made, speed: 380, size: 14 }); this.ship.kid.play('nod');
  }
  update(dt) { this.tickBowl(dt); }
  draw(c) {
    this.ship.draw(c, this.t);
    this.drawBowl(c); this.drawDrops(c);
    const b = this.brush; if (this.made) { const rest = !b; put(c, thing('brush', this.made), rest ? this.b.x + 60 : b.x + 30, rest ? this.b.y - 60 + Math.sin(this.t * 3) * 8 : b.y + 40, { scale: 1.35, lift: rest ? 8 : 18 }); }
    if (this.full && !this.gone) at(c, this.ok.x, this.ok.y, 1 + Math.sin(this.t * 4) * 0.05, () => { circ(c, 0, 8, this.ok.r, 'rgba(10,20,50,.3)'); circ(c, 0, 0, this.ok.r, '#FFFDF6'); circ(c, 0, 0, this.ok.r - 12, C.green); fill(c, 'M0,-44C26,-24 30,4 22,28L-22,28C-30,4 -26,-24 0,-44ZM-24,8L-42,38L-20,32ZM24,8L42,38L20,32Z', '#fff'); circ(c, 0, -6, 9, C.green); });
  }
  hint() {
    if (this.gone || this.falling.length) return null;
    if (this.full) return [{ x: this.ok.x, y: this.ok.y }];
    const todo = Object.keys(PARTS).filter((k) => !this.ship.cols[k]);
    if (this.made) { const q = this.spot(todo[0]); if (this.drops.length > 1 || todo.length < 5) return [q]; }
    if (this.drops.length > 1) return this.stirHint();
    if (this.made && this.drops.length === 1) return this.potHint('R');
    return this.potHint('Y');
  }
}

export const SPACE = {
  id: 'space', host: 'big', color: '#5C9FC4', dark: '#1B4468', room,
  wear: (kid) => { kid.hooks.top = helmet(kid); },
  games: [
    { id: 'countdown', play: Countdown, round: () => ({}), icon: (c) => { at(c, -50, 6, 0.3, () => { rocketArt(c, { nose: C.red, body: C.white, band: C.yellow, finL: C.red, finR: C.red }); circ(c, 0, -48, 62, '#77738C'); circ(c, 0, -48, 48, '#BFE3F2'); }); [3, 2, 1].forEach((n, i) => num(c, n, [34, 50, 34][i], (i - 1) * 60, 0.5, C.white, 24)); } },
    { id: 'stars', play: Stars, round: () => ({}), icon: (c) => { line(c, 'M-62,46L-34,-46L48,-40', '#FFE680', 9); c.setLineDash([2, 17]); line(c, 'M48,-40L56,50', '#FFE680', 8); c.setLineDash([]); [[-62, 46], [-34, -46], [48, -40], [56, 50]].forEach(([x, y], i) => put(c, starNum(i + 1, i < 3), x, y, { scale: 0.52, lift: 4 })); } },
    { id: 'gap', play: Gap, round: () => ({}), icon: (c) => { put(c, wagon(4, C.green), -70, 14, { scale: 0.62 }); put(c, wagon(0, C.orange), 34, 14, { scale: 0.62 }); put(c, plate(5, C.blue), 38, -56, { scale: 0.62, rot: 0.12 }); } },
    rescue,
    { id: 'mix', play: Mix, round: () => ({}), icon: (c) => { at(c, -46, -42, 0.95, () => { line(c, DROP, '#FFFDF6', 14); fill(c, DROP, C.red); }); at(c, 46, -42, 0.95, () => { line(c, DROP, '#FFFDF6', 14); fill(c, DROP, C.yellow); }); at(c, 0, 46, 0.3, () => { oval(c, 0, 0, 260, 130, '#FFFDF6'); oval(c, 0, 4, 226, 104, C.orange); }); } },
    { id: 'paintwork', play: Paintwork, rounds: 1, round: () => ({}), icon: (c) => { at(c, -14, 12, 0.34, () => { rocketArt(c, { nose: C.purple, body: '#93C6F2', band: C.orange, finL: C.green, finR: C.pink }); circ(c, 0, -48, 62, '#77738C'); circ(c, 0, -48, 48, '#fff'); }, 0.15); put(c, thing('brush', 'purple'), 56, 30, { scale: 0.85 }); } },
  ],
};
/** The card on the home screen: numbers and a rocket. */
export function spaceSign(c, w) {
  at(c, w * 0.25, 20, 0.42, () => { rocketArt(c, { nose: C.red, body: C.white, band: C.yellow, finL: C.red, finR: C.red }); circ(c, 0, -48, 70, '#77738C'); circ(c, 0, -48, 54, '#BFE3F2'); }, 0.2);
  [1, 2, 3].forEach((n, i) => put(c, button(n, RINGS[i * 2 + 1]), w * 0.06 + i * w * 0.15, 150 - (i % 2) * 14, { scale: 0.42, lift: 5 }));
}
