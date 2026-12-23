// Toothpaste can go to the brush, or the brush to the toothpaste; anything else shows at once how it's done.
// usage: node teeth.cjs
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1024, height: 768 } }), errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:8123/index.html'); await p.waitForFunction('globalThis.kids');
  const r = await p.evaluate(() => {
    const { app, stage, WORLDS } = kids, g = WORLDS.flatMap((w) => w.games).find((q) => q.id === 'teeth'), out = {};
    stage.paused = true;
    const run = (n) => { for (let i = 0; i < n; i++) stage.frame(1 / 60); };
    const drag = (sc, a, z) => { sc._down({ id: 1, ...a }); for (let i = 1; i <= 20; i++) { sc._move({ id: 1, x: a.x + (z.x - a.x) * i / 20, y: a.y + (z.y - a.y) * i / 20 }); run(1); } run(10); sc._up({ id: 1, ...z }); };
    const fresh = () => { app.play(g); run(90); return stage.scene; };
    let sc = fresh(); const face = sc.kid.at('nose'), size = sc.kid.size;
    sc._down({ id: 1, ...face }); sc._up({ id: 1, ...face }); out.hintAfterWrongTap = sc.idle >= 5 && !!sc.hint();
    const c = sc.st.carry, home = { x: c.x, y: c.y }; drag(sc, { x: c.x + 60, y: c.y + 60 }, face); run(40); out.brushGoesHome = Math.abs(c.x - home.x) < 2 && sc.at === 0;
    const t = sc.items[1]; drag(sc, { x: c.x + 60, y: c.y + 60 }, { x: t.x + 60, y: t.y + 60 }); run(150); out.brushToTube = sc.at === 1; out.zoomedIn = sc.kid.size > size * 2;
    sc = fresh(); drag(sc, sc.items[0], sc.st.target()); run(150); out.tubeToBrush = sc.at === 1;
    return out;
  });
  console.log(r); if (errs.length) console.log(errs);
  await b.close(); process.exit(errs.length || Object.values(r).includes(false) ? 1 : 0);
})();
