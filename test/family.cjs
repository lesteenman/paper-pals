// The family game: every person and pet can be chosen, every button works, and random mashing breaks nothing.
// usage: node family.cjs outdir [w h]
const { chromium } = require('playwright');
const [,, out, w = 1280, h = 800] = process.argv; require('fs').mkdirSync(out, { recursive: true });
(async () => {
  let bad = 0; const ok = (t, name, got) => { if (!t) bad++; console.log(t ? 'ok ' : 'BAD', name, got ?? ''); };
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +w, height: +h } });
  p.on('pageerror', (e) => { bad++; console.log('ERR', e.stack); }); p.on('console', (m) => { if (m.type() === 'error') { bad++; console.log('ERR', m.text()); } });
  await p.goto('http://localhost:8123/index.html'); await p.waitForFunction('globalThis.kids');
  await p.evaluate(() => {
    const { app, stage, WORLDS } = kids, cv = document.getElementById('stage'); stage.paused = true;
    const F = Math.round(1000 * Math.min(2.1, Math.max(1.33, innerWidth / innerHeight))), W = F - 160, s = Math.min(innerWidth / F, innerHeight / 1000), ox = (innerWidth - F * s) / 2 + 80 * s, oy = (innerHeight - 1000 * s) / 2;
    const T = globalThis.T = { W, run: (n) => { for (let i = 0; i < n * 60; i++) stage.frame(1 / 60); }, ev: (t, x, y, i = 1) => cv.dispatchEvent(new PointerEvent('pointer' + t, { pointerId: i, pointerType: 'pen', clientX: ox + x * s, clientY: oy + y * s, bubbles: true })) };
    T.tap = (x, y) => { T.ev('down', x, y); T.run(0.05); T.ev('up', x, y); };
    app.play(WORLDS.find((q) => q.id === 'family').games[0]); T.run(3);
  });
  const pic = (n) => p.screenshot({ path: `${out}/${n}-${w}.png` });
  await pic('everyone');
  const edge = await p.evaluate(() => { const s = kids.stage.scene, off = []; for (const q of s.buttons) if (q.x < 60 || q.x > T.W - 60 || q.y < 60 || q.y > 940) off.push([q.id ?? q.kind, q.x | 0, q.y | 0]); for (const q of s.all) if (q.k.x < 40 || q.k.x > T.W - 40) off.push([q.id, q.k.x | 0]); for (let i = 0; i < s.buttons.length; i++) for (const o of s.buttons.slice(i + 1)) if (Math.hypot(o.x - s.buttons[i].x, o.y - s.buttons[i].y) < 132) off.push(['overlap', i]); return off; });
  ok(!edge.length, 'everything is within reach', JSON.stringify(edge));
  const who = await p.evaluate(() => { const s = kids.stage.scene, r = []; for (const q of s.all) { const n = q.k.at('nose'); T.tap(n.x, n.y); T.run(1.5); r.push(q.id + ':' + (s.chosen?.id ?? '-')); } return r; });
  ok(who.every((q) => q.split(':')[0] === q.split(':')[1]), 'everyone can be chosen', who.join(' '));
  const one = await p.evaluate(() => { const s = kids.stage.scene, r = []; s.all.slice(0, 6).forEach((q, i) => { const n = q.k.at('nose'); T.tap(n.x, n.y); T.run(1); const b = s.clothes[i + 1]; T.tap(b.x, b.y); T.run(0.8); r.push(q.k.outfit === b.id); }); return r; });
  ok(one.every(Boolean), 'each can wear something else', one.join()); await pic('mixed');
  const deeds = await p.evaluate(() => { const s = kids.stage.scene, r = [], g = s.deeds[0]; T.tap(g.x, g.y); T.run(3); r.push(s.chosen === null); for (const b of s.deeds.slice(1)) { T.tap(b.x, b.y); T.run(0.7); r.push(s.all.every((q) => q.k.action)); if (b.id === 'dance') { T.tap(b.x, b.y); T.run(0.3); r.push(s.all.every((q) => !q.k.action)); } T.run(3); } return r; });
  ok(deeds.every(Boolean), 'together they do everything', deeds.join());
  for (const i of [2, 3, 4]) { await p.evaluate((i) => { const s = kids.stage.scene, b = s.clothes[i], d = s.deeds[i]; T.tap(b.x, b.y); T.run(1); T.tap(d.x, d.y); T.run(i === 3 ? 1.1 : 0.8); }, i); await pic('all-' + i); await p.evaluate(() => T.run(4)); }
  const alive = await p.evaluate(() => { const f = {}; for (let i = 0; i < 2400; i++) { const k = 2 + (Math.random() * 3 | 0); if (f[k]) { if (Math.random() < 0.3) { T.ev('up', f[k][0], f[k][1], k); delete f[k]; } } else if (Math.random() < 0.25) { f[k] = [140 + Math.random() * (T.W - 140), 140 * (Math.random() < 0.3 ? 0.5 : 1) + Math.random() * 850]; T.ev('down', ...f[k], k); } kids.stage.frame(1 / 60); } return kids.stage.scene.g?.id === 'together' && !kids.stage.fails; });
  ok(alive, 'survives mashing');
  const ms = await p.evaluate(() => { const c = document.getElementById('stage').getContext('2d'), t = performance.now(); for (let i = 0; i < 60; i++) kids.stage.frame(1 / 60); c.getImageData(0, 0, 1, 1); return (performance.now() - t) / 60; }); console.log('ms per frame', ms.toFixed(1));
  ok(await p.evaluate(() => { T.ev('down', 66, 64, 9); T.run(0.8); T.ev('up', 66, 64, 9); T.run(1.5); return !!kids.stage.scene.cards; }), 'holding the house goes home'); await p.evaluate(() => T.run(2)); await pic('home');
  await b.close(); process.exit(bad ? 1 : 0);
})();
