// Cooking works with taps alone, a topping can be taken off again, and nobody at the table goes without.
// usage: node food.cjs
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:8123/index.html'); await p.waitForFunction('globalThis.kids');
  const r = await p.evaluate(() => {
    const { app, stage, WORLDS } = kids, out = {};
    stage.paused = true;
    const run = (n) => { for (let i = 0; i < n; i++) stage.frame(1 / 60); };
    app.play(WORLDS.flatMap((w) => w.games).find((g) => g.id === 'cake')); run(80);
    const sc = stage.scene, name = () => sc.step.constructor.name;
    const tap = (q, n = 30) => { sc._down({ id: 1, x: q.x, y: q.y }); run(2); sc._up({ id: 1, x: q.x, y: q.y }); run(n); };
    const drag = (h) => { sc._down({ id: 1, ...h[0] }); for (let i = 1; i < h.length; i++) for (let j = 1; j <= 20; j++) { sc._move({ id: 1, x: h[i - 1].x + (h[i].x - h[i - 1].x) * j / 20, y: h[i - 1].y + (h[i].y - h[i - 1].y) * j / 20 }); run(1); } run(6); sc._up({ id: 1, ...h[h.length - 1] }); run(5); };
    const until = (n) => { for (let i = 0; i < 400 && name() !== n; i++) { const h = sc.hint(); if (h) drag(h); else run(10); } run(50); return name() === n; };
    for (const q of sc.step.all) tap(q); run(60); out.tapsFillTheBowl = name() === 'Mix';
    until('Tin'); tap(sc.step.tins[1]); until('Bake'); out.shape = sc.dish.shape === 'heart';
    tap(sc.dish, 60); out.tapPutsItInTheOven = sc.step.mode !== 'wait';
    until('CakeTops'); for (let i = 0; i < 45; i++) tap(sc.step.bowls[i % 8], 25); out.fullAt40 = sc.dish.tops.length === 40;
    drag([sc.dish.stage(sc.dish.tops[0]), { x: 1200, y: 940 }]); run(30); out.takenOff = sc.dish.tops.length === 39;
    out.toTheTable = until('Feed');
    const s = sc.step, give = (o, g) => { const a = s.mid(o), m = g.k.at('mouth'); drag([{ x: a.x, y: a.y }, { x: m.x, y: m.y + 30 }]); run(150); }, left = () => s.bits.filter((o) => !o.treat && o.state === 'idle');
    give(left()[0], s.pets[0]); out.cakeIsNotForPets = !s.pets[0].fed && left().length === 6;
    for (let i = 0; i < 6; i++) give(left()[0], s.guests[0]); out.enoughLeftForTheRest = s.guests[0].fed === 3 && left().length === 3;
    for (let i = 0; i < 1500 && !sc.over; i++) { const h = sc.hint(); if (h) drag(h); else run(1); } out.finished = sc.over && s.all.every((g) => g.fed);
    return out;
  });
  console.log(r); if (errs.length) console.log(errs);
  await b.close(); process.exit(errs.length || Object.values(r).includes(false) ? 1 : 0);
})();
