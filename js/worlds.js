// The five worlds and their games. A new reskin is one more entry in a `games` list:
// pick a class from games.js, say what the things look like, and give it an icon.
import { W, H, TAU, Track, lerp, rand, pick, shuffle, scramble, clamp } from './core.js';
import { C, KEYS, shade, fill, line, circ, oval, box, paper, put, silhouette, starPath, face } from './art.js';
import { thing, shapeSticker, SHAPES, SHAPE_COLOR, dress } from './props.js';
import { Match, Follow, Maze, Rub, Pop, dots } from './games.js';
import { sfx } from './audio.js';
import { Care, shaveRound, teethRound, mumHairRound, kidsHairRound, ICONS } from './routine.js';
import { bathroom } from './bathroom.js';

// ---- layout helpers
const spread = (n, from, to) => Array.from({ length: n }, (_, i) => from + ((i + 0.5) * (to - from)) / n);
const colors = (n) => shuffle(KEYS).slice(0, n);
/** The world's own kid, watching from the corner. */
const stand = (app, o = {}) => app.kid({ x: 140, y: 965, scale: 0.7, host: true, ...o });
/** Someone close up: `size` is the scale of the head's own space, whoever it is. Tools and paint use the same scale. */
const closeUp = (app, size, noseY, o = {}) => { const k = app.kid({ x: W / 2, y: 0, head: size, still: true, ...o }); k.y = noseY - k.at('nose').y; k.update(0); k.size = size; return k; };
/** Draw in stage coordinates, but glued to the head. Call while the person is at rest. */
const glue = (kid, fn) => {
  const n = kid.at('nose'), [ax, ay] = kid.def.anchors.nose.at, s = kid.size;
  return (c) => { c.save(); c.translate(ax, ay); c.scale(1 / s, 1 / s); c.translate(-n.x, -n.y); fn(c); c.restore(); };
};
/** From the nose, in the head's own units, to the stage. */
const rel = (kid) => { const n = kid.at('nose'), s = kid.size; return (x, y) => ({ x: n.x + x * s, y: n.y + y * s }); };

// ---- recipes shared by several worlds
const countGame = (target, item, tScale = 1) => (lv, sc) => {
  const nums = [[1, 2], [1, 2, 3], [2, 3, 4]][lv], tx = spread(nums.length, 330, W - 40), ix = spread(nums.length, 170, W - 170), tc = colors(nums.length), ic = pick(KEYS);
  return {
    tray: true, kid: stand(sc.app),
    targets: nums.map((n, i) => ({ key: n, x: tx[i], y: 800, sprite: thing(target, tc[i], n), drop: [0, -70], scale: tScale })),
    items: scramble(nums).map((n, i) => ({ key: n, n, x: ix[i], y: 290, sprite: thing(Array.isArray(item) ? item[lv] : item, ic), scale: 1 })),
  };
};
const colorGame = (target, items, tScale = 1) => (lv, sc) => {
  const cs = colors([2, 3, 3][lv]), per = [2, 1, 2][lv], tx = spread(cs.length, 330, W - 40), all = [];
  for (let k = 0; k < per; k++) for (const c of scramble(cs)) all.push(c);
  const ix = spread(all.length, 150, W - 150);
  return {
    tray: true, kid: stand(sc.app),
    targets: cs.map((c, i) => ({ key: c, x: tx[i], y: 800, sprite: thing(target, c), drop: [0, -70], scale: tScale })),
    items: all.map((c, i) => ({ key: c, x: ix[i], y: 270 + (i % 2) * 70, sprite: thing(items[i % items.length], c), scale: 1.05 })),
  };
};
const shadowGame = (names, art, scale) => (lv, sc) => {
  const ns = shuffle(names).slice(0, lv + 2), tx = spread(ns.length, 330, W - 40), ix = spread(ns.length, 150, W - 150);
  return {
    tray: true, kid: stand(sc.app),
    targets: ns.map((n, i) => ({ key: n, x: tx[i], y: 760, stick: scale, r: 130, draw: (c, t) => silhouette(c, art(n), t.x, t.y, { scale: scale * t.born * (1 + Math.sin(sc.t * 3 + i) * 0.02), alpha: 0.55 }) })),
    items: scramble(ns).map((n, i) => ({ key: n, x: ix[i], y: 290, sprite: art(n), scale: scale * 0.9 })),
  };
};
const sizes = [['s', 0.62], ['m', 0.95], ['l', 1.32]];
const hatSizes = [['s', 0.56], ['m', 0.8], ['l', 1.1]]; // smaller: a tall parent and a hat have to fit under the row of hats

/** Cut along the line; what's cut out comes alive. Also used for drawing with a wand. */
const shapeGame = (names, magic) => (lv, sc) => {
  const name = pick(names[lv]), x = W / 2 + 60, y = 535, s = 1.36, col = SHAPE_COLOR[name], track = Track.svg(SHAPES[name], x, y, s), print = new Path2D(SHAPES[name]);
  return {
    fell: 0, live: 0, kid: stand(sc.app, { x: 95, scale: 0.56 }), strokes: [{ track }], step: magic ? 60 : 85, snd: magic ? 'note' : 'snip', pause: 2.6,
    tilt: rand(-0.05, 0.05),
    under(c) {
      if (magic) return;
      c.save(); c.translate(x, y + sc.fell * 1000); c.rotate(sc.tilt + sc.fell * 0.7);
      box(c, -420, -395, 840, 810, 14, 'rgba(45,20,70,.2)'); box(c, -420, -407, 840, 810, 14, '#FFFDF6');
      c.rotate(-sc.tilt); c.scale(s, s);
      if (sc.live) fill(c, print, 'rgba(45,20,70,.35)');
      else { c.globalAlpha = 0.55; fill(c, print, col); dress(c, name, col); c.globalAlpha = 1; }
      c.restore();
    },
    path(c, st) {
      if (sc.live) return;
      if (magic) {
        c.beginPath(); track.trace(c, 0, st.s); c.lineCap = c.lineJoin = 'round';
        c.strokeStyle = 'rgba(255,230,130,.28)'; c.lineWidth = 44; c.stroke(); c.strokeStyle = '#FFE680'; c.lineWidth = 18; c.stroke();
        dots(c, st, 'rgba(255,255,255,.85)', 9, 46);
      } else {
        c.beginPath(); track.trace(c, st.s); c.setLineDash([26, 24]); c.lineCap = 'butt'; c.strokeStyle = C.ink; c.lineWidth = 8; c.stroke(); c.setLineDash([]);
        c.beginPath(); track.trace(c, 0, st.s); c.strokeStyle = shade(C.ink, 0.1); c.lineWidth = 12; c.stroke();
      }
    },
    over2(c) {
      if (!sc.live) return;
      const b = Math.sin(sc.t * 5) * 0.05, blink = sc.t % 2.2 < 0.13;
      put(c, shapeSticker(name, blink), x, y - Math.abs(Math.sin(sc.t * 4)) * 34 * sc.live, { scale: s * (0.92 + 0.1 * sc.live), rot: b, sx: 1 + b * 0.5, sy: 1 - b * 0.5, lift: 8 + 34 * sc.live });
    },
    tool: magic ? (c) => put(c, thing('wand'), 6, 6, { scale: 1.15, lift: 0 }) : (c, h) => { c.rotate(h.a); put(c, thing('scissors', C.red, sc.speed > 30 && (sc.t * 9) % 1 < 0.5 ? 0.12 : 0.4), 0, 0, { scale: 1.15 }); },
    onStep(h) { if (magic) sc.burst(h.x, h.y, 3, { kind: 'star', color: ['#FFE680', '#fff'], speed: 200, size: 15 }); else sc.burst(h.x, h.y, 2, { color: '#fff', speed: 200, size: 14 }); },
    finish() { sc.live = 0.01; sc.tween(sc, { live: 1 }, 0.5); if (!magic) sc.tween(sc, { fell: 1 }, 0.9, (t) => t * t); sfx.boing(); return 0.7; },
  };
};

