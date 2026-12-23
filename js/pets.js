// Games for the dog and the cat, thought up by a four-year-old: scoop the poop, catch the flying
// pets before they get away, and help a scared pet jump onto the roof of a train.
import { W, H, EDGE, TAU, clamp, lerp, rand, dist, ease } from './core.js';
import { C, fill, line, circ, oval, box, paper, put, sprite } from './art.js';
import { SHAPES } from './props.js';
import { Play } from './games.js';
import { sfx, sayNumber } from './audio.js';
import { roofTrain, rails } from './trains.js';

// ---- pictures
export function garden(c, w) {
  const g = c.createLinearGradient(0, 0, 0, 620); g.addColorStop(0, '#7CCBEA'); g.addColorStop(1, '#DDF3EE'); c.fillStyle = g; c.fillRect(0, 0, w, H);
  circ(c, w * 0.74, 190, 78, '#FFE08A'); circ(c, w * 0.74, 190, 60, '#FFD35A');
  for (const [x, y, s] of [[0.2, 170, 0.36], [0.52, 110, 0.28], [0.6, 290, 0.22]]) { c.save(); c.translate(w * x, y); c.scale(s, s); fill(c, SHAPES.cloud, '#fff'); c.restore(); }
  paper(c, `M0,520Q${w * 0.25},430 ${w * 0.5},505T${w},470L${w},1000L0,1000Z`, '#A9D98A', -8);
  for (let x = 14; x < w; x += 74) paper(c, `M${x},640L${x},488L${x + 27},458L${x + 54},488L${x + 54},640Z`, '#FFF6E4', 5);
  c.fillStyle = '#F0E2C6'; c.fillRect(0, 520, w, 16); c.fillRect(0, 586, w, 16);
  paper(c, `M0,628Q${w * 0.3},600 ${w * 0.6},626T${w},616L${w},1000L0,1000Z`, '#86C45E', -8);
  for (let i = 0; i < 46; i++) { const x = ((i * 0.618) % 1) * w, y = 668 + ((i * 97) % 320); line(c, `M${x | 0},${y}l-8,-17M${x | 0},${y}l1,-22M${x | 0},${y}l9,-15`, '#6FAE4B', 5); }
  for (let i = 0; i < 12; i++) { const x = (((i * 0.382) + 0.07) % 1) * w, y = 690 + ((i * 71) % 290); circ(c, x, y, 9, [C.white, C.yellow, C.pink][i % 3]); circ(c, x, y, 4, C.orange); }
}
function poopArt(c) {
  const b = '#8A5A34', d = '#74482A';
  fill(c, 'M-62,46C-78,14 -48,4 -42,6C-56,-22 -28,-34 -18,-32C-22,-56 2,-58 8,-78C30,-62 30,-42 22,-32C48,-30 50,-6 40,6C72,8 74,34 62,46C40,58 -40,58 -62,46Z', b);
  line(c, 'M-40,8Q0,26 38,8M-18,-30Q4,-18 22,-30', d, 6);
  for (const x of [-18, 18]) { circ(c, x, 14, 10, '#fff'); circ(c, x + 1, 16, 5.5, C.ink); }
  line(c, 'M-12,34Q0,44 12,34', '#4A2A18', 5);
}
export const poop = () => sprite('poop', 180, poopArt);
export const bagArt = (full) => sprite('poopbag' + full, 230, (c) => {
  const k = '#3FA6A0', l = '#7CCBC4';
  if (full) {
    fill(c, 'M-10,-44C-78,-20 -88,80 0,84C88,80 78,-20 10,-44Z', k);
    fill(c, 'M-10,-46C-44,-92 -62,-86 -54,-58C-46,-44 -24,-42 0,-40C24,-42 46,-44 54,-58C62,-86 44,-92 10,-46Z', k); box(c, -17, -56, 34, 20, 9, '#2E7F78');
    line(c, 'M-46,18Q-48,46 -24,62', l, 9);
  } else {
    fill(c, 'M-66,-62L66,-62L76,70Q0,98 -76,70Z', k); oval(c, 0, -62, 66, 20, '#2E7F78');
    line(c, 'M-66,-58C-66,-112 -22,-112 -22,-72M66,-58C66,-112 22,-112 22,-72', k, 13);
    line(c, 'M-52,-20L-58,48', l, 9);
    c.save(); c.translate(6, 14); fill(c, 'M-24,14C-24,-6 24,-6 24,14C24,32 -24,32 -24,14Z', '#fff'); for (const [x, y] of [[-26, -8], [-9, -20], [9, -20], [26, -8]]) circ(c, x, y, 8.5, '#fff'); c.restore();
  }
}, { edge: 8 });

