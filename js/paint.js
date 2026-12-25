// Face paint and make-up. First the child taps who gets painted (Choose), then:
//   paintRound: follow the dots, one of the DESIGNS, with a brush, a crayon or a glitter pen
//   makeupRound: rub on three things from MAKEUP
//   Free: draw anything, with colours, tools and stamps
// A new design or a new kind of make-up is one more entry in its list.
import { W, H, TAU, Track, rand, dist, pick, shuffle, ease, clamp } from './core.js';
import { C, KEYS, shade, fill, line, circ, oval, box, put, sprite, starPath } from './art.js';
import { thing } from './props.js';
import { Play, dots } from './games.js';
import { sfx } from './audio.js';
import { FAMILY } from './character.js';
import { closeUp, glue, rel, facePath } from './close.js';

const HEART = 'M0,26C-44,-4 -32,-32 -13,-30C-4,-29 0,-20 0,-16C0,-20 4,-29 13,-30C32,-32 44,-4 0,26Z';
const flowerPath = (r, n = 5) => { let d = ''; for (let i = 0; i <= 60; i++) { const a = (i / 60) * TAU, q = r * (0.74 + 0.26 * Math.cos(a * n)); d += `${i ? 'L' : 'M'}${(Math.sin(a) * q).toFixed(1)},${(-Math.cos(a) * q).toFixed(1)}`; } return d + 'Z'; };
const FLOWER = flowerPath(32);
const flower = (c, x, y, s, col) => { c.save(); c.translate(x, y); c.scale(s, s); fill(c, FLOWER, col); circ(c, 0, 0, 9, col === C.yellow ? C.orange : C.yellow); c.restore(); };
const at = (c, x, y, s, fn, rot = 0) => { c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); fn(c); c.restore(); };
const ring = (x, y, r, ry = r, from = -TAU / 4) => Array.from({ length: 13 }, (_, i) => [x + Math.cos(from + (i / 12) * TAU) * r, y + Math.sin(from + (i / 12) * TAU) * ry]);
const flip = (pts) => pts.map(([x, y]) => [-x, y]);

/** Goes through a list in random order, and only starts over when everything has been shown. */
const deck = (all) => { let left = [], last; return () => { if (!left.length) { left = shuffle(all); if (left[0] === last) left.push(left.shift()); } return (last = left.shift()); }; };

// ---- the one who paints stands beside it: one of the children, but never the one in the chair
const painter = (sc, o = {}) => { const guest = sc.g.guest, who = pick(['big', 'little'].filter((k) => k !== guest)); return sc.app.kid({ who, x: 80, y: 985, scale: 0.42, ...o }); };

