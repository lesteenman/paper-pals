// The family's morning and evening: shaving, brushing teeth, and doing hair with the box from home.
// Each game is a few steps on one big face. A step is one of three things:
//   rub:   a tool that follows the finger over `cells` (foam, razor, brush, spray)
//   items: things to drag onto the person; `target` for one right place, `onto` for anywhere that fits
//   tap:   one big thing to tap (opening the box)
// As everywhere: nothing can go wrong, and the last crumbs of a step finish by themselves.
import { W, H, TAU, clamp, lerp, rand, pick, dist, shuffle, ease } from './core.js';
import { sfx } from './audio.js';
import { C, shade, circ, line, fill, oval, put, starPath, Backdrop } from './art.js';
import { thing } from './props.js';
import { Play } from './games.js';
import { Meter, TICK, todo } from './meter.js';
import { bathroom, care, hairbox, CLIPS } from './bathroom.js';

export class Care extends Play {
  constructor(g, app) {
    super(g, app);
    const night = g.night && Math.random() < 0.5; // teeth are brushed twice a day
    this.back = new Backdrop((c, w) => bathroom(c, w, night));
  }
  setup(r) {
    this.meter ??= new Meter();
    Object.assign(this, { kid: null, rest: { x: W * 0.84, y: H * 0.58 }, under: null, over2: null, tick: null, finish: null, finger: null, held: null, busy: false, at: -1, items: [], acc: 0, x: W + 250, y: H * 0.58 }, r);
    this.next();
  }
  get st() { return this.steps[this.at]; }
  /** From the stage to the head's own space (head centre 0,-478, half as wide as 132), and back. */
  toHead(p) { const m = this.kid.m.head, d = m[0] * m[3] - m[1] * m[2], x = p.x - m[4], y = p.y - m[5]; return { x: (m[3] * x - m[2] * y) / d, y: (m[0] * y - m[1] * x) / d }; }
  toStage(q) { return this.kid.at([q.x, q.y], 'head'); }

  next() {
    this.at++; this.busy = false; this.acc = 0; this.k = 0; this.finger = null; this.idle = Math.min(this.idle, 2);
    const s = this.st;
    if (!s) { this.busy = true; this.after(this.finish?.() ?? 0.2, () => this.win(2.4)); return; }
    s.begin?.(); this.meter.start();
    if (s.eager) this.idle = 3.5; // show it soon: this one isn't obvious
    if (s.cells) { for (const q of s.cells) q.k = 0; this.x = W + 250; this.y = this.rest.y; }
    if (s.items) s.items.forEach((o, i) => { Object.assign(o, { hx: o.x, hy: o.y, s: 0, lift: 0, rot: 0, seed: rand(9), state: 'idle' }); this.items.push(o); if (s.again) o.s = o.scale; else this.after(0.1 + i * 0.09, () => { this.tween(o, { s: o.scale ?? 1 }, 0.45, ease.back); sfx.note(i, 0.12); }); });
  }
  done() {
    if (this.busy) return;
    this.busy = true; this.finger = null;
    const s = this.st, wait = Math.max(s.end?.() ?? 0.5, s.cells ? TICK + 0.1 : 0);
    if (s.cells) { const m = s.cells.map((q) => this.toStage(q)), avg = (k) => m.reduce((v, q) => v + q[k], 0) / m.length; this.meter.tick(avg('x'), avg('y')); this.burst(avg('x'), avg('y'), 18, { kind: 'star', color: [C.yellow, '#fff'], speed: 620, size: 18 }); }
    if (this.at < this.steps.length - 1) sfx.yes();
    this.after(wait, () => this.next());
  }

