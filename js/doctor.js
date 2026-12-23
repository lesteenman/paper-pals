// Treat the patient: someone comes in ill, and each right tool, in the right order, makes them
// look a bit better. The bubble shows which tool is next. A wrong tool just floats back.
//   A case (CASES) is a list of steps. A step (STEPS) is a tool, the spot it goes to, and what
//   you do there: wait (it works by itself), tap, rub, or pull (drag it away again).
import { W, TAU, clamp, lerp, rand, dist, pick, shuffle, scramble, ease } from './core.js';
import { sfx } from './audio.js';
import { C, circ, line, fill, box, oval, paper, put, Backdrop } from './art.js';
import { thing, SHAPES } from './props.js';
import { Play } from './games.js';
import { Meter } from './meter.js';
import { FAMILY, PETS, Character, Pet } from './character.js';
import { TIP, tool, bag, paw, cloth } from './tools.js';

const STEPS = {
  stethoscope: { spot: 'chest', how: 'wait', time: 3.2, beat: 0.8 },
  thermometer: { spot: 'mouth', how: 'wait', time: 2.4, beat: 0.4 },
  otoscope: { spot: 'ear', how: 'wait', time: 2.8 },
  stick: { spot: 'mouth', how: 'wait', time: 2.4 },
  bottle: { spot: 'mouth', how: 'wait', time: 2.6, beat: 0.45 },
  syringe: { spot: 'arm', how: 'tap' },
  cream: { spot: 'sores', how: 'rub', work: 260 },
  bandage: { spot: 'limb', how: 'rub', work: 900 },
  clamp: { spot: 'ear', how: 'pull' },
};
const CASES = {
  cold: ['stethoscope', 'thermometer', 'stick', 'syringe', 'bottle'],
  rash: ['thermometer', 'cream', 'syringe', 'bandage', 'bottle'],
  ear: ['thermometer', 'otoscope', 'clamp', 'stethoscope', 'bottle'],
};

const mix = (a, b, k) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(lerp(v, y[i], k)).toString(16).padStart(2, '0')).join('');
};

