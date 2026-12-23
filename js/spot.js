// Out for a drive: animals, trains and other things pass by outside the car window. Tap them all.
import { W, H, EDGE, TAU, rand, pick, shuffle, dist, ease } from './core.js';
import { C, KEYS, shade, fill, line, circ, oval, box, put, sprite, paper, Backdrop } from './art.js';
import { thing, SHAPES } from './props.js';
import { Play } from './games.js';
import { Tally, foundMark } from './tally.js';
import { sfx, sayNumber } from './audio.js';

const eye = (c, x, y, r = 7) => { circ(c, x, y, r, C.ink); circ(c, x + 2, y - 3, r * 0.35, '#fff'); };
const smile = (c, x, y, w = 12) => line(c, new Path2D(`M${x - w},${y}Q${x},${y + w} ${x + w},${y}`), C.ink, 5);
const cheek = (c, x, y) => oval(c, x, y, 10, 7, 'rgba(240,80,110,.4)');
const legs = (c, xs, y, h, w, col, hoof) => { for (const x of xs) { box(c, x - w / 2, y, w, h, 6, col); if (hoof) box(c, x - w / 2, y + h - 12, w, 14, 5, hoof); } };

// Everything stands on about y = 80 and looks left, the way it seems to go.
const ART = {
  cow(c) {
    line(c, 'M82,-26Q112,-10 104,34', '#FFF9EF', 9); circ(c, 104, 38, 9, C.ink);
    legs(c, [-38, -12, 44, 70], 30, 50, 19, '#F1E7DA', C.ink); oval(c, 34, 42, 24, 16, C.pink);
    box(c, -58, -46, 146, 92, 40, '#FFF9EF');
    fill(c, 'M6,-46Q-8,-6 22,2Q52,2 44,-46ZM58,46Q48,14 74,8Q88,8 88,20Q86,44 64,46ZM-34,46Q-32,24 -12,26Q4,34 -2,46Z', C.ink);
    for (const s of [-1, 1]) { oval(c, -66 + s * 46, -52, 19, 11, C.ink, s * 0.4); line(c, `M${-66 + s * 24},-78Q${-66 + s * 40},-84 ${-66 + s * 38},-102`, '#E3C08A', 11); }
    box(c, -102, -82, 72, 88, 32, '#FFF9EF'); fill(c, 'M-66,-82Q-34,-82 -30,-46Q-46,-34 -58,-50Z', C.ink);
    oval(c, -66, -8, 42, 25, '#F7B8C4'); oval(c, -80, -10, 5, 7, '#B8566E'); oval(c, -52, -10, 5, 7, '#B8566E');
    eye(c, -84, -44); circ(c, -48, -46, 11, '#fff'); eye(c, -48, -46); smile(c, -66, 2, 10);
  },
  sheep(c) {
    legs(c, [-26, -4, 40, 62], 34, 46, 14, C.ink);
    for (const [x, y, r] of [[-32, -14, 36], [0, -38, 38], [42, -36, 38], [72, -6, 34], [48, 24, 34], [8, 26, 36], [-22, 18, 32], [20, -4, 44]]) circ(c, x, y, r, '#FFFDF6');
    line(c, 'M2,-20q10,-14 20,0M36,2q10,-14 20,0M10,24q10,-14 20,0', '#E3DCD0', 6);
    for (const s of [-1, 1]) oval(c, -58 + s * 38, -28, 18, 10, '#4A3B52', s * 0.5);
    box(c, -88, -58, 60, 78, 28, '#4A3B52'); for (const [x, y] of [[-78, -58], [-58, -66], [-38, -58]]) circ(c, x, y, 18, '#FFFDF6');
    for (const x of [-71, -46]) { circ(c, x, -24, 11, '#fff'); eye(c, x, -24, 6); } line(c, 'M-68,2Q-58,10 -48,2', '#F7B8C4', 5);
  },
  pig(c) {
    line(c, 'M84,-8c18,-14 22,6 8,6c-8,-2 4,-18 20,-10', '#E888A4', 8);
    legs(c, [-32, -8, 38, 62], 36, 42, 20, '#EE9DB4', '#C96C88'); oval(c, 18, 4, 74, 50, '#F7B3C5');
    fill(c, 'M-86,-58L-78,-92L-52,-68ZM-26,-66L-8,-90L-6,-54Z', '#E888A4'); circ(c, -46, -28, 46, '#F7B3C5');
    oval(c, -54, -14, 24, 17, '#E888A4'); oval(c, -62, -14, 4.5, 7, '#A84C68'); oval(c, -46, -14, 4.5, 7, '#A84C68');
    eye(c, -70, -42); eye(c, -34, -42); cheek(c, -18, -18); smile(c, -54, 6, 9);
  },
  duck(c) {
    line(c, 'M6,56L6,78L-10,78M34,56L34,78L18,78', C.orange, 10);
    fill(c, 'M-44,4C-30,-10 40,-8 58,-14Q92,-44 90,-20C92,30 62,62 18,62C-24,62 -50,40 -44,4Z', C.yellow); circ(c, -30, -34, 40, C.yellow);
    fill(c, 'M-60,-40Q-102,-36 -104,-24Q-80,-10 -58,-18Z', C.orange); fill(c, 'M6,8Q50,0 64,12Q54,44 24,40Q6,32 6,8Z', '#F0AE22'); eye(c, -40, -42, 8); cheek(c, -20, -20);
  },
  horse(c) {
    fill(c, 'M72,-26Q116,-22 106,52Q84,40 80,0Z', '#5B3A2A'); legs(c, [-30, -8, 44, 68], 18, 62, 17, '#B9743F', C.ink);
    box(c, -46, -36, 130, 72, 34, '#C9824A'); fill(c, 'M-46,10L-62,-74L-20,-88L16,-24Z', '#C9824A'); fill(c, 'M-34,-104Q0,-96 12,-34L-10,-34Q-14,-78 -44,-92Z', '#5B3A2A');
    fill(c, 'M-44,-86L-36,-116L-20,-90Z', '#C9824A'); fill(c, 'M-26,-92Q-50,-108 -72,-82L-110,-44Q-116,-20 -92,-22L-40,-40Z', '#C9824A'); fill(c, 'M-98,-58L-110,-44Q-116,-20 -92,-22L-80,-26Z', '#F0D3B0');
    eye(c, -58, -70); circ(c, -100, -40, 4, '#7A4A2A'); line(c, 'M-98,-30L-84,-34', '#7A4A2A', 5);
  },
  tractor(c) {
    box(c, -88, -26, 110, 58, 12, C.red); box(c, 8, -94, 72, 14, 7, shade(C.red, -0.3)); fill(c, 'M16,-82L74,-82L78,24L16,24Z', C.red); box(c, 24, -72, 42, 46, 6, '#D8F1FA'); box(c, -62, -74, 13, 50, 5, C.ink);
    circ(c, 52, 32, 48, C.ink); circ(c, 52, 32, 25, C.yellow); circ(c, 52, 32, 8, C.ink); circ(c, -60, 48, 32, C.ink); circ(c, -60, 48, 16, C.yellow);
    eye(c, -72, -8); eye(c, -40, -8); smile(c, -56, 4, 9);
  },
  car(c) {
    fill(c, 'M-98,36C-104,-2 -86,-14 -62,-18C-46,-60 -30,-66 8,-66C46,-66 58,-52 72,-18C98,-12 102,4 98,36Q96,46 82,46L-82,46Q-96,46 -98,36Z', C.blue);
    fill(c, 'M-44,-20C-36,-46 -26,-50 -4,-50L-4,-20ZM10,-50C36,-50 42,-42 52,-20L10,-20Z', '#D8F1FA'); for (const x of [-54, 56]) { circ(c, x, 50, 28, C.ink); circ(c, x, 50, 12, '#E7E0EE'); }
    eye(c, -80, 2, 6); smile(c, -76, 16, 8);
  },
  mill(c) {
    fill(c, 'M-34,-40L34,-40L52,80L-52,80Z', '#B9583C'); fill(c, 'M-40,-38Q0,-84 40,-38Z', '#5B3A2A'); box(c, -15, 40, 30, 40, 14, '#5B3A2A'); box(c, -10, -8, 20, 24, 5, '#FFF3C4'); box(c, -58, 18, 116, 9, 4, '#FFF9EF');
    c.save(); c.translate(0, -38); c.rotate(0.62); for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); line(c, 'M0,0L0,-84', '#8C5A3C', 7); box(c, 3, -86, 24, 62, 3, '#FFF9EF'); line(c, 'M4,-66L26,-66M4,-46L26,-46', '#D9C7A6', 4); } circ(c, 0, 0, 8, C.ink); c.restore();
  },
  airballoon(c) {
    line(c, 'M-20,30L-14,62M20,30L14,62', '#8C5A3C', 5); box(c, -20, 58, 40, 28, 7, '#B0733A');
    fill(c, 'M0,-92C56,-92 78,-54 74,-22C70,12 34,30 20,42L-20,42C-34,30 -70,12 -74,-22C-78,-54 -56,-92 0,-92Z', C.orange); fill(c, 'M0,-92C28,-80 32,20 10,42L-10,42C-32,20 -28,-80 0,-92Z', C.yellow);
    eye(c, -18, -24); eye(c, 18, -24); smile(c, 0, -8, 10);
  },
};
const art = (n) => sprite('spot|' + n, 250, ART[n], { edge: 8 });
/** Where things pass: far or near, how large, and how fast compared with the road. */
const LANES = { sky: { y: 275, s: 1.1, v: 0.55 }, far: { y: 440, s: 1.3, v: 0.72 }, near: { y: 690, s: 1.5, v: 1 } };
const LANE = { train: 'far', mill: 'far', airballoon: 'sky' };
const SOUND = { cow: 'moo', sheep: 'baa', pig: 'oink', duck: 'quack', horse: 'neigh', tractor: 'putt', car: 'honk', train: 'toot', mill: 'sparkle', airballoon: 'giggle' };
const RAIL = 532; // the top of the rails, under the far lane

