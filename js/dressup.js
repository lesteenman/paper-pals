// The dressing-up world: necklaces from beads, a wardrobe to dress someone from, and finding the pieces of a costume.
import { W, H, TAU, clamp, dist, ease, lerp, pick, rand, shuffle } from './core.js';
import { sfx } from './audio.js';
import { C, box, circ, line, oval, paper, put, silhouette } from './art.js';
import { Play } from './games.js';
import { BEADS, COUNT, beadSticker, hang, keepNecklace } from './beads.js';
import { COSTUMES, GARMENTS, PLACE, RAILS, dress, garment, wear } from './clothes.js';

/** The boutique: a rail with curtains, a striped wall and a round rug. */
function boutique(c, w) {
  c.fillStyle = '#F6C3D8'; c.fillRect(0, 0, w, H);
  for (let x = 30; x < w; x += 120) box(c, x, 0, 60, 760, 0, '#F9D2E2');
  c.fillStyle = '#C98F6B'; c.fillRect(0, 760, w, H); c.fillStyle = '#FFF6E6'; c.fillRect(0, 742, w, 22);
  for (const y of [800, 852, 922]) line(c, `M0,${y}H${w}`, '#B67D5A', 3);
  oval(c, w / 2, 904, w * 0.42, 74, '#8A56C2'); oval(c, w / 2, 902, w * 0.39, 62, '#B58BE0'); oval(c, w / 2, 900, w * 0.36, 52, '#8A56C2');
  for (const s of [0, 1]) { c.save(); if (s) { c.translate(w, 0); c.scale(-1, 1); } paper(c, 'M0,0H190C186,250 130,420 40,520C64,640 70,740 60,800H0Z', '#C2417C', 10); line(c, 'M52,0C54,220 40,380 14,500M112,0C110,220 80,390 30,510', '#A83068', 7); box(c, 0, 500, 62, 28, 12, C.yellow); c.restore(); }
  let d = 'M0,0'; for (let i = 0, n = Math.round(w / 130); i < n; i++) d += `Q${(i + 0.5) * (w / n)},120 ${(i + 1) * (w / n)},36`; paper(c, `${d}V0Z`, '#D9508E', 9);
}

const sparkle = (sc, x, y, n = 14) => sc.burst(x, y, n, { kind: 'star', color: ['#fff', C.yellow, C.pink], speed: 480, size: 17, jitter: 40 });
/** The big green tick that a child presses when it's finished. */
const okButton = (c, o, t) => { c.save(); c.translate(o.x, o.y); const k = 1 + Math.sin(t * 4) * 0.04; c.scale(k, k); circ(c, 0, 8, o.r, 'rgba(45,20,70,.25)'); circ(c, 0, 0, o.r, '#FFFDF6'); circ(c, 0, 0, o.r - 11, C.green); line(c, 'M-28,2L-9,23L30,-21', '#fff', 16); c.restore(); };

// ------------------------------------------------------------------ necklaces
/**
 * Beads from the boxes go on the string: by dragging, or by a tap. Someone gets the finished necklace.
 * round() → {} for a free choice, or { want: nine beads, holes: the places still empty, boxes, ghost: shows what goes where }
 */