/** The bin, standing on 0,0. open runs from 0 to 1. */
export function bin(c, open = 0, happy = 0) {
  oval(c, 0, 2, 96, 16, 'rgba(45,20,70,.2)');
  fill(c, 'M-86,-190L86,-190L70,-8Q68,2 56,2L-56,2Q-68,2 -70,-8Z', '#E8743B');
  for (const x of [-46, 46]) line(c, `M${x},-168L${x * 0.86},-20`, '#CE5F2A', 9);
  if (open > 0.05) oval(c, 0, -190, 84, 15, '#5B2A18');
  for (const s of [-1, 1]) { if (happy > 0.4) line(c, `M${s * 26 - 12},-112q12,-20 24,0`, C.ink, 7); else { oval(c, s * 26, -114, 10, 14, C.ink); circ(c, s * 26 + 3, -119, 4, '#fff'); } }
  fill(c, 'M-22,-86Q0,-78 22,-86Q18,-54 0,-54Q-18,-54 -22,-86Z', '#7D1F36');
  c.save(); c.translate(-90, -192); c.rotate(-open * 1.15); box(c, -6, -22, 192, 28, 13, '#F58A2C'); box(c, 70, -38, 42, 18, 8, '#CE5F2A'); c.restore();
}

/** One wing with its root at 0,0. flap runs from -1 to 1. */
function wing(c, flap, k, far) {
  if (k < 0.02) return;
  c.save(); c.rotate(-0.35 - flap * 0.55); c.scale(k, k * (0.8 + 0.2 * Math.abs(flap)));
  const d = 'M-14,8C-60,-40 -92,-120 -150,-176C-78,-196 -8,-150 22,-86C36,-52 26,-10 14,8Z';
  c.save(); c.translate(0, 7); fill(c, d, 'rgba(45,20,70,.16)'); c.restore();
  fill(c, d, far ? '#CFE3F2' : '#F4FAFF'); line(c, 'M-104,-150Q-40,-116 -8,-34M-66,-162Q-10,-122 6,-50', far ? '#B3CDE2' : '#C9DFF0', 8);
  c.restore();
}
/** A bed for one pet: the back rim is drawn before the pet, the front after it. */
function basket(c, x, y, who, front, hop = 0) {
  const col = who === 'dog' ? C.blue : C.red, dark = who === 'dog' ? '#2B5FA8' : '#B8322B';
  c.save(); c.translate(x, y); c.scale(1 + hop * 0.08, 1 - hop * 0.08);
  if (!front) { oval(c, 0, 6, 176, 26, 'rgba(45,20,70,.18)'); oval(c, 0, -62, 160, 32, dark); } else {
    fill(c, 'M-164,-64Q0,-10 164,-64L146,-8Q140,10 118,10L-118,10Q-140,10 -146,-8Z', col);
    c.translate(0, -17); c.scale(0.5, 0.5);
    if (who === 'dog') { box(c, -44, -11, 88, 22, 8, '#fff'); for (const s of [-1, 1]) for (const v of [-1, 1]) circ(c, s * 46, v * 12, 16, '#fff'); }
    else { fill(c, 'M58,0C36,-34 -14,-36 -34,-6L-66,-26L-60,0L-66,26L-34,6C-14,36 36,34 58,0Z', '#fff'); circ(c, 32, -6, 5, col); }
  }
  c.restore();
}
const heart = (c, x, y, s, col) => { c.save(); c.translate(x, y); c.scale(s, s); fill(c, SHAPES.heart, col); c.restore(); };
/** Change a pose after the pet has worked out its own. */
const pose = (pet, q) => { Object.assign(pet.q, q); pet.solve(); };

