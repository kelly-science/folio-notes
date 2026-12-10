import {cp,mkdir,rm,readdir,writeFile,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {VERSION,PDF_VERSION,PDF_LIB_VERSION,VENDOR} from './reliability-v0.1.21.js';
const {version,dependencies}=JSON.parse(await readFile('package.json','utf8'));
const appName=`app-v${version}.js`,styleName=`style-v${version}.css`,vendor=VENDOR.slice(2,-1);
if(version!==VERSION||dependencies['pdfjs-dist']!==PDF_VERSION||dependencies['pdf-lib']!==PDF_LIB_VERSION)throw Error('App and PDF dependency versions disagree');
await rm('dist',{recursive:true,force:true});await mkdir(`dist/${vendor}`,{recursive:true});
for(const f of ['pencil-v0.1.21.js','stroke-render-v0.1.21.js','live-ink-v0.1.21.js','tile-render-v0.1.21.js','ink-worker-v0.1.21.js','progressive-ink-v0.1.21.js','save-snapshot-v0.1.21.js','index.html','manifest.webmanifest','icons','storage-backup-v0.1.20.js','interactions-v0.1.9.js','laser-v0.1.6.js','reliability-v0.1.21.js','rendering-v0.1.14.js','ink-v0.1.16.js','ink-cache-v0.1.14.js','backup-client-v0.1.20.js','backup-worker-v0.1.20.js','eyedropper-v0.1.20.js'])await cp(f,join('dist',f),{recursive:true});
await cp('style.css',join('dist',styleName));await cp('app.js',join('dist',appName));
await writeFile('dist/index.html',(await readFile('dist/index.html','utf8')).replace('src="app.js"',`src="${appName}"`).replace('href="style.css"',`href="${styleName}"`));
for(const [source,target] of [['pdf.mjs','pdf.compat.mjs'],['pdf.worker.mjs','pdf.worker.compat.mjs']])await cp('node_modules/pdfjs-dist/legacy/build/'+source,`dist/${vendor}/${target}`);
for(const f of ['cmaps','standard_fonts','wasm']){try{await cp('node_modules/pdfjs-dist/'+f,`dist/${vendor}/${f}`,{recursive:true})}catch(e){if(e.code!=='ENOENT')throw e}}
await cp('node_modules/pdf-lib/dist/pdf-lib.esm.min.js',`dist/${vendor}/pdf-lib.mjs`);
await cp('node_modules/pdfjs-dist/LICENSE',`dist/${vendor}/pdfjs-LICENSE`);await cp('node_modules/pdf-lib/LICENSE.md',`dist/${vendor}/pdf-lib-LICENSE.md`).catch(()=>cp('node_modules/pdf-lib/LICENSE',`dist/${vendor}/pdf-lib-LICENSE`));
const pdfAssets={};for(const name of ['pdf.compat.mjs','pdf.worker.compat.mjs','pdf-lib.mjs']){const bytes=await readFile(`dist/${vendor}/${name}`);if(!bytes.length)throw Error(`Empty PDF module: ${name}`);pdfAssets[name]=createHash('sha256').update(bytes).digest('hex')}
await writeFile('dist/version.json',JSON.stringify({version,pdfjs:PDF_VERSION,pdfLib:PDF_LIB_VERSION,pdfVendor:vendor,pdfAssets},null,2));
async function walk(dir){let out=[];for(const d of await readdir(dir,{withFileTypes:true})){const p=join(dir,d.name);if(d.isDirectory())out.push(...await walk(p));else out.push(p.replace(/^dist\//,''))}return out}
const assets=(await walk('dist')).filter(f=>f!=='version.json').sort();const hash=createHash('sha256');for(const f of assets)hash.update(await readFile(join('dist',f)));
let sw=await readFile('sw.js','utf8');sw=sw.replace('"folio-dev-v1"',JSON.stringify(`folio-v${version}-${hash.digest('hex').slice(0,12)}`)).replace(/\/\* BUILD_ASSETS \*\/ \[[^\n]*\]/,JSON.stringify(['./',...assets.map(f=>'./'+f)]));
// Keep the previous app's engine URLs working for already-open v0.1.14 sessions.
// Copy after creating the precache list to avoid doubling offline storage.
await cp(`dist/${vendor}`,'dist/vendor/v0.1.14',{recursive:true});
await writeFile('dist/sw.js',sw);await writeFile('dist/.nojekyll','');console.log(`Built ${assets.length} offline assets in dist/`);