// ---- what you draw with
const TOOLS = {
  brush: { sprite: (col) => thing('brush', col), off: [-52, 76], ink(c, trace, col, w) { trace(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); } },
  crayon: {
    sprite: (col) => sprite('crayon|' + col, 210, (c) => { c.rotate(0.6); box(c, -17, -34, 34, 124, 8, col); box(c, -17, -14, 34, 74, 0, shade(col, -0.22)); fill(c, 'M-15,-36L-6,-80Q0,-90 6,-80L15,-36Z', shade(col, 0.15)); }, { edge: 8 }), off: [-50, 70],
    ink(c, trace, col, w) { for (const [dx, dy, k, a] of [[0, 0, 0.75, 0.8], [-0.3, 0.2, 0.35, 0.7], [0.32, -0.22, 0.3, 0.7]]) { c.save(); c.translate(dx * w, dy * w); c.globalAlpha *= a; trace(); c.strokeStyle = col; c.lineWidth = w * k; c.stroke(); c.restore(); } },
  },
  glitter: {
    sprite: (col) => sprite('glitter|' + col, 210, (c) => { c.rotate(0.6); box(c, -20, -10, 40, 100, 14, shade(col, 0.45)); for (let i = 0; i < 9; i++) at(c, ((i * 13) % 28) - 14, 2 + i * 9, 0.32, () => fill(c, starPath(20), i % 2 ? '#fff' : col)); box(c, -13, -30, 26, 24, 4, '#C9D3DE'); fill(c, 'M-10,-30L-4,-74Q0,-80 4,-74L10,-30Z', col); }, { edge: 8 }), off: [-48, 66],
    ink(c, trace, col, w) { trace(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); c.save(); c.setLineDash([0.1, w * 1.7]); trace(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = w * 0.42; c.stroke(); c.lineDashOffset = w * 0.9; trace(); c.strokeStyle = '#FFE680'; c.lineWidth = w * 0.3; c.stroke(); c.restore(); },
  },
};

// ---- the designs. strokes: [points, colour, width]. All drawing below is from the nose, in face units.
//   base: under the lines, once they are done. extra: over them. front: over the eyes. top: over the hair.
//   k runs from 0 to 1 as it appears. fill: the closed lines get filled in, this solid.
const B = (pts, col, w) => [[pts, col, w], [flip(pts), col, w]];
const ears = (fn) => (c, k) => { for (const s of [-1, 1]) at(c, 0, 0, 1, () => { c.scale(s, 1); at(c, 88, -160, k, fn, 0.25); }); };
const snout = (c, k, col = '#F2637E', s = 1) => at(c, 0, 0, k * s, () => fill(c, 'M-20,-9Q0,-17 20,-9Q12,12 0,14Q-12,12 -20,-9Z', col));
const star = (cx, cy, r) => Array.from({ length: 11 }, (_, i) => { const a = -TAU / 4 + (i / 10) * TAU, q = i % 2 ? r * 0.62 : r; return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; });

const DESIGNS = {
  cat() {
    const col = pick([C.ink, C.orange, C.purple]);
    return { strokes: [...B([[-30, 8], [-74, -1], [-122, -16]], col, 8), ...B([[-30, 21], [-74, 25], [-118, 34]], col, 8)], front: snout, top: ears((c) => { fill(c, 'M-46,30Q-34,-70 0,-88Q34,-70 46,30Z', col); fill(c, 'M-24,24Q-16,-38 0,-54Q16,-38 24,24Z', '#F7A3B8'); }) };
  },
  tiger: () => ({
    strokes: [...B([[-122, -14], [-96, -8], [-64, 2]], C.ink, 10), ...B([[-116, 26], [-92, 25], [-62, 22]], C.ink, 10)],
    base(c, k) { c.globalAlpha *= 0.7 * k; for (const s of [-1, 1]) oval(c, s * 88, 8, 52, 60, C.orange); c.globalAlpha /= 0.7; oval(c, -17, 25, 27, 20, '#fff'); oval(c, 17, 25, 27, 20, '#fff'); },
    front(c, k) { snout(c, k, C.ink); },
    top: ears((c) => { circ(c, 0, -14, 44, C.orange); circ(c, 0, -8, 25, '#FFE3C2'); line(c, 'M-26,-46L-14,-34M26,-46L14,-34', C.ink, 8); }),
  }),
  bunny() {
    const col = pick([C.pink, C.purple, C.blue]);
    return {
      strokes: [...B([[-28, 10], [-72, 2], [-116, -8]], col, 8), ...B([[-28, 22], [-70, 28], [-112, 40]], col, 8)],
      front(c, k) { snout(c, k); at(c, 0, 42, k, () => { box(c, -13, 0, 12, 19, 4, '#fff'); box(c, 1, 0, 12, 19, 4, '#fff'); line(c, 'M0,2L0,17', '#D9CFE0', 2); }); },
      top: ears((c) => { c.translate(-26, 0); oval(c, 0, -34, 32, 66, '#fff'); oval(c, 0, -30, 16, 46, '#F7A3B8'); }),
    };
  },
  puppy: () => ({
    strokes: [[ring(55, -29, 45, 48), C.brown, 11], ...B([[-3, 20], [-20, 30], [-44, 20]], C.brown, 8)], fill: 0.75,
    extra(c, k) { for (const s of [-1, 1]) for (const [x, y] of [[34, 8], [48, 2], [46, 14]]) circ(c, s * x, y, 2.6 * k, C.brown); },
    front(c, k) { snout(c, k, C.ink, 1.2); at(c, 0, 40, k, () => { fill(c, 'M-13,0L13,0L13,16Q13,30 0,30Q-13,30 -13,16Z', '#F2637E'); line(c, 'M0,3L0,18', '#C94560', 3); }); },
    top: ears((c) => { c.translate(18, 30); fill(c, 'M-40,-30Q0,-70 34,-20Q62,50 34,96Q10,112 -4,70Q-14,20 -40,-30Z', C.brown); }),
  }),
  panda: () => ({
    strokes: [[ring(-55, -27, 38, 44), C.ink, 11], [ring(55, -27, 38, 44), C.ink, 11], ...B([[-2, 16], [-14, 24], [-32, 18]], C.ink, 7)], fill: 0.85,
    base(c, k) { c.globalAlpha *= 0.55 * k; oval(c, 0, -30, 140, 130, '#fff'); }, front(c, k) { snout(c, k, C.ink); },
    top: ears((c) => { circ(c, 0, -14, 46, C.ink); circ(c, 0, -10, 22, '#6A5A7A'); }),
  }),
  butterfly() {
    const [a, b] = shuffle(['purple', 'blue', 'pink', 'orange', 'green']).map((k) => C[k]);
    return { strokes: B([[-7, -14], [-18, -73], [-81, -83], [-121, -51], [-103, -7], [-77, 15], [-26, 11], [-7, -8]], a, 11), fill: 0.45, extra(c, k) { for (const s of [-1, 1]) { circ(c, s * 100, -46, 8 * k, b); circ(c, s * 74, -66, 6 * k, b); circ(c, s * 66, 6, 6 * k, b); } line(c, 'M0,-6L0,-52M0,-52Q-6,-70 -18,-76M0,-52Q6,-70 18,-76', C.ink, 6 * k); } };
  },
  stars() {
    const [a, b] = shuffle(['yellow', 'blue', 'green', 'purple']).map((k) => C[k]), r = pick([C.red, C.pink]);
    return { strokes: [[star(55, -29, 62), a, 12], [[[-89, 34], [-103, 10], [-85, -2], [-69, 12], [-53, -2], [-35, 10], [-51, 34], [-69, 50], [-89, 34]], r, 11]], fill: 0.5, extra(c, k) { for (const [x, y] of [[104, 26], [84, 44], [-104, -52]]) at(c, x, y, k, () => fill(c, starPath(12), b)); } };
  },
  hero() {
    const col = C[pick(['red', 'blue', 'green', 'purple'])];
    return {
      strokes: [[[[0, -48], [-50, -72], [-116, -66], [-108, -16], [-62, 8], [-20, -8], [0, -16], [20, -8], [62, 8], [108, -16], [116, -66], [50, -72], [0, -48]], col, 11], [[[-26, 58], [0, 66], [26, 58]], C.yellow, 8]], fill: 0.85,
      extra(c, k) { for (const s of [-1, 1]) at(c, s * 98, -2, k, () => fill(c, starPath(15), C.yellow)); },
    };
  },
  pirate: () => ({
    strokes: [[[[-4, 14], [-34, 12], [-66, 22], [-94, 8], [-88, -8]], C.ink, 10], [[[4, 14], [34, 12], [66, 22], [94, 8], [88, -8]], C.ink, 10], [ring(55, -29, 38, 36), C.ink, 11]],
    front(c, k) { c.globalAlpha *= k; oval(c, 55, -29, 41, 39, C.ink); at(c, 55, -29, 0.8, () => { circ(c, 0, -4, 14, '#fff'); box(c, -8, 4, 16, 12, 3, '#fff'); circ(c, -5, -5, 4, C.ink); circ(c, 5, -5, 4, C.ink); }); },
    top(c, k) { at(c, 0, -60, k, () => { fill(c, 'M120,-14Q168,-10 176,34Q150,30 132,8Q140,40 122,58Q110,20 112,-6Z', shade(C.red, -0.2)); fill(c, 'M-138,6Q-142,-138 0,-140Q142,-138 138,6Q0,-58 -138,6Z', C.red); for (const [x, y] of [[-92, -56], [-44, -96], [10, -72], [58, -104], [96, -50]]) circ(c, x, y, 10, '#fff'); }); },
  }),
  flowers() {
    const [a, b, d] = shuffle(['pink', 'purple', 'orange', 'blue', 'red']).map((k) => C[k]);
    const petals = (cx, cy) => Array.from({ length: 41 }, (_, i) => { const t = (i / 40) * TAU, q = 34 * (0.74 + 0.26 * Math.cos(t * 5)); return [cx + Math.sin(t) * q, cy - Math.cos(t) * q]; });
    return {
      strokes: [[petals(-82, 12), a, 8], [petals(82, 12), b, 8]], fill: 0.6, front(c, k) { for (const s of [-1, 1]) { circ(c, s * 82, 12, 10 * k, C.yellow); at(c, s * 50, 40, k, () => oval(c, 0, 0, 14, 7, C.green, s * -0.5)); } },
      top(c, k) { for (let i = 0; i < 7; i++) { const t = (i / 6 - 0.5) * 2.1, x = Math.sin(t) * 138, y = -44 - Math.cos(t) * 128; oval(c, x + 16, y + 10, 18 * k, 9 * k, C.green, t); flower(c, x, y, 1.05 * k, [a, b, d, '#fff'][i % 4]); } },
    };
  },
  rainbow() {
    const arc = (r) => Array.from({ length: 9 }, (_, i) => { const a = Math.PI + (i / 8) * Math.PI; return [80 + Math.cos(a) * r, 32 + Math.sin(a) * r]; });
    return {
      strokes: [[arc(46), C.red, 11], [arc(34), C.yellow, 11], [arc(22), C.blue, 11], [ring(-82, 10, 20), C.yellow, 9]], fill: 0.9, only: 3,
      extra(c, k) { for (const x of [46, 114]) at(c, x, 38, k, () => { circ(c, -10, 2, 10, '#fff'); circ(c, 2, -4, 12, '#fff'); circ(c, 12, 3, 9, '#fff'); }); at(c, -82, 10, k, () => { for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); line(c, 'M0,-28L0,-38', C.orange, 6); } }); },
    };
  },
  clown() {
    const [a, b] = shuffle(['blue', 'green', 'purple']).map((k) => C[k]);
    return {
      strokes: [[ring(-84, 14, 26), C.red, 10], [ring(84, 14, 26), C.red, 10], ...B([[-55, -84], [-78, -50], [-55, 10], [-32, -50], [-55, -84]], a, 8)], fill: 0.6,
      front(c, k) { circ(c, 0, 0, 22 * k, C.red); circ(c, -7, -8, 6 * k, '#FFB3AC'); },
      top(c, k) { for (const s of [-1, 1]) for (const [x, y, r] of [[128, -96, 40], [152, -52, 38], [140, -8, 32]]) circ(c, s * x, y, r * k, y === -52 ? b : C.orange); at(c, 14, -158, k * 0.85, () => { fill(c, 'M-40,14L0,-84L40,14Q0,28 -40,14Z', b); circ(c, 0, -86, 13, C.yellow); circ(c, -6, -14, 8, C.yellow); circ(c, 12, -4, 7, C.yellow); }, 0.12); },
    };
  },
  disguise() {
    const col = C[pick(['red', 'blue', 'green', 'purple'])], hair = pick([C.ink, C.brown, C.orange]);
    return { strokes: [[ring(-55, -29, 42), col, 10], [ring(55, -29, 42), col, 10], ...B([[-3, 15], [-32, 10], [-62, 24], [-92, 14], [-98, -4]], hair, 13)], extra(c, k) { line(c, 'M-13,-32Q0,-42 13,-32M-96,-34L-124,-42M96,-34L124,-42', col, 10 * k); }, front(c, k) { c.globalAlpha *= 0.28 * k; circ(c, -55, -29, 40, col); circ(c, 55, -29, 40, col); } };
  },
};
const nextDesign = deck(Object.keys(DESIGNS));

