// The biting mouse: press the teeth one by one until the mouth snaps shut. Nobody loses: the snap is
// the joke, and it ends the round. It never comes on the first two teeth, so there is time to get nervous.
import { W, TAU, clamp, lerp, rand, dist, ease } from './core.js';
import { C, fill, line, circ, oval, box } from './art.js';
import { Play } from './games.js';
import { sfx } from './audio.js';

const FUR = '#A6B2AD', FUR_DARK = '#8B9893', GUM = '#F2A27C', GUM_DARK = '#D97F5C', EAR = '#E07A8B';
const JAW = 690, OPEN = 425, SHUT = 800; // heights on the stage: the lower jaw, and the edge of the upper one

const HEAD = 'M-345,0C-362,-190 -240,-335 0,-335C240,-335 362,-190 345,0Q200,34 60,40Q20,40 0,22Q-20,40 -60,40Q-200,34 -345,0Z';

/** The upper half, with its edge at 0,0. shut runs from 0 to 1; look is where the eyes point. */
export function mouseHead(c, { look = { x: 0, y: 0 }, happy = false, blink = false, ears = 0 } = {}) {
  for (const s of [-1, 1]) { c.save(); c.translate(s * 262, -262); c.rotate(s * (0.1 + ears * 0.22)); circ(c, 0, 10, 98, 'rgba(45,20,70,.18)'); circ(c, 0, 0, 98, FUR); circ(c, s * 3, 4, 70, EAR); oval(c, s * -14, -22, 26, 18, '#F0A3AF', s * -0.5); c.restore(); }
  // teeth first, so that they hang from under the lip
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const x = s * (100 + i * 41), h = 58 - i * 5; box(c, x - 20, -6, 39, h + 26 - i * 4, 13, '#DDDCE6'); box(c, x - 20, -8, 36, h + 24 - i * 4, 13, '#fff'); }
  for (const s of [-1, 1]) { box(c, s * 39 - 38, 0, 77, 98, 18, '#DDDCE6'); box(c, s * 39 - 38, 0, 73, 94, 18, '#fff'); }
  c.save(); c.translate(0, 9); fill(c, HEAD, 'rgba(45,20,70,.2)'); c.restore();
  fill(c, HEAD, FUR); line(c, 'M-288,-120C-262,-220 -190,-286 -96,-306', '#C3CDC8', 16);
  line(c, 'M0,22L0,-66', FUR_DARK, 6);
  for (const s of [-1, 1]) {
    line(c, `M${s * 128},-84Q${s * 190},-100 ${s * 246},-96M${s * 132},-56Q${s * 194},-58 ${s * 252},-44M${s * 128},-28Q${s * 186},-18 ${s * 236},4`, C.ink, 7);
    c.save(); c.translate(s * 118, -182);
    if (happy) line(c, 'M-40,12Q0,-44 40,12', C.ink, 13);
    else if (blink) line(c, 'M-38,4Q0,24 38,4', C.ink, 11);
    else { oval(c, 0, 0, 47, 56, '#fff'); circ(c, look.x * 17, look.y * 20, 29, '#3E9B6E'); circ(c, look.x * 19, look.y * 22, 22, C.ink); circ(c, look.x * 19 + 8, look.y * 22 - 9, 8, '#fff'); }
    c.restore();
  }
  fill(c, 'M-42,-98Q0,-122 42,-98Q46,-62 0,-48Q-46,-62 -42,-98Z', C.ink); oval(c, -14, -92, 11, 6, '#8C7FA0');
}
function tooth(c, s, down) {
  const w = 62 * s, h = (92 * (1 - down) + 17 * down) * s;
  oval(c, 0, 0, w * 0.66, 19 * s, '#9C4A3A');
  box(c, -w / 2, -h, w, h + 7 * s, 15 * s, '#D9D8E3'); box(c, -w / 2, -h, w * 0.92, h + 3 * s, 15 * s, '#fff');
  if (down < 0.5) line(c, `M0,${-h + 8 * s}L0,${-h * 0.5}`, '#D9D8E3', 5 * s);
}
export const mouseIcon = (c) => {
  c.save(); c.translate(0, 34); c.scale(0.235, 0.235);
  oval(c, 0, 70, 318, 172, FUR_DARK); oval(c, 0, 50, 300, 158, GUM); oval(c, 0, 10, 218, 100, GUM_DARK);
  for (let i = 0; i < 6; i++) { const a = Math.PI * (0.12 + (i / 5) * 0.76); c.save(); c.translate(Math.cos(a) * 238, 56 + Math.sin(a) * 100); tooth(c, 1.25, 0); c.restore(); }
  c.translate(0, -56); mouseHead(c); c.restore();
};

