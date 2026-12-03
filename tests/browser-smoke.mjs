// Runs against the real built artifact in GitHub Actions, not mocked PDF modules.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright';
import {samplePDF,VERSION} from '../reliability-v0.1.12.js';
const root=resolve('dist'),prefix='/folio-notes/';
const types={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.wasm':'application/wasm'};
const server=createServer(async(req,res)=>{try{const path=new URL(req.url,'http://localhost').pathname;if(!path.startsWith(prefix)){res.writeHead(404).end();return}const f=resolve(root,decodeURIComponent(path.slice(prefix.length))||'index.html');if(!f.startsWith(root+'/')||!(await stat(f)).isFile())throw Error('not found');res.writeHead(200,{'Content-Type':types[extname(f)]||'application/octet-stream','Cache-Control':'no-cache'}).end(await readFile(f))}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({channel:'chrome',headless:true});
 const context=await browser.newContext({viewport:{width:1280,height:800},reducedMotion:'reduce',acceptDownloads:true});const page=await context.newPage();page.setDefaultTimeout(30000);
 await page.goto(`http://127.0.0.1:${server.address().port}${prefix}`);await page.locator('#new').waitFor();
 await page.locator('#pdfInput').setInputFiles({name:'PDF-smoke.pdf',mimeType:'application/pdf',buffer:Buffer.from(samplePDF())});
 const doc=page.locator('.tile[data-item-id]').filter({hasText:'PDF-smoke'});await doc.waitFor();await doc.click();await page.locator('#paper').waitFor({state:'visible'});assert.equal(await page.locator('#loadMessage').isHidden(),true);
 await page.locator('#pages').click();await page.locator('#pageList .page-link').first().waitFor();
 for(const width of [1280,800,768,600,390,320]){
  await page.setViewportSize({width,height:800});
  await page.waitForFunction(()=>{const chrome=document.querySelector('.editor-glass').getBoundingClientRect().bottom,first=document.querySelector('#pageList .page-link').getBoundingClientRect().top;return first>=chrome-.5});
  const layout=await page.evaluate(()=>{const bar=document.querySelector('.toolbar'),r=bar.getBoundingClientRect();return {height:r.height,overflow:[...bar.querySelectorAll('button,.custom-swatch')].filter(e=>{const b=e.getBoundingClientRect();return b.width&&(b.left<r.left-.5||b.right>r.right+.5||b.top<r.top-.5||b.bottom>r.bottom+.5)}).map(e=>e.id||e.title)}});
  assert.deepEqual(layout.overflow,[],JSON.stringify(layout));if(width>=768)assert.ok(layout.height<=46,JSON.stringify(layout));
 }
 await page.setViewportSize({width:1280,height:800});await page.locator('#closePages').click();
 await page.waitForTimeout(200);
 const surface=page.locator('#inkCanvas'),rect=await surface.boundingBox();
 const x=rect.x+rect.width*.25,y=rect.y+rect.height*.25;
 await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+20,y+20,{steps:8});await page.mouse.up();
 const sample=()=>page.evaluate(()=>{const c=document.querySelector('#inkCanvas');return {width:c.width,alpha:c.getContext('2d').getImageData(Math.round(c.width*.25),Math.round(c.height*.25),1,1).data[3]}});
 const initial=await sample();assert.ok(initial.alpha>0);
 for(let i=0;i<5;i++)await page.locator('#zoomIn').click();
 await page.waitForFunction(w=>document.querySelector('#inkCanvas').width>w*1.5,initial.width);
 const enlarged=await sample();assert.ok(enlarged.alpha>0);await page.locator('#zoomLabel').click();
 await page.waitForFunction(w=>document.querySelector('#inkCanvas').width===w,initial.width);assert.ok((await sample()).alpha>0);
 // Verify the new tools and that navigation flushes queued ink to IndexedDB.
 await page.locator('#inkOptions').click();await page.locator('#inkTip').selectOption('chisel');await page.locator('#inkType').selectOption('ballpoint');await page.locator('#smartShapes').check();await page.locator('#inkSettingsForm button[type=submit]').click();
 const draw=async(y)=>{const b=await surface.boundingBox();await page.mouse.move(b.x+b.width*.2,b.y+b.height*y);await page.mouse.down();await page.mouse.move(b.x+b.width*.75,b.y+b.height*y,{steps:20});await page.mouse.up()};
 await draw(.40);assert.equal(await page.locator('#saved').innerText(),'Saving…');
 await page.locator('[data-tool=pencil]').click();await page.locator('#inkOptions').click();await page.locator('#inkOpacity').evaluate(el=>{el.value='25';el.dispatchEvent(new Event('input',{bubbles:true}))});await page.locator('#inkSettingsForm button[type=submit]').click();await draw(.52);
 await page.locator('[data-tool=highlighter]').click();await page.locator('#inkOptions').click();await page.locator('#inkTip').selectOption('chisel');await page.locator('#inkSettingsForm button[type=submit]').click();await draw(.65);
 await page.locator('#back').click();await page.locator('#library').waitFor({state:'visible'});
 const saved=await page.evaluate(()=>new Promise((resolve,reject)=>{const o=indexedDB.open('folio-notes-v1',2);o.onsuccess=()=>{const r=o.result.transaction('items').objectStore('items').getAll();r.onsuccess=()=>{resolve(r.result.find(x=>x.name.includes('PDF-smoke')).pages[0].strokes);o.result.close()};r.onerror=reject};o.onerror=reject}));
 assert.equal(saved.at(-3).shape,'line');assert.equal(saved.at(-3).tip,'chisel');assert.equal(saved.at(-2).tool,'pencil');assert.equal(saved.at(-2).opacity,.25);assert.equal(saved.at(-1).tip,'chisel');await doc.click();await page.locator('#paper').waitFor({state:'visible'});
 await page.locator('#editorMenu').click();await page.getByRole('button',{name:'PDF diagnostics',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#pdfDiagnosticResult').textContent.includes('PDF export test:'));const diagnostics=await page.locator('#pdfDiagnosticResult').innerText();assert.match(diagnostics,/PDF render test: passed/);assert.match(diagnostics,/PDF export test: passed/);assert.match(diagnostics,new RegExp('App: '+VERSION.replaceAll('.','\\.')));await page.locator('#pdfDiagnosticClose').click();
 const download=page.waitForEvent('download');await page.locator('#export').click();const result=await download;assert.ok(result.suggestedFilename().endsWith('.pdf'));
 // Ensure installation completes and the PDF can reopen offline, from IndexedDB.
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:60000});await context.setOffline(true);await page.reload();await page.locator('.tile[data-item-id]').filter({hasText:'PDF-smoke'}).click();await page.locator('#paper').waitFor({state:'visible'});assert.equal(await page.locator('#loadMessage').isHidden(),true);await context.close();
 console.log('PASS: real PDF import, page render, responsive toolbar and sidebar clearance, zoom-aware ink, diagnostics, PDF export, and offline PDF reopen.');
}finally{await browser?.close();server.close()}