  down(p) {
    const s = this.st;
    if (this.busy || !s) return;
    if (s.tap) { if (dist(p.x, p.y, s.tap.x, s.tap.y) < s.tap.r) this.done(); else this.poke(p); return; }
    if (s.cells) { if (!this.finger) { this.finger = { id: p.id, x: p.x, y: p.y, lx: p.x, ly: p.y }; sfx.pick(); } return; }
    if (this.held) return;
    let best = null, bd = 120;
    for (const o of this.items) if (o.state === 'idle' || (o.state === 'on' && s.again)) { const q = o.state === 'on' ? this.toStage(o.u) : o, d = dist(p.x, p.y, q.x, q.y) + (o.state === 'on' ? 40 : 0); if (d < bd) { bd = d; best = o; } }
    // The other way round is fine too: `carry` is what the things go onto, and it can be brought to them.
    const b = s.carry;
    if (!best && b?.state === 'idle' && dist(p.x, p.y, b.x + 70, b.y + 60) < 180) { b.state = 'held'; this.held = { id: p.id, o: b, x: p.x, y: p.y, dx: b.x - p.x, dy: b.y - p.y }; sfx.pick(); return; }
    if (!best) { this.poke(p); if (s.eager) this.idle = 5; return; } // not that: show how, right away
    if (best.state === 'on') Object.assign(best, this.toStage(best.u));
    best.state = 'held'; this.held = { id: p.id, o: best, x: p.x, y: p.y }; this.tween(best, { lift: 1 }, 0.15); sfx.pick();
    this.items.push(...this.items.splice(this.items.indexOf(best), 1));
  }
  poke(p) { if (this.kid.hit(p.x, p.y) && !this.kid.action) { this.kid.play('giggle'); sfx.giggle(); } }
  move(p) { for (const f of [this.finger, this.held]) if (f?.id === p.id) { f.x = p.x; f.y = p.y; } }
  up(p) {
    if (this.finger?.id === p.id) this.finger = null;
    const f = this.held, s = this.st;
    if (f?.id !== p.id) return;
    this.held = null;
    const o = f.o;
    if (o === s?.carry && !this.busy) {
      const t = this.items.filter((q) => q.state === 'idle').sort((a, b) => dist(a.x, a.y, o.x, o.y) - dist(b.x, b.y, o.x, o.y))[0];
      o.state = 'back'; this.tween(o, { x: o.hx, y: o.hy, rot: 0 }, 0.4, ease.out, () => { o.state = 'idle'; });
      if (t && Math.min(dist(t.x, t.y, o.x, o.y), dist(t.x, t.y, f.x, f.y)) < 190) this.land(t, s.target()); else { sfx.back(); this.idle = 5; }
      return;
    }
    if (s && !this.busy) {
      if (s.target) { const t = s.target(); if (Math.min(dist(o.x, o.y, t.x, t.y), dist(f.x, f.y, t.x, t.y)) < t.r) { this.land(o, t); return; } } else {
        const u = s.onto(this.toHead(o)) ?? s.onto(this.toHead(f));
        if (u) { o.state = 'on'; o.u = u; o.lift = 0; o.pop = 0; this.tween(o, { pop: 1 }, 0.4, ease.lin); s.each?.(o); sfx.pop(); sfx.note(this.items.filter((q) => q.state === 'on').length + 2); this.burst(o.x, o.y, 9, { kind: 'star', color: [C.yellow, '#fff'], speed: 380, size: 15 }); if (!this.items.some((q) => q.state === 'idle' || q.state === 'back')) this.done(); return; }
      }
      sfx.back(); if (s.eager) this.idle = 5;
    }
    o.state = 'back'; this.tween(o, { x: o.hx, y: o.hy, lift: 0, rot: 0 }, 0.4, ease.out, () => { o.state = 'idle'; });
  }
  /** One of the choices was made; the others leave. */
  land(o, t) {
    o.state = 'in'; this.st.chosen = o; const s = this.st;
    this.tween(o, { x: t.x + (t.dx ?? 0), y: t.y + (t.dy ?? 0), lift: 0, rot: t.rot ?? 0 }, 0.22);
    for (const q of this.items) if (q !== o && q.state !== 'on') { q.state = 'gone'; this.tween(q, { s: 0 }, 0.3, ease.in); }
    this.after(s.stay ?? 0.35, () => { this.tween(o, { s: 0 }, 0.3, ease.in, () => { this.items = this.items.filter((q) => q.state === 'on'); }); });
    this.done();
  }