export class Necklace extends Play {
  setup({ want = null, holes = [], boxes = BEADS.map((b) => b.id), ghost = false }) {
    Object.assign(this, { want, ghost, free: !want, fly: 0, done: false, flying: null, held: new Map() });
    const x1 = W - 400; this.string = hang(120, 160, x1, 400); this.gap = this.string.total / (COUNT + 0.6); this.size = clamp(this.gap / 90, 0.8, 1.2);
    this.slots = Array.from({ length: COUNT }, (_, i) => ({ ...this.string.at(this.gap * (i + 0.8)), i, bead: want && !holes.includes(i) ? want[i] : null, fixed: !!want && !holes.includes(i), hop: 0, shake: 0 }));
    const rows = boxes.length > 5 ? 2 : 1, n = Math.ceil(boxes.length / rows), step = Math.min(190, (x1 + 20) / n), mid = 80 + (x1 + 20) / 2;
    this.boxes = boxes.map((id, k) => ({ id, x: mid + ((k % n) - (n - 1) / 2) * step, y: rows === 1 ? 800 : 730 + ((k / n) | 0) * 150, hop: 0 })); this.boxR = Math.min(76, step * 0.47);
    this.loose = []; // beads under a finger, or rolling somewhere
    this.kid = this.app.kid({ who: this.g.guest, x: W - 175, y: 965, scale: 1 }); this.ok = { x: (120 + x1) / 2, y: 300, r: 88 };
    this.after(0.6, () => { if (!this.kid.action) this.kid.play('wave'); });
  }
  get full() { return this.slots.every((s) => s.bead !== null); }
  /** The empty place where this bead may go: nearest to a point, or the first one. Undefined if there is none. */
  room(id, p) {
    const open = this.slots.filter((s) => s.bead === null && !s.coming && (this.free || this.want[s.i] === id));
    return p ? open.map((s) => ({ s, d: dist(p.x, p.y, s.x, s.y) })).sort((a, b) => a.d - b.d)[0]?.s : open[0];
  }
  down(p) {
    if (this.done) return;
    if (this.free && this.full && dist(p.x, p.y, this.ok.x, this.ok.y) < this.ok.r + 14) { this.finish(); return; }
    const box = this.boxes.find((b) => dist(p.x, p.y, b.x, b.y) < this.boxR + 6), on = this.slots.filter((s) => s.bead !== null && !s.fixed).map((s) => ({ s, d: dist(p.x, p.y, s.x, s.y) })).sort((a, b) => a.d - b.d)[0];
    if (box) { this.hop(box); this.hold(p, box.id, box, null); }
    else if (on && on.d < 62) { const { s } = on, id = s.bead; s.bead = null; this.hold(p, id, this.boxes.find((b) => b.id === id), s); }
    else if (this.kid.hit(p.x, p.y)) { this.kid.play('giggle'); sfx.giggle(); }
  }
  hop(o) { o.hop = 0; this.tween(o, { hop: 1 }, 0.35, ease.lin, () => { o.hop = 0; }); }
  hold(p, id, home, from) { const b = { id, home, from, x: p.x, y: p.y, x0: p.x, y0: p.y, moved: 0, k: 1.25 }; this.loose.push(b); this.held.set(p.id, b); sfx.pick(); }
  move(p) { const b = this.held.get(p.id); if (!b) return; b.moved = Math.max(b.moved, dist(p.x, p.y, b.x0, b.y0)); b.x = p.x; b.y = p.y - Math.min(36, b.moved * 0.5); }
  up(p) {
    const b = this.held.get(p.id); if (!b) return; this.held.delete(p.id);
    const tap = b.moved < 40;
    if (this.done || (tap && b.from)) { this.putAway(b); return; } // a tap on a bead on the string takes it off
    const near = (this.free ? this.slots : this.slots.filter((s) => s.bead === null && !s.coming)).map((s) => ({ s, d: dist(b.x, b.y, s.x, s.y) })).sort((a, c) => a.d - c.d)[0];
    if (!near || (!tap && near.d > 230 && b.y > 610)) { this.putAway(b); return; }
    // With a pattern the place counts: the nearest hole decides, however roughly the bead was let go.
    const s = this.free || tap ? this.room(b.id, tap ? null : b) : this.want[near.s.i] === b.id ? near.s : null;
    if (!s) { this.wrong(b, near); return; }
    s.coming = true;
    if (tap) { // it goes on at the end of the string and slides down to its place
      const end = this.string.at(this.string.total), o = { s: this.string.total };
      this.tween(b, { x: end.x, y: end.y, k: 1 }, 0.28, ease.io, () => { b.along = o; this.tween(o, { s: this.gap * (s.i + 0.8) }, 0.2 + 0.035 * (COUNT - s.i), ease.in, () => this.sit(b, s)); });
    } else this.tween(b, { x: s.x, y: s.y, k: 1 }, 0.16, ease.out, () => this.sit(b, s));
  }
  drop(b) { this.loose = this.loose.filter((o) => o !== b); }
  putAway(b) { sfx.back(); this.tween(b, { x: b.home.x, y: b.home.y, k: 0.7 }, 0.35, ease.out, () => this.drop(b)); }
  wrong(b, near) { if (!this.free) { this.tween(near.s, { shake: 1 }, 0.4, ease.lin, () => { near.s.shake = 0; }); this.kid.play('oops'); } this.putAway(b); }
  sit(b, s) {
    this.drop(b); s.coming = false; s.bead = b.id; this.hop(s); sfx.note(s.i + 2); sparkle(this, s.x, s.y, 7);
    if (this.full) { if (this.free) { sfx.sparkle(); this.kid.play('nod'); } else this.finish(); } // free: every bead can still be changed until the tick
  }
  /** The necklace leaves the board and goes around a neck. */
  finish() {
    if (this.done) return;
    this.done = true; for (const b of this.held.values()) this.putAway(b); this.held.clear();
    const beads = this.slots.map((s) => s.bead); keepNecklace(beads); sfx.sparkle();
    this.slots.forEach((s, i) => this.after(i * 0.05, () => this.hop(s)));
    const worn = dress({ neck: 'extra.necklace' }, { own: true, beads }); this.g.wear = (k) => { k.clothes = worn; };
    this.after(0.65, () => { sfx.whoosh(); this.tween(this.kid, { x: W / 2 }, 0.75, ease.io); this.tween(this, { fly: 1 }, 0.75, ease.io, () => { this.kid.clothes = worn; const n = this.kid.at('chin'); sparkle(this, n.x, n.y + 40, 26); this.win(2.6); }); });
  }
  update() { const b = this.held.values().next().value; this.kid.lookAt(b ?? (this.fly > 0 && this.fly < 1 ? { x: W / 2, y: 400 } : null)); }
  draw(c) {
    if (this.fly < 1) this.drawBoard(c);
    this.kid.draw(c);
    this.drawString(c);
    for (const b of this.loose) { const at = b.along ? this.string.at(b.along.s) : b; put(c, beadSticker(b.id), at.x, at.y, { scale: this.size * b.k, lift: 6 + (b.k > 1 ? 16 : 0) }); }
  }
  /** The velvet board and the boxes; they make room at the end. */
  drawBoard(c) {
    c.save(); c.translate(0, -720 * ease.in(this.fly));
    box(c, 64, 118, W - 420, 514, 54, 'rgba(45,20,70,.2)'); box(c, 64, 106, W - 420, 514, 54, '#5B3A8C'); box(c, 80, 122, W - 452, 482, 42, '#6E4AA5');
    c.restore(); c.save(); c.translate(0, 420 * ease.in(this.fly));
    for (const b of this.boxes) {
      const q = 1 + Math.sin(b.hop * Math.PI) * 0.12, r = this.boxR; c.save(); c.translate(b.x, b.y); c.scale(q, q); circ(c, 0, 8, r, 'rgba(45,20,70,.25)'); circ(c, 0, 0, r, '#FFFDF6'); circ(c, 0, 0, r - 8, '#F9DCE8');
      put(c, beadSticker(b.id), -r * 0.3, r * 0.2, { scale: r / 118, lift: 3 }); put(c, beadSticker(b.id), r * 0.32, r * 0.22, { scale: r / 118, lift: 3 }); put(c, beadSticker(b.id), 0, -r * 0.24, { scale: r / 105, lift: 4 }); c.restore();
    }
    c.restore();
  }
  drawString(c) {
    const a = this.fly, n = this.kid.at('chin'), m = this.string.at(this.string.total / 2), k = 1 - a * 0.86;
    if (a < 1) {
      c.save(); c.translate(lerp(m.x, n.x, a), lerp(330, n.y + 40, a) - Math.sin(a * Math.PI) * 90); c.scale(k, k); c.translate(-m.x, -330);
      c.beginPath(); this.string.trace(c); c.strokeStyle = 'rgba(45,20,70,.35)'; c.lineWidth = 9; c.stroke(); c.beginPath(); c.translate(0, -4); this.string.trace(c); c.strokeStyle = C.yellow; c.lineWidth = 7; c.stroke(); c.translate(0, 4);
      if (!a) for (const s of [0, this.string.total]) { const e = this.string.at(s); circ(c, e.x, e.y + 4, 17, 'rgba(45,20,70,.3)'); circ(c, e.x, e.y - 4, 17, '#FFF9EF'); }
      const next = this.free ? this.slots.find((s) => s.bead === null) : null;
      for (const s of this.slots) {
        const x = s.x + Math.sin(s.shake * TAU * 3) * 10, r = 39 * this.size;
        if (s.bead !== null) put(c, beadSticker(s.bead), x, s.y - Math.sin(s.hop * Math.PI) * 20, { scale: this.size * (1 + Math.sin(s.hop * Math.PI) * 0.15), rot: s.a * 0.6, lift: 6 });
        else if (!this.free || s === next) {
          circ(c, x, s.y, r, 'rgba(45,20,70,.35)'); if (this.ghost) put(c, beadSticker(this.want[s.i]), x, s.y, { scale: this.size * 0.92, rot: s.a * 0.6, alpha: 0.42, lift: 0 });
          c.beginPath(); c.arc(x, s.y, r + 3, 0, TAU); c.setLineDash([12, 11]); c.lineDashOffset = -this.t * 18; c.strokeStyle = '#fff'; c.lineWidth = 5; c.stroke(); c.setLineDash([]);
        }
      }
      c.restore();
    }
    if (this.free && this.full && !this.done) okButton(c, this.ok, this.t);
  }
  hint() {
    if (this.done || this.loose.length) return null;
    if (this.free && this.full) return [this.ok];
    const s = this.slots.find((o) => o.bead === null), b = this.free ? this.boxes[(s.i * 3 + 1) % this.boxes.length] : this.boxes.find((o) => o.id === this.want[s.i]);
    return [{ x: b.x, y: b.y }, { x: (b.x + s.x) / 2, y: (b.y + s.y) / 2 }, { x: s.x, y: s.y + 10 }];
  }
}