// ------------------------------------------------------------------ Scoop
/** The pets go in the grass; the bag picks it up, and the bag goes in the bin. */
export class Scoop extends Play {
  setup({ who }) {
    // The last one in the row goes in first, so that the pets don't cross each other.
    this.pets = [...new Set(who)].reverse().map((id, i) => {
      const p = this.app.pet({ who: id, sit: false, x: -260 - i * 220, y: 716, scale: id === 'dog' ? 0.8 : 0.9 });
      return Object.assign(p, { jobs: [], strain: 0 });
    });
    const n = who.length, x0 = 330, x1 = W - 330;
    this.poops = who.map((id, i) => ({ id, tx: lerp(x0, x1, n === 1 ? 0.45 : i / (n - 1)), ty: 828 + (i % 2) * 70, x: 0, y: 0, k: 0, state: 'inside', wob: 0, seed: rand(9) }));
    for (const o of this.poops) this.pets.find((p) => p.def.id === o.id).jobs.push(o);
    this.pets.forEach((p, i) => this.after(0.2 + i * 1.2, () => this.next(p)));
    this.bag = { x: 160, y: 850, k: 0, full: false, state: 'home' };
    this.tween(this.bag, { k: 1 }, 0.5, ease.back);
    this.open = 0; this.glad = 0; this.finger = null; this.binned = 0;
  }
  get bin() { return { x: W - 130, y: 800 }; }
  /** Off to the next spot in the grass, or to somewhere to sit and watch. */
  next(p) {
    const o = p.jobs.shift(), at = o ? clamp(o.tx + (o.tx > p.x ? 90 : -90), 190, W - 340) : clamp(W * (this.pets.length === 1 ? 0.5 : p.def.id === 'cat' ? 0.26 : 0.68), 190, W - 340);
    p.sit = false; p.flip = at < p.x; p.play('walk');
    this.tween(p, { x: at }, Math.max(0.3, Math.abs(at - p.x) / 430), ease.lin, () => {
      p.stop();
      if (!o) { p.sit = true; return; }
      p.sit = true; this.tween(p, { strain: 1 }, 0.4); sfx.squeak();
      this.after(1, () => {
        const d = p.flip ? 1 : -1;
        sfx.poot(); p.strain = 0; o.state = 'falling'; o.x = p.x + d * 90; o.y = p.y - 20;
        this.burst(o.x, o.y - 20, 5, { kind: 'puff', color: '#C9D98A', speed: 160, g: -80, size: 15 });
        this.tween(o, { x: o.tx, y: o.ty, k: 1 }, 0.45, ease.back, () => { o.state = 'ground'; this.idle = Math.max(this.idle, 2); });
        this.after(0.5, () => { p.play('giggle', { done: () => this.next(p) }); sfx.giggle(); });
      });
    });
  }
  down(p) {
    const b = this.bag;
    if (!this.finger && b.state === 'home' && dist(p.x, p.y, b.x, b.y) < 135) { this.finger = { id: p.id, x: p.x, y: p.y, ox: b.x - p.x, oy: b.y - p.y }; sfx.pick(); return; }
    const o = this.poops.find((q) => q.state === 'ground' && dist(p.x, p.y, q.x, q.y) < 95);
    // Not with bare hands: the poop wobbles, and the bag shows that it wants to help.
    if (o) { sfx.squeak(); this.tween(o, { wob: 1 }, 0.5, ease.lin, () => { o.wob = 0; }); b.hop = 0; this.tween(b, { hop: 1 }, 0.5, ease.lin, () => { b.hop = 0; }); return; }
    if (dist(p.x, p.y, this.bin.x, this.bin.y - 90) < 130) { this.lid(0.5); sfx.boing(); return; }
    const pet = this.pets.find((q) => q.hit(p.x, p.y));
    if (pet && !pet.action && !pet.strain) { pet.play('giggle'); sfx.giggle(); }
  }
  move(p) { if (this.finger?.id === p.id) { this.finger.x = p.x; this.finger.y = p.y; } }
  up(p) { if (this.finger?.id === p.id) this.finger = null; }
  lid(s) { this.tween(this, { open: 1 }, 0.15, ease.out, () => this.after(s, () => this.tween(this, { open: 0 }, 0.25, ease.in))); }
  update(dt) {
    for (const p of this.pets) {
      p.lookAt(this.finger ? this.bag : null); p.update(dt);
      if (p.strain) pose(p, { squeeze: 1, squash: -0.06 * p.strain + Math.sin(this.t * 40) * 0.012 });
    }
    const b = this.bag, f = this.finger, at = this.bin;
    if (b.state !== 'home') return;
    if (f) {
      const k = Math.min(1, dt * 24); b.x = lerp(b.x, f.x + f.ox * 0.5, k); b.y = lerp(b.y, f.y + f.oy * 0.5 - 20, k);
      if (!b.full) {
        const o = this.poops.find((q) => q.state === 'ground' && dist(q.x, q.y, b.x, b.y + 20) < 105);
        if (o) { o.state = 'bagged'; b.full = true; b.hop = 0; this.tween(b, { hop: 1 }, 0.4, ease.lin, () => { b.hop = 0; }); sfx.pop(); sfx.yes(); this.burst(o.x, o.y, 9, { kind: 'star', color: C.yellow, speed: 360, size: 15 }); }
      }
    } else if (!b.full) { const k = Math.min(1, dt * 7); b.x = lerp(b.x, 160, k); b.y = lerp(b.y, 850, k); }
    if (b.full && Math.abs(b.x - at.x) < 135 && b.y > at.y - 420) {
      b.state = 'going'; this.finger = null; this.lid(0.75); sfx.whoosh();
      this.tween(b, { x: at.x, y: at.y - 330 }, 0.22, ease.out, () => this.tween(b, { y: at.y - 130, k: 0.45 }, 0.3, ease.in, () => {
        this.binned++; sfx.boing(); sfx.note(this.binned + 4); sayNumber(this.binned);
        this.burst(at.x, at.y - 210, 14, { kind: 'star', color: [C.yellow, C.white], speed: 460, lift: 200, size: 17 });
        this.glad = 1; this.tween(this, { glad: 0 }, 1.6, ease.lin);
        for (const p of this.pets) if (p.sit && !p.action && !p.strain) p.play('nod');
        if (this.binned >= this.poops.length) { b.state = 'done'; for (const p of this.pets) { p.sit = false; p.play('cheer'); } this.after(0.5, () => this.win()); return; }
        Object.assign(b, { x: 160, y: 850, k: 0, full: false, state: 'home' }); this.tween(b, { k: 1 }, 0.4, ease.back);
      }));
    }
  }
  draw(c) {
    for (const p of this.pets) p.draw(c);
    const at = this.bin, b = this.bag;
    if (b.state !== 'going') { c.save(); c.translate(at.x, at.y); bin(c, this.open, this.glad); c.restore(); }
    for (const o of this.poops) if (o.state === 'falling' || o.state === 'ground') {
      const w = Math.sin(this.t * 3 + o.seed) * 0.05;
      put(c, poop(), o.x + Math.sin(o.wob * TAU * 3) * 12, o.y, { scale: 0.95 * Math.max(0.01, o.k), sy: 1 + w, sx: 1 - w, lift: 6 });
      if (o.state === 'ground') for (let i = 0; i < 2; i++) { const a = this.t * (2.3 + i) + o.seed + i * 3, x = o.x + Math.cos(a) * 74, y = o.y - 62 + Math.sin(a * 1.7) * 26; oval(c, x - 6, y - 7, 7, 4, 'rgba(255,255,255,.8)', -0.6); oval(c, x + 6, y - 7, 7, 4, 'rgba(255,255,255,.8)', 0.6); oval(c, x, y, 8, 6, C.ink); }
    }
    if (b.state === 'done') return;
    const h = Math.sin((b.hop ?? 0) * Math.PI);
    put(c, bagArt(b.full), b.x, b.y - h * 34, { scale: Math.max(0.01, b.k) * (this.finger ? 1.08 : 1) * (1 + h * 0.08), rot: b.state === 'home' && !this.finger ? Math.sin(this.t * 2) * 0.05 : 0, lift: this.finger ? 24 : 10 });
    if (b.state === 'going') { c.save(); c.translate(at.x, at.y); if (b.k < 0.98) { c.beginPath(); c.rect(-200, -188, 400, 220); c.clip(); } bin(c, this.open, this.glad); c.restore(); if (b.k < 0.98) { c.save(); c.translate(at.x - 90, at.y - 192); c.rotate(-this.open * 1.15); box(c, -6, -22, 192, 28, 13, '#F58A2C'); c.restore(); } }
  }
  hint() {
    const b = this.bag; if (b.state !== 'home' || b.k < 0.9) return null;
    const to = { x: this.bin.x, y: this.bin.y - 190 };
    if (b.full) return [{ x: b.x, y: b.y }, to];
    const o = this.poops.find((q) => q.state === 'ground');
    return o ? [{ x: b.x, y: b.y }, { x: o.x, y: o.y }] : null;
  }
}