export function paintRound(lv, sc) {
  const kid = closeUp(sc.app, 2.15, 545, { who: sc.g.guest }), art = painter(sc), S = kid.size, to = rel(kid), d = DESIGNS[sc.g.design ?? nextDesign()](), skin = facePath(kid);
  const [nx, ny] = kid.def.anchors.nose.at, tool = TOOLS[pick(Object.keys(TOOLS))];
  const strokes = d.strokes.map(([pts, col, w]) => ({ track: Track.through(pts.map(([x, y]) => to(x, y))), col, w }));
  const lines = glue(kid, (c) => {
    c.lineCap = c.lineJoin = 'round';
    strokes.forEach((st, i) => {
      if (d.fill && sc.done && i >= (d.only ?? 0) && dist(d.strokes[i][0][0][0], d.strokes[i][0][0][1], ...d.strokes[i][0].at(-1)) < 12) { c.save(); c.globalAlpha *= d.fill * sc.done; c.beginPath(); st.track.trace(c); c.fillStyle = st.col; c.fill(); c.restore(); }
      if (st.s > 1) tool.ink(c, () => { c.beginPath(); st.track.trace(c, 0, st.s); }, st.col, st.w * S);
    });
  });
  const layer = (name) => (c) => { if (!sc.done || !d[name]) return; c.save(); c.translate(nx, ny); d[name](c, Math.min(1, sc.done)); c.restore(); };
  const base = layer('base'), extra = layer('extra');
  kid.hooks.paint = (c) => { c.save(); c.translate(nx, ny); c.clip(skin); c.translate(-nx, -ny); base(c); lines(c); extra(c); c.restore(); };
  kid.hooks.face = layer('front'); kid.hooks.top = layer('top');
  sc.g.look = kid.hooks;
  return {
    done: 0, kid, kids: [kid, art], strokes, snd: 'brush', step: 40, reach: 170, pause: 2.6,
    path: (c, st, i) => { if (i >= sc.cur) { c.globalAlpha = i === sc.cur ? 1 : 0.45; dots(c, st, '#fff', 8, 30); c.globalAlpha = 1; } },
    over2: (c) => art.draw(c),
    tool: (c, h, st) => put(c, tool.sprite(st.col), ...tool.off, { scale: 1.1, lift: 14 }),
    finish: () => { sc.tween(sc, { done: 1 }, 0.5); sfx.sparkle(); art.play('cheer'); return 0.6; },
  };
}

