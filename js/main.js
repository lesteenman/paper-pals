// Home, the worlds' menus, the little party after each game, and starting up.
import { Scene, stage, W, H, TAU, ease, rand, pick } from './core.js';
import { sfx, audio } from './audio.js';
import { C, KEYS, Backdrop, paper, circ, box, fill, line, put, shade, starPath, face } from './art.js';
import { thing, drawThing, SHAPES } from './props.js';
import { CAST, Character } from './character.js';
import { WORLDS } from './worlds.js';

const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };

Character.sound = sfx;

export const app = {
  who: Math.min(store.get('who', 0), CAST.length - 1),
  won: new Set(store.get('won', [])),
  /** The chosen character. `next: true | n` gives a friend instead. */
  kid({ next = 0, ...o } = {}) { return new Character(CAST[(this.who + Number(next)) % CAST.length], o); },
  choose(i) { this.who = i; store.set('who', i); },
  home() { this.level = 0; stage.go(() => new Home(), W / 2, H / 2); },
  menu(w, x, y) { this.level = 1; stage.go(() => new Menu(WORLDS.find((q) => q.id === w.id)), x, y); },
  play(g, x, y) { this.level = 2; stage.go(() => new g.play(g, app), x, y); },
  party(g) { this.won.add(g.id); store.set('won', [...this.won]); stage.go(() => new Party(g)); },
  back() { const s = stage.scene; if (s instanceof Menu) this.home(); else if (s.g) this.menu(s.g.world); },
};

/** Little buildings, drawn around the middle of their base. */
const BUILDINGS = {
  doctor(c) { paper(c, 'M-112,0L-112,-230Q-112,-244 -98,-244L98,-244Q112,-244 112,-230L112,0Z', '#FFF9EF'); paper(c, 'M-60,-230h120v-90h-120Z', C.red); fill(c, 'M-13,-308h26v24h24v26h-24v24h-26v-24h-24v-26h24Z', '#fff'); for (const x of [-86, 34]) for (const y of [-206, -132]) box(c, x, y, 52, 50, 8, '#8FD0E4'); box(c, -32, -82, 64, 82, 10, '#2E7F78'); box(c, -3, -82, 6, 82, 0, '#FFF9EF'); },
  magic(c) { paper(c, 'M-84,0L-104,-150L104,-150L84,0Z', '#8A56C2'); paper(c, 'M-138,-140Q-40,-190 -14,-300Q0,-372 58,-366Q30,-340 40,-296Q60,-190 138,-140Q0,-110 -138,-140Z', '#46296F'); circ(c, 0, -196, 24, C.yellow); line(c, 'M0,-220L0,-172M-24,-196L24,-196', '#46296F', 6); fill(c, 'M-32,0L-32,-56C-32,-104 32,-104 32,-56L32,0Z', '#2A1748'); circ(c, 18, -46, 6, C.yellow); circ(c, -62, -88, 16, C.yellow); circ(c, 64, -92, 16, C.yellow); },
  hair(c) { paper(c, 'M-108,0L-108,-206L108,-206L108,0Z', '#F9B08F'); for (let i = 0; i < 6; i++) fill(c, `M${-126 + i * 42},-206h42v44a21,21 0 0 1 -42,0Z`, i % 2 ? '#fff' : C.red); box(c, -126, -222, 252, 24, 8, C.red); c.save(); c.translate(0, -268); c.scale(0.95, 0.95); drawThing(c, 'comb', C.yellow); c.restore(); box(c, -88, -124, 84, 82, 10, '#C9E8EC'); box(c, 24, -118, 62, 118, 10, '#B9482F'); circ(c, 38, -58, 6, C.yellow); },
  face(c) { paper(c, 'M-124,0L-92,-176L92,-176L124,0Z', '#fff'); for (const [a, b, d, e] of [[-124, -78, -92, -57], [-28, 28, -21, 21], [78, 124, 57, 92]]) fill(c, `M${a},0L${d},-176L${e},-176L${b},0Z`, C.blue); paper(c, 'M-120,-160Q-20,-220 0,-320Q20,-220 120,-160Q0,-120 -120,-160Z', C.yellow); line(c, 'M0,-320L0,-372', C.ink, 8); fill(c, 'M4,-372L60,-352L4,-332Z', C.red); fill(c, 'M-40,0Q-30,-90 0,-112Q30,-90 40,0Z', '#24407F'); },
  craft(c) { paper(c, 'M-104,0L-104,-176L104,-176L104,0Z', '#FFE7B8'); paper(c, 'M-128,-164L0,-268L128,-164Z', C.green); for (const [x, k, h] of [[-54, 'red', 60], [0, 'blue', 82], [54, 'orange', 60]]) { box(c, x - 15, -238 - h, 30, h + 20, 2, C[k]); fill(c, `M${x - 15},${-238 - h}L${x},${-276 - h}L${x + 15},${-238 - h}Z`, '#F6D9AE'); fill(c, `M${x - 5},${-263 - h}L${x},${-276 - h}L${x + 5},${-263 - h}Z`, C[k]); } paper(c, 'M-128,-164L0,-238L128,-164Z', C.green); box(c, -78, -118, 56, 56, 8, '#8FD0E4'); box(c, 14, -106, 60, 106, 10, C.pink); circ(c, 28, -50, 6, '#fff'); },
};