// ---- patients: a person and an animal need different code to look ill, but answer the same questions
class PersonPatient {
  constructor(def, x) {
    const size = def.kid.size ?? 1;
    this.who = new Character({ ...def, kid: { ...def.kid } }, { x, y: 1000, scale: 1.24 / size });
    this.skin = def.palette.skin; this.mood = def.kid.mood ?? {}; this.unit = this.who.scale; this.limbW = def.kid.adult ? 62 : 72;
  }
  /** h: 0 is ill, 1 is well. Colour changes in steps, because every new colour is painted once. */
  colour(h) { this.who.palette.skin = mix(this.skin, '#93b183', 0.42 * (1 - h)); }
  pose(h, { fever, mouth }) {
    const m = this.mood, ill = 1 - h;
    this.who.def.kid.mood = {
      ...m, smile: lerp(-0.85, m.smile ?? 0.8, h), mWide: lerp(0.7, m.mWide ?? 1, h), mOpen: h > 0.9 ? m.mOpen ?? 0 : 0,
      open: lerp(0.62, 1, clamp(h * 1.6, 0, 1)), tilt: 0.95 * ill, brow: 0.35 * ill, nose: 1 + 0.4 * ill, blush: 0.5 + 0.5 * fever, hy: 9 * ill,
      ...(mouth === 'aah' ? { smile: 0.1, mOpen: 0.95, mWide: 0.85 } : mouth === 'ooh' ? { smile: 0, mOpen: 0.35, mWide: 0.5 } : {}),
    };
  }
  after() {}
  spot(name) {
    const w = this.who, face = w.def.kid.faceW;
    if (name === 'ear') return w.at([132 * face, -470], 'head');
    if (name === 'chest') { const b = w.at('belly'), n = w.at('chin'); return { x: b.x, y: lerp(b.y, n.y, 0.35) }; }
    if (name === 'arm') return w.at('elbowR');
    if (name === 'limb') { const a = w.at('elbowL'), b = w.at('handL'); return { x: lerp(a.x, b.x, 0.42), y: lerp(a.y, b.y, 0.42), a: Math.atan2(b.y - a.y, b.x - a.x) }; }
    return w.at(name);
  }
  sores() { return [this.spot('cheekL'), this.spot('cheekR'), this.spot('handR')]; }
}
class PetPatient {
  constructor(def, x) {
    this.who = new Pet({ ...def }, { x: x - 20, y: 905, scale: def.kind === 'cat' ? 1.95 : 1.42 });
    this.who.sit = true; this.who.q.sit = 1; this.coat = def.coat; this.unit = this.who.scale; this.limbW = def.legW * this.unit * 1.25;
    this.h = 0; this.who.hooks.top = (c) => this.lids(c);
  }
  colour(h) { const o = {}; for (const k in this.coat) o[k] = ['fur', 'light', 'white', 'tan', 'inner'].includes(k) ? mix(this.coat[k], '#93b183', 0.4 * (1 - h)) : this.coat[k]; this.who.def.coat = o; }
  pose(h, o) { this.h = h; this.o = o; }
  /** Animals have no moods of their own, so ears, head and eyelids droop here, after each movement. */
  after() {
    const w = this.who, q = w.q, ill = 1 - this.h;
    if (!w.action) { q.earL -= 32 * ill; q.earR -= 32 * ill; q.hy += 16 * ill; q.tail -= 40 * ill; q.open = Math.min(q.open, lerp(0.6, 1, this.h)); if (this.h > 0.9) q.mouth = Math.max(q.mouth, 0.5); }
    if (this.o.mouth) { q.mouth = this.o.mouth === 'aah' ? 1 : 0.35; q.happy = 0; }
    w.solve();
  }
  /** Worried eyebrows, a drooping mouth and hot cheeks. */
  lids(c) {
    const { W: w, H: h } = this.who.def, q = this.who.q, ill = 1 - this.h;
    c.save(); c.translate(q.turn * w * 0.16, q.nod * h * 0.1);
    c.globalAlpha = 0.6 * this.o.fever; for (const s of [-1, 1]) oval(c, s * w * 0.68, h * 0.24, w * 0.16, h * 0.12, '#F0506E');
    c.globalAlpha = clamp(ill * 1.5, 0, 1);
    if (q.happy < 0.5) for (const s of [-1, 1]) line(c, `M${s * w * 0.24},${-h * 0.5}L${s * w * 0.58},${-h * 0.36}`, this.who.def.kind === 'cat' ? '#241f22' : '#e9e2dc', 6);
    c.restore(); c.globalAlpha = 1;
  }
  spot(name) {
    const w = this.who, d = w.def, m = w.headM, head = (x, y) => ({ x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] });
    if (name === 'ear') return head(d.W * 0.6, -d.H * 0.9);
    if (name === 'cheekL') return head(-d.W * 0.62, d.H * 0.3);
    if (name === 'cheekR') return head(d.W * 0.62, d.H * 0.3);
    if (name === 'arm') return w.at('back');
    if (name === 'limb') { const b = w.at('pawFront'); return { x: b.x - 8 * w.scale, y: b.y - d.leg * 0.4 * w.scale, a: TAU / 4 }; }
    return w.at(name);
  }
  sores() { return [this.spot('cheekL'), this.spot('cheekR'), this.spot('belly')]; }
}

// Who comes in: a person, then an animal. Everyone gets a turn before anyone comes back.
const queue = { people: [], pets: [], kind: (Math.random() * 3) | 0 };
const next = (k, all) => { if (!queue[k].length) queue[k] = all(); return queue[k].shift(); };
const nextCase = () => Object.keys(CASES)[queue.kind++ % 3];