// ---- make-up: rub it on. Every round takes three parts of the face, and one way to do each of them.
//   spots: [x, y, r] from the nose. draw(c, k, x, y, i): what it looks like at strength k.
//   over: covers the skin's own blush and nose; without it the paint goes under them.
const MAKEUP = {
  cheeks: [
    () => { const col = pick(['#F2637E', '#F58A2C', '#E85FA8', '#B565D9']); return { tool: thing('puff', C.red, shade(col, 0.55)), spots: [[-79, 11, 32], [79, 11, 32]], fx: { kind: 'puff', color: shade(col, 0.5), speed: 120, g: -40, size: 16 }, draw(c, k, x, y) { c.globalAlpha *= 0.62 * k; oval(c, x, y, 34 * (0.6 + 0.4 * k), 26 * (0.6 + 0.4 * k), col); } }; },
    () => { const col = pick(KEYS.filter((k) => k !== 'yellow')); return { tool: thing('brush', col), spots: [[-79, 12, 32], [79, 12, 32]], fx: { kind: 'star', color: [C[col], '#fff'], speed: 200, size: 13 }, over: true, draw(c, k, x, y) { at(c, x, y, 0.4 + 0.75 * k, () => { c.globalAlpha *= k; fill(c, HEART, C[col]); }); } }; },
    () => ({ tool: thing('brush', C.brown), spots: [[-79, 8, 32], [79, 8, 32]], draw(c, k, x, y) { [[-22, -4], [-6, -12], [10, -5], [-12, 8], [4, 7], [20, 9]].forEach(([dx, dy], i) => circ(c, x + dx, y + dy, 4.2 * clamp(k * 6 - i, 0, 1), '#A8623C')); } }),
    () => { const col = pick(['pink', 'purple', 'blue', 'orange']); return { tool: thing('brush', col), spots: [[-80, 12, 32], [80, 12, 32]], over: true, draw(c, k, x, y) { c.globalAlpha *= k; flower(c, x, y, 0.4 + 0.55 * k, C[col]); } }; },
  ],
  lips: [
    () => { const col = pick(['#D7263D', '#C2367A', '#F0609E', '#8A56C2', '#F07A2C', '#3B7DD8']); return { tool: thing('lipstick', col), spots: [[0, 32, 28]], lips: col }; },
  ],
  eyes: [
    () => { const col = pick(['blue', 'purple', 'green', 'pink', 'orange']); return { tool: thing('brush', col), spots: [[-55, -50, 28], [55, -50, 28]], fx: { kind: 'star', color: [C[col], '#fff'], speed: 220, size: 13 }, draw(c, k, x, y) { c.globalAlpha *= 0.75 * k; oval(c, x, y + 2, 34, 23, C[col]); } }; },
    () => { const [a, b] = shuffle(['blue', 'pink', 'yellow', 'green']).map((k) => C[k]); return { tool: TOOLS.glitter.sprite(a), spots: [[-55, -48, 30], [55, -48, 30]], fx: { kind: 'star', color: [a, b, '#fff'], speed: 240, size: 15 }, draw(c, k, x, y, i) { const s = i ? 1 : -1; [[-26, 2], [-10, -14], [10, -16], [28, -6], [44, 12], [48, 34]].forEach(([dx, dy], j) => at(c, x + dx * s, y + dy, clamp(k * 6 - j, 0, 1), () => fill(c, starPath(j % 2 ? 9 : 12), j % 2 ? a : b))); } }; },
    () => { const [a, b, d] = shuffle(KEYS); return { tool: thing('gem', a), spots: [[-108, -30, 28], [108, -30, 28]], fx: { kind: 'star', color: '#fff', speed: 260, size: 14 }, draw(c, k, x, y) { [[0, 0, 0.32, a], [4, -28, 0.22, b], [2, 26, 0.22, d]].forEach(([dx, dy, s, col], j) => put(c, thing('gem', col), x + Math.sign(x) * -dx, y + dy, { scale: s * clamp(k * 3 - j, 0.01, 1), lift: 0 })); } }; },
  ],
  nose: [
    () => { const col = pick(['red', 'pink', 'blue', 'orange']); return { tool: thing('brush', col), spots: [[0, 0, 26]], over: true, draw(c, k) { c.globalAlpha *= 0.9 * k; oval(c, 0, 0, 19 * (0.5 + 0.5 * k), 16 * (0.5 + 0.5 * k), C[col]); } }; },
    () => ({ tool: thing('brush', C.ink), spots: [[0, 4, 34]], over: true, draw(c, k) { c.globalAlpha *= k; snout(c, 1); for (const s of [-1, 1]) line(c, `M${s * 26},12L${s * (26 + 40 * k)},6M${s * 26},22L${s * (26 + 40 * k)},26`, C.ink, 5); } }),
  ],
};
const makers = Object.fromEntries(Object.entries(MAKEUP).map(([k, v]) => [k, deck(v)]));

