// The five ways to play. Each is one class; a game in worlds.js is one of these plus a theme.
//   Match: drag things to where they belong (by number, colour, shape or size)
//   Follow: drag a tool along a path (cutting, veins, combing, painting)
//   Maze: find the way out
//   Rub: rub until it's done (washing, make-up)
//   Pop: tap things
// Rules for all: nothing can be lost, a wrong try floats back, and after a few idle seconds
// a ghost hand shows what to do. hint() returns that gesture, and the tests play it too.
import { Scene, stage, W, H, EDGE, TAU, clamp, lerp, rand, pick, shuffle, dist, ease, Track } from './core.js';
import { sfx, sayNumber } from './audio.js';
import { C, circ, line, fill, starPath, box, put, sprite, silhouette, Backdrop } from './art.js';
import { thing } from './props.js';
import { Meter, TICK, todo } from './meter.js';

export class Play extends Scene {
  /** g: the game's entry in worlds.js. exit: called with (won) when the player leaves. */
  constructor(g, app) {
    super();
    this.g = g; this.app = app; this.round = 0; this.rounds = g.rounds ?? 3; this.over = false;
    this.back = new Backdrop((c, w) => g.world.room(c, w));
    this.begin();
  }
  begin() { this.app.turn++; this.idle = 1.5; this.setup(this.g.round(this.round, this)); }
  /** The round is solved: celebrate, then the next one. */
  win(pause = 1.7) {
    if (this.over) return;
    this.over = true;
    sfx.win();
    this.kid?.play('cheer');
    this.burst(W / 2, H * 0.4, 50, { speed: 900, lift: 300 });
    this.after(pause, () => {
      this.round++;
      if (this.round >= this.rounds) this.app.party(this.g);
      else {
        // The next round slides in like a fresh sheet of paper.
        sfx.whoosh();
        this.tween(this, { slide: -1 }, 0.35, ease.in, () => { this.over = false; this.begin(); this.slide = 1; this.tween(this, { slide: 0 }, 0.45, ease.out); });
      }
    });
  }
  slide = 0;
  /** Seconds of doing nothing before the ghost hand comes. */
  hintAfter = 5;
  holdHome = 0;

  _down(p) {
    this.idle = 0;
    if (p.x < 130 && p.y < 130) { this.homeId = p.id; return; }
    if (this.over) { this.burst(p.x, p.y, 6, { kind: 'star', speed: 300, size: 16 }); sfx.note(((this.t * 7) | 0) % 10, 0.15); return; }
    this.down(p);
  }
  _move(p) { this.idle = 0; if (p.id !== this.homeId) this.move(p); }
  _up(p) { if (p.id === this.homeId) this.homeId = null; else this.up(p); }

  _update(dt) {
    // Leaving takes a short hold, so a stray palm doesn't end the game.
    this.holdHome = this.homeId != null ? this.holdHome + dt / 0.55 : Math.max(0, this.holdHome - dt * 4);
    if (this.holdHome >= 1 && !this.locked) { this.homeId = null; this.app.menu(this.g.world); }
    super._update(dt);
    for (const k of this.kids ?? (this.kid ? [this.kid] : [])) k.update(dt);
  }
  _draw(c) {
    this.back.draw(c);
    c.save(); c.translate(this.slide * (W + EDGE * 2), 0);
    this.draw(c);
    c.restore();
    this.drawParts(c);
    this.drawHint(c);
    circ(c, 66, 64, 50, 'rgba(255,253,246,.6)');
    put(c, thing('home'), 66, 64, { scale: 0.62 + 0.1 * Math.min(1, this.holdHome), lift: 0, alpha: 0.85 });
    if (this.holdHome > 0) { c.beginPath(); c.arc(66, 64, 52, -TAU / 4, -TAU / 4 + TAU * Math.min(1, this.holdHome)); c.strokeStyle = C.white; c.lineWidth = 10; c.lineCap = 'round'; c.stroke(); }
    if (this.rounds) box(c, W - 28 - this.rounds * 58, 18, this.rounds * 58 + 14, 72, 36, 'rgba(255,253,246,.6)');
    for (let i = 0; i < this.rounds; i++) {
      const x = W - 50 - (this.rounds - 1 - i) * 58, on = i < this.round || (this.over && i === this.round);
      c.save(); c.translate(x, 54); c.scale(on ? 1 : 0.75, on ? 1 : 0.75);
      fill(c, starPath(24), on ? C.yellow : 'rgba(45,20,70,.22)'); if (on) line(c, starPath(24), C.yellow, 8);
      c.restore();
    }
  }
  drawHint(c) {
    if (this.over || this.idle < this.hintAfter) return;
    const h = this.hint();
    if (!h?.length) return;
    const t = ((this.idle - this.hintAfter) % 2.6) / 2.6, tr = h.length > 1 ? new Track(h) : null, k = ease.io(clamp((t - 0.15) / 0.6, 0, 1));
    const p = tr ? tr.at(tr.total * k) : h[0], a = clamp(t / 0.12, 0, 1) * clamp((1 - t) / 0.15, 0, 1);
    const press = tr ? (t > 0.1 && t < 0.8 ? 0.9 : 1) : 1 - 0.15 * Math.abs(Math.sin(t * TAU));
    c.globalAlpha = a * 0.35; circ(c, p.x, p.y, 44, '#fff'); c.globalAlpha = 1;
    put(c, thing('hand'), p.x + 14, p.y + 66, { scale: press, alpha: a * 0.95, lift: 10, rot: -0.15 });
  }
  /** The next useful gesture, as a list of points to drag through (one point = tap). */
  hint() { return null; }
}

