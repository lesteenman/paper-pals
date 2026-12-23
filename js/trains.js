// Trains, for a two-year-old who is mad about them: big, slow, and every tap does something.
import { W, EDGE, TAU, clamp, lerp, rand, pick, shuffle, ease } from './core.js';
import { C, KEYS, shade, fill, line, circ, box, paper, put, sprite, face } from './art.js';
import { thing, SHAPES } from './props.js';
import { Play, Match, Maze } from './games.js';
import { longtrain } from './mazes.js';
import { sfx, sayNumber } from './audio.js';
import { Tally, foundMark } from './tally.js';
import { Spot, spotIcon } from './spot.js';

// ---- pictures
const YELLOW = '#FFC93C', BLUE = '#2F5FB3';
/** Straight track across the whole screen, with the top of the rail at y. */
export function rails(c, y) {
  for (let x = -EDGE; x < W + EDGE; x += 52) box(c, x, y + 6, 30, 22, 4, '#8C5A3C');
  box(c, -EDGE, y - 2, W + EDGE * 2, 11, 0, '#6E6680');
}
const wheel = (c, x, y, r, t) => { circ(c, x, y, r, C.ink); circ(c, x, y, r * 0.55, '#B9B2C4'); for (let i = 0; i < 2; i++) { const a = t + i * TAU / 4; c.strokeStyle = C.ink; c.lineWidth = r * 0.14; c.beginPath(); c.moveTo(x - Math.cos(a) * r * 0.5, y - Math.sin(a) * r * 0.5); c.lineTo(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5); c.stroke(); } };
/** A big train with a flat roof to stand on, from x to x + w, driving to the right. */
export function roofTrain(c, x, roof, w, ground, t) {
  const h = ground - 34 - roof, r = x + w, b = roof + h;
  const body = `M${x + 22},${roof}L${r - 150},${roof}C${r - 70},${roof + 6} ${r - 14},${roof + h * 0.42} ${r},${b - 46}Q${r + 2},${b} ${r - 36},${b}L${x + 22},${b}Q${x},${b} ${x},${b - 24}L${x},${roof + 24}Q${x},${roof} ${x + 22},${roof}Z`, p = new Path2D(body);
  c.save(); c.translate(0, 9); fill(c, p, 'rgba(45,20,70,.18)'); c.restore();
  fill(c, p, YELLOW); c.save(); c.clip(p);
  c.fillStyle = BLUE; c.fillRect(x, b - h * 0.24, w + 10, h * 0.24); c.fillStyle = '#E3AE22'; c.fillRect(x, roof, w, 16);
  c.restore();
  const n = Math.max(2, Math.floor((w - 270) / 130)), gap = (w - 230) / n, wh = h * 0.3;
  for (let i = 0; i < n; i++) { box(c, x + 30 + i * gap, roof + h * 0.2, gap - 28, wh, 16, '#D8F1FA'); line(c, new Path2D(`M${x + 48 + i * gap},${roof + h * 0.2 + wh - 18}l26,${-wh + 36}`), 'rgba(255,255,255,.75)', 9); }
  fill(c, new Path2D(`M${r - 176},${roof + h * 0.2}L${r - 118},${roof + h * 0.2}Q${r - 62},${roof + h * 0.26} ${r - 42},${roof + h * 0.5}L${r - 176},${roof + h * 0.5}Z`), '#D8F1FA');
  face(c, r - 100, roof + h * 0.62, 0.72 * h / 250, 'happy', t % 3.3 < 0.13);
  for (let i = 0; i < 4; i++) wheel(c, x + 74 + (i % 2) * 74 + (i > 1 ? w - 330 : 0), ground - 26, 28, 0);
}
/** The two parts of the fast train; both face right. */
const fast = (part) => sprite('fast' + part, 200, (c) => {
  const body = part === 'nose' ? 'M-84,-56L14,-56C54,-54 78,-14 86,14Q90,32 70,32L-84,32Z' : 'M-84,-56L84,-56L84,32L-84,32Z', p = new Path2D(body);
  fill(c, p, YELLOW); c.save(); c.clip(p); c.fillStyle = BLUE; c.fillRect(-90, 12, 190, 24); c.restore();
  if (part === 'nose') { fill(c, 'M10,-42Q42,-40 58,-12L10,-12Z', '#D8F1FA'); face(c, 26, 2, 0.4, 'happy'); box(c, -72, -42, 58, 34, 8, '#D8F1FA'); } else for (const x of [-74, -20, 34]) box(c, x, -42, 42, 34, 8, '#D8F1FA');
  for (const x of [-52, 46]) { circ(c, x, 42, 16, C.ink); circ(c, x, 42, 6, '#B9B2C4'); }
});
function hills(c, w) {
  const g = c.createLinearGradient(0, 0, 0, 500); g.addColorStop(0, '#83CDEB'); g.addColorStop(1, '#E3F4EC'); c.fillStyle = g; c.fillRect(0, 0, w, 1000);
  for (const [x, y, s] of [[0.24, 80, 0.26], [0.6, 60, 0.3]]) { c.save(); c.translate(w * x, y); c.scale(s, s); fill(c, SHAPES.cloud, '#fff'); c.restore(); }
  paper(c, `M0,190Q${w * 0.2},90 ${w * 0.42},170T${w * 0.8},140T${w},170L${w},1000L0,1000Z`, '#B5DE93', -8);
  paper(c, `M0,250Q${w * 0.3},190 ${w * 0.6},236T${w},220L${w},1000L0,1000Z`, '#97CF74', -8);
  for (let i = 0; i < 40; i++) { const x = ((i * 0.618) % 1) * w, y = 290 + ((i * 151) % 690); line(c, `M${x | 0},${y}l-7,-14M${x | 0},${y}l7,-14`, '#7FBB5C', 5); }
}

