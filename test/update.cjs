// The installed app: works offline, changes over to a new version only as a whole, only when nobody plays.
// Serves its own copy of the app, so that it can put a new version online.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const root = path.join(__dirname, '..'), site = fs.mkdtempSync(path.join(os.tmpdir(), 'pals-'));
for (const f of ['index.html', 'manifest.webmanifest', 'sw.js', 'js', 'icons']) fs.cpSync(path.join(root, f), path.join(site, f), { recursive: true });
let broken = null, online = true; const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => {
  const f = path.join(site, new URL(q.url, 'http://x').pathname.replace(/\/$/, '/index.html'));
  if (!online) return q.socket.destroy();
  if (broken && f.endsWith(broken) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)], 'last-modified': fs.statSync(f).mtime.toUTCString(), 'cache-control': 'max-age=600' }); r.end(fs.readFileSync(f));
});
const edit = (v) => { for (const f of ['main', 'core']) { const p = path.join(site, 'js', f + '.js'); fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/\nglobalThis\.V_\w+ = .*$/s, '') + `\nglobalThis.V_${f} = ${v};`); } };
(async () => {
  await new Promise((r) => server.listen(0, r)); const at = `http://localhost:${server.address().port}/`;
  let bad = 0; const ok = (t, name, got) => { if (!t) bad++; console.log(t ? 'ok ' : 'BAD', name, got ?? ''); };
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1280, height: 800 } }), p = await c.newPage();
  p.on('pageerror', (e) => { bad++; console.log('ERR', e.message); });
  await c.addInitScript(() => { globalThis.TEST_SW = 'sw.js?pause=300'; });
  const open = async () => { await p.goto(at); await p.waitForFunction('globalThis.kids'); }, ver = () => p.evaluate(() => `${globalThis.V_main}/${globalThis.V_core}`);
  const sets = () => p.evaluate(async () => (await caches.keys()).length), wait = (ms) => p.waitForTimeout(ms);
  edit(1); await open(); await wait(2500); ok(await sets() === 2, 'first visit stores one set', await sets());
  online = false; await open(); ok(await ver() === '1/1', 'starts without internet', await ver()); online = true;
  edit(2); await open(); ok(await ver() === '1/1', 'the start right after a change is still the old version', await ver());
  await p.evaluate(() => kids.app.play(kids.WORLDS[0].games[0])); await wait(3000);
  await p.evaluate(() => { kids.stage.scene.idle = 99; }); await wait(2500);
  ok(await ver() === '1/1' && await p.evaluate(() => !!kids.stage.scene.g), 'never changes over during a game', await ver());
  await p.evaluate(() => kids.app.home()); await wait(1200); await p.evaluate(() => { kids.stage.scene.idle = 99; }); await wait(3500); await p.waitForFunction('globalThis.kids');
  ok(await ver() === '2/2', 'changes over on a quiet home screen', await ver());
  edit(3); broken = 'core.js'; await open(); await wait(2000); await open(); ok(await ver() === '2/2', 'half a version is never used', await ver()); broken = null;
  await open(); await wait(2500); await open(); ok(await ver() === '3/3', 'a new version is used at the next start', await ver());
  await wait(2000); ok(await sets() === 2, 'old sets are removed', await sets());
  edit(4); await wait(100); await p.mouse.click(110, 760); await wait(3500); await p.waitForFunction('globalThis.kids'); ok(await ver() === '4/4', 'touching the date fetches it at once', await ver());
  await p.screenshot({ path: path.join(os.tmpdir(), 'update.png') });
  // An app that still has the first sw.js
  const c2 = await b.newContext(), q = await c2.newPage(); const now = fs.readFileSync(path.join(site, 'sw.js'));
  fs.writeFileSync(path.join(site, 'sw.js'), `const N='paper-pals';self.addEventListener('install',e=>e.waitUntil(caches.open(N).then(c=>c.addAll(['./','js/main.js','js/core.js'])).then(()=>self.skipWaiting())));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('fetch',e=>e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request))));`);
  await q.goto(at); await q.evaluate(() => navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready)); await q.waitForTimeout(500);
  fs.writeFileSync(path.join(site, 'sw.js'), now); edit(5); await q.goto(at); await q.waitForTimeout(500); await q.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update())); await q.waitForTimeout(2500); await q.goto(at); await q.waitForFunction('globalThis.kids');
  const v = await q.evaluate(() => `${globalThis.V_main}/${globalThis.V_core} ${''}`), k = await q.evaluate(() => caches.keys()); ok(v.startsWith('5/5') && !k.includes('paper-pals'), 'takes over from the first version of sw.js', v);
  await b.close(); server.close(); fs.rmSync(site, { recursive: true }); process.exit(bad ? 1 : 0);
})();