// ------------------------------------------------------------------ Match
/**
 * round() → { targets, items, kid?, kids?, draw?, lookers? }
 * target: { key, x, y, r, sprite?, scale, pos?() , drop: [dx, dy], stick, draw?(c, target) }
 * item:   { key, sprite, n, x, y, scale }   n > 1 is a group that travels together
 */
export class Match extends Play {
  setup(r) {
    Object.assign(this, { kid: null, kids: null, under: null, onDone: null, tray: false }, r);
    this.held = new Map();
    this.targets.forEach((t, i) => { Object.assign(t, { hop: 0, shake: 0, got: 0, r: t.r ?? 150, scale: t.scale ?? 1, drop: t.drop ?? [0, 0], born: 0 }); t.need = this.items.filter((o) => o.key === t.key).length; this.after(0.08 * i, () => this.tween(t, { born: 1 }, 0.5, ease.back)); });
    this.items.forEach((o, i) => { Object.assign(o, { n: o.n ?? 1, scale: o.scale ?? 1, hx: o.x, hy: o.y, lift: 0, state: 'idle', seed: rand(9), born: 0, rot: 0, gone: 0 }); this.after(0.3 + 0.08 * i, () => { this.tween(o, { born: 1 }, 0.45, ease.back); sfx.note(i, 0.12); }); });
  }
  tp(t) { return t.pos ? t.pos() : t; }
  lay(n) { return n === 1 ? [[0, 0]] : n === 2 ? [[-46, 8], [46, -8]] : n === 3 ? [[-52, 34], [52, 34], [0, -44]] : [[-50, -46], [50, -46], [-50, 46], [50, 46]]; }

