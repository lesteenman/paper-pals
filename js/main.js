// Home, the worlds' menus, the little party after each game, and starting up.
import { Scene, stage, W, H, EDGE, TAU, ease, rand, pick } from './core.js';
import { sfx, audio, speech } from './audio.js';
import { C, KEYS, Backdrop, paper, circ, box, fill, line, put, sprite, starPath } from './art.js';
import { thing, shapeSticker } from './props.js';
import { FAMILY, PETS, Character, Pet } from './character.js';
import { care } from './bathroom.js';
import { WORLDS } from './worlds.js';
import { Choose } from './paint.js';
import { dressSign } from './dressup.js';
import { spaceSign } from './space.js';
import { groupPic } from './family.js';
import { foodSign } from './food.js';
import { Slider } from './slide.js';
import { update } from './update.js';

const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };

Character.sound = sfx;
Pet.sound = sfx;

/** Grown-ups are drawn a little smaller than life, so that they fit where the children fit. */
const FIT = { mum: 0.86, dad: 0.82 };
/** How large a head really is on the stage: a measure that works for tall and small people alike. */
const headScale = (k) => Math.abs(k.at('eyeR').x - k.at('eyeL').x) / (k.def.anchors.eyeR.at[0] - k.def.anchors.eyeL.at[0]);

export const app = {
  won: new Set(store.get('won', [])),
  turn: (Math.random() * FAMILY.length) | 0, // whose turn it is; every round someone else comes in
  world: null,
  slid: {}, // how far each menu was slid, to come back to the same place
  /**
   * Someone for a game: the next person in line, `next` places further on, a certain one (`who`),
   * or the world's own (`host`). `head` sets the size by the head instead of by the body.
   */
  kid({ next = 0, who, host = false, head, scale = 1, ...o } = {}) {
    const w = this.world;
    if (host && w.pets) return this.pet({ ...o, scale: scale * 1.15 });
    if (host) { who = w.host; o.outfit = w.outfit; }
    const def = FAMILY.find((d) => d.id === who) ?? FAMILY[(this.turn + Number(next)) % FAMILY.length];
    const k = new Character(def, { ...o, scale: scale * (FIT[def.id] ?? 1) });
    if (host) w.wear?.(k);
    if (head) { const still = k.still; k.still = true; k.scale = 1; k.update(0); k.scale = head / headScale(k); k.still = still; k.update(0); }
    return k;
  },
  /** The cat and the dog take turns, unless `who` says which. */
  pet({ who, sit = true, ...o } = {}) {
    const p = new Pet(PETS.find((d) => d.id === who) ?? PETS[this.turn % PETS.length], o);
    p.sit = sit;
    return p;
  },
  home() { stage.go(() => new Home(), W / 2, H / 2); },
  /** A world with `direct` has no menu: its card opens its first game, and leaving that goes home. */
  menu(w, x, y) { if (w.direct) { this.home(); return; } this.world = WORLDS.find((q) => q.id === w.id); stage.go(() => new Menu(this.world), x, y); },
  /** Some games first ask who it is for (`choose`: true, or a scene of its own), unless `who` says so. */
  play(g, x, y, who) {
    this.world = g.world; if (g.choose) g.guest = who;
    const S = g.choose && !who ? (g.choose === true ? Choose : g.choose) : g.play;
    stage.go(() => new S(g, app), x, y);
  },
  party(g) { this.won.add(g.id); store.set('won', [...this.won]); stage.go(() => new Party(g)); },
  /** One screen up. In a game it takes two in a row, because a small hand easily swipes back once. */
  back() {
    const s = stage.scene, now = performance.now();
    if (s instanceof Menu) this.home();
    else if (s.g) { if (now - (this.lastBack ?? -1e9) < 2000) this.menu(s.g.world); this.lastBack = now; }
  },
};

