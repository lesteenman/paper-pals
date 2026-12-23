// Sliding menus, and changes of screen size: nothing restarts, a tap opens, a slide doesn't.
// usage: node menus.cjs [folder for pictures]
const { chromium } = require('playwright'), out = process.argv[2];
(async () => {
  let bad = 0; const ok = (t, name, got) => { if (!t) bad++; console.log(t ? 'ok ' : 'BAD', name, got ?? ''); };
  const b = await chromium.launch();
  for (const [w, h] of [[1280, 800], [1024, 768]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', (e) => { bad++; console.log('ERR', e.stack); });
    await p.goto('http://localhost:8123/index.html'); await p.waitForFunction('globalThis.kids');
    // One more of everything than there is now, so that both rows have to slide.
    await p.evaluate(() => { const { WORLDS, app } = kids; WORLDS.splice(0, WORLDS.length, ...WORLDS.filter((w) => !w.direct)); while (WORLDS.length < 8) WORLDS.push({ ...WORLDS[WORLDS.length % 4] }); const g = WORLDS[0].games; while (g.length < 9) g.push(g[g.length % 4]); app.home(); }); await p.waitForTimeout(2300);
    const pic = (n) => out && p.screenshot({ path: `${out}/${n}-${w}.png` }), at = () => p.evaluate(() => { const s = kids.stage.scene; return s.g ? 'game' : s.games ? 'menu' : 'home'; }), x = () => p.evaluate(() => Math.round(kids.stage.scene.row.x));
    const drag = async (y, from, to) => { await p.mouse.move(w * from, h * y); await p.mouse.down(); for (let i = 1; i <= 10; i++) { await p.mouse.move(w * (from + (to - from) * i / 10), h * y); await p.waitForTimeout(12); } await p.mouse.up(); await p.waitForTimeout(900); };
    await pic('home'); await drag(0.25, 0.8, 0.3); ok(await x() > 100 && await at() === 'home', 'home slides', await x()); await pic('home-slid');
    const max = await p.evaluate(() => kids.stage.scene.row.max); await drag(0.25, 0.8, 0.2); await drag(0.25, 0.8, 0.2); ok(Math.abs(await x() - max) < 3, 'and stops at the end', `${await x()} of ${Math.round(max)}`);
    await drag(0.25, 0.2, 0.85); await drag(0.25, 0.2, 0.85); ok(Math.abs(await x()) < 3, 'and at the start', await x());
    await p.mouse.click(w * 0.2, h * 0.25); await p.waitForTimeout(2300); ok(await at() === 'menu', 'a tap opens a world', await at()); await pic('menu');
    await drag(0.34, 0.75, 0.35); const kept = await x(); ok(kept > 100 && await at() === 'menu', 'the menu slides', kept);
    const n = await p.evaluate(() => { const s = kids.stage.scene, W = s.row.max; globalThis.S = s; const q = s.games.find((o) => o.x - s.row.x > 420), k = innerHeight / 1000; return { x: innerWidth / 2 + (q.x - s.row.x - (innerWidth / k - 160) / 2) * k, y: q.y * k }; });
    await p.setViewportSize({ width: w, height: h - 48 }); await p.waitForTimeout(150); ok(await p.evaluate(() => kids.stage.scene.games.every((q) => q.born === 1)), 'a menu stays as it was when the screen size changes', await x());
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150);
    await p.mouse.click(n.x, n.y); await p.waitForTimeout(1900); ok(await at() === 'game', 'a tap opens a game', await at());
    await p.evaluate(() => { globalThis.S = kids.stage.scene; }); await p.setViewportSize({ width: w, height: h - 48 }); await p.waitForTimeout(150); ok(await p.evaluate(() => S === kids.stage.scene), 'a game goes on when the screen size changes'); await pic('game-smaller');
    await p.setViewportSize({ width: w, height: h - 90 }); await p.evaluate(() => kids.app.menu(kids.WORLDS[0])); await p.waitForTimeout(1500); ok(await p.evaluate(() => !kids.stage.late), 'the next screen fits the new size'); const most = await p.evaluate(() => kids.stage.scene.row.max); ok(Math.abs(await x() - Math.min(kept, most)) < 3, 'the menu comes back where it was', `${await x()} was ${kept}`);
    await p.evaluate(() => { kids.WORLDS[0].direct = true; kids.app.home(); }); await p.waitForTimeout(1900); await p.mouse.click(w * 0.2, h * 0.2); await p.waitForTimeout(1900); ok(await at() === 'game', 'a direct card opens its game', await at());
    await p.evaluate(() => kids.app.menu(kids.stage.scene.g.world)); await p.waitForTimeout(1500); ok(await at() === 'home', 'and leaving it goes home', await at());
    await p.close();
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