  down(p) {
    let best = null, bd = 1e9;
    for (const o of this.items) if (o.state === 'idle') { const d = dist(p.x, p.y, o.x, o.y); if (d < bd && d < (o.n > 1 ? 165 : 125) * Math.max(0.8, o.scale)) { bd = d; best = o; } }
    if (best) {
      best.state = 'held'; this.held.set(p.id, best);
      best.ox = best.x - p.x; best.oy = best.y - p.y; best.px = p.x; best.py = p.y;
      this.tween(best, { lift: 1 }, 0.15); sfx.pick();
      this.items.push(...this.items.splice(this.items.indexOf(best), 1));
      return;
    }
    for (const t of this.targets) { const q = this.tp(t); if (dist(p.x, p.y, q.x, q.y) < t.r) { this.hop(t); sfx.boing(); return; } }
    for (const k of this.kids ?? (this.kid ? [this.kid] : [])) if (k.hit(p.x, p.y)) { k.play('giggle'); sfx.giggle(); return; }
  }
  move(p) { const o = this.held.get(p.id); if (o) { o.px = p.x; o.py = p.y; } }
  up(p) {
    const o = this.held.get(p.id);
    if (!o) return;
    this.held.delete(p.id);
    let t = null, bd = 1e9;
    for (const q of this.targets) { const at = this.tp(q), d = dist(o.x, o.y, at.x + q.drop[0] * 0.5, at.y + q.drop[1] * 0.5); if (d < q.r + 45 && d < bd) { bd = d; t = q; } }
    if (t && t.key === o.key && t.got < t.need) return this.accept(o, t);
    if (t) { sfx.back(); this.tween(t, { shake: 1 }, 0.4, ease.lin, () => { t.shake = 0; }); (this.kid ?? pick(this.kids ?? [null]))?.play('oops'); }
    o.state = 'back';
    this.tween(o, { x: o.hx, y: o.hy, lift: 0 }, 0.4, ease.out, () => { o.state = 'idle'; });
  }
  hop(t) { t.hop = 0; this.tween(t, { hop: 1 }, 0.55, ease.lin, () => { t.hop = 0; }); }
  accept(o, t) {
    o.state = 'in'; t.got++; o.into = t;
    const at = this.tp(t), n = o.n;
    const land = () => { this.hop(t); (t.fx ?? this.g.fx ?? 'pop') === 'splash' ? sfx.splash() : sfx.yes(); const q = this.tp(t); this.burst(q.x + t.drop[0], q.y + t.drop[1], 9, this.g.spray ?? { kind: 'star', color: C.yellow, speed: 420, lift: 150, size: 15 }); };
    if (t.stick) {
      this.tween(o, { x: at.x + t.drop[0], y: at.y + t.drop[1], lift: 0, scale: t.stick }, 0.2, ease.out, () => { o.state = 'stuck'; land(); this.check(); });
      return;
    }
    // A group goes in one at a time, counted out loud.
    this.tween(o, { x: at.x + t.drop[0], y: at.y + t.drop[1] - 130, lift: 1 }, 0.22, ease.out, () => {
      for (let i = 0; i < n; i++) this.after(i * 0.5, () => {
        o.gone = i; o.fall = 0;
        this.tween(o, { fall: 1 }, 0.3, ease.in, () => { o.gone = i + 1; o.fall = 0; land(); sfx.note(i + 4); if (this.g.count) sayNumber(i + 1); if (i === n - 1) { o.state = 'done'; this.check(); } });
      });
    });
  }
  check() {
    if (this.items.every((o) => o.state === 'stuck' || o.state === 'done')) { this.onDone?.(this); this.after(0.35, () => this.win()); }
    else this.kid?.play('nod');
  }
  update(dt) {
    for (const o of this.held.values()) {
      const k = Math.min(1, dt * 26), nx = lerp(o.x, o.px + o.ox * 0.4, k), ny = lerp(o.y, o.py + o.oy * 0.4 - 26, k);
      o.rot = lerp(o.rot, clamp((nx - o.x) / Math.max(dt, 0.004) / 5000, -0.35, 0.35), 0.2);
      o.x = nx; o.y = ny;
    }
    const h = this.held.values().next().value;
    for (const k of this.kids ?? (this.kid ? [this.kid] : [])) k.lookAt(h ?? null);
  }
  drawTarget(c, t) {
    if (t.draw) { t.draw(c, t); return; }
    if (!t.sprite) return;
    const h = Math.sin(t.hop * Math.PI), sq = Math.sin(t.hop * Math.PI * 3) * (1 - t.hop) * 0.1, q = this.tp(t);
    put(c, t.sprite, q.x + Math.sin(t.shake * TAU * 3) * 12, q.y - h * 26 + (1 - t.born) * 200, { scale: t.scale * Math.max(0.01, t.born), sx: 1 + sq, sy: 1 - sq, lift: t.lift ?? 10 });
  }
  drawItem(c, o) {
    if (o.state === 'done' || o.born <= 0) return;
    let { x, y } = o;
    if (o.state === 'stuck') { const q = this.tp(o.into); x = q.x + o.into.drop[0]; y = q.y + o.into.drop[1] - Math.sin(o.into.hop * Math.PI) * 26; o.rot = o.into.rot ?? 0; }
    const bob = o.state === 'idle' ? Math.sin(this.t * 2 + o.seed) * 5 : 0, s = o.scale * o.born * (1 + o.lift * 0.12), at = this.lay(o.n);
    if (o.n > 1 && o.state !== 'in') { c.globalAlpha = 0.28; circ(c, x, y + bob, 128 * s, '#fff'); c.globalAlpha = 1; }
    at.forEach(([dx, dy], i) => {
      if (i < o.gone) return;
      const f = o.state === 'in' && i === o.gone ? o.fall ?? 0 : 0;
      put(c, o.sprite, x + dx * s * (1 - f), y + bob + dy * s * (1 - f) + f * 130, { scale: s * (o.n > 1 ? 0.72 : 1) * (1 - f * 0.45), rot: o.rot + (o.n > 1 ? (i - 1) * 0.12 : 0), lift: 6 + o.lift * 26 });
    });
  }
  draw(c) {
    // A pale tray keeps the things to drag apart from pictures on the wall.
    this.trayA = lerp(this.trayA ?? 1, this.items.some((o) => o.state !== 'done' && o.state !== 'stuck') ? 1 : 0, 0.1);
    if (this.tray) { c.globalAlpha = this.trayA; box(c, 130, 150, W - 260, 300, 60, 'rgba(255,253,246,.55)'); c.globalAlpha = 1; }
    this.under?.(c, this);
    for (const k of this.kids ?? (this.kid ? [this.kid] : [])) k.draw(c);
    for (const t of this.targets) this.drawTarget(c, t);
    for (const o of this.items) if (o.state === 'stuck') this.drawItem(c, o);
    for (const o of this.items) if (o.state !== 'stuck') this.drawItem(c, o);
  }
  hint() {
    const o = this.items.find((i) => i.state === 'idle' && i.born > 0.9);
    if (!o) return null;
    const t = this.targets.find((q) => q.key === o.key), q = this.tp(t), bx = q.x + t.drop[0] * 0.5, by = q.y + t.drop[1] * 0.5;
    return [{ x: o.x, y: o.y }, { x: (o.x + bx) / 2, y: (o.y + by) / 2 - 20 }, { x: bx, y: by + 15 }];
  }
}

// ------------------------------------------------------------------ Follow
/**
 * round() → { strokes: [{ track, ... }], tool(c, p, stroke, scene), under?, path?(c, stroke, i, scene), over?, finish?(scene), step, snd }
 * reach: how far the finger may stray; ahead: how far along it may skip; bias: see Track.nearest.
 * The tool never leaves the path. It waits when the finger strays, and is easy to grab again.
 */
