// Home, the worlds' menus, the little party after each game, and starting up.
import { Scene, stage, W, H, TAU, ease, rand, pick } from './core.js';
import { sfx, audio } from './audio.js';
import { C, KEYS, Backdrop, paper, circ, box, fill, line, put, sprite, starPath } from './art.js';
import { thing, shapeSticker } from './props.js';
import { CAST, Character } from './character.js';
import { WORLDS } from './worlds.js';

const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };

Character.sound = sfx;

export const app = {
  won: new Set(store.get('won', [])),
  turn: (Math.random() * CAST.length) | 0, // whose turn it is; every round someone else comes in
  world: null,
  /** The next kid in line; `next` counts on from there. `host: true` gives the world's own kid instead. */
  kid({ next = 0, host = false, ...o } = {}) {
    const w = this.world;
    return host ? new Character(CAST[w.host % CAST.length], { outfit: w.outfit, ...o }) : new Character(CAST[(this.turn + Number(next)) % CAST.length], o);
  },
  home() { stage.go(() => new Home(), W / 2, H / 2); },
  menu(w, x, y) { this.world = WORLDS.find((q) => q.id === w.id); stage.go(() => new Menu(this.world), x, y); },
  play(g, x, y) { this.world = g.world; stage.go(() => new g.play(g, app), x, y); },
  party(g) { this.won.add(g.id); store.set('won', [...this.won]); stage.go(() => new Party(g)); },
  /** One screen up. In a game it takes two in a row, because a small hand easily swipes back once. */
  back() {
    const s = stage.scene, now = performance.now();
    if (s instanceof Menu) this.home();
    else if (s.g) { if (now - (this.lastBack ?? -1e9) < 2000) this.menu(s.g.world); this.lastBack = now; }
  },
};

const SIGNS = {
  doctor(c, w) { put(c, thing('plaster', 'pink'), w * 0.27, -96, { scale: 1.05 }); put(c, thing('germ', 'green'), w * 0.3, 70, { scale: 0.95 }); },
  magic(c, w) { put(c, thing('cauldron', 'purple'), w * 0.23, 84, { scale: 1 }); put(c, thing('wand'), w * 0.23, -110, { scale: 0.95 }); },
  hair(c, w) { put(c, thing('scissors', 'blue', 0.4), w * 0.29, -84, { scale: 0.95, rot: -0.7 }); put(c, thing('comb', 'yellow'), w * 0.26, 90, { scale: 0.95, rot: 0.15 }); },
  face(c, w) { put(c, thing('brush', 'red'), w * 0.27, -84, { scale: 1.2 }); put(c, thing('pot', 'blue'), w * 0.26, 94, { scale: 0.9 }); },
  craft(c, w, t) {
    put(c, shapeSticker('house', t % 3.1 < 0.13), -w * 0.27, -14, { scale: 0.42, rot: -0.1 + Math.sin(t * 2) * 0.04 });
    put(c, shapeSticker('star', t % 2.6 < 0.13), 0, 66, { scale: 0.4, rot: Math.sin(t * 2 + 1) * 0.06 });
    put(c, shapeSticker('car', t % 3.7 < 0.13), w * 0.26, -40, { scale: 0.4, rot: 0.08 + Math.sin(t * 2 + 2) * 0.04 });
    put(c, thing('scissors', 'red', 0.4), w * 0.3, 116, { scale: 0.8, rot: -0.5 });
  },
};