/** Two or three beads that can't be confused: different in colour and in shape. */
const differ = (n) => { const out = []; for (const b of shuffle(BEADS)) if (out.length < n && !out.some((o) => o.kind === b.kind)) out.push(b); return out.map((b) => b.id); };
/** Finish the necklace: first the holes show what's missing, then only the pattern tells. */
function patternRound(lv) {
  const ids = differ(lv < 2 ? 4 : 5), rule = [[0, 1], [0, 1], pick([[0, 1, 2], [0, 0, 1]])][lv], want = Array.from({ length: COUNT }, (_, i) => ids[rule[i % rule.length]]), used = new Set(rule).size;
  return { want, ghost: lv === 0, holes: [[2, 5, 6], [5, 6, 7, 8], [4, 6, 7, 8]][lv], boxes: shuffle(ids.slice(0, used + 1 + (lv > 0 ? 1 : 0))) };
}

// ------------------------------------------------------------------ dressing up
/** A piece in the hand, or on its way to someone or back to the rail. */
const showFlying = (c, o) => put(c, garment(o.id), o.x, o.y, { scale: o.k, lift: 8 + o.lift * 20, rot: o.rot ?? 0 });

/** Both games: someone in the middle of the shop, and pieces that go on them by a drag or a tap. */
class Fitting extends Play {
  prepare() { this.hands = new Map(); this.air = []; this.worn = {}; this.spin = 0; }
  refit() { this.kid.clothes = dress(this.worn); }
  spot(id) { const a = this.kid.at(PLACE[GARMENTS[id].slot]); return { x: GARMENTS[id].slot === 'feet' ? this.kid.x : a.x, y: a.y }; }
  /** Is this somewhere on, or close to, the person? */
  close(o) { const k = this.kid; return Math.abs(o.x - k.x) < 235 && o.y > k.at('hairTop').y - 150; }
  grab(p, id, home) { const o = { id, home, x: p.x, y: p.y, x0: p.x, y0: p.y, moved: 0, k: home.k ?? 1, lift: 0 }; this.air.push(o); this.hands.set(p.id, o); this.tween(o, { k: 1.25, lift: 1 }, 0.15); sfx.pick(); }
  move(p) { const o = this.hands.get(p.id); if (!o) return; o.moved = Math.max(o.moved, dist(p.x, p.y, o.x0, o.y0)); o.rot = clamp((p.x - o.x) / 90, -0.3, 0.3); o.x = p.x; o.y = p.y - Math.min(30, o.moved * 0.4); }
  land(o) { this.air = this.air.filter((q) => q !== o); }
  /** Up in the air, onto the body, and a twinkle. */
  putOn(o, then) {
    const to = this.spot(o.id); o.rot = 0;
    this.tween(o, { x: to.x, y: to.y, k: 1.5, lift: 1 }, 0.22, ease.io, () => { this.land(o); wear(this.worn, o.id); this.refit(); this.spin = 1; this.tween(this, { spin: 0 }, 0.45, ease.lin); sfx.sparkle(); sparkle(this, to.x, to.y); then?.(); });
  }
  home(o, then) { o.rot = 0; this.tween(o, { x: o.home.x, y: o.home.y, k: o.home.k ?? 1, lift: 0 }, 0.35, ease.out, () => { this.land(o); then?.(); }); }
  drawKid(c) {
    const s = Math.sin(this.spin * Math.PI), k = this.kid; c.save(); c.translate(k.x, k.y); c.scale(1 - s * 0.05, 1 + s * 0.05); c.translate(-k.x, -k.y); k.draw(c); c.restore();
  }
}
/** A tall mirror with lamps, behind whoever is trying things on. */
function mirror(c, x, t) {
  box(c, x - 238, 62, 476, 830, 238, 'rgba(45,20,70,.2)'); box(c, x - 238, 50, 476, 830, 238, C.yellow); box(c, x - 214, 74, 428, 782, 214, '#CFEAF2'); c.save(); c.beginPath(); c.roundRect(x - 214, 74, 428, 782, 214); c.clip(); line(c, `M${x - 260},520L${x + 60},60M${x - 200},640L${x + 220},40`, 'rgba(255,255,255,.4)', 34); c.restore();
  for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; circ(c, x + Math.cos(a) * 226, 288 + Math.sin(a) * 226, 11, Math.floor(t * 2 + i) % 3 ? '#FFF3C4' : '#fff'); }
}
const RAIL_PICS = { head: 'head.crown', body: 'body.gown', legs: 'legs.jeans', feet: 'feet.red', extra: 'extra.starglasses' };