// ------------------------------------------------------------------ Escape
/** The pets have grown wings. Pull them back down into their own bed. One that gets away comes back by itself. */
export class Escape extends Play {
  setup({ who, again, speed }) {
    this.speed = speed;
    this.birds = who.map((id, i) => {
      const x = who.length === 1 ? W / 2 : W * (0.27 + i * 0.46), pet = this.app.pet({ who: id, x, y: 906, scale: id === 'dog' ? 0.66 : 0.76, flip: i === 1 });
      return { pet, id, home: x, x, y: 906, wings: 0, again, mode: 'rest', hop: 0, seed: rand(9), finger: null };
    });
    this.birds.forEach((b, i) => this.after(0.8 + i * 1.1, () => this.lift(b)));
  }
  lift(b) {
    if (this.over || b.mode !== 'rest') return;
    sfx.sparkle(); b.mode = 'grow'; b.pet.play('wave');
    this.tween(b, { wings: 1 }, 0.7, ease.back, () => { b.mode = 'fly'; b.pet.sit = false; b.pet.play('walk'); sfx.whoosh(); });
  }
  mid(b) { return { x: b.x, y: b.y - (b.id === 'dog' ? 130 : 105) }; }
  down(p) {
    let best = null, bd = 205;
    for (const b of this.birds) if (b.mode === 'fly' || b.mode === 'fall') { const m = this.mid(b), d = dist(p.x, p.y, m.x, m.y); if (d < bd) { bd = d; best = b; } }
    if (best) { const m = this.mid(best); best.mode = 'held'; best.finger = { id: p.id, x: p.x, y: p.y, ox: m.x - p.x, oy: best.y - p.y }; best.pet.play('walk'); sfx.pick(); sfx.giggle(); return; }
    const b = this.birds.find((q) => q.mode === 'home' && q.pet.hit(p.x, p.y));
    if (b && !b.pet.action) { b.pet.play('giggle'); sfx.giggle(); } else this.burst(p.x, p.y, 4, { kind: 'puff', color: '#fff', speed: 160, g: -60, size: 15 });
  }
  move(p) { for (const b of this.birds) if (b.finger?.id === p.id) { b.finger.x = p.x; b.finger.y = p.y; } }
  up(p) { for (const b of this.birds) if (b.finger?.id === p.id) { b.finger = null; if (b.mode === 'held') { b.mode = 'fly'; sfx.whoosh(); } } }
  settle(b) {
    b.mode = 'land'; b.finger = null; sfx.yes();
    this.tween(b, { x: b.home, y: 906 }, 0.25, ease.out, () => {
      b.pet.stop(); b.pet.sit = true; b.hop = 0; this.tween(b, { hop: 1 }, 0.4, ease.lin, () => { b.hop = 0; }); sfx.boing();
      this.burst(b.x, 850, 12, { color: '#F4FAFF', speed: 420, lift: 200, size: 24, g: 260, life: 1.8 });
      this.tween(b, { wings: 0 }, 0.4, ease.in);
      if (b.again > 0) { b.again--; b.mode = 'rest'; b.pet.play('giggle'); this.after(1.8, () => this.lift(b)); } else {
        b.mode = 'home'; b.pet.play('nod');
        if (this.birds.every((q) => q.mode === 'home')) this.after(0.5, () => { for (const q of this.birds) q.pet.play('giggle'); this.win(); });
      }
    });
  }
  update(dt) {
    for (const b of this.birds) {
      if (b.mode === 'fly') {
        b.y -= this.speed * dt; b.x += Math.sin(this.t * 0.8 + b.seed) * 120 * dt;
        b.pet.flip = Math.sin(this.t * 0.8 + b.seed) < 0;
        if (b.y < -30) { b.mode = 'away'; this.after(1.1, () => { b.mode = 'fall'; b.x = rand(240, W - 240); sfx.giggle(); }); }
      } else if (b.mode === 'fall') { b.y += 230 * dt; if (b.y > 520) b.mode = 'fly'; } else if (b.mode === 'held') {
        const f = b.finger, k = Math.min(1, dt * 14); b.x = lerp(b.x, f.x + f.ox * 0.4, k); b.y = Math.min(906, lerp(b.y, f.y + f.oy, k));
        if (Math.abs(b.x - b.home) < 150 && b.y > 740) this.settle(b);
      }
      b.x = clamp(b.x, 170, W - 170);
      const p = b.pet; p.x = b.x; p.y = b.y + (b.mode === 'fly' ? Math.sin(this.t * 5 + b.seed) * 9 : 0);
      p.lookAt(null); p.update(dt);
      if (b.mode === 'fly' || b.mode === 'held' || b.mode === 'fall') pose(p, { pitch: b.mode === 'held' ? 6 : -9, tail: Math.sin(this.t * 9) * 14 });
    }
  }
  draw(c) {
    for (const b of this.birds) basket(c, b.home, 940, b.id, false, Math.sin(b.hop * Math.PI));
    for (const b of this.birds) {
      if (b.mode === 'away') continue;
      const a = b.pet.at('back'), dir = b.pet.flip ? -1 : 1, flap = Math.sin(this.t * (b.mode === 'held' ? 22 : 13) + b.seed) * (b.mode === 'grow' ? 0.3 : 1), s = b.pet.scale * 1.25 * b.wings;
      const w = (far) => { c.save(); c.translate(a.x + (far ? 34 : 0) * dir, a.y + (far ? 4 : 12)); c.scale(dir, 1); wing(c, far ? flap * 0.85 : flap, s, far); c.restore(); };
      w(true); b.pet.draw(c, { shadow: false }); w(false);
    }
    for (const b of this.birds) basket(c, b.home, 940, b.id, true, Math.sin(b.hop * Math.PI));
  }
  hint() {
    const b = this.birds.find((q) => (q.mode === 'fly' || q.mode === 'fall') && this.mid(q).y > 120 && q.y < 860);
    if (!b) return null;
    const m = this.mid(b); return [m, { x: b.home, y: m.y + (880 - b.y) }];
  }
}

