// Cooking: make your own pizza or cake from the start, and feed it to everyone at the table.
// A game here is a list of steps; the row of pictures at the top is the recipe. The dish (`Dish`) goes along
// from step to step, and what the child put on it is what comes out of the oven, gets cut and is eaten.
// There is no wrong pizza: any topping goes anywhere, and as many as they like.
import { stage, W, H, TAU, clamp, lerp, rand, pick, dist, ease } from './core.js';
import { sfx } from './audio.js';
import { C, fill, line, circ, oval, box, put, Backdrop } from './art.js';
import { thing } from './props.js';
import { FAMILY } from './character.js';
import { Play } from './games.js';
import { Meter, TICK, todo } from './meter.js';
import {
  at, kitchen, worktop, diningTable, TABLE_Y, FOOD, PIZZA_TOPS, CAKE_TOPS, bit, bowl, flame, ingredient, mixBowl, sideBowl, kitchenTool, spatula, SHAPE_IDS, PIZZA_R, DEEP,
  outline, inside, rim, base, tin, putTop, OVEN, oven, ovenDoor, treat, chefHat, pizzaPic, cakePic, fixed,
} from './kitchen.js';

const SPAN = 780; // a dish with some room around it
const picture = (paint, size = SPAN, k = Math.min(stage.px, 1.2)) => { const v = document.createElement('canvas'); v.width = v.height = Math.ceil(size * k); const c = v.getContext('2d'); c.setTransform(k, 0, 0, k, v.width / 2, v.height / 2); paint?.(c); return c; };
const show = (c, pic, size = SPAN) => c.drawImage(pic.canvas, -size / 2, -size / 2, size, size);

class Dish {
  constructor(kind, shape) { Object.assign(this, { kind, shape, x: W / 2, y: 530, s: 1, layers: {}, tops: [], baked: 0, full: 0, tin: false, pic: null, cooked: null }); }
  /** From the stage to the dish, and back. */
  local(p) { return { x: (p.x - this.x) / this.s, y: (p.y - this.y) / this.s }; }
  stage(q) { return { x: this.x + q.x * this.s, y: this.y + q.y * this.s }; }
  /** Sauce, cheese and icing are painted where the finger went. */
  layer(name) { return (this.layers[name] ??= picture((c) => c.clip(rim(this.shape)))); }
  spread(c, flat) {
    const { sauce, cheese, icing } = this.layers;
    if (sauce) show(c, sauce); if (cheese) show(c, cheese);
    if (icing) { if (!flat) for (const y of [15, 8]) { c.save(); c.translate(0, y); show(c, icing); c.restore(); } show(c, icing); }
  }
  paint(c, { baked = false, flat = false, loose = false } = {}) {
    put(c, base(this.shape, baked, flat), 0, 0, { lift: flat ? 0 : 14 }); this.spread(c, flat);
    if (baked && this.kind === 'pizza') { c.save(); c.clip(rim(this.shape)); for (let i = 0; i < 16; i++) { const a = fixed(i) * TAU, r = Math.sqrt(fixed(i + 50)) * 260; oval(c, Math.cos(a) * r, Math.sin(a) * r, 20 + fixed(i + 9) * 22, 14 + fixed(i + 19) * 12, 'rgba(214,120,30,.34)', a); } c.restore(); }
    for (const o of this.tops) if (o.state !== 'held') putTop(c, o, loose);
  }
  /** Everything on it is done: from now on it is one picture. */
  freeze(cooked) { this.pic = picture((c) => this.paint(c, { baked: this.kind === 'cake' })); if (cooked) this.cooked = picture((c) => this.paint(c, { baked: true })); }
  draw(c, o) {
    at(c, this.x, this.y, this.s, () => {
      if (this.tin) tin(c, this.shape, this.full, this.baked);
      else if (this.pic) { if (this.baked < 1 || !this.cooked) show(c, this.pic); if (this.baked > 0 && this.cooked) { c.globalAlpha = this.baked; show(c, this.cooked); c.globalAlpha = 1; } } else this.paint(c, { baked: this.kind === 'cake', ...o });
    });
  }
}

/** One thing to do. `drags` is for steps where things are carried; `icon` is its picture in the recipe. */
class Step {
  constructor(sc) { this.sc = sc; this.t = 0; }
  get dish() { return this.sc.dish; }
  start() {} update() {} down() {} move() {} up() {} draw() {} hint() { return null; }
}

export class Cook extends Play {
  constructor(g, app) { super(g, app); this.room = this.back; }
  setup(r) {
    this.top = new Backdrop(worktop); this.table = new Backdrop(kitchen); // each is painted when it is first seen
    Object.assign(this, { dish: r.dish, steps: r.steps.map((S) => new S(this)), at: -1, busy: false, meter: new Meter(), hops: 0 });
    this.next();
  }
  get step() { return this.steps[this.at]; }
  /** Which of the hint's gestures end by dropping something: the tests ask. */
  get items() { return this.step?.drags ? this.steps : null; }
  next() {
    this.at++; this.busy = false; this.idle = Math.min(this.idle, 2.5);
    this.meter.start(); this.hops = 1; this.tween(this, { hops: 0 }, 0.5, ease.out);
    this.step.start();
  }
  /** This step is finished; the next one comes after `wait` seconds. */
  done(wait = 0.6, tick) {
    if (this.busy) return;
    this.busy = true;
    if (tick) { this.meter.tick(tick.x, tick.y); this.burst(tick.x, tick.y, 22, { kind: 'star', color: [C.yellow, '#fff'], speed: 720, size: 18 }); wait = Math.max(wait, TICK + 0.1); }
    if (this.at === this.steps.length - 1) { this.after(wait, () => this.win(1.8)); return; }
    sfx.yes(); this.after(wait, () => this.next());
  }
  down(p) { if (!this.busy) this.step.down(p); }
  move(p) { this.step.move(p); }
  up(p) { this.step.up(p); }
  update(dt) { this.meter.update(dt); this.step.t += dt; this.step.update(dt); }
  hint() { return this.busy ? null : this.step.hint(); }
  _draw(c) { this.back = this.step.table ? this.table : this.step.room ? this.room : this.top; super._draw(c); }
  draw(c) {
    const s = this.step, n = this.steps.length, gap = Math.min(104, (W - 290) / n), x0 = 150 + (W - 270) / 2 - (gap * (n - 1)) / 2;
    s.draw(c);
    if (s.k !== undefined && !s.plain) this.meter.draw(c, W / 2, 950, s.k);
    this.meter.drawTick(c);
    box(c, x0 - gap / 2 - 6, 12, gap * n + 12, 100, 44, 'rgba(255,253,246,.88)');
    this.steps.forEach((o, i) => {
      const had = i < this.at || (this.busy && i === this.at), on = i === this.at && !had, k = (gap / 104) * (on ? 1.12 + this.hops * 0.3 + Math.sin(this.t * 4) * 0.03 : 0.86);
      at(c, x0 + i * gap, 62, k, () => {
        circ(c, 0, 0, 44, on ? C.yellow : '#E4DCEB'); circ(c, 0, 0, 37, '#FFF9EF'); c.globalAlpha = on || had ? 1 : 0.45; o.constructor.icon(c); c.globalAlpha = 1;
        if (had) { circ(c, 28, 26, 17, '#fff'); circ(c, 28, 26, 14, '#3FAE5A'); line(c, 'M21,26L27,32L36,20', '#fff', 5); }
      });
    });
  }
}
const mini = (sp, s, x = 0, y = 0, rot = 0) => (c) => put(c, sp(), x, y, { scale: s, lift: 0, rot });

