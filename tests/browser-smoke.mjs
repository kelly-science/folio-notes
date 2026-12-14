// Runs against the real built artifact in GitHub Actions, not mocked PDF modules.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright';
import {samplePDF,VERSION} from '../reliability-v0.1.33.js';
const root=resolve('dist'),prefix='/folio-notes/';
const types={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.wasm':'application/wasm'};
const server=createServer(async(req,res)=>{try{const path=new URL(req.url,'http://localhost').pathname;if(!path.startsWith(prefix)){res.writeHead(404).end();return}const f=resolve(root,decodeURIComponent(path.slice(prefix.length))||'index.html');if(!f.startsWith(root+'/')||!(await stat(f)).isFile())throw Error('not found');res.writeHead(200,{'Content-Type':types[extname(f)]||'application/octet-stream','Cache-Control':'no-cache'}).end(await readFile(f))}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({channel:'chrome',headless:true});
 const context=await browser.newContext({viewport:{width:1280,height:800},reducedMotion:'reduce',acceptDownloads:true});const page=await context.newPage();page.setDefaultTimeout(30000);
 await page.goto(`http://127.0.0.1:${server.address().port}${prefix}`);await page.locator('#new').waitFor();
 // Real Canvas2D checks for the textured brush, with no PDF dependency.
 const grainResult=await page.evaluate(async version=>{
  const {drawStyledInk,PENCIL_BRUSH}=await import('./ink-v0.1.16.js');
  const c=document.createElement('canvas');c.width=640;c.height=160;const x=c.getContext('2d');
  function render(pressure,opacity,brush=PENCIL_BRUSH,count=1,scale=4){x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);x.scale(scale,scale);const s={tool:'pencil',brush,color:'#1a72dd',width:12,opacity,pressure:true,points:[{x:10,y:20,p:pressure},{x:145,y:20,p:pressure}]};for(let i=0;i<count;i++)drawStyledInk(x,s);return x.getImageData(0,0,c.width,c.height).data}
  const center=(data,scale=4)=>{const a=[];for(let y=19*scale;y<21*scale;y++)for(let i=20*scale;i<140*scale;i++)a.push(data[(y*c.width+i)*4+3]);return a};
  const mean=a=>a.reduce((n,v)=>n+v,0)/a.length;
  const strong=render(.9,.8),again=render(.9,.8),light=render(.15,.8),low=render(.9,.3),layered=render(.9,.8,PENCIL_BRUSH,2),legacy=render(.9,.8,'legacy');
  return {levels:new Set(center(strong)).size,legacyLevels:new Set(center(legacy)).size,stable:strong.every((v,i)=>v===again[i]),pressure:mean(center(strong))>mean(center(light)),opacity:mean(center(strong))>mean(center(low)),layering:mean(center(layered))>mean(center(strong)),max:Math.max(...center(strong)),zoomLevels:new Set(center(render(.9,.8,PENCIL_BRUSH,1,2),2)).size};
 },VERSION);
 assert.ok(grainResult.levels>20&&grainResult.legacyLevels===1&&grainResult.stable&&grainResult.pressure&&grainResult.opacity&&grainResult.layering&&grainResult.max<=205&&grainResult.zoomLevels>10,JSON.stringify(grainResult));
 // Within a single stroke, pressure must change the actual pigment opacity, not just width.
 const pressureRamp=await page.evaluate(async()=>{const {drawStyledInk,PENCIL_BRUSH}=await import('./ink-v0.1.16.js');const c=document.createElement('canvas');c.width=640;c.height=160;const x=c.getContext('2d');x.scale(4,4);drawStyledInk(x,{tool:'pencil',brush:PENCIL_BRUSH,color:'#1a72dd',width:12,opacity:.8,pressure:true,points:[{x:10,y:20,p:.04},{x:145,y:20,p:1}]});const data=x.getImageData(0,0,640,160).data;const mean=(a,b)=>{let sum=0,n=0;for(let y=76;y<84;y++)for(let i=a*4;i<b*4;i++){sum+=data[(y*640+i)*4+3];n++}return sum/n};return {light:mean(20,40),dark:mean(115,135)}});assert.ok(pressureRamp.dark>pressureRamp.light*1.5,JSON.stringify(pressureRamp));
 // Actual Canvas2D comparison of incremental ink, live layer and a native-resolution viewport cache.
 const cacheResult=await page.evaluate(async()=>{
  const {CommittedInkCache,LiveInkLayer}=await import('./ink-cache-v0.1.14.js');
  const {drawStyledInk,PENCIL_BRUSH}=await import('./ink-v0.1.16.js');
  const make=()=>{const c=document.createElement('canvas');c.width=800;c.height=600;return c};
  const a=make(),b=make(),l=make(),projector=make();let calls=0;
  const draw=(c,s)=>{calls++;drawStyledInk(c,s)},all=(c,ss)=>ss.forEach(s=>draw(c,s));
  const pg={width:400,height:300,strokes:[]},cache=new CommittedInkCache(a,draw,all),live=new LiveInkLayer(l,draw),projection=new CommittedInkCache(projector,draw,all);
  cache.sync(pg,800,600);for(let j=0;j<100;j++){pg.strokes.push({tool:'pencil',brush:PENCIL_BRUSH,color:'#156add',width:5,opacity:.65,pressure:true,points:Array.from({length:50},(_,i)=>({x:20+i*3,y:10+j*2+Math.sin(i/3)*3,p:.5}))});cache.sync(pg,800,600)}
  const ctx=b.getContext('2d');ctx.scale(2,2);all(ctx,pg.strokes);const pixels=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  const pa=pixels(a),pb=pixels(b),equal=pa.every((v,i)=>v===pb[i]);
  const view={sx:4,sy:4,tx:-200,ty:-100};projection.sync(pg,800,600,view);calls=0;
  const pen={tool:'pen',tip:'round',ink:'fountain',color:'#111111',width:3,points:[{x:100,y:250,p:.5}]};
  for(let i=0;i<60;i++){pen.points.push({x:100+i,y:250,p:.5});cache.sync(pg,800,600);projection.sync(pg,800,600,view);live.paint(pg,pen,800,600)}
  const liveCalls=calls,pixel=(c,x,y)=>c.getContext('2d').getImageData(x,y,1,1).data[3],liveVisible=pixel(l,220,500)>0&&pixel(a,220,500)===0;
  pg.strokes.push(pen);cache.sync(pg,800,600);live.paint(pg,null,800,600);const committedVisible=pixel(a,220,500)>0&&pixel(l,220,500)===0;
  pg.strokes.pop();cache.sync(pg,800,600);const undo=pixel(a,220,500)===0;pg.strokes.push(pen);cache.sync(pg,800,600);const redo=pixel(a,220,500)>0;cache.sync(pg,1200,900);const zoom=pixel(a,330,750)>0;
  // Incremental active-pencil Path2D must match a normal vector rendering exactly.
  const p1=make(),p2=make(),s={...pg.strokes[0],id:1,before:[],points:[]};const x=p1.getContext('2d'),y=p2.getContext('2d');x.scale(2,2);y.scale(2,2);
  for(const pt of pg.strokes[0].points){s.points.push(pt);x.clearRect(0,0,400,300);drawStyledInk(x,s)}drawStyledInk(y,pg.strokes[0]);const r=pixels(p1),q=pixels(p2),pathEqual=r.every((v,i)=>v===q[i]);
  return {equal,liveVisible,committedVisible,undo,redo,zoom,liveCalls,pathEqual};
 });
 assert.ok(cacheResult.equal&&cacheResult.liveVisible&&cacheResult.committedVisible&&cacheResult.undo&&cacheResult.redo&&cacheResult.zoom&&cacheResult.liveCalls===60&&cacheResult.pathEqual,JSON.stringify(cacheResult));

 // Stress the production v2 renderer with real Canvas2D and a real module worker.
 const performanceV2=await page.evaluate(async()=>{
  const {FAST_PENCIL_BRUSH}=await import('./pencil-v0.1.21.js');
  const {drawStroke}=await import('./stroke-render-v0.1.21.js');
  const {IncrementalLiveInk}=await import('./live-ink-v0.1.21.js');
  const {ProgressiveInkCache}=await import('./progressive-ink-v0.1.21.js');
  const make=()=>{const c=document.createElement('canvas');c.width=1024;c.height=1024;return c};
  const a=make(),b=make(),l=make(),overlay=make(),all=(x,ss)=>ss.forEach(s=>drawStroke(x,s));
  const live=new IncrementalLiveInk(l,drawStroke),cache=new ProgressiveInkCache(a,drawStroke,all,{live,overlay});
  const pg={width:512,height:512,strokes:[]};cache.sync(pg,1024,1024);
  const s={tool:'pencil',brush:FAST_PENCIL_BRUSH,color:'#357cc0',width:12,opacity:.65,pressure:true,points:[]};
  for(let i=0;i<3000;i++){s.points.push({x:200+35*Math.sin(i*.071),y:200+25*Math.cos(i*.117),p:.62+.3*Math.sin(i*.053)});if(i%10===0)live.paint(pg,s,1024,1024)}live.paint(pg,s,1024,1024);
  const pix=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  const x=b.getContext('2d');x.scale(2,2);drawStroke(x,s);const lp=pix(l),bp=pix(b),liveEqual=lp.every((v,i)=>v===bp[i]);
  const samples=live.samples;pg.strokes.push({...s});cache.sync(pg,1024,1024);live.paint(pg,null,1024,1024);const ac=pix(a),commitEqual=ac.every((v,i)=>v===bp[i]);
  // Existing grain-v2 pages must still use their original renderer.
  const legacy=Array.from({length:35},(_,i)=>({tool:'pencil',brush:'grain-v2',width:12,color:'#357cc0',pressure:true,opacity:.65,points:Array.from({length:100},(_,j)=>({x:35+(i*37)%180+25*Math.sin(j*.071),y:35+(i*47)%180+18*Math.cos(j*.117),p:.62+.3*Math.sin(j*.053)}))}));
  pg.strokes=legacy;cache.sync(pg,1024,1024);await cache.idle();const worker=cache.stats.workerJobs, fallback=cache.stats.fallbackJobs;
  const pen={tool:'pen',color:'#111111',width:5,points:[{x:400,y:400}]};pg.strokes.push(pen);cache.sync(pg,1024,1024);const alpha=()=>a.getContext('2d').getImageData(800,800,1,1).data[3];const appended=alpha()>0;
  const tilesBefore=cache.stats.tiles;pg.strokes.pop();cache.sync(pg,1024,1024);await cache.idle();const erased=alpha()===0,dirtyTiles=cache.stats.tiles-tilesBefore;
  // New brush must retain pressure-dependent darkness and visible pigment grain.
  const c=make(),cx=c.getContext('2d');cx.scale(4,4);drawStroke(cx,{...s,points:[{x:10,y:20,p:.08},{x:240,y:20,p:1}]});const light=cx.getImageData(80,78,80,4).data,dark=cx.getImageData(800,78,80,4).data;const mean=d=>d.reduce((sum,v,i)=>sum+(i%4===3?v:0),0)/(d.length/4);const pressure=mean(dark)>mean(light)*1.5,grain=new Set(Array.from(dark).filter((_,i)=>i%4===3)).size>10;
  cache.release();live.release();return {liveEqual,commitEqual,samples,worker,fallback,appended,erased,dirtyTiles,pressure,grain};
 });
 assert.ok(performanceV2.liveEqual&&performanceV2.commitEqual&&performanceV2.samples===3000&&performanceV2.worker>0&&performanceV2.fallback===0&&performanceV2.appended&&performanceV2.erased&&performanceV2.dirtyTiles===1&&performanceV2.pressure&&performanceV2.grain,JSON.stringify(performanceV2));
 await page.locator('#pdfInput').setInputFiles({name:'PDF-smoke.pdf',mimeType:'application/pdf',buffer:Buffer.from(samplePDF())});
 const doc=page.locator('.tile[data-item-id]').filter({hasText:'PDF-smoke'});await doc.waitFor();assert.equal(await doc.locator('.favorite').count(),0);await doc.locator('.item-menu').click();await page.getByRole('button',{name:'Add to favorites',exact:true}).click();await doc.locator('.favorite.on').waitFor();await doc.locator('.favorite.on').click();await doc.locator('.favorite').waitFor({state:'detached'});await doc.click();await page.locator('#paper').waitFor({state:'visible'});assert.equal(await page.locator('#loadMessage').isHidden(),true);
 await page.locator('#pages').click();await page.locator('#pageList .page-link').first().waitFor();
 for(const width of [1280,800,768,600,390,320]){
  await page.setViewportSize({width,height:800});
  // Resizing can wrap the toolbar. Wait for the editor's measurement and fit
  // update before comparing geometry across navigator toggles.
  await page.waitForFunction(()=>{
   const e=document.querySelector('#editor'),g=e.querySelector('.editor-glass');
   return parseFloat(e.style.getPropertyValue('--chrome-height'))===Math.ceil(g.getBoundingClientRect().height);
  });
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await page.waitForFunction(()=>{const chrome=document.querySelector('.editor-glass').getBoundingClientRect().bottom,first=document.querySelector('#pageList .page-link').getBoundingClientRect().top;return first>=chrome-.5});
  const layout=await page.evaluate(()=>{const bar=document.querySelector('.toolbar'),r=bar.getBoundingClientRect();return {height:r.height,overflow:[...bar.querySelectorAll('button,.custom-swatch')].filter(e=>{const b=e.getBoundingClientRect();return b.width&&(b.left<r.left-.5||b.right>r.right+.5||b.top<r.top-.5||b.bottom>r.bottom+.5)}).map(e=>e.id||e.title)}});
  assert.deepEqual(layout.overflow,[],JSON.stringify(layout));if(width>=768)assert.ok(layout.height<=46,JSON.stringify(layout));
  const geometry=()=>page.evaluate(()=>{const v=document.querySelector('#viewport'),p=document.querySelector('#paper'),s=document.querySelector('#pageSidebar'),n=document.querySelector('.page-navigation'),rect=e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]};return {viewport:rect(v),paper:rect(p),scroll:[v.scrollLeft,v.scrollTop],pane:rect(s),controls:rect(n),portrait:matchMedia('(orientation: portrait)').matches}});
  const opened=await geometry();
  assert.deepEqual(opened.viewport,[0,0,width,800],'workspace must cover the full editor, even when toolbar wraps');
  assert.ok(opened.pane[0]>=opened.viewport[0]&&opened.pane[1]>=opened.viewport[1]);
  assert.ok(opened.pane[0]+opened.pane[2]<=opened.viewport[0]+opened.viewport[2]+1);
  assert.ok(opened.pane[1]+opened.pane[3]<=opened.controls[1]+1);
  const compact=await page.evaluate(()=>{const s=document.querySelector('#pageScroll'),a=document.querySelector('#addPageSide'),p=document.querySelector('#pageSidebar');return {visible:!a.hidden&&a.getBoundingClientRect().width>0,overflowX:s.scrollWidth-s.clientWidth,overflowY:s.scrollHeight-s.clientHeight,touch:getComputedStyle(s).touchAction,edge:p.getBoundingClientRect().left}});
  assert.ok(compact.visible,'PDF add-page tile is visible');assert.ok(compact.edge>=9);
  if(opened.portrait){
   assert.equal(compact.touch,'pan-x');assert.ok(compact.overflowY<=1,JSON.stringify({width,...compact}));assert.ok(opened.pane[2]<width-19,'one-page portrait pane must shrink to content');
   // Hidden edit slots must collapse completely rather than overflowing a zero-height grid row.
   const slots=()=>page.evaluate(()=>({heights:[...document.querySelectorAll('#pageList .page-action-slot')].map(e=>e.getBoundingClientRect().height),overflow:document.querySelector('#pageScroll').scrollHeight-document.querySelector('#pageScroll').clientHeight}));
   assert.ok((await slots()).heights.every(h=>h<=.5));
   await page.locator('#editPages').click();await page.waitForFunction(()=>[...document.querySelectorAll('#pageList .page-action-slot')].every(e=>e.getBoundingClientRect().height>=34));
   const expanded=await slots();assert.ok(expanded.overflow<=1,JSON.stringify({width,...expanded}));
   await page.locator('#editPages').click();await page.waitForFunction(()=>[...document.querySelectorAll('#pageList .page-action-slot')].every(e=>e.getBoundingClientRect().height<=.5));
   assert.ok((await slots()).overflow<=1);const collapsed=await geometry();for(const k of ['viewport','paper','scroll','controls'])assert.deepEqual(collapsed[k],opened[k],`edit toggle ${k}`);
  }else{assert.equal(compact.touch,'pan-y');assert.ok(compact.overflowX<=1);assert.ok(opened.pane[3]<800-300,'one-page landscape pane must shrink to content')}
  await page.locator('#closePages').click();await page.locator('#pageSidebar').waitFor({state:'hidden'});
  const closed=await geometry();for(const k of ['viewport','paper','scroll','controls'])assert.deepEqual(closed[k],opened[k],k);
  await page.locator('#pages').click();await page.locator('#pageSidebar').waitFor({state:'visible'});
  const reopened=await geometry();for(const k of ['viewport','paper','scroll','controls'])assert.deepEqual(reopened[k],opened[k],`reopen ${k}`);
  assert.equal(await page.locator('#pages').getAttribute('aria-expanded'),'true');
  const guards=await page.evaluate(()=>{const t=document.querySelector('.tab-strip'),v=document.querySelector('#viewport'),input=document.querySelector('#search');return {selection:getComputedStyle(t).userSelect,canvas:getComputedStyle(v).touchAction,selectBlocked:!t.dispatchEvent(new Event('selectstart',{bubbles:true,cancelable:true})),inputAllowed:input.dispatchEvent(new Event('selectstart',{bubbles:true,cancelable:true})),gestureBlocked:!t.dispatchEvent(new Event('gesturestart',{bubbles:true,cancelable:true})),pinchBlocked:!t.dispatchEvent(new WheelEvent('wheel',{ctrlKey:true,bubbles:true,cancelable:true}))}});
  assert.deepEqual(guards,{selection:'none',canvas:'none',selectBlocked:true,inputAllowed:true,gestureBlocked:true,pinchBlocked:true});
 }
 await page.setViewportSize({width:1280,height:800});await page.locator('#closePages').click();
 // The new right-side panel overlays the full viewport and navigates between mounted screens.
 for(const width of [1280,390]){
  await page.setViewportSize({width,height:800});
  await page.waitForFunction(()=>{const e=document.querySelector('#editor');return parseFloat(e.style.getPropertyValue('--chrome-height'))===Math.ceil(e.querySelector('.editor-glass').getBoundingClientRect().height)});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const geometry=()=>page.evaluate(()=>['viewport','paper'].map(id=>{const e=document.getElementById(id),r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height,e.scrollLeft,e.scrollTop]}));
  const before=await geometry();
  await page.locator('[data-tool=pen]').click();await page.locator('#inkSettings.is-open').waitFor();
  assert.deepEqual(await geometry(),before,'tool overlay must not change document geometry');
  assert.ok(await page.locator('#toolHeroArt img').isVisible());
  await page.locator('#toolColorLink').click();await page.locator('#expandedPalette[aria-hidden=false]').waitFor();
  await page.locator('#panelBack').click();await page.locator('#panelToolView[aria-hidden=false]').waitFor();
  await page.locator('[data-tool=pen]').click();await page.locator('#inkSettings').waitFor({state:'hidden'});
  assert.deepEqual(await geometry(),before,'closing tool panel must preserve geometry');
  await page.locator('[data-tool=eraser]').click();await page.locator('[data-tool=eraser]').click();
  await page.waitForFunction(()=>{const c=document.querySelector('#inkSample');return c.dataset.preview==='eraser'&&c.clientHeight>64&&Math.abs(c.width/c.height-c.clientWidth/c.clientHeight)<.02});
  await page.locator('[data-tool=text]').click();
  await page.waitForFunction(()=>{const c=document.querySelector('#inkSample');return c.dataset.preview==='text'&&c.clientHeight>64&&Math.abs(c.width/c.height-c.clientWidth/c.clientHeight)<.02});
  await page.locator('#closeToolPanel').click();await page.locator('#inkSettings').waitFor({state:'hidden'});await page.locator('[data-tool=pen]').click();
 }
 await page.setViewportSize({width:1280,height:800});
 // Verify the approved expandable view dock at narrow and wide viewports.
 for(const width of [320,390,768,1280]){
  await page.setViewportSize({width,height:800});
  await page.waitForFunction(()=>{const e=document.querySelector('#editor');return parseFloat(e.style.getPropertyValue('--chrome-height'))===Math.ceil(e.querySelector('.editor-glass').getBoundingClientRect().height)});
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const geometry=()=>page.evaluate(()=>['viewport','paper'].map(id=>{const e=document.getElementById(id),r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height,e.scrollLeft,e.scrollTop]}));
  const before=await geometry();
  await page.locator('#expandViewDock').click();await page.waitForTimeout(380);
  assert.equal(await page.locator('#expandViewDock').getAttribute('aria-expanded'),'true');
  const box=await page.locator('#viewDock').boundingBox();assert.ok(box.x>=0&&box.x+box.width<=width+1,JSON.stringify(box));
  assert.deepEqual(await geometry(),before,'dock expansion must not resize document');
  const pen=page.locator('#touchMode'),prior=await pen.getAttribute('aria-checked');await pen.click();assert.notEqual(await pen.getAttribute('aria-checked'),prior);await pen.click();assert.equal(await pen.getAttribute('aria-checked'),prior);
  await page.locator('[data-tool=hand]').click();assert.equal(await page.locator('[data-tool=hand]').getAttribute('aria-pressed'),'true');await page.locator('[data-tool=pen]').click();
  await page.locator('#expandViewDock').click();await page.waitForTimeout(380);assert.equal(await page.locator('#dockViewControls').getAttribute('aria-hidden'),'true');assert.deepEqual(await geometry(),before,'dock collapse must preserve document');
 }
 await page.locator('#expandViewDock').click();await page.waitForTimeout(380);
 // Immediate glass labels, including dynamic fullscreen text and pointer dismissal.
 const hoverLabel=page.locator('#toolHoverLabel');
 await page.locator('[data-tool="pen"]').hover();await hoverLabel.waitFor({state:'visible'});assert.equal(await hoverLabel.textContent(),'Pen');
 assert.equal(await page.locator('[data-tool="pen"]').getAttribute('title'),null);
 await page.locator('[data-tool="pencil"]').hover();assert.equal(await hoverLabel.textContent(),'Colored pencil');
 await page.mouse.move(640,400);await hoverLabel.waitFor({state:'hidden'});
 await page.locator('#fullscreen').hover();assert.equal(await hoverLabel.textContent(),'Enter fullscreen');
 await page.keyboard.press('Escape');await hoverLabel.waitFor({state:'hidden'});
 // Native fullscreen uses the main document, preserves zoom, and follows browser-driven exits.
 const full=page.locator('#fullscreen');const zoomBefore=await page.locator('#zoomLabel').innerText();
 await full.click();await page.waitForFunction(()=>document.fullscreenElement===document.documentElement&&document.querySelector('#fullscreen').getAttribute('aria-pressed')==='true');
 assert.equal(await full.getAttribute('data-icon'),'minimize');assert.equal(await page.locator('#zoomLabel').innerText(),zoomBefore);
 await full.click();await page.waitForFunction(()=>!document.fullscreenElement&&document.querySelector('#fullscreen').getAttribute('aria-pressed')==='false');
 await full.click();await page.waitForFunction(()=>!!document.fullscreenElement);await page.evaluate(()=>document.exitFullscreen());
 await page.waitForFunction(()=>!document.fullscreenElement&&document.querySelector('#fullscreen').getAttribute('aria-label')==='Enter fullscreen');
 assert.equal(await page.locator('#zoomLabel').innerText(),zoomBefore);
 await page.setViewportSize({width:1280,height:800});
 await page.waitForTimeout(200);
 const surface=page.locator('#inkCanvas'),rect=await surface.boundingBox();
 const x=rect.x+rect.width*.25,y=rect.y+rect.height*.25;
 await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+20,y+20,{steps:8});
 await page.waitForFunction(()=>{const c=document.getElementById('liveInkCanvas');return c.width>1&&c.getContext('2d').getImageData(Math.round(c.width*.25),Math.round(c.height*.25),1,1).data[3]>0});
 await page.mouse.up();
 const sample=()=>page.evaluate(()=>{const c=document.querySelector('#inkCanvas');return {width:c.width,alpha:c.getContext('2d').getImageData(Math.round(c.width*.25),Math.round(c.height*.25),1,1).data[3]}});
 const initial=await sample();assert.ok(initial.alpha>0);
 for(let i=0;i<5;i++)await page.locator('#zoomIn').click();
 await page.waitForFunction(w=>document.querySelector('#inkCanvas').width>w*1.5,initial.width);
 const enlarged=await sample();assert.ok(enlarged.alpha>0);await page.locator('#zoomLabel').click();
 await page.waitForFunction(w=>document.querySelector('#inkCanvas').width===w,initial.width);assert.ok((await sample()).alpha>0);
 // Verify the new tools and that navigation flushes queued ink to IndexedDB.
 await page.locator('[data-tool=pen]').click();await page.locator('#inkTip').selectOption('chisel');await page.locator('#inkType').selectOption('ballpoint');await page.locator('#smartShapes').check();await page.locator('#closeToolPanel').click();await page.waitForFunction(()=>!document.querySelector('#inkSettings').classList.contains('is-open'));
 const draw=async(y)=>{const b=await surface.boundingBox();await page.mouse.move(b.x+b.width*.2,b.y+b.height*y);await page.mouse.down();await page.mouse.move(b.x+b.width*.75,b.y+b.height*y,{steps:20});await page.mouse.up()};
 await draw(.40);assert.equal(await page.locator('#saved').innerText(),'Saving…');
 await page.locator('[data-tool=pencil]').click();await page.locator('[data-tool=pencil]').click();await page.locator('#inkOpacity').evaluate(el=>{el.value='25';el.dispatchEvent(new Event('input',{bubbles:true}))});await page.locator('#closeToolPanel').click();await page.waitForFunction(()=>!document.querySelector('#inkSettings').classList.contains('is-open'));await draw(.52);
 await page.locator('[data-tool=highlighter]').click();await page.locator('[data-tool=highlighter]').click();await page.locator('#inkTip').selectOption('chisel');await page.locator('#closeToolPanel').click();await page.waitForFunction(()=>!document.querySelector('#inkSettings').classList.contains('is-open'));await draw(.65);
 await page.locator('#back').click();await page.locator('#library').waitFor({state:'visible'});
 const saved=await page.evaluate(()=>new Promise((resolve,reject)=>{const o=indexedDB.open('folio-notes-v1',2);o.onsuccess=()=>{const r=o.result.transaction('items').objectStore('items').getAll();r.onsuccess=()=>{resolve(r.result.find(x=>x.name.includes('PDF-smoke')).pages[0].strokes);o.result.close()};r.onerror=reject};o.onerror=reject}));
 assert.equal(saved.at(-3).shape,'line');assert.equal(saved.at(-3).tip,'chisel');assert.equal(saved.at(-2).tool,'pencil');assert.equal(saved.at(-2).opacity,.25);assert.equal(saved.at(-2).brush,'grain-v3');assert.equal(saved.at(-1).tip,'chisel');await doc.click();await page.locator('#paper').waitFor({state:'visible'});
 // Eraser settings use page-space diameter and a UI-only circular footprint.
 await page.locator('[data-tool=eraser]').click();await page.locator('[data-tool=eraser]').click();await page.locator('#inkWidth').evaluate(el=>{el.value='40';el.dispatchEvent(new Event('input',{bubbles:true}))});await page.locator('#closeToolPanel').click();await page.waitForFunction(()=>!document.querySelector('#inkSettings').classList.contains('is-open'));
 const er=await surface.boundingBox();await page.mouse.move(er.x+er.width*.25,er.y+er.height*.25);await page.locator('#eraserCursor').waitFor({state:'visible'});const footprint=await page.locator('#eraserCursor').boundingBox();assert.ok(Math.abs(footprint.width-er.width*.4)<1&&Math.abs(footprint.height-er.height*.4)<1);assert.ok(Math.abs(footprint.x+footprint.width/2-(er.x+er.width*.25))<1);
 assert.ok((await sample()).alpha>0);await page.mouse.down();await page.mouse.up();assert.equal((await sample()).alpha,0);await page.locator('#undo').click();assert.ok((await sample()).alpha>0);
 await page.locator('[data-tool=pen]').click();assert.ok(await page.locator('#eraserCursor').isHidden());
 // Sampling the visible page must not create another stroke and must leave pen selected.
 await page.locator('#customColorButton').click();await page.getByRole('button',{name:'Add custom color',exact:true}).click();await page.getByRole('button',{name:'Pick color from page',exact:true}).click();await page.locator('#colorPickHint').waitFor({state:'visible'});
 const pick=await surface.boundingBox(),px=pick.x+pick.width*.85,py=pick.y+pick.height*.85;
 const expectedColor=await page.evaluate(async()=>{const {samplePageColor}=await import('./eyedropper-v0.1.20.js');return samplePageColor(document.querySelector('#backgroundCanvas'),document.querySelector('#inkCanvas'),.85,.85)});
 await page.mouse.click(px,py);await page.locator('#colorPickHint').waitFor({state:'hidden'});assert.equal((await page.locator('#colorHex').inputValue()).toLowerCase(),expectedColor);await page.locator('#addPaletteColor').click();assert.equal(await page.evaluate(()=>localStorage.getItem('folio.customColor')),expectedColor);await page.locator('#closeToolPanel').click();

 await page.locator('#editorMenu').click();await page.getByRole('button',{name:'PDF diagnostics',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#pdfDiagnosticResult').textContent.includes('PDF export test:'));const diagnostics=await page.locator('#pdfDiagnosticResult').innerText();assert.match(diagnostics,/PDF render test: passed/);assert.match(diagnostics,/PDF export test: passed/);assert.match(diagnostics,new RegExp('App: '+VERSION.replaceAll('.','\\.')));await page.locator('#pdfDiagnosticClose').click();
 const download=page.waitForEvent('download');await page.locator('#export').click();const result=await download;assert.ok(result.suggestedFilename().endsWith('.pdf'));
 // Verify an actual automatic PDF copy through the same production renderer,
 // using OPFS as a real FileSystemDirectoryHandle without a native picker.
 const portable=await page.evaluate(async version=>{
  const {makeDocumentPDF}=await import(`./app-v${version}.js`);
  const {writeLibrary,findLibraries,readLibrary}=await import('./storage-backup-v0.1.33.js');
  const {PDFDocument}=await import('./vendor/pdfjs-4.10.38-pdflib-1.17.1/pdf-lib.mjs');
  const records=await new Promise((resolve,reject)=>{const q=indexedDB.open('folio-notes-v1',2);q.onsuccess=()=>{const t=q.result.transaction('items').objectStore('items').getAll();t.onsuccess=()=>{resolve(t.result);q.result.close()};t.onerror=reject};q.onerror=reject});
  const root=await navigator.storage.getDirectory(),id='Library-'+crypto.randomUUID();
  const record=records.find(r=>r.name.includes('PDF-smoke'));const note={id:crypto.randomUUID(),type:'note',name:'Notebook smoke',pages:[{width:100,height:100,paper:'grid',strokes:record.pages[0].strokes}]};
  const manifest=await writeLibrary(root,id,[record,note],r=>makeDocumentPDF(r));
  const library=(await findLibraries(root)).find(x=>x.name===id),dir=await library.getDirectoryHandle('PDFs');const counts=[];
  for await(const [name,h] of dir.entries()){const file=await h.getFile();const pdf=await PDFDocument.load(await file.arrayBuffer());counts.push(pdf.getPageCount());}
  return {counts,recovered:(await readLibrary(library,manifest)).length};
 },VERSION);assert.deepEqual(portable.counts,[1,1]);assert.equal(portable.recovered,2);
 const workerRecovery=await page.evaluate(async()=>{
   const {performDiskBackup}=await import('./backup-client-v0.1.33.js');const {findLibraries,readLibrary}=await import('./storage-backup-v0.1.33.js');
   const root=await navigator.storage.getDirectory(),id='Library-'+crypto.randomUUID();let renderCalls=0,progress=0;
   const result=await performDiskBackup(root,id,{portable:false,render:()=>{renderCalls++;throw Error('PDF not allowed during editing')},onRecovery:()=>progress++,allowMainThread:()=>false});
   const library=(await findLibraries(root)).find(x=>x.name===id);return {portable:result.portable,renderCalls,progress,count:(await readLibrary(library,result.manifest)).length};
 });assert.deepEqual(workerRecovery,{portable:false,renderCalls:0,progress:1,count:1});

 // A PDF can append a blank note page without replacing its original bytes.
 await page.locator('#pages').click();await page.locator('#addPageSide').waitFor({state:'visible'});
 const paneBefore=await page.locator('#pageSidebar').boundingBox();
 await page.locator('#addPageSide').click();await page.waitForFunction(()=>document.querySelector('#pageIndicator').textContent==='2 / 2'&&document.querySelector('#loadMessage').hidden&&!document.querySelector('#paper').hidden);
 await page.waitForFunction(h=>document.querySelector('#pageSidebar').getBoundingClientRect().height>h,paneBefore.height);
 await page.locator('#closePages').click();await page.locator('#back').click();await page.locator('#library').waitFor({state:'visible'});
 const appended=await page.evaluate(async version=>{
   const {makeDocumentPDF}=await import(`./app-v${version}.js`),{PDFDocument}=await import('./vendor/pdfjs-4.10.38-pdflib-1.17.1/pdf-lib.mjs');
   const record=await new Promise((resolve,reject)=>{const q=indexedDB.open('folio-notes-v1',2);q.onsuccess=()=>{const t=q.result.transaction('items').objectStore('items').getAll();t.onsuccess=()=>{resolve(t.result.find(r=>r.name.includes('PDF-smoke')));q.result.close()};t.onerror=reject};q.onerror=reject});
   const original=await PDFDocument.load(await record.pdf.arrayBuffer());const annotated=await PDFDocument.load(await (await makeDocumentPDF(record)).arrayBuffer());
   const blank={...record,pages:record.pages.map(p=>({...p,strokes:[]}))};const vector=await PDFDocument.load(await (await makeDocumentPDF(blank)).arrayBuffer());
   return {original:original.getPageCount(),exported:annotated.getPageCount(),blankExport:vector.getPageCount(),appended:record.pages[1].appended,paper:record.pages[1].paper};
 },VERSION);assert.deepEqual(appended,{original:1,exported:2,blankExport:2,appended:true,paper:'blank'});
 // Exercise reorder/delete with real imported PDF source pages of different dimensions.
 const orderPDF=await page.evaluate(async()=>{const {PDFDocument}=await import('./vendor/pdfjs-4.10.38-pdflib-1.17.1/pdf-lib.mjs');const d=await PDFDocument.create();d.addPage([200,300]);d.addPage([300,200]);d.addPage([250,350]);return Array.from(await d.save())});
 await page.locator('#pdfInput').setInputFiles({name:'Page-order-smoke.pdf',mimeType:'application/pdf',buffer:Buffer.from(orderPDF)});
 const orderDoc=page.locator('.tile[data-item-id]').filter({hasText:'Page-order-smoke'});await orderDoc.waitFor();await orderDoc.click();await page.locator('#paper').waitFor({state:'visible'});
 if(await page.locator('#pages').getAttribute('aria-expanded')!=='true')await page.locator('#pages').click();await page.locator('#editPages').click();
 await page.locator('.page-grabber').first().focus();await page.keyboard.press('ArrowDown');
 await page.waitForFunction(()=>document.querySelector('#pageIndicator').textContent==='2 / 3');
 await page.locator('.delete-page').last().click();await page.locator('#dialogOK').click();await page.waitForFunction(()=>document.querySelector('#pageIndicator').textContent==='2 / 2');
 await page.locator('#editPages').click();await page.locator('#closePages').click();
 await page.locator('#editorMenu').click();await page.locator('#menu').waitFor({state:'visible'});await page.locator('#inkCanvas').click({position:{x:30,y:30}});await page.locator('#menu').waitFor({state:'hidden'});
 await page.locator('#back').click();await page.locator('#library').waitFor({state:'visible'});
 const order=await page.evaluate(async version=>{const {makeDocumentPDF}=await import(`./app-v${version}.js`),{PDFDocument}=await import('./vendor/pdfjs-4.10.38-pdflib-1.17.1/pdf-lib.mjs');const r=await new Promise((resolve,reject)=>{const q=indexedDB.open('folio-notes-v1',2);q.onsuccess=()=>{const t=q.result.transaction('items').objectStore('items').getAll();t.onsuccess=()=>{resolve(t.result.find(r=>r.name==='Page-order-smoke'));q.result.close()};t.onerror=reject};q.onerror=reject});const original=await PDFDocument.load(await r.pdf.arrayBuffer());const exported=await PDFDocument.load(await (await makeDocumentPDF(r)).arrayBuffer());return {sources:r.pages.map(p=>p.sourcePage),original:original.getPageCount(),sizes:exported.getPages().map(p=>[p.getWidth(),p.getHeight()]),strokes:r.pages.map(p=>p.strokes.length)}},VERSION);
 assert.deepEqual(order,{sources:[2,1],original:3,sizes:[[300,200],[200,300]],strokes:[0,0]});
 // Ensure installation completes and the PDF can reopen offline, from IndexedDB.
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:60000});await context.setOffline(true);await page.reload();await page.locator('.tile[data-item-id]').filter({hasText:'PDF-smoke'}).click();await page.locator('#paper').waitFor({state:'visible'});assert.equal(await page.locator('#loadMessage').isHidden(),true);await context.close();
 console.log('PASS: real PDF import, page render, responsive toolbar and sidebar clearance, zoom-aware ink, diagnostics, PDF export, and offline PDF reopen.');
}finally{await browser?.close();server.close()}