// ------------------------------------------------------------------ Tracks
/** One train on every track. Tap it as it rides by: it toots, gets a star, leaves for good, and its picture fills
 *  its shadow at the top. So the busy tracks and the empty shadows both show how many are left. */
export class Tracks extends Play {
  setup({ rows, speed }) {
    this.n = rows; this.tapped = 0; this.speed = speed;
    this.gap = 780 / rows; this.size = clamp(this.gap / 172, 0.9, 1.35);
    this.rows = Array.from({ length: rows }, (_, i) => ({ y: 200 + this.gap * (i + 0.5), amp: rand(9, 17), f: rand(0.0035, 0.0055), ph: rand(TAU), dir: i % 2 ? -1 : 1 }));
    for (const r of this.rows) {
      r.rail = new Path2D(); r.ties = new Path2D();
      for (const o of [-9, 9]) for (let x = -EDGE - 20; x <= W + EDGE + 20; x += 20) { const y = this.at(r, x).y + 50 * this.size + o; if (x === -EDGE - 20) r.rail.moveTo(x, y); else r.rail.lineTo(x, y); }
      for (let x = -EDGE; x <= W + EDGE; x += 40) { const y = this.at(r, x).y + 50 * this.size; r.ties.moveTo(x, y - 19); r.ties.lineTo(x, y + 19); }
    }
    const cols = shuffle(KEYS), quick = pick([0, 1, 2]); // every train looks different, so each has its own shadow
    this.trains = this.rows.map((r, i) => this.build(r, i, i === quick ? 'fast' : pick(['bears', 'bears', 'gems']), cols[i], i < 2 ? rand(0, 60) : rand(100, 500)));
    this.tally = new Tally(this.trains.map((q) => ({ sp: q.cars[0].sp })));
  }
  at(r, x) { return { y: r.y + Math.sin(x * r.f + r.ph) * r.amp, a: Math.atan(Math.cos(x * r.f + r.ph) * r.amp * r.f) }; }
  /** Train i, `late` units before the edge of the screen. */
  build(r, i, kind, col, late) {
    const n = 2 + (Math.random() < 0.4 ? 1 : 0), s = this.size, others = shuffle(KEYS.filter((k) => k !== col));
    const cars = [{ sp: kind === 'fast' ? fast('nose') : thing('engine', col), w: kind === 'fast' ? 172 : 158, engine: true }];
    for (let i = 0; i < n; i++) cars.push(kind === 'fast' ? { sp: fast('car'), w: 172 } : { sp: thing('wagon', others[i]), w: 134, load: kind === 'bears' ? thing('bear', ['orange', 'pink', 'brown'][i], 0.6) : thing('gem', others[i + 3], 0) });
    let at = 0; for (const q of cars) { q.at = at + q.w / 2; at += q.w; }
    const len = at * s;
    return { i, r, cars, len, x: r.dir > 0 ? -EDGE - late : W + EDGE + late, v: this.speed * rand(0.85, 1.2), hit: false, joy: 0, puff: 0 };
  }
  down(p) {
    let best = null, bd = this.gap * 0.62;
    for (const q of this.trains) {
      const tail = q.x - q.r.dir * q.len, a = Math.min(q.x, tail) - 70, b = Math.max(q.x, tail) + 70, d = Math.abs(p.y - this.at(q.r, p.x).y);
      if (p.x > a && p.x < b && d < bd) { bd = d; best = q; }
    }
    if (!best) { sfx.note((p.x / 130) | 0, 0.12); this.burst(p.x, p.y, 4, { kind: 'star', color: '#fff', speed: 220, size: 13 }); return; }
    if (best.hit) { sfx.tap(); return; } // had that one already: no toot, no party
    sfx.toot(); best.joy = 0; this.tween(best, { joy: 1 }, 1.3, ease.lin, () => { best.joy = 0; });
    const y = this.at(best.r, p.x).y, nose = best.x - best.r.dir * best.cars[0].at * this.size;
    this.tally.find(this, best.i, nose, this.at(best.r, nose).y, this.size);
    best.hit = true; this.tapped++; sfx.note(this.tapped + 2); sayNumber(this.tapped);
    this.tween(best, { v: best.v * 2.6 }, 1.6, ease.in);
    this.burst(p.x, y - 30, 20, { speed: 560, lift: 220 });
    if (this.tapped >= this.n) this.after(1.1, () => this.win());
  }
  update(dt) {
    for (const q of this.trains.slice()) {
      q.x += q.v * q.r.dir * dt; q.puff -= dt;
      if (q.puff < 0) { q.puff = q.joy ? 0.12 : 0.5; const x = q.x - q.r.dir * 52 * this.size; if (q.cars[0].w < 170 && x > 0 && x < W) this.burst(x, this.at(q.r, x).y - 78 * this.size, 1, { kind: 'puff', color: '#fff', speed: 60, g: -160, size: 15 * this.size }); }
      const tail = q.x - q.r.dir * q.len;
      if (q.r.dir > 0 ? tail > W + EDGE : tail < -EDGE) { if (q.hit) this.trains.splice(this.trains.indexOf(q), 1); else q.x = q.r.dir > 0 ? -EDGE - rand(20, 160) : W + EDGE + rand(20, 160); }
    }
  }
  draw(c) {
    const s = this.size;
    for (const r of this.rows) {
      line(c, r.ties, '#A5683F', 14); line(c, r.rail, '#6E6680', 7);
      for (const q of this.trains) if (q.r === r) q.cars.forEach((k, i) => {
        const x = q.x - r.dir * k.at * s; if (x < -EDGE - 120 * s || x > W + EDGE + 120 * s) return;
        const p = this.at(r, x), up = q.joy ? Math.abs(Math.sin(q.joy * Math.PI * 3 - i * 0.5)) * (1 - q.joy) : 0;
        c.save(); c.translate(x, p.y - (k.engine ? up * 12 : up * 5)); c.rotate(p.a); c.scale(r.dir * s, s);
        if (k.load) put(c, k.load, 0, -44 - up * 58, { scale: 0.86, lift: 0, rot: up * 0.25 });
        put(c, k.sp, 0, 0, { lift: 5 });
        c.restore();
      });
    }
    for (const q of this.trains) if (q.hit) { const x = q.x - q.r.dir * q.cars[0].at * s; foundMark(c, x, this.at(q.r, x).y - 66 * s, this.t + q.i, 0.85 * s); }
    this.tally.draw(c);
  }
  hint() {
    if (this.tapped >= this.n) return null;
    const q = this.trains.map((o) => ({ o, x: o.x - (o.r.dir * o.len) / 2 })).find(({ o, x }) => !o.hit && x > 180 && x < W - 180);
    return q ? [{ x: q.x, y: this.at(q.o.r, q.x).y }] : null;
  }
}