export class Doctor extends Play {
  constructor(g, app) {
    super(g, app);
    const room = g.world.room;
    this.back = new Backdrop((c, w) => { room(c, w); this.furniture(c); });
  }
  begin() {
    this.app.turn++; this.idle = 1.5;
    const x = this.px = Math.max(345, W * 0.3), pet = this.round % 2 === 1;
    this.patient = pet ? new PetPatient(next('pets', () => shuffle(PETS)), x) : new PersonPatient(next('people', () => shuffle(FAMILY)), x);
    this.kid = this.patient.who; this.pet = pet; this.kind = nextCase();
    this.steps = CASES[this.kind]; this.at = 0; this.h = 0; this.seen = 0; this.mode = 'bag'; this.k = 0; this.held = null; this.view = 0; this.bub = 0;
    this.patient.colour(0); this.meter = new Meter();
    this.sores = [0, 0, 0]; this.wrapped = 0; this.fever = 1; this.germ = { on: false, k: 0 }; this.germCol = pick(['green', 'purple']); this.pose();
    // Two columns of tools on the mat, with the bag in the last place.
    this.mat = { x: Math.max(this.px + 290, W * 0.55), y: 196, h: 780 }; this.mat.w = W - 24 - this.mat.x; this.size = clamp(this.mat.w / 520, 0.95, 1.2);
    const cell = (i) => ({ x: this.mat.x + this.mat.w * (i % 2 ? 0.74 : 0.26), y: this.mat.y + 130 + ((i / 2) | 0) * 252 });
    this.bag = { ...cell(5), hop: 0 }; this.bag.y += 6;
    this.tools = scramble(this.steps).map((name, i) => ({ name, ...this.bag, hx: cell(i).x, hy: cell(i).y, s: 0, rot: 0, lift: 0, state: 'packed', seed: rand(9) }));
    this.after(0.8, () => { if (this.kind === 'cold') this.sneeze(); });
  }
  get step() { return STEPS[this.steps[this.at]]; }
  get cur() { return this.tools.find((o) => o.name === this.steps[this.at]); }
  sneeze() { sfx.inhale(); this.kid.play('sneeze', { at: () => { const m = this.kid.at('mouth'); this.burst(m.x, m.y, 12, { kind: 'bubble', color: '#C9E88F', speed: 500, size: 12 }); } }); }

  // ---- touch
  down(p) {
    if (this.mode === 'bag') {
      if (dist(p.x, p.y, this.bag.x, this.bag.y) < 200 || p.x > this.mat.x) this.unpack();
      else this.poke(p);
      return;
    }
    const o = this.cur;
    if (this.mode === 'tap' && (dist(p.x, p.y, o.x, o.y) < 210)) { this.squirt(); return; }
    if ((this.mode === 'rub' || this.mode === 'pull') && !this.held) { this.held = { id: p.id, o, x: p.x, y: p.y, lx: p.x, ly: p.y, ox: 0, oy: 0 }; sfx.pick(); return; }
    if (this.mode !== 'pick' || this.held) return;
    let best = null, bd = 145;
    for (const q of this.tools) if (q.state === 'idle') { const d = dist(p.x, p.y, q.x, q.y); if (d < bd) { bd = d; best = q; } }
    if (!best) { if (dist(p.x, p.y, this.bag.x, this.bag.y) < 130) { this.hop(); sfx.boing(); } else this.poke(p); return; }
    best.state = 'held'; this.held = { id: p.id, o: best, x: p.x, y: p.y, lx: p.x, ly: p.y, ox: best.x - p.x, oy: best.y - p.y };
    this.tween(best, { lift: 1 }, 0.15); sfx.pick();
    this.tools.push(...this.tools.splice(this.tools.indexOf(best), 1));
  }
  poke(p) { if (this.kid.hit(p.x, p.y) && !this.kid.action) { if (this.h < 0.5) this.kid.play('oops'); else { this.kid.play('giggle'); sfx.giggle(); } } }
  move(p) { const f = this.held; if (f?.id === p.id) { f.x = p.x; f.y = p.y; } }
  up(p) {
    const f = this.held;
    if (f?.id !== p.id) return;
    this.held = null;
    const o = f.o;
    if (o.state !== 'held') return;
    const t = this.kid.hit(o.x + TIP[o.name][0], o.y + TIP[o.name][1]) || this.kid.hit(f.x, f.y);
    // Dropped anywhere on the patient counts, if it's the right tool.
    if (t && o === this.cur) { this.dock(); return; }
    if (t) { sfx.back(); this.kid.play('oops'); this.bub = 0; this.tween(this, { bub: 1 }, 0.7, ease.elastic); }
    this.home(o);
  }
  home(o) { o.state = 'back'; this.tween(o, { x: o.hx, y: o.hy, lift: 0, rot: 0 }, 0.4, ease.out, () => { o.state = 'idle'; }); }
  hop() { this.bag.hop = 0; this.tween(this.bag, { hop: 1 }, 0.5, ease.lin, () => { this.bag.hop = 0; }); }