/** Free: everything in the wardrobe can go on, in any mix, until the child says it's finished. */
export class DressUp extends Fitting {
  setup() {
    this.prepare(); const wide = Math.min(620, W * 0.44), left = W - wide - 10, step = wide / 3;
    this.kid = this.app.kid({ who: this.g.guest, x: (150 + left) / 2, y: 868, scale: 0.96 }); this.refit();
    this.tabs = Object.keys(RAILS).map((id, i) => ({ id, x: 84, y: 214 + i * 150, hop: 0 })); this.tab = 'body';
    this.panel = { x: left, w: wide }; this.cells = Array.from({ length: 9 }, (_, i) => ({ x: left + step * ((i % 3) + 0.5), y: 240 + ((i / 3) | 0) * 196, k: Math.min(0.98, step / 190), born: 1, r: Math.min(94, step * 0.5) }));
    this.ok = { x: left + wide / 2, y: 878, r: 80 }; this.changes = 0; this.flash = 0; this.finished = false;
    this.open('body', true);
  }
  open(id, quiet) { this.tab = id; this.cells.forEach((o, i) => { o.id = RAILS[id][i]; o.born = 0; this.tween(o, { born: 1 }, 0.3 + i * 0.03, ease.back); }); if (!quiet) sfx.whoosh(); }
  on(id) { return this.worn[GARMENTS[id].slot] === id; }
  down(p) {
    if (this.finished) return;
    if (this.changes && dist(p.x, p.y, this.ok.x, this.ok.y) < this.ok.r + 12) { this.finish(); return; }
    const tab = this.tabs.find((o) => dist(p.x, p.y, o.x, o.y) < 74); if (tab) { tab.hop = 0; this.tween(tab, { hop: 1 }, 0.35, ease.lin, () => { tab.hop = 0; }); if (tab.id !== this.tab) this.open(tab.id); else sfx.tap(); return; }
    const cell = this.cells.find((o) => dist(p.x, p.y, o.x, o.y) < o.r + 4); if (cell) { this.grab(p, cell.id, cell); return; }
    if (this.kid.hit(p.x, p.y)) { this.kid.play(pick(['giggle', 'wave', 'nod'])); sfx.giggle(); }
  }
  up(p) {
    const o = this.hands.get(p.id); if (!o) return; this.hands.delete(p.id);
    if (this.finished) { this.land(o); return; }
    const tap = o.moved < 40;
    if (tap && this.on(o.id)) { delete this.worn[GARMENTS[o.id].slot]; this.refit(); sfx.back(); this.home(o); return; } // a second tap takes it off again
    if (tap || this.close(o)) { this.putOn(o, () => { this.changes++; this.kid.play(['cheer', 'nod', 'wave', 'giggle'][this.changes % 4]); }); return; }
    sfx.back(); this.home(o);
  }
  /** A little photo shoot. */
  finish() {
    this.finished = true; const worn = { ...this.worn }; this.g.wear = (k) => { k.clothes = dress(worn); };
    this.kid.play('dance'); [0.1, 0.75, 1.4].forEach((s) => this.after(s, () => { this.flash = 1; this.tween(this, { flash: 0 }, 0.45); sfx.snip(); sparkle(this, this.kid.x + rand(-150, 150), rand(250, 600), 20); }));
    this.after(2.1, () => { this.kid.stop(); this.win(1.8); });
  }
  update() { const o = this.hands.values().next().value; this.kid.lookAt(o ?? null); }
  draw(c) {
    mirror(c, this.kid.x, this.t); this.drawKid(c);
    const { x, w } = this.panel; box(c, x, 130, w, 644, 44, 'rgba(45,20,70,.22)'); box(c, x, 118, w, 644, 44, '#8C5A3C'); box(c, x + 14, 132, w - 28, 616, 34, '#FBE9D2');
    for (let i = 0; i < 3; i++) { box(c, x + 14, 326 + i * 196, w - 28, 12, 0, '#D9B48C'); }
    for (const o of this.cells) {
      if (this.on(o.id)) { c.globalAlpha = 0.9; circ(c, o.x, o.y, o.r - 6, '#FFE08A'); c.globalAlpha = 1; }
      if (this.air.some((q) => q.home === o && q.id === o.id)) { silhouette(c, garment(o.id), o.x, o.y, { scale: o.k, alpha: 0.12 }); continue; }
      put(c, garment(o.id), o.x, o.y, { scale: o.k * Math.max(0.01, o.born), lift: 6 });
    }
    for (const o of this.tabs) {
      const on = o.id === this.tab, k = (on ? 1.08 : 0.94) + Math.sin(o.hop * Math.PI) * 0.12; c.save(); c.translate(o.x, o.y); c.scale(k, k); circ(c, 0, 7, 66, 'rgba(45,20,70,.25)'); circ(c, 0, 0, 66, on ? C.yellow : '#FFFDF6'); circ(c, 0, 0, 55, '#BFE3EE'); put(c, garment(RAIL_PICS[o.id]), 0, 0, { scale: 0.54, lift: 3 }); c.restore();
    }
    if (this.changes && !this.finished) okButton(c, this.ok, this.t);
    for (const o of this.air) showFlying(c, o);
    if (this.flash > 0) { c.globalAlpha = this.flash * 0.75; c.fillStyle = '#fff'; c.fillRect(-200, 0, W + 400, H); c.globalAlpha = 1; }
  }
  /** Shows by turns that clothes go on, and that there is more behind the round buttons. */
  hint() {
    if (this.finished || this.air.length) return null;
    if (this.changes >= 4) return [this.ok];
    if (this.changes % 2) { const t = this.tabs[(this.changes * 2 + 1) % 5]; if (t.id !== this.tab) return [t]; }
    const o = this.cells.find((q, i) => i >= this.changes && !this.on(q.id)); return [{ x: o.x, y: o.y }, { x: (o.x + this.kid.x) / 2, y: 380 }, { x: this.kid.x, y: 560 }];
  }
}