class Home extends Scene {
  constructor() {
    super();
    this.back = new Backdrop((c) => {
      const g = c.createLinearGradient(0, 0, 0, 700); g.addColorStop(0, '#6CC5E8'); g.addColorStop(1, '#D9F1EE'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      circ(c, W * 0.5, 210, 130, 'rgba(255,240,170,.4)'); circ(c, W * 0.5, 210, 92, '#FFE07A'); face(c, W * 0.5, 200, 1.1);
      paper(c, `M0,560Q${W * 0.18},400 ${W * 0.4},540T${W * 0.75},500T${W},540L${W},1000L0,1000Z`, '#A5D67C', -10);
      paper(c, `M0,640Q${W * 0.25},560 ${W * 0.5},620T${W},610L${W},1000L0,1000Z`, '#86C45E', -10);
      paper(c, `M0,800Q${W * 0.3},735 ${W * 0.55},775T${W},760L${W},1000L0,1000Z`, '#6BB04C', -10);
      for (let i = 0; i < 26; i++) { const x = (i * 211 + 30) % W, y = 830 + ((i * 53) % 150); circ(c, x, y, 9, [C.white, C.yellow, C.pink][i % 3]); circ(c, x, y, 4, C.orange); }
    });
    this.houses = WORLDS.map((w, i) => ({ w, x: ((i + 0.5) / WORLDS.length) * (W - 40) + 20, y: 700 + (i % 2) * 34, hop: 0 }));
    this.kids = CAST.map((d, i) => new Character(d, { x: W / 2 + (i - (CAST.length - 1) / 2) * Math.min(250, W / (CAST.length + 1)), y: 965, scale: 0.4 }));
    this.after(0.7, () => this.kids[app.who].play('wave'));
    this.clouds = [0.1, 0.42, 0.8].map((f, i) => ({ x: f * W, y: 110 + (i % 2) * 90, s: 0.34 + i * 0.08 }));
  }
  down(p) {
    if (p.x > W - 130 && p.y < 130) { audio.toggle(); sfx.tap(); return; }
    const k = this.kids.findIndex((q) => Math.abs(p.x - q.x) < 100 && p.y > q.y - 290 && p.y < q.y + 30);
    if (k >= 0) { if (app.who === k) { this.kids[k].play('giggle'); sfx.giggle(); } else { app.choose(k); this.kids[k].play('cheer'); sfx.win(); } this.burst(this.kids[k].x, 720, 14, { kind: 'star', color: C.yellow }); return; }
    const h = this.houses.find((q) => Math.abs(p.x - q.x) < 135 && p.y > q.y - 390 && p.y < q.y + 20);
    if (h) { sfx.yes(); this.tween(h, { hop: 1 }, 0.4, ease.lin, () => { h.hop = 0; }); this.after(0.15, () => app.menu(h.w, h.x, h.y - 120)); return; }
    this.burst(p.x, p.y, 5, { kind: 'star', color: '#fff', speed: 250, size: 14 }); sfx.note((p.x / 120) | 0, 0.15);
  }
  update(dt) {
    for (const k of this.kids) k.update(dt);
    this.kids.forEach((k, i) => { const s = i === app.who ? 0.47 : 0.38; k.scale += (s - k.scale) * Math.min(1, dt * 10); });
    for (const c of this.clouds) { c.x += dt * 9; if (c.x > W + 140) c.x = -140; }
  }
  draw(c) {
    this.back.draw(c);
    for (const q of this.clouds) { c.save(); c.translate(q.x, q.y); c.scale(q.s, q.s); fill(c, SHAPES.cloud, '#fff'); c.restore(); }
    for (const h of this.houses) { const j = Math.sin(h.hop * Math.PI), b = Math.sin(this.t * 1.7 + h.x) * 0.008; c.save(); c.translate(h.x, h.y); c.scale((1.08 + j * 0.08) * (1 - b), (1.08 - j * 0.1) * (1 + b)); BUILDINGS[h.w.id](c); c.restore(); }
    this.kids.forEach((k, i) => { if (i === app.who) { c.globalAlpha = 0.9; c.fillStyle = C.yellow; c.beginPath(); c.ellipse(k.x, k.y + 2, 92, 22, 0, 0, TAU); c.fill(); c.globalAlpha = 1; } k.draw(c, { shadow: i !== app.who }); });
    c.save(); c.translate(W - 66, 66); circ(c, 0, 0, 42, 'rgba(255,255,255,.75)'); fill(c, 'M-22,-9h13l16,-14v46l-16,-14h-13Z', C.ink); line(c, audio.muted ? 'M14,-9L28,9M28,-9L14,9' : 'M15,-10Q22,0 15,10M22,-17Q34,0 22,17', C.ink, 5); c.restore();
  }
}

class Menu extends Scene {
  constructor(w) {
    super();
    this.w = w; this.back = new Backdrop((c) => { w.room(c, W, H); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, 0, W, H); });
    const n = w.games.length, gap = Math.min(330, (W - 40) / n);
    this.r = Math.min(138, gap * 0.45);
    this.games = w.games.map((g, i) => ({ g, x: W / 2 + (i - (n - 1) / 2) * gap, y: 330 + (i % 2 ? 46 : -20), born: 0, hop: 0 }));
    this.games.forEach((q, i) => this.after(0.2 + i * 0.09, () => { this.tween(q, { born: 1 }, 0.5, ease.back); sfx.note(i, 0.12); }));
    this.kid = app.kid({ x: W / 2, y: 975, scale: 0.72 });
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
    this.g = g; this.back = new Backdrop((c) => { g.world.room(c, W, H); c.fillStyle = 'rgba(45,20,70,.28)'; c.fillRect(0, 0, W, H); });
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
