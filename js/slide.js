// Sliding a row of things sideways with a finger, as in the menus. x is how far the row has moved.
import { W, clamp, lerp } from './core.js';
import { C, circ, line } from './art.js';

export class Slider {
  /** width: of everything in the row. It only slides when that doesn't fit. */
  constructor(width, x = 0) { this.max = Math.max(0, width - W); this.x = clamp(x, 0, this.max); this.v = 0; this.finger = null; this.goal = null; }
  get on() { return this.max > 0; }
  down(p) { if (this.finger) return; this.finger = { id: p.id, x: p.x, from: p.x, y: p.y, moved: 0 }; this.v = 0; this.goal = null; }
  move(p) {
    const f = this.finger; if (!f || f.id !== p.id) return;
    const d = p.x - f.x; f.x = p.x; f.moved = Math.max(f.moved, Math.abs(p.x - f.from), Math.abs(p.y - f.y));
    if (!this.on || Math.abs(p.x - f.from) < 24 && !f.sliding) return;
    f.sliding = true; const out = this.x < 0 || this.x > this.max;
    this.x -= d * (out ? 0.35 : 1); f.d = (f.d ?? 0) - d;
  }
  /** Returns true if it was a tap, not a slide. */
  up(p) { const f = this.finger; if (!f || f.id !== p.id) return false; this.finger = null; return !f.sliding && f.moved < 90; }
  /** Slide on by most of a screen. */
  page(dir) { this.v = 0; this.goal = clamp((this.goal ?? this.x) + dir * W * 0.7, 0, this.max); }
  update(dt) {
    const f = this.finger;
    if (f) { this.v = lerp(this.v, (f.d ?? 0) / Math.max(dt, 0.004), 0.35); f.d = 0; return; }
    if (this.goal !== null) { this.x = lerp(this.x, this.goal, Math.min(1, dt * 7)); if (Math.abs(this.x - this.goal) < 1) { this.x = this.goal; this.goal = null; } return; }
    this.x += this.v * dt; this.v *= Math.max(0, 1 - dt * 3.2);
    const to = clamp(this.x, 0, this.max); if (to !== this.x) { this.v *= Math.max(0, 1 - dt * 14); this.x = lerp(this.x, to, Math.min(1, dt * 11)); }
  }
  /** Which arrow is touched: -1, 1 or 0. */
  arrow(p, y) { return !this.on || Math.abs(p.y - y) > 80 ? 0 : p.x < 62 && this.x > 20 ? -1 : p.x > W - 62 && this.x < this.max - 20 ? 1 : 0; }
  drawArrows(c, y, t) {
    if (!this.on) return;
    for (const s of [-1, 1]) {
      const left = s < 0 ? this.x : this.max - this.x, a = clamp((left - 10) / 60, 0, 1); if (a <= 0) continue;
      c.save(); c.globalAlpha = a; c.translate((s < 0 ? 6 : W - 6) + s * Math.sin(t * 4) * 6, y); circ(c, 0, 6, 46, 'rgba(45,20,70,.22)'); circ(c, 0, 0, 46, '#FFFDF6'); line(c, `M${-s * 9},-19L${s * 11},0L${-s * 9},19`, C.ink, 11); c.restore();
    }
  }
}