  update(dt) {
    const s = this.st, f = this.finger, k = Math.min(1, dt * (f ? 26 : 5));
    const home = s?.cells && !this.busy ? this.rest : { x: W + 300, y: this.rest.y };
    this.x = lerp(this.x, f ? f.x : home.x, k); this.y = lerp(this.y, f ? f.y : home.y, k);
    this.tick?.(dt); this.meter.update(dt);
    this.kid.lookAt(this.kid.face.eyes || this.busy ? null : f ? this : this.held?.o ?? null);
    const h = this.held;
    if (h) { const o = h.o, q = Math.min(1, dt * 26), nx = lerp(o.x, h.x + (h.dx ?? 0), q); o.rot = lerp(o.rot, clamp((nx - o.x) / Math.max(dt, 0.004) / 5000, -0.35, 0.35), 0.2); o.x = nx; o.y = lerp(o.y, h.y + (h.dy ?? -26), q); }
    if (!f || !s?.cells || this.busy) return;
    const d = dist(f.x, f.y, f.lx, f.ly), n = Math.max(1, Math.ceil(d / 22)), a = this.toHead({ x: f.lx, y: f.ly }), b = this.toHead(f);
    let hit = 0;
    for (const q of s.cells) {
      if (q.k >= 1) continue;
      let near = 1e9;
      for (let i = 1; i <= n; i++) near = Math.min(near, dist(q.x, q.y, lerp(a.x, b.x, i / n), lerp(a.y, b.y, i / n)));
      if (near < s.reach) { const before = q.k; q.k = Math.min(1, q.k + d / s.work + dt * (s.still ?? 0.6)); hit += q.k - before; if (q.k >= 1) s.each?.(q); }
    }
    f.lx = f.x; f.ly = f.y;
    const all = s.cells.reduce((v, q) => v + q.k, 0) / s.cells.length;
    s.progress?.(all); this.k = all / (s.enough ?? 0.93);
    this.acc += hit > 0 ? d + dt * 60 : 0;
    if (this.acc > (s.beat ?? 90)) { this.acc = 0; sfx[s.snd ?? 'brush'](); sfx.note(Math.round(all * 9), 0.1); if (s.fx) this.burst(f.x, f.y, 3, s.fx); }
    if (all > (s.enough ?? 0.93)) { for (const q of s.cells) if (q.k < 1) this.tween(q, { k: 1 }, 0.25); this.after(0.27, () => s.progress?.(1)); this.done(); }
  }

  /** Things on the head, drawn from the character's own hook so that they move along. */
  drawOn(c) {
    const z = this.kid.size;
    for (const o of this.items) if (o.state === 'on') { const p = Math.sin((o.pop ?? 1) * Math.PI) * 0.3; put(c, o.sprite, o.u.x, o.u.y, { scale: ((o.worn ?? 0.8) * (1 + p)) / z, rot: o.u.rot ?? 0, lift: 5 / z }); }
  }
  draw(c) {
    this.under?.(c);
    this.kid.draw(c);
    this.over2?.(c);
    const s = this.st;
    if (s?.mark && !this.busy) for (const q of s.cells) if (q.k < 0.7) { const p = this.toStage(q); todo(c, p.x, p.y, this.t + q.seed * 0.1); }
    if (this.held && s?.target) { const t = s.target(), k = this.t % 1; c.beginPath(); c.arc(t.x, t.y, 60 + k * 50, 0, TAU); c.strokeStyle = `rgba(255,255,255,${1 - k})`; c.lineWidth = 12; c.stroke(); }
    for (const o of this.items) if (o.state !== 'on' && o.s > 0.01) put(c, o.sprite, o.x, o.y + (o.state === 'idle' ? Math.sin(this.t * 2 + o.seed) * 3 : 0), { scale: o.s * (1 + o.lift * 0.14), rot: o.rot, lift: 6 + o.lift * 22 });
    if (this.x < W + 240) { const t = this.tool ?? s?.tool; if (t) put(c, t, this.x, this.y, { scale: (this.finger ? 1.05 : 1.15) * (s?.toolSize ?? 1), rot: this.finger ? Math.sin(this.acc / 14) * 0.05 : Math.sin(this.t * 3) * 0.08, lift: this.finger ? 10 : 20 }); this.tool = s?.tool; }
    if (s?.cells) this.meter.draw(c, W / 2, 62, this.k);
    this.meter.drawTick(c);
  }
  hint() {
    const s = this.st;
    if (this.busy || !s) return null;
    if (s.tap) return [{ x: s.tap.x, y: s.tap.y }];
    if (s.cells) {
      // Through whatever is still to do, nearest first.
      const left = s.cells.filter((q) => q.k < 1), out = [];
      let q = left[0];
      while (q && out.length < 7) { out.push(this.toStage(q)); left.splice(left.indexOf(q), 1); q = left.sort((a, b) => dist(a.x, a.y, q.x, q.y) - dist(b.x, b.y, q.x, q.y)).find((o) => dist(o.x, o.y, q.x, q.y) > s.reach * 0.6) ?? left[0]; }
      return out.length === 1 ? [{ x: out[0].x - 45, y: out[0].y }, { x: out[0].x + 45, y: out[0].y }, out[0]] : out;
    }
    const o = this.items.find((q) => q.state === 'idle' && q.s > 0.5);
    if (!o) return null;
    const t = s.target ? s.target() : this.toStage(s.show(o));
    return [{ x: o.x, y: o.y }, { x: (o.x + t.x) / 2, y: (o.y + t.y) / 2 - 20 }, { x: t.x, y: t.y + (s.target ? 0 : 26) }];
  }
}