// ------------------------------------------------------------------ Jump
/** The pet wants to get on the roof, but doesn't dare. Stroke it until it is brave, then let it jump. */
export class Jump extends Play {
  setup({ who, crate }) {
    this.queue = who.slice(); this.crate = crate; this.riders = []; this.ride = 0; this.pet = null; this.finger = null; this.toot = 0;
    this.trainX = Math.max(560, W * 0.44); this.trainW = W + 10 - this.trainX;
    this.total = who.length;
    this.come();
  }
  get roof() { return 560; }
  /** Where a pet stands: 0 on the ground, then (maybe) the crate, then its place on the roof. */
  spot(i) {
    const steps = [{ x: this.crate ? 180 : 250, y: 925 }];
    if (this.crate) steps.push({ x: this.trainX - 125, y: 752 });
    steps.push({ x: this.trainX + (this.trainW - 140) * (this.total === 1 ? 0.5 : 0.7 - this.riders.length * 0.46), y: this.roof });
    return steps[i];
  }
  get last() { return this.crate ? 2 : 1; }
  come() {
    const id = this.queue.shift(), to = this.spot(0), p = this.pet = this.app.pet({ who: id, sit: false, x: -260, y: to.y, scale: id === 'dog' ? 0.68 : 0.8 });
    this.step = 0; this.brave = 0; this.mode = 'walk'; this.fear = 0; this.up0 = null; p.play('walk');
    this.tween(p, { x: to.x }, 1.2, ease.lin, () => { p.stop(); this.wait(); });
  }
  wait() { this.mode = 'scared'; this.brave = 0; this.tween(this, { fear: 1 }, 0.4); this.pet.play('oops'); sfx.back(); this.idle = Math.max(this.idle, 2.5); }
  near(p) { const q = this.pet; if (!q) return false; const h = q.def.id === 'dog' ? 130 : 110; return dist(p.x, p.y, q.x, q.y - h) < 190; }
  down(p) {
    if (this.finger) return;
    if (this.near(p)) {
      if (this.mode === 'brave') { this.leap(); return; }
      if (this.mode === 'scared') { this.finger = { id: p.id, x: p.x, y: p.y, acc: 0 }; this.cheer(0.08); return; }
    }
    const r = this.riders.find((q) => q.hit(p.x, p.y));
    if (r && !r.action) { r.play('giggle'); sfx.giggle(); return; }
    if (p.x > this.trainX && p.y > this.roof) { sfx.toot(); this.toot = 0; this.tween(this, { toot: 1 }, 0.5, ease.lin, () => { this.toot = 0; }); }
  }
  move(p) {
    const f = this.finger; if (f?.id !== p.id) return;
    const d = dist(p.x, p.y, f.x, f.y); f.x = p.x; f.y = p.y;
    if (this.mode === 'scared' && this.near(p)) { f.acc += d; this.cheer(Math.min(d, 60) / 1300); }
    // Still stroking when it dares: a swipe up is enough to send it.
    if (this.mode === 'brave' && this.up0 !== null) { this.up0 = Math.max(this.up0, p.y); if (this.up0 - p.y > 130 && this.t - this.since > 0.35) this.leap(); }
  }
  up(p) { if (this.finger?.id === p.id) { this.finger = null; this.up0 = null; } }
  /** A little courage. Every third of it is a heart. */
  cheer(k) {
    const was = Math.floor(this.brave * 3 + 1e-6); this.brave = Math.min(1, this.brave + k); this.fear = 1 - this.brave;
    const now = Math.floor(this.brave * 3 + 1e-6);
    if (now > was) { sfx.note(now + 3); const h = this.pet.at('headTop'); this.burst(h.x, h.y - 60, 6, { kind: 'star', color: [C.pink, C.red], speed: 300, size: 14 }); }
    if (this.brave >= 1 - 1e-6) { this.brave = 1; this.mode = 'brave'; this.since = this.t; this.up0 = this.finger ? this.finger.y : null; sfx.yes(); this.pet.play('nod'); this.idle = 2.5; }
  }
  leap() {
    const p = this.pet, a = { x: p.x, y: p.y }, b = this.spot(++this.step), m = { k: 0 };
    this.mode = 'jump'; this.finger = null; this.up0 = null; p.stop(); p.flip = false; sfx.boing(); sfx.whoosh();
    this.burst(a.x, a.y, 8, { kind: 'puff', color: '#fff', speed: 260, g: -40, size: 17 });
    this.arc = m;
    this.tween(m, { k: 1 }, 0.85, ease.lin, () => {
      this.arc = null; p.x = b.x; p.y = b.y; sfx.pop(); this.burst(b.x, b.y, 14, { kind: 'star', color: C.yellow, speed: 460, lift: 160 });
      this.land = 1; this.tween(this, { land: 0 }, 0.5, ease.out);
      if (this.step < this.last) { this.mode = 'walk'; this.after(0.5, () => this.wait()); return; }
      p.play('cheer'); this.riders.push(p); this.pet = null; this.mode = 'on'; sfx.win();
      this.after(1.5, () => { if (this.queue.length) this.come(); else this.leave(); });
    });
    Object.assign(m, { a, b });
  }
  leave() {
    for (const p of this.riders) { p.sit = true; p.ox = p.x; }
    sfx.toot(); this.after(0.45, () => sfx.toot()); this.win(2.5);
    this.after(0.4, () => this.tween(this, { ride: W + 300 }, 2.4, ease.in));
  }
  land = 0;
  update(dt) {
    for (const r of this.riders) { r.lookAt(null); if (this.ride) r.x = r.ox + this.ride; r.update(dt); }
    const p = this.pet; if (!p) return;
    if (this.arc) { const { a, b, k } = this.arc; p.x = lerp(a.x, b.x, k); p.y = lerp(a.y, b.y, k) - Math.sin(k * Math.PI) * 170 * (1 - 0.35 * k); }
    p.lookAt(this.mode === 'scared' && this.finger ? this.finger : this.mode === 'walk' ? null : this.spot(Math.min(this.step + 1, this.last)));
    p.sit = false; p.update(dt);
    if (this.arc) { const k = this.arc.k; pose(p, { pitch: lerp(-24, 14, k), fl: -48, fr: -62, bl: 36, br: 26, happy: 1, mouth: 1, earL: -16, earR: -16 }); }
    else if (this.mode === 'scared') pose(p, { x: Math.sin(this.t * 46) * 3.5 * this.fear, squash: p.q.squash - 0.09 * this.fear, earL: -26 * this.fear, earR: -26 * this.fear, hy: p.q.hy + 14 * this.fear, tail: 34 * this.fear, happy: this.finger ? 1 : 0 });
    else if (this.mode === 'brave') pose(p, { squash: p.q.squash + Math.sin(this.t * 9) * 0.07, happy: 0 });
    else if (this.land) pose(p, { squash: -0.2 * Math.sin(this.land * Math.PI) });
  }
  draw(c) {
    rails(c, 952);
    if (this.crate) { const x = this.trainX - 125; box(c, x - 88, 762, 176, 168, 10, 'rgba(45,20,70,.2)'); box(c, x - 88, 752, 176, 168, 10, '#C98A4E'); line(c, `M${x - 74},768L${x + 74},904M${x + 74},768L${x - 74},904`, '#B0733A', 16); c.strokeStyle = '#A5683F'; c.lineWidth = 14; c.strokeRect(x - 81, 759, 162, 154); }
    c.save(); c.translate(this.ride, Math.sin(this.toot * Math.PI) * -10 + (this.ride ? Math.sin(this.t * 22) * 2 : 0)); roofTrain(c, this.trainX, this.roof, this.trainW, 945, this.t); c.restore();
    for (const r of this.riders) r.draw(c);
    const p = this.pet; if (!p) return;
    if (this.mode === 'brave') {
      const b = this.spot(this.step + 1);
      for (let i = 1; i < 14; i++) { const k = i / 14, x = lerp(p.x, b.x, k), y = lerp(p.y, b.y, k) - Math.sin(k * Math.PI) * 170 * (1 - 0.35 * k) - 60, on = (this.t * 1.1) % 1; circ(c, x, y, 9 + 8 * Math.max(0, 1 - Math.abs(on - k) * 6), '#fff'); }
    }
    p.draw(c);
    if (this.mode === 'scared' || this.mode === 'brave') {
      const h = p.at('headTop'), y = Math.max(120, h.y - 74);
      for (let i = 0; i < 3; i++) { const k = clamp(this.brave * 3 - i, 0, 1), x = h.x + (i - 1) * 76; heart(c, x, y, 0.15, '#fff'); heart(c, x, y, 0.115, '#F3D5DE'); if (k > 0) heart(c, x, y, 0.115 * k * (1 + (this.mode === 'brave' ? Math.sin(this.t * 9) * 0.08 : 0)), C.red); }
      if (this.fear > 0.35) for (const s of [-1, 1]) { const k = (this.t * 1.3 + (s > 0 ? 0.5 : 0)) % 1; c.globalAlpha = 1 - k; c.save(); c.translate(h.x + s * (92 + k * 26), h.y + 30 + k * 36); c.scale(0.2, 0.2); fill(c, 'M0,-74C40,-24 56,0 56,24C56,54 30,72 0,72C-30,72 -56,54 -56,24C-56,0 -40,-24 0,-74Z', '#6FC3EA'); c.restore(); c.globalAlpha = 1; }
    }
  }
  hint() {
    const p = this.pet; if (!p) return null;
    const y = p.y - (p.def.id === 'dog' ? 130 : 110);
    if (this.mode === 'scared') return [0, 1, 0, 1, 0, 1].map((k) => ({ x: p.x + (k ? 95 : -85), y: y + (k ? 8 : -8) }));
    if (this.mode === 'brave') return [{ x: p.x, y }];
    return null;
  }
}

