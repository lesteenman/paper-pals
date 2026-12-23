// Stage, input, tweens, particles. Everything is laid out in a virtual space that is
// 1000 units high and W units wide, whatever the tablet's real resolution is.
import { sfx, unlockAudio } from './audio.js';

export const H = 1000;
export let W = 1600;
/** Space at the left and right where only scenery goes: Android reads a swipe from there as "back".
 *  Everything a child can touch lies between 0 and W; backdrops run from -EDGE to W + EDGE. */
export const EDGE = 80;
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const pick = (a) => a[(Math.random() * a.length) | 0];
export const shuffle = (a) => {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
/** Shuffled, but never left in the original order, so a round is never pre-solved. */
export const scramble = (a) => {
  if (a.length < 2) return a.slice();
  let s;
  do s = shuffle(a); while (s.every((v, i) => v === a[i]));
  return s;
};

export const ease = {
  lin: (t) => t,
  out: (t) => 1 - (1 - t) ** 3,
  in: (t) => t * t * t,
  io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  back: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
  elastic: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 2 ** (-9 * t) * Math.sin((t * 9 - 0.75) * (TAU / 3)) + 1),
};

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d', { alpha: false });
let scale = 1, offX = 0, offY = 0, quality = 1;

export const stage = {
  scene: null, time: 0, wipe: null, fails: 0, home: null, frameMs: 16, cacheId: 0,
  get px() { return scale; },
  letterbox: '#2b1d3a',

  /**
   * Android changes the screen size at odd moments, such as when it hides its bars. A running game keeps its
   * layout and is only scaled; everything else is laid out again, without starting its animations over.
   */
  resize(fresh = false) {
    const cw = innerWidth || 1, ch = innerHeight || 1;
    // More pixels than this costs smoothness and can't be seen at arm's length.
    const dpr = Math.min(devicePixelRatio || 1, 2, 2200 / Math.max(cw, ch)) * quality;
    canvas.width = Math.max(1, Math.round(cw * dpr));
    canvas.height = Math.max(1, Math.round(ch * dpr));
    const oldW = W, oldScale = scale, wide = Math.round(H * clamp(cw / ch, 1.33, 2.1)) - EDGE * 2;
    this.late = !fresh && !!this.scene?.g && wide !== W;
    if (!this.late) W = wide;
    const full = W + EDGE * 2;
    scale = Math.min(canvas.width / full, canvas.height / H);
    offX = (canvas.width - full * scale) / 2 + EDGE * scale;
    offY = (canvas.height - H * scale) / 2;
    if (oldW !== W || Math.abs(scale / oldScale - 1) > 0.04) this.cacheId++; // pictures are redrawn only if it shows
    if (this.scene && oldW !== W && !fresh) { const old = this.scene; this.scene = this.make(); this.scene.locked = old.locked; this.scene.settle?.(old); }
  },

  /** Go to a scene. `make` builds it, so a resize or rotation can rebuild it. */
  go(make, x = W / 2, y = H / 2) {
    if (this.wipe && this.wipe.t < 0.5) return;
    if (!this.scene) { this.make = make; this.scene = make(); return; }
    this.scene.locked = true;
    this.wipe = { t: 0, x, y, make, done: false };
    sfx.whoosh();
  },

  frame(dt) {
    this.time += dt;
    const w = this.wipe;
    if (w) {
      w.t += dt / 0.8;
      if (w.t >= 0.5 && !w.done) {
        w.done = true;
        this.make = w.make;
        if (this.late) this.resize(true);
        this.scene = w.make();
        w.x = W / 2; w.y = H / 2;
      }
      if (w.t >= 1) this.wipe = null;
    }
    this.scene._update(dt);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (offX - EDGE * scale > 1 || offY > 1) {
      ctx.fillStyle = this.letterbox;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.setTransform(scale, 0, 0, scale, offX, offY);
    ctx.save();
    ctx.beginPath(); ctx.rect(-EDGE, 0, W + EDGE * 2, H); ctx.clip();
    this.scene._draw(ctx);
    if (this.wipe) {
      const k = Math.abs(this.wipe.t * 2 - 1), r = ease.io(k) * Math.hypot(W, H) * 0.75;
      ctx.beginPath();
      ctx.rect(-EDGE, 0, W + EDGE * 2, H);
      ctx.moveTo(this.wipe.x + r, this.wipe.y);
      ctx.arc(this.wipe.x, this.wipe.y, r, 0, TAU, true);
      ctx.fillStyle = this.letterbox;
      ctx.fill('evenodd');
    }
    ctx.restore();
  },

  /** One bad frame is skipped. If a scene keeps failing it starts over, and if that fails too, back to the first scene. */
  safeFrame(dt) {
    try { this.frame(dt); this.fails = 0; } catch (e) {
      console.error(e);
      for (let i = 0; i < 20; i++) ctx.restore(); // undo whatever the broken frame left behind
      this.fails++;
      if (this.fails === 20) this.rescue(this.make); else if (this.fails === 40) this.rescue(this.home);
    }
  },
  rescue(make) { this.wipe = null; this.make = make; try { this.scene = make(); } catch (e) { console.error(e); } },

  start(make) {
    this.home = make;
    this.resize();
    addEventListener('resize', () => this.resize());
    this.go(make);
    let last = performance.now(), slow = 0;
    const loop = (now) => {
      const ms = now - last;
      last = now;
      requestAnimationFrame(loop); // first, so an error below can never stop the app
      if (!this.paused) this.safeFrame(Math.min(ms / 1000, 0.05));
      // On a weak tablet, trade sharpness for smoothness, once or twice, never back.
      this.frameMs = lerp(this.frameMs, Math.min(ms, 60), 0.05);
      slow = this.frameMs > 21 ? slow + 1 : 0;
      if (slow > 90 && quality > 0.5) { quality *= 0.75; slow = -120; this.resize(); }
    };
    requestAnimationFrame(loop);
  },
};

// ---- input: every finger is its own pointer, so a resting palm doesn't block play
const pointers = new Map();
const toStage = (e) => {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) * (canvas.width / r.width) - offX) / scale,
    y: ((e.clientY - r.top) * (canvas.height / r.height) - offY) / scale,
  };
};
canvas.addEventListener('pointerdown', (e) => {
  unlockAudio();
  if (e.pointerType === 'mouse' && e.button) return;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ }
  const p = { id: e.pointerId, ...toStage(e), scene: stage.scene };
  if (p.x < -EDGE / 2 || p.x > W + EDGE / 2) return; // a hand holding the tablet, or a swipe from the edge
  pointers.set(e.pointerId, p);
  stage.onTouch?.(e);
  if (!stage.scene.locked) stage.scene._down(p);
});
canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId);
  if (!p) return;
  const n = toStage(e);
  p.dx = n.x - p.x; p.dy = n.y - p.y; p.x = n.x; p.y = n.y;
  if (p.scene === stage.scene) stage.scene._move(p);
});
const end = (e) => {
  const p = pointers.get(e.pointerId);
  if (!p) return;
  pointers.delete(e.pointerId);
  if (p.scene === stage.scene) stage.scene._up(p);
};
canvas.addEventListener('pointerup', end);
canvas.addEventListener('pointercancel', end);
for (const t of ['contextmenu', 'selectstart', 'dragstart']) addEventListener(t, (e) => e.preventDefault());
addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