/** A picture shows a costume; the same pieces are on the rail, between others. */
export class Costume extends Fitting {
  setup({ set, extra }) {
    this.prepare(); this.set = set; this.kid = this.app.kid({ x: W * 0.56, y: 965, scale: 0.77 }); this.refit();
    const all = shuffle([...set, ...extra]), n = all.length, step = Math.min(210, (W - 330) / n), low = step < 180 ? 118 : 0, k = Math.min(1, (step * (low ? 1.6 : 1)) / 180), mid = 150 + (W - 330) / 2;
    this.items = all.map((id, i) => ({ id, x: mid + (i - (n - 1) / 2) * step, y: 215 + (i % 2) * low, k, r: step / 2 + 4, born: 0, on: false }));
    this.items.forEach((o, i) => this.after(0.2 + i * 0.08, () => { this.tween(o, { born: 1 }, 0.45, ease.back); sfx.note(i, 0.12); }));
    const worn = {}; for (const id of set) wear(worn, id);
    this.photo = this.app.kid({ who: this.kid.def.id, x: 0, y: 0, scale: 0.6, still: true }); this.photo.clothes = dress(worn); this.photo.face.eyes = 'happy'; this.photo.update(0); this.at = { x: Math.max(190, W * 0.16), y: 690 };
  }
  get left() { return this.set.filter((id) => !this.items.find((o) => o.id === id).on); }
  down(p) {
    const o = this.items.filter((q) => !q.on && !this.air.some((a) => a.home === q)).map((q) => ({ q, d: dist(p.x, p.y, q.x, q.y) })).sort((a, b) => a.d - b.d)[0];
    if (o && o.d < Math.max(100, o.q.r)) { this.grab(p, o.q.id, o.q); return; }
    if (this.kid.hit(p.x, p.y)) { this.kid.play('giggle'); sfx.giggle(); } else if (dist(p.x, p.y, this.at.x, this.at.y) < 200) { sfx.boing(); this.tween(this, { look: 1 }, 0.4, ease.lin, () => { this.look = 0; }); }
  }
  look = 0;
  up(p) {
    const o = this.hands.get(p.id); if (!o) return; this.hands.delete(p.id);
    if (o.moved >= 40 && !this.close(o)) { sfx.back(); this.home(o); return; }
    if (!this.set.includes(o.id)) { sfx.back(); this.kid.play('oops'); this.look = 0; this.tween(this, { look: 1 }, 0.6, ease.lin, () => { this.look = 0; }); this.home(o); return; }
    o.home.on = true;
    this.putOn(o, () => { sfx.note(this.set.length - this.left.length + 3); if (this.left.length || this.air.length) this.kid.play('nod'); else { const worn = { ...this.worn }; this.g.guest = this.kid.def.id; this.g.wear = (k) => { k.clothes = dress(worn); }; this.after(0.4, () => this.win(2.2)); } });
  }
  update() { const o = this.hands.values().next().value; this.kid.lookAt(o ?? null); }
  draw(c) {
    this.drawKid(c); // under the rail, so that a tall hat never hides what hangs there
    // the rail
    line(c, `M150,118H${W - 190}`, 'rgba(45,20,70,.2)', 16); line(c, `M150,110H${W - 190}`, '#8C5A3C', 16);
    for (const o of this.items) { const b = Math.max(0.01, o.born); if (o.on) continue; line(c, `M${o.x},112V${o.y - 50}`, '#B9B2C4', 5); if (this.air.some((q) => q.home === o)) silhouette(c, garment(o.id), o.x, o.y, { scale: o.k, alpha: 0.14 }); else put(c, garment(o.id), o.x, o.y, { scale: o.k * b, rot: Math.sin(this.t * 1.4 + o.x) * 0.03, lift: 8 }); }
    // the picture to copy
    const { x, y } = this.at, k = 1 + Math.sin(this.look * Math.PI) * 0.1; c.save(); c.translate(x, y); c.rotate(-0.04); c.scale(k, k); box(c, -168, -268, 336, 548, 22, 'rgba(45,20,70,.25)'); box(c, -168, -280, 336, 548, 22, '#FFFDF6'); box(c, -148, -260, 296, 508, 12, '#BFE3EE'); c.beginPath(); c.roundRect(-148, -260, 296, 508, 12); c.save(); c.clip(); c.translate(0, 230); this.photo.draw(c); c.restore(); oval(c, 0, -282, 34, 16, C.pink); c.restore();
    for (const o of this.air) showFlying(c, o);
  }
  hint() {
    const id = !this.air.length && !this.over && this.left[0]; if (!id) return null;
    const o = this.items.find((q) => q.id === id), to = this.spot(id); return o.born > 0.9 ? [{ x: o.x, y: o.y }, { x: (o.x + to.x) / 2, y: (o.y + to.y) / 2 }, { x: this.kid.x, y: clamp(to.y, 420, 900) }] : null;
  }
}
/** More pieces and more to choose from each round. The others look clearly different: another costume, another kind. */
function costumeRound(lv) {
  const all = pick(COSTUMES.filter((s) => s.length > (lv ? 3 : 2))), set = lv ? all.slice(0, lv + 2) : shuffle(all).slice(0, 2), slots = new Set(), extra = [];
  for (const id of shuffle(Object.keys(GARMENTS).filter((q) => !all.includes(q) && q !== 'extra.necklace'))) { const s = GARMENTS[id].rail; if (extra.length < [1, 2, 3][lv] && !slots.has(s)) { slots.add(s); extra.push(id); } }
  return { set, extra };
}