export class Follow extends Play {
  setup(r) {
    Object.assign(this, { kid: null, kids: null, under: null, path: null, over2: null, finish: null, each: null, snd: 'note', reach: 170, ahead: 230, bias: 0, keepTool: false }, r);
    this.cur = 0; this.finger = null; this.speed = 0; this.appear = 0; this.wig = 0;
    for (const s of this.strokes) { s.s = 0; s.done = false; s.at = 0; }
    this.tween(this, { appear: 1 }, 0.5, ease.back);
  }
  get st() { return this.strokes[Math.min(this.cur, this.strokes.length - 1)]; }
  down(p) {
    if (this.cur >= this.strokes.length) return;
    const st = this.st, h = st.track.at(st.s), near = st.track.nearest(p.x, p.y, st.s, Math.min(st.track.total, st.s + 160));
    if (dist(p.x, p.y, h.x, h.y) < this.reach || near.d < 80) { this.finger = { id: p.id, x: p.x, y: p.y }; sfx.pick(); } else {
      this.tween(this, { wig: 1 }, 0.5, ease.lin, () => { this.wig = 0; }); sfx.squeak();
      if (this.kid?.hit(p.x, p.y)) this.kid.play('giggle');
    }
  }
  move(p) { if (this.finger?.id === p.id) { this.finger.x = p.x; this.finger.y = p.y; } }
  up(p) { if (this.finger?.id === p.id) this.finger = null; }
  update(dt) {
    let v = 0;
    const f = this.finger, st = this.st;
    if (f && this.cur < this.strokes.length) {
      const n = st.track.nearest(f.x, f.y, st.s, Math.min(st.track.total, st.s + this.ahead), this.bias);
      let goal = n.d < this.reach ? n.s : st.s;
      if (st.track.total - goal < 26) goal = st.track.total;
      const before = st.s;
      st.s = Math.min(goal, st.s + Math.max((goal - st.s) * Math.min(1, dt * 20), Math.min(goal - st.s, 60 * dt)), st.s + 1500 * dt);
      v = (st.s - before) / Math.max(dt, 0.001);
      const step = this.step ?? 70, k = Math.floor(st.s / step);
      if (k > st.at) {
        st.at = k;
        if (this.snd !== 'note') sfx[this.snd](); 
        sfx.note(Math.round((st.s / st.track.total) * 9), this.snd === 'note' ? 0.22 : 0.1);
        const h = st.track.at(st.s); this.onStep?.(h, st, this);
      }
      if (st.s >= st.track.total - 0.5) {
        st.s = st.track.total; st.done = true; this.finger = null;
        const h = st.track.at(st.s);
        this.burst(h.x, h.y, 14, { kind: 'star', color: [C.yellow, C.white], speed: 420, size: 17 });
        this.each?.(st, this);
        this.cur++;
        if (this.cur >= this.strokes.length) { const wait = this.finish?.(this) ?? 0.3; this.after(wait, () => this.win(this.pause ?? 1.8)); } else { sfx.yes(); this.appear = 0; this.tween(this, { appear: 1 }, 0.4, ease.back); }
      }
    }
    this.speed = lerp(this.speed, v, Math.min(1, dt * 12));
    this.tick?.(dt, this);
    const h = st.track.at(st.s);
    for (const k of this.kids ?? (this.kid ? [this.kid] : [])) k.lookAt(this.cur < this.strokes.length ? h : null);
  }
  draw(c) {
    this.under?.(c, this);
    if (this.kid && !this.kidLater) this.kid.draw(c);
    this.strokes.forEach((s, i) => this.path?.(c, s, i, this));
    this.over2?.(c, this);
    if (this.cur < this.strokes.length || this.keepTool) {
      const st = this.st, h = st.track.at(st.s), w = Math.sin(this.wig * TAU * 3) * 0.2;
      if (!this.finger && !st.done) { const k = (this.t % 1.4) / 1.4; c.globalAlpha = (1 - k) * 0.5; c.beginPath(); c.arc(h.x, h.y, 50 + k * 60, 0, TAU); c.strokeStyle = '#fff'; c.lineWidth = 10; c.stroke(); c.globalAlpha = 1; }
      c.save(); c.translate(h.x, h.y); c.rotate(w); c.scale(Math.max(0.01, this.appear), Math.max(0.01, this.appear)); this.tool(c, h, st, this); c.restore();
    }
  }
  hint() {
    if (this.cur >= this.strokes.length || this.appear < 0.9) return null;
    const st = this.st, out = [];
    for (let s = st.s; s < Math.min(st.track.total, st.s + 420); s += 30) out.push(st.track.at(s));
    out.push(st.track.at(Math.min(st.track.total, st.s + 420)));
    return out;
  }
}
/** The dotted "go this way" line. */
export function dots(c, st, col = 'rgba(255,255,255,.9)', r = 8, gap = 36) {
  for (let s = Math.ceil((st.s + 20) / gap) * gap; s <= st.track.total; s += gap) { const p = st.track.at(s); circ(c, p.x, p.y, r, col); }
}

// ------------------------------------------------------------------ Maze
const padlock = () => sprite('padlock', 150, (c) => { line(c, 'M-24,-8V-26A24,24 0 0 1 24,-26V-8', '#8A8FA6', 13); box(c, -38, -10, 76, 58, 14, C.yellow); circ(c, 0, 13, 9, C.ink); box(c, -4, 14, 8, 20, 4, C.ink); }, { edge: 8 });
/** round() → { cols, rows, hero(c, dir, t), goal: sprite, skin: { floor, edge, dash }, kid?, fetch?, follow? }
 *  fetch: sprites to pick up on the way; the goal stays locked until all are in. follow: they trail behind the hero.
 *  Without cols, as many as fit. */