export function makeupRound(lv, sc) {
  const kid = closeUp(sc.app, 2.15, 545, { who: sc.g.guest }), art = painter(sc), to = rel(kid), skin = facePath(kid), A = kid.def.anchors, [nx, ny] = A.nose.at;
  const parts = shuffle(['cheeks', 'eyes', pick(['lips', 'lips', 'nose'])]).map((n) => makers[n]()());
  const phases = parts.map((p) => ({ part: p, tool: p.tool, snd: 'brush', work: 460, fx: p.fx, spots: p.spots.map(([x, y, r]) => ({ ...to(x, y), r: r * kid.size, fx: x, fy: y })), end: () => art.play('giggle') }));
  const paint = (c, over) => { c.save(); c.translate(nx, ny); c.clip(skin); for (const p of phases) if (p.part.draw && !!p.part.over === over) p.spots.forEach((s, i) => { if (s.k > 0) { c.save(); p.part.draw(c, s.k, s.fx, s.fy, i); c.restore(); } }); c.restore(); };
  kid.hooks.paint = (c) => paint(c, false);
  kid.hooks.face = (c) => {
    paint(c, true);
    for (const p of phases) if (p.part.lips && p.spots[0].k > 0) {
      const col = p.part.lips; c.save(); c.globalAlpha *= p.spots[0].k; c.translate(...A.mouth.at);
      line(c, 'M-33,-11Q-14,-15 0,-9Q14,-15 33,-11Q30,20 0,22Q-30,20 -33,-11Z', col, 8);
      c.restore();
    }
  };
  sc.g.look = kid.hooks;
  return {
    kid, kids: [kid, art], phases,
    over2(c) {
      art.draw(c);
      if (sc.ph < phases.length) for (const s of sc.phase.spots) if (s.k < 1) { c.globalAlpha = 0.5 + 0.3 * Math.sin(sc.t * 5); c.beginPath(); c.arc(s.x, s.y, s.r + 6, 0, TAU); c.setLineDash([18, 18]); c.strokeStyle = '#fff'; c.lineWidth = 7; c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
    },
    finish: () => { art.play('cheer'); return 0.2; },
  };
}
// ---- free painting: no lines to follow, nothing to get right. The big tick ends it.
const STAMPS = { star: (c, col) => fill(c, starPath(24), col), heart: (c, col) => fill(c, HEART, col), flower: (c, col) => flower(c, 0, 0, 0.85, col), paw: (c, col) => { oval(c, 0, 8, 15, 12, col); for (const [x, y] of [[-17, -6], [-6, -16], [7, -16], [18, -5]]) circ(c, x, y, 6, col); } };
const PAINTS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'rainbow'];
const RES = 2.6, BOX = [-150, -175, 300, 275]; // the painting: pixels per face unit, and its place around the nose

