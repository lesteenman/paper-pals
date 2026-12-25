// The muddy unicorn: it jumps in a mud pool until it is brown all over, and then it wants a wash.
// Soap, rinse, blow-dry, brush; in the second round it also gets clips in its mane.
// The steps run on Care (routine.js). Unicorn offers what Care and the party use of a character.
import { W, H, TAU, clamp, lerp, rand, dist, shuffle, ease } from './core.js';
import { C, P, Backdrop, shade, fill, line, circ, oval, box, paper, put, sprite, starPath } from './art.js';
import { sfx } from './audio.js';
import { thing, SHAPES } from './props.js';
import { care } from './bathroom.js';
import { Care } from './routine.js';
import { TICK } from './meter.js';

const MUD = '#80512E', MUD2 = '#9A683E', MUD3 = '#5F3A20', WATER = '#9ADCF7';
const COATS = [
  { coat: '#FFF3F7', nose: '#FBC9D8', mane: ['#F277A8', '#8A56C2', '#5BB8E8'] },
  { coat: '#C9EEE4', nose: '#F9D9C4', mane: ['#F58A2C', '#FFC93C', '#F277A8'] },
  { coat: '#E2D5F8', nose: '#F9CFE0', mane: ['#3FB5B0', '#FFD65C', '#F0716F'] },
];

// ---- the unicorn, 690 high with its feet on 0,0 and facing right
const BODY = 'M-196,-226C-206,-316 -130,-338 -30,-326C20,-322 50,-360 60,-420L190,-380C190,-330 180,-290 164,-250C160,-170 100,-124 -10,-124C-130,-124 -188,-146 -196,-226Z';
const leg = (x) => `M${x - 36},-200L${x + 36},-200L${x + 33},-14Q${x + 33},0 ${x + 20},0L${x - 20},0Q${x - 33},0 ${x - 33},-14Z`;
const LEGS = { near: [-132, 98], far: [-68, 40] };
const HEAD = 'M150,-572C226,-572 272,-520 274,-452C296,-424 288,-348 236,-326C200,-314 150,-314 116,-334C60,-352 34,-400 34,-452C36,-522 78,-572 150,-572Z';
const HOOF = (x) => `M${x - 34},-38L${x + 34},-38L${x + 33},-14Q${x + 33},0 ${x + 20},0L${x - 20},0Q${x - 33},0 ${x - 33},-14Z`;
let solid; // body and near legs in one path, to keep the mud inside the outline
const outline = () => { if (!solid) { solid = new Path2D(BODY); for (const x of LEGS.near) solid.addPath(new Path2D(leg(x))); } return solid; };

/** Hair: from a root, by a bend, to a tip, about `w` wide. */
const LOCKS = [
  ...[[-178, -262, -330, -330, -330, -120, 50], [-178, -256, -286, -330, -282, -70, 54], [-176, -248, -246, -290, -226, -86, 46]].map((a) => [...a, 'tail']),
  ...[[52, -360, -40, -350, -46, -232, 50], [46, -410, -66, -408, -84, -290, 54], [48, -460, -70, -476, -102, -354, 56], [62, -510, -56, -548, -98, -428, 56], [92, -548, -6, -616, -66, -510, 54]].map((a) => [...a, 'mane']),
  ...[[158, -566, 232, -588, 246, -508, 40], [160, -568, 70, -610, 62, -490, 52]].map((a) => [...a, 'fringe']),
].map(([x0, y0, x1, y1, x2, y2, w, part], i) => ({ x0, y0, x1, y1, x2, y2, w, part, i }));
const bend = (l, t) => ({ x: (1 - t) ** 2 * l.x0 + 2 * t * (1 - t) * l.x1 + t * t * l.x2, y: (1 - t) ** 2 * l.y0 + 2 * t * (1 - t) * l.y1 + t * t * l.y2 });

const N = 14;
for (const l of LOCKS) l.bones = Array.from({ length: N + 1 }, (_, j) => { // points along it, with the direction across
  const t = j / N, p = bend(l, t), q = bend(l, Math.min(1, t + 0.05)), r = bend(l, Math.max(0, t - 0.05)), d = dist(q.x, q.y, r.x, r.y) || 1;
  return { t, ...p, nx: -(q.y - r.y) / d, ny: (q.x - r.x) / d, e: l.w * (0.42 + 0.3 * Math.sin(Math.PI * t)) * Math.sqrt(Math.max(0, 1 - t ** 3)) };
});