// ---- everyone on board: bears to the wagon of their own colour, and then the train leaves
function boardRound(lv, sc) {
  const n = [2, 3, 3][lv], per = [1, 1, 2][lv], cs = shuffle(KEYS).slice(0, n), x0 = 290, x1 = W - 235, step = (x1 - x0) / n, eng = pick(KEYS.filter((k) => !cs.includes(k)));
  const all = []; for (let i = 0; i < per; i++) all.push(...shuffle(cs));
  const gap = (W - 300) / all.length;
  const move = () => ({ x: sc.ride, y: sc.ride ? Math.sin(sc.t * 24) * 2 : 0 });
  return {
    ride: 0, tray: true, kid: sc.app.kid({ x: 120, y: 965, scale: 0.6, host: true }),
    under(c) {
      rails(c, 938); const m = move();
      box(c, x0 + 40 + m.x, 896, W - 130 - x0 - 40, 14, 7, C.ink); // what holds the wagons together
      put(c, thing('engine', eng), W - 125 + m.x, 846 + m.y, { scale: 1.45 });
    },
    targets: cs.map((k, i) => ({
      key: k, x: x0 + step * (i + 0.5), y: 850, r: 140, drop: [0, -70],
      draw(c, t) {
        const m = move(), h = Math.sin(t.hop * Math.PI), x = t.x + m.x + Math.sin(t.shake * TAU * 3) * 12, y = t.y + m.y + (1 - t.born) * 200;
        const inside = sc.items.filter((o) => o.into === t && o.state === 'done').length;
        for (let j = 0; j < inside; j++) put(c, thing('bear', k, 0.62), x + (per > 1 ? (j ? 42 : -42) : 0), y - 78 - h * 34, { scale: 1.25, lift: 0 });
        put(c, thing('wagon', k), x, y - h * 8, { scale: Math.min(1.6, (step - 8) / 124) });
      },
    })),
    items: all.map((k, i) => ({ key: k, x: 150 + gap * (i + 0.5), y: 290, sprite: thing('bear', k), scale: per > 1 ? 0.92 : 1.1 })),
    onDone() { sfx.toot(); sc.after(0.4, () => { sfx.toot(); sc.tween(sc, { ride: W + 300 }, 1.7, ease.in); }); },
  };
}