export class Free extends Play {
  setup() {
    const kid = this.kid = closeUp(this.app, 2.15, 545, { who: this.g.guest }), skin = facePath(kid), [nx, ny] = kid.def.anchors.nose.at;
    this.art = painter(this, { x: 105, y: 990, scale: 0.4 }); this.kids = [kid, this.art];
    const cv = document.createElement('canvas'); cv.width = BOX[2] * RES; cv.height = BOX[3] * RES;
    const c = this.pic = cv.getContext('2d'); c.scale(RES, RES); c.translate(-BOX[0], -BOX[1]); c.lineCap = c.lineJoin = 'round';
    kid.hooks.paint = (k) => { k.save(); k.translate(nx, ny); k.clip(skin); k.drawImage(cv, ...BOX); k.restore(); };
    this.g.look = kid.hooks;
    this.col = pick(PAINTS.slice(0, 7)); this.with = 'brush'; this.marks = 0; this.run = 0; this.fingers = new Map(); this.flash = 0; this.hop = {};
    const grid = (names, x0, x1) => names.map((n, i) => ({ n, x: i % 2 ? x1 : x0, y: 205 + ((i / 2) | 0) * 140 }));
    this.paints = grid(PAINTS, 62, 186); this.tools = grid([...Object.keys(TOOLS), 'sponge', ...Object.keys(STAMPS)], W - 186, W - 62);
    this.ok = { x: W - 124, y: 850, r: 84 };
  }
  ink() { return this.col === 'rainbow' ? C[KEYS[Math.floor(this.run / 26) % KEYS.length]] : C[this.col]; }
  face(p) { const n = this.kid.at('nose'), s = this.kid.size; return { x: (p.x - n.x) / s, y: (p.y - n.y) / s }; }
  down(p) {
    const hit = (o, r = 66) => dist(p.x, p.y, o.x, o.y) < r, a = this.paints.find((o) => hit(o)), b = this.tools.find((o) => hit(o));
    if (this.marks && hit(this.ok, this.ok.r + 14)) { this.finish(); return; }
    if (a || b) { const o = a ?? b; if (a) this.col = a.n; else this.with = b.n; sfx.pick(); sfx.note((a ? this.paints : this.tools).indexOf(o) + (a ? 0 : 3), 0.15); this.hop[o.n] = 1; return; }
    const f = this.face(p), on = Math.abs(f.x) < 150 && f.y > -175 && f.y < 95;
    this.fingers.set(p.id, { ...f, gap: 0, new: true });
    if (on) { this.marks++; this.mark(this.fingers.get(p.id), f, true); } else if (this.kid.hit(p.x, p.y)) sfx.giggle();
  }
  move(p) { const o = this.fingers.get(p.id); if (o) this.mark(o, this.face(p)); }
  up(p) { this.fingers.delete(p.id); this.kid.face.eyes = undefined; }
  mark(o, f, first = false) {
    const c = this.pic, d = dist(o.x, o.y, f.x, f.y); if (d < 1.2 && !first) return;
    this.run += d; o.gap += d; const col = this.ink();
    this.kid.face.eyes = Math.abs(Math.abs(f.x) - 55) < 34 && Math.abs(f.y + 29) < 32 ? 'happy' : undefined; // eyes shut when it gets close
    if (STAMPS[this.with]) { if (first || o.gap > 46) { o.gap = 0; at(c, f.x, f.y, 1, () => STAMPS[this.with](c, col), rand(-0.3, 0.3)); sfx.pop(); this.sparks(f, col); } }
    else if (this.with === 'sponge') { if (first || o.gap > 9) { o.gap = 0; c.save(); c.globalAlpha = 0.3; for (let i = 0; i < 7; i++) circ(c, f.x + rand(-15, 15), f.y + rand(-15, 15), rand(4, 10), col); c.restore(); if (first || Math.random() < 0.2) sfx.brush(); } }
    else {
      TOOLS[this.with].ink(c, () => { c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(f.x + 0.01, f.y); }, col, this.with === 'glitter' ? 8 : 11);
      if (first || o.gap > 40) { o.gap = 0; sfx.brush(); if (this.with === 'glitter') this.sparks(f, col); }
    }
    o.x = f.x; o.y = f.y;
  }
  sparks(f, col) { const p = rel(this.kid)(f.x, f.y); this.burst(p.x, p.y, 5, { kind: 'star', color: [col, '#fff'], speed: 220, size: 13 }); }
  finish() { this.fingers.clear(); this.kid.face.eyes = undefined; this.flash = 1; this.tween(this, { flash: 0 }, 0.6); sfx.sparkle(); this.art.play('cheer'); this.win(2.6); }
  update(dt) { for (const k in this.hop) this.hop[k] = Math.max(0, this.hop[k] - dt * 3); }
  draw(c) {
    this.kid.draw(c); this.art.draw(c);
    const shown = this.col === 'rainbow' ? C[KEYS[Math.floor(this.t * 2) % KEYS.length]] : C[this.col];
    const button = (o, on, fn) => { const k = (on ? 1.12 : 0.94) + Math.sin((this.hop[o.n] ?? 0) * Math.PI) * 0.14; at(c, o.x, o.y, k, () => { circ(c, 0, 6, 58, 'rgba(45,20,70,.22)'); circ(c, 0, 0, 58, on ? '#fff' : 'rgba(255,253,246,.72)'); fn(); }); };
    for (const o of this.paints) button(o, o.n === this.col, () => { if (o.n !== 'rainbow') circ(c, 0, 0, 44, C[o.n]); else KEYS.forEach((k, i) => { c.fillStyle = C[k]; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 44, (i / 7) * TAU, ((i + 1) / 7) * TAU + 0.02); c.fill(); }); });
    for (const o of this.tools) button(o, o.n === this.with, () => { if (STAMPS[o.n]) at(c, 0, 0, 1.35, () => STAMPS[o.n](c, shown)); else if (o.n === 'sponge') { box(c, -36, -26, 72, 52, 16, shown); for (const [x, y, r] of [[-18, -8, 6], [6, -12, 4], [20, 6, 6], [-6, 10, 5]]) circ(c, x, y, r, shade(shown, -0.2)); } else put(c, TOOLS[o.n].sprite(shown), 0, 0, { scale: 0.5, lift: 0 }); });
    if (this.marks) at(c, this.ok.x, this.ok.y, 1 + Math.sin(this.t * 4) * 0.04, () => { circ(c, 0, 8, this.ok.r, 'rgba(45,20,70,.25)'); circ(c, 0, 0, this.ok.r, '#FFFDF6'); circ(c, 0, 0, this.ok.r - 12, C.green); line(c, 'M-32,2L-10,26L34,-24', '#fff', 18); });
    if (this.flash > 0) { c.globalAlpha = this.flash * 0.8; c.fillStyle = '#fff'; c.fillRect(-200, 0, W + 400, H); c.globalAlpha = 1; }
  }
  hint() {
    if (this.over) return null;
    if (this.marks >= 3) return [{ x: this.ok.x, y: this.ok.y }];
    const to = rel(this.kid), s = this.marks % 2 ? 1 : -1;
    return [[50, 8], [78, -4], [100, 14], [78, 30], [54, 14]].map(([x, y]) => to(x * s, y));
  }
}