const winding = (lv, x0, x1, y0, y1) => {
  const n = 4 + lv, up = Math.random() < 0.5, pts = [];
  for (let i = 0; i <= n; i++) pts.push({ x: lerp(x0, x1, i / n), y: i === 0 || i === n ? (y0 + y1) / 2 + rand(-60, 60) : (i % 2 === (up ? 1 : 0) ? y0 : y1) + rand(-50, 50) });
  return Track.through(pts);
};

// ---- hair that isn't the character's own
const CAP = 'M-140,-420C-172,-560 -132,-650 0,-650C132,-650 172,-560 140,-420C128,-470 112,-540 30,-590C-20,-540 -110,-520 -140,-420Z';
const bald = (kid) => { kid.hide.add('hairBack'); kid.hide.add('hairFront'); };
const cap = (kid) => (c) => { const h = kid.palette.hair; fill(c, CAP, h); line(c, 'M-100,-588C-74,-618 -40,-630 0,-632', shade(h, 0.25), 9); };

function combRound(lv, sc) {
  const kid = closeUp(sc.app, 1.5, 430, lv ? { next: true } : {}), at = rel(kid), hair = kid.palette.hair;
  bald(kid);
  const lock = (sd, o) => ({ track: Track.through([at(sd * (118 + o * 30), -120), at(sd * (150 + o * 62), -20), at(sd * (158 + o * 74), 130), at(sd * (150 + o * 70), 300)]), sd, o });
  const strokes = [lock(-1, 1), lock(-1, 0), lock(1, 0), lock(1, 1)];
  const strands = (c, st) => {
    for (let j = 0; j < 6; j++) {
      c.beginPath();
      for (let s = 0; s <= st.track.total; s += 12) {
        const p = st.track.at(s), rough = clamp((s - st.s) / 50, 0, 1), taper = 1 - 0.35 * (s / st.track.total);
        const x = p.x + (j - 2.5) * 17 * taper + rough * (Math.sin(s * 0.075 + j * 2.1) * 20 + Math.sin(s * 0.16 + j) * 9), y = p.y + rough * Math.cos(s * 0.09 + j * 1.7) * 9;
        if (s) c.lineTo(x, y); else c.moveTo(x, y);
      }
      c.lineCap = c.lineJoin = 'round'; c.lineWidth = 19; c.strokeStyle = shade(hair, [-0.12, 0.06, -0.04, 0.14, -0.08, 0.02][j]); c.stroke();
    }
  };
  kid.hooks.behind = (c) => { fill(c, 'M-138,-520C-150,-660 150,-660 138,-520L150,-400L-150,-400Z', shade(hair, -0.18)); };
  kid.hooks.top = (c) => { glue2(c); cap(kid)(c); };
  const glue2 = glue(kid, (c) => { for (const st of strokes) strands(c, st); });
  return { kid, strokes, snd: 'brush', step: 55, reach: 200, path: (c, st, i) => { if (i === sc.cur) dots(c, st, 'rgba(255,255,255,.8)', 7, 44); }, tool: (c) => put(c, thing('comb', C.pink), 0, 0, { scale: 1.15, lift: 12 }), onStep: () => {}, each: () => kid.play('nod') };
}

function cutRound(lv, sc) {
  const kid = closeUp(sc.app, 1.5, 430, lv ? { next: true } : {}), at = rel(kid), hair = kid.palette.hair, S = kid.size;
  bald(kid);
  const strands = [], add = (g, x, y0, y1, cy) => { const a = at(x, y0); strands.push({ g, x: a.x, y0: a.y, y1: at(x, y1).y + rand(-22, 22), cy: at(x, cy).y, cut: false, tone: rand(-0.14, 0.14) }); };
  for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) add(sd < 0 ? 0 : 1, sd * (118 + i * 19), -110 + i * 9, 320, 128 + i * 3);
  for (let i = 0; i < 13; i++) add(2, -120 + i * 20, -160, 6, -72 - 14 * Math.sin((i / 12) * Math.PI));
  const falling = [];
  const tr = (a) => Track.through(a.map(([x, y]) => at(x, y)));
  const strokes = [tr([[-238, 142], [-165, 136], [-92, 128]]), tr([[92, 128], [165, 136], [238, 142]]), tr([[-136, -70], [-60, -83], [0, -87], [60, -83], [136, -70]])].map((track, g) => ({ track, g }));
  kid.hooks.behind = (c) => fill(c, 'M-138,-520C-150,-660 150,-660 138,-520L150,-400L-150,-400Z', shade(hair, -0.18));
  const loose = glue(kid, (c) => { for (const s of strands) line(c, new Path2D(`M${s.x},${s.y0}L${s.x},${(s.cut ? s.cy : s.y1) - 10}`), shade(hair, s.tone), 19 * S); });
  kid.hooks.top = (c) => { loose(c); fill(c, 'M-142,-440C-172,-570 -132,-650 0,-650C132,-650 172,-570 142,-440L128,-560C60,-590 -60,-590 -128,-560Z', hair); line(c, 'M-100,-588C-74,-618 -40,-630 0,-632', shade(hair, 0.25), 9); };
  return {
    kid, strokes, snd: 'snip', step: 34, reach: 190,
    path: (c, st, i) => { if (i === sc.cur) dots(c, st, '#fff', 8, 34); },
    tool: (c, h) => { c.rotate(h.a); put(c, thing('scissors', C.blue, sc.speed > 30 && (sc.t * 9) % 1 < 0.5 ? 0.12 : 0.4), 0, 0, { scale: 1.05 }); },
    tick(dt) {
      const st = sc.st, x = sc.cur < strokes.length ? st.track.at(st.s).x : 1e9, g = Math.min(sc.cur, 2);
      for (const s of strands) if (!s.cut && (s.g < g || sc.cur >= strokes.length || (s.g === g && st.s > 4 && s.x < x))) { s.cut = true; falling.push({ x: s.x, y: s.cy, h: s.y1 - s.cy, v: 0, vx: rand(-60, 60), r: 0, vr: rand(-2, 2), tone: s.tone }); }
      for (const f of falling) { f.v += 1300 * dt; f.y += f.v * dt; f.x += f.vx * dt; f.r += f.vr * dt; }
    },
    over2(c) { for (const f of falling) if (f.y < H + 300) { c.save(); c.translate(f.x, f.y); c.rotate(f.r); line(c, new Path2D(`M0,8L0,${Math.max(12, f.h - 10)}`), shade(hair, f.tone), 19 * S); c.restore(); } },
    each: (st) => { if (st.g < 2) kid.play('nod'); },
  };
}