// ---- helpers
/** Someone close up: `size` is the scale of the head, whoever it is. */
const near = (app, who, size, x, noseY, o = {}) => { const k = app.kid({ who, x, y: 0, head: size, still: true, ...o }); k.y = noseY - k.at('nose').y; k.update(0); k.size = size; return k; };
/** A point on the head, from -1 to 1 across and down the face. */
const onFace = (kid) => (u, v) => ({ x: u * 132 * kid.def.kid.faceW, y: -478 + v * 122 });
/** Points about `gap` apart wherever `inside` says so. */
const cells = (x0, x1, y0, y1, gap, inside) => { const out = []; for (let y = y0, r = 0; y <= y1; y += gap * 0.87, r++) for (let x = x0 + (r % 2) * gap * 0.5; x <= x1; x += gap) if (inside(x, y)) out.push({ x: x + rand(-2, 2), y: y + rand(-2, 2), k: 0, seed: rand(9) }); return out; };
const mean = (a) => (a.length ? a.reduce((v, q) => v + q.k, 0) / a.length : 1);

// ---- shaving: foam on, foam off, towel
export function shaveRound(lv, sc) {
  const kid = near(sc.app, 'dad', 2.05, W / 2, 440), F = onFace(kid), beard = lv > 0, hair = kid.palette.hair;
  const chin = (x, y) => { const u = x / (132 * kid.def.kid.faceW), v = (y + 478) / 122, a = Math.abs(u); return v > 0.44 && v < 1.04 && a < 1 - Math.max(0, v - 0.45) ** 2 * 1.75 && v > 0.44 + Math.max(0, a - 0.42) * -0.25 && !(a < 0.24 && Math.abs(v - 0.62) < 0.08); };
  const l = F(-1, 0.44), r = F(1, 1.04), foam = cells(l.x, r.x, l.y, r.y, 19, chin), shave = foam.map((q) => ({ ...q })), drops = [F(-0.62, 0.62), F(0.62, 0.62), F(0, 0.92), F(-0.36, 0.84), F(0.36, 0.84)].map((q) => ({ ...q, seed: rand(9) }));
  sc.g.guest = 'dad'; sc.g.wear = (k) => k.hide.add('stubble');
  let stage2 = 0; // 0 foam on, 1 foam off, 2 clean
  kid.hooks.paint = (c) => {
    if (beard) foam.forEach((q, i) => { if (stage2 && shave[i].k > 0.5) return; const a = q.seed * 0.12 - 0.5, y = q.y + 5; c.save(); c.translate(q.x, y); c.rotate(-q.x * 0.004 + a * 0.4); oval(c, 0, 4, 13, 19, shade(hair, (i % 5) * 0.05 - 0.12)); line(c, 'M-4,-6L-3,12M4,-4L4,14', shade(hair, -0.3), 1.6); c.restore(); });
    const puff = (dx, dy, col, rr) => foam.forEach((q, i) => { const k = q.k * (stage2 ? 1 - shave[i].k : 1); if (k > 0.02) circ(c, q.x + dx, q.y + dy + Math.sin(sc.t * 1.6 + q.seed) * 0.8, (rr + (i % 3) * 3) * Math.min(1, 0.35 + k), col); });
    puff(0, 3.5, '#BFD6E8', 15); puff(0, 0, '#FFFFFF', 15); puff(-3, -4, '#F3F9FF', 6);
  };
  // A little foam and water stays behind for the towel.
  kid.hooks.face = (c) => { if (sc.at === 2) for (const q of drops) if (q.k < 1) { const s = 1 - q.k; circ(c, q.x, q.y + 2, 13 * s, '#BFD6E8'); circ(c, q.x, q.y, 13 * s, '#fff'); circ(c, q.x + 14, q.y + 6, 7 * s, '#fff'); oval(c, q.x - 16, q.y + 10, 4 * s, 6 * s, '#7CC8EE'); } };
  return {
    kid, rest: { x: W * 0.86, y: H * 0.5 },
    steps: [
      { tool: care('foamer'), cells: foam, mark: true, reach: 27, work: 55, still: 2, snd: 'puff', fx: { kind: 'puff', color: '#fff', speed: 130, g: -60, size: 13 }, end: () => { kid.play('giggle'); sfx.giggle(); return 1; } },
      { tool: care('razor'), cells: shave, reach: 24, work: 45, still: 2, snd: 'scrape', beat: 80, begin: () => { stage2 = 1; kid.hide.add('stubble'); }, fx: { kind: 'puff', color: '#fff', speed: 260, g: 700, size: 12 } },
      { tool: care('towel', 'pink'), cells: drops, reach: 42, work: 260, snd: 'brush', end: () => { stage2 = 2; return 0.3; } },
    ],
    finish: () => { kid.face.eyes = 'happy'; sfx.sparkle(); for (const q of drops) { const p = sc.toStage(q); sc.burst(p.x, p.y, 4, { kind: 'star', color: ['#fff', C.yellow], speed: 260, size: 15 }); } return 0.5; },
  };
}