// ------------------------------------------------------------------ the world
const card = (k) => { k.clothes = dress({ head: 'head.crown', body: 'body.gown', back: 'extra.wings' }); };
const neckIcon = (c, beads, y, gap) => { line(c, `M-104,${y - 40}Q0,${y + 74} 104,${y - 40}`, C.yellow, 7); beads.forEach((id, i) => { const u = (i - (beads.length - 1) / 2) / ((beads.length - 1) / 2), x = u * 82, q = y - 24 + (1 - u * u) * 36; if (id === null) { circ(c, x, q, 24, 'rgba(45,20,70,.35)'); c.setLineDash([9, 8]); c.beginPath(); c.arc(x, q, 25, 0, TAU); c.strokeStyle = '#fff'; c.lineWidth = 5; c.stroke(); c.setLineDash([]); } else put(c, beadSticker(id), x, q, { scale: gap, lift: 4 }); }); };
/** What the card on the home screen shows beside the host. */
export function dressSign(c, w) { put(c, garment('body.rainbow'), w * 0.3, -78, { scale: 1.1, rot: 0.1 }); [0, 2, 5, 3].forEach((id, i) => put(c, beadSticker(id), w * 0.16 + i * w * 0.088, 104 + Math.sin((i / 3) * Math.PI) * 30, { scale: 0.62 })); }