/** Five big cards, each a little scene from its world. */
class Home extends Scene {
  constructor() {
    super();
    this.back = new Backdrop((c, w) => {
      const g = c.createLinearGradient(0, 0, 0, 800); g.addColorStop(0, '#6CC5E8'); g.addColorStop(1, '#D9F1EE'); c.fillStyle = g; c.fillRect(0, 0, w, H);
      paper(c, `M0,600Q${w * 0.18},450 ${w * 0.4},580T${w * 0.75},540T${w},580L${w},1000L0,1000Z`, '#A5D67C', -10);
      paper(c, `M0,760Q${w * 0.3},690 ${w * 0.55},735T${w},720L${w},1000L0,1000Z`, '#86C45E', -10);
      for (let i = 0; i < 26; i++) { const x = ((i * 0.618) % 1) * w, y = 790 + ((i * 53) % 190); circ(c, x, y, 9, [C.white, C.yellow, C.pink][i % 3]); circ(c, x, y, 4, C.orange); }
    });
    const gap = 36, cw = (W - gap * 2) / 3, ch = 432;
    this.cards = WORLDS.map((w, i) => {
      const top = i < 3, x = top ? cw / 2 + i * (cw + gap) : W / 2 + (i - 3.5) * (cw + gap), y = top ? 40 + ch / 2 : 1000 - 40 - ch / 2;
      const kid = w.id === 'craft' ? null : new Character(CAST[w.host], { x: -cw * 0.17, y: ch / 2 + 26, scale: 0.56, outfit: w.outfit });
      const pic = sprite('card|' + w.id, 700, (c) => { c.beginPath(); c.roundRect(-cw / 2, -ch / 2, cw, ch, 46); c.clip(); const k = ch / H; c.translate(-cw / 2, -ch / 2); c.scale(k, k); w.room(c, cw / k); });
      return { w, x, y, cw, ch, kid, pic, born: 0, hop: 0 };
    });
    this.cards.forEach((q, i) => this.after(0.15 + i * 0.09, () => { this.tween(q, { born: 1 }, 0.5, ease.back); sfx.note(i, 0.12); }));
    this.nextWave = 1.5;
  }
  down(p) {
    if (Math.hypot(p.x - (W - 62), p.y - 900) < 75) { audio.toggle(); sfx.tap(); return; }
    const q = this.cards.find((o) => Math.abs(p.x - o.x) < o.cw / 2 && Math.abs(p.y - o.y) < o.ch / 2);
    if (q) { sfx.yes(); q.kid?.play('cheer'); this.tween(q, { hop: 1 }, 0.4, ease.lin, () => { q.hop = 0; }); this.after(0.3, () => app.menu(q.w, q.x, q.y)); return; }
    this.burst(p.x, p.y, 5, { kind: 'star', color: '#fff', speed: 250, size: 14 }); sfx.note((p.x / 120) | 0, 0.15);
  }
  update(dt) {
    for (const q of this.cards) q.kid?.update(dt);
    this.nextWave -= dt;
    if (this.nextWave < 0) { this.nextWave = rand(3, 5); const k = pick(this.cards.filter((q) => q.kid && !q.kid.action)); k?.kid.play(pick(['wave', 'giggle', 'nod'])); }
  }
  draw(c) {
    this.back.draw(c);
    for (const q of this.cards) {
      const k = Math.max(0.01, q.born) * (1 + Math.sin(q.hop * Math.PI) * 0.06), { cw, ch } = q;
      c.save(); c.translate(q.x, q.y); c.scale(k, k);
      box(c, -cw / 2 - 4, -ch / 2 + 10, cw + 8, ch + 4, 50, 'rgba(45,20,70,.25)');
      box(c, -cw / 2 - 2, -ch / 2 - 2, cw + 4, ch + 4, 48, '#FFFDF6');
      put(c, q.pic, 0, 0, { lift: 0 });
      c.save(); c.beginPath(); c.roundRect(-cw / 2, -ch / 2, cw, ch, 46); c.clip();
      q.kid?.draw(c, { shadow: false }); SIGNS[q.w.id](c, cw, this.t);
      c.restore();
      c.beginPath(); c.roundRect(-cw / 2 + 5, -ch / 2 + 5, cw - 10, ch - 10, 42); c.strokeStyle = '#FFFDF6'; c.lineWidth = 14; c.stroke();
      c.restore();
    }
    c.save(); c.translate(W - 62, 900); circ(c, 0, 0, 46, 'rgba(255,255,255,.8)'); fill(c, 'M-22,-9h13l16,-14v46l-16,-14h-13Z', C.ink); line(c, audio.muted ? 'M14,-9L28,9M28,-9L14,9' : 'M15,-10Q22,0 15,10M22,-17Q34,0 22,17', C.ink, 5); c.restore();
  }
}