// ---- teeth: toothpaste, brush, rinse
const PASTE = { pink: '#FF9CC2', blue: '#7CCBF2', green: '#8EDB9A' };
export function teethRound(lv, sc) {
  const who = sc.teethLine ??= shuffle(['big', 'little', pick(['mum', 'dad'])]), kid = near(sc.app, who[lv], 2.3, W / 2, 440), brushCol = ['purple', 'yellow', 'green'][lv];
  sc.g.guest = who[lv]; kid.face.mouth = 'teeth'; kid.update(0);
  const b = kid.teethBox, cols = 6, spots = [], rest = { x: W * 0.85, y: H * 0.45 };
  for (let j = 0; j < 2; j++) for (let i = 0; i < cols; i++) { const u = (i + 0.5) / cols; spots.push({ x: b.x + b.w * (0.06 + 0.88 * u), y: b.y + b.h * (j ? 0.8 : 0.2) + (j ? -1 : 1) * b.h * 0.1 * Math.abs(u * 2 - 1), k: 0, seed: rand(9), kind: (i * 5 + j * 3 + lv) % 4 }); }
  let paste = null, rinse = { k: 0 }, gargle = 0;
  const dirt = (c, q) => {
    const s = (1 - q.k) * 0.62; if (s <= 0.02) return;
    c.save(); c.translate(q.x, q.y); c.scale(s, s); c.rotate(q.seed);
    if (q.kind === 0) fill(c, 'M-9,-2C-8,-10 2,-11 8,-6C12,0 8,8 0,8C-6,9 -10,4 -9,-2Z', '#7A4A2A');
    else if (q.kind === 1) { fill(c, 'M-10,4C-8,-8 4,-12 10,-6C8,4 0,10 -10,4Z', '#4FA04A'); line(c, 'M-7,3L7,-4', '#2F7A35', 1.6); } else if (q.kind === 2) { circ(c, -3, 0, 6.5, '#F2C14E'); circ(c, 5, 3, 4.5, '#F2C14E'); } else { c.rotate(-q.seed + Math.sin(sc.t * 4 + q.seed) * 0.2); fill(c, starPath(11, 8, 0.72), '#8BC34A'); circ(c, -3, -1, 1.9, C.ink); circ(c, 3, -1, 1.9, C.ink); line(c, 'M-2.5,3.5Q0,5.5 2.5,3.5', C.ink, 1.3); }
    c.restore();
  };
  kid.hooks.face = (c) => {
    if (sc.at < 2) for (const q of spots) dirt(c, q);
    for (const [dy, col, m] of [[2, paste ? shade(paste, -0.12) : '#fff', 1], [0, '#fff', 1], [-1.5, paste ? shade(paste, 0.55) : '#fff', 0.62]]) for (const q of spots) { const k = q.k * (1 - rinse.k); if (k > 0.02) for (let i = 0; i < 3; i++) circ(c, q.x + Math.cos(q.seed + i * 2.1) * 8, q.y + dy + Math.sin(q.seed + i * 2.1) * 6 + Math.sin(sc.t * 3 + i + q.seed) * 0.7, (6 + (i + q.kind) % 3 * 2.2) * k * m, col); }
    if (rinse.k > 0.9) for (let i = 0; i < 3; i++) { const g = (sc.t * 0.9 + i / 3) % 1, q = spots[[1, 4, 8][i]], s = Math.sin(g * Math.PI); c.save(); c.translate(q.x, q.y); c.scale(s, s); c.rotate(g); fill(c, starPath(12, 4, 0.3), '#fff'); c.restore(); }
  };
  // Once the toothpaste is on, right up to the mouth, and back again for rinsing.
  const zoom = { k: 0 }, scale0 = kid.scale, size0 = kid.size, off = kid.at('nose').y - kid.y;
  const look = (k) => { const f = lerp(1, 5.8 / size0, k); kid.size = size0 * f; kid.scale = scale0 * f; kid.y = lerp(440, 390, k) - off * f; };
  const home = { x: W * 0.8, y: H * 0.62 }, brush = { ...home, hx: home.x, hy: home.y, rot: 0, lift: 0, state: 'idle' }, tx = [W * 0.1, W * 0.1 + 135, W * 0.1 + 48];
  return {
    kid, rest,
    under: () => { if (sc.at === 1 && paste) sc.st.tool = care('toothbrush', brushCol, paste); },
    over2(c) {
      if (sc.at === 0) put(c, care('toothbrush', brushCol, paste ?? undefined), brush.x, brush.y, { scale: 1.3 + 0.35 * zoom.k, lift: 16, rot: brush.rot + Math.sin(sc.t * 2) * 0.03 });
      if (sc.at === 0 && !paste && !sc.busy) { // "toothpaste goes here": a ring round the bristles, and dots on their way from a tube
        const b = { x: brush.x - 30, y: brush.y - 25 }, g = sc.t % 1.2 / 1.2; c.beginPath(); c.arc(b.x, b.y, 62 + g * 46, 0, TAU); c.strokeStyle = `rgba(255,255,255,${1 - g})`; c.lineWidth = 12; c.stroke(); c.beginPath(); c.arc(b.x, b.y, 62, 0, TAU); c.strokeStyle = C.yellow; c.lineWidth = 8; c.stroke();
        const o = sc.items.filter((q) => q.state === 'idle' && q.s > 0.9), from = o.sort((p, q) => p.x - q.x)[((sc.t / 2.4) | 0) % o.length];
        if (from && !sc.held) for (let i = 0; i < 9; i++) { const u = (i + (sc.t * 1.6) % 1) / 9, x = lerp(from.x + 40, b.x - 70, u), y = lerp(from.y - 40, b.y - 40, u) - Math.sin(u * Math.PI) * 170; circ(c, x, y, 13 * Math.sin(u * Math.PI) + 3, 'rgba(45,20,70,.25)'); circ(c, x, y, 11 * Math.sin(u * Math.PI) + 2, from.col); }
      }
      if (gargle > 0) { const m = kid.at('mouth'); for (let i = 0; i < 6; i++) { const g = (sc.t * 1.3 + i / 6) % 1; circ(c, m.x + Math.sin(i * 2.4) * 90, m.y + 20 - g * 90, 14 * Math.sin(g * Math.PI), 'rgba(170,225,250,.8)'); } }
    },
    tick: (dt) => { if (zoom.k !== zoom.was) look(zoom.was = zoom.k); if (gargle > 0) { gargle -= dt; if (((gargle * 5) | 0) !== (((gargle + dt) * 5) | 0)) sfx.bubble(); if (gargle <= 0) { sfx.splash(); kid.face.mouth = 'teeth'; const m = kid.at('mouth'); sc.burst(m.x, m.y + 20, 26, { kind: 'bubble', color: '#9ADCF7', speed: 620, angle: TAU / 4, spread: 1.1, lift: 200, size: 15 }); rinse.k = 1; } } },
    steps: [
      { items: shuffle(Object.keys(PASTE)).map((k, i) => ({ sprite: care('tube', k), col: PASTE[k], x: clamp(tx[i], 90, W), y: [300, 430, 610][i], scale: 1.05 })), stay: 0.6, eager: true, carry: brush,
        target: () => ({ x: home.x - 30, y: home.y - 20, r: 190, dx: 10, dy: -125, rot: 0.15 }), end() { sc.after(0.3, () => { paste = this.chosen.col; sfx.squirt(); }); sc.after(1, () => { sfx.whoosh(); sc.tween(zoom, { k: 1 }, 0.8, ease.io); }); return 1.9; } },
      { tool: care('toothbrush', brushCol, PASTE.pink), toolSize: 1.5, cells: spots, reach: 15, work: 420, still: 0.3, snd: 'scrub', beat: 70, enough: 0.97, fx: { kind: 'bubble', color: '#fff', speed: 220, g: -120, size: 18 }, end: () => { sc.after(TICK, () => sc.tween(zoom, { k: 0 }, 0.7, ease.io)); return TICK + 0.7; } },
      { items: [{ sprite: care('cup', brushCol === 'yellow' ? 'blue' : 'orange'), x: W * 0.84, y: H * 0.55, scale: 1.35 }], stay: 0.7, target: () => { const m = kid.at('mouth'); return { x: m.x, y: m.y, r: 200, dx: 50, dy: 40, rot: -0.5 }; },
        end() { sc.after(0.75, () => { kid.face.mouth = 'ooh'; sc.tween(rinse, { k: 1 }, 0.4); gargle = 1.3; }); return 2.5; } },
    ],
    finish: () => { kid.face.eyes = 'happy'; sfx.sparkle(); const m = kid.at('mouth'); sc.burst(m.x, m.y, 16, { kind: 'star', color: ['#fff', C.yellow], speed: 480, size: 20 }); return 0.6; },
  };
}

