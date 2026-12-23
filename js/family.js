// Everyone at home: free play without an end. Tap someone to choose them, or the group for everybody;
// the row at the top changes their clothes, the row at the bottom makes them do things.
import { W, H, TAU, dist, ease } from './core.js';
import { C, circ, line, oval, paper, put, sprite, starPath } from './art.js';
import { FAMILY, PETS, Character, Pet } from './character.js';
import { Play } from './games.js';
import { sfx } from './audio.js';

const CLOTHES = ['', 'pyjamas', 'hero', 'pirate', 'royal', 'doctor', 'hair'];
/** What they can do; the rest is the moment and the place of the picture on the button. */
const DEEDS = [
  { id: 'wave', who: 'dad', t: 0.7, x: -12, y: 76, s: 0.15 }, { id: 'cheer', who: 'big', t: 0.42, x: 0, y: 84, s: 0.165 }, { id: 'dance', who: 'little', t: 0.6, x: -8, y: 50, s: 0.15 },
  { id: 'giggle', who: 'mum', t: 0.5, x: 0, y: 92, s: 0.17 }, { id: 'sneeze', who: 'dad', t: 1.56, x: 6, y: 84, s: 0.16 },
];
/** Where everyone stands: sideways from the middle, and the height of the feet. Front row last. */
const PLACES = [['dad', -395, 770], ['mum', 395, 770], ['big', -140, 812], ['little', 145, 818], ['cat', -640, 822], ['dog', 640, 826]];
const TUNE = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 5, 7, 5, 4, 2];
const R = 62; // a button

/** Someone in the middle of doing something, for a picture on a button or card. */
function posed(who, { outfit = '', deed, t = 0.3, ...o }) {
  const k = new Character(FAMILY.find((d) => d.id === who), { outfit, still: true, ...o });
  if (deed) k.play(deed);
  const sound = Character.sound; Character.sound = null; // no real sneeze
  for (let s = 0; s < t; s += 1 / 60) k.update(1 / 60);
  Character.sound = sound; k.blink = 1; k.update(0.001);
  return k;
}
const deedPic = (d) => sprite('deed|' + d.id, 112, (c) => { c.beginPath(); c.arc(0, 0, 56, 0, TAU); c.clip(); posed(d.who, { deed: d.id, t: d.t, x: d.x, y: d.y, scale: d.s }).draw(c, { shadow: false }); if (d.id === 'dance') for (const [x, y] of [[33, -14], [-42, -22]]) { circ(c, x, y, 5.5, C.purple); line(c, `M${x + 4.5},${y}v-18q6,2 7,8`, C.purple, 3.4); } });
const clothesPic = (o) => sprite('clothes|' + o, 112, (c) => { c.beginPath(); c.arc(0, 0, 56, 0, TAU); c.clip(); posed('big', { outfit: o, y: 58, scale: 0.155 }).draw(c, { shadow: false }); });
/** The family close together: the button for everybody. Without dad for the card, where he already stands. */
export const groupPic = (dad = true) => sprite('group' + dad, 240, (c) => {
  for (const [who, x, y, s] of dad ? [['dad', -52, 104, 0.21], ['mum', 50, 104, 0.21], ['big', -34, 112, 0.165], ['little', 44, 112, 0.18]] : [['mum', 0, 100, 0.2], ['big', -56, 112, 0.165], ['little', 56, 112, 0.18]]) posed(who, { x, y, scale: s, deed: who === 'big' ? 'cheer' : 'wave', t: 0.42 }).draw(c, { shadow: false });
});

