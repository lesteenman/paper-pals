// How far along a rubbing or spraying step is: a bar that fills up towards a tick. When it's full,
// the same tick pops up big on the spot where the child was working. Every game uses this one,
// so "full bar, big tick" always means "done, on to the next thing".
//   meter.start()            a new step begins: empty again
//   meter.update(dt)         every frame
//   meter.draw(c, x, y, k)   k from 0 to 1; x,y is the middle of the bar
//   meter.tick(x, y)         done: the big tick, for TICK seconds
import { C, box, circ, line } from './art.js';
import { clamp, lerp, ease } from './core.js';

export const TICK = 0.9;
const MARK = 'M-20,1L-6,16L21,-15', GREEN = '#3FAE5A';
const badge = (c, x, y, s, on) => { c.save(); c.translate(x, y); c.scale(s, s); circ(c, 0, 4, 40, 'rgba(45,20,70,.2)'); circ(c, 0, 0, 40, '#FFFDF6'); circ(c, 0, 0, 32, on ? GREEN : '#DAD3E0'); line(c, MARK, '#fff', 10); c.restore(); };

export class Meter {
  constructor() { this.start(); this.big = null; }
  start() { this.k = 0; this.t = 0; this.full = false; }
  get ticking() { return !!this.big; }
  tick(x, y) { this.big = { x, y, t: 0 }; this.full = true; }
  update(dt) { this.t += dt; if (this.big && (this.big.t += dt) > TICK) this.big = null; }
  draw(c, x, y, k, w = 340) {
    this.k = this.full ? 1 : lerp(this.k, clamp(k, 0, 1), 0.2);
    const l = x - w / 2, s = this.full ? 1.25 : 0.9 + 0.06 * Math.sin(this.t * 4) * this.k;
    box(c, l - 8, y - 23, w + 16, 58, 29, 'rgba(45,20,70,.18)'); box(c, l - 8, y - 29, w + 16, 58, 29, '#FFFDF6'); box(c, l, y - 21, w, 42, 21, '#E9E2EE');
    box(c, l, y - 21, Math.max(42, w * this.k), 42, 21, this.full ? GREEN : C.yellow);
    box(c, l + 14, y - 13, Math.max(14, w * this.k - 40), 9, 4.5, 'rgba(255,255,255,.55)');
    badge(c, x + w / 2, y, s, this.full);
  }
  /** Drawn last, over everything. */
  drawTick(c) {
    const b = this.big;
    if (!b) return;
    const s = b.t < 0.3 ? ease.back(b.t / 0.3) : b.t > TICK - 0.2 ? (TICK - b.t) / 0.2 : 1;
    badge(c, b.x, b.y, 2.7 * Math.max(0.01, s), true);
  }
}
/** "Here too": a soft pulsing dot on a spot that still needs work. */
export const todo = (c, x, y, t, r = 8) => { const a = 0.5 + 0.35 * Math.sin(t * 5); circ(c, x, y, r + 3, `rgba(45,20,70,${a * 0.25})`); circ(c, x, y, r, `rgba(255,255,255,${a})`); };