const SIGNS = {
  family(c, w) { put(c, groupPic(false), w * 0.24, 66, { scale: 1.2 }); },
  doctor(c, w) { put(c, thing('plaster', 'pink'), w * 0.27, -96, { scale: 1.05 }); put(c, thing('germ', 'green'), w * 0.3, 70, { scale: 0.95 }); },
  magic(c, w) { put(c, thing('cauldron', 'purple'), w * 0.23, 84, { scale: 1 }); put(c, thing('wand'), w * 0.23, -110, { scale: 0.95 }); },
  hair(c, w) { put(c, thing('scissors', 'blue', 0.4), w * 0.29, -84, { scale: 0.95, rot: -0.7 }); put(c, thing('comb', 'yellow'), w * 0.26, 90, { scale: 0.95, rot: 0.15 }); },
  face(c, w) { put(c, thing('brush', 'red'), w * 0.27, -84, { scale: 1.2 }); put(c, thing('pot', 'blue'), w * 0.26, 94, { scale: 0.9 }); },
  routine(c, w) { put(c, care('toothbrush', 'purple', '#FF9CC2'), w * 0.2, -120, { scale: 0.66 }); put(c, care('towel', 'pink'), w * 0.29, 112, { scale: 0.8, rot: 0.1 }); },
  dressup: dressSign,
  pets() {}, // the dog and the cat fill the card themselves
  trains(c, w, t) { put(c, thing('engine', 'red'), w * 0.25, 120 + Math.abs(Math.sin(t * 5)) * -4, { scale: 1.25 }); },
  space: spaceSign,
  food: foodSign,
  craft(c, w, t) {
    put(c, shapeSticker('house', t % 3.1 < 0.13), w * 0.27, 96, { scale: 0.36, rot: Math.sin(t * 2) * 0.04 });
    put(c, thing('scissors', 'red', 0.4), w * 0.28, -96, { scale: 1, rot: -0.6 });
  },
};

/**
 * The cards, kept while the app is open: who is on them, `base` with only the room, and `shot` with everyone in it.
 * Each frame only copies shots. While the cards fly in nobody moves; after that a few shots are repainted per frame,
 * so ten living cards cost no more than three.
 */
const cardPics = { gen: -1, map: new Map() };
const REPAINTS = 3;
const CARD_PAD = 16;
const cardCanvas = (cw, ch) => {
  const k = stage.px, v = document.createElement('canvas');
  v.width = Math.ceil((cw + CARD_PAD * 2) * k); v.height = Math.ceil((ch + CARD_PAD * 2) * k);
  const c = v.getContext('2d'); c.setTransform(k, 0, 0, k, v.width / 2, v.height / 2);
  return c;
};
const putCard = (c, v, { cw, ch }) => c.drawImage(v, -cw / 2 - CARD_PAD, -ch / 2 - CARD_PAD, cw + CARD_PAD * 2, ch + CARD_PAD * 2);

const homeBack = new Backdrop((c, w) => {
  const g = c.createLinearGradient(0, 0, 0, 800); g.addColorStop(0, '#6CC5E8'); g.addColorStop(1, '#D9F1EE'); c.fillStyle = g; c.fillRect(0, 0, w, H);
  paper(c, `M0,600Q${w * 0.18},450 ${w * 0.4},580T${w * 0.75},540T${w},580L${w},1000L0,1000Z`, '#A5D67C', -10);
  paper(c, `M0,760Q${w * 0.3},690 ${w * 0.55},735T${w},720L${w},1000L0,1000Z`, '#86C45E', -10);
  for (let i = 0; i < 26; i++) { const x = ((i * 0.618) % 1) * w, y = 790 + ((i * 53) % 190); circ(c, x, y, 9, [C.white, C.yellow, C.pink][i % 3]); circ(c, x, y, 4, C.orange); }
});

