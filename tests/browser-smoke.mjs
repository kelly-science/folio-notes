// Runs against the real built artifact in GitHub Actions, not mocked PDF modules.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright';
import {samplePDF,VERSION} from '../reliability-v0.1.10.js';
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
 for(const width of [1280,800,390]){await page.setViewportSize({width,height:800});const bounds=await page.evaluate(()=>({chrome:document.querySelector('.editor-glass').getBoundingClientRect().bottom,first:document.querySelector('#pageList .page-link').getBoundingClientRect().top}));assert.ok(bounds.first>=bounds.chrome,JSON.stringify(bounds))}
 await page.setViewportSize({width:1280,height:800});await page.locator('#editorMenu').click();await page.getByRole('button',{name:'PDF diagnostics',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#pdfDiagnosticResult').textContent.includes('PDF export test:'));const diagnostics=await page.locator('#pdfDiagnosticResult').innerText();assert.match(diagnostics,/PDF render test: passed/);assert.match(diagnostics,/PDF export test: passed/);assert.match(diagnostics,new RegExp('App: '+VERSION.replaceAll('.','\\.')));await page.locator('#pdfDiagnosticClose').click();
 const download=page.waitForEvent('download');await page.locator('#export').click();const result=await download;assert.ok(result.suggestedFilename().endsWith('.pdf'));
 // Ensure installation completes and the PDF can reopen offline, from IndexedDB.
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:60000});await context.setOffline(true);await page.reload();await page.locator('.tile[data-item-id]').filter({hasText:'PDF-smoke'}).click();await page.locator('#paper').waitFor({state:'visible'});assert.equal(await page.locator('#loadMessage').isHidden(),true);await context.close();
 console.log('PASS: real PDF import, page render, sidebar clearance, diagnostics, PDF export, and offline PDF reopen.');
}finally{await browser?.close();server.close()}