// ---- who gets painted? Four faces, tap one.
export class Choose extends Play {
  begin() {
    this.idle = 1.5; const gap = Math.min(330, W / 4);
    this.r = gap * 0.45;
    this.faces = shuffle(FAMILY).map((d, i) => { const k = this.app.kid({ who: d.id, x: 0, y: 0, head: this.r / 172 }); k.y = 26 - k.at('nose').y; return { id: d.id, k, x: W / 2 + (i - 1.5) * gap, y: 540, born: 0, hop: 0 }; });
    this.kids = this.faces.map((f) => f.k); this.picked = null;
    this.faces.forEach((f, i) => this.after(0.25 + i * 0.12, () => { this.tween(f, { born: 1 }, 0.5, ease.back); sfx.note(i, 0.14); }));
    this.after(1.4, () => this.faces.forEach((f, i) => this.after(i * 0.25, () => f.k.play('wave'))));
  }
  down(p) {
    const f = !this.picked && this.faces.find((o) => dist(p.x, p.y, o.x, o.y) < this.r + 20);
    if (!f) { sfx.squeak(); return; }
    this.picked = f; sfx.yes(); f.k.play('cheer'); this.burst(f.x, f.y - 60, 24, { kind: 'star' }); this.tween(f, { hop: 1 }, 0.5, ease.lin);
    this.after(0.55, () => this.app.play(this.g, f.x, f.y, f.id));
  }
  draw(c) {
    for (const f of this.faces) at(c, f.x, f.y, Math.max(0.01, f.born) * (1 + Math.sin(f.hop * Math.PI) * 0.15) * (this.picked && this.picked !== f ? 0.9 : 1), () => {
      circ(c, 0, 10, this.r, 'rgba(45,20,70,.25)'); circ(c, 0, 0, this.r, '#FFFDF6'); circ(c, 0, 0, this.r - 12, '#8FC1F2');
      c.save(); c.beginPath(); c.arc(0, 0, this.r - 12, 0, TAU); c.clip(); f.k.draw(c, { shadow: false }); c.restore();
    });
    if (this.g.sign) at(c, W / 2, 215 + Math.sin(this.t * 3) * 10, 1.2, () => this.g.sign(c, this.t));
    else put(c, thing('brush', KEYS[Math.floor(this.t * 1.5) % KEYS.length]), W / 2, 220 + Math.sin(this.t * 3) * 10, { scale: 1.5, rot: Math.sin(this.t * 4) * 0.2 });
  }
  hint() { return this.picked ? null : [{ x: this.faces[0].x, y: this.faces[0].y }]; }
}