/** The flags beside the sound button: the language of the voice. */
const FLAG = { w: 84, h: 56, y: 944, at: { nl: 252, en: 158 } }; // `at`: how far from the right
const flags = {
  nl(c, w, h) { c.fillStyle = '#C8283C'; c.fillRect(-w / 2, -h / 2, w, h / 3); c.fillStyle = '#fff'; c.fillRect(-w / 2, -h / 6, w, h / 3); c.fillStyle = '#23468F'; c.fillRect(-w / 2, h / 6, w, h / 3); },
  en(c, w, h) {
    const x = w / 2, y = h / 2, cross = `M${-x},${-y}L${x},${y}M${x},${-y}L${-x},${y}`, plus = `M0,${-y}V${y}M${-x},0H${x}`;
    c.fillStyle = '#23468F'; c.fillRect(-x, -y, w, h); line(c, cross, '#fff', 12); line(c, cross, '#C8283C', 4); line(c, plus, '#fff', 19); line(c, plus, '#C8283C', 11);
  },
};
function drawFlag(c, lang) {
  const { w, h } = FLAG, on = speech.lang === lang;
  c.save(); c.translate(W - FLAG.at[lang], FLAG.y);
  if (on) box(c, -w / 2 - 7, -h / 2 - 7, w + 14, h + 14, 17, C.ink); else c.scale(0.8, 0.8);
  box(c, -w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 13, '#fff');
  c.save(); if (!on) c.globalAlpha *= 0.45; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 10); c.clip(); flags[lang](c, w, h); c.restore();
  if (speech.missing(lang)) { line(c, 'M-34,20L34,-20', '#fff', 15); line(c, 'M-34,20L34,-20', C.ink, 7); } // this tablet has no voice for it
  c.restore();
}

