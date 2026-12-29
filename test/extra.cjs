// Real touch input through the browser, offline start, and frame cost.
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:1280,height:800},hasTouch:true});const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.stack));
await p.goto('http://localhost:8123/index.html');await p.waitForFunction('globalThis.kids');
// real touches: open the craft world, then its first game
await p.waitForTimeout(600);const w=1600;const tap=(x,y)=>p.touchscreen.tap(x*.8,y*.8);
await tap(.9*(w-40)+20,600);await p.waitForTimeout(1700);console.log('scene after house tap:',await p.evaluate(()=>kids.stage.scene.w?.id));
await tap(w/2-2*Math.min(330,(w-40)/5),310);await p.waitForTimeout(1500);console.log('scene after game tap:',await p.evaluate(()=>kids.stage.scene.g?.id));
await p.goBack().catch(()=>{});await p.waitForTimeout(1300);console.log('after back:',await p.evaluate(()=>kids.stage.scene.w?.id));
// script cost per frame, without the display
const r=await p.evaluate(()=>{const {app,stage,WORLDS}=kids;stage.paused=true;const o=[];const m=n=>{for(let i=0;i<70;i++)stage.frame(1/60);const t=[];for(let i=0;i<60;i++){const a=performance.now();stage.frame(1/60);t.push(performance.now()-a)}t.sort((a,b)=>a-b);o.push([n,+t[30].toFixed(2),+t[57].toFixed(2)])};for(const g of WORLDS.flatMap(w=>w.games)){app.play(g);m(g.id)}app.home();m('home');return o.sort((a,b)=>b[1]-a[1]).slice(0,6)});console.log('slowest median/p95 ms',JSON.stringify(r));
// offline
await p.goto('http://localhost:8123/index.html');await p.evaluate(async()=>{await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready});await p.waitForTimeout(800);await c.setOffline(true);await p.reload();await p.waitForFunction('globalThis.kids',null,{timeout:5000}).then(()=>console.log('offline start ok'),()=>console.log('OFFLINE FAIL'));
await b.close()})();
