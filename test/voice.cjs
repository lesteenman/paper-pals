// The language of the voice: chosen with the flags, remembered, and never another one, whatever the tablet speaks.
// usage: node voice.cjs [folder for pictures]
const { chromium } = require('playwright'), out = process.argv[2];
(async () => {
  let bad = 0; const ok = (t, name, got) => { if (!t) bad++; console.log(t ? 'ok ' : 'BAD', name, JSON.stringify(got) ?? ''); };
  const b = await chromium.launch();
  const open = async (locale, langs) => {
    const c = await b.newContext({ viewport: { width: 1280, height: 800 }, locale }), p = await c.newPage(); p.on('pageerror', (e) => { bad++; console.log('ERR', e.stack); });
    await p.addInitScript((langs) => { // a tablet with these voices, that writes down what it says
      globalThis.said = []; const voices = langs.map((lang) => ({ lang }));
      Object.defineProperty(globalThis, 'speechSynthesis', { value: { getVoices: () => voices, cancel() {}, speak: (u) => said.push([u.text, u.lang]) } });
      globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
    }, langs);
    const start = async () => { await p.goto('http://localhost:8123/index.html'); await p.waitForFunction('globalThis.kids'); await p.waitForTimeout(300); };
    await start();
    const flag = (l) => p.mouse.click(1280 - ({ nl: 252, en: 158 }[l] + 80) * 0.8, 944 * 0.8);
    const count = () => p.evaluate(async () => { said.length = 0; const a = await import('./js/audio.js'); a.sayNumber(3); return said[0]; });
    const word = () => p.evaluate(async () => { said.length = 0; const a = await import('./js/audio.js'), w = await import('./js/words.js'); a.sayWord(w.wordFor('e')); return said[0]; });
    return { p, start, flag, count, word, said: () => p.evaluate(() => said.at(-1)) };
  };
  const is = (got, text, lang) => got?.[0] === text && got[1] === lang;
  let t = await open('de-DE', ['de-DE', 'en_US', 'en_GB', 'nl_BE', 'nl_NL']), g;
  ok(is(g = await t.count(), '3', 'nl_NL'), 'a German tablet counts in Dutch', g);
  await t.flag('en'); ok(is(g = await t.said(), 'English', 'en_GB'), 'the English flag says so', g);
  ok(is(g = await t.count(), '3', 'en_GB'), 'and counts in English', g); ok(is(g = await t.word(), 'elephant', 'en_GB'), 'and has English words', g);
  await t.start(); ok(is(g = await t.count(), '3', 'en_GB'), 'it is remembered', g);
  if (out) {
    await t.p.waitForTimeout(3000); await t.p.screenshot({ path: `${out}/voice-home.png` });
    await t.p.evaluate(async () => { const { picture } = await import('./js/words.js'), { put } = await import('./js/art.js'); kids.stage.paused = true; const v = document.createElement('canvas'); v.width = 1280; v.height = 800; v.style = 'position:fixed;inset:0;z-index:9'; document.body.append(v); const c = v.getContext('2d'); c.fillStyle = '#30406f'; c.fillRect(0, 0, 1280, 800); [...'abcdefghijklmnopqrstuvwxyz'].forEach((l, i) => { put(c, picture(l), 95 + (i % 7) * 180, 110 + ((i / 7) | 0) * 195, { scale: 0.85 }); c.fillStyle = '#fff'; c.font = '28px sans-serif'; c.fillText(l, 10 + (i % 7) * 180, 40 + ((i / 7) | 0) * 195); }); });
    await t.p.screenshot({ path: `${out}/voice-words.png` }); await t.start();
  }
  await t.flag('nl'); ok(is(g = await t.said(), 'Nederlands', 'nl_NL'), 'the Dutch flag says so', g); ok(is(g = await t.word(), 'emmer', 'nl_NL'), 'and has Dutch words', g);
  t = await open('en-US', ['en-US', 'en-GB']); ok(!(g = await t.count()), 'without a Dutch voice it is silent, not English', g);
  if (out) { await t.p.waitForTimeout(3000); await t.p.screenshot({ path: `${out}/voice-missing.png` }); }
  await t.flag('en'); ok(is(g = await t.count(), '3', 'en-US'), 'and speaks once English is chosen', g);
  t = await open('en-US', []); ok(is(g = await t.count(), '3', 'nl-NL'), 'with an unknown list of voices it still asks for Dutch', g);
  await b.close(); process.exit(bad ? 1 : 0);
})();
