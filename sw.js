// Works without internet, and updates itself. The whole app is stored as one set of files:
//   - a start always uses one complete set, never a mix of old and new;
//   - a new set is downloaded beside the old one, and only used at the next start (or reload) once it is complete.
// The files are found by following the imports from index.html, so a new js file needs no change here.
const META = 'paper-pals-meta', SET = 'paper-pals-set-';
const EXTRA = ['manifest.webmanifest', 'icons/app-192.png', 'icons/app-512.png', 'icons/app-round-512.png'];
const url = (p) => new URL(p, self.registration.scope).href;

const readState = async () => (await (await (await caches.open(META)).match(url('state')))?.json()) ?? {};
const writeState = async (s) => (await caches.open(META)).put(url('state'), new Response(JSON.stringify(s)));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const tell = async (m) => { for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage(m); };

/** Downloads every file. Throws if one is missing, so a set is complete or it isn't there. */
async function download() {
  const files = new Map(); let date = 0, todo = [url('./'), ...EXTRA.map(url)];
  while (todo.length) {
    const got = await Promise.all(todo.map(async (u) => {
      const r = await fetch(u, { cache: 'no-cache' });
      if (!r.ok) throw new Error(`${r.status} ${u}`);
      date = Math.max(date, Date.parse(r.headers.get('last-modified')) || 0);
      return { u, type: r.headers.get('content-type') ?? '', body: await r.arrayBuffer() };
    }));
    todo = [];
    for (const f of got) {
      files.set(f.u, f);
      const page = f.u === url('./');
      if (!page && !f.u.endsWith('.js')) continue;
      const text = new TextDecoder().decode(f.body);
      for (const m of text.matchAll(page ? /<script[^>]*\ssrc="([^"]+)"/g : /\b(?:from|import)\s*['"](\.\/[\w./-]+\.js)['"]/g)) todo.push(new URL(m[1], f.u).href);
    }
    todo = [...new Set(todo)].filter((u) => !files.has(u));
  }
  const all = await new Blob([...files.keys()].sort().flatMap((u) => [u, files.get(u).body])).arrayBuffer();
  const id = [...new Uint8Array(await crypto.subtle.digest('SHA-256', all))].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
  return { id, date, files };
}
async function store({ id, files }) {
  const c = await caches.open(SET + id);
  for (const f of files.values()) await c.put(f.u, new Response(f.body, { headers: { 'content-type': f.type } }));
}
async function tidy() {
  const s = await readState(), keep = new Set([META, SET + s.current, SET + s.next]);
  for (const k of await caches.keys()) if (k.startsWith('paper-pals') && !keep.has(k)) await caches.delete(k);
}

/** Looks for a new version. Two downloads in a row must be the same, or the site is still being replaced. */
let checking = null;
const PAUSE = Number(new URL(self.location).searchParams.get('pause') ?? 8000);
const check = () => (checking ??= (async () => {
  await tell({ kind: 'checking' });
  try {
    let a = await download();
    const s = await readState();
    if (a.id !== s.current && a.id !== s.next) {
      for (let i = 0; ; i++) {
        if (i === 8) throw new Error('the site keeps changing');
        await wait(PAUSE);
        const b = await download(), same = b.id === a.id; a = b;
        if (same) break;
      }
      await store(a);
    }
    const now = await readState();
    if (a.id === now.current) await writeState({ current: now.current, date: now.date });
    else await writeState({ ...now, next: a.id, nextDate: a.date });
    await tidy();
  } catch { /* no internet, or not complete: try again later */ }
  checking = null;
  await report();
})());
const report = async () => { const s = await readState(); await tell({ kind: 'state', date: s.date, next: s.next ?? null, checking: !!checking }); };

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const s = await readState();
  if (!s.current) { const a = await download(); await store(a); await writeState({ current: a.id, date: a.date }); }
  await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil(tidy().then(() => self.clients.claim())));
self.addEventListener('message', (e) => e.waitUntil(e.data === 'check' ? check() : report()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    let s = await readState();
    const start = e.request.mode === 'navigate';
    if (start && s.next) { s = { current: s.next, date: s.nextDate }; await writeState(s); } // a start is the moment to change over
    const hit = s.current && await (await caches.open(SET + s.current)).match(start ? url('./') : e.request, { ignoreSearch: true });
    return hit || fetch(e.request);
  })());
});