export function livingRoom(c, w) {
  c.fillStyle = '#E39A6F'; c.fillRect(0, 0, w, H);
  for (let x = 40; x < w; x += 120) line(c, `M${x},0V690`, 'rgba(255,246,230,.13)', 26);
  const f = 690, x = w * 0.16, y = 190;
  paper(c, `M${x - 16},${y - 16}h252v232h-252Z`, '#FFF6E6'); c.fillStyle = '#2F5F8F'; c.fillRect(x, y, 220, 200);
  c.save(); c.beginPath(); c.rect(x, y, 220, 200); c.clip(); circ(c, x + 168, y + 44, 22, '#FFE9A8'); paper(c, `M${x - 9},${y + 210}V${y + 150}Q${x + 90},${y + 105} ${x + 230},${y + 160}V${y + 210}Z`, '#EEF4FA'); for (let i = 0; i < 24; i++) circ(c, x + ((i * 67) % 220), y + ((i * 41) % 200), 3, '#fff'); c.restore();
  line(c, `M${x + 110},${y + 5}v190M${x + 5},${y + 100}h210`, '#FFF6E6', 10);
  c.fillStyle = '#E8C39C'; c.fillRect(0, f, w, H - f); c.fillStyle = '#FFF6E6'; c.fillRect(0, f - 20, w, 20);
  for (const q of [716, 760, 824, 908]) line(c, `M0,${q}H${w}`, '#D3A681', 3);
  for (let i = -12; i <= 12; i++) line(c, `M${w / 2 + i * 105},${f}L${w / 2 + i * 260},${H}`, '#D3A681', 3);
  oval(c, w / 2, 826, Math.min(w * 0.46, 760), 74, '#C75B4B'); oval(c, w / 2, 824, Math.min(w * 0.43, 715), 60, '#F3C97A'); oval(c, w / 2, 822, Math.min(w * 0.4, 670), 49, '#C75B4B');
  const now = new Date(), day = now.getMonth() * 100 + now.getDate(), tx = w * 0.8;
  if (day >= 1100 || day <= 6) { // a Christmas tree in December, until the 6th of January
    const tri = (b, a, h) => `M${tx},${b - h}Q${tx + a * 0.4},${b - h * 0.4} ${tx + a},${b}Q${tx + a * 0.5},${b + 16} ${tx},${b + 3}Q${tx - a * 0.5},${b + 16} ${tx - a},${b}Q${tx - a * 0.4},${b - h * 0.4} ${tx},${b - h}Z`;
    paper(c, `M${tx - 15},640h30v62h-30Z`, C.brown); paper(c, tri(655, 150, 180), '#2E7D55'); paper(c, tri(550, 120, 160), '#38905F'); paper(c, tri(450, 88, 135), '#43A26C');
    [[-84, 632, C.blue], [-16, 618, C.red], [66, 636, C.yellow], [-56, 532, C.yellow], [36, 524, C.blue], [76, 540, C.red], [-26, 436, C.red], [32, 424, C.white], [0, 370, C.blue]].forEach(([a, b, col]) => { circ(c, tx + a, b + 4, 11, 'rgba(45,20,70,.2)'); circ(c, tx + a, b, 11, col); });
    c.save(); c.translate(tx, 312); paper(c, starPath(30), C.yellow, 5); c.restore();
  } else { paper(c, `M${tx - 46},700L${tx - 60},590H${tx + 60}L${tx + 46},700Z`, '#3F8F8A'); for (const [a, h] of [[-0.9, 190], [-0.45, 250], [0, 280], [0.45, 250], [0.9, 190]]) { c.save(); c.translate(tx, 592); c.rotate(a); paper(c, `M0,0C${-48},${-h * 0.4} ${-30},${-h * 0.8} 0,${-h}C30,${-h * 0.8} 48,${-h * 0.4} 0,0Z`, a % 0.9 ? '#4FA86A' : '#3D9158', 4); c.restore(); } }
}