// ---- the world
/** `drive` is the winding track from worlds.js, which has its own helpers there. */
export const trainsWorld = (drive) => ({
  id: 'trains', host: 'little', color: '#8FCDE8', dark: '#2B5FA8', room: hills,
  games: [
    { id: 'tracks', play: Tracks, icon: (c) => { for (const y of [-34, 62]) { line(c, `M-120,${y}L120,${y}`, '#6E6680', 9); for (let x = -100; x < 120; x += 34) line(c, `M${x},${y - 8}L${x},${y + 10}`, '#A5683F', 9); } put(c, thing('engine', 'red'), -22, -72, { scale: 0.66 }); put(c, fast('nose'), 20, 24, { scale: 0.68, sx: -1 }); },
      round: (lv) => ({ rows: [4, 5, 6][lv], speed: [130, 150, 165][lv] }) },
    { id: 'spot', play: Spot, icon: spotIcon, round: (lv) => ({ n: [4, 5, 6][lv], trains: [1, 2, 2][lv], speed: [190, 215, 240][lv] }) },
    drive,
    { id: 'board', play: Match, icon: (c) => { put(c, thing('bear', 'green', 0.62), 0, -26, { scale: 1.25 }); put(c, thing('wagon', 'green'), 0, 40, { scale: 1.35 }); }, round: boardRound },
    { id: 'railmaze', play: Maze, icon: (c) => { line(c, 'M-110,54L30,54L30,-110', '#A5683F', 50); line(c, 'M-110,54L30,54L30,-110', '#D9C7A6', 34); put(c, thing('station'), 34, -30, { scale: 0.7 }); put(c, thing('engine', 'blue'), -46, 40, { scale: 0.62 }); },
      round: (lv) => { const col = pick(KEYS); return { cols: [4, 5, 6][lv], rows: [2, 3, 4][lv], skin: { floor: '#D9C7A6', edge: '#8C5A3C', dash: '#6E6680' }, goal: thing('station'), hero: (c, dir) => put(c, thing('engine', col), 0, 0, { scale: 1.05, sx: dir }) }; }, bg: '#8CCB6A' },
    longtrain,
  ],
});
