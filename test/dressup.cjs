// Every piece of clothing on everyone, off again, and what can't be worn together; and putting beads on and off a string.
// usage: node dressup.cjs
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1024, height: 768 } }), errs = [];
  p.on('pageerror', (e) => errs.push(e.stack)); p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); });
  await p.goto('http://localhost:8123/index.html'); await p.waitForFunction('globalThis.kids');
  const r = await p.evaluate(async () => {
    const { app, stage, WORLDS } = kids, { GARMENTS, RAILS } = await import('./js/clothes.js'), out = {}; stage.paused = true;
    const run = (n) => { for (let i = 0; i < n; i++) if (stage.wipe || i === n - 1) stage.frame(1 / 60); else stage.scene._update(1 / 60); }, sc = () => stage.scene;
    const open = (id, who) => { while (stage.wipe) run(1); app.play(WORLDS.flatMap((w) => w.games).find((g) => g.id === id), 0, 0, who); run(100); return sc(); };
    const at = ({ x, y }, id = 1) => ({ id, x, y }), tap = (o) => { sc()._down(at(o)); run(2); sc()._up(at(o)); run(60); };
    const drag = (a, z) => { sc()._down(at(a)); for (let i = 1; i <= 12; i++) { sc()._move(at({ x: a.x + (z.x - a.x) * i / 12, y: a.y + (z.y - a.y) * i / 12 })); run(1); } sc()._up(at(z)); run(45); };
    out.everyoneWearsEverything = true; out.andTakesItOff = true;
    for (const who of ['big', 'little', 'mum', 'dad']) {
      const s = open('wardrobe', who);
      for (const t of s.tabs) { tap(t); for (const [i, id] of RAILS[t.id].entries()) { const o = s.cells[i], slot = GARMENTS[id].slot; if (i % 2) tap(o); else drag(o, { x: s.kid.x, y: 500 }); if (s.worn[slot] !== id) out.everyoneWearsEverything = `${who} ${id}`; if (i % 3 === 0) { tap(o); if (s.worn[slot]) out.andTakesItOff = `${who} ${id}`; } } }
      if (who !== 'dad') continue;
      tap(s.tabs[1]); tap(s.cells[0]); tap(s.tabs[2]); tap(s.cells[0]); out.skirtReplacesDress = !s.worn.body && s.worn.legs === 'legs.tutu';
      tap(s.cells[4]); tap(s.tabs[1]); tap(s.cells[0]); out.trousersUnderDress = s.worn.legs === 'legs.jeans' && s.worn.body === 'body.gown';
      const n = JSON.stringify(s.worn); drag(s.cells[3], { x: s.panel.x + 20, y: 880 }); out.droppedElsewhereGoesBack = JSON.stringify(s.worn) === n && !s.air.length;
      tap(s.ok); run(200); out.party = s.over;
    }
    let s = open('necklace', 'mum'); tap(s.boxes[4]); out.tapGoesFirst = s.slots[0].bead === 4;
    drag(s.boxes[2], s.slots[6]); out.dragGoesThere = s.slots[6].bead === 2;
    tap(s.slots[0]); out.tapTakesOff = s.slots[0].bead === null && !s.loose.length;
    drag(s.slots[6], s.slots[3]); out.movesAlong = s.slots[3].bead === 2 && s.slots[6].bead === null;
    for (let i = 0; i < 12; i++) tap(s.boxes[i % 10]); out.full = s.full && !s.over; tap(s.boxes[0]); out.noTenthBead = !s.loose.length;
    drag(s.slots[8], s.boxes[0]); out.canStillChange = s.slots[8].bead === null; tap(s.boxes[9]); tap(s.ok); run(120); out.worn = s.over && !!s.kid.clothes;
    s = open('pattern'); const hole = s.slots.find((o) => o.bead === null), wrong = s.boxes.find((o) => o.id !== s.want[hole.i]); drag(wrong, hole); out.wrongBeadGoesBack = hole.bead === null && !s.loose.length;
    s = open('costume'); const other = s.items.find((o) => !s.set.includes(o.id)); drag(other, s.kid.at('belly')); out.wrongPieceGoesBack = !other.on && !s.air.length;
    return out;
  });
  console.log(r); if (errs.length) console.log(errs.slice(0, 4));
  await b.close(); process.exit(errs.length || Object.values(r).some((v) => v !== true) ? 1 : 0);
})();