  unpack() {
    this.mode = 'busy'; sfx.pop(); this.hop();
    this.tools.forEach((o, i) => this.after(0.2 + i * 0.14, () => {
      sfx.note(i + 2, 0.2); o.state = 'back'; o.rot = -1.5; o.x = this.bag.x; o.y = this.bag.y - 60;
      this.tween(o, { x: o.hx, y: o.hy, s: 1, rot: 0 }, 0.55, ease.back, () => { o.state = 'idle'; });
    }));
    this.after(1.5, () => this.ask());
  }
  ask() { this.mode = 'pick'; this.idle = Math.min(this.idle, 2); this.bub = 0; this.tween(this, { bub: 1 }, 0.7, ease.elastic); sfx.tap(); }

  // ---- treating
  target() { return this.step.spot === 'sores' ? this.sorePts()[Math.max(0, this.sores.findIndex((k) => k < 1))] : this.patient.spot(this.step.spot); }
  sorePts() { return this.patient.sores(); }
  dock() {
    const o = this.cur;
    o.state = 'use'; this.k = 0; this.meter.start(); this.beatT = 0; this.mode = 'busy'; sfx.yes(); this.kid.stop();
    this.tween(o, { lift: 0, rot: 0 }, 0.2);
    this.docked = 0; this.tween(this, { docked: 1, bub: 0 }, 0.22, ease.out, () => { this.mode = this.step.how; this.idle = 1.5; });
    if (this.steps[this.at] === 'otoscope') this.after(0.3, () => this.tween(this, { view: 1 }, 0.5, ease.back));
    if (this.step.how === 'pull') this.tween(this, { k: 1 }, 0.35);
  }
  squirt() {
    this.mode = 'busy'; sfx.squirt();
    this.tween(this, { k: 1 }, 0.7, ease.io, () => { const s = this.target(); this.burst(s.x, s.y, 14, { kind: 'star', color: ['#FF8FB4', '#fff'], speed: 380, size: 16 }); this.done(); });
  }
  done() {
    const o = this.cur, name = o.name;
    if (this.mode === 'rub') { const s = name === 'cream' ? this.patient.spot('nose') : this.target(); this.meter.tick(s.x, s.y); }
    this.mode = 'busy'; this.held = null; this.at++;
    if (name === 'otoscope') { this.germ.on = true; this.tween(this, { view: 0 }, 0.3); this.tween(this.germ, { k: 1 }, 0.5, ease.back); }
    const h = this.at / this.steps.length;
    this.patient.colour(h); this.tween(this, { h, fever: name === 'bottle' ? 0 : Math.min(this.fever, 1 - h * 0.6) }, 0.8);
    const n = this.kid.at('nose'); this.burst(n.x, n.y, 16, { kind: 'star', color: [C.yellow, C.white, C.pink], speed: 620, lift: 160, size: 18 });
    sfx.sparkle();
    // The tool goes back in the bag, so what is left on the mat is what is still to do.
    o.state = 'packing';
    this.tween(o, { x: this.bag.x, y: this.bag.y - 60, s: 0.3, rot: 1.2, lift: 1 }, 0.6, ease.io, () => { o.state = 'packed'; o.s = 0; this.hop(); sfx.pop(); });
    if (this.at === this.steps.length) { if (!this.pet) this.g.guest = this.kid.def.id; this.after(0.8, () => this.win(2.6)); return; }
    this.after(0.35, () => { this.kid.play(h > 0.5 ? 'giggle' : 'nod'); if (h > 0.5) sfx.giggle(); });
    this.after(1.3, () => this.ask());
  }
  pose() {
    const u = this.mode === 'wait' ? this.steps[this.at] : null;
    this.patient.pose(this.h, { fever: this.fever, mouth: u === 'stick' ? 'aah' : u === 'thermometer' || u === 'bottle' ? 'ooh' : null });
  }
  update(dt) {
    this.meter.update(dt); this.pose(); this.kid.lookAt(this.over ? null : this.held ? this.held.o : null);
    const f = this.held, o = this.cur;
    if (f?.o.state === 'held') {
      const q = f.o, k = Math.min(1, dt * 26), nx = lerp(q.x, f.x + f.ox * 0.5, k), ny = lerp(q.y, f.y + f.oy * 0.5 - 20, k);
      q.rot = lerp(q.rot, clamp((nx - q.x) / Math.max(dt, 0.004) / 6000, -0.3, 0.3), 0.2); q.x = nx; q.y = ny;
      // The right tool jumps into place as soon as it gets close; no need to let go.
      if (q === o && this.mode === 'pick') { const s = this.target(), [tx, ty] = TIP[q.name]; if (Math.min(dist(q.x + tx, q.y + ty, s.x, s.y), dist(f.x, f.y, s.x, s.y)) < 95) this.dock(); }
      return;
    }
    if (o?.state !== 'use') return;
    const st = this.step, s = this.target(), [tx, ty] = TIP[o.name], put2 = (x, y, v) => { o.x = lerp(o.x, x - tx * 1.1, v); o.y = lerp(o.y, y - ty * 1.1, v); };
    if (this.mode === 'rub') {
      if (f) { put2(f.x, f.y, Math.min(1, dt * 25)); this.rub(f, st, dt); }
      return;
    }
    if (this.mode === 'pull') {
      if (f) { put2(f.x, f.y, Math.min(1, dt * 20)); if (dist(f.x, f.y, s.x, s.y) > 190) this.pop(); } else put2(s.x, s.y, Math.min(1, dt * 12));
      return;
    }
    if (o.state === 'use') put2(s.x, s.y, Math.min(1, dt * 14 + this.docked * 0.3));
    if (this.mode !== 'wait') return;
    this.idle = 0;
    this.k = Math.min(1, this.k + dt / st.time); this.beatT -= dt;
    if (st.beat && this.beatT <= 0) {
      this.beatT = st.beat; this.pulse = 0; this.tween(this, { pulse: 1 }, 0.5);
      if (o.name === 'stethoscope') { sfx.heartbeat(); this.burst(s.x, s.y - 20, 2, { kind: 'star', color: C.red, speed: 260, lift: 200, g: 100, size: 15 }); }
      if (o.name === 'thermometer') sfx.beep();
      if (o.name === 'bottle') sfx.glug();
    }
    if (o.name === 'stick' && this.k > 0.75 && !o.popped) { o.popped = true; sfx.pop(); this.burst(s.x, s.y, 14, { kind: 'puff', color: [C[this.germCol], '#fff'], speed: 420, size: 16 }); }
    if (this.k >= 1) this.done();
  }
  rub(f, st, dt) {
    const d = dist(f.x, f.y, f.lx, f.ly), wrap = this.cur.name === 'bandage', pts = wrap ? [this.patient.spot('limb')] : this.sorePts(), before = wrap ? this.wrapped : this.sores.reduce((a, b) => a + b);
    pts.forEach((q, i) => {
      if (dist(f.x, f.y, q.x, q.y) > (wrap ? 170 : 115)) return;
      const add = d / st.work + dt * 0.1;
      if (wrap) this.wrapped = Math.min(1, this.wrapped + add);
      else if (this.sores[i] < 1) { this.sores[i] = Math.min(1, this.sores[i] + add); if (this.sores[i] >= 1) { sfx.note(i + 4); this.burst(q.x, q.y, 8, { kind: 'star', color: '#fff', speed: 300, size: 14 }); } }
    });
    f.lx = f.x; f.ly = f.y;
    const now = wrap ? this.wrapped : this.sores.reduce((a, b) => a + b);
    this.k = now / pts.length; this.acc = (this.acc ?? 0) + (now > before ? d : 0);
    if (this.acc > 90) { this.acc = 0; if (wrap) { sfx.brush(); sfx.note(Math.round(this.k * 7), 0.12); } else sfx.squeak(); }
    if (this.k >= 1) this.done();
  }
  pop() {
    const g = this.cur; this.germ.on = false; sfx.pop(); sfx.boing();
    this.burst(g.x + TIP.clamp[0], g.y, 24, { kind: 'puff', color: [C[this.germCol], '#fff'], speed: 560, size: 22 });
    this.done();
  }
  _update(dt) { super._update(dt); this.patient.after(); }