const mix = (a, b, k) => { const p = (h, s) => (parseInt(h.slice(1), 16) >> s) & 255; return `rgb(${[16, 8, 0].map((s) => Math.round(lerp(p(a, s), p(b, s), k))).join()})`; };
/** Every spot that can be muddy, soapy or wet: a grid over the coat, and a few along each lock of hair. */
function makeSpots() {
  const out = [], gap = 56, inOval = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
  const head = (x, y) => inOval(x, y, 154, -446, 112, 118) && ![[112, -455], [212, -455]].some(([ex, ey]) => dist(x, y, ex, ey) < 40) && !(y > -385 && x > 120);
  const body = (x, y) => inOval(x, y, -20, -226, 176, 100) || (x > 62 && x < 170 && y > -345 && y < -240) || (y > -190 && y < -16 && LEGS.near.some((l) => Math.abs(x - l) < 34));
  for (let y = -560, r = 0; y < -10; y += gap * 0.86, r++) for (let x = -210 + (r % 2) * gap * 0.5; x < 290; x += gap) {
    const part = head(x, y) ? 'head' : body(x, y) ? 'body' : null;
    if (part) out.push({ x: x + rand(-4, 4), y: y + rand(-4, 4), part });
  }
  for (const l of LOCKS) for (const t of [0.4, 0.85]) out.push({ ...bend(l, t), part: 'hair', lock: l.i });
  // Mud climbs: the legs first, the ears last.
  out.map((q) => [q, -q.y + rand(-90, 90)]).sort((a, b) => a[1] - b[1]).forEach(([q], i, a) => { q.rank = i / a.length; });
  for (const q of out) { q.seed = rand(9); q.size = rand(0.9, 1.2); }
  return out;
}

/** Mud and suds are small pictures, copied to each spot: far cheaper than drawing every bubble. */
const BLOBS = {
  mud: (c, col) => { oval(c, 0, 0, 45, 39, col); circ(c, -26, 14, 21, col); circ(c, 24, -16, 23, col); },
  suds: (c, col) => { for (const [x, y, r] of [[-12, -4, 30], [21, 8, 24], [2, 21, 21], [14, -21, 19]]) circ(c, x, y, r, col); if (col === '#FFFFFF') { circ(c, -17, -9, 10, '#E3F1FB'); circ(c, 25, 5, 7, '#E3F1FB'); } },
};
const blob = (kind, col) => sprite(`unicorn|${kind}|${col}`, 110, (c) => BLOBS[kind](c, col));
const stamp = (c, s, x, y, k) => { const f = s.full * k; c.drawImage(s.img, x - f / 2, y - f / 2, f, f); };

export class Unicorn {
  constructor({ look = COATS[0], x = 0, y = 0, scale = 1 } = {}) {
    Object.assign(this, { look, x, y, size: scale, t: rand(9), hop: 0, squash: 0, face: {}, action: null, gaze: { x: 0, y: 0 }, target: null, wind: 0, blow: 0, foamT: 0 });
    this.spots = makeSpots();
    this.mud = 0; // how far the mud has come, 0 to 1
    const on = () => this.spots.map((q) => ({ x: q.x, y: q.y, seed: q.seed, k: 0 }));
    this.soap = on(); this.rinse = on(); this.dry = on(); this.comb = on();
    this.hairSpots = LOCKS.map((l) => this.spots.flatMap((q, i) => (q.lock === l.i ? [i] : [])));
  }
  get m() { return { head: [this.size, 0, 0, this.size, this.x, this.y] }; }
  at(p) { const q = { mouth: [186, -352], nose: [186, -385], hairTop: [130, -575] }[p] ?? p; return { x: this.x + q[0] * this.size, y: this.y + q[1] * this.size }; }
  hit(x, y) { const u = (x - this.x) / this.size, v = (y - this.y) / this.size; return u > -330 && u < 300 && v > -690 && v < 10; }
  lookAt(p) { this.target = p; }
  play(name) { this.action = { name, t: 0, dur: { nod: 0.7, giggle: 0.9, shake: 0.9, cheer: 1.7, dance: 1e9 }[name] ?? 1 }; }
  update(dt) {
    this.t += dt;
    if (this.action && (this.action.t += dt) > this.action.dur) this.action = null;
    let gx = 0, gy = 0;
    if (this.target) { const e = this.at([160, -455]), d = dist(this.target.x, this.target.y, e.x, e.y) || 1, k = Math.min(1, d / 150); gx = (this.target.x - e.x) / d * k; gy = (this.target.y - e.y) / d * k; }
    const s = Math.min(1, dt * 9); this.gaze.x = lerp(this.gaze.x, gx, s); this.gaze.y = lerp(this.gaze.y, gy, s); this.blow = lerp(this.blow, this.wind, Math.min(1, dt * 6));
  }
  muddy(i) { return clamp((this.mud * 1.06 - this.spots[i].rank) * 9, 0, 1) * (1 - this.soap[i].k * 0.75) * (1 - this.rinse[i].k); }
  wet(i) { return this.rinse[i].k * (1 - this.dry[i].k); }
  foam(i) { return this.soap[i].k * (1 - this.rinse[i].k); }