export class Maze extends Play {
  setup(r) {
    Object.assign(this, { kid: null, fetch: null, follow: false }, r, { cols: r.cols ?? Math.floor((W - 250) / (850 / r.rows)) });
    const { cols, rows } = this, n = cols * rows;
    this.open = Array.from({ length: n }, () => new Set());
    const seen = new Set([0]), stack = [0];
    while (stack.length) {
      const a = stack[stack.length - 1], x = a % cols, y = (a / cols) | 0, o = [];
      if (x > 0) o.push(a - 1); if (x < cols - 1) o.push(a + 1); if (y > 0) o.push(a - cols); if (y < rows - 1) o.push(a + cols);
      const f = o.filter((k) => !seen.has(k));
      if (!f.length) { stack.pop(); continue; }
      const b = pick(f); this.open[a].add(b); this.open[b].add(a); seen.add(b); stack.push(b);
    }
    this.size = Math.min((W - 250) / cols, 850 / rows);
    this.x0 = W / 2 - (this.size * (cols - 1)) / 2; this.y0 = 535 - (this.size * (rows - 1)) / 2;
    // Start at the left, finish at whatever is furthest away.
    this.start = pick(Array.from({ length: rows }, (_, i) => i * cols));
    const d = this.far(this.start); this.end = d.indexOf(Math.max(...d));
    this.a = this.start; this.b = null; this.f = 0; this.dir = 1; this.finger = null; this.walk = 0; this.arrive = 0; this.done = false; this.shake = 0;
    this.trail = [this.node(this.start)]; // where the hero has been, newest last
    const ends = Array.from({ length: n }, (_, i) => i).filter((i) => i !== this.start && i !== this.end && this.open[i].size === 1);
    this.gems = this.fetch ? [] : ends.map((i) => ({ i, got: false }));
    this.stops = this.fetch ? this.hide(ends, n) : [];
    this.hintAfter = this.fetch ? 10 : 5; // the hand gives the way through a hard maze away
    this.roads = null;
  }
  /** Puts what must be fetched in dead ends, away from the start, the goal and each other. */
  hide(ends, n) {
    const taken = [this.start, this.end], all = [...shuffle(ends), ...shuffle(Array.from({ length: n }, (_, i) => i))];
    const from = new Map(), away = (i) => { if (!from.has(i)) from.set(i, this.far(i)); return from.get(i); };
    return this.fetch.map((sp) => {
      let i; for (let gap = 5; i === undefined; gap--) i = all.find((k) => !taken.includes(k) && taken.every((q) => away(q)[k] >= gap));
      taken.push(i);
      return { i, sp, got: false, pop: 0 };
    });
  }
  get shut() { return this.stops.some((o) => !o.got); }
  far(from) { const d = Array(this.cols * this.rows).fill(-1); d[from] = 0; const q = [from]; for (const a of q) for (const b of this.open[a]) if (d[b] < 0) { d[b] = d[a] + 1; q.push(b); } return d; }
  node(i) { return { x: this.x0 + (i % this.cols) * this.size, y: this.y0 + ((i / this.cols) | 0) * this.size }; }
  get pos() { const a = this.node(this.a); if (this.b === null) return a; const b = this.node(this.b); return { x: lerp(a.x, b.x, this.f), y: lerp(a.y, b.y, this.f) }; }
  down(p) { const h = this.pos; if (dist(p.x, p.y, h.x, h.y) < Math.max(150, this.size * 0.9)) { this.finger = { id: p.id, x: p.x, y: p.y }; sfx.pick(); } else sfx.squeak(); }
  move(p) { if (this.finger?.id === p.id) { this.finger.x = p.x; this.finger.y = p.y; } }
  up(p) { if (this.finger?.id === p.id) this.finger = null; }
  update(dt) {
    this.kid?.lookAt(this.pos);
    this.shake = Math.max(0, this.shake - dt * 1.6);
    if (this.done || !this.finger) return;
    // A finger that cut a corner or ran ahead is followed along the road, as long as that is only a few steps.
    const cx = clamp(Math.round((this.finger.x - this.x0) / this.size), 0, this.cols - 1), cy = clamp(Math.round((this.finger.y - this.y0) / this.size), 0, this.rows - 1);
    const under = cy * this.cols + cx, d = this.far(under), near = (i) => d[i] > 0 && d[i] <= 4;
    let left = Math.min(1300, Math.max(dist(this.pos.x, this.pos.y, this.finger.x, this.finger.y), near(this.a) ? (d[this.a] - 1) * this.size * 0.7 : 0) * 12) * dt, guard = 8;
    while (this.finger && left > 0.5 && guard--) { // arriving at the exit lets go of the finger
      const p = this.pos, fx = this.finger.x - p.x, fy = this.finger.y - p.y;
      if (this.b === null) {
        let best = near(this.a) ? [...this.open[this.a]].find((k) => d[k] < d[this.a]) : null, bd = 18; // how far the finger must lead before the hero sets off
        if (best === null) for (const k of this.open[this.a]) { const q = this.node(k), lead = (fx * (q.x - p.x) + fy * (q.y - p.y)) / this.size; if (lead > bd) { bd = lead; best = k; } }
        if (best === null) break;
        this.b = best; this.f = 0;
      }
      const a = this.node(this.a), b = this.node(this.b), ux = (b.x - a.x) / this.size, uy = (b.y - a.y) / this.size, along = fx * ux + fy * uy;
      if (Math.abs(ux) > 0.5 && Math.abs(along) > 6) this.dir = Math.sign(along * ux);
      const on = near(this.a) && near(this.b) ? Math.sign(d[this.a] - d[this.b]) : 0; // which end of this stretch leads to the finger
      const go = on ? on * left : clamp(along, -left, left), nf = this.f + go / this.size;
      if (Math.abs(go) < 0.5) {
        // Pressed against a corner: slip the last bit to the junction if the finger wants to turn.
        const side = Math.abs(fx * uy) + Math.abs(fy * ux);
        if (side > this.size * 0.3 && (this.f < 0.35 || this.f > 0.65)) { const s = Math.min(left, 400 * dt) * (this.f < 0.5 ? -1 : 1); this.f += s / this.size; left -= Math.abs(s); if (this.f <= 0) { this.f = 0; this.b = null; } else if (this.f >= 1) this.arriveAt(this.b); continue; }
        break;
      }
      this.walk += Math.abs(go); left -= Math.abs(go);
      // Close enough counts as there, so nobody has to hit a junction exactly.
      if (nf >= 1 || (go > 0 && nf > 0.88)) this.arriveAt(this.b); else if (nf <= 0 || (go < 0 && nf < 0.12)) { this.b = null; this.f = 0; } else this.f = nf;
    }
    if (this.follow) {
      const p = this.pos, q = this.trail[this.trail.length - 1];
      if (dist(p.x, p.y, q.x, q.y) > 5) { this.trail.push(p); if (this.trail.length > 400) this.trail.shift(); }
    }
  }
  arriveAt(i) {
    this.a = i; this.b = null; this.f = 0;
    const p = this.node(i), g = this.gems.find((q) => q.i === i && !q.got);
    sfx.note(this.far(this.start)[i] % 15, 0.16);
    if (g) { g.got = true; sfx.sparkle(); this.burst(p.x, p.y, 12, { kind: 'star', color: C.yellow, speed: 380 }); }
    const o = this.stops.find((q) => q.i === i && !q.got);
    if (o) {
      o.got = true; this.tween(o, { pop: 1 }, 0.6, ease.out); sfx.pop(); this.burst(p.x, p.y, 16, { kind: 'star', speed: 420 });
      if (!this.shut) { const e = this.node(this.end); this.after(0.35, () => { sfx.sparkle(); this.burst(e.x, e.y, 26, { kind: 'star', color: C.yellow, speed: 460 }); }); }
    }
    if (i === this.end && this.shut) { if (!this.shake) { this.shake = 1; sfx.squeak(); } return; } // not everything is in yet
    if (i === this.end) { this.done = true; this.finger = null; sfx.toot(); this.tween(this, { arrive: 1 }, 0.5, ease.in); this.burst(p.x, p.y, 24, { kind: 'star' }); this.after(0.4, () => this.win()); }
  }
  draw(c) {
    const s = this.skin, w = this.size * 0.6;
    const road = new Path2D();
    for (let i = 0; i < this.open.length; i++) for (const b of this.open[i]) if (b > i) { const p = this.node(i), q = this.node(b); road.moveTo(p.x, p.y); road.lineTo(q.x, q.y); }
    c.save(); c.translate(0, 9); line(c, road, 'rgba(45,20,70,.25)', w + 22); c.restore();
    line(c, road, s.edge, w + 22); line(c, road, s.floor, w);
    if (s.dash) { c.setLineDash([24, 30]); line(c, road, s.dash, 7); c.setLineDash([]); }
    for (const g of this.gems) if (!g.got) { const p = this.node(g.i); c.save(); c.translate(p.x, p.y + Math.sin(this.t * 3 + g.i) * 5); c.scale(this.size / 200, this.size / 200); fill(c, starPath(30), C.yellow); line(c, starPath(30), C.yellow, 12); c.restore(); }
    const e = this.node(this.end), k = this.size / 230;
    for (const o of this.stops) if (!o.got) { const q = this.node(o.i); put(c, o.sp, q.x, q.y - 8 - Math.abs(Math.sin(this.t * (this.shake ? 12 : 3) + o.i)) * (this.shake ? 24 : 7), { scale: k * 0.95 }); }
    const no = Math.sin(this.shake * TAU * 3) * this.shake * 12;
    put(c, this.goal, e.x + no, e.y - 14, { scale: k * (this.shut ? 1 : 1.05 + Math.sin(this.t * 4) * 0.04) });
    if (this.shut) put(c, padlock(), e.x + no, e.y + 22 * k, { scale: k * 1.1 });
    if (this.follow) this.stops.filter((o) => o.got).forEach((o, i) => { const q = this.behind((i + 1) * this.size * 0.62); put(c, o.sp, q.x, q.y - 8, { scale: k * 0.95 * (1 - this.arrive), lift: 4 }); });
    if (this.stops.length) this.drawFetched(c);
    const p = this.pos;
    c.save(); c.translate(p.x, p.y - Math.abs(Math.sin(this.walk / 40)) * 8 - 8); c.scale(k * (1 - this.arrive), k * (1 - this.arrive)); this.hero(c, this.dir, this); c.restore();
  }
  /** The place `d` back along the way the hero came. */
  behind(d) {
    let p = this.pos;
    for (let i = this.trail.length - 1; i >= 0; i--) {
      const q = this.trail[i], s = dist(p.x, p.y, q.x, q.y);
      if (s >= d) return { x: lerp(p.x, q.x, d / s), y: lerp(p.y, q.y, d / s) };
      d -= s; p = q;
    }
    return p;
  }
  /** At the top: what is in already, and in grey what is still out there. */
  drawFetched(c) {
    const n = this.stops.length, x = W / 2 - (n - 1) * 52;
    box(c, x - 58, 10, (n - 1) * 104 + 116, 104, 52, 'rgba(255,253,246,.75)');
    [...this.stops].sort((a, b) => b.got - a.got).forEach((o, i) => {
      if (o.got) put(c, o.sp, x + i * 104, 62, { scale: 0.42 * (1 + Math.sin(o.pop * Math.PI) * 0.5), lift: 3 });
      else silhouette(c, o.sp, x + i * 104, 62, { scale: 0.42 * (1 + this.shake * 0.2), alpha: 0.28 });
    });
  }
  hint() {
    if (this.done) return null;
    const here = this.far(this.a), todo = this.stops.filter((o) => !o.got).sort((p, q) => here[p.i] - here[q.i]), to = todo[0]?.i ?? this.end;
    const d = this.far(to), out = [this.pos];
    let a = this.a;
    if (this.b !== null && d[this.b] < d[a]) a = this.b;
    if (this.b !== null) out.push(this.node(a));
    for (let i = 0; i < 3 && a !== to; i++) { a = [...this.open[a]].find((k) => d[k] < d[a]); out.push(this.node(a)); }
    return out;
  }
}

