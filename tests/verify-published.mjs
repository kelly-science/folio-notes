import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {VERSION, PDF_VERSION, PDF_LIB_VERSION, VENDOR} from '../reliability-v0.1.16.js';
const names=['pdf.compat.mjs','pdf.worker.compat.mjs','pdf-lib.mjs'];
export async function verifyPublished(base, fetcher=fetch){
 const root=new URL(base.endsWith('/')?base:base+'/');
 const get=async path=>{const u=new URL(path,root);u.searchParams.set('verify',String(Date.now()));const r=await fetcher(u,{cache:'no-store',signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error(`${path}: HTTP ${r.status}`);return r};
 const manifest=await (await get('version.json')).json();
 if(manifest.version!==VERSION||manifest.pdfjs!==PDF_VERSION||manifest.pdfLib!==PDF_LIB_VERSION||manifest.pdfVendor!==VENDOR.slice(2,-1))throw Error('Wrong published release or PDF dependency directory');
 const html=await (await get('index.html')).text();if(!html.includes(`src="app-v${VERSION}.js"`))throw Error('Published index is not the built app');
 await Promise.all(names.map(async name=>{
  for(const directory of [manifest.pdfVendor,'vendor/v0.1.14']){
   const path=`${directory}/${name}`;const r=await get(path);
   if(!/javascript|ecmascript/i.test(r.headers.get('content-type')||''))throw Error(`${path}: incorrect JavaScript MIME type`);
   const actual=createHash('sha256').update(Buffer.from(await r.arrayBuffer())).digest('hex');
   if(actual!==manifest.pdfAssets?.[name])throw Error(`${path}: SHA-256 mismatch`);
  }
 }));
 return `Public v${VERSION} PDF modules verified (including v0.1.14 compatibility paths).`;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const base=process.argv[2];if(!base)throw Error('Published Pages URL is required');
 const pkg=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));if(pkg.version!==VERSION)throw Error('Release version mismatch');
 // Pages propagation can lag deployment completion. Retry, then fail visibly.
 for(let i=0;i<8;i++){try{console.log(await verifyPublished(base));break}catch(e){console.error(`Public verification ${i+1}/8: ${e.message}`);if(i===7)throw e;await new Promise(r=>setTimeout(r,15000))}}
}