export class Family extends Play {
  setup() {
    const n = CLOTHES.length, m = DEEDS.length + 1, s = Math.min(0.86, W / 1560), far = Math.min(1.25, W / 1560 / s), top = Math.min(156, (W - 150) / n), low = Math.min(170, (W - 30) / m);
    this.all = PLACES.map(([id, x, y]) => {
      const o = { x: W / 2 + x * s * far, y, scale: s }, pet = PETS.find((d) => d.id === id);
      const k = pet ? new Pet(pet, { ...o, flip: id === 'dog' }) : this.app.kid({ who: id, ...o });
      return { id, k, pet, y, scale: k.scale, near: 0, hop: 0 };
    });
    this.kids = this.all.map((q) => q.k);
    this.chosen = null; // null is everybody
    this.clothes = CLOTHES.map((id, i) => ({ kind: 'clothes', id, x: 135 + (W - 135) / 2 + (i - (n - 1) / 2) * top, y: 76, hop: 0 }));
    this.deeds = [{ kind: 'group' }, ...DEEDS.map((d) => ({ kind: 'deed', id: d.id, d }))].map((b, i) => ({ ...b, x: W / 2 + (i - (m - 1) / 2) * low, y: 924, hop: 0 }));
    this.buttons = [...this.clothes, ...this.deeds];
    this.beat = 0; this.step = 0; this.gaze = 0; this.turn = 0;
    this.all.slice(0, 4).forEach((q, i) => this.after(0.9 + i * 0.2, () => { if (!q.k.action) q.k.play('wave'); }));
  }
  get doing() { return this.all.filter((q) => !this.chosen || q === this.chosen); }
  choose(q) {
    this.chosen = q;
    for (const o of this.all) this.tween(o, { near: o === q ? 1 : 0 }, 0.3, ease.back);
  }
  down(p) {
    this.look = p; this.gaze = 1.6;
    const b = this.buttons.find((o) => dist(p.x, p.y, o.x, o.y) < R + 11);
    if (b) { this.tween(b, { hop: 1 }, 0.3, ease.lin, () => { b.hop = 0; }); this.press(b); return; }
    const q = [...this.all].sort((a, o) => o.k.y - a.k.y).find((o) => o.k.hit(p.x, p.y));
    if (!q) { this.burst(p.x, p.y, 5, { kind: 'star', color: '#fff', speed: 250, size: 14 }); sfx.note((p.x / 120) | 0, 0.15); return; }
    if (this.chosen !== q) { this.choose(q); sfx.pick(); this.deed(q, 'wave'); } else this.deed(q, ['giggle', 'cheer', 'nod'][this.turn++ % 3], true);
  }
  press(b) {
    if (b.kind === 'group') { this.choose(null); sfx.yes(); for (const q of this.all) this.deed(q, 'wave'); return; }
    const who = this.doing;
    if (b.kind === 'clothes') {
      sfx.sparkle();
      who.forEach((q, i) => this.after(i * 0.07, () => {
        q.k.outfit = b.id; this.tween(q, { hop: 1 }, 0.35, ease.lin, () => { q.hop = 0; });
        this.burst(q.k.x, q.k.y - 260 * q.scale, 12, { kind: 'star', color: ['#fff', C.yellow], speed: 520, size: 18, jitter: 60 });
      }));
      return;
    }
    if (b.id === 'dance' && who.every((q) => q.k.action?.name === 'dance')) { for (const q of who) q.k.stop(); sfx.back(); return; }
    if (b.id === 'sneeze') sfx.inhale(); else if (b.id === 'giggle') sfx.giggle(); else if (b.id === 'cheer') sfx.win(); else sfx.yes();
    who.forEach((q, i) => this.after(i * 0.09, () => this.deed(q, b.id)));
    if (b.id === 'dance') { this.step = 0; this.beat = 0.2; }
  }
  /** One person (or pet) does one thing. */
  deed(q, name, sound = false) {
    if (sound) { if (name === 'giggle') sfx.giggle(); else sfx.yes(); }
    q.since = this.t;
    q.k.play(name, { at: () => { const m = q.k.at('mouth'); this.burst(m.x, m.y, this.chosen ? 18 : 8, { kind: 'bubble', color: '#BFE6F5', speed: 650, size: 13 }); } });
    if (name === 'cheer') this.after(0.35, () => { const m = q.k.at('nose'); this.burst(m.x, m.y - 60, this.chosen ? 22 : 9, { speed: 620, lift: 250 }); });
  }
  update(dt) {
    this.gaze -= dt;
    for (const q of this.all) {
      const pop = Math.sin(q.hop * Math.PI);
      q.k.scale = q.scale * (1 + q.near * 0.1 + pop * 0.08); q.k.y = q.y + q.near * 16; q.k.lookAt(this.gaze > 0 ? this.look : null);
      if (q.k.action?.name === 'dance' && this.t - q.since > 14) q.k.stop();
    }
    if (this.all.some((q) => q.k.action?.name === 'dance') && (this.beat -= dt) < 0) { this.beat += 0.27; sfx.note(TUNE[this.step++ % TUNE.length] + 1, 0.16); }
  }
  draw(c) {
    const order = [...this.all].sort((a, b) => a.k.y - b.k.y), doing = new Set(this.doing);
    for (const q of order) if (doing.has(q)) { const w = (q.pet ? 165 : 128) * q.k.scale, k = 1 + Math.sin(this.t * 3) * 0.03; oval(c, q.k.x, q.k.y + 3, w * k, w * 0.2 * k, 'rgba(255,224,120,.85)'); }
    for (const q of order) q.k.draw(c);
    const one = this.chosen?.k.outfit ?? (this.all.every((q) => q.k.outfit === this.all[0].k.outfit) ? this.all[0].k.outfit : null);
    for (const b of this.buttons) {
      const on = b.kind === 'group' ? !this.chosen : b.kind === 'clothes' ? b.id === one : this.doing.every((q) => q.k.action?.name === b.id), k = 1 + Math.sin(b.hop * Math.PI) * 0.14;
      c.save(); c.translate(b.x, b.y); c.scale(k, k);
      circ(c, 0, 7, R + 2, 'rgba(45,20,70,.25)'); circ(c, 0, 0, R + 2, on ? C.yellow : '#FFFDF6'); circ(c, 0, 0, R - 8, b.kind === 'clothes' ? '#BFE3EE' : b.kind === 'group' ? '#CDE8B5' : '#F9C9B6');
      put(c, b.kind === 'group' ? groupPic() : b.kind === 'clothes' ? clothesPic(b.id) : deedPic(b.d), 0, 0, { scale: b.kind === 'group' ? 0.46 : (R - 8) / 56, lift: 0 });
      c.restore();
    }
  }
  /** Shows by turns that people, clothes and deeds can be touched. */
  hint() {
    const q = this.all[3].k, spots = [{ x: q.x, y: q.at('nose').y }, this.deeds[3], this.clothes[2], this.deeds[0]];
    return [spots[Math.floor(Math.max(0, this.idle - 5) / 2.6) % spots.length]];
  }
}
