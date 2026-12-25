// Small fingers drag beside the line and slide past the goal. Plays every game that way
// and fails on any error or a game that can't be finished.
// usage: node sloppy.cjs [runs per game] [ids]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  p.on('pageerror', (e) => errs.push(e.stack.split('\n').slice(0, 3).join(' | ')));
  await p.goto('http://localhost:8123/index.html'); await p.waitForFunction('globalThis.kids');
  const res = await p.evaluate(async ([runs, only]) => {
    const { app, stage, WORLDS } = kids, out = {};
    const games = WORLDS.flatMap((w) => w.games).filter((g) => !g.endless && (!only || only.split(',').includes(g.id)));
    for (const g of games) for (let n = 0; n < runs; n++) {
      stage.paused = true; app.play(g, 0, 0, g.choose && 'dad'); for (let i = 0; i < 60; i++) stage.frame(1 / 60);
      let sc = stage.scene, t = 0, won = false, err = null;
      sc.round = n % sc.rounds; sc.begin();
      const r0 = sc.round, done = () => sc.over || sc.round !== r0; // a long gesture can outlast the cheering
      try {
        while (t < 7200 && !won) {
          const h = sc.hint(); if (!h) { stage.frame(1 / 60); t++; won = done(); continue; }
          // In a maze: just outside the road, but not in the next one.
          const id = 9, a = h[0], drop = (sc.items && !sc.st?.cells) || sc.slots, side = drop ? 0 : (n % 2 ? 1 : -1) * Math.min(15 + 12 * (n % 5), sc.stops ? sc.size * 0.42 : 99), slow = 6 + (n % 3) * 12; sc._down({ id, x: a.x, y: a.y });
          for (let i = 1; i < h.length; i++) {
            const u = h[i - 1], v = h[i], d = Math.hypot(v.x - u.x, v.y - u.y) || 1, m = Math.ceil(d / slow);
            const over = i === h.length - 1 && !drop ? 160 : 0; // slide on past the last point
            for (let j = 1; j <= m; j++) { sc._move({ id, x: u.x + (v.x - u.x) * j / m - (v.y - u.y) / d * side, y: u.y + (v.y - u.y) * j / m + (v.x - u.x) / d * side }); stage.frame(1 / 60); t++; }
            if (over) for (let j = 1; j <= 8; j++) { sc._move({ id, x: v.x + (v.x - u.x) / d * over * j / 8, y: v.y + (v.y - u.y) / d * over * j / 8 }); stage.frame(1 / 60); t++; }
            for (let j = 0; j < 8; j++) { stage.frame(1 / 60); t++; }
          }
          sc._up({ id, x: a.x, y: a.y }); for (let j = 0; j < 6; j++) stage.frame(1 / 60);
          won = done();
        }
      } catch (e) { err = e.message; }
      const o = (out[g.id] ??= { won: 0, runs: 0, errs: [] }); o.runs++; if (won) o.won++; if (err && !o.errs.includes(err)) o.errs.push(err);
    }
    return out;
  }, [+(process.argv[2] ?? 6), process.argv[3]]);
  let bad = 0;
  for (const [id, r] of Object.entries(res)) if (r.won < r.runs || r.errs.length) { bad++; console.log('BAD', id, `${r.won}/${r.runs}`, r.errs.join('; ')); }
  console.log(`${Object.keys(res).length - bad} games fine, ${bad} bad`); if (errs.length) console.log(errs.slice(0, 5).join('\n'));
  await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
