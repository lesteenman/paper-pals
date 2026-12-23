// The back gesture: one is ignored in a game, two in a row leave it; edge touches do nothing.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1280, height: 800 }, hasTouch: true })).newPage();
  p.on('pageerror', (e) => console.log('ERR', e.stack));
  await p.goto('http://localhost:8123/index.html'); await p.waitForFunction('globalThis.kids'); await p.waitForTimeout(900);
  const at = () => p.evaluate(() => { const s = kids.stage.scene; return s.g ? 'game ' + s.g.id : s.w ? 'menu ' + s.w.id : s.cards ? 'home' : '?'; });
  await p.touchscreen.tap(15, 200); await p.waitForTimeout(1300); console.log('edge tap:', await at());
  await p.touchscreen.tap(250, 200); await p.waitForTimeout(1800); console.log('card tap:', await at());
  await p.touchscreen.tap(640, 250); await p.waitForTimeout(1300); console.log('game tap:', await at());
  await p.goBack({ timeout: 800 }).catch(() => {}); await p.waitForTimeout(2300); console.log('one back:', await at());
  await p.touchscreen.tap(640, 600);
  await p.goBack({ timeout: 500 }).catch(() => {}); await p.touchscreen.tap(640, 600); await p.goBack({ timeout: 500 }).catch(() => {}); await p.waitForTimeout(1300); console.log('two backs:', await at());
  await b.close();
})();