function washRound(lv, sc) {
  const kid = closeUp(sc.app, 1.55, 520, lv ? { next: true } : {}), at = rel(kid), pts = [];
  for (let i = 0; i < 7; i++) { const a = Math.PI + (i / 6) * Math.PI; pts.push(at(Math.cos(a) * 128, -52 + Math.sin(a) * 128)); }
  pts.push(at(-48, -132), at(48, -132), at(-44, 74), at(0, 88), at(44, 74));
  const spots = () => pts.map((p) => ({ ...p, r: 60 }));
  const foam = (c, s, k) => { if (k <= 0) return; for (let i = 0; i < 6; i++) { const a = i * 1.05 + s.seed, r = (34 + (i % 3) * 12) * Math.min(1, k * 1.2), w = Math.sin(sc.t * 2 + i + s.seed) * 3; circ(c, s.x + Math.cos(a) * 36 * k, s.y + 5 + Math.sin(a) * 28 * k + w, r, 'rgba(150,190,220,.5)'); } for (let i = 0; i < 6; i++) { const a = i * 1.05 + s.seed, r = (32 + (i % 3) * 12) * Math.min(1, k * 1.2), w = Math.sin(sc.t * 2 + i + s.seed) * 3; circ(c, s.x + Math.cos(a) * 36 * k, s.y + Math.sin(a) * 28 * k + w, r, i % 2 ? '#fff' : '#F0F8FF'); } };
  kid.face.eyes = 'happy';
  return {
    kid,
    phases: [
      { spots: spots(), tool: thing('sponge'), snd: 'squeak', work: 190, fx: { kind: 'bubble', color: '#BFE6F5', speed: 220, g: -160, size: 20 }, draw: (c, s, k) => foam(c, s, k), show: (p) => p === 0 },
      { spots: spots(), tool: thing('shower'), snd: 'brush', work: 170, fx: { kind: 'dot', color: '#6FC3EA', speed: 260, size: 9 }, draw: (c, s, k) => foam(c, s, 1 - k), show: (p) => p === 1 },
    ],
    over2(c) { if (sc.ph === 1 && sc.finger) for (let i = 0; i < 9; i++) { const k = (sc.t * 2.4 + i / 9) % 1; line(c, new Path2D(`M${sc.x - 40 + (i % 5) * 18 - k * 40},${sc.y + 30 + k * 120}l-6,20`), '#8FD3F2', 7); } },
    finish: () => { kid.face.eyes = undefined; for (const p of pts) sc.burst(p.x, p.y, 3, { kind: 'star', color: '#fff', speed: 200 }); return 0.4; },
  };
}

function paintRound(lv, sc) {
  const kid = closeUp(sc.app, 2.15, 545), at = rel(kid), S = kid.size, ex = Math.abs(kid.def.anchors.eyeL.at[0]), ey = kid.def.anchors.eyeL.at[1] - kid.def.anchors.nose.at[1];
  const L = (pts, col, w) => ({ track: Track.through(pts.map(([x, y]) => at(x, y))), col, w });
  const both = (pts, col, w) => [L(pts, col, w), L(pts.map(([x, y]) => [-x, y]), col, w)];
  let strokes, extra = () => {};
  if (lv === 0) {
    strokes = [...both([[-30, 8], [-74, -1], [-122, -16]], C.ink, 8), ...both([[-30, 21], [-74, 25], [-118, 34]], C.ink, 8)];
    extra = (c, k) => { c.save(); c.translate(...kid.def.anchors.nose.at); c.scale(k, k); fill(c, 'M-20,-9Q0,-17 20,-9Q12,12 0,14Q-12,12 -20,-9Z', '#F2637E'); c.restore(); };
    kid.hooks.top = (c) => { if (sc.done) for (const s of [-1, 1]) { c.save(); c.translate(s * 88, -596); c.scale(sc.done, sc.done); c.rotate(s * 0.25); fill(c, 'M-46,30Q-34,-70 0,-88Q34,-70 46,30Z', C.ink); fill(c, 'M-24,24Q-16,-38 0,-54Q16,-38 24,24Z', '#F7A3B8'); c.restore(); } };
  } else if (lv === 1) {
    const wing = [[-7, -14], [-18, ey - 44], [-ex - 26, ey - 54], [-ex - 66, ey - 22], [-ex - 48, ey + 22], [-ex - 22, ey + 44], [-26, ey + 40], [-7, -8]], a = pick(['purple', 'blue', 'pink']);
    strokes = both(wing, C[a], 11);
    extra = (c, k, g) => { c.globalAlpha = 0.45 * k; g((q) => { for (const st of strokes) { q.beginPath(); st.track.trace(q); q.fillStyle = C[a]; q.fill(); } }); c.globalAlpha = 1; };
  } else {
    const star = (cx, cy, r) => { const p = []; for (let i = 0; i <= 10; i++) { const a = -TAU / 4 + (i / 10) * TAU, q = i % 2 ? r * 0.62 : r; p.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); } return p; };
    strokes = [L(star(ex, ey, 62), C.yellow, 12), L([[-ex - 34, 34], [-ex - 48, 10], [-ex - 30, -2], [-ex - 14, 12], [-ex + 2, -2], [-ex + 20, 10], [-ex + 4, 34], [-ex - 14, 50], [-ex - 34, 34]], C.red, 11)];
    extra = (c, k, g) => { c.globalAlpha = 0.5 * k; g((q) => { for (const st of strokes) { q.beginPath(); st.track.trace(q); q.fillStyle = st.col; q.fill(); } }); c.globalAlpha = 1; };
  }
  const ink = glue(kid, (c) => { for (const st of strokes) if (st.s > 1) { c.beginPath(); st.track.trace(c, 0, st.s); c.strokeStyle = st.col; c.lineWidth = st.w * S; c.lineCap = c.lineJoin = 'round'; c.stroke(); } });
  kid.hooks.paint = (c) => { ink(c); if (sc.done) extra(c, sc.done, (fn) => glueNow(fn)(c)); };
  const n0 = kid.at('nose'), an = kid.def.anchors.nose.at;
  const glueNow = (fn) => (c) => { c.save(); c.translate(...an); c.scale(1 / S, 1 / S); c.translate(-n0.x, -n0.y); fn(c); c.restore(); };
  return {
    done: 0, kid, strokes, snd: 'brush', step: 40, reach: 170, pause: 2.4,
    path: (c, st, i) => { if (i >= sc.cur) { c.globalAlpha = i === sc.cur ? 1 : 0.45; dots(c, st, '#fff', 8, 30); c.globalAlpha = 1; } },
    tool: (c, h, st) => put(c, thing('brush', st.col), -52, 76, { scale: 1.1, lift: 14 }),
    finish: () => { sc.tween(sc, { done: 1 }, 0.5); sfx.sparkle(); return 0.6; },
  };
}