/** Big cards, each a little scene from its world: three beside each other, or two rows that slide. */
class Home extends Scene {
  constructor() {
    super();
    this.back = homeBack;
    if (cardPics.gen !== stage.cacheId) { cardPics.gen = stage.cacheId; cardPics.map.clear(); }
    const gap = 36, n = WORLDS.length, slides = n > 6, cw = slides ? (W - gap * 2) / 3.3 : (W - gap * 2) / 3, ch = 420, cols = Math.ceil(n / 2);
    this.row = new Slider(slides ? cols * (cw + gap) - gap : 0, app.slid.home);
    this.cards = WORLDS.map((w, i) => {
      const top = slides ? i % 2 === 0 : i < 3, x = slides ? cw / 2 + ((i / 2) | 0) * (cw + gap) : top ? cw / 2 + i * (cw + gap) : W / 2 + (i - 3 - (n - 4) / 2) * (cw + gap), y = (top ? 22 : 22 + ch + 26) + ch / 2; // the strip below is for sound and updates
      return { w, x, y, cw, ch, born: 0, hop: 0, wait: 0 };
    });
    this.live = false; this.entered = false;
    this.nextWave = 1.5;
  }
  /** Makes a card, or takes the one from last time. */
  prepare(q) {
    const { w, cw, ch } = q;
    q.card = cardPics.map.get(w.id);
    if (q.card) {
      const busy = [q.card.kid, q.card.cat].filter((o) => o?.action);
      for (const o of busy) { o.stop(); o.update(0.2); } // left while cheering: come back calm
      if (busy.length) this.paint(q);
      return;
    }
    let kid, cat = null;
    if (w.pets) {
      kid = app.pet({ who: 'dog', x: -cw * 0.2, y: ch / 2 - 30, scale: 0.86 }); cat = app.pet({ who: 'cat', x: cw * 0.24, y: ch / 2 - 26, scale: 0.8, flip: true });
      for (const o of [kid, cat]) { o.still = true; o.update(0); o.still = false; } // sit down at once
    } else { kid = app.kid({ who: w.host, x: -cw * 0.17, y: 0, head: 0.68, outfit: w.outfit }); w.wear?.(kid); kid.y = -18 - kid.at('nose').y; kid.update(0); }
    const b = cardCanvas(cw, ch), k = ch / H;
    box(b, -cw / 2 - 4, -ch / 2 + 10, cw + 8, ch + 4, 50, 'rgba(45,20,70,.25)');
    box(b, -cw / 2 - 2, -ch / 2 - 2, cw + 4, ch + 4, 48, '#FFFDF6');
    b.beginPath(); b.roundRect(-cw / 2, -ch / 2, cw, ch, 46); b.clip();
    b.translate(-cw / 2, -ch / 2); b.scale(k, k); w.room(b, cw / k);
    q.card = { kid, cat, base: b.canvas, shot: cardCanvas(cw, ch), t: 0 };
    cardPics.map.set(w.id, q.card);
    this.paint(q);
  }
  /** Everyone on the card as they are now. */
  paint(q) {
    const { w, cw, ch } = q, { kid, cat, base, shot: c, t } = q.card;
    c.clearRect(-cw, -ch, cw * 2, ch * 2); putCard(c, base, q);
    c.save(); c.beginPath(); c.roundRect(-cw / 2, -ch / 2, cw, ch, 46); c.clip();
    if (cat) SIGNS[w.id](c, cw, t); kid.draw(c, { shadow: !!cat }); cat?.draw(c); if (!cat) SIGNS[w.id](c, cw, t);
    c.restore();
    c.beginPath(); c.roundRect(-cw / 2 + 5, -ch / 2 + 5, cw - 10, ch - 10, 42); c.strokeStyle = '#FFFDF6'; c.lineWidth = 14; c.stroke();
  }
  shows(q) { return Math.abs(q.x - this.row.x - W / 2) <= W / 2 + EDGE + q.cw / 2 + 10; }
  /** The first time, one card is painted per frame, before any of them moves. */
  getReady() {
    let painted = false;
    for (const q of this.cards) if (!q.card) { if (painted) return; painted = !cardPics.map.has(q.w.id); this.prepare(q); }
    if (painted) return;
    this.entered = true;
    this.cards.forEach((q, i) => this.after(0.15 + i * 0.09, () => { this.tween(q, { born: 1 }, 0.5, ease.back, () => { if (i === this.cards.length - 1) this.live = true; }); sfx.note(i, 0.12); }));
  }
  settle(old) {
    this.t = old.t;
    if (!old.live) return; // still coming in: that starts over
    for (const q of this.cards) { this.prepare(q); q.born = 1; }
    this.entered = this.live = true;
  }
  down(p) {
    if (Math.hypot(p.x - (W - 50), p.y - 944) < 62) { audio.toggle(); sfx.tap(); return; }
    const lang = Math.abs(p.y - FLAG.y) < 50 && Object.keys(FLAG.at).find((l) => Math.abs(p.x - W + FLAG.at[l]) < 47);
    if (lang) { sfx.tap(); speech.choose(lang); return; }
    if (update.on && p.x < 170 && p.y > 910) { update.now(); return; } // for grown-ups: look for a new version now
    const dir = this.row.arrow(p, 455); if (dir) { sfx.whoosh(); this.row.page(dir); return; }
    this.row.down(p);
  }
  move(p) { this.row.move(p); }
  up(p) {
    if (!this.row.up(p) || this.opening) return;
    const x = p.x + this.row.x, q = this.cards.find((o) => Math.abs(x - o.x) < o.cw / 2 && Math.abs(p.y - o.y) < o.ch / 2);
    if (q && q.born) { this.opening = this.live = true; sfx.yes(); q.card.kid.play('cheer'); q.card.cat?.play('cheer'); this.tween(q, { hop: 1 }, 0.4, ease.lin, () => { q.hop = 0; }); this.after(0.3, () => (q.w.direct ? app.play(q.w.games[0], q.x - this.row.x, q.y) : app.menu(q.w, q.x - this.row.x, q.y))); return; }
    this.burst(p.x, p.y, 5, { kind: 'star', color: '#fff', speed: 250, size: 14 }); sfx.note((p.x / 120) | 0, 0.15);
  }
  update(dt) {
    this.row.update(dt); app.slid.home = this.row.x;
    if (!this.entered) this.getReady();
    if (!this.live) return;
    const seen = this.cards.filter((q) => this.shows(q)), due = (q) => q.wait * (q.card.kid.action ? 3 : 1); // whoever waves goes first
    for (const q of seen) q.wait += dt;
    for (const q of seen.sort((a, b) => due(b) - due(a)).slice(0, REPAINTS)) {
      const d = Math.min(q.wait, 0.1); q.wait = 0;
      q.card.t += d; q.card.kid.update(d); q.card.cat?.update(d); this.paint(q);
    }
    this.nextWave -= dt;
    if (this.nextWave < 0) { this.nextWave = rand(3, 5); const k = pick(seen.filter((q) => !q.card.kid.action)); k?.card.kid.play(pick(['wave', 'giggle', 'nod'])); }
  }
  draw(c) {
    this.back.draw(c);
    for (const q of this.cards) {
      if (!q.born || !this.shows(q)) continue;
      const k = q.born * (1 + Math.sin(q.hop * Math.PI) * 0.06);
      c.save(); c.translate(q.x - this.row.x, q.y); c.scale(k, k);
      putCard(c, q.card.shot.canvas, q);
      c.restore();
    }
    this.row.drawArrows(c, 455, this.t);
    if (update.on) { // small and pale: it is for grown-ups
      c.fillStyle = 'rgba(45,20,70,.5)'; c.font = '22px sans-serif'; c.textBaseline = 'middle'; c.fillText(update.label, 24, 952);
      if (update.next || update.checking) { c.beginPath(); c.arc(8, 951, 8, this.t * 5, this.t * 5 + (update.next ? TAU : TAU * 0.7)); c.strokeStyle = update.next ? C.green : 'rgba(45,20,70,.5)'; c.lineWidth = 4; c.stroke(); }
    }
    for (const l in FLAG.at) drawFlag(c, l);
    c.save(); c.translate(W - 50, 944); circ(c, 0, 0, 46, 'rgba(255,255,255,.8)'); fill(c, 'M-22,-9h13l16,-14v46l-16,-14h-13Z', C.ink); line(c, audio.muted ? 'M14,-9L28,9M28,-9L14,9' : 'M15,-10Q22,0 15,10M22,-17Q34,0 22,17', C.ink, 5); c.restore();
  }
}