// ------------------------------------------------------------------ Rub
/** round() → { phases: [{ spots: [{x, y, r}], tool: sprite, snd, draw(c, spot, k), fx }], under?, over2?, kid?, marks? }  k runs 0 → 1; marks: dots on what's still to do */
export class Rub extends Play {
  setup(r) {
    this.meter = new Meter();
    Object.assign(this, { kid: null, under: null, over2: null, marks: false }, r);
    this.ph = 0; this.pausing = false; this.finger = null; this.x = W * 0.82; this.y = H * 0.62; this.away = 0; this.acc = 0;
    for (const p of this.phases) for (const s of p.spots) { s.k = 0; s.seed = rand(9); }
  }
  get phase() { return this.phases[Math.min(this.ph, this.phases.length - 1)]; }
  down(p) { if (this.finger || this.pausing) return; this.finger = { id: p.id, x: p.x, y: p.y, lx: p.x, ly: p.y }; sfx.pick(); }
  move(p) { if (this.finger?.id === p.id) { this.finger.x = p.x; this.finger.y = p.y; } }
  up(p) { if (this.finger?.id === p.id) this.finger = null; }
  update(dt) {
    const f = this.finger, ph = this.phase;
    this.meter.update(dt);
    this.x = lerp(this.x, f ? f.x : this.pausing ? W + 300 : W * 0.82, Math.min(1, dt * (f ? 25 : 5))); this.y = lerp(this.y, f ? f.y : H * 0.6, Math.min(1, dt * (f ? 25 : 5)));
    this.kid?.lookAt(f ? this : null);
    if (!f || this.ph >= this.phases.length) return;
    const d = dist(f.x, f.y, f.lx, f.ly), n = Math.max(1, Math.ceil(d / 25));
    let hit = false;
    for (const s of ph.spots) {
      if (s.k >= 1) continue;
      let near = 1e9;
      for (let i = 1; i <= n; i++) near = Math.min(near, dist(s.x, s.y, lerp(f.lx, f.x, i / n), lerp(f.ly, f.y, i / n)));
      if (near < s.r + 62) { s.k = Math.min(1, s.k + d / (ph.work ?? 330) + dt * 0.12); hit = hit || d > 2; if (s.k >= 1) { sfx.note(ph.spots.filter((q) => q.k >= 1).length + 2); this.burst(s.x, s.y, 6, ph.fx ?? { kind: 'star', color: C.white, speed: 300, size: 14 }); } }
    }
    this.acc += hit ? d : 0;
    if (this.acc > 90) { this.acc = 0; sfx[ph.snd ?? 'squeak'](); this.burst(f.x, f.y, 2, ph.fx ?? { kind: 'bubble', color: '#fff', speed: 160, g: -100 }); }
    f.lx = f.x; f.ly = f.y;
    if (ph.spots.every((s) => s.k >= 1)) {
      // Clearly done: the tool leaves and a big tick appears, before the next tool or the party.
      const avg = (k) => ph.spots.reduce((v, s) => v + s[k], 0) / ph.spots.length;
      ph.end?.(this); this.finger = null; this.pausing = true; this.meter.tick(avg('x'), avg('y')); sfx.yes();
      this.after(TICK, () => {
        this.ph++; this.pausing = false; this.meter.start();
        if (this.ph >= this.phases.length) { sfx.sparkle(); this.after(this.finish?.(this) ?? 0.2, () => this.win()); } else { this.kid?.play('nod'); this.x = W + 150; }
      });
    }
  }
  draw(c) {
    this.under?.(c, this);
    this.kid?.draw(c);
    this.phases.forEach((p, i) => { if (p.show ? p.show(this.ph) : true) for (const s of p.spots) p.draw?.(c, s, s.k, this, i); });
    this.over2?.(c, this);
    if (this.ph < this.phases.length) { const w = this.finger ? 0 : Math.sin(this.t * 3) * 0.12; put(c, this.phase.tool, this.x, this.y, { scale: this.finger ? 1.1 : 1.25, rot: w, lift: this.finger ? 10 : 20 }); }
    if (this.ph < this.phases.length) { const s = this.phase.spots; if (this.marks && !this.pausing) for (const q of s) if (q.k < 0.7) todo(c, q.x, q.y, this.t + q.seed * 0.1, 13); this.meter.draw(c, W / 2, 62, s.reduce((v, q) => v + q.k, 0) / s.length); }
    this.meter.drawTick(c);
  }
  hint() {
    if (this.ph >= this.phases.length || this.pausing) return null;
    const s = this.phase.spots.find((q) => q.k < 1);
    return s && [0, 1, 0, 1, 0, 1].map((k, i) => ({ x: s.x + (k ? 50 : -50), y: s.y + (i - 3) * 8 }));
  }
}

