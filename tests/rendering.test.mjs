import assert from 'node:assert/strict';
import {inkDimensions,paintProjectedPage} from '../rendering-v0.1.11.js';
import {readFileSync} from 'node:fs';
const initial=inkDimensions(595,842,.8,1),zoomed=inkDimensions(595,842,3.2,1);
assert.ok(zoomed.width>initial.width*2);assert.ok(zoomed.width>=1903);assert.ok(zoomed.height>=2694);
assert.equal(inkDimensions(595,842,2,2).width,2380);
for(const [w,h,s,d] of [[595,842,5,3],[842,595,5,2],[12000,1,4,3],[10000,10000,4,2]]){const a=inkDimensions(w,h,s,d);assert.ok(a.width<=4096&&a.height<=4096&&a.width*a.height<=10_000_000)}
assert.deepEqual(inkDimensions(0,842,3,1),{width:1,height:1});
const calls=[],ctx=Object.fromEntries(['save','restore','beginPath','rect','clip','fillRect','drawImage','setTransform'].map(k=>[k,(...args)=>calls.push([k,...args])]));
const page={width:100,height:200,strokes:[{tool:'pen'}],paper:'grid'},background={},stroke={tool:'pen'};
const opts={background,page,docType:'pdf',stroke,dx:-200,dy:-300,dw:800,dh:1600,drawPageStrokes:(c,strokes)=>calls.push(['strokes',strokes]),drawStroke:(c,s)=>calls.push(['stroke',s]),paperDraw:(c,w,h,p)=>calls.push(['paper',w,h,p])};
paintProjectedPage(ctx,opts);assert.deepEqual(calls.find(a=>a[0]==='setTransform'),['setTransform',8,0,0,8,-200,-300]);assert.deepEqual(calls.find(a=>a[0]==='strokes'),['strokes',page.strokes]);assert.deepEqual(calls.find(a=>a[0]==='stroke'),['stroke',stroke]);assert.equal(calls.filter(a=>a[0]==='drawImage').length,1);assert.equal(calls.at(-1)[0],'restore');calls.length=0;
paintProjectedPage(ctx,{...opts,docType:'note',stroke:{tool:'eraser'}});assert.ok(calls.some(a=>a[0]==='paper'));assert.ok(!calls.some(a=>a[0]==='drawImage'||a[0]==='stroke'));
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');assert.match(app,/const colors=\['#171717','#d52b34','#1a72dd','#f6db46'\]/);assert.match(app,/if\(sizeInk\(\)\)\{redraw\(\)/);assert.match(app,/syncChromeHeight\(\)/);assert.ok(!app.includes('bg.width=ink.width'));
console.log('PASS: zoom-aware canvas dimensions, memory limits, vector projection, live strokes, toolbar palette and render wiring.');