function blushRound(lv, sc) {
  const kid = closeUp(sc.app, 2.15, 545, lv ? { next: true } : {}), A = kid.def.anchors, sp = (n, r, dy = 0) => { const p = kid.at(n); return { x: p.x, y: p.y + dy * kid.size, r }; };
  const [cc, lc, ec] = [pick(['#F2637E', '#F58A2C', '#E85FA8']), pick(['#D7263D', '#C2367A', '#E8483F']), pick([C.blue, C.purple, C.green])];
  const cheeks = [sp('cheekL', 70), sp('cheekR', 70)], lips = [sp('mouth', 60)], lids = [sp('eyeL', 60, -26), sp('eyeR', 60, -26)];
  kid.hooks.paint = (c) => {
    ['cheekL', 'cheekR'].forEach((n, i) => { c.globalAlpha = 0.62 * cheeks[i].k; oval(c, ...A[n].at, 34 * (0.6 + 0.4 * cheeks[i].k), 26 * (0.6 + 0.4 * cheeks[i].k), cc); });
    ['eyeL', 'eyeR'].forEach((n, i) => { c.globalAlpha = 0.75 * lids[i].k; oval(c, A[n].at[0], A[n].at[1] - 19, 33, 22, ec); });
    c.globalAlpha = 1;
  };
  kid.hooks.face = (c) => { if (kid.mouth !== 'smile') return; c.save(); c.globalAlpha = lips[0].k; c.translate(...A.mouth.at); fill(c, 'M-34,-9Q-14,-22 0,-11Q14,-22 34,-9Q0,27 -34,-9Z', lc); line(c, 'M-24,-6Q0,5 24,-6', shade(lc, -0.35), 4); c.restore(); };
  return {
    kid, phases: [
      { spots: cheeks, tool: thing('puff'), snd: 'brush', work: 480, fx: { kind: 'puff', color: '#FFC5D6', speed: 120, g: -40, size: 16 } },
      { spots: lips, tool: thing('lipstick'), snd: 'brush', work: 480 },
      { spots: lids, tool: thing('brush', ec), snd: 'brush', work: 420, fx: { kind: 'star', color: [ec, '#fff'], speed: 220, size: 13 } },
    ],
    over2(c) { if (sc.ph < 3) for (const s of sc.phase.spots) if (s.k < 1) { c.globalAlpha = 0.5 + 0.3 * Math.sin(sc.t * 5); c.beginPath(); c.arc(s.x, s.y, 74, 0, TAU); c.setLineDash([18, 18]); c.strokeStyle = '#fff'; c.lineWidth = 7; c.stroke(); c.setLineDash([]); c.globalAlpha = 1; } },
  };
}

// ---- rooms
const floor = (c, W, y, col) => { paper(c, `M0,${y}L${W},${y}L${W},1000L0,1000Z`, col, -8); };
const windowAt = (c, x, y, w, h, frame, sky) => { box(c, x - 12, y - 4, w + 24, h + 24, 22, 'rgba(45,20,70,.15)'); box(c, x - 12, y - 12, w + 24, h + 24, 22, frame); box(c, x, y, w, h, 14, sky); };

