import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=(p)=>readFileSync(new URL('../'+p,import.meta.url));
const manifest=JSON.parse(read('manifest.webmanifest'));
assert.equal(manifest.id,'/folio-notes/');assert.equal(manifest.start_url,'./');assert.equal(manifest.scope,'./');
assert.deepEqual(manifest.icons.map(i=>[i.sizes,i.purpose]),[['192x192','any'],['512x512','any'],['512x512','maskable']]);
const html=read('index.html').toString(),sw=read('sw.js').toString();
for(const [src,size] of [...manifest.icons.map(i=>[i.src,Number(i.sizes.split('x')[0])]),['icons/folio-notebook-clear-header.png',128]]){
 const png=read(src);assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);assert.ok(sw.includes(src));
 assert.equal(png[25],src.includes("maskable")?2:6,`Expected ${src.includes("maskable")?"opaque RGB":"transparent RGBA"}: ${src}`);
}
assert.match(html,/<img class="brandmark" src="icons\/folio-notebook-clear-header\.png"/);
assert.match(html,/<link rel="icon"[^>]*href="icons\/folio-notebook-clear-192\.png"/);
assert.match(html,/<link rel="apple-touch-icon" href="icons\/folio-notebook-clear-192\.png"/);
assert.doesNotMatch(html,/<span class="brandmark"/);
console.log('PASS: notebook branding, PNG dimensions, separate maskable icon, stable PWA identity and offline assets.');