// ---- hair, with the box from home
const HEAD = 1.42;
function hairScene(lv, sc, who) {
  const px = Math.max(330, W * 0.29), bx = Math.min(W - 300, W * 0.75), by = 560, kid = near(sc.app, who, HEAD, px, 470, { hairStyle: 'loose' });
  kid.hairStyle = 'loose'; kid.tidy = { l: 0, r: 0 }; kid.wet = { l: 0, r: 0 }; kid.update(0);
  const open = { k: 0, hop: 0 }, hair = () => cells(-215, 215, -650, -300, 34, (x, y) => kid.onHair(x, y));
  kid.hooks.top = (c) => {
    // Drops where it's wet, until the brush has been there.
    if (steps.includes(spray)) wetCells.forEach((q, i) => { const k = q.k * (1 - brushCells[i].k); if (k > 0.3) { c.save(); c.translate(q.x, q.y); c.scale(0.13 * k, 0.13 * k); fill(c, 'M0,-74C40,-24 56,0 56,24C56,54 30,72 0,72C-30,72 -56,54 -56,24C-56,0 -40,-24 0,-74Z', '#9ADCF7'); c.restore(); } });
    sc.drawOn(c);
  };
  sc.g.guest = who; sc.g.wear = (k) => { k.hairStyle = kid.hairStyle; k.palette.tie = kid.palette.tie; k.hooks.top = kid.hooks.top; }; // the clips stay in for the party
  const side = (list, set) => () => { const l = list.filter((q) => q.x < 0), r = list.filter((q) => q.x >= 0); set(mean(l), mean(r)); };
  const slots = (list, cols, y) => list.map((o, i) => ({ ...o, x: bx + (i % cols - (cols - 1) / 2) * (460 / cols), y: y[(i / cols) | 0] }));
  const unbox = { tap: { x: bx, y: 640, r: 270 }, end: () => { sfx.pop(); sfx.note(6); sc.tween(open, { hop: 1 }, 0.45, ease.lin); open.k = 1; sc.burst(bx, 500, 18, { kind: 'star', color: [C.pink, C.yellow, '#fff'], speed: 520, lift: 200, size: 17 }); return 0.7; } };
  const wetCells = hair(), brushCells = wetCells.map((q) => ({ ...q }));
  const spray = { tool: care('spray'), cells: wetCells, mark: true, reach: 52, work: 260, still: 1.4, snd: 'spritz', beat: 120, enough: 0.9, progress: side(wetCells, (l, r) => { kid.wet = { l, r }; }) };
  const brush = { tool: care('hairbrush', '#F2A0B4'), cells: brushCells, mark: true, reach: 46, work: 330, still: 0.1, snd: 'brush', enough: 0.92, progress: side(brushCells, (l, r) => { kid.tidy = { l, r }; const w = (k) => (steps.includes(spray) ? 1 - k * 0.85 : 0); kid.wet = { l: w(l), r: w(r) }; }), end: () => { kid.play('nod'); return 0.9; } };
  // A clip dropped on or near the hair stays exactly there, or slides to the nearest hair.
  const onto = (u) => {
    if (Math.abs(u.x) > 260 || u.y < -720 || u.y > -270) return null;
    for (let r = 0; r <= 130; r += 10) for (let i = 0; i < (r ? 14 : 1); i++) { const a = -TAU / 4 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (TAU / 14), x = u.x + Math.cos(a) * r, y = u.y + Math.sin(a) * r; if (kid.onHair(x, y)) return { x, y, rot: clamp(x * 0.003, -0.5, 0.5) }; }
    return null;
  };
  const seats = shuffle([[-92, -548], [92, -548], [0, -596], [-128, -470], [128, -470], [-45, -580], [50, -580]]);
  let waiting = [];
  const clips = (n, row = 0) => ({ again: true, begin: () => { waiting = []; }, onto, show: (o) => { const used = sc.items.filter((i) => i.state === 'on'), q = seats.find(([x, y]) => used.every((i) => dist(i.u.x, i.u.y, x, y) > 45)) ?? seats[0]; return onto({ x: q[0], y: q[1] }) ?? { x: q[0], y: q[1] }; },
    items: waiting = slots(shuffle(CLIPS).slice(0, n).map(([k, cs]) => ({ sprite: care(k, pick(cs)), scale: 1.02, worn: 0.86 })), n > 4 ? 3 : n, [by - 194, by - 4].slice(row)), each: () => { if (!kid.action && Math.random() < 0.5) kid.play('nod'); }, end: () => 0.7 });
  const steps = [];
  return {
    kid, steps, unbox, spray, brush, clips, onto, slots, bx, by, open, rest: { x: bx - 40, y: 600 },
    under(c) { const h = Math.sin(open.hop * Math.PI); if (open.k) { put(c, hairbox(true), bx, by, { scale: 1 + h * 0.05, lift: 14 }); for (const o of waiting) put(c, o.sprite, o.x, o.y, { scale: o.scale, lift: 4 }); } else put(c, hairbox(false), bx, 650 - Math.abs(Math.sin(sc.t * 3)) * 10, { scale: 1, rot: Math.sin(sc.t * 6) * 0.015, lift: 14 }); },
    over2(c) { if (sc.st === spray && sc.finger) for (let i = 0; i < 16; i++) { const g = (sc.t * 3 + i / 16) % 1, a = Math.PI + Math.sin(i * 2.7) * 0.6; circ(c, sc.x + 62 + Math.cos(a) * g * 130, sc.y - 4 + Math.sin(a) * g * 130, 3 + g * 6, `rgba(120,200,240,${0.95 - g * 0.8})`); } },
    finish: () => { kid.face.eyes = 'happy'; sfx.sparkle(); return 0.4; },
  };
}
/** The children: open the box, wet, brush, clips. */
export function kidsHairRound(lv, sc) {
  sc.hairLine ??= shuffle(['big', 'little']);
  const s = hairScene(lv, sc, sc.hairLine[lv % 2]);
  s.steps.push(s.unbox, s.spray, s.brush, s.clips(5 + lv));
  return s;
}
/** Mum: brush, tie it up (each tie gives another hairdo), and a few clips of the children's. */
const LOOKS = [['ponytail', 'purple'], ['bun', '#F2A33C'], ['braid', '#3FB5B0']];
export function mumHairRound(lv, sc) {
  const s = hairScene(lv, sc, 'mum'), kid = s.kid;
  s.steps.push(s.unbox, s.brush, {
    items: s.slots(shuffle(LOOKS).map(([look, col]) => ({ look, col: C[col] ?? col, sprite: care('scrunchie', col), scale: 1 })), 3, [s.by - 194]),
    target: () => { const p = sc.toStage({ x: 0, y: -520 }); return { ...p, r: 280 }; }, stay: 0.1,
    end() { sc.after(0.3, () => { kid.palette.tie = this.chosen.col; kid.hairStyle = this.chosen.look; sfx.boing(); sfx.sparkle(); const p = sc.toStage({ x: 0, y: -500 }); sc.burst(p.x, p.y, 34, { kind: 'star', color: [C.pink, C.yellow, '#fff'], speed: 700, size: 20 }); kid.play('cheer'); }); return 1.9; },
  }, s.clips(3, 1));
  return s;
}

