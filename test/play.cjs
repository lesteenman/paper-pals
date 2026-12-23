// Plays every game to the end with synthetic touches, following the game's own hints.
// usage: node play.cjs outdir w h [monkey]   monkey = 25 s of random multi-touch first
const {chromium}=require('playwright');
const [,,out,w,h,monkey,only]=process.argv;require('fs').mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch();const load=async(p)=>{await p.goto('http://localhost:8123/index.html');await p.waitForFunction('globalThis.kids')};
let p0=await b.newPage();await load(p0);const q=await p0.evaluate(()=>kids.WORLDS.flatMap(w=>w.games.filter(g=>!g.endless).map(g=>g.id)));await p0.close();if(only)q.splice(0,q.length,...only.split(','));const n=q.length;let ok=0;
await Promise.all([0,1,2,3].map(async()=>{const p=await b.newPage({viewport:{width:+w,height:+h}});let id;p.on('pageerror',e=>console.log('ERR',id,e.stack.slice(0,500)));
while(q.length){id=q.shift();await load(p);const r=await p.evaluate(async({id,monkey})=>{monkey=monkey==='monkey';
 const {app,stage,WORLDS}=kids,cv=document.getElementById('stage');stage.paused=true;const H=1000,R=innerWidth/innerHeight,E=80,F=Math.round(H*Math.min(2.1,Math.max(1.33,R))),W=F-2*E;
 const s=Math.min(innerWidth/F,innerHeight/H),ox=(innerWidth-F*s)/2+E*s,oy=(innerHeight-H*s)/2;
 const ev=(t,x,y,i=1)=>cv.dispatchEvent(new PointerEvent('pointer'+t,{pointerId:i,pointerType:'pen',clientX:ox+x*s,clientY:oy+y*s,bubbles:true}));
 const g=WORLDS.flatMap(w=>w.games).find(g=>g.id===id);app.play(g);let t=0;const step=()=>{stage.frame(1/60);t++};
 for(let i=0;i<60;i++)step();
 if(monkey){const f={};for(let i=0;i<1500;i++){const k=2+(Math.random()*3|0);if(f[k]&&Math.random()<.04){ev('up',f[k].x,f[k].y,k);delete f[k]}else if(!f[k]){if(Math.random()<.1){f[k]={x:140+Math.random()*(W-140),y:140+Math.random()*860};ev('down',f[k].x,f[k].y,k)}}else{f[k].x+=(Math.random()-.5)*160;f[k].y+=(Math.random()-.5)*160;ev('move',f[k].x,f[k].y,k)}step();if(!stage.scene.g||stage.scene.locked)break}for(const k in f)ev('up',f[k].x,f[k].y,k)}
 t=0;let shot=null,off=[],last=false;
 while(t<60*60){const sc=stage.scene;if(!sc.g||(sc.things&&sc.pops!==undefined))break;
  if(!sc.over&&!sc.slide&&sc.round===sc.rounds-1)last=true;if(sc.locked||sc.over||sc.slide){if(!sc.over&&sc.round===sc.rounds-1)last=true;if(sc.over&&last&&!shot){for(let i=0;i<50;i++)step();shot=cv.toDataURL('image/jpeg',.8)}step();continue}
  const pts=sc.hint();if(!pts){step();continue}
  for(const q of pts)if(q.x<20||q.x>W-20||q.y<20||q.y>H-5)off.push([q.x|0,q.y|0]);
  ev('down',pts[0].x,pts[0].y);step();
  if(pts.length>1)for(let i=1;i<pts.length;i++){const a=pts[i-1],c=pts[i],n=Math.max(1,Math.ceil(Math.hypot(a.x-c.x,a.y-c.y)/16));for(let j=1;j<=n;j++){ev('move',a.x+(c.x-a.x)*j/n,a.y+(c.y-a.y)*j/n);step()}}
  for(let i=0;i<8;i++)step();const e=pts[pts.length-1];ev('up',e.x,e.y);for(let i=0;i<6;i++)step()}
 return{ok:!stage.scene.g||stage.scene.pops!==undefined,sec:t/60,round:stage.scene.round,shot,off:off.slice(0,3)}},{id,monkey});
 if(r.ok)ok++;console.log(r.ok?'ok  ':'STUCK',id,r.sec.toFixed(0)+'s',r.ok?'':'round '+r.round,r.off.length?'offscreen '+JSON.stringify(r.off):'');
 if(r.shot)require('fs').writeFileSync(`${out}/${id}.jpg`,Buffer.from(r.shot.split(',')[1],'base64'));}}));
console.log(`${ok}/${n} finished`);await b.close()})();