export const WORLDS = [
  {
    id: 'doctor', host: 'big', outfit: 'doctor', color: '#8FD0C4', dark: '#2E7F78',
    room(c, W) {
      c.fillStyle = '#A9DDD0'; c.fillRect(0, 0, W, 1000);
      c.fillStyle = '#9BD3C5'; for (let x = 0; x < W; x += 130) c.fillRect(x, 0, 65, 700);
      windowAt(c, W * 0.4, 100, W * 0.2, 260, '#FFF9EF', '#CBEAF6');
      c.save(); c.translate(W * 0.5, 260); c.scale(0.42, 0.42); fill(c, SHAPES.cloud, '#fff'); c.restore();
      box(c, W * 0.79, 150, 170, 230, 12, '#FFF9EF'); // an eye chart, with pictures for letters
      [['heart', 0.11, 0, -58], ['star', 0.075, -34, 8], ['moon', 0.075, 34, 8], ['fish', 0.055, -42, 62], ['house', 0.055, 0, 62], ['car', 0.055, 42, 62]].forEach(([n, s, x, y]) => { c.save(); c.translate(W * 0.79 + 85 + x, 265 + y); c.scale(s, s); fill(c, SHAPES[n], '#2E7F78'); c.restore(); });
      paper(c, `M${W * 0.14},120h190v240h-190Z`, '#FFF9EF'); c.save(); c.translate(W * 0.14 + 95, 240); fill(c, 'M-22,-64h44v42h42v44h-42v42h-44v-42h-42v-44h42Z', C.red); c.restore();
      floor(c, W, 700, '#5FB3A6'); c.fillStyle = 'rgba(255,255,255,.14)'; for (let i = 0; i < 14; i++) oval(c, ((i * 257) % W) + 40, 760 + ((i * 97) % 220), 50, 12, 'rgba(255,255,255,.14)');
    },
    games: [
      { id: 'plasters', play: Match, spray: { kind: 'star', color: '#fff', speed: 300, size: 14 }, icon: (c) => { put(c, thing('plaster', 'pink'), 0, -22, { scale: 0.95 }); put(c, thing('plaster', 'blue'), 6, 38, { scale: 0.95 }); },
        round(lv, sc) {
          const kid = sc.app.kid({ x: W / 2, y: 975, scale: 1.25 }), where = [['cheekL', 'kneeR'], ['elbowL', 'cheekR', 'kneeL'], ['cheekL', 'elbowR', 'cheekR', 'kneeL']][lv], cs = colors(where.length), side = scramble(cs);
          kid.face.mouth = 'sad';
          return {
            kid,
            targets: where.map((w, i) => ({ key: cs[i], x: 0, y: 0, r: 85, stick: 0.62, pos: () => kid.at(w), draw(c, t) {
              const p = kid.at(w); if (t.got) return; const k = t.born * (1 + Math.sin(sc.t * 4 + i) * 0.07);
              c.save(); c.translate(p.x, p.y); c.scale(k, k); fill(c, starPath(50, 9, 0.74), '#fff'); fill(c, starPath(41, 9, 0.74), C[cs[i]]); line(c, 'M-14,-12L14,12M14,-12L-14,12', shade(C[cs[i]], -0.35), 8); c.restore();
            } })),
            items: side.map((k, i) => { const left = i % 2 === 0, row = i >> 1; return { key: k, x: left ? W / 2 - 430 : W / 2 + 430, y: side.length > 2 ? 390 + row * 260 : 520, sprite: thing('plaster', k), scale: 1.2 }; }),
            onDone: () => { kid.face.mouth = 'smile'; },
          };
        } },
      { id: 'jars', play: Match, count: true, icon: (c) => { put(c, thing('jar', 'orange', 3), 0, 16, { scale: 0.68 }); put(c, thing('plaster', 'red'), 0, -62, { scale: 0.62 }); }, round: countGame('jar', 'plaster') },
      { id: 'veins', play: Follow, icon: (c) => { line(c, 'M-90,50C-50,-60 -10,80 30,0S70,-60 100,-40', '#B8324A', 62); line(c, 'M-90,50C-50,-60 -10,80 30,0S70,-60 100,-40', '#F0716F', 46); put(c, thing('capsule'), -22, 12, { scale: 0.7 }); },
        round(lv, sc) {
          const track = winding(lv, 190, W - 210, 300, 800), p = new Path2D(); track.trace(p);
          const e = track.at(track.total), g = { k: 1 }, col = pick(['green', 'purple']);
          return {
            strokes: [{ track }], step: 80, snd: 'note', pause: 2,
            under(c) {
              line(c, p, '#8E2140', 176); line(c, p, '#D9485A', 156); line(c, p, '#F0716F', 122);
              for (let i = 0; i < 15; i++) { const s = ((i / 15) * track.total + sc.t * 90) % track.total, q = track.at(s), o = Math.sin(i * 2.4) * 36; c.save(); c.translate(q.x - Math.sin(q.a) * o, q.y + Math.cos(q.a) * o); c.rotate(q.a); oval(c, 0, 0, 19, 15, '#D9485A'); oval(c, 0, 0, 9, 6, '#B8324A'); c.restore(); }
              if (g.k > 0) put(c, thing('germ', col), e.x + 34, e.y, { scale: g.k * (1.2 + Math.sin(sc.t * 5) * 0.05), rot: Math.sin(sc.t * 3) * 0.12 });
              else { c.save(); c.translate(e.x + 34, e.y); const s = 0.36 + Math.sin(sc.t * 9) * 0.03; c.scale(s, s); fill(c, SHAPES.heart, '#fff'); line(c, SHAPES.heart, '#fff', 40); fill(c, SHAPES.heart, C.red); face(c, 0, -50, 1.7); c.restore(); }
            },
            path: (c, st) => dots(c, st, 'rgba(255,255,255,.75)', 8, 48),
            tool: (c, h) => { c.rotate(clamp(h.a, -1.2, 1.2) * 0.7); put(c, thing('capsule'), 0, 0, { scale: 1.15, sx: 1 + sc.speed / 9000 }); },
            finish: () => { g.k = 0; sfx.pop(); sc.burst(e.x + 34, e.y, 26, { kind: 'puff', color: [C[col], '#fff'], speed: 520, size: 22 }); return 0.4; },
          };
        } },
      { id: 'ambulance', play: Maze, icon: (c) => { line(c, 'M-110,40L110,40', '#5C5570', 60); c.setLineDash([18, 20]); line(c, 'M-110,54L110,54', '#fff', 6); c.setLineDash([]); put(c, thing('ambulance'), 0, 0, { scale: 1 }); },
        round: (lv) => ({ cols: [4, 5, 6][lv], rows: [2, 3, 4][lv], skin: { floor: '#6B647D', edge: '#E9E2D0', dash: '#FFE9A8' }, goal: thing('hospital'), hero: (c, dir) => put(c, thing('ambulance'), 0, 0, { scale: 1.05, sx: dir }) }),
        bg: '#7CC36A' },
      { id: 'germs', play: Pop, count: true, icon: (c) => { put(c, thing('germ', 'green'), -28, 18, { scale: 0.85 }); put(c, thing('germ', 'purple'), 48, -34, { scale: 0.62 }); },
        round: (lv, sc) => { const kid = lv === 1 ? sc.app.pet({ who: 'dog', x: W / 2, y: 965, scale: 1.5 }) : sc.app.kid({ x: W / 2, y: 975, scale: 0.95 }), n = [4, 6, 8][lv]; return {
          kid, n, release() { sc.after(0.6, () => { sfx.inhale(); kid.play('sneeze', { at: () => { const m = kid.at('mouth'); sc.burst(m.x, m.y, 20, { kind: 'bubble', color: '#BFE6F5', speed: 900, size: 15 }); for (let i = 0; i < n; i++) sc.add(i); } }); }); },
          spawn: (i) => { const m = kid.at('mouth'), a = (i / n) * Math.PI + Math.PI + 0.2, v = rand(620, 900), col = pick(['green', 'purple', 'orange', 'blue']); return { x: m.x, y: m.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8, color: C[col], sprite: thing('germ', col), scale: rand(0.85, 1.1) }; } }; } },
    ],
  },
  {
    id: 'magic', host: 'little', color: '#6A4BA0', dark: '#3B2466',
    room(c, W) {
      const g = c.createLinearGradient(0, 0, 0, 1000); g.addColorStop(0, '#3A2468'); g.addColorStop(1, '#7A4FA8'); c.fillStyle = g; c.fillRect(0, 0, W, 1000);
      circ(c, W * 0.8, 190, 150, 'rgba(255,240,190,.12)'); circ(c, W * 0.8, 190, 108, '#FFE9A8'); circ(c, W * 0.8 - 30, 160, 18, '#F2D585'); circ(c, W * 0.8 + 36, 220, 26, '#F2D585'); circ(c, W * 0.8 + 20, 140, 10, '#F2D585');
      for (let i = 0; i < 38; i++) { const x = (Math.sin(i * 12.99) * 43758.5 % 1 + 1) % 1 * W, y = (Math.sin(i * 78.23) * 12543.1 % 1 + 1) % 1 * 560, s = 3 + (i % 4) * 2; c.save(); c.translate(x, y); fill(c, starPath(s * 1.6, 4, 0.35), '#FFF3C4'); c.restore(); }
      for (const [k, col, y, h] of [[7, '#553680', 640, 330], [6, '#46296F', 730, 280]]) for (let i = 0; i <= k; i++) { const x = (i / k) * W + (k === 6 ? 90 : 0), s = 1 + ((i * 7) % 5) / 9; paper(c, `M${x},${y - h * s}L${x + 100 * s},${y - 110}L${x + 58 * s},${y - 120}L${x + 130 * s},${y + 40}L${x - 130 * s},${y + 40}L${x - 58 * s},${y - 120}L${x - 100 * s},${y - 110}Z`, col, 6); }
      paper(c, `M0,730Q${W * 0.3},660 ${W * 0.6},715T${W},700L${W},1000L0,1000Z`, '#5E8C4A', -8); paper(c, `M0,850Q${W * 0.4},790 ${W},860L${W},1000L0,1000Z`, '#4E7A3E', -8);
    },
    games: [
      { id: 'cauldrons', play: Match, count: true, fx: 'splash', spray: { kind: 'bubble', color: '#A9E34B', speed: 480, lift: 250, size: 20 }, icon: (c) => { put(c, thing('cauldron', 'purple', 2), 0, 18, { scale: 0.72 }); put(c, thing('mushroom', 'red'), -30, -62, { scale: 0.55 }); put(c, thing('mushroom', 'red'), 34, -58, { scale: 0.55 }); }, round: countGame('cauldron', ['mushroom', 'crystal', 'feather']) },
      { id: 'brew', play: Match, fx: 'splash', spray: { kind: 'bubble', color: '#A9E34B', speed: 480, lift: 250, size: 20 }, icon: (c) => { put(c, thing('cauldron', 'blue'), 0, 18, { scale: 0.72 }); put(c, thing('crystal', 'blue'), 0, -62, { scale: 0.65 }); }, round: colorGame('cauldron', ['crystal', 'mushroom', 'feather', 'drop']) },
      { id: 'potions', play: Match, icon: (c) => { silhouette(c, thing('bottle1', 'pink'), -48, 6, { scale: 0.85, alpha: 0.5 }); put(c, thing('bottle1', 'pink'), 40, 0, { scale: 0.9 }); },
        round: (lv, sc) => { const cs = Object.fromEntries(['bottle0', 'bottle1', 'bottle2', 'bottle3', 'bottle4'].map((b, i) => [b, KEYS[(i + lv * 2) % 7]])); return { ...shadowGame(Object.keys(cs), (n) => thing(n, cs[n]), 1.3)(lv, sc), under(c) { paper(c, `M320,872h${W - 340}v44h-${W - 340}Z`, '#A5683F'); box(c, 320, 610, W - 340, 262, 10, 'rgba(255,240,210,.35)'); } }; } },
      { id: 'wand', play: Follow, icon: (c) => { fill(c, starPath(74), 'rgba(255,230,128,.4)'); c.setLineDash([2, 22]); line(c, starPath(86), '#FFE680', 12); c.setLineDash([]); put(c, thing('wand'), 30, 30, { scale: 0.9 }); }, round: shapeGame([['heart', 'circle', 'moon'], ['cloud', 'fish', 'egg'], ['star']], true) },
      { id: 'castle', play: Maze, icon: (c) => { put(c, thing('door'), 42, 0, { scale: 0.95 }); put(c, thing('ghost'), -46, 14, { scale: 0.85 }); },
        round: (lv) => ({ cols: [4, 5, 6][lv], rows: [2, 3, 4][lv], skin: { floor: '#B9A4DC', edge: '#2A1748' }, goal: thing('door'), hero: (c, dir, s) => put(c, thing('ghost'), 0, Math.sin(s.t * 4) * 5, { scale: 1.05, sx: dir }) }), bg: '#4A2F78' },
    ],
  },
  {
    id: 'hair', host: 'mum', outfit: 'hair', color: '#F79A7B', dark: '#B9482F',
    room(c, W) {
      c.fillStyle = '#F9B08F'; c.fillRect(0, 0, W, 1000);
      for (let y = 0, r = 0; y < 760; y += 74, r++) for (let x = (r % 2) * 74; x < W + 80; x += 148) circ(c, x, y, 15, '#F6A17D');
      circ(c, W / 2, 415, 372, 'rgba(45,20,70,.16)'); circ(c, W / 2, 405, 372, '#FFF3DE'); circ(c, W / 2, 405, 338, '#C9E8EC'); // the mirror
      c.save(); c.beginPath(); c.arc(W / 2, 405, 338, 0, TAU); c.clip(); line(c, `M${W / 2 - 330},420L${W / 2 + 60},30M${W / 2 - 240},520L${W / 2 + 180},100`, 'rgba(255,255,255,.4)', 44); c.restore();
      for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; circ(c, W / 2 + Math.cos(a) * 356, 405 + Math.sin(a) * 356, 17, '#FFD35A'); }
      for (const x of [40, W - 260]) { paper(c, `M${x},430h220v24h-220Z`, '#B9583C'); ['pink', 'blue', 'yellow'].forEach((k, i) => { box(c, x + 24 + i * 66, 340 - (i % 2) * 26, 42, 90 + (i % 2) * 26, 10, C[k]); box(c, x + 34 + i * 66, 320 - (i % 2) * 26, 22, 24, 4, '#FFF9EF'); }); }
      floor(c, W, 800, '#E2714F'); for (let x = -50; x < W; x += 180) paper(c, `M${x},1000L${x + 60},808L${x + 130},808L${x + 90},1000Z`, '#D9643F', 0);
    },
    games: [
      { id: 'comb', play: Follow, rounds: 2, icon: (c) => { for (let i = 0; i < 6; i++) line(c, `M${-70 + i * 28},-90C${-90 + i * 30},-20 ${-50 + i * 26},20 ${-72 + i * 29},92`, shade('#C9742E', i % 2 ? -0.1 : 0.1), 24); put(c, thing('comb', 'pink'), 0, 0, { scale: 0.85, rot: -0.1 }); }, round: combRound },
      { id: 'cut', play: Follow, rounds: 2, icon: (c) => { for (let i = 0; i < 6; i++) line(c, `M${-70 + i * 28},-90L${-70 + i * 28},14`, shade('#5A3622', i % 2 ? 0 : 0.15), 25); c.setLineDash([4, 20]); line(c, 'M-90,34L90,34', '#fff', 9); c.setLineDash([]); put(c, thing('scissors', 'blue', 0.4), 40, 36, { scale: 0.72 }); }, round: cutRound },
      { id: 'wash', play: Rub, rounds: 2, icon: (c) => { put(c, thing('bottle'), 44, 0, { scale: 0.95 }); for (const [x, y, r] of [[-50, 30, 38], [-20, 54, 30], [-70, -6, 24], [-34, -36, 18]]) circ(c, x, y, r, '#fff'); }, round: washRound },
      { id: 'bows', play: Match, icon: (c) => { put(c, thing('bow', 'pink'), 0, -34, { scale: 0.85 }); put(c, thing('bow', 'green'), 0, 44, { scale: 0.85 }); },
        round(lv, sc) {
          const cs = colors([2, 3, 3][lv]), xs = spread(cs.length, 60, W - 60), ix = scramble(cs), kids = cs.map((k, i) => sc.app.kid({ x: xs[i], y: 975, head: 0.95, next: i, palette: { hair: C[k], top: C[k] } }));
          return { kids, targets: cs.map((k, i) => ({ key: k, x: 0, y: 0, r: 190, stick: 0.8, pos: () => kids[i].at('hairTop'), drop: [0, 30], draw: () => {} })), items: ix.map((k, i) => ({ key: k, x: spread(cs.length, 200, W - 200)[i], y: 215, sprite: thing('bow', k), scale: 1.1 })), onDone: () => kids.forEach((k) => k.play('cheer')) };
        } },
      { id: 'hats', play: Match, icon: (c) => { put(c, thing('hat0', 'blue'), -46, 34, { scale: 0.5 }); put(c, thing('hat0', 'blue'), 32, 6, { scale: 0.92 }); },
        round(lv, sc) {
          const n = lv ? 3 : 2, set = shuffle(lv ? hatSizes : [hatSizes[0], hatSizes[2]]), hat = 'hat' + lv, col = pick(KEYS), xs = spread(n, 60, W - 60), kids = set.map(([k, s], i) => sc.app.kid({ x: xs[i], y: 978, head: s * 0.86, who: { s: 'little', m: 'big', l: lv === 1 ? 'mum' : 'dad' }[k] }));
          return { kids, targets: set.map(([k, s], i) => ({ key: k, x: 0, y: 0, r: 150 + 40 * s, stick: s * 1.02, pos: () => kids[i].at('hairTop'), drop: [0, -8 * s], draw: () => {} })), items: scramble(set).map(([k, s], i) => ({ key: k, x: spread(n, 200, W - 200)[i], y: 215, sprite: thing(hat, col), scale: s * 1.02 })), onDone: () => kids.forEach((k) => k.play('cheer')) };
        } },
    ],
  },
  {
    id: 'face', host: 'dad', color: '#3F6FD1', dark: '#24407F',
    room(c, W) {
      c.fillStyle = '#3F6FD1'; c.fillRect(0, 0, W, 1000);
      const n = 12; for (let i = 0; i < n; i++) { if (i % 2) continue; const a = (i / n) * W * 1.5 - W * 0.25, b = ((i + 1) / n) * W * 1.5 - W * 0.25; fill(c, `M${W / 2},-160L${b},820L${a},820Z`, '#5A87E0'); }
      let d = 'M0,0'; const k = 10; for (let i = 0; i < k; i++) d += `L${(i / k) * W},60Q${((i + 0.5) / k) * W},150 ${((i + 1) / k) * W},60`; paper(c, d + `L${W},0Z`, C.yellow, 10);
      for (let i = 0; i < 18; i++) { const x = (i / 17) * W, y = 190 + Math.sin((i / 17) * Math.PI * 3) * 26; circ(c, x, y, 11, [C.red, C.yellow, C.white, C.pink][i % 4]); }
      floor(c, W, 820, '#F2B33D'); for (let i = 0; i < 40; i++) { c.save(); c.translate(((i * 0.618) % 1) * W, 850 + ((i * 67) % 140)); c.rotate(i); box(c, -9, -5, 18, 10, 2, [C.red, C.white, C.blue, C.pink][i % 4]); c.restore(); }
    },
    games: [
      { id: 'animal', play: Follow, icon: (c) => { circ(c, 0, 8, 74, '#F4C19A'); for (const s of [-1, 1]) { c.save(); c.scale(s, 1); fill(c, 'M30,-56Q56,-112 78,-104Q88,-60 70,-26Z', C.ink); line(c, 'M26,22L88,8M26,36L86,42', C.ink, 7); oval(c, 28, -8, 9, 12, C.ink); c.restore(); } fill(c, 'M-14,14Q0,8 14,14Q8,30 0,30Q-8,30 -14,14Z', '#F2637E'); }, round: paintRound },
      { id: 'blush', play: Rub, rounds: 2, icon: (c) => { put(c, thing('puff'), -30, 22, { scale: 0.95 }); put(c, thing('lipstick'), 50, -12, { scale: 0.9, rot: 0.25 }); }, round: blushRound },
      { id: 'pots', play: Match, fx: 'splash', icon: (c) => { put(c, thing('pot', 'red'), 0, 34, { scale: 0.75 }); put(c, thing('brush', 'red'), 10, -38, { scale: 0.85 }); }, round: colorGame('pot', ['brush'], 1.15) },
      { id: 'crowns', play: Match, count: true, icon: (c) => { put(c, thing('crown', 'yellow', 3), 0, 14, { scale: 0.68 }); put(c, thing('gem', 'pink'), 0, -66, { scale: 0.5 }); }, round: countGame('crown', 'gem') },
    ],
  },
  {
    id: 'craft', pets: true, color: '#FFD36B', dark: '#B8741A',
    room(c, W) {
      c.fillStyle = '#FFDF8F'; c.fillRect(0, 0, W, 1000);
      c.strokeStyle = 'rgba(200,130,30,.16)'; c.lineWidth = 4; for (let y = 50; y < 1000; y += 74) { c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(W * 0.3, y + 34, W * 0.6, y - 34, W, y + 10); c.stroke(); }
      [['blue', 40, 860, 0.3], ['red', W - 210, 890, -0.4], ['green', W - 330, 90, 0.15]].forEach(([k, x, y, r]) => { c.save(); c.translate(x + 80, y); c.rotate(r); box(c, -110, -11, 190, 34, 6, 'rgba(45,20,70,.15)'); box(c, -110, -17, 190, 34, 6, C[k]); fill(c, 'M80,-17L128,0L80,17Z', '#F6D9AE'); fill(c, 'M112,-6L128,0L112,6Z', C[k]); c.restore(); });
      c.globalAlpha = 0.4; for (let i = 0; i < 16; i++) { c.save(); c.translate((i * 283 + 60) % W, (i * 409 + 130) % 1000); c.rotate(i * 1.3); paper(c, i % 3 ? 'M-14,-12L16,-6L-4,16Z' : 'M-12,-9h24v18h-24Z', [C.pink, C.blue, C.green, C.white, C.orange][i % 5], 3); c.restore(); }
      c.globalAlpha = 1;
    },
    games: [
      { id: 'cutout', play: Follow, icon: (c) => { c.save(); c.scale(0.34, 0.34); fill(c, SHAPES.heart, C.red); c.setLineDash([26, 26]); line(c, SHAPES.heart, C.ink, 16); c.restore(); put(c, thing('scissors', 'blue', 0.4), 30, 52, { scale: 0.72, rot: -0.6 }); }, round: shapeGame([['heart', 'egg', 'circle'], ['fish', 'cloud', 'house'], ['car', 'star']]) },
      { id: 'puzzle', play: Match, icon: (c) => { silhouette(c, shapeSticker('star', false), -40, 24, { scale: 0.24, alpha: 0.5 }); put(c, shapeSticker('star', false), 34, -20, { scale: 0.26 }); }, round: shadowGame(Object.keys(SHAPES), (n) => shapeSticker(n, false), 0.44) },
      { id: 'train', play: Follow, icon: (c) => { line(c, 'M-100,56L100,56', '#8C5A3C', 12); put(c, thing('engine', 'red'), 0, 0, { scale: 1 }); },
        round(lv, sc) {
          const track = winding(lv, 250, W - 190, 330, 800), rail = new Path2D(), ties = new Path2D(), pt = (s) => { if (s >= 0) return track.at(s); const a = track.at(0); return { x: a.x + s, y: a.y, a: 0 }; };
          for (const o of [-20, 20]) for (let s = -420; s <= track.total; s += 14) { const q = pt(s), x = q.x - Math.sin(q.a) * o, y = q.y + Math.cos(q.a) * o; if (s === -420) rail.moveTo(x, y); else rail.lineTo(x, y); }
          for (let s = -420; s <= track.total; s += 38) { const q = pt(s); ties.moveTo(q.x + Math.sin(q.a) * 38, q.y - Math.cos(q.a) * 38); ties.lineTo(q.x - Math.sin(q.a) * 38, q.y + Math.cos(q.a) * 38); }
          const col = pick(KEYS), e = track.at(track.total), wait = [0.3, 0.62].map((f, i) => ({ s: f * track.total, on: 0, i, sp: thing('bear', ['orange', 'pink'][i], 0.62) })), wag = (i) => 150 + i * 138;
          return {
            strokes: [{ track }], step: 90, pause: 2.2, keepTool: true,
            under(c) {
              line(c, ties, '#A5683F', 15); line(c, rail, '#6E6680', 9);
              put(c, thing('station'), e.x + 40, e.y - 120, { scale: 1.2 });
              for (const w of wait) if (w.on < 1) { const q = track.at(w.s), h = pt(sc.st.s - wag(w.i)), k = w.on; put(c, w.sp, lerp(q.x, h.x, k), lerp(q.y - 112, h.y - 60, k) - Math.sin(k * Math.PI) * 90 - Math.abs(Math.sin(sc.t * 4 + w.i)) * 12 * (1 - k), { scale: 1 }); }
            },
            path: (c, st) => dots(c, st, 'rgba(255,255,255,.85)', 8, 52),
            over2(c) { for (const i of [1, 0]) { const q = pt(sc.st.s - wag(i)); c.save(); c.translate(q.x, q.y); c.rotate(q.a); if (wait[i].on >= 1) put(c, wait[i].sp, 0, -58, { scale: 1, lift: 0 }); put(c, thing('wagon', ['green', 'blue'][i]), 0, -12, { scale: 1.05 }); c.restore(); } },
            onStep(h) { for (const w of wait) if (!w.on && sc.st.s - wag(w.i) > w.s - 30) { w.on = 0.01; sc.tween(w, { on: 1 }, 0.4, (t) => t); sfx.yes(); } sc.burst(h.x + 10, h.y - 90, 2, { kind: 'puff', color: '#fff', speed: 90, g: -160, size: 17 }); },
            tool: (c, h) => { c.rotate(h.a); put(c, thing('engine', col), 0, -20, { scale: 1.15 }); },
            finish: () => { sfx.toot(); return 0.5; },
          };
        } },
      { id: 'bears', play: Match, icon: (c) => { put(c, thing('house3', 'pink', 1), 24, -6, { scale: 1 }); put(c, thing('bear', 'orange', 1), -50, 40, { scale: 0.55 }); },
        round(lv, sc) { const n = lv ? 3 : 2, set = shuffle(lv ? sizes : [sizes[0], sizes[2]]), hc = colors(n), xs = spread(n, 330, W - 40), bc = pick(['brown', 'orange', 'pink']); return { tray: true, kid: stand(sc.app), targets: set.map(([k, s], i) => ({ key: k, x: xs[i], y: 890 - 95 * s * 1.35, r: 130 + 30 * s, scale: s * 1.35, sprite: thing('house3', hc[i], 1), drop: [0, 35 * s], stick: s * 0.52 })), items: scramble(set).map(([k, s], i) => ({ key: k, x: spread(n, 170, W - 170)[i], y: 295, sprite: thing('bear', bc, 1), scale: s * 1.1 })) }; } },
      { id: 'balloons', play: Pop, count: true, fxKind: 'confetti', icon: (c) => { put(c, thing('balloon', 'red'), -36, 4, { scale: 0.85, rot: -0.15 }); put(c, thing('balloon', 'blue'), 38, -14, { scale: 0.85, rot: 0.15 }); },
        round: (lv, sc) => { const n = [5, 7, 10][lv]; return { n, rise: true, kid: lv === 1 ? sc.app.pet({ who: 'cat', x: W / 2, y: 965, scale: 1.2 }) : sc.app.kid({ x: W / 2, y: 975, scale: 0.7 }), spawn: () => { const col = pick(KEYS); return { x: rand(150, W - 150), y: H + rand(80, 420), vx: 0, vy: -rand(120, 190), color: C[col], sprite: thing('balloon', col), scale: rand(1.05, 1.4) }; } }; } },
    ],
  },
  { // the family's own morning and evening, in js/routine.js
    id: 'routine', host: 'little', color: '#BFE4F2', dark: '#2F7F9E', room: bathroom,
    games: [
      { id: 'teeth', play: Care, night: true, icon: ICONS.teeth, round: teethRound },
      { id: 'kidshair', play: Care, rounds: 2, icon: ICONS.kids, round: kidsHairRound },
      { id: 'mumhair', play: Care, icon: ICONS.mum, round: mumHairRound },
      { id: 'shave', play: Care, rounds: 2, icon: ICONS.shave, round: shaveRound },
    ],
  },
];
for (const w of WORLDS) {
  for (const g of w.games) {
    g.world = w;
    if (g.bg) { // mazes fill the screen, so they get a plain ground instead of a room
      const room = w.room;
      g.world = Object.create(w, { room: { value: (c, W2) => { if (w.id === 'magic') { room(c, W2); c.fillStyle = 'rgba(42,23,72,.55)'; c.fillRect(0, 0, W2, 1000); return; } c.fillStyle = g.bg; c.fillRect(0, 0, W2, 1000); for (let i = 0; i < 70; i++) { const x = ((i * 0.618) % 1) * W2, y = (i * 191) % 1000; if (i % 4) line(c, `M${x},${y}l-7,-15M${x},${y}l7,-15`, shade(g.bg, -0.14), 6); else { circ(c, x, y + 6, 27, shade(g.bg, -0.22)); circ(c, x, y, 27, shade(g.bg, -0.1)); circ(c, x - 7, y - 7, 9, shade(g.bg, 0.12)); } } } } });
    }
  }
}