/** Steps with one tool that follows the finger. work(a, b, d) does it; done when k is 1. */
class Tool extends Step {
  start() { this.k = 0; this.x = W + 250; this.y = 560; this.finger = null; this.beat = 0; }
  down(p) { if (!this.finger) { this.finger = { id: p.id, x: p.x, y: p.y, lx: p.x, ly: p.y }; sfx.pick(); } }
  move(p) { const f = this.finger; if (f?.id === p.id) { f.x = p.x; f.y = p.y; } }
  up(p) { if (this.finger?.id === p.id) { this.finger = null; this.lift?.(); } }
  update(dt) {
    const f = this.finger, busy = this.sc.busy, q = Math.min(1, dt * (f ? 26 : 5));
    this.x = lerp(this.x, f && !busy ? f.x : busy ? W + 300 : W - 120, q); this.y = lerp(this.y, f && !busy ? f.y : 560, q);
    this.live?.(dt);
    if (!f || busy) return;
    const a = { x: f.lx, y: f.ly }, d = dist(f.x, f.y, a.x, a.y); f.lx = f.x; f.ly = f.y;
    const did = this.work(a, f, d, dt);
    if (did) this.beat += d + dt * 40;
    if (this.beat > this.every) { this.beat = 0; sfx[this.snd](); sfx.note(Math.round(this.k * 9), 0.1); this.fx?.(f); }
  }
  every = 110; snd = 'brush';
  tool(c, sp, scale = 1) { if (this.x < W + 240) put(c, sp, this.x, this.y, { scale, rot: this.finger ? 0 : Math.sin(this.t * 3) * 0.05, lift: this.finger ? 10 : 18 }); }
}

// ---------------------------------------------------------------- the pizza
class Roll extends Tool {
  static icon = mini(() => kitchenTool('pin'), 0.17, 0, 0, -0.6);
  start() { super.start(); this.turn = 0; this.p = 0; }
  work(a, b, d) {
    const q = this.dish.local(b); if (Math.hypot(q.x, q.y) > PIZZA_R + 90) return false;
    this.k = Math.min(1, this.k + d / 3000); this.turn += d;
    if (this.k >= 1) { this.p = 1; this.sc.done(0.6, this.dish); }
    return true;
  }
  live() { this.p = lerp(this.p, this.k, 0.15); }
  fx(f) { this.sc.burst(f.x, f.y, 3, { kind: 'puff', color: '#FFF6E4', speed: 160, g: -40, size: 14 }); }
  draw(c) {
    const d = this.dish, k = this.p, s = lerp(0.42, 1, ease.out(k) * 0.4 + k * 0.6), w = Math.sin(this.turn / 60) * 0.03 * (1 - k);
    at(c, d.x, d.y, 1, () => { c.scale(s * (1 + w), s * (1 - w)); put(c, base('pizza', false), 0, 0, { lift: 10 + 40 * (1 - k) }); if (k < 1) { c.globalAlpha = 1 - k; circ(c, 0, 0, PIZZA_R - 14, '#F6E0B4'); oval(c, -90, -110, 120, 74, 'rgba(255,255,255,.4)', -0.6); line(c, 'M60,130Q150,110 170,20', 'rgba(190,140,70,.3)', 22); c.globalAlpha = 1; } });
    this.tool(c, kitchenTool('pin'));
  }
  hint() { const { x, y } = this.dish; return [[-150, -90], [150, -90], [-150, 0], [150, 0], [-150, 90], [150, 90]].map(([a, b]) => ({ x: x + a, y: y + b })); }
}

/** Spreading something over the whole dish. Bare spots get a dot when most is done, and the last ones fill themselves. */
class Spread extends Tool {
  reach = 78;
  start() {
    super.start(); this.cells = [];
    for (let y = -300; y <= 300; y += 75) for (let x = -300 + (Math.round(y / 75) % 2 ? 37 : 0); x <= 330; x += 75) if (this.dish.shape === 'pizza' ? Math.hypot(x, y) < PIZZA_R - 50 : inside(this.dish.shape, x, y)) this.cells.push({ x, y });
    this.to = this.dish.layer(this.name); this.n = 0;
  }
  work(a, b, d) {
    const p = this.dish.local(a), q = this.dish.local(b), m = Math.max(1, Math.ceil(d / 26)); let near = false;
    if (d < 2 && this.t - (this.last ?? 0) < 0.1) return false;
    this.last = this.t;
    for (let i = 1; i <= m; i++) {
      const x = lerp(p.x, q.x, i / m), y = lerp(p.y, q.y, i / m); if (Math.hypot(x, y) > 420) continue;
      near = true; this.stamp(this.to, x, y, this.n++);
      for (const o of this.cells) if (!o.on && dist(o.x, o.y, x, y) < this.reach) o.on = true;
    }
    this.k = clamp(this.cells.filter((o) => o.on).length / this.cells.length / 0.92, 0, 1);
    if (this.k >= 1 && !this.waits) this.finish();
    return near;
  }
  lift() { if (this.k >= 1) this.finish(); }
  finish() {
    if (this.sc.busy) return;
    for (const o of this.cells) o.on = true;
    this.fillUp(this.to);
    this.sc.done(0.6, this.dish);
  }
  /** Whatever is still bare: under what the child did, so that stays as it is. */
  fillUp(c) { c.save(); c.globalCompositeOperation = 'destination-over'; c.fillStyle = this.col; c.fillRect(-SPAN / 2, -SPAN / 2, SPAN, SPAN); c.restore(); }
  draw(c) {
    this.dish.draw(c); this.side?.(c);
    if (this.k > 0.6 && !this.sc.busy) for (const o of this.cells) if (!o.on) { const p = this.dish.stage(o); todo(c, p.x, p.y, this.t, 10); }
    this.tool(c, this.sprite());
  }
  /** Through what is still bare, always on to the nearest. */
  hint() {
    const left = this.cells.filter((o) => !o.on), out = []; let q = { x: -300, y: -300 };
    while (left.length && out.length < 12) { left.sort((a, b) => dist(a.x, a.y, q.x, q.y) - dist(b.x, b.y, q.x, q.y)); q = left.shift(); out.push(this.dish.stage(q)); }
    return out.length === 1 ? [out[0], { x: out[0].x + 50, y: out[0].y }] : out.length ? out : [this.dish.stage({ x: 0, y: 0 })];
  }
}
class Sauce extends Spread {
  static icon = mini(() => kitchenTool('ladle'), 0.3, -10, 14);
  name = 'sauce'; col = '#D9402F'; snd = 'glug'; every = 170;
  sprite() { return kitchenTool('ladle'); }
  stamp(c, x, y, n) { const r = 60 + fixed(n) * 16; circ(c, x, y, r, '#D9402F'); circ(c, x + (fixed(n + 3) - 0.5) * 60, y + (fixed(n + 7) - 0.5) * 60, 6 + fixed(n + 1) * 9, fixed(n + 5) > 0.5 ? '#E8604C' : '#C13325'); }
}
class Cheese extends Spread {
  static icon = mini(() => kitchenTool('grater'), 0.32, -8, 13);
  name = 'cheese'; snd = 'scrape'; every = 90; reach = 86;
  sprite() { return kitchenTool('grater'); }
  stamp(c, x, y, n) { for (let i = 0; i < 9; i++) { const a = fixed(n * 9 + i) * TAU, r = Math.sqrt(fixed(n * 7 + i * 3)) * 82, b = fixed(n + i * 5) * 3.1; at(c, x + Math.cos(a) * r, y + Math.sin(a) * r, 1, () => { line(c, 'M-15,0Q0,6 15,0', '#E8A93A', 13); line(c, 'M-15,-2Q0,4 15,-2', ['#FFE08A', '#FFD562', '#FFEBB0'][i % 3], 9); }, b); } }
  fillUp(c) { for (const o of this.cells) this.stamp(c, o.x, o.y, this.n++); }
  fx(f) { this.sc.burst(f.x, f.y + 20, 4, { color: '#FFD562', speed: 170, size: 15 }); }
  tool(c, sp) { if (this.x < W + 240) put(c, sp, this.x, this.y - 46, { scale: 1, rot: this.finger ? Math.sin(this.beat / 12) * 0.05 : 0, lift: 34 }); }
}

