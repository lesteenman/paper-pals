// Breaks a game on purpose, with the real frame loop running, and checks that the app gets out by itself.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 640, height: 400 } });
  await p.goto('http://localhost:8123/index.html'); await p.waitForFunction('globalThis.kids');
  const run = (how) => p.evaluate(async (how) => {
    const { app, stage, WORLDS } = kids, wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const g = WORLDS.flatMap((w) => w.games).find((q) => q.id === 'castle'); app.play(g); await wait(2500);
    const sc = stage.scene, P = Object.getPrototypeOf(sc), old = P.update; let n = 0;
    if (how === 'once') sc.update = () => { if (!n++) throw new Error('test'); };
    if (how === 'scene') sc.update = () => { throw new Error('test'); };
    if (how === 'always') P.update = () => { throw new Error('test'); };
    await wait(3500); P.update = old;
    const t = stage.time; await wait(300);
    return { running: stage.time > t, same: stage.scene === sc, game: stage.scene.g?.id ?? 'home' };
  }, how);
  const want = { once: { running: true, same: true, game: 'castle' }, scene: { running: true, same: false, game: 'castle' }, always: { running: true, same: false, game: 'home' } };
  let bad = 0;
  for (const how in want) { const r = await run(how), ok = JSON.stringify(r) === JSON.stringify(want[how]); if (!ok) bad++; console.log(ok ? 'ok ' : 'BAD', how, JSON.stringify(r)); }
  await b.close(); process.exit(bad ? 1 : 0);
})();