export class Bite extends Play {
  setup() {
    const n = [7, 9, 11][this.round] ?? 9;
    this.teeth = Array.from({ length: n }, (_, i) => {
      const a = Math.PI * (1.02 - (i / (n - 1)) * 1.04), depth = clamp(Math.sin(a), 0, 1);
      return { x: W / 2 + Math.cos(a) * 278, y: JAW + 12 + Math.sin(a) * 158, s: lerp(0.8, n > 9 ? 1.02 : 1.18, depth), down: 0, hit: false };
    });
    this.bang = 3 + Math.floor(Math.random() * (n - 3)); // the how-manieth tooth sets it off
    this.pressed = 0; this.shut = 0; this.shake = 0; this.ears = 0; this.happy = false; this.snapped = false; this.look = { x: 0, y: 0.4 }; this.blink = 2; this.goal = null;
    this.kids = [this.app.kid({ who: 'big', x: 92, y: 980, scale: 0.46 }), this.app.kid({ who: 'little', x: W - 92, y: 980, scale: 0.46 })];
  }
  down(p) {
    if (this.snapped) return;
    let best = null, bd = 95;
    for (const t of this.teeth) { const d = dist(p.x, p.y, t.x, t.y - 36 * t.s); if (d < bd) { bd = d; best = t; } }
    if (!best) { const k = this.kids.find((q) => q.hit(p.x, p.y)); if (k) { k.play('giggle'); sfx.giggle(); } else if (dist(p.x, p.y, W / 2, OPEN - 160) < 300) { sfx.squeak(); this.tween(this, { ears: 1 }, 0.15, ease.out, () => this.tween(this, { ears: 0 }, 0.3)); } return; }
    if (best.hit) { sfx.squeak(); return; }
    best.hit = true; this.tween(best, { down: 1 }, 0.14); this.pressed++;
    this.goal = { x: best.x, y: best.y };
    if (this.pressed >= this.bang) { this.snap(); return; }
    sfx.pop(); sfx.note(this.pressed, 0.25);
    this.kids[this.pressed % 2].play('nod');
    this.tween(this, { ears: 1 }, 0.12, ease.out, () => this.tween(this, { ears: 0 }, 0.35));
  }
  snap() {
    this.snapped = true; sfx.squeak();
    this.after(0.16, () => {
      this.happy = true;
      this.tween(this, { shut: 1 }, 0.11, ease.in, () => {
        sfx.pop(); sfx.boing(); this.shake = 1; this.tween(this, { shake: 0 }, 0.6, ease.out);
        this.burst(W / 2, SHUT + 20, 26, { kind: 'star', speed: 700, lift: 200 });
        for (const k of this.kids) k.play('cheer');
      });
      this.after(0.55, () => { sfx.giggle(); this.tween(this, { ears: 1 }, 0.2); });
      this.after(1.1, () => this.tween(this, { shut: 0.55 }, 0.5, ease.back));
      this.after(1.3, () => this.win(1.6));
    });
  }
  update(dt) {
    this.blink -= dt; if (this.blink < -0.13) this.blink = rand(1.6, 4);
    const gx = this.goal ? clamp((this.goal.x - W / 2) / 280, -1, 1) : Math.sin(this.t * 0.8) * 0.7, gy = this.goal ? 0.75 : 0.35, f = Math.min(1, dt * 9);
    this.look.x = lerp(this.look.x, gx, f); this.look.y = lerp(this.look.y, gy, f);
    for (const k of this.kids) k.lookAt({ x: W / 2, y: 600 });
  }
  draw(c) {
    const cx = W / 2, wob = Math.sin(this.shake * 22) * this.shake * 12, nervous = this.snapped ? 0 : Math.sin(this.t * 2.2) * 5, y = lerp(OPEN, SHUT, this.shut) + nervous * (1 - this.shut), giggle = this.happy && this.shut > 0.3 ? Math.sin(this.t * 26) * 4 : 0;
    for (const k of this.kids) k.draw(c);
    c.save(); c.translate(cx + wob, 0);
    oval(c, 0, 944, 330, 26, 'rgba(45,20,70,.2)');
    // the inside, between the two jaws
    fill(c, new Path2D(`M-318,${y - 20}L318,${y - 20}L336,${JAW + 10}L-336,${JAW + 10}Z`), '#8E3F3A');
    oval(c, 0, JAW + 38, 352, 226, FUR_DARK); oval(c, 0, JAW + 20, 352, 222, FUR);
    oval(c, 0, JAW + 8, 332, 204, GUM); oval(c, 0, JAW - 20, 236, 134, GUM_DARK); oval(c, 0, JAW + 2, 168, 96, '#EE8F86'); line(c, `M0,${JAW - 60}L0,${JAW + 46}`, '#D9736C', 7);
    c.restore();
    for (const t of [...this.teeth].sort((a, b) => a.y - b.y)) { c.save(); c.translate(t.x + wob, t.y); tooth(c, t.s, t.down); c.restore(); }
    c.save(); c.translate(cx + wob, y + giggle); mouseHead(c, { look: this.look, happy: this.happy, blink: this.blink < 0, ears: this.ears }); c.restore();
  }
  hint() { if (this.snapped) return null; const t = this.teeth.find((q) => !q.hit); return t ? [{ x: t.x, y: t.y - 36 * t.s }] : null; }
}