/** Bowls on both sides. Drag something from a bowl, or just tap it; what lies on the dish can be moved or taken off again. */
class Tops extends Step {
  static icon = (c) => { at(c, -13, -8, 0.4, FOOD.tomato); at(c, 14, 0, 0.36, FOOD.olive); at(c, -5, 18, 0.34, FOOD.basil); };
  drags = true; ids = PIZZA_TOPS; most = 40;
  start() {
    this.held = new Map(); this.fly = []; this.placed = 0; this.okK = 0;
    this.bowls = this.ids.map((id, i) => ({ id, x: i < 4 ? 102 : W - 102, y: i < 4 ? 246 + i * 184 : 206 + (i - 4) * 172, born: 0, hop: 0 }));
    this.bowls.forEach((b, i) => this.sc.after(0.05 + i * 0.05, () => { this.sc.tween(b, { born: 1 }, 0.4, ease.back); sfx.note(i, 0.1); }));
    this.ok = { x: W - 104, y: 898, r: 74 };
    if (this.dish.kind === 'cake') this.sc.tween(this.dish, { y: 500 }, 0.4);
  }
  get tops() { return this.dish.tops; }
  make(id, p) { return { id, x: p.x, y: p.y, s: rand(0.95, 1.15) * (this.dish.kind === 'cake' ? 1.12 : 1.05), r: id === 'candle' ? rand(-0.08, 0.08) : rand(-0.6, 0.6), k: 1, state: 'on' }; }
  down(p) {
    if (this.tops.length && dist(p.x, p.y, this.ok.x, this.ok.y) < this.ok.r + 8) { this.finish(); return; }
    const b = this.bowls.find((o) => dist(p.x, p.y, o.x, o.y) < 90), q = this.dish.local(p);
    if (b) {
      this.sc.tween(b, { hop: 1 }, 0.3, ease.lin, () => { b.hop = 0; });
      if (this.tops.length + this.held.size >= this.most) { sfx.boing(); this.sc.tween(this, { okK: 1 }, 0.4, ease.lin, () => { this.okK = 0; }); return; } // full: the button jumps
      const o = this.make(b.id, q); o.state = 'held'; this.held.set(p.id, { o, x: p.x, y: p.y, sx: p.x, sy: p.y, b }); sfx.pick(); return;
    }
    let best = null, bd = 62; for (const o of this.tops) { const d = dist(o.x, o.y - (o.id === 'candle' ? 26 : 0), q.x, q.y); if (o.state === 'on' && d <= bd) { bd = d; best = o; } }
    if (best) { best.state = 'held'; this.tops.splice(this.tops.indexOf(best), 1); this.held.set(p.id, { o: best, x: p.x, y: p.y, sx: p.x, sy: p.y }); sfx.pick(); }
  }
  move(p) { const h = this.held.get(p.id); if (h) { h.x = p.x; h.y = p.y; } }
  /** The nearest place on the dish for something let go beside it, or null if it is too far off. */
  fit(q) { const e = this.dish.kind === 'pizza' ? 0.9 : 0.94; for (let k = 1; k > 0.66; k -= 0.04) if (inside(this.dish.shape, (q.x * k) / e, (q.y * k) / e)) return { x: q.x * k, y: q.y * k }; return null; }
  free() { let best = { x: 0, y: 0 }, bd = -1; for (let i = 0; i < 24; i++) { const q = { x: rand(-280, 280), y: rand(-280, 280) }; if (!inside(this.dish.shape, q.x * 1.2, q.y * 1.2)) continue; const d = Math.min(400, ...this.tops.map((o) => dist(o.x, o.y, q.x, q.y))); if (d > bd) { bd = d; best = q; } } return best; }
  up(p) {
    const h = this.held.get(p.id); if (!h) return;
    this.held.delete(p.id);
    const o = h.o, q = this.dish.local({ x: h.x, y: h.y - 26 }), tap = dist(h.x, h.y, h.sx, h.sy) < 26;
    Object.assign(o, q);
    const to = tap ? (h.b ? this.free() : this.fit(this.dish.local(h))) : this.fit(q);
    if (this.sc.busy && !to) return;
    if (to) { o.state = 'fly'; this.tops.push(o); this.sc.tween(o, to, tap && h.b ? 0.35 : 0.1, ease.out, () => this.land(o)); return; }
    sfx.back(); const b = this.bowls.find((e) => e.id === o.id), home = this.dish.local(b); this.fly.push(o); // back into its bowl
    this.sc.tween(o, { ...home, k: 0.5 }, 0.3, ease.out, () => { this.fly.splice(this.fly.indexOf(o), 1); });
  }
  land(o) {
    o.state = 'on'; this.placed++; this.sc.tween(o, { k: 1.25 }, 0.08, ease.out, () => this.sc.tween(o, { k: 1 }, 0.25, ease.back));
    this.tops.sort((a, b) => (a.id === 'candle' ? 1000 + a.y : 0) - (b.id === 'candle' ? 1000 + b.y : 0)); // candles stand in front
    sfx.pop(); sfx.note(this.placed % 10, 0.2); const p = this.dish.stage(o); this.sc.burst(p.x, p.y, 7, { kind: 'star', color: [C.yellow, '#fff'], speed: 330, size: 13 });
  }
  finish() {
    if (this.held.size) return;
    this.sc.tweens = this.sc.tweens.filter((w) => !this.tops.includes(w.o)); for (const o of this.tops) { o.state = 'on'; o.k = 1; }
    this.leaving = 1; this.sc.done(0.45); this.sc.after(0.4, () => this.dish.freeze(this.dish.kind === 'pizza'));
  }
  draw(c) {
    this.dish.draw(c, { loose: true });
    for (const b of this.bowls) if (b.born > 0.01 && !this.sc.busy) put(c, bowl(b.id), b.x, b.y, { scale: 0.92 * b.born * (1 + Math.sin(b.hop * Math.PI) * 0.1), lift: 9 });
    if (this.tops.length && !this.sc.busy) { const o = this.ok, k = 1 + (this.tops.length > 2 ? Math.sin(this.t * 4) * 0.05 : 0) + Math.sin(this.okK * Math.PI) * 0.3; at(c, o.x, o.y, k, () => { circ(c, 0, 8, o.r, 'rgba(45,20,70,.25)'); circ(c, 0, 0, o.r, '#FFFDF6'); circ(c, 0, 0, o.r - 9, '#3FAE5A'); circ(c, 0, 0, o.r - 25, '#FFF9EF'); at(c, 0, 0, 1.12, this.sc.steps[this.sc.at + 1].constructor.icon); }); }
    for (const o of this.fly) at(c, this.dish.x, this.dish.y, this.dish.s, () => putTop(c, o, true));
    for (const h of this.held.values()) put(c, bit(h.o.id), h.x, h.y - 26, { scale: h.o.s * this.dish.s * 1.15, rot: h.o.r, lift: 24 });
  }
  hint() {
    if (this.tops.length >= 3) return [{ x: this.ok.x, y: this.ok.y }];
    const b = this.bowls[(this.tops.length * 3 + 1) % 8], q = [[-90, -60], [100, -20], [0, 110]][this.tops.length];
    return [{ x: b.x, y: b.y }, this.dish.stage({ x: q[0], y: q[1] + 26 })];
  }
}