  lock(c, l) {
    const ids = this.hairSpots[l.i], avg = (f) => ids.reduce((v, i) => v + f(i), 0) / ids.length;
    const mud = avg((i) => this.muddy(i)), wet = avg((i) => this.wet(i)), mess = this.mud * (1 - avg((i) => this.comb[i].k)), fluff = mess * avg((i) => this.dry[i].k);
    const sway = Math.sin(this.t * 2.2 + l.i * 0.7) * 7 + this.blow * (-46 + Math.sin(this.t * 21 + l.i * 2) * 20), side = [], back = [], mid = [];
    const w = 1 - wet * 0.38 + fluff * 0.22;
    l.bones.forEach(({ t, nx, ny, e: e0, ...p }, j) => {
      const off = mess * (1 - wet * 0.6) * t * (Math.sin(t * 15 + l.i * 2.3) * 17 + Math.sin(t * 31 + l.i) * 6), curl = (1 - mess) * (1 - wet) * Math.sin(t * 5.4) * -9;
      const x = p.x + nx * (off + curl) + sway * t * t, y = p.y + ny * (off + curl) + wet * t * t * 26, e = w * e0 * (1 + mess * 0.24 * (j % 2 ? 1 : -1));
      side.push([x + nx * e, y + ny * e]); back.unshift([x - nx * e, y - ny * e]); mid.push([x + nx * e * 0.35, y + ny * e * 0.35]);
    });
    const base = this.look.mane[l.i % 3], col = mix(base, MUD, Math.round(mud * 12) / 12 * 0.93), pts = [...side, ...back];
    const trace = () => { c.beginPath(); const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = m(pts[pts.length - 1], pts[0]); c.moveTo(...s); pts.forEach((p, i) => c.quadraticCurveTo(...p, ...m(p, pts[(i + 1) % pts.length]))); c.closePath(); };
    trace(); c.save(); c.translate(0, 6); c.fillStyle = 'rgba(45,20,70,.16)'; c.fill(); c.restore();
    c.fillStyle = wet > 0.05 ? mix(base, '#2d1446', wet * 0.22) : col; c.fill();
    if (mud < 0.4) { c.beginPath(); mid.slice(2, 10).forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.lineCap = c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = `rgba(255,255,255,${(0.16 + 0.4 * (1 - mess)) * (1 - mud * 2.5)})`; c.stroke(); }
  }
  blobs(c, part) {
    for (const [pic, dy] of [[blob('mud', MUD3), 5], [blob('mud', MUD), 0]]) this.spots.forEach((q, i) => {
      const k = q.part === part ? this.muddy(i) : 0;
      if (k > 0.03) stamp(c, pic, q.x, q.y + dy, q.size * Math.min(1, k * 1.3));
    });
    this.spots.forEach((q, i) => { const k = q.part === part && i % 3 === 0 ? this.muddy(i) : 0; if (k > 0.03) oval(c, q.x - 9, q.y - 10, 11 * k, 9 * k, MUD2, q.seed); });
  }
  suds(c, parts) {
    for (const [pic, dy] of [[blob('suds', '#BCD5E8'), 6], [blob('suds', '#FFFFFF'), 0]]) this.spots.forEach((q, i) => {
      const k = parts.includes(q.part) ? this.foam(i) : 0;
      if (k > 0.03) stamp(c, pic, q.x, q.y + dy + Math.sin(this.t * 2 + q.seed * 3) * 2, q.size * Math.min(1, 0.3 + k));
    });
    this.spots.forEach((q, i) => { if (!parts.includes(q.part) || i % 2) return; const k = this.wet(i); if (k < 0.1) return; c.save(); c.translate(q.x, q.y + Math.sin(this.t * 1.5 + q.seed) * 4); c.scale(0.2 * k, 0.2 * k); fill(c, 'M0,-74C40,-24 56,0 56,24C56,54 30,72 0,72C-30,72 -56,54 -56,24C-56,0 -40,-24 0,-74Z', '#6FC3EA'); circ(c, -18, 24, 13, '#fff'); c.restore(); });
  }
  draw(c) {
    const { coat, nose } = this.look, dark = shade(coat, -0.13), a = this.action, t = this.t;
    let dy = -Math.sin(this.hop * Math.PI) * 250, rot = 0, tilt = Math.sin(t * 1.7) * 0.012, sq = this.squash, happy = this.face.eyes === 'happy';
    if (a) {
      const k = a.t / a.dur;
      if (a.name === 'nod') tilt += Math.sin(k * TAU) * 0.09;
      else if (a.name === 'giggle') { tilt += Math.sin(a.t * 24) * 0.035; happy = true; } else if (a.name === 'shake') { tilt += Math.sin(a.t * 38) * 0.09 * (1 - k); rot += Math.sin(a.t * 38) * 0.02 * (1 - k); happy = true; } else { const j = Math.abs(Math.sin(a.t * 5.5)); dy -= j * 42; sq += (0.35 - j) * 0.12; rot = Math.sin(a.t * 5.5) * 0.05; happy = Math.sin(a.t * 2) > -0.3; }
    }
    const air = -dy, z = this.size;
    oval(c, this.x - 10 * z, this.y + 2, 210 * z * (1 - Math.min(0.4, air / 700)), 26 * z, 'rgba(45,20,70,.18)');
    c.save(); c.translate(this.x, this.y + dy * z); c.rotate(rot); c.scale(z * (1 + sq * 0.6), z * (1 - sq));
    const caked = clamp(this.mud * 1.6, 0, 1) * (1 - this.mean('soap')) * 0.94, earMud = clamp(this.mud * 3 - 2, 0, 1) * (1 - this.mean('soap')) * 0.94;
    const run = air > 5 ? clamp(air / 200, 0, 1) : 0, limb = (x, col, swing) => { c.save(); c.translate(x, -190); c.rotate(swing); c.translate(-x, 190); fill(c, leg(x), col); fill(c, HOOF(x), mix(col === coat ? '#FFC93C' : '#DFAF45', col === coat ? MUD : MUD3, caked)); c.restore(); };
    for (const l of LOCKS) if (l.part === 'tail') this.lock(c, l);
    LEGS.far.forEach((x, i) => limb(x, mix(coat, MUD3, Math.min(1, caked + 0.12)), (i ? -0.5 : 0.5) * run));
    fill(c, BODY, coat); LEGS.near.forEach((x, i) => limb(x, coat, (i ? -0.7 : 0.6) * run));
    fill(c, 'M-140,-150C-90,-124 60,-124 120,-160C70,-140 -60,-138 -140,-150Z', dark);
    for (const [x, y, r] of [[-140, -276, 13], [-112, -296, 9], [-104, -262, 10]]) circ(c, x, y, r, dark);
    if (!run) { c.save(); c.clip(outline()); this.blobs(c, 'body'); c.restore(); } else this.blobs(c, 'body');
    // The head turns a little around the neck.
    c.save(); c.translate(110, -340); c.rotate(tilt); c.translate(-110, 340);
    this.suds(c, ['body']);
    for (const l of LOCKS) if (l.part === 'mane') this.lock(c, l);
    const ear = (x, s) => { c.save(); c.translate(x, -540); c.scale(s, 1); c.rotate(-0.25 + Math.max(0, Math.sin(t * 1.3 + x)) ** 20 * 0.25); fill(c, 'M-34,10C-44,-40 -30,-78 -8,-96C22,-70 34,-30 28,14Z', mix(coat, MUD, earMud)); fill(c, 'M-18,4C-24,-30 -16,-54 -6,-66C10,-46 16,-20 14,6Z', mix(nose, MUD3, earMud)); c.restore(); };
    ear(80, 1); ear(232, -1);
    c.save(); c.translate(0, 7); fill(c, HEAD, 'rgba(45,20,70,.13)'); c.restore(); fill(c, HEAD, coat);
    c.save(); c.clip(P(HEAD)); this.blobs(c, 'head'); c.restore();
    this.suds(c, ['head']);
    oval(c, 190, -374, 92, 56, nose); // the nose and eyes stay clean, so that there is always a face
    oval(c, 158, -388, 7, 10, shade(nose, -0.4), 0.2); oval(c, 222, -388, 7, 10, shade(nose, -0.4), -0.2);
    if (happy || a) fill(c, 'M160,-362Q190,-352 220,-362Q216,-326 190,-326Q164,-326 160,-362Z', '#8E2140'); else line(c, 'M164,-358Q190,-338 216,-358', C.ink, 6);
    const shut = t % 3.7 < 0.13;
    for (const [x, s] of [[112, -1], [212, 1]]) {
      if (happy || shut) line(c, happy ? `M${x - 20},-448q20,-24 40,0` : `M${x - 20},-452q20,14 40,0`, C.ink, 7);
      else { oval(c, x, -455, 25, 31, '#fff'); const ex = x + this.gaze.x * 7, ey = -453 + this.gaze.y * 8; oval(c, ex, ey, 18, 23, C.ink); circ(c, ex + 6, ey - 8, 6.5, '#fff'); circ(c, ex - 6, ey + 9, 3.5, '#fff'); line(c, `M${x + s * 22},-474l${s * 13},-9M${x + s * 26},-460l${s * 14},-3`, C.ink, 5); }
    }
    oval(c, 84, -408, 17, 11, 'rgba(240,80,110,.32)');
    // The horn. It is never quite covered in mud, so it is always a unicorn.
    fill(c, 'M136,-556L182,-556L178,-694Q174,-704 168,-694Z', '#FFC93C'); line(c, 'M142,-580L178,-594M150,-616L177,-628M158,-650L176,-660', '#F2A33C', 7);
    const hm = clamp((this.mud - 0.4) * 1.7, 0, 1) * (1 - this.mean('soap')); if (hm > 0.03) for (const [x, y, r] of [[146, -572, 17], [168, -604, 10]]) circ(c, x, y, r * hm, MUD);
    for (const l of LOCKS) if (l.part === 'fringe') this.lock(c, l);
    this.suds(c, ['hair']);
    this.onHead?.(c); // clips in the mane
    c.restore(); c.restore();
  }
  mean(k) { return this[k].reduce((v, q) => v + q.k, 0) / this[k].length; }
}