/** What is too far away to move: sky, clouds and hills. */
function meadow(c, w) {
  const g = c.createLinearGradient(0, 100, 0, 420); g.addColorStop(0, '#83CDEB'); g.addColorStop(1, '#E3F4EC'); c.fillStyle = g; c.fillRect(0, 0, w, H);
  for (const [x, y, s] of [[0.2, 230, 0.3], [0.55, 200, 0.24], [0.86, 250, 0.28]]) { c.save(); c.translate(w * x, y); c.scale(s, s); fill(c, SHAPES.cloud, '#fff'); c.restore(); }
  paper(c, `M0,370Q${w * 0.2},290 ${w * 0.42},355T${w * 0.8},335T${w},360L${w},1000L0,1000Z`, '#B5DE93', -8);
  paper(c, `M0,410Q${w * 0.3},370 ${w * 0.6},400T${w},390L${w},1000L0,1000Z`, '#97CF74', -8);
}
/** One thing after another passes the window. Every one of them has its shadow at the top. */
export class Spot extends Play {
  setup({ n, trains, speed }) {
    this.back = this.far ??= new Backdrop(meadow);
    this.speed = speed; this.road = 0; this.things = []; this.found = 0; this.hit = null;
    const cols = shuffle(KEYS), all = shuffle(['cow', 'sheep', 'pig', 'duck', 'horse', 'tractor', 'car']), far = shuffle(['mill', 'airballoon']);
    const names = [...Array(trains).fill('train'), ...far.slice(0, n > 4 ? 2 : 1)]; while (names.length < n) names.push(all.pop());
    this.wanted = shuffle(names).map((name, i) => ({ name, col: cols[i], lane: LANE[name] ?? 'near', i, found: false, out: false }));
    for (const w of this.wanted) w.sp = w.name === 'train' ? thing('engine', w.col) : art(w.name);
    this.tally = new Tally(this.wanted.map((w) => ({ sp: w.sp, scale: w.name === 'train' ? 1.05 : 0.82 })));
    this.wait = { sky: 1.4, far: 0.5, near: 0.1 };
    this.dog = this.app.pet({ who: 'dog', x: 128, y: 1052, scale: 0.72 });
    this.bushes = Array.from({ length: 9 }, (_, i) => ({ x: i * 260 + rand(-60, 60), s: rand(0.7, 1.2), k: i % 3 }));
  }
  /** The next thing nobody has tapped yet drives into view. Missed ones simply come by again. */
  spawn(lane) {
    const w = this.wanted.find((q) => q.lane === lane && !q.found && !q.out); if (!w) return false;
    const L = LANES[lane], len = w.name === 'train' ? 158 + 2 * 134 : 200;
    // The train looks to the left as well, and overtakes nobody: it comes from the right like everything else.
    w.out = true; this.wanted.push(...this.wanted.splice(this.wanted.indexOf(w), 1));
    this.things.push({ w, len: len * L.s, x: W + EDGE + 130, y: L.y, s: L.s, v: L.v * (w.name === 'train' ? 1.25 : 1), joy: 0, seed: rand(9), cars: w.name === 'train' ? shuffle(KEYS.filter((k) => k !== w.col)).slice(0, 2) : null });
    this.wait[lane] = (len * L.s + rand(90, 260)) / (this.speed * L.v);
    return true;
  }
  /** The middle of a thing. A train's x is that of its engine. */
  mid(o) { return { x: o.x + (o.cars ? (o.len - 158 * o.s) / 2 : 0), y: o.y }; }
  down(p) {
    let best = null, bd = 1e9;
    for (const o of this.things) { const m = this.mid(o), dx = Math.max(0, Math.abs(p.x - m.x) - (o.cars ? o.len / 2 - 60 : 0)), d = Math.hypot(dx, p.y - m.y); if (d < 100 * o.s + 25 && d < bd) { bd = d; best = o; } }
    if (!best) { if (this.dog.hit(p.x, p.y)) { this.dog.play('giggle'); sfx.giggle(); } else sfx.note((p.x / 130) | 0, 0.12); return; }
    sfx[SOUND[best.w.name]](); best.joy = 0; this.tween(best, { joy: 1 }, 1.1, ease.lin, () => { best.joy = 0; });
    if (best.w.found) return;
    best.w.found = true; this.found++; sfx.note(this.found + 2); sayNumber(this.found);
    this.burst(best.x, best.y - 30, 20, { speed: 560, lift: 220 });
    this.tally.find(this, best.w.i, best.x, best.y, best.s); if (!this.dog.action) this.dog.play('nod');
    if (this.found >= this.wanted.length) this.after(1.1, () => this.win());
  }
  update(dt) {
    this.road += this.speed * dt;
    for (const lane in this.wait) { this.wait[lane] -= dt; if (this.wait[lane] <= 0) this.spawn(lane); }
    for (const o of this.things.slice()) { o.x -= this.speed * o.v * dt; if (o.x + o.len < -EDGE - 40) { o.w.out = false; this.things.splice(this.things.indexOf(o), 1); } }
    const see = this.things.filter((o) => o.x > 0 && o.x < W).pop();
    this.dog.lookAt(see ?? null); this.dog.update(dt);
  }
  thing(c, o) {
    const up = o.joy ? Math.abs(Math.sin(o.joy * Math.PI * 3)) * (1 - o.joy) : 0, bob = Math.sin(this.t * 5 + o.seed) * (o.w.lane === 'sky' ? 9 : 2), s = o.s, y = o.y + bob - up * 60;
    if (o.cars) {
      o.cars.forEach((k, i) => { const x = o.x + (146 + i * 134) * s; put(c, thing('bear', ['orange', 'pink'][i], 0.6), x, o.y - (44 + up * 50) * s, { scale: 0.86 * s, lift: 0 }); put(c, thing('wagon', k), x, o.y, { scale: s, lift: 5 }); });
      put(c, o.w.sp, o.x, o.y - up * 14, { scale: s, sx: -1, lift: 5 });
    } else put(c, o.w.sp, o.x, y, { scale: s, rot: up * 0.12 * Math.sin(o.joy * 20), lift: 8 });
    if (o.w.found) foundMark(c, o.x, y - 118 * s, this.t + o.seed, 1.1);
  }
  draw(c) {
    const wrap = W + EDGE * 2 + 320, off = (v, gap) => -((this.road * v) % gap);
    const lane = (n) => { for (const o of this.things) if (o.w.lane === n) this.thing(c, o); };
    lane('sky');
    for (let x = off(0.5, 240) - EDGE - 60; x < W + EDGE + 120; x += 240) { box(c, x - 7, 330, 14, 100, 4, '#8C5A3C'); circ(c, x, 340, 38, '#6FB35C'); circ(c, x - 12, 328, 16, '#84C46F'); }
    for (let x = off(0.72, 50) - EDGE - 50; x < W + EDGE; x += 50) box(c, x, RAIL + 4, 30, 18, 4, '#8C5A3C');
    box(c, -EDGE, RAIL - 4, W + EDGE * 2, 10, 0, '#6E6680');
    lane('far');
    for (const b of this.bushes) { const x = ((((b.x - this.road * 0.86) % wrap) + wrap) % wrap) - EDGE - 160; for (let i = -1; i < 2; i++) circ(c, x + i * 34 * b.s, 610 - (i ? 0 : 16) * b.s, 32 * b.s, ['#6FAE4B', '#7DBB57', '#64A344'][b.k]); }
    lane('near');
    // the road, and then the inside of the car around the window
    box(c, -EDGE, 822, W + EDGE * 2, 80, 0, '#6B647D'); for (let x = off(1.3, 150) - EDGE - 150; x < W + EDGE; x += 150) box(c, x, 850, 80, 12, 4, '#FFF9EF');
    const p = new Path2D(); p.rect(-EDGE, 0, W + EDGE * 2, H); p.roundRect(-34, 138, W + 68, 742, 70);
    c.save(); c.translate(0, 10); c.fillStyle = 'rgba(45,20,70,.2)'; const q = new Path2D(); q.rect(-EDGE, 0, W + EDGE * 2, H); q.roundRect(-34, 138, W + 68, 742, 70); c.fill(q, 'evenodd'); c.restore();
    c.fillStyle = '#E8604C'; c.fill(p, 'evenodd');
    const edge = new Path2D(); edge.roundRect(-34, 138, W + 68, 742, 70); line(c, edge, '#3A2A4A', 14);
    box(c, W * 0.42, 922, 210, 34, 17, '#C9483A'); circ(c, W * 0.74, 938, 30, '#C9483A'); c.save(); c.translate(W * 0.74, 938); c.rotate(-0.7); box(c, -11, -11, 92, 22, 11, '#FFF3DE'); circ(c, 78, 0, 17, C.yellow); c.restore();
    this.dog.draw(c, { shadow: false });
    this.tally.draw(c);
  }
  hint() {
    const o = this.things.filter((q) => !q.w.found && this.mid(q).x > 150 && this.mid(q).x < W - 60).sort((a, b) => a.x - b.x)[0];
    return o ? [this.mid(o)] : null;
  }
}
export function spotIcon(c) {
  box(c, -120, -120, 240, 240, 0, '#A9DDF0'); box(c, -120, 26, 240, 60, 0, '#8CCB6A'); put(c, art('cow'), 4, -2, { scale: 0.78 });
  const p = new Path2D(); p.rect(-130, -130, 260, 260); p.roundRect(-94, -84, 188, 152, 34); c.fillStyle = '#E8604C'; c.fill(p, 'evenodd'); const e = new Path2D(); e.roundRect(-94, -84, 188, 152, 34); line(c, e, C.ink, 8);
}