/** Into the oven, wait and look through the glass, and out again. */
class Bake extends Step {
  static icon = (c) => at(c, 0, 0, 0.082, () => { oven(c, 1, 0); });
  drags = true; room = true;
  start() {
    this.o = { x: W / 2 + 210, y: 560 }; this.mode = 'wait'; this.hot = 0; this.open = 0; this.h = null; this.fizz = 0; this.slide = W;
    this.sc.tween(this, { slide: 0 }, 0.5, ease.out); this.sc.after(0.4, () => this.sc.tween(this, { open: 1 }, 0.3));
    this.home = { x: Math.max(170, W / 2 - 370), y: 690 }; this.sc.tween(this.dish, { ...this.home, s: 0.46 }, 0.5, ease.io);
  }
  get slot() { return { x: this.o.x, y: this.o.y + OVEN.win.y + 4 }; }
  down(p) {
    if (this.mode === 'bake') { if (Math.abs(p.x - this.o.x) < 320) { sfx.bubble(); this.sc.burst(p.x, p.y, 5, { kind: 'puff', color: '#FFE9C8', speed: 160, g: -220, size: 18 }); } return; }
    if (this.mode !== 'wait' || this.h) return;
    const d = this.dish; if (dist(p.x, p.y, d.x, d.y) < 210) { this.h = { id: p.id, x: p.x, y: p.y, sx: p.x, sy: p.y, dx: d.x - p.x, dy: d.y - p.y }; this.sc.tweens = this.sc.tweens.filter((w) => w.o !== d); d.s = 0.46; sfx.pick(); }
  }
  move(p) { const h = this.h; if (h?.id === p.id) { h.x = p.x; h.y = p.y; } }
  up(p) {
    const h = this.h; if (h?.id !== p.id) return; this.h = null;
    const d = this.dish, tap = dist(h.x, h.y, h.sx, h.sy) < 26, near = Math.min(Math.abs(d.x - this.slot.x), Math.abs(h.x - this.slot.x)) < 300;
    if (!tap && !near) { sfx.back(); this.sc.tween(d, this.home, 0.4); return; }
    this.mode = 'in'; sfx.whoosh(); this.sc.tween(d, { ...this.slot, s: 0.42 }, tap ? 0.5 : 0.25, ease.out, () => { this.sc.tween(this, { open: 0 }, 0.25, ease.in, () => this.heat()); });
  }
  heat() {
    this.mode = 'bake'; this.k = 0; sfx.pop(); this.sc.tween(this, { hot: 1 }, 0.6); const d = this.dish;
    this.sc.tween(this, { k: 1 }, 5, ease.lin, () => {
      this.mode = 'out'; sfx.ding(); d.baked = 1; this.sc.done(1.9); this.sc.meter.tick(this.o.x, this.o.y + 60); this.sc.tween(this, { hot: 0, open: 1 }, 0.5);
      this.sc.after(0.9, () => { this.sc.burst(this.slot.x, this.slot.y, 14, { kind: 'puff', color: '#fff', speed: 260, g: -200, size: 26 }); this.sc.tween(this, { slide: W }, 0.8, ease.in); this.sc.tween(d, { x: W / 2, y: d.kind === 'cake' ? 500 : 530, s: 1 }, 0.8, ease.io, () => { if (d.kind === 'cake') { d.tin = false; sfx.boing(); } }); });
    });
  }
  update(dt) {
    if (this.h) { const q = Math.min(1, dt * 26); this.dish.x = lerp(this.dish.x, this.h.x + this.h.dx, q); this.dish.y = lerp(this.dish.y, this.h.y + this.h.dy, q); }
    if (this.mode === 'bake') { this.dish.baked = clamp((this.k - 0.15) / 0.8, 0, 1); if ((this.fizz -= dt) < 0) { this.fizz = 0.7; sfx.sizzle(); this.sc.burst(this.o.x + rand(-160, 160), this.o.y - 330, 3, { kind: 'puff', color: '#fff', speed: 80, g: -160, size: 17 }); } }
  }
  draw(c) {
    const o = this.o, inn = this.mode !== 'wait' && this.mode !== 'out';
    c.save(); c.translate(o.x + this.slide, o.y + (this.mode === 'bake' ? Math.sin(this.t * 24) * 1.5 : 0));
    oven(c, this.hot, this.t); if (!inn) ovenDoor(c, this.open); c.restore();
    if (this.mode === 'wait' && this.h) { const s = this.slot, k = this.t % 1; box(c, s.x - 190 - k * 40, s.y - 130 - k * 30, 380 + k * 80, 260 + k * 60, 40, `rgba(255,240,190,${0.45 * (1 - k)})`); }
    this.dish.draw(c); if (inn) at(c, o.x + this.slide, o.y, 1, () => ovenDoor(c, this.open));
  }
  hint() { return this.mode === 'wait' && !this.h && this.t > 0.7 ? [{ x: this.home.x, y: this.home.y }, { x: this.slot.x, y: this.slot.y }] : null; }
}