// ---- things
/** A hairdryer that blows to the left; the air comes out at 0,0. */
const dryer = () => sprite('hairdryer', 420, (c) => {
  c.save(); c.translate(24, 0);
  line(c, 'M128,150Q150,196 120,206', C.ink, 9);
  fill(c, 'M84,30L150,30L142,144Q140,160 124,160L106,160Q92,160 90,146Z', '#2F9C97'); box(c, 100, 66, 22, 34, 9, '#FFD65C');
  fill(c, 'M30,-44Q60,-74 116,-72Q178,-70 180,0Q178,66 116,66Q60,68 30,40Z', '#3FB5B0'); box(c, 0, -42, 42, 80, 12, C.ink); line(c, 'M12,-24L12,20M26,-26L26,22', '#8FA3B8', 5);
  line(c, 'M64,-46Q100,-58 136,-46', 'rgba(255,255,255,.6)', 9); circ(c, 126, 0, 25, '#2F9C97'); c.save(); c.translate(126, 0); fill(c, starPath(16), '#FFD65C'); c.restore();
  c.restore();
}, { edge: 8 });
const splat = (c, x, y, s, col) => { c.save(); c.translate(x, y); c.scale(s, s); fill(c, 'M-30,-8C-40,-34 -14,-32 -8,-26C-4,-50 16,-46 16,-26C34,-38 46,-20 32,-6C48,4 38,22 24,18C22,38 0,38 -4,22C-22,38 -44,22 -30,-8Z', col); c.restore(); };
const SPLATS = [[-0.9, -0.2, 0.5], [0.94, 0.3, 0.6], [-0.7, 0.85, 0.5], [0.66, -0.75, 0.36]];
/** The mud pool. The front of it is drawn again over the feet that stand in it. */
function pool(c, x, y, rx, t, front) {
  const ry = rx * 0.2;
  if (front) { c.save(); c.beginPath(); c.rect(x - rx, y + 4, rx * 2, ry * 2); c.clip(); }
  else for (const [u, v, s] of SPLATS) splat(c, x + u * rx * 1.12, y + v * ry * 1.3, s, MUD);
  if (!front) oval(c, x, y, rx + 12, ry + 10, MUD3);
  oval(c, x, y, rx, ry, MUD);
  if (!front) { oval(c, x - rx * 0.1, y - ry * 0.2, rx * 0.8, ry * 0.62, '#8B5933'); oval(c, x - rx * 0.4, y - ry * 0.42, rx * 0.22, ry * 0.12, 'rgba(255,255,255,.35)'); } else line(c, `M${x - rx * 0.55},${y + ry * 0.62}Q${x},${y + ry * 0.92} ${x + rx * 0.5},${y + ry * 0.66}`, MUD2, 7);
  if (front) c.restore();
  else for (let i = 0; i < 4; i++) { const g = (t * 0.5 + i * 0.27) % 1, s = Math.sin(g * Math.PI); oval(c, x + Math.sin(i * 2.6 + 1) * rx * 0.66, y + Math.cos(i * 1.7) * ry * 0.5, 15 * s, 11 * s, MUD2); }
}
function meadow(c, w) {
  const g = c.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, '#8FCDF0'); g.addColorStop(1, '#FBE6EF'); c.fillStyle = g; c.fillRect(0, 0, w, H);
  circ(c, w * 0.86, 210, 82, '#FFE9A8'); circ(c, w * 0.86, 210, 62, '#FFD35A');
  for (const [x, y, s] of [[0.17, 230, 0.4], [0.5, 170, 0.3], [0.7, 330, 0.26]]) { c.save(); c.translate(w * x, y); c.scale(s, s); fill(c, SHAPES.cloud, '#fff'); c.restore(); }
  paper(c, `M0,560Q${w * 0.2},400 ${w * 0.42},540T${w * 0.8},500T${w},520L${w},1000L0,1000Z`, '#B9A8E0', -8);
  paper(c, `M0,640Q${w * 0.3},520 ${w * 0.55},620T${w},590L${w},1000L0,1000Z`, '#A5DBA0', -8);
  for (const [x, y, s, col] of [[0.05, 650, 1, '#F7A3B8'], [0.14, 625, 0.7, '#F9C0D0'], [0.95, 640, 1.1, '#F7A3B8'], [0.79, 612, 0.7, '#F9C0D0']]) { const q = w * x; box(c, q - 11 * s, y - 130 * s, 22 * s, 140 * s, 6, '#A5683F'); for (const [a, b, r] of [[-44, -150, 48], [40, -156, 52], [0, -206, 58]]) circ(c, q + a * s, y + b * s + 6, r * s, 'rgba(45,20,70,.1)'); for (const [a, b, r] of [[-44, -150, 48], [40, -156, 52], [0, -206, 58]]) circ(c, q + a * s, y + b * s, r * s, col); }
  paper(c, `M0,716Q${w * 0.35},660 ${w * 0.65},706T${w},690L${w},1000L0,1000Z`, '#86C98A', -8);
  for (let i = 0; i < 40; i++) { const x = ((i * 0.618) % 1) * w, y = 750 + ((i * 97) % 240); line(c, `M${x | 0},${y}l-8,-17M${x | 0},${y}l1,-22M${x | 0},${y}l9,-15`, '#68B070', 5); }
  for (let i = 0; i < 14; i++) { const x = (((i * 0.382) + 0.07) % 1) * w, y = 760 + ((i * 71) % 220); circ(c, x, y, 9, [C.white, C.yellow, C.pink][i % 3]); circ(c, x, y, 4, C.orange); }
}
const BOW = ['#F0716F', '#F9A65A', '#FFD65C', '#86CF8A', '#6FBCEB', '#A98AE0'];
function rainbow(c, x, y, k) { if (k <= 0) return; c.save(); c.lineCap = 'butt'; c.lineWidth = 34; c.globalAlpha = 0.85; BOW.forEach((col, i) => { c.beginPath(); c.arc(x, y, 640 - i * 33, Math.PI, Math.PI * (1 + k)); c.strokeStyle = col; c.stroke(); }); c.globalAlpha = Math.min(1, k * 3); for (const e of k > 0.95 ? [-1, 1] : [-1]) for (const [a, b, q] of [[-100, 0, 50], [-40, -26, 62], [40, -18, 58], [98, 4, 46], [0, 14, 60]]) circ(c, x + e * 558 + a, y + b, q, '#fff'); c.restore(); }

