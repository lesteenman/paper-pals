// A picture for every letter, from Dutch or English words that a child of four knows. The word starts with the letter's own
// sound: appel, not aap; emmer, not eend. c, q, x and y have no such words, so they get the nearest thing there is.
// Each picture is drawn around 0,0, about 180 across.
import { C, shade, fill, line, circ, oval, box, starPath, face, sprite } from './art.js';
import { drawThing, SHAPES } from './props.js';
import { TAU } from './core.js';
import { speech } from './audio.js';

const shape = (c, name, col, s = 0.34) => { c.save(); c.scale(s, s); fill(c, SHAPES[name], col); c.restore(); };

const DUTCH = {
  a: ['appel', (c) => { fill(c, 'M0,-42C-34,-66 -84,-44 -80,12C-76,66 -34,88 0,72C34,88 76,66 80,12C84,-44 34,-66 0,-42Z', C.red); line(c, 'M0,-42Q2,-70 14,-84', C.brown, 11); fill(c, 'M10,-62Q32,-94 66,-80Q50,-50 10,-62Z', C.green); line(c, 'M-56,-6Q-54,-28 -36,-34', 'rgba(255,255,255,.6)', 10); }],
  b: ['beer', (c) => { c.scale(1.15, 1.15); drawThing(c, 'bear', C.brown); }],
  c: ['cadeau', (c) => { box(c, -70, -22, 140, 104, 10, C.purple); box(c, -80, -46, 160, 38, 10, shade(C.purple, 0.2)); box(c, -14, -46, 28, 128, 0, C.yellow); fill(c, 'M0,-46C-20,-92 -66,-92 -58,-62C-54,-46 -20,-44 0,-46C20,-44 54,-46 58,-62C66,-92 20,-92 0,-46Z', C.yellow); fill(c, 'M-12,-52C-24,-74 -46,-76 -44,-63C-40,-54 -24,-52 -12,-52ZM12,-52C24,-74 46,-76 44,-63C40,-54 24,-52 12,-52Z', shade(C.yellow, -0.25)); }],
  d: ['dino', (c) => { fill(c, 'M-94,58C-70,54 -58,30 -44,8C-30,-14 -4,-18 14,-14C24,-30 22,-56 30,-72C40,-92 74,-92 86,-74C94,-60 84,-48 66,-48C56,-48 54,-40 54,-28C54,0 54,24 40,40L42,76L18,76L14,50L-16,50L-20,76L-44,76L-46,44C-60,60 -80,66 -94,58Z', C.green); for (const [x, y] of [[-46, 2], [-26, -16], [-2, -24]]) fill(c, `M${x - 13},${y + 8}L${x - 6},${y - 20}L${x + 13},${y}Z`, C.orange); circ(c, 62, -70, 6, C.ink); line(c, 'M66,-56Q76,-54 82,-60', C.ink, 4); for (const [x, y] of [[-16, 16], [8, 6], [22, 24]]) circ(c, x, y, 7, shade(C.green, -0.2)); }],
  e: ['emmer', (c) => { line(c, 'M-62,-34C-60,-104 60,-104 62,-34', '#8E9DBB', 10); fill(c, 'M-72,-34L72,-34L52,76Q50,86 38,86L-38,86Q-50,86 -52,76Z', C.blue); oval(c, 0, -34, 74, 18, shade(C.blue, 0.3)); oval(c, 0, -32, 62, 12, '#F2D59B'); line(c, 'M-48,-2L-38,60', 'rgba(255,255,255,.45)', 10); }],
  f: ['fiets', (c) => { for (const x of [-52, 52]) { c.beginPath(); c.arc(x, 34, 36, 0, TAU); c.strokeStyle = C.ink; c.lineWidth = 11; c.stroke(); circ(c, x, 34, 7, C.ink); } line(c, 'M-52,34L-24,-22L32,-22L0,34L-52,34M0,34L-30,-36M52,34L28,-48', C.red, 11); line(c, 'M-46,-40L-14,-40', C.brown, 15); line(c, 'M28,-48L52,-56', C.ink, 10); circ(c, 0, 34, 10, C.yellow); }],
  g: ['gitaar', (c) => { c.rotate(0.6); box(c, -9, -96, 18, 100, 4, C.brown); box(c, -16, -108, 32, 28, 7, shade(C.brown, -0.3)); fill(c, 'M0,-22C34,-26 42,2 32,16C62,26 62,86 0,88C-62,86 -62,26 -32,16C-42,2 -34,-26 0,-22Z', C.orange); circ(c, 0, 22, 17, shade(C.brown, -0.4)); box(c, -20, 58, 40, 9, 3, shade(C.brown, -0.3)); line(c, 'M-4,-84L-4,60M4,-84L4,60', '#FFF3DE', 2.5); }],
  h: ['huis', (c) => { box(c, 34, -74, 20, 44, 3, C.brown); box(c, -62, -22, 124, 100, 6, C.yellow); fill(c, 'M0,-88L88,-14L-88,-14Z', C.red); box(c, -16, 22, 34, 56, 5, C.brown); circ(c, 10, 52, 4, C.yellow); box(c, -50, 6, 28, 28, 4, '#BFE3F2'); box(c, 28, 6, 26, 28, 4, '#BFE3F2'); }],
  i: ['inktvis', (c) => { for (let i = 0; i < 6; i++) { const x = -55 + i * 22; line(c, `M${x * 0.7},16Q${x * 1.1 - 12},50 ${x * 1.2},64T${x * 1.3 + (i < 3 ? -10 : 10)},84`, shade(C.purple, i % 2 ? 0 : -0.12), 17); } fill(c, 'M0,-88C52,-88 72,-48 64,-8C60,20 40,32 0,32C-40,32 -60,20 -64,-8C-72,-48 -52,-88 0,-88Z', C.purple); face(c, 0, -22, 1.05); }],
  j: ['jas', (c) => { fill(c, 'M-40,-70L-92,-26L-78,30L-54,22L-50,80L50,80L54,22L78,30L92,-26L40,-70Z', C.blue); fill(c, 'M-40,-70L0,-30L40,-70L22,-82L-22,-82Z', shade(C.blue, -0.3)); line(c, 'M0,-30L0,80', '#FFF9EF', 6); for (const y of [-6, 24, 54]) circ(c, 13, y, 6, C.yellow); line(c, 'M-38,34L-18,34M26,34L42,34', shade(C.blue, -0.35), 7); }],
  k: ['kaas', (c) => { fill(c, 'M-88,2L52,-62Q88,-44 88,2Z', '#FFE08A'); box(c, -88, 2, 176, 66, 6, C.yellow); for (const [x, y, r] of [[-50, 34, 15], [4, 48, 11], [46, 26, 17], [-14, 18, 7]]) circ(c, x, y, r, '#E3A21A'); oval(c, 34, -22, 15, 8, '#F0C04A', -0.3); }],
  l: ['lamp', (c) => { circ(c, 0, 12, 62, 'rgba(255,236,150,.55)'); line(c, 'M0,10L0,72', C.brown, 13); oval(c, 0, 78, 46, 12, C.brown); circ(c, 0, 12, 19, '#FFF3B0'); fill(c, 'M-36,-82L36,-82L72,6L-72,6Z', C.orange); line(c, 'M-24,-62L-40,-12', 'rgba(255,255,255,.5)', 9); }],
  m: ['maan', (c) => { shape(c, 'moon', C.yellow, 0.38); circ(c, -52, -10, 6, C.ink); line(c, 'M-44,18Q-34,28 -22,26', C.ink, 5); c.translate(52, -46); fill(c, starPath(19), C.orange); }],
  n: ['nest', (c) => { for (const [x, col] of [[-36, '#BFE3F2'], [0, '#FFF3DE'], [36, '#BFE3F2']]) oval(c, x, -16, 23, 32, col); fill(c, 'M-88,-6Q0,26 88,-6C84,56 46,76 0,76C-46,76 -84,56 -88,-6Z', C.brown); line(c, 'M-76,14L-20,36M-56,44L16,24M-8,56L66,20M-90,-6L-62,16M90,-8L52,14M-30,66L34,50', shade(C.brown, 0.35), 6); line(c, 'M-66,24L-30,58M20,34L52,46', shade(C.brown, -0.3), 6); }],
  o: ['olifant', (c) => { const g = '#93A4BD'; for (const s of [-1, 1]) { oval(c, s * 58, -20, 40, 50, shade(g, -0.14)); oval(c, s * 58, -18, 26, 34, '#F0B3BF'); } fill(c, 'M0,-78C44,-78 52,-36 46,-6C42,18 24,22 18,30C16,50 18,60 30,58C38,57 38,46 48,48C58,52 52,82 26,84C-6,86 -16,60 -18,28C-24,22 -42,18 -46,-6C-52,-36 -44,-78 0,-78Z', g); circ(c, -20, -26, 7, C.ink); circ(c, 20, -26, 7, C.ink); line(c, 'M-10,42L10,40M-8,56L12,53', shade(g, -0.25), 4); }],
  p: ['peer', (c) => { fill(c, 'M0,-64C30,-64 26,-24 42,0C70,36 50,86 0,86C-50,86 -70,36 -42,0C-26,-24 -30,-64 0,-64Z', '#A8C93C'); line(c, 'M0,-62Q0,-82 10,-94', C.brown, 10); fill(c, 'M6,-74Q32,-98 60,-82Q40,-58 6,-74Z', C.green); line(c, 'M-36,30Q-36,12 -24,0', 'rgba(255,255,255,.6)', 10); }],
  q: ['quad', (c) => { line(c, 'M20,-20L30,-62L10,-68', C.ink, 10); fill(c, 'M-86,-6Q-84,-32 -54,-32L-6,-32L10,-14L40,-34Q82,-34 88,-2L70,14L-70,14Z', C.red); box(c, -50, -46, 54, 18, 9, C.ink); circ(c, 78, -10, 8, C.yellow); for (const x of [-50, 50]) { circ(c, x, 34, 38, C.ink); circ(c, x, 34, 17, '#D9D2E2'); circ(c, x, 34, 7, C.red); } }],
  r: ['raket', (c) => { c.rotate(0.35); fill(c, 'M-18,52Q-26,80 0,102Q26,80 18,52Z', C.orange); fill(c, 'M-26,14C-62,30 -64,60 -58,74L-24,54ZM26,14C62,30 64,60 58,74L24,54Z', C.blue); fill(c, 'M0,-98C38,-66 42,10 28,58L-28,58C-42,10 -38,-66 0,-98Z', '#F4F1FA'); fill(c, 'M0,-98C18,-83 28,-62 32,-42L-32,-42C-28,-62 -18,-83 0,-98Z', C.red); circ(c, 0, -10, 18, C.ink); circ(c, 0, -10, 12, '#BFE3F2'); }],
  s: ['sok', (c) => { fill(c, 'M-34,-88L30,-88L28,8C40,26 76,28 80,54C82,76 60,82 34,80L-2,78C-34,74 -40,44 -36,14Z', C.pink); fill(c, 'M-36,-88L32,-88L31,-62L-36,-62Z', C.white); fill(c, 'M54,30C72,36 82,46 80,60C78,76 62,81 46,80C40,62 42,42 54,30Z', C.white); line(c, 'M-34,-40L28,-40M-35,-16L27,-16', C.white, 10); }],
  t: ['trein', (c) => { c.scale(1.12, 1.12); drawThing(c, 'engine', C.red); }],
  u: ['ufo', (c) => { fill(c, 'M-34,22L34,22L62,88L-62,88Z', 'rgba(255,233,130,.75)'); fill(c, 'M-46,-10C-46,-84 46,-84 46,-10Z', '#BFE3F2'); circ(c, 0, -26, 21, C.green); circ(c, -7, -29, 4.5, C.ink); circ(c, 8, -29, 4.5, C.ink); line(c, 'M-6,-17Q0,-12 7,-17', C.ink, 3.5); fill(c, 'M-92,8C-80,-22 80,-22 92,8C78,38 -78,38 -92,8Z', C.purple); for (const x of [-56, -19, 19, 56]) circ(c, x, 9, 9, C.yellow); }],
  v: ['vis', (c) => { shape(c, 'fish', C.orange, 0.38); line(c, 'M-10,-24Q4,0 -10,24M12,-22Q24,0 12,22', shade(C.orange, -0.22), 6); circ(c, 54, -12, 8, C.ink); circ(c, 57, -15, 3, '#fff'); }],
  w: ['wolk', (c) => { shape(c, 'cloud', '#BFDDF0', 0.4); face(c, 0, 4, 0.85); }],
  x: ['xylofoon', (c) => { c.rotate(-0.12); fill(c, 'M-84,-34L84,-20L84,-8L-84,-18ZM-84,34L84,20L84,8L-84,18Z', C.brown); [C.red, C.orange, C.yellow, C.green, C.blue, C.purple].forEach((k, i) => { const h = 64 - i * 7; box(c, -84 + i * 29, -h, 23, h * 2, 7, k); circ(c, -72.5 + i * 29, -h + 13, 3.5, '#fff'); circ(c, -72.5 + i * 29, h - 13, 3.5, '#fff'); }); line(c, 'M20,78L84,38', C.brown, 7); circ(c, 18, 80, 13, C.pink); }],
  y: ['yoghurt', (c) => { line(c, 'M28,-40L62,-92', '#A9B4C8', 11); fill(c, 'M-58,-36L58,-36L42,74Q40,84 28,84L-28,84Q-40,84 -42,74Z', '#F4F1FA'); fill(c, 'M-54,-8L54,-8L45,50L-45,50Z', C.pink); oval(c, 0, -36, 62, 17, '#D5CBE2'); oval(c, 0, -37, 52, 12, '#fff'); fill(c, 'M0,40C-22,28 -22,4 -8,4Q0,4 0,8Q0,4 8,4C22,4 22,28 0,40Z', C.red); fill(c, 'M-10,6L0,-4L10,6L0,11Z', C.green); }],
  z: ['zon', (c) => { for (let i = 0; i < 10; i++) { c.save(); c.rotate((i / 10) * TAU); fill(c, 'M-15,-58L0,-92L15,-58Z', C.orange); c.restore(); } circ(c, 0, 0, 58, C.yellow); face(c, 0, -8, 1.05); }],
};
/** In English most letters keep their picture; the others borrow one from another letter, or have their own. */
const same = (word, ch) => [word, DUTCH[ch][1]];
const ENGLISH = {
  a: same('apple', 'a'), b: same('bear', 'b'), c: same('cloud', 'w'), d: same('dinosaur', 'd'), e: same('elephant', 'o'), f: same('fish', 'v'),
  g: same('guitar', 'g'), h: same('house', 'h'), j: same('jacket', 'j'), l: same('lamp', 'l'), m: same('moon', 'm'), n: same('nest', 'n'),
  o: same('octopus', 'i'), p: same('pear', 'p'), q: same('quad', 'q'), r: same('rocket', 'r'), s: same('sock', 's'), t: same('train', 't'),
  x: same('xylophone', 'x'), y: same('yoghurt', 'y'),
  i: ['igloo', (c) => {
    const ice = '#CDE9F7', gap = '#8FBEDA';
    fill(c, 'M-88,62C-88,-88 72,-88 72,62Z', ice);
    line(c, 'M-81,18H65M-62,-24H46M-34,-24V18M14,-24V18M-56,18V62M-10,-50V-24', gap, 6);
    fill(c, 'M12,62V32C12,-10 92,-10 92,32V62Z', ice); line(c, 'M12,62V32C12,-10 92,-10 92,32V62', gap, 6);
    fill(c, 'M30,62V36C30,12 74,12 74,36V62Z', '#3E5F82');
  }],
  k: ['kite', (c) => {
    line(c, 'M-22,46C-50,58 -24,76 -52,86S-84,72 -92,90', C.ink, 5);
    c.translate(14, -16); c.rotate(0.45);
    fill(c, 'M0,-78L-54,-14L0,-14Z', C.red); fill(c, 'M0,-78L54,-14L0,-14Z', C.yellow); fill(c, 'M-54,-14L0,76L0,-14Z', C.blue); fill(c, 'M54,-14L0,76L0,-14Z', C.green);
  }],
  u: ['umbrella', (c) => {
    line(c, 'M0,-76V62C0,92 40,92 40,64', C.brown, 11);
    fill(c, 'M-90,8C-86,-90 86,-90 90,8Q60,-14 30,8Q0,-14 -30,8Q-60,-14 -90,8Z', C.pink);
    fill(c, 'M-30,8C-28,-40 -12,-64 0,-66C12,-64 28,-40 30,8Q0,-14 -30,8Z', C.purple);
  }],
  v: ['van', (c) => {
    fill(c, 'M-92,46V-40Q-92,-58 -74,-58H36Q50,-58 58,-44L76,-8Q92,-4 92,12V46Z', C.blue); box(c, -92, 14, 184, 12, 0, '#FFFDF6');
    fill(c, 'M22,-40H34Q42,-40 46,-32L58,-8H22Z', '#DDF3FB'); box(c, -74, -40, 38, 32, 6, '#DDF3FB'); box(c, -26, -40, 38, 32, 6, '#DDF3FB');
    circ(c, 84, 14, 8, C.yellow);
    for (const x of [-50, 50]) { circ(c, x, 48, 25, C.ink); circ(c, x, 48, 11, '#D9DDE8'); }
  }],
  w: ['worm', (c) => {
    const d = 'M-78,56C-62,-10 -34,-10 -22,30S24,70 34,14V-30';
    line(c, d, C.pink, 42); line(c, 'M-76,32L-50,46M-38,-10L-30,26M2,34L-6,66M16,18L52,22', shade(C.pink, -0.2), 6);
    circ(c, 36, -44, 34, C.pink); face(c, 36, -44, 0.62);
  }],
  z: ['zebra', (c) => {
    const w = '#FFFDF6';
    for (const x of [-56, -32, 14, 36]) { box(c, x, 20, 17, 68, 5, w); box(c, x, 76, 17, 13, 4, C.ink); box(c, x, 48, 17, 9, 0, C.ink); }
    line(c, 'M-62,-8Q-90,4 -84,36', C.ink, 9);
    line(c, 'M28,-16L42,-76', C.ink, 48); // the mane, behind the neck
    fill(c, 'M-66,34C-76,-34 -30,-30 8,-26L30,-70C34,-92 58,-92 66,-78L92,-50C98,-34 82,-26 70,-32L56,-38L56,22Q54,40 34,40H-44Q-64,42 -66,34Z', w);
    line(c, 'M-44,-22Q-36,4 -44,34M-20,-24Q-12,6 -20,36M4,-22Q12,8 4,36M20,-44L46,-30M12,-22L52,-8M30,16L54,12', C.ink, 9);
    fill(c, 'M38,-78L34,-104L54,-86Z', w); circ(c, 60, -62, 6, C.ink); fill(c, 'M80,-60L92,-50C98,-34 82,-26 70,-32Z', C.ink);
  }],
};
const WORDS = { nl: DUTCH, en: ENGLISH };
/** The word for a letter, in the language of the voice. */
export const wordFor = (ch) => WORDS[speech.lang][ch][0];
export const picture = (ch) => sprite(`word|${speech.lang}|${ch}`, 240, WORDS[speech.lang][ch][1], { edge: 9 });