// ---- pictures for the menu
export const ICONS = {
  shave: (c) => { for (const [x, y, r] of [[-60, 40, 34], [-20, 58, 38], [28, 50, 36], [66, 30, 28], [-34, 24, 26], [10, 26, 30]]) circ(c, x, y, r, '#fff'); put(c, care('razor'), -4, -40, { scale: 0.82, rot: 0.1 }); },
  teeth: (c) => { fill(c, 'M-62,-30C-62,-66 -26,-64 0,-54C26,-64 62,-66 62,-30C62,0 48,14 42,50C38,76 20,74 14,48C10,30 -10,30 -14,48C-20,74 -38,76 -42,50C-48,14 -62,0 -62,-30Z', '#fff'); circ(c, -20, -16, 6, C.ink); circ(c, 20, -16, 6, C.ink); line(c, 'M-12,2Q0,14 12,2', C.ink, 6); put(c, care('toothbrush', 'purple', PASTE.pink), -34, -44, { scale: 0.62 }); },
  mum: (c) => { put(c, care('scrunchie', 'purple'), 46, 40, { scale: 0.75 }); put(c, care('hairbrush', '#F2A0B4'), -28, -24, { scale: 0.8 }); },
  kids: (c) => { put(c, hairbox(false), 0, 26, { scale: 0.36 }); put(c, care('tulle', '#B9A4E8'), 0, -62, { scale: 0.7 }); },
};