// ------------------------------------------------------------------ Pop
/** round() → { n, kid?, spawn(i, scene) → { x, y, sprite, scale, vx, vy, ... }, float?, respawn? } */
export class Pop extends Play {
  setup(r) {
    Object.assign(this, { kid: null, kids: null, under: null, intro: 0 }, r);
    this.things = []; this.popped = 0; this.fed = 0;
    if (this.release) this.release(this); else for (let i = 0; i < this.n; i++) this.after(i * 0.25, () => this.add(i));
  }
  add(i) { this.fed++; const o = { r: 78, scale: 1, vx: 0, vy: 0, seed: rand(9), born: 0, ...this.spawn(i, this) }; this.things.push(o); this.tween(o, { born: 1 }, 0.4, ease.back); }
  down(p) {
    let best = null, bd = 1e9;
    for (const o of this.things) { const d = dist(p.x, p.y, o.x, o.y); if (d < bd && d < o.r * o.scale + 48) { bd = d; best = o; } }
    if (!best) { if (this.kid?.hit(p.x, p.y) && !this.kid.action) { this.kid.play('giggle'); sfx.giggle(); } return; }
    this.things.splice(this.things.indexOf(best), 1); this.popped++;
    sfx.pop(); sfx.note(this.popped); if (this.g.count) sayNumber(this.popped);
    this.burst(best.x, best.y, 16, { color: best.color ? [best.color, C.white] : undefined, kind: this.g.fxKind ?? 'puff', speed: 460, g: 200, size: 17 });
    if (this.popped >= this.n) this.win();
  }
  update(dt) {
    for (const o of this.things) {
      o.x += o.vx * dt; o.y += o.vy * dt;
      if (this.rise) { if (o.y < -110) { o.y = H + 110; o.x = rand(150, W - 150); } o.x += Math.sin(this.t * 1.5 + o.seed) * 30 * dt; } else {
        const m = 95; o.vx *= 1 - dt * 0.6; o.vy *= 1 - dt * 0.6;
        const sp = Math.hypot(o.vx, o.vy); if (sp < 45) { o.vx += Math.cos(o.seed + this.t) * 40 * dt; o.vy += Math.sin(o.seed * 2 + this.t) * 40 * dt; }
        if (o.x < m) o.vx = Math.abs(o.vx) + 8; if (o.x > W - m) o.vx = -Math.abs(o.vx) - 8; if (o.y < m + 60) o.vy = Math.abs(o.vy) + 8; if (o.y > H - m) o.vy = -Math.abs(o.vy) - 8;
      }
    }
    this.kid?.lookAt(this.things[0] ?? null);
  }
  draw(c) {
    this.under?.(c, this);
    this.kid?.draw(c);
    for (const o of this.things) put(c, o.sprite, o.x, o.y, { scale: o.scale * Math.max(0.01, o.born) * (1 + Math.sin(this.t * 4 + o.seed) * 0.03), rot: Math.sin(this.t * 1.6 + o.seed) * 0.15, lift: 12 });
  }
  hint() { const o = this.things.find((q) => q.y > 80 && q.y < H - 40); return o ? [{ x: o.x, y: o.y }] : null; }
}
export { silhouette, sprite, box };