  // ---- drawing
  furniture(c) { // a bed behind the patient, and the mat for the tools; the backdrop starts EDGE to the left
    c.save(); c.translate(80, 0);
    const x = this.px, m = this.mat;
    paper(c, `M${x - 285},1010V640Q${x - 285},560 ${x - 205},560H${x + 205}Q${x + 285},560 ${x + 285},640V1010Z`, '#C98F5B', 8);
    paper(c, `M${x - 252},1010V660Q${x - 252},596 ${x - 190},596H${x + 190}Q${x + 252},596 ${x + 252},660V1010Z`, '#FBF6EA', -4);
    box(c, m.x, m.y + 10, m.w, m.h, 54, 'rgba(45,20,70,.18)'); box(c, m.x, m.y, m.w, m.h, 54, '#FFFDF6'); box(c, m.x + 16, m.y + 16, m.w - 32, m.h - 32, 42, '#F6DDD3');
    c.beginPath(); c.roundRect(m.x + 30, m.y + 30, m.w - 60, m.h - 60, 32); c.setLineDash([20, 18]); c.strokeStyle = '#E2352C'; c.lineWidth = 5; c.stroke(); c.setLineDash([]);
    c.restore();
  }
  blanket(c) {
    const x = this.px;
    c.save(); c.beginPath(); c.moveTo(x - 285, 1010); c.lineTo(x - 285, 900); c.quadraticCurveTo(x, 860, x + 285, 900); c.lineTo(x + 285, 1010); c.closePath();
    c.save(); c.translate(0, -7); c.fillStyle = 'rgba(45,20,70,.16)'; c.fill(); c.restore();
    c.fillStyle = '#1F9BE3'; c.fill(); c.clip();
    for (let i = 0; i < 9; i++) paw(c, x - 260 + i * 66, i % 2 ? 965 : 932, 0.34, 'rgba(255,255,255,.85)', i % 2 ? 0.3 : -0.3);
    c.restore(); line(c, new Path2D(`M${x - 281},904Q${x},864 ${x + 281},904`), '#FBFAF6', 15);
  }
  symptoms(c) {
    const ill = 1 - this.h, p = this.patient, t = this.t, u = 1.24;
    if (this.kind === 'cold' && ill > 0.05) { // a runny nose
      const n = p.spot('nose'), len = (this.pet ? 14 : 24) * ill + Math.sin(t * 2) * 5 + 5;
      c.globalAlpha = clamp(ill * 2, 0, 1); for (const s of [-1, 1]) { line(c, new Path2D(`M${n.x + s * 9},${n.y + 9}v${len}`), '#A9D65A', 11); circ(c, n.x + s * 9, n.y + 10 + len, 7.5, '#BCE373'); } c.globalAlpha = 1;
    }
    if (this.kind === 'rash') {
      this.sorePts().forEach((q, i) => {
        const k = this.sores[i];
        if (k < 1) { c.globalAlpha = 1 - k; for (const [x, y, r] of [[-19, -9, 10], [7, -19, 8], [17, 8, 11], [-6, 14, 9]]) { circ(c, q.x + x * u, q.y + y * u, r * u, '#E2352C'); circ(c, q.x + x * u - 2, q.y + y * u - 3, r * 0.45 * u, '#FF9C8F'); } }
        const cr = Math.sin(Math.PI * k); if (cr > 0.02) { c.globalAlpha = cr * 0.95; circ(c, q.x - 12, q.y, 24 * u, '#fff'); circ(c, q.x + 16, q.y - 8, 22 * u, '#fff'); circ(c, q.x + 6, q.y + 15, 20 * u, '#fff'); }
        c.globalAlpha = 1;
      });
      const l = p.spot('limb'), w = p.limbW, k = this.wrapped;
      c.save(); c.translate(l.x, l.y); c.rotate(l.a);
      if (k < 1) { circ(c, 0, 0, w * 0.36, 'rgba(226,53,44,.45)'); circ(c, 0, 0, w * 0.22, '#E2352C'); }
      if (k > 0) { const len = w * 1.5 * k; cloth(c, -w * 0.75, -w * 0.56, len, w * 1.12, 12); for (let x = 26; x < len; x += 30) line(c, new Path2D(`M${-w * 0.75 + x},${-w * 0.5}l-12,${w}`), 'rgba(8,60,80,.4)', 4); }
      c.restore();
    }
    if (this.kind === 'ear') {
      const e = p.spot('ear');
      if (this.at < 3 && !this.over) { c.globalAlpha = 0.28 + 0.2 * Math.sin(t * 5); circ(c, e.x, e.y, 46, '#E2352C'); c.globalAlpha = 1; }
      if (this.germ.on) { const o = this.cur, pull = this.mode === 'pull' && this.held; put(c, thing('germ', this.germCol), pull ? o.x + TIP.clamp[0] * 1.1 : e.x + 14, pull ? o.y : e.y, { scale: 0.5 * this.germ.k * (1 + Math.sin(t * 6) * 0.05), rot: Math.sin(t * 9) * 0.2 }); }
    }
    if (this.mode === 'wait' && this.steps[this.at] === 'stick' && !this.cur.popped) { const m = p.spot('mouth'); put(c, thing('germ', this.germCol), m.x + 4, m.y + 12, { scale: 0.26, rot: Math.sin(t * 9) * 0.3, lift: 0 }); }
    if (ill > 0.3) { // dizzy: little curls going round the head
      const f = p.spot('forehead'), a = clamp((ill - 0.3) * 2, 0, 1), r = this.pet ? 150 : 205;
      for (let i = 0; i < 3; i++) { const g = t * 1.5 + (i / 3) * TAU, z = Math.sin(g); c.save(); c.translate(f.x + Math.cos(g) * r, f.y - (this.pet ? 105 : 125) + z * 26); c.rotate(t * 3); c.globalAlpha = a * (0.65 + 0.35 * z); line(c, 'M0,0C8,-8 16,4 4,12C-14,20 -24,-4 -8,-18C10,-32 34,-14 28,10', '#7E6A9C', 7); c.restore(); }
      if (this.fever > 0.3) for (let i = 0; i < 3; i++) { const k = (t * 0.45 + i / 3) % 1, q = p.spot(i % 2 ? 'cheekR' : 'cheekL'); c.globalAlpha = a * Math.sin(k * Math.PI); c.save(); c.translate(q.x + (i % 2 ? 48 : -48), q.y - 130 + k * 110); c.scale(0.2, 0.2); fill(c, 'M0,-74C40,-24 56,0 56,24C56,54 30,72 0,72C-30,72 -56,54 -56,24C-56,0 -40,-24 0,-74Z', '#6EC3F0'); c.restore(); }
      c.globalAlpha = 1;
    }
  }
  heart(c, x, y, s, col) { c.save(); c.translate(x, y); c.scale(s, s); fill(c, SHAPES.heart, col); c.restore(); }
  draw(c) {
    const m = this.mat, t = this.t;
    if (this.pet) { this.blanket(c); this.kid.draw(c); } else { this.kid.draw(c, { shadow: false }); this.blanket(c); }
    this.symptoms(c);
    // How well the patient is: one heart per step.
    const n = this.steps.length, hx = 150;
    box(c, hx - 8, 18, n * 58 + 16, 88, 44, 'rgba(255,253,246,.7)');
    for (let i = 0; i < n; i++) { const on = i < this.at; this.heart(c, hx + 29 + i * 58, 66, on ? 0.105 + (i === this.at - 1 ? Math.max(0, Math.sin(t * 6)) * 0.012 : 0) : 0.09, on ? C.red : 'rgba(45,20,70,.2)'); }
    // Where the tool in your hand should go.
    if (this.at < n && !this.over && ((this.mode === 'pick' && this.held?.o === this.cur) || (this.mode === 'rub' && !this.held))) {
      const s = this.target(), k = (t % 1) / 1; c.beginPath(); c.arc(s.x, s.y, 50 + k * 50, 0, TAU); c.strokeStyle = `rgba(255,255,255,${1 - k})`; c.lineWidth = 12; c.stroke(); c.beginPath(); c.arc(s.x, s.y, 50, 0, TAU); c.strokeStyle = '#fff'; c.lineWidth = 8; c.stroke();
    }
    const b = this.bag, w = this.mode === 'bag' ? Math.sin(t * 9) * 0.05 * (Math.sin(t * 2) > 0 ? 1 : 0.2) : 0, hop = Math.sin(b.hop * Math.PI);
    if (this.mode === 'bag') { const k = lerp(1, 1.5, 0.5 + 0.02 * Math.sin(t * 4)); put(c, bag(), b.x, b.y - 10, { scale: k * 0.85, rot: w, lift: 14 }); } else put(c, bag(), b.x, b.y - hop * 24, { scale: 0.76, sx: 1 - hop * 0.05, sy: 1 + hop * 0.07 });
    const show = (o) => {
      const use = o.state === 'use', bob = o.state === 'idle' ? Math.sin(t * 2 + o.seed) * 4 : 0, jig = use && this.mode === 'tap' ? 1 + Math.max(0, Math.sin(t * 7)) * 0.07 : 1;
      put(c, tool(o.name, use && this.step.how !== 'rub' ? this.k : 0), o.x, o.y + bob, { scale: Math.max(0.01, o.s) * (use ? 1.1 : this.size * (1 + o.lift * 0.08)) * jig, rot: o.rot, lift: 6 + o.lift * 24 });
    };
    for (const o of this.tools) if (o.state !== 'packed' && o.state !== 'use') show(o);
    if (this.view > 0.01) this.inside(c);
    if (this.cur?.state === 'use') show(this.cur);
    if (this.mode === 'rub' || this.meter.ticking) this.meter.draw(c, m.x + 190, 104, this.k, 260);
    this.meter.drawTick(c);
    if (this.bub > 0.01 && this.mode === 'pick') { // "I need this one"
      const x = m.x + 40, y = 104, f = this.patient.spot('forehead'), k = this.bub;
      circ(c, lerp(f.x, x, 0.62), lerp(f.y - 90, y, 0.62), 13 * k, '#FFFDF6'); circ(c, lerp(f.x, x, 0.76), lerp(f.y - 90, y, 0.8), 19 * k, '#FFFDF6');
      c.save(); c.translate(x + 80, y); c.scale(k, k); oval(c, 0, 9, 160, 98, 'rgba(45,20,70,.18)'); oval(c, 0, 0, 160, 98, '#FFFDF6'); put(c, tool(this.steps[this.at]), 0, 0, { scale: 0.84 * (1 + Math.sin(t * 4) * 0.03), lift: 4 }); c.restore();
    }
  }
  /** Looking into the ear: a round close-up with somebody in it who shouldn't be there. */
  inside(c) {
    const e = this.patient.spot('ear'), x = this.mat.x + this.mat.w * 0.5, y = 330, k = this.view, r = 165;
    c.save(); c.globalAlpha = 0.5 * clamp(k, 0, 1); fill(c, new Path2D(`M${e.x},${e.y}L${x - 40},${y - r + 6}L${x - 40},${y + r - 6}Z`), '#FFF6C8'); c.restore();
    c.save(); c.translate(x, y); c.scale(k, k); circ(c, 0, 10, r + 16, 'rgba(45,20,70,.22)'); circ(c, 0, 0, r + 16, '#1F9BE3'); circ(c, 0, 0, r, '#F7B79C');
    circ(c, 6, 4, r * 0.8, '#EE957F'); circ(c, 10, 8, r * 0.58, '#D9705F'); circ(c, 14, 12, r * 0.36, '#A94743');
    const up = ease.out(clamp((this.k - 0.2) * 2, 0, 1)); put(c, thing('germ', this.germCol), 14 + Math.sin(this.t * 3) * 12, 12, { scale: 1.25 * Math.max(0.01, up), rot: Math.sin(this.t * 5) * 0.14 });
    c.restore();
  }
  hint() {
    if (this.mode === 'bag') return [{ x: this.bag.x, y: this.bag.y }];
    if (this.at >= this.steps.length || this.mode === 'busy' || this.mode === 'wait') return null;
    const o = this.cur, s = this.target();
    if (this.mode === 'tap') return [{ x: o.x, y: o.y }];
    if (this.mode === 'pull') return [s, { x: s.x + 240, y: s.y - 20 }];
    if (this.mode === 'rub') return [0, 1, 0, 1, 0, 1].map((k, i) => ({ x: s.x + (k ? 55 : -55), y: s.y + (i - 3) * 8 }));
    return o.state === 'idle' ? [{ x: o.x, y: o.y }, { x: (o.x + s.x) / 2, y: (o.y + s.y) / 2 - 20 }, { x: s.x, y: s.y }] : null;
  }
}