export class Scene {
  constructor() { this.t = 0; this.tweens = []; this.timers = []; this.parts = []; this.idle = 0; }

  tween(o, to, dur, fn = ease.out, done) {
    this.tweens = this.tweens.filter((w) => w.o !== o || !Object.keys(to).some((k) => k in w.to));
    const from = {};
    for (const k in to) from[k] = o[k];
    const w = { o, from, to, dur, fn, done, t: 0 };
    this.tweens.push(w);
    return w;
  }
  after(s, fn) { this.timers.push({ s, fn }); }

  _update(dt) {
    this.t += dt; this.idle += dt;
    for (const w of this.tweens.slice()) {
      w.t += dt;
      const k = w.fn(Math.min(w.t / w.dur, 1));
      for (const p in w.to) w.o[p] = lerp(w.from[p], w.to[p], k);
      if (w.t >= w.dur) {
        const i = this.tweens.indexOf(w);
        if (i >= 0) { this.tweens.splice(i, 1); w.done?.(); }
      }
    }
    for (const m of this.timers.slice()) {
      m.s -= dt;
      if (m.s <= 0) { this.timers.splice(this.timers.indexOf(m), 1); m.fn(); }
    }
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.age += dt;
      if (p.age > p.life) { this.parts.splice(i, 1); continue; }
      p.vy += p.g * dt;
      p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
    }
    this.update(dt);
  }
  _draw(c) { this.draw(c); this.drawParts(c); this.drawTop?.(c); }
  _down(p) { this.idle = 0; this.down(p); }
  _move(p) { this.idle = 0; this.move(p); }
  _up(p) { this.up(p); }
  /** Called on a scene that replaces `old` after a change of screen size: skip the entrance. */
  settle(old) {}
  update() {} draw() {} down() {} move() {} up() {}

  burst(x, y, n, o = {}) {
    if (this.parts.length > 260) return;
    for (let i = 0; i < n; i++) {
      const a = o.angle !== undefined ? o.angle + rand(-1, 1) * (o.spread ?? 0.5) : rand(TAU);
      const v = rand(0.35, 1) * (o.speed ?? 500);
      this.parts.push({
        kind: o.kind ?? 'confetti', x: x + rand(-1, 1) * (o.jitter ?? 8), y: y + rand(-1, 1) * (o.jitter ?? 8),
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.lift ?? 0), g: o.g ?? 900, drag: o.drag ?? 1.2,
        r: rand(TAU), vr: rand(-8, 8), size: rand(0.6, 1.2) * (o.size ?? 20),
        color: Array.isArray(o.color) ? pick(o.color) : o.color ?? pick(CONFETTI), age: 0, life: rand(0.6, 1) * (o.life ?? 1.2),
      });
    }
  }
  drawParts(c) {
    for (const p of this.parts) {
      const k = 1 - p.age / p.life, s = p.size * (p.kind === 'puff' ? 1.6 - k * 0.8 : Math.min(1, k * 3));
      c.globalAlpha = Math.min(1, k * 2.5) * (p.kind === 'puff' ? 0.75 : 1);
      c.fillStyle = p.color;
      c.save(); c.translate(p.x, p.y);
      c.beginPath();
      if (p.kind === 'confetti') { c.rotate(p.r); c.scale(1, Math.cos(p.r * 2.3)); c.rect(-s / 2, -s / 3, s, s * 0.66); }
      else if (p.kind === 'star') {
        c.rotate(p.r);
        for (let i = 0; i < 8; i++) { const q = i % 2 ? s * 0.32 : s, a = (i / 8) * TAU; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
      } else c.arc(0, 0, s, 0, TAU);
      if (p.kind === 'bubble') {
        c.globalAlpha *= 0.55; c.fill(); c.globalAlpha = Math.min(1, k * 2.5);
        c.fillStyle = '#fff'; c.beginPath(); c.arc(-s * 0.35, -s * 0.35, s * 0.24, 0, TAU);
      }
      c.fill(); c.restore();
    }
    c.globalAlpha = 1;
  }
}
const CONFETTI = ['#E8483F', '#F58A2C', '#FFC93C', '#4FB45A', '#3B7DD8', '#8A56C2', '#F277A8'];

