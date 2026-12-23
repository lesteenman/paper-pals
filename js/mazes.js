// The harder mazes: bigger ones, where something has to be fetched before the way out opens.
import { shuffle } from './core.js';
import { C, KEYS, fill, line, circ, oval, sprite, put, face } from './art.js';
import { thing } from './props.js';
import { Maze } from './games.js';

const key = (col) => sprite('key' + col, 170, (c) => {
  line(c, 'M4,0H58M34,0V24M56,0V20', C[col], 15); circ(c, -30, 0, 34, C[col]); circ(c, -30, 0, 13, '#FFFDF6');
}, { edge: 8 });
const alien = (col) => sprite('mazealien' + col, 190, (c) => {
  line(c, 'M-22,-40L-34,-72M22,-40L34,-72', C[col], 9); circ(c, -34, -74, 11, C.yellow); circ(c, 34, -74, 11, C.yellow);
  fill(c, 'M-56,62C-70,-70 70,-70 56,62Q40,48 28,62Q14,76 0,62Q-14,48 -28,62Q-42,76 -56,62Z', C[col]); face(c, 0, -8, 0.9);
}, { edge: 8 });
const rocket = () => sprite('mazerocket', 200, (c) => {
  fill(c, 'M-44,-26L-76,-56L-70,-8ZM-44,26L-76,56L-70,8Z', C.red); fill(c, 'M-60,-30Q40,-52 84,0Q40,52 -60,30Z', C.white);
  fill(c, 'M44,-32Q70,-18 84,0Q70,18 44,32Q54,0 44,-32Z', C.red); circ(c, 8, 0, 21, '#77738C'); circ(c, 8, 0, 14, '#BFE3F2');
}, { edge: 8 });
const planet = () => sprite('mazeplanet', 230, (c) => {
  circ(c, 0, 0, 66, C.orange); oval(c, -26, -30, 14, 9, '#D9822B'); oval(c, 34, 30, 16, 10, '#D9822B'); face(c, 0, 0, 0.9);
  line(c, 'M-62,24C-110,52 -90,62 -20,48C50,34 116,-2 100,-20C94,-28 80,-26 62,-20', '#FFE680', 11);
});

/** A small maze behind the picture, so the button shows that this is the big one. */
const ways = (c, edge, floor) => { const d = 'M-100,-62H-34V-4H-100M-34,-4V58H-92M-34,58H36V-62H100M36,0H100V58'; line(c, d, edge, 38); line(c, d, floor, 25); };
const rows = (lv) => [5, 6, 7][lv];

export const patients = {
  id: 'patients', play: Maze, bg: '#7CC36A',
  icon: (c) => { ways(c, '#E9E2D0', '#6B647D'); put(c, thing('ambulance'), -34, 30, { scale: 0.72 }); put(c, thing('bear', 'orange', 0.62), 56, -36, { scale: 0.8 }); },
  round: (lv) => ({
    rows: rows(lv), skin: { floor: '#6B647D', edge: '#E9E2D0', dash: '#FFE9A8' }, goal: thing('hospital'),
    fetch: shuffle(KEYS).slice(0, [1, 2, 3][lv]).map((k) => thing('bear', k)),
    hero: (c, dir) => put(c, thing('ambulance'), 0, 0, { scale: 1.05, sx: dir }),
  }),
};
export const keys = {
  id: 'keys', play: Maze, bg: '#4A2F78',
  icon: (c) => { ways(c, '#2A1748', '#B9A4DC'); put(c, thing('ghost'), -40, 26, { scale: 0.72 }); put(c, key('yellow'), 50, -34, { scale: 0.7, rot: -0.4 }); },
  round: (lv) => ({
    rows: rows(lv), skin: { floor: '#B9A4DC', edge: '#2A1748' }, goal: thing('door'), follow: true,
    fetch: shuffle(['yellow', 'pink', 'blue', 'green', 'red']).slice(0, [1, 2, 3][lv]).map(key),
    hero: (c, dir, s) => put(c, thing('ghost'), 0, Math.sin(s.t * 4) * 5, { scale: 1.05, sx: dir }),
  }),
};
export const longtrain = {
  id: 'longtrain', play: Maze, bg: '#8CCB6A',
  icon: (c) => { ways(c, '#8C5A3C', '#D9C7A6'); put(c, thing('engine', 'red'), 24, 26, { scale: 0.62 }); put(c, thing('wagon', 'blue'), -64, 30, { scale: 0.62 }); },
  round: (lv) => {
    const [col, ...cs] = shuffle(KEYS);
    return {
      rows: rows(lv), skin: { floor: '#D9C7A6', edge: '#8C5A3C', dash: '#6E6680' }, goal: thing('station'), follow: true,
      fetch: cs.slice(0, lv + 1).map((k) => thing('wagon', k)),
      hero: (c, dir) => put(c, thing('engine', col), 0, 0, { scale: 1.05, sx: dir }),
    };
  },
};
export const rescue = {
  id: 'rescue', play: Maze,
  icon: (c) => { ways(c, '#0E2A45', '#5C9FC4'); put(c, rocket(), -30, 30, { scale: 0.72, rot: -0.2 }); put(c, alien('green'), 54, -30, { scale: 0.6 }); },
  round: (lv) => ({
    rows: rows(lv), skin: { floor: '#5C9FC4', edge: '#0E2A45' }, goal: planet(), follow: true,
    fetch: shuffle(['green', 'pink', 'purple', 'orange']).slice(0, lv + 1).map(alien),
    hero: (c, dir, s) => {
      if (s.finger && !s.arrive) { c.save(); c.scale(dir, 1); fill(c, 'M-62,-15Q-112,0 -62,15Z', C.orange); c.restore(); }
      put(c, rocket(), 0, Math.sin(s.t * 4) * 4, { scale: 1, sx: dir });
    },
  }),
};