// ---- the world
export const PETS_WORLD = {
  id: 'pets', pets: true, color: '#9BD67A', dark: '#3F7A34', room: garden,
  games: [
    { id: 'scoop', play: Scoop, icon: (c) => { put(c, bagArt(false), -38, 8, { scale: 0.72, rot: -0.12 }); put(c, poop(), 48, 30, { scale: 0.8 }); },
      round: (lv) => ({ who: [['dog'], ['cat', 'cat'], ['cat', 'dog', 'dog']][lv] }) },
    { id: 'escape', play: Escape, icon: (c) => { for (const s of [1, -1]) { c.save(); c.translate(s * -16, 50); c.scale(s, 1); wing(c, -1.1, 0.66, false); c.restore(); } c.save(); c.translate(0, 34); for (const [x, y] of [[-34, -10], [-12, -30], [12, -30], [34, -10]]) circ(c, x, y, 12, C.ink); fill(c, 'M-32,22C-32,-10 32,-10 32,22C32,46 -32,46 -32,22Z', C.ink); c.restore(); },
      round: (lv) => ({ who: [['dog'], ['dog', 'cat'], ['cat', 'dog']][lv], again: lv === 2 ? 1 : 0, speed: [80, 95, 125][lv] }) },
    { id: 'jump', play: Jump, icon: (c) => { c.save(); c.translate(-20, 0); c.scale(0.42, 0.42); roofTrain(c, -120, 60, 420, 250, 0); c.restore(); line(c, 'M-86,60Q-70,-80 -4,-34', '#fff', 11); fill(c, 'M14,-10L-26,-26L8,-60Z', '#fff'); heart(c, 44, -44, 0.13, C.red); },
      round: (lv) => ({ who: [['dog'], ['cat'], ['dog', 'cat']][lv], crate: lv === 1 }) },
  ],
};