/** Three cuts make six pieces. */
class Cut extends Tool {
  static icon = mini(() => kitchenTool('wheel'), 0.3, -10, 14);
  sprite = () => kitchenTool(this.dish.kind === 'pizza' ? 'wheel' : 'knife');
  start() {
    super.start(); if (!this.dish.pic) this.dish.freeze(false);
    this.lines = [Math.PI / 2, Math.PI / 6, (Math.PI * 5) / 6].map((a) => ({ a, s: 0, way: 1 })); this.cur = 0; this.apart = 0; this.snd = this.dish.kind === 'pizza' ? 'scrape' : 'brush'; this.every = 80;
    this.pieces = []; this.jobs = cutUp(this.dish, this.pieces);
  }
  /** The pieces are made a bit per frame while the child is still cutting, so nothing stutters at the end. */
  live() { this.jobs.next(); }
  LEN = 345; plain = true; // the lines show how far it is, so no bar
  pos(l, s) { const q = (s - this.LEN) * l.way; return this.dish.stage({ x: Math.cos(l.a) * q, y: Math.sin(l.a) * q }); }
  work(a, b, d) {
    const l = this.lines[this.cur]; if (!l) return false;
    const q = this.dish.local(b), go = q.x * Math.cos(l.a) + q.y * Math.sin(l.a), off = Math.abs(q.y * Math.cos(l.a) - q.x * Math.sin(l.a));
    if (l.s === 0 && !l.on) { l.way = go > 60 ? -1 : 1; l.on = true; } // from either side
    const s = go * l.way + this.LEN; if (off > 150 || s <= l.s || s > l.s + 230) return false;
    l.s = s; this.k = (this.cur + s / (this.LEN * 2)) / 3; const p = this.pos(l, s); this.sc.burst(p.x, p.y, 1, { color: this.dish.kind === 'pizza' ? '#E2A150' : '#F2C57F', speed: 140, size: 12 });
    if (s > this.LEN * 2 - 70) {
      l.s = this.LEN * 2; this.cur++; this.finger = null; sfx.pop(); sfx.note(this.cur * 2 + 3);
      if (this.cur === 3) { let j; do j = this.jobs.next(); while (!j.done); this.dish.slices = this.pieces; this.sc.tween(this, { apart: 1 }, 0.5, ease.back); this.sc.done(1, this.dish); }
    }
    return true;
  }
  draw(c) {
    const d = this.dish;
    if (d.slices) { for (const s of d.slices) at(c, d.x + Math.cos(s.a) * 26 * this.apart, d.y + Math.sin(s.a) * 26 * this.apart, d.s, () => show(c, s.lie)); return; }
    d.draw(c);
    at(c, d.x, d.y, d.s, () => { c.clip(outline(d.shape)); for (const l of this.lines) if (l.s > 0) { const e = (l.s - this.LEN) * l.way, b = -this.LEN * l.way; for (const [col, w, y] of [['rgba(255,255,255,.55)', 5, 5], ['#7A3B22', 8, 0]]) { c.beginPath(); c.moveTo(Math.cos(l.a) * b, Math.sin(l.a) * b + y); c.lineTo(Math.cos(l.a) * e, Math.sin(l.a) * e + y); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'butt'; c.stroke(); } } });
    const l = this.lines[this.cur]; if (!l) return;
    for (let s = l.s + 20, i = 0; s < this.LEN * 2; s += 46, i++) { const p = this.pos(l, s), r = 9 + 4 * Math.max(0, Math.sin(this.t * 5 - i * 0.5)); circ(c, p.x, p.y + 3, r + 2, 'rgba(45,20,70,.4)'); circ(c, p.x, p.y, r, '#fff'); }
    const p = this.pos(l, l.s), f = this.finger; put(c, this.sprite(), f ? this.x : p.x, f ? this.y : p.y, { scale: 1.05, lift: f ? 6 : 14, rot: f ? 0 : Math.sin(this.t * 3) * 0.06 });
  }
  hint() { const l = this.lines[this.cur]; return l ? [this.pos(l, Math.max(l.s, 0)), this.pos(l, this.LEN * 2 - 10)] : null; }
}

/** Six pieces of what the child made. lie: as it lies on the dish. hold: with the point up, ready to bite. */
function* cutUp(dish, out) {
  const top = picture((c) => dish.paint(c, { baked: true, flat: true })), k = Math.min(stage.px, 1.2) * 0.62;
  const sides = dish.kind === 'pizza' ? [['#C98436', 16, 0]] : [['#D9974E', DEEP, 40], ['#FFF3E2', 40, 26], ['#E5A75E', 26, 0]];
  yield;
  for (let i = 0; i < 6; i++) {
    const a = ((i + 1) / 6) * TAU, piece = { a, state: 'idle' }, wedge = new Path2D(); wedge.moveTo(0, 0); wedge.arc(0, 0, 600, a - TAU / 12, a + TAU / 12); wedge.closePath();
    for (const [name, turn] of [['lie', 0], ['hold', TAU / 4 - a]]) {
      const flat = picture((c) => { c.rotate(turn); c.clip(wedge); show(c, top); }, SPAN, k);
      piece[name] = picture((c) => {
        for (const [col, from, to] of sides) {
          const t = picture((q) => { show(q, flat); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(-SPAN, -SPAN, SPAN * 2, SPAN * 2); }, SPAN, k);
          for (let y = from; y > to; y -= 3) { c.save(); c.translate(0, y); show(c, t); c.restore(); }
        }
        show(c, flat);
      }, SPAN, k);
      yield;
    }
    out.push(piece);
  }
}