export const DRESSUP = {
  id: 'dressup', host: 'big', wear: card, color: '#F9B4D0', dark: '#A83068', room: boutique,
  games: [
    { id: 'necklace', play: Necklace, choose: true, sign: (c, t) => neckIcon(c, [0, 2, 3, 5, 0].map((id, i) => (id + Math.floor(t + i / 5)) % BEADS.length), 0, 0.5), rounds: 1, icon: (c) => neckIcon(c, [0, 2, 3, 2, 0], 4, 0.5), round: () => ({}) },
    { id: 'pattern', play: Necklace, icon: (c) => neckIcon(c, [5, 3, 5, null, null], 4, 0.5), round: patternRound },
    { id: 'wardrobe', play: DressUp, choose: true, sign: (c, t) => put(c, garment(RAILS.body[Math.floor(t * 1.5) % 9]), 0, 0, { scale: 1.3 }), rounds: 1, icon: (c) => { put(c, garment('body.gown'), 0, 22, { scale: 0.86 }); put(c, garment('head.crown'), 0, -66, { scale: 0.56 }); }, round: () => ({}) },
    { id: 'costume', play: Costume, icon: (c) => { put(c, garment('head.pirate'), 0, -48, { scale: 0.82 }); put(c, garment('body.sailor'), 0, 40, { scale: 0.86 }); }, round: costumeRound },
  ],
};
