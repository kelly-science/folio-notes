import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {verifyPublished} from './verify-published.mjs';
import {VERSION,PDF_VERSION,PDF_LIB_VERSION,VENDOR} from '../reliability-v0.1.18.js';
const contents='export const test=1;',hash=createHash('sha256').update(contents).digest('hex');
const names=['pdf.compat.mjs','pdf.worker.compat.mjs','pdf-lib.mjs'];
const manifest={version:VERSION,pdfjs:PDF_VERSION,pdfLib:PDF_LIB_VERSION,pdfVendor:VENDOR.slice(2,-1),pdfAssets:Object.fromEntries(names.map(n=>[n,hash]))};
const root='https://example.test/folio-notes/';
let mode='ok';const fetcher=async u=>{const p=u.pathname.slice('/folio-notes/'.length);if(p==='version.json')return mode==='branch'?new Response('not found',{status:404}):Response.json({...manifest,version:mode==='old'?'0.1.14':VERSION});if(p==='index.html')return new Response(mode==='raw'?'<script src="app.js">':`<script src="app-v${VERSION}.js">`);if(p.startsWith(manifest.pdfVendor+'/')||p.startsWith('vendor/v0.1.14/')){if(mode==='missing'&&p.endsWith('pdf.worker.compat.mjs'))return new Response('404',{status:404});if(mode==='legacy-missing'&&p.startsWith('vendor/v0.1.14/'))return new Response('404',{status:404});return new Response(mode==='corrupt'?'wrong':contents,{headers:{'content-type':mode==='html'?'text/html':'text/javascript'}})}return new Response('404',{status:404})};
assert.match(await verifyPublished(root,fetcher),/verified/);
for(const [m,pattern] of [['branch',/404/],['old',/Wrong published/],['raw',/not the built app/],['missing',/404/],['legacy-missing',/404/],['html',/MIME/],['corrupt',/SHA-256/]]){mode=m;await assert.rejects(verifyPublished(root,fetcher),pattern)}
console.log('PASS: public deployment verification detects missing modules, raw source, stale releases, incorrect MIME and altered module bytes.');