class Menu extends Scene {
  constructor(w) {
    super();
    this.w = w; this.back = new Backdrop((c, full) => { w.room(c, full); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, 0, full, H); });
    // If the buttons would get small, the row slides, with half a button showing that there is more.
    const n = w.games.length, fits = W / n >= 250, gap = fits ? Math.min(330, W / n) : W / (Math.round(W / 270 - 0.5) + 0.5);
    this.r = Math.min(138, gap * 0.45); this.row = new Slider(fits ? 0 : n * gap, app.slid[w.id]);
    this.games = w.games.map((g, i) => ({ g, x: fits ? W / 2 + (i - (n - 1) / 2) * gap : (i + 0.5) * gap, y: 330 + (i % 2 ? 46 : -20), born: 0, hop: 0 }));
    this.games.forEach((q, i) => this.after(0.2 + i * 0.09, () => { this.tween(q, { born: 1 }, 0.5, ease.back); sfx.note(i, 0.12); }));
    this.kid = app.kid({ x: W / 2, y: 975, scale: w.host === 'dad' ? 0.64 : 0.7, host: true });
    // The pets come along: both in their own world, one of them everywhere else.
    const side = Math.min(420, W * 0.33);
    if (w.pets) { this.kid = app.pet({ who: 'dog', x: W / 2 - 190, y: 965, scale: 1.05 }); this.pet = app.pet({ who: 'cat', x: W / 2 + 200, y: 965, scale: 1, flip: true }); } else { app.turn++; this.pet = app.pet({ x: W / 2 + side, y: 965, scale: 0.85, flip: true }); }
    this.after(0.8, () => { this.kid.play('wave'); this.pet.play('nod'); });
  }
  down(p) {
    if (p.x < 140 && p.y < 140) { sfx.tap(); app.home(); return; }
    const dir = this.row.arrow(p, 340); if (dir) { sfx.whoosh(); this.row.page(dir); return; }
    this.row.down(p);
  }
  move(p) { this.row.move(p); }
  up(p) {
    if (!this.row.up(p) || this.opening) return;
    const q = this.games.find((o) => Math.hypot(p.x + this.row.x - o.x, p.y - o.y) < this.r + 12);
    if (q) { this.opening = true; sfx.yes(); this.tween(q, { hop: 1 }, 0.35, ease.lin); this.after(0.12, () => app.play(q.g, q.x - this.row.x, q.y)); return; }
    if (this.pet.hit(p.x, p.y)) { this.pet.play('giggle'); sfx.giggle(); return; }
    if (this.kid.hit(p.x, p.y)) { if (Math.random() < 0.35) { sfx.inhale(); this.kid.play('sneeze', { at: () => { const m = this.kid.at('mouth'); this.burst(m.x, m.y, 16, { kind: 'bubble', color: '#BFE6F5', speed: 700, size: 12 }); } }); } else { this.kid.play('giggle'); sfx.giggle(); } }
  }
  settle(old) { this.t = old.t; this.tweens = []; this.timers = []; for (const q of this.games) q.born = 1; }
  update(dt) { this.kid.update(dt); this.pet.update(dt); this.row.update(dt); app.slid[this.w.id] = this.row.x; }
  draw(c) {
    this.back.draw(c);
    this.kid.draw(c); this.pet.draw(c);
    for (const q of this.games) {
      const k = Math.max(0.01, q.born) * (1 + Math.sin(this.t * 2 + q.x) * 0.015 + Math.sin(q.hop * Math.PI) * 0.12) * (this.r / 125);
      if (Math.abs(q.x - this.row.x - W / 2) > W / 2 + EDGE + this.r * 1.2) continue;
      c.save(); c.translate(q.x - this.row.x, q.y); c.scale(k, k);
      circ(c, 0, 12, 128, 'rgba(45,20,70,.22)'); circ(c, 0, 0, 128, '#FFFDF6'); circ(c, 0, 0, 113, this.w.color);
      c.save(); c.beginPath(); c.arc(0, 0, 113, 0, TAU); c.clip(); q.g.icon(c); c.restore();
      if (app.won.has(q.g.id)) { c.save(); c.translate(88, -88); fill(c, starPath(34), C.yellow); line(c, starPath(34), C.orange, 12); fill(c, starPath(34), C.yellow); c.restore(); }
      c.restore();
    }
    this.row.drawArrows(c, 340, this.t);
    circ(c, 72, 78, 54, 'rgba(45,20,70,.2)'); circ(c, 72, 70, 54, '#FFFDF6'); put(c, thing('home'), 72, 70, { scale: 0.62, lift: 0 });
  }
}

