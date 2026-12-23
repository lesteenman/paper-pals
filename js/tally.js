// "Which ones have I had, and how many are left?", without words: a row of shadows at the top.
// Each thing to find has its own shadow. Once it is found, its picture flies there and stays.
import { W, clamp, lerp, ease } from './core.js';
import { C, box, put, silhouette, fill, line, starPath } from './art.js';

export class Tally {
  /** items: [{ sp, scale?, flip? }], in the order of the row. */
  constructor(items) {
    this.items = items.map((o) => ({ scale: 1, ...o, got: false, fly: 1, from: null, hop: 0 }));
    const room = W - 170 - 230; // between the house and the stars
    this.gap = Math.min(128, room / items.length); this.x0 = 170 + room / 2 - (this.gap * (items.length - 1)) / 2; this.y = 68;
  }
  at(i) { return { x: this.x0 + i * this.gap, y: this.y }; }
  get left() { return this.items.filter((o) => !o.got).length; }
  /** Thing i was found at x,y, where it is drawn at `scale`. */
  find(scene, i, x, y, scale = 1) {
    const o = this.items[i]; if (o.got) return;
    Object.assign(o, { got: true, fly: 0, from: { x, y, scale } });
    scene.tween(o, { fly: 1 }, 0.75, ease.io, () => { const p = this.at(i); scene.burst(p.x, p.y, 8, { kind: 'star', color: C.yellow, speed: 260, size: 13 }); o.hop = 1; scene.tween(o, { hop: 0 }, 0.4, ease.out); });
  }
  draw(c) {
    const n = this.items.length, k = clamp(this.gap / 128, 0.6, 1) * 0.54;
    box(c, this.at(0).x - this.gap / 2 - 8, 10, this.gap * n + 16, 116, 40, 'rgba(255,253,246,.85)');
    this.items.forEach((o, i) => { if (!o.got || o.fly < 1) { const p = this.at(i); silhouette(c, o.sp, p.x, p.y, { scale: k * o.scale, alpha: 0.24 }); } });
    this.items.forEach((o, i) => {
      if (!o.got) return;
      const p = this.at(i), f = o.fly, a = o.from;
      put(c, o.sp, lerp(a.x, p.x, f), lerp(a.y, p.y, f), { scale: lerp(a.scale, k * o.scale, f) * (1 + o.hop * 0.3), lift: 5 });
    });
  }
}
/** The mark on a thing that has been found already. */
export function foundMark(c, x, y, t = 0, s = 1) {
  c.save(); c.translate(x, y); c.rotate(Math.sin(t * 3) * 0.12); c.scale(s, s);
  line(c, starPath(40), '#fff', 26); fill(c, starPath(40), C.yellow); line(c, starPath(40), C.yellow, 12);
  line(c, 'M-15,1L-4,13L17,-11', '#2E8B45', 10); c.restore();
}