// ---- the game
export class Wash extends Care {
  constructor(g, app) { super(g, app); this.back = new Backdrop(meadow); }
}
const JUMPS = 3;
export function washRound(lv, sc) {
  sc.coats ??= shuffle(COATS);
  const look = sc.coats[lv % COATS.length], big = Math.min(1.16, (W - 250) / 820), px = W * 0.56, py = 880, rx = Math.min(330, W * 0.25), wx = Math.min(W * 0.4, W - 700);
  const u = new Unicorn({ look, x: W * 0.2, y: 850, scale: 0.8 }), friend = sc.app.kid({ x: W - 105, y: 800, scale: 0.6, host: true });
  const go = { pool: 0, bow: 0 }; let jumps = 0;
  sc.g.hero = () => new Unicorn({ look, x: W / 2, y: 930, scale: 1 }); // clean again, it dances at the party
  const land = (n) => {
    jumps = n + 1; sfx.splash(); sfx.poot(); u.squash = 0.22; sc.tween(u, { squash: 0 }, 0.55, ease.elastic); sc.tween(u, { mud: (n + 1) / JUMPS }, 0.35);
    for (const a of [-2.5, -1.57, -0.64]) sc.burst(u.x + Math.cos(a) * 150, py - 30, 15, { kind: 'dot', color: [MUD, MUD2, MUD3], speed: 900, angle: a, spread: 0.5, g: 1900, size: 24, life: 1 });
    friend.play(n === JUMPS - 1 ? 'cheer' : 'giggle'); sfx.giggle();
  };
  const jump = (n) => ({
    tap: { x: px, y: py - (n ? 200 : 10), r: 900 }, // anywhere will do
    end() {
      sfx.boing(); u.hop = 0; sc.tween(u, { x: px, y: py }, 0.55, ease.lin); sc.tween(u, { hop: 1 }, 0.55, ease.lin, () => { u.hop = 0; land(n); });
      if (n < JUMPS - 1) return 0.95;
      // Brown all over: out of the pool and over to the wash.
      sc.after(1.1, () => { u.play('shake'); sfx.neigh(); for (let i = 0; i < 3; i++) sc.after(i * 0.2, () => sc.burst(u.x, u.y - 280, 9, { kind: 'dot', color: [MUD, MUD2], speed: 800, size: 13, life: 0.8 })); });
      sc.after(2.1, () => { sfx.whoosh(); friend.play('wave'); sc.tween(go, { pool: 1 }, 0.9, ease.io); sc.tween(u, { x: wx, y: 930, size: big }, 0.9, ease.io); });
      return 3.1;
    },
  });
  const nod = () => { u.play('nod'); return TICK; };
  const clips = shuffle([['flower', 'pink'], ['ribbon', '#8A56C2'], ['star', 'yellow'], ['tulle', '#F9C48A'], ['strawberry', 'red']]).slice(0, 3);
  // A clip goes wherever there is mane; anywhere near the head slides to the nearest hair.
  const hair = LOCKS.filter((l) => l.part !== 'tail').flatMap((l) => [0.15, 0.4, 0.65].map((t) => bend(l, t))), seats = [bend(LOCKS[8], 0.45), bend(LOCKS[6], 0.5), bend(LOCKS[4], 0.5)];
  const onto = (p) => { if (p.x < -230 || p.x > 330 || p.y < -760 || p.y > -170) return null; const q = hair.reduce((a, b) => (dist(a.x, a.y, p.x, p.y) < dist(b.x, b.y, p.x, p.y) ? a : b)), d = dist(q.x, q.y, p.x, p.y), k = Math.min(1, 24 / (d || 1)); return { x: lerp(q.x, p.x, k), y: lerp(q.y, p.y, k), rot: 0 }; };
  const steps = [...Array(JUMPS).keys()].map(jump);
  steps.push(
    { tool: thing('sponge'), cells: u.soap, reach: 76, work: 130, still: 1.5, snd: 'squeak', enough: 0.92, fx: { kind: 'bubble', color: '#BFE6F5', speed: 220, g: -160, size: 20 }, end: () => { u.play('giggle'); sfx.giggle(); return TICK; } },
    { tool: thing('shower'), cells: u.rinse, reach: 80, work: 120, still: 1.5, snd: 'brush', enough: 0.92, fx: { kind: 'dot', color: '#6FC3EA', speed: 260, size: 9 }, end: () => { u.play('shake'); sfx.splash(); sc.burst(u.x, u.y - 330, 26, { kind: 'dot', color: [WATER, '#fff'], speed: 950, size: 12, life: 0.8 }); return TICK; } },
    { tool: dryer(), cells: u.dry, reach: 95, work: 120, still: 1.5, snd: 'puff', beat: 70, enough: 0.92, end: nod },
    { tool: care('hairbrush', '#A98AE0'), cells: u.comb.filter((q, i) => u.spots[i].part === 'hair'), mark: true, reach: 70, work: 200, still: 0.6, snd: 'brush', enough: 0.92, fx: { kind: 'star', color: ['#fff', C.yellow], speed: 200, size: 13 }, end: nod },
  );
  if (lv) steps.push({ items: clips.map(([k, col], i) => ({ sprite: care(k, col), x: W - 130, y: 330 + i * 190, scale: 1.25, worn: 1.05 })), onto, each: () => { u.play('nod'); },
    show: () => { const used = sc.items.filter((o) => o.state === 'on'); return seats.find((q) => used.every((o) => dist(o.u.x, o.u.y, q.x, q.y) > 60)) ?? seats[0]; }, end: () => 0.7 });
  u.onHead = (c) => sc.drawOn(c);
  return {
    kid: u, steps, rest: { x: W - 150, y: H * 0.52 },
    tick(dt) { friend.lookAt(u.at('nose')); friend.x = W - 105 + go.pool * 500; if (go.pool < 1) friend.update(dt); u.wind = sc.st?.cells === u.dry && sc.finger ? 1 : 0; },
    under(c) {
      rainbow(c, W / 2, 800, go.bow);
      if (go.pool < 1) { friend.draw(c); pool(c, px - go.pool * (W + 200), py, rx, sc.t); }
      if (go.pool > 0) { // the wet patch where it is washed: first brown, then full of suds
        const s = go.pool * (0.7 + 0.3 * u.mean('soap')), k = u.mean('soap'), dry = 1 - u.mean('dry');
        if (dry > 0.02) { c.globalAlpha = Math.min(1, dry * 2); oval(c, u.x, 934, 330 * s, 50 * s, '#6BB276'); oval(c, u.x, 934, 310 * s, 42 * s, u.mean('rinse') > 0.6 ? '#A9DDF2' : MUD2); if (k > 0.1) for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; circ(c, u.x + Math.cos(a) * 285 * s, 936 + Math.sin(a) * 36 * s, (18 + (i % 3) * 7) * k, '#fff'); } c.globalAlpha = 1; }
      }
    },
    over2(c) {
      if (go.pool < 1 && u.x > px - 40) pool(c, px - go.pool * (W + 200), py, rx, sc.t, true);
      if (sc.at < JUMPS) for (let i = 0; i < JUMPS; i++) { const x = W / 2 + (i - 1) * 104, on = i < jumps; box(c, x - 46, 18, 92, 88, 30, 'rgba(255,253,246,.8)'); splat(c, x, 66, on ? 0.86 : 0.7, on ? MUD : 'rgba(45,20,70,.16)'); } // how many more jumps
      if (!sc.finger || sc.busy) return;
      if (sc.st.cells === u.rinse) for (let i = 0; i < 12; i++) { const k = (sc.t * 2.4 + i / 12) % 1; line(c, `M${(sc.x - 42 + (i % 6) * 16 - k * 46) | 0},${(sc.y + 26 + k * 130) | 0}l-6,20`, '#6FC3EA', 7); }
      if (sc.st.cells === u.dry) for (let i = 0; i < 7; i++) { const k = (sc.t * 1.9 + i / 7) % 1; c.globalAlpha = Math.sin(k * Math.PI) * 0.85; const x = sc.x - 20 - k * 210, y = sc.y + (i % 4 - 1.5) * 24 * (1 + k); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - 26, y - 14, x - 52, y); c.quadraticCurveTo(x - 72, y + 11, x - 90, y); c.strokeStyle = '#fff'; c.lineWidth = 8; c.lineCap = 'round'; c.stroke(); c.globalAlpha = 1; }
    },
    finish() { u.face.eyes = 'happy'; sfx.sparkle(); sfx.neigh(); sc.tween(go, { bow: 1 }, 1.1, ease.io); const p = u.at([170, -690]); sc.burst(p.x, p.y, 34, { kind: 'star', color: [C.yellow, '#fff', C.pink], speed: 700, size: 22 }); return 1; },
  };
}
export const unicornIcon = (c) => put(c, sprite('unicornicon', 260, (q) => {
  const u = new Unicorn({ look: COATS[0], x: -58, y: 206, scale: 0.44 }); u.t = 1; u.mud = 0.62; for (const s of u.soap) if (s.x < 30 && s.y < -330) s.k = 1;
  u.draw(q);
}), 0, 0, { lift: 0 });