// ---------------------------------------------------------------- the cake
class Gather extends Step {
  static icon = mini(() => ingredient('egg'), 0.4);
  drags = true;
  start() {
    this.had = new Set(); this.b = { x: W / 2, y: 540 }; this.h = null;
    this.all = [['flour', -1, 260], ['milk', -1, 510], ['butter', -1, 760], ['sugar', 1, 260], ['egg1', 1, 510], ['egg2', 1, 760]].map(([id, side, y], i) => { const x = side < 0 ? 128 : W - 128, o = { id, sp: id.slice(0, 3) === 'egg' ? 'egg' : id, x, y, hx: x, hy: y, s: 0, rot: 0, state: 'idle' }; this.sc.after(0.1 + i * 0.07, () => { this.sc.tween(o, { s: 1 }, 0.45, ease.back); sfx.note(i, 0.12); }); return o; });
  }
  down(p) {
    if (this.h) return;
    const o = this.all.filter((q) => q.state === 'idle').sort((a, b) => dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y))[0];
    if (o && dist(o.x, o.y, p.x, p.y) < 125) { o.state = 'held'; this.h = { id: p.id, o, x: p.x, y: p.y, sx: p.x, sy: p.y }; sfx.pick(); }
  }
  move(p) { if (this.h?.id === p.id) { this.h.x = p.x; this.h.y = p.y; } }
  up(p) {
    const h = this.h; if (h?.id !== p.id) return; this.h = null;
    const o = h.o, tap = dist(h.x, h.y, h.sx, h.sy) < 26;
    if (!tap && Math.min(dist(o.x, o.y, this.b.x, this.b.y), dist(h.x, h.y, this.b.x, this.b.y)) > 330) { sfx.back(); o.state = 'back'; this.sc.tween(o, { x: o.hx, y: o.hy, rot: 0 }, 0.4, ease.out, () => { o.state = 'idle'; }); return; }
    o.state = 'in'; const egg = o.sp === 'egg';
    this.sc.tween(o, { x: this.b.x + (egg ? -60 : 40), y: this.b.y - 130, rot: egg ? 0.4 : o.sp === 'butter' ? 0.2 : -1.9 }, 0.35, ease.out, () => {
      this.had.add(o.id); egg ? sfx.crack() : o.sp === 'milk' ? sfx.glug() : o.sp === 'butter' ? sfx.pop() : sfx.puff();
      this.sc.burst(this.b.x, this.b.y, egg ? 8 : 14, egg ? { color: '#F3C9A0', speed: 330, size: 24 } : { kind: 'puff', color: '#fff', speed: 330, g: -50, size: 24 }); sfx.note(this.had.size + 2, 0.25);
      this.sc.tween(o, { s: 0 }, 0.3, ease.in, () => { o.state = 'gone'; }); if (this.had.size === this.all.length) this.sc.done(0.7);
    });
  }
  update(dt) { const h = this.h; if (h) { const q = Math.min(1, dt * 26); h.o.x = lerp(h.o.x, h.x, q); h.o.y = lerp(h.o.y, h.y - 26, q); } }
  draw(c) {
    at(c, this.b.x, this.b.y, 1, () => mixBowl(c, this.had, 0, 0));
    if (this.h) { const k = this.t % 1; c.beginPath(); c.arc(this.b.x, this.b.y, 180 + k * 80, 0, TAU); c.strokeStyle = `rgba(255,255,255,${0.8 * (1 - k)})`; c.lineWidth = 12; c.stroke(); }
    for (const o of this.all) if (o.s > 0.01) put(c, ingredient(o.sp), o.x, o.y + (o.state === 'idle' ? Math.sin(this.t * 2 + o.hy) * 3 : 0), { scale: o.s * (o.state === 'held' ? 1.15 : 1.05), rot: o.rot, lift: o.state === 'held' ? 26 : 8 });
  }
  hint() { const o = this.all.find((q) => q.state === 'idle'); return o ? [{ x: o.x, y: o.y }, { x: this.b.x, y: this.b.y }] : null; }
}
class Mix extends Tool {
  static icon = mini(() => kitchenTool('whisk'), 0.3, -12, 13);
  start() { super.start(); this.b = { x: W / 2, y: 540 }; this.turn = 0; this.spin = 0; this.had = new Set(['flour', 'milk', 'butter', 'sugar', 'egg1', 'egg2']); }
  every = 190; snd = 'glug';
  work(a, b, d) {
    if (dist(b.x, b.y, this.b.x, this.b.y) > 320) return false;
    let r = Math.atan2(b.y - this.b.y, b.x - this.b.x) - Math.atan2(a.y - this.b.y, a.x - this.b.x); if (r > Math.PI) r -= TAU; if (r < -Math.PI) r += TAU;
    this.spin += clamp(r, -0.4, 0.4) * 0.8; this.k = Math.min(1, this.k + d / 4200); if (this.k >= 1) this.sc.done(0.6, this.b);
    return true;
  }
  live(dt) { const d = this.spin * Math.min(1, dt * 6); this.turn += d; this.spin -= d; }
  draw(c) { at(c, this.b.x, this.b.y, 1, () => mixBowl(c, this.had, ease.io(this.k) * 0.5 + this.k * 0.5, this.turn)); this.tool(c, kitchenTool('whisk'), 1.15); }
  hint() { return Array.from({ length: 13 }, (_, i) => ({ x: this.b.x + Math.cos(i * 0.9) * 130, y: this.b.y + Math.sin(i * 0.9) * 130 })); }
}
/** Round, heart or star: then the batter goes in. */
class Tin extends Step {
  static icon = (c) => at(c, 0, 0, 0.09, () => tin(c, 'heart', 1));
  start() {
    const gap = Math.min(400, W * 0.32); this.dish.tin = true; this.pour = 0;
    this.tins = SHAPE_IDS.map((id, i) => { const o = { id, x: W / 2 + (i - 1) * gap, y: 540, s: 0 }; this.sc.after(0.1 + i * 0.1, () => { this.sc.tween(o, { s: Math.min(0.5, gap / 760) }, 0.45, ease.back); sfx.note(i * 2, 0.15); }); return o; });
  }
  down(p) {
    if (this.got) return;
    const o = this.tins.find((q) => dist(p.x, p.y, q.x, q.y) < 190); if (!o || o.s < 0.1) return;
    this.got = o; sfx.yes(); const d = this.dish; d.shape = o.id; d.full = 0; Object.assign(d, { x: o.x, y: o.y, s: o.s });
    for (const q of this.tins) this.sc.tween(q, { s: 0 }, q === o ? 0.01 : 0.3, ease.in);
    this.sc.tween(d, { x: W / 2, y: 580, s: 0.95 }, 0.5, ease.io, () => {
      this.sc.tween(this, { pour: 1 }, 0.4, ease.out, () => { for (const t of [0, 0.35, 0.7, 1.05]) this.sc.after(t, () => sfx.glug()); this.sc.tween(d, { full: 1 }, 1.6, ease.lin, () => { this.sc.tween(this, { pour: 0 }, 0.3, ease.in); this.sc.done(0.5, d); }); });
    });
  }
  draw(c) {
    for (const o of this.tins) if (o.s > 0.01) at(c, o.x, o.y, o.s * (1 + Math.sin(this.t * 3 + o.x) * 0.02), () => tin(c, o.id, 0));
    if (!this.got || this.got.s > 0.1) return;
    const d = this.dish, k = this.pour; d.draw(c);
    if (k > 0) { if (k > 0.95 && d.full < 1) { line(c, new Path2D(`M${d.x + 10},300Q${d.x - 6},400 ${d.x},${d.y}`), '#F0CF8B', 50); line(c, new Path2D(`M${d.x + 6},300Q${d.x - 10},400 ${d.x - 4},${d.y}`), '#FBE3AC', 36); } put(c, sideBowl(), d.x + 150 + (1 - k) * 200, 250 - (1 - k) * 420, { rot: -1.05 * k, lift: 18 }); }
  }
  hint() { return this.got || this.t < 0.8 ? null : [this.tins[Math.floor(this.sc.idle / 2.6) % 3]].map((o) => ({ x: o.x, y: o.y })); }
}
const ICING = ['#F9A8C6', '#FFF6EA', '#7A4B33', '#8CCBEF', '#FFE07A'];
/** Pick a colour, and change it whenever they like; it is only finished once the finger lets go. */
class Icing extends Spread {
  static icon = mini(() => spatula('#F9A8C6'), 0.32, -8, 12);
  name = 'icing'; snd = 'squeak'; every = 150; waits = true;
  start() { super.start(); this.col = ICING[0]; this.pots = ICING.map((col, i) => ({ col, x: 104, y: 232 + i * 165 })); }
  sprite() { return spatula(this.col); }
  down(p) { const q = this.pots.find((o) => dist(p.x, p.y, o.x, o.y) < 84); if (q) { this.col = q.col; sfx.splash(); this.sc.burst(q.x, q.y - 20, 8, { kind: 'bubble', color: q.col, speed: 300, lift: 150, size: 14 }); return; } super.down(p); }
  stamp(c, x, y, n) { const r = 62 + fixed(n) * 12, a = fixed(n + 4) * TAU; circ(c, x, y, r, this.col); if (n % 3 === 0) { c.globalAlpha = 0.4; c.beginPath(); c.arc(x, y, r * 0.55, a, a + 2.2); c.strokeStyle = this.col === '#7A4B33' ? '#9A6A4E' : '#fff'; c.lineWidth = 9; c.lineCap = 'round'; c.stroke(); c.globalAlpha = 1; } }
  side(c) { if (!this.sc.busy) for (const o of this.pots) { const on = o.col === this.col; if (on) circ(c, o.x, o.y, 80 + Math.sin(this.t * 4) * 3, 'rgba(255,253,246,.75)'); put(c, thing('pot', o.col), o.x, o.y, { scale: on ? 0.72 : 0.62 }); } }
}
class CakeTops extends Tops {
  static icon = mini(() => bit('strawberry'), 0.5);
  ids = CAKE_TOPS;
}
/** The candles are lit; blow them out with a finger. Without candles on the cake this one is over at once. */
class Blow extends Step {
  static icon = (c) => { circ(c, 0, 0, 37, '#8CC7CE'); at(c, 0, 16, 0.55, () => { FOOD.candle(c); flame(c, 0, -80, 1); }); };
  start() {
    this.lit = this.dish.tops.filter((o) => o.id === 'candle').map((o) => ({ o, on: false, up: 0, k: 1 })); this.dish.tops = this.dish.tops.filter((o) => o.id !== 'candle'); this.dish.freeze(false);
    if (!this.lit.length) { this.sc.done(0.05); return; }
    this.lit.forEach((q, i) => this.sc.after(0.3 + i * Math.min(0.15, 1.2 / this.lit.length), () => { q.on = true; sfx.note(i % 10, 0.2); })); this.sc.after(1.6, () => { this.ready = true; });
  }
  tip(q) { return this.dish.stage({ x: q.o.x, y: q.o.y - 84 * q.o.s }); }
  down(p) { this.move(p); }
  move(p) {
    if (!this.ready || this.sc.busy) return;
    for (const q of this.lit) { const e = this.tip(q); if (q.on && dist(p.x, p.y, e.x, e.y + 34) < 74) { q.on = false; sfx.puff(); sfx.note(this.lit.filter((o) => !o.on).length % 10, 0.2); this.sc.burst(e.x, e.y, 6, { kind: 'puff', color: '#E8E4EE', speed: 110, g: -260, size: 15 }); } }
    if (this.lit.some((q) => q.on)) return;
    sfx.win(); this.sc.done(1.5); this.sc.burst(W / 2, 300, 50, { speed: 900, lift: 300 });
    this.lit.forEach((q, i) => this.sc.after(0.6 + i * 0.03, () => this.sc.tween(q, { up: 900 }, 0.6, ease.in))); // nobody eats a candle
  }
  draw(c) {
    this.dish.draw(c);
    if (!this.sc.busy && this.lit.length) { const g = 0.12 + Math.sin(this.t * 6) * 0.02; c.fillStyle = `rgba(45,20,70,${Math.min(0.3, this.t * 0.3)})`; c.fillRect(-100, 0, W + 200, H); for (const q of this.lit) if (q.on) { const e = this.tip(q); circ(c, e.x, e.y, 90, `rgba(255,220,120,${g})`); } }
    for (const q of this.lit) at(c, this.dish.x, this.dish.y - q.up, this.dish.s, () => { putTop(c, q.o, false); if (q.on) at(c, q.o.x, q.o.y, q.o.s, () => flame(c, 0, -80, this.t + q.o.x), q.o.r); });
  }
  hint() { const q = this.ready && this.lit.find((o) => o.on); if (!q) return null; const e = this.tip(q); return [{ x: e.x, y: e.y + 30 }]; }
}