/** After three rounds: dance, and pop balloons for a few seconds. */
class Party extends Scene {
  constructor(g) {
    super();
    this.g = g; this.back = new Backdrop((c, full) => { g.world.room(c, full); c.fillStyle = 'rgba(45,20,70,.28)'; c.fillRect(0, 0, full, H); });
    const hero = g.hero?.(), star = hero || PETS.some((d) => d.id === g.guest); // sometimes the party is for the dog, the cat, or whoever the game was about
    this.kid = hero ?? (star ? app.pet({ who: g.guest, x: W / 2, y: 930, scale: 1.6, sit: false }) : app.kid({ who: g.guest, x: W / 2, y: 940, scale: 1.05 })); this.kid.play('dance'); // a patient who got better dances at the party
    this.pets = [app.pet({ who: 'dog', x: W / 2 - 330, y: 950, scale: 0.95, sit: false }), app.pet({ who: 'cat', x: W / 2 + 330, y: 950, scale: 0.95, sit: false, flip: true })];
    if (star) this.pets = [app.kid({ who: 'little', x: W / 2 - 380, y: 950, scale: 0.75 }), app.kid({ who: 'big', x: W / 2 + 380, y: 950, scale: 0.75 })];
    for (const q of this.pets) q.play('dance');
    if (g.look) this.kid.hooks = g.look; // still wearing the face paint
    g.wear?.(this.kid); // or the new hairdo
    this.things = []; this.pops = 0; this.wait = 0; this.left = 9;
    this.after(0.4, () => { sfx.fanfare(); this.burst(W / 2, 300, 70, { speed: 1000, lift: 300, life: 2 }); });
  }
  down(p) {
    const i = this.things.findIndex((o) => Math.hypot(p.x - o.x, p.y - o.y) < 125);
    if (i >= 0) { const [o] = this.things.splice(i, 1); sfx.pop(); sfx.note(this.pops++); this.burst(o.x, o.y, 18, { speed: 520 }); } else if (this.kid.hit(p.x, p.y)) { sfx.giggle(); this.burst(p.x, p.y, 8, { kind: 'star', color: C.yellow }); }
  }
  update(dt) {
    this.kid.update(dt); for (const q of this.pets) q.update(dt); this.left -= dt; this.wait -= dt;
    if (this.wait <= 0 && this.left > 2) { this.wait = 0.45; const left = Math.random() < 0.5; this.things.push({ x: left ? rand(100, W / 2 - 220) : rand(W / 2 + 220, W - 100), y: H + 100, v: rand(210, 320), s: rand(1.1, 1.4), sp: thing('balloon', pick(KEYS)), k: rand(9) }); }
    for (const o of this.things) { o.y -= o.v * dt; o.x += Math.sin(this.t * 2 + o.k) * 30 * dt; }
    if (this.left <= 0 && !this.locked) app.menu(this.g.world);
  }
  draw(c) {
    this.back.draw(c);
    c.save(); c.translate(W / 2, 520); c.rotate(this.t * 0.25); for (let i = 0; i < 10; i++) { c.rotate(TAU / 10); fill(c, 'M0,0L-110,-1100L110,-1100Z', 'rgba(255,240,180,.1)'); } c.restore();
    for (const q of this.pets) q.draw(c);
    this.kid.draw(c);
    for (const o of this.things) put(c, o.sp, o.x, o.y, { scale: o.s, rot: Math.sin(this.t * 2 + o.k) * 0.12 });
  }
}

// ---- starting up, and behaving like an app
const standalone = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
stage.onTouch = (e) => {
  if (e.pointerType !== 'touch') return;
  if (!standalone && !document.fullscreenElement) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.then(() => screen.orientation?.lock?.('landscape')?.catch(() => {})).catch(() => {});
  if (!app.awake && navigator.wakeLock) { app.awake = true; navigator.wakeLock.request('screen').then((l) => l.addEventListener('release', () => { app.awake = false; })).catch(() => {}); }
};
document.addEventListener('visibilitychange', () => { stage.paused = document.hidden; });
// Android's back gesture goes one screen up instead of leaving.
try { history.pushState(1, ''); addEventListener('popstate', () => { if (!(stage.scene instanceof Home)) { app.back(); history.pushState(1, ''); } else history.back(); }); } catch { /* embedded page */ }
globalThis.kids = { app, stage, WORLDS };
stage.start(() => new Home());
if ((location.protocol === 'https:' || globalThis.TEST_SW) && !globalThis.NO_SW) update.start(() => stage.scene instanceof Home && !stage.wipe && !stage.scene.opening, () => stage.scene.idle, globalThis.TEST_SW);
