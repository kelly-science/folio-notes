import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {VERSION,PDF_VERSION,assetURL,probeAsset,retryableEngineError,compareVersions,samplePDF} from '../reliability-v0.1.21.js';
assert.equal(VERSION,'0.1.21');assert.equal(PDF_VERSION,'4.10.38');
const base='https://example.test/folio-notes/app-v0.1.21.js';
assert.equal(assetURL(base,'pdf.compat.mjs'),'https://example.test/folio-notes/vendor/pdfjs-4.10.38-pdflib-1.17.1/pdf.compat.mjs');
assert.match(assetURL(base,'pdf.worker.compat.mjs',true),/vendor\/pdfjs-4\.10\.38-pdflib-1\.17\.1\/pdf\.worker\.compat\.mjs\?retry=/);
assert.equal(compareVersions('0.1.16','0.1.10'),1);assert.equal(compareVersions('0.1.16','0.1.16'),0);
for(const text of ['Failed to fetch dynamically imported module','Setting up fake worker failed','API version mismatch','Unexpected server response (400) worker HTTP 400'])assert.ok(retryableEngineError(Error(text)));
for(const text of ['Invalid PDF structure','Password required'])assert.ok(!retryableEngineError(Error(text)));
assert.equal((await probeAsset(base,async()=>new Response('export {}',{headers:{'content-type':'text/javascript'}}))).ok,true);
assert.equal((await probeAsset(base,async()=>new Response('bad',{status:400}))).ok,false);
assert.equal((await probeAsset(base,async()=>new Response('<html>',{headers:{'content-type':'text/html'}}))).ok,false);
const pdf=new TextDecoder().decode(samplePDF());const xref=Number(pdf.match(/startxref\n(\d+)/)[1]);assert.equal(pdf.slice(xref,xref+4),'xref');
for(const [i,m] of [...pdf.matchAll(/^(\d{10}) 00000 n /gm)].entries())assert.ok(pdf.slice(Number(m[1])).startsWith(`${i+1} 0 obj`));
// Exercise the actual service worker routing with simulated CacheStorage/network.
const scope='https://example.test/folio-notes/',events={},stores=new Map();let network='online',fetchCount=0,skip=0,claim=0;
const key=r=>typeof r==='string'?r:r.url||r.href;
const caches={async open(name){if(!stores.has(name))stores.set(name,new Map());const m=stores.get(name);return {async match(r){return m.get(key(r))?.clone()},async addAll(reqs){for(const r of reqs)m.set(key(r),new Response('precached'))},async put(r,v){m.set(key(r),v.clone())}}},async keys(){return [...stores.keys()]},async delete(n){return stores.delete(n)}};
const self={registration:{scope},addEventListener:(n,f)=>events[n]=f,skipWaiting:async()=>{skip++},clients:{claim:async()=>{claim++}}};
const context={self,caches,URL,Request,Response,fetch:async()=>{fetchCount++;if(network==='offline')throw Error('offline');return new Response(network==='bad'?'bad':'network',{status:network==='bad'?400:200})}};
vm.runInNewContext(readFileSync(new URL('../sw.js',import.meta.url),'utf8'),context);
async function lifecycle(name,data){let promise;events[name]({data,waitUntil:p=>promise=p});await promise}
async function request(path,{mode='cors',cache='default'}={}){let response;events.fetch({request:{url:scope+path,method:'GET',mode,cache},respondWith:p=>response=p});return response}
await lifecycle('install');assert.equal(skip,0);await lifecycle('message',{type:'SKIP_WAITING'});assert.equal(skip,1);await lifecycle('activate');assert.equal(claim,1);
const current=await caches.open('folio-dev-v1');const old=await caches.open('folio-old');const modulePath='vendor/pdfjs-4.10.38-pdflib-1.17.1/pdf.compat.mjs';await current.put(scope+modulePath,new Response('current'));await old.put(scope+'vendor/v0.1.9/pdf.compat.mjs',new Response('old'));await old.put(scope+'vendor/pdf.compat.mjs',new Response('legacy'));
assert.equal(await (await request(modulePath)).text(),'current');assert.equal(fetchCount,0);
assert.equal(await (await request(modulePath,{cache:'no-store'})).text(),'network');assert.equal(await (await request(modulePath+'?retry=1')).text(),'network');assert.equal(await (await request('version.json')).text(),'network');
network='bad';assert.equal((await request(modulePath+'?retry=2')).status,400);assert.equal((await request('version.json')).status,400);
network='offline';assert.equal(await (await request('',{mode:'navigate'})).text(),'precached');assert.equal(await (await request('vendor/v0.1.9/pdf.compat.mjs')).text(),'old');await assert.rejects(request('vendor/v0.1.16/pdf.compat.mjs'));await assert.rejects(request('version.json'));
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');assert.match(app,/await saveQueue;if\(localFailures.size\)/);assert.match(app,/worker.postMessage\(\{type:'SKIP_WAITING'\}\)/);assert.match(app,/await openPDFBytes\(samplePDF\(\)\)/);assert.match(app,/updateViaCache:'none'/);
console.log('PASS: versioned engine URLs, retry decisions, diagnostic responses, sample PDF xref, service worker activation, exact-version cache routing, offline fallback and update save guard.');