/** A path you can walk along: a polyline with its running length. */
export class Track {
  constructor(pts) {
    this.pts = pts; this.len = [0];
    for (let i = 1; i < pts.length; i++) this.len.push(this.len[i - 1] + dist(pts[i].x, pts[i].y, pts[i - 1].x, pts[i - 1].y));
    this.total = this.len[this.len.length - 1];
  }
  /** Smooth curve through a few points. */
  static through(k, step = 10) {
    const out = [], g = (i) => k[clamp(i, 0, k.length - 1)];
    for (let i = 0; i < k.length - 1; i++) {
      const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
      const n = Math.max(2, Math.round(dist(b.x, b.y, c.x, c.y) / step));
      for (let j = 0; j < n; j++) {
        const t = j / n, t2 = t * t, t3 = t2 * t;
        const f = (p, q, r, s) => 0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t2 + (3 * q - p - 3 * r + s) * t3);
        out.push({ x: f(a.x, b.x, c.x, d.x), y: f(a.y, b.y, c.y, d.y) });
      }
    }
    out.push({ ...k[k.length - 1] });
    return new Track(out);
  }
  /** From SVG path data, placed at x,y and scaled. */
  static svg(d, x = 0, y = 0, s = 1, step = 8) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    el.setAttribute('d', d);
    const n = Math.max(2, Math.round((el.getTotalLength() * s) / step)), L = el.getTotalLength(), out = [];
    for (let i = 0; i <= n; i++) { const p = el.getPointAtLength((L * i) / n); out.push({ x: x + p.x * s, y: y + p.y * s }); }
    return new Track(out);
  }
  index(s) {
    let lo = 0, hi = this.len.length - 1;
    while (lo < hi - 1) { const m = (lo + hi) >> 1; if (this.len[m] <= s) lo = m; else hi = m; }
    return lo;
  }
  at(s) {
    s = clamp(s, 0, this.total);
    const i = this.index(s), a = this.pts[i], b = this.pts[i + 1] ?? a, d = this.len[i + 1] - this.len[i] || 1, t = (s - this.len[i]) / d;
    return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), a: Math.atan2(b.y - a.y, b.x - a.x) };
  }
  trace(c, from = 0, to = this.total) {
    const a = this.at(from), b = this.at(to);
    c.moveTo(a.x, a.y);
    for (let i = this.index(from) + 1; i < this.pts.length && this.len[i] < to; i++) c.lineTo(this.pts[i].x, this.pts[i].y);
    c.lineTo(b.x, b.y);
  }
  /** Closest point to x,y between two distances along the path. `bias` prefers what comes first, where a path doubles back over itself. */
  nearest(x, y, from, to, bias = 0) {
    let best = { d: 1e9, s: from, k: 1e9 };
    for (let s = from; s <= to; s += 8) { const p = this.at(s), d = dist(x, y, p.x, p.y), k = d + (s - from) * bias; if (k < best.k) best = { d, s, k }; }
    return best;
  }
}
