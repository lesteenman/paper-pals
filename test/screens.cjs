// Screenshots of home, menus and every game. usage: node screens.cjs outdir [w h]
const {chromium}=require('playwright');
(async()=>{const [,,out,w=1280,h=800]=process.argv;require('fs').mkdirSync(out,{recursive:true});
const b=await chromium.launch();const errs=new Set();
const ids=await (async()=>{const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.stack));await p.goto('http://localhost:8123/index.html');await p.waitForFunction('globalThis.kids');const r=await p.evaluate(()=>kids.WORLDS.flatMap(w=>['menu:'+w.id,...w.games.map(g=>g.id)]));await p.close();return ['home',...r]})();
const q=ids.slice();await Promise.all([0,1,2,3].map(async()=>{const p=await b.newPage({viewport:{width:+w,height:+h}});p.on('pageerror',e=>{if(!errs.has(e.message)){errs.add(e.message);console.log('ERR',p.cur,e.stack.slice(0,400))}});
while(q.length){const id=p.cur=q.shift();await p.goto('http://localhost:8123/index.html');await p.waitForFunction('globalThis.kids');
await p.evaluate(id=>{const {app,stage,WORLDS}=kids;stage.paused=true;const L=+(new URLSearchParams(location.search).get('l')||0);
if(id.startsWith('menu:'))app.menu(WORLDS.find(w=>w.id===id.slice(5)));else if(id!=='home')app.play(WORLDS.flatMap(w=>w.games).find(g=>g.id===id));
for(let i=0;i<150;i++)stage.frame(1/60)},id);
await p.screenshot({path:`${out}/${id.replace(':','_')}.png`});}}));await b.close()})();
