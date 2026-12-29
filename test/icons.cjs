// Draws the app icons with the family and the pets: `node test/icons.cjs OUTDIR` with the folder served on port 8123.
// `app-*` fills the square; `app-round-512` is the maskable one: Android cuts it to a circle or a rounded square,
// so everything that matters is within the middle 80%.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const out = process.argv[2] ?? 'icons'; fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', (e) => { console.log('ERR', e.stack); process.exitCode = 1; });
  await p.goto('http://localhost:8123/index.html'); await p.waitForFunction('globalThis.kids');
  for (const [name, n, zoom] of [['app-192', 192, 1], ['app-512', 512, 1], ['app-round-512', 512, 0.8]]) {
    const url = await p.evaluate(async ({ n, zoom }) => {
      const { FAMILY, PETS, Character, Pet } = await import('./js/character.js');
      const v = document.createElement('canvas'); v.width = v.height = n;
      const c = v.getContext('2d'); c.scale(n / 512, n / 512);
      c.fillStyle = '#FFC93C'; c.fillRect(0, 0, 512, 512);
      c.save(); c.translate(256, 270); c.fillStyle = 'rgba(255,255,255,.35)';
      for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(-52, -600); c.lineTo(52, -600); c.fill(); }
      c.restore();
      c.translate(256, 256); c.scale(zoom, zoom); c.translate(-256, -256);
      /** Someone with the nose at (x, y). */
      const face = (id, x, y, scale, flip) => {
        const pet = PETS.find((d) => d.id === id);
        const k = pet ? new Pet(pet, { scale, still: true, flip }) : new Character(FAMILY.find((d) => d.id === id), { scale, still: true });
        if (!pet) k.face.mouth = 'open';
        for (let i = 0; i < 30; i++) { k.blink = 1; k.update(0.02); }
        const at = k.at('nose'); k.x += x - at.x; k.y += y - at.y; k.update(0.001);
        c.save();
        if (pet) { k.sit = true; k.update(0.001); const m = k.at('nose'); k.x += x - m.x; k.y += y - m.y; k.update(0.001); const r = pet.W * scale; c.beginPath(); c.rect(x - r * (flip ? 1.4 : 1), -200, r * (flip ? 2.8 : 2.6), 900); c.clip(); } // no tail or back beside the head
        k.draw(c, { shadow: false }); c.restore();
      };
      face('dog', 334, 142, 0.92, false); face('cat', 184, 150, 0.92, true); // the pets look over the girls' heads
      face('big', 152, 330, 0.62); face('little', 358, 344, 0.68);
      return v.toDataURL();
    }, { n, zoom });
    fs.writeFileSync(path.join(out, `${name}.png`), Buffer.from(url.split(',')[1], 'base64'));
  }
  await b.close();
})();
