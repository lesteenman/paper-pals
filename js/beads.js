// Beads and necklaces: every bead that can go on a string, and the last necklace someone made,
// which stays on the tablet and hangs in the wardrobe of the dressing-up game.
import { TAU, Track } from './core.js';
import { C, shade, fill, line, circ, box, sprite, starPath } from './art.js';

const PEARL = '#FBF1EA', HEART = 'M0,40C-62,2 -42,-44 -16,-40C-6,-38 0,-30 0,-24C0,-30 6,-38 16,-40C42,-44 62,2 0,40Z';
const glint = (c) => line(c, 'M-20,-12Q-16,-24 -4,-26', 'rgba(255,255,255,.75)', 7);
/** Each bead is about 80 across, around 0,0. */
const DRAW = {
  round: (c, col) => { circ(c, 0, 0, 39, col); glint(c); },
  pearl: (c, col) => { circ(c, 0, 0, 39, shade(col, -0.14)); circ(c, -3, -4, 34, col); circ(c, -12, -14, 10, '#fff'); },
  heart: (c, col) => { fill(c, HEART, col); line(c, HEART, col, 6); line(c, 'M-24,-12Q-24,-24 -14,-26', 'rgba(255,255,255,.75)', 7); },
  star: (c, col) => { fill(c, starPath(37), col); line(c, starPath(37), col, 11); circ(c, 0, 1, 9, 'rgba(255,255,255,.6)'); },
  flower: (c, col) => { for (let i = 0; i < 6; i++) circ(c, Math.cos((i / 6) * TAU) * 24, Math.sin((i / 6) * TAU) * 24, 16, col); circ(c, 0, 0, 14, '#FFF3C4'); },
  gem: (c, col) => { fill(c, 'M-20,-38L20,-38L40,-6L0,42L-40,-6Z', col); fill(c, 'M-20,-38L0,-6L-40,-6ZM20,-38L40,-6L0,-6Z', shade(col, 0.4)); fill(c, 'M0,-6L40,-6L0,42Z', shade(col, -0.18)); },
  stripes: (c, col) => { circ(c, 0, 0, 39, '#FFF9EF'); c.save(); c.beginPath(); c.arc(0, 0, 39, 0, TAU); c.clip(); for (const x of [-30, 0, 30]) box(c, x - 8, -42, 16, 84, 0, col); c.restore(); },
  cube: (c, col) => { box(c, -34, -34, 68, 68, 13, col); circ(c, 0, 0, 13, '#FFF9EF'); },
  paw: (c, col) => { circ(c, 0, 0, 39, col); fill(c, 'M0,-4C14,-4 22,10 18,19C14,26 -14,26 -18,19C-22,10 -14,-4 0,-4Z', '#FFF9EF'); for (const [x, y] of [[-21, -6], [-8, -18], [8, -18], [21, -6]]) circ(c, x, y, 6.5, '#FFF9EF'); },
};
/** The boxes of beads to choose from. */
export const BEADS = [
  ['pearl', PEARL], ['round', C.red], ['heart', C.pink], ['star', C.yellow], ['flower', C.purple],
  ['round', C.blue], ['gem', C.green], ['stripes', C.orange], ['cube', '#35B5B0'], ['paw', '#B57A52'],
].map(([kind, col], id) => ({ id, kind, col }));

export const drawBead = (c, id) => DRAW[BEADS[id].kind](c, BEADS[id].col);
export const beadSticker = (id) => sprite('bead|' + id, 84, (c) => drawBead(c, id), { edge: 5 });

/** How many beads go on one string. An odd number, so that one hangs in the middle. */
export const COUNT = 9;
/** Where they sit: along a hanging string, `r` is half a bead. */
export function hang(x0, y0, x1, deep) {
  const n = 24, track = new Track(Array.from({ length: n * 3 + 1 }, (_, i) => { const u = (i / (n * 3)) * 2 - 1; return { x: x0 + ((u + 1) / 2) * (x1 - x0), y: y0 + deep * (1 - Math.abs(u) ** 2.3) }; }));
  return track;
}

/** A finished necklace around a neck; m holds the measures of whoever wears it. */
export function neckArt(c, beads, m) {
  const x = m.sh * 0.88, y = m.neckY + 2, t = hang(-x, y, x, m.T * 0.6), gap = t.total / (COUNT + 0.6), k = gap / 78;
  c.beginPath(); t.trace(c); c.strokeStyle = '#D9A441'; c.lineWidth = 2.2; c.stroke();
  beads.forEach((id, i) => { const p = t.at(gap * (i + 0.8)); c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.scale(k, k); circ(c, 2, 9, 40, 'rgba(45,20,70,.22)'); drawBead(c, id); c.restore(); });
}

const KEY = 'necklace', FIRST = [0, 2, 0, 3, 2, 3, 0, 2, 0];
export const lastNecklace = () => { try { const b = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(b) && b.length === COUNT && b.every((i) => BEADS[i])) return b; } catch { /* none yet */ } return FIRST; };
export const keepNecklace = (beads) => { try { localStorage.setItem(KEY, JSON.stringify(beads)); } catch { /* private mode */ } };