// ---------------------------------------------------------------- at the table
/** Everyone wants a piece; the dog and the cat have a treat of their own. Nobody goes without: seconds only if enough is left. */
class Feed extends Step {
  static icon = (c) => { circ(c, 0, 0, 28, '#F8D6BF'); circ(c, -10, -8, 4, C.ink); circ(c, 10, -8, 4, C.ink); fill(c, 'M-15,4Q0,10 15,4Q12,24 0,24Q-12,24 -15,4Z', '#8E2140'); };
  drags = true; table = true;
  start() {
    const sc = this.sc, xs = [0.17, 0.39, 0.61, 0.83], order = ['little', 'dad', 'mum', 'big']; this.h = new Map(); this.eats = [];
    this.guests = FAMILY.map(({ id }) => {
      const k = sc.app.kid({ who: id, x: W * xs[order.indexOf(id)], y: 0, head: 0.74 }); k.y = 410 - k.at('nose').y; k.update(0);
      if (id === 'dad') k.hooks.top = chefHat; return { k, id, fed: 0, bubble: 0 };
    });
    this.pets = [['dog', 138, 978, false], ['cat', W - 138, 978, true]].map(([id, x, y, flip]) => ({ id, pet: true, k: sc.app.pet({ who: id, x, y, scale: 0.74, flip }), fed: 0, bubble: 0 }));
    this.plate = { x: W / 2, y: 818 }; this.s = 0.39;
    this.bits = [...this.dish.slices, ...this.pets.map((p, i) => ({ treat: p.id, x: this.plate.x + (i ? 1 : -1) * Math.min(300, W * 0.222), y: 880, state: 'idle' }))];
    for (const b of this.bits) if (!b.treat) { b.x = this.plate.x + Math.cos(b.a) * 13; b.y = this.plate.y + Math.sin(b.a) * 11; }
    for (const b of this.bits) Object.assign(b, { hx: b.x, hy: b.y, up: 0, bites: 0, state: 'idle' });
    [...this.guests, ...this.pets].forEach((g, i) => { g.k.still = false; sc.after(0.5 + i * 0.12, () => { sc.tween(g, { bubble: 1 }, 0.4, ease.back); sfx.note(i, 0.12); }); });
  }
  get all() { return [...this.guests, ...this.pets]; }
  /** The middle of a piece as it lies there. */
  mid(b) { return b.treat ? b : { x: b.x + Math.cos(b.a) * 190 * this.s, y: b.y + Math.sin(b.a) * 190 * this.s }; }
  hungry(b) { return this.all.filter((g) => !g.fed && !g.eats && !!g.pet === !!b.treat); }
  down(p) {
    let best = null, bd = 120; for (const b of this.bits) if (b.state === 'idle') { const m = this.mid(b), d = dist(p.x, p.y, m.x, m.y); if (d < bd) { bd = d; best = b; } }
    if (best) { best.state = 'held'; Object.assign(best, { x: p.x, y: p.y }); this.sc.tween(best, { up: 1 }, 0.15); this.h.set(p.id, { b: best, x: p.x, y: p.y, sx: p.x, sy: p.y }); sfx.pick(); return; }
    const g = this.all.find((q) => dist(q.k.at('nose').x, q.k.at('nose').y, p.x, p.y) < 130); if (g && !g.eats) { g.k.play('giggle'); sfx.giggle(); }
  }
  move(p) { const h = this.h.get(p.id); if (h) { h.x = p.x; h.y = p.y; } }
  up(p) {
    const h = this.h.get(p.id); if (!h) return; this.h.delete(p.id);
    const b = h.b, tap = dist(h.x, h.y, h.sx, h.sy) < 26, wants = this.hungry(b);
    let g = null, bd = 185; if (tap) g = wants[0] ?? null; else for (const q of this.all) { const m = q.k.at('mouth'), d = Math.min(dist(h.x, h.y, m.x, m.y), dist(h.x, h.y - 90, m.x, m.y)); if (d < bd) { bd = d; g = q; } }
    const left = this.bits.filter((o) => !o.treat && o.state !== 'gone' && o.state !== 'eaten' && o !== b).length;
    if (!g || g.eats || !!g.pet !== !!b.treat || (g.fed && (b.treat || left < this.guests.filter((q) => !q.fed && !q.eats).length))) {
      if (g && !g.eats) { g.k.play(g.pet || g.fed ? 'oops' : 'giggle'); if (g.pet && !b.treat) this.sc.idle = 5; } // not theirs: the hand shows the right one
      sfx.back(); b.state = 'back'; this.sc.tween(b, { x: b.hx, y: b.hy, up: 0 }, 0.4, ease.out, () => { b.state = 'idle'; }); return;
    }
    this.feed(b, g);
  }
  feed(b, g) {
    b.state = 'eaten'; b.by = g; g.eats = b; b.from = { x: b.x, y: b.y }; b.near = 0; this.sc.tween(b, { near: 1 }, 0.25); this.sc.tween(g, { bubble: 0 }, 0.25);
    const bite = (n) => {
      sfx.munch(); b.bites = n; b.chew = this.t; const m = g.k.at('mouth'); this.sc.burst(m.x, m.y + 10, 7, { color: b.treat ? '#D9974E' : ['#E2A150', '#FFD562', '#fff'], speed: 260, size: 13 });
      if (g.pet) g.k.play('talk'); if (!b.treat) nibble(b.hold, n);
      if (n < 3) { this.sc.after(0.62, () => bite(n + 1)); return; }
      b.state = 'gone'; g.eats = null; g.fed++; g.love = 0; this.sc.tween(g, { love: 1 }, 1.4, ease.lin); g.k.play('cheer'); sfx.win(); this.sc.burst(m.x, m.y - 40, 16, { kind: 'star', color: [C.yellow, C.pink, '#fff'], speed: 520, lift: 160, size: 17 });
      if (this.all.every((q) => q.fed)) this.sc.done(1.5);
    };
    this.sc.after(0.4, () => bite(1));
  }
  update(dt) {
    const q = Math.min(1, dt * 26); let look = null;
    for (const h of this.h.values()) { h.b.x = lerp(h.b.x, h.x, q); h.b.y = lerp(h.b.y, h.y - (h.b.treat ? 30 : 90), q); look = h.b; }
    for (const g of this.all) {
      const m = g.k.at('mouth'), b = g.eats, near = look && !!look.treat === !!g.pet && !g.fed && dist(look.x, look.y, m.x, m.y) < 330;
      if (b) { const e = ease.out(b.near); b.x = lerp(b.from.x, m.x, e); b.y = lerp(b.from.y, m.y + (b.treat ? 12 : -4), e); }
      if (!g.pet) { const chewing = b && b.bites; g.k.face.mouth = b ? (chewing && Math.sin((this.t - b.chew) * 20) > 0 ? 'smile' : 'open') : near ? 'open' : undefined; g.k.face.eyes = chewing ? 'happy' : undefined; }
      g.k.lookAt(b ? null : look); g.k.update(dt);
    }
  }
  /** What they are waiting for, in a bubble over the head. */
  wish(c, g) {
    if (g.bubble > 0.02) { const m = g.k.at('nose'), side = g.pet ? (g.id === 'dog' ? 1 : -1) : 1, x = m.x + side * (g.pet ? 92 : 112), y = m.y - (g.pet ? 92 : 132) + Math.sin(this.t * 2 + m.x) * 4; at(c, x, y, g.bubble, () => { circ(c, -side * 44, 46, 10, '#fff'); circ(c, 0, 4, 50, 'rgba(45,20,70,.18)'); circ(c, 0, 0, 50, '#fff'); if (g.pet) put(c, treat(g.id), 0, 0, { scale: 0.52, lift: 0 }); else { at(c, 0, -36, 0.21, () => show(c, this.dish.slices[0].icon ??= copy(this.dish.slices[0].hold))); } }); }
    if (g.love > 0 && g.love < 1) { const m = g.k.at('nose'); c.globalAlpha = Math.min(1, (1 - g.love) * 3); put(c, bit('heart'), m.x + 100, m.y - 90 - g.love * 90, { scale: 1.1 * Math.min(1, g.love * 6), alpha: c.globalAlpha }); c.globalAlpha = 1; }
  }
  piece(c, b) {
    if (b.state === 'gone') return;
    if (b.treat) { put(c, treat(b.treat), b.x, b.y, { scale: (1 + b.up * 0.15) * (1 - b.bites * 0.24), lift: 6 + b.up * 18 }); return; }
    if (b.state === 'idle' || (b.state === 'back' && b.up < 0.5)) { at(c, b.x, b.y, this.s, () => show(c, b.lie)); return; }
    at(c, b.x, b.y - (b.bites ? b.bites * 78 * 0.6 : 0), 0.6, () => show(c, b.hold));
  }
  draw(c) {
    for (const g of this.guests) g.k.draw(c, { shadow: false });
    c.save(); c.translate(-100, 0); diningTable(c, W + 200); c.restore();
    const p = this.plate; for (const [y, rx, ry, col] of [[26, 196, 158, 'rgba(45,20,70,.18)'], [12, 196, 158, '#fff'], [12, 170, 134, '#DDEDF4']]) oval(c, p.x, p.y + y, rx, ry, col);
    for (const b of this.bits) if (b.state === 'idle' || b.state === 'back') this.piece(c, b);
    for (const g of this.pets) g.k.draw(c);
    for (const g of this.all) this.wish(c, g);
    for (const b of this.bits) if (b.state === 'held' || b.state === 'eaten') this.piece(c, b);
  }
  hint() {
    if (this.h.size) return null;
    const b = this.bits.find((o) => o.state === 'idle' && this.hungry(o).length); if (!b) return null;
    const g = this.hungry(b)[0], m = g.k.at('mouth'), a = this.mid(b); return [{ x: a.x, y: a.y }, { x: m.x, y: m.y + (b.treat ? 30 : 60) }];
  }
}
const copy = (pic) => picture((c) => show(c, pic), SPAN, 0.4);
/** Takes the nth bite out of a piece, from the point down. */
function nibble(c, n) { c.save(); c.globalCompositeOperation = 'destination-out'; const y = -30 + n * 78; c.fillRect(-SPAN / 2, -SPAN / 2, SPAN, SPAN / 2 + y - 24); for (const x of [-150, -90, -30, 30, 90, 150]) { c.beginPath(); c.arc(x, y - 24 + (x % 60 ? 5 : 0), 34, 0, TAU); c.fill(); } c.restore(); }

// ---------------------------------------------------------------- the world
const wear = (kid) => { kid.hooks.top = chefHat; }; // on the menu, and at the party
export const FOOD_WORLD = {
  id: 'food', host: 'dad', color: '#FFC98A', dark: '#A8552F', room: kitchen,
  wear,
  games: [
    { id: 'pizza', play: Cook, rounds: 1, wear, icon: (c) => put(c, pizzaPic(), 0, 0, { scale: 0.98 }), round: () => ({ dish: new Dish('pizza', 'pizza'), steps: [Roll, Sauce, Cheese, Tops, Bake, Cut, Feed] }) },
    { id: 'cake', play: Cook, rounds: 1, wear, icon: (c) => put(c, cakePic(), 0, 4, { scale: 0.9 }), round: () => ({ dish: new Dish('cake', pick(SHAPE_IDS)), steps: [Gather, Mix, Tin, Bake, Icing, CakeTops, Blow, Cut, Feed] }) },
  ],
};
/** The card on the home screen. */
export function foodSign(c, w) { put(c, pizzaPic(), w * 0.27, 84, { scale: 0.95, rot: 0.2 }); put(c, cakePic(), w * 0.27, -96, { scale: 0.72 }); }