class Menu extends Scene {
  constructor(w) {
    super();
    this.w = w; this.back = new Backdrop((c, full) => { w.room(c, full); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, 0, full, H); });
    const n = w.games.length, gap = Math.min(330, (W - 40) / n);
    this.r = Math.min(138, gap * 0.45);
    this.games = w.games.map((g, i) => ({ g, x: W / 2 + (i - (n - 1) / 2) * gap, y: 330 + (i % 2 ? 46 : -20), born: 0, hop: 0 }));
    this.games.forEach((q, i) => this.after(0.2 + i * 0.09, () => { this.tween(q, { born: 1 }, 0.5, ease.back); sfx.note(i, 0.12); }));
    this.kid = app.kid({ x: W / 2, y: 975, scale: 0.72, host: true });
    this.after(0.8, () => this.kid.play('wave'));
  }
  down(p) {
    if (p.x < 140 && p.y < 140) { sfx.tap(); app.home(); return; }
    const q = this.games.find((o) => Math.hypot(p.x - o.x, p.y - o.y) < this.r + 12);
    if (q) { sfx.yes(); this.tween(q, { hop: 1 }, 0.35, ease.lin); this.after(0.12, () => app.play(q.g, q.x, q.y)); return; }
    if (this.kid.hit(p.x, p.y)) { if (Math.random() < 0.35) { sfx.inhale(); this.kid.play('sneeze', { at: () => { const m = this.kid.at('mouth'); this.burst(m.x, m.y, 16, { kind: 'bubble', color: '#BFE6F5', speed: 700, size: 12 }); } }); } else { this.kid.play('giggle'); sfx.giggle(); } }
  }
  update(dt) { this.kid.update(dt); }
  draw(c) {
    this.back.draw(c);
    this.kid.draw(c);
    for (const q of this.games) {
      const k = Math.max(0.01, q.born) * (1 + Math.sin(this.t * 2 + q.x) * 0.015 + Math.sin(q.hop * Math.PI) * 0.12) * (this.r / 125);
      c.save(); c.translate(q.x, q.y); c.scale(k, k);
      circ(c, 0, 12, 128, 'rgba(45,20,70,.22)'); circ(c, 0, 0, 128, '#FFFDF6'); circ(c, 0, 0, 113, this.w.color);
      c.save(); c.beginPath(); c.arc(0, 0, 113, 0, TAU); c.clip(); q.g.icon(c); c.restore();
      if (app.won.has(q.g.id)) { c.save(); c.translate(88, -88); fill(c, starPath(34), C.yellow); line(c, starPath(34), C.orange, 12); fill(c, starPath(34), C.yellow); c.restore(); }
      c.restore();
    }
    circ(c, 72, 78, 54, 'rgba(45,20,70,.2)'); circ(c, 72, 70, 54, '#FFFDF6'); put(c, thing('home'), 72, 70, { scale: 0.62, lift: 0 });
  }
}

/** After three rounds: dance, and pop balloons for a few seconds. */
class Party extends Scene {
  constructor(g) {
    super();
    this.g = g; this.back = new Backdrop((c, full) => { g.world.room(c, full); c.fillStyle = 'rgba(45,20,70,.28)'; c.fillRect(0, 0, full, H); });
    this.kid = app.kid({ x: W / 2, y: 940, scale: 1.05 }); this.kid.play('dance'); this.things = []; this.pops = 0; this.wait = 0; this.left = 9;
    this.after(0.4, () => { sfx.fanfare(); this.burst(W / 2, 300, 70, { speed: 1000, lift: 300, life: 2 }); });
  }
  down(p) {
    const i = this.things.findIndex((o) => Math.hypot(p.x - o.x, p.y - o.y) < 125);
    if (i >= 0) { const [o] = this.things.splice(i, 1); sfx.pop(); sfx.note(this.pops++); this.burst(o.x, o.y, 18, { speed: 520 }); } else if (this.kid.hit(p.x, p.y)) { sfx.giggle(); this.burst(p.x, p.y, 8, { kind: 'star', color: C.yellow }); }
  }
  update(dt) {
    this.kid.update(dt); this.left -= dt; this.wait -= dt;
    if (this.wait <= 0 && this.left > 2) { this.wait = 0.45; const left = Math.random() < 0.5; this.things.push({ x: left ? rand(100, W / 2 - 220) : rand(W / 2 + 220, W - 100), y: H + 100, v: rand(210, 320), s: rand(1.1, 1.4), sp: thing('balloon', pick(KEYS)), k: rand(9) }); }
    for (const o of this.things) { o.y -= o.v * dt; o.x += Math.sin(this.t * 2 + o.k) * 30 * dt; }
    if (this.left <= 0 && !this.locked) app.menu(this.g.world);
  }
  draw(c) {
    this.back.draw(c);
    c.save(); c.translate(W / 2, 520); c.rotate(this.t * 0.25); for (let i = 0; i < 10; i++) { c.rotate(TAU / 10); fill(c, 'M0,0L-110,-1100L110,-1100Z', 'rgba(255,240,180,.1)'); } c.restore();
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
if ('serviceWorker' in navigator && location.protocol === 'https:' && !globalThis.NO_SW) navigator.serviceWorker.register('sw.js').catch(() => {});
