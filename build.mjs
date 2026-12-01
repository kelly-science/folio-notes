import {cp,mkdir,rm,readdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
await rm('dist',{recursive:true,force:true});await mkdir('dist/vendor',{recursive:true});
for(const f of ['index.html','manifest.webmanifest','icons','storage-backup-v0.1.3.js','interactions-v0.1.9.js','laser-v0.1.6.js'])await cp(f,join('dist',f),{recursive:true});
const appName='app-v0.1.9.js',styleName='style-v0.1.9.css';
await cp('style.css',join('dist',styleName));
await cp('app.js',join('dist',appName));
await writeFile('dist/index.html',(await readFile('dist/index.html','utf8')).replace('src="app.js"',`src="${appName}"`).replace('href="style.css"',`href="${styleName}"`));
for(const [source,target] of [['pdf.mjs','pdf.compat.mjs'],['pdf.worker.mjs','pdf.worker.compat.mjs']])await cp('node_modules/pdfjs-dist/legacy/build/'+source,'dist/vendor/'+target);
for(const f of ['cmaps','standard_fonts','wasm']){try{await cp('node_modules/pdfjs-dist/'+f,'dist/vendor/'+f,{recursive:true})}catch(e){if(e.code!=='ENOENT')throw e}}
await cp('node_modules/pdf-lib/dist/pdf-lib.esm.min.js','dist/vendor/pdf-lib.mjs');
await cp('node_modules/pdfjs-dist/LICENSE','dist/vendor/pdfjs-LICENSE');await cp('node_modules/pdf-lib/LICENSE.md','dist/vendor/pdf-lib-LICENSE.md').catch(async()=>cp('node_modules/pdf-lib/LICENSE','dist/vendor/pdf-lib-LICENSE'));
async function walk(dir){let out=[];for(const d of await readdir(dir,{withFileTypes:true})){const p=join(dir,d.name);if(d.isDirectory())out.push(...await walk(p));else out.push(p.replace(/^dist\//,''))}return out}
const assets=(await walk('dist')).sort();const hash=createHash('sha256');for(const f of assets)hash.update(await readFile(join('dist',f)));let sw=await readFile('sw.js','utf8');sw=sw.replace('"folio-dev-v1"',JSON.stringify('folio-'+hash.digest('hex').slice(0,12))).replace('/* BUILD_ASSETS */ ["./","./index.html","./style.css","./app.js","./storage-backup-v0.1.3.js","./interactions-v0.1.9.js","./laser-v0.1.6.js","./manifest.webmanifest","./icons/icon-192.png","./icons/icon-512.png"]',JSON.stringify(['./',...assets.map(f=>'./'+f)]));await writeFile('dist/sw.js',sw);await writeFile('dist/.nojekyll','');console.log(`Built ${assets.length} offline assets in dist/`);
