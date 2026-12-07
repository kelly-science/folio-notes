import assert from 'node:assert/strict';
import {CommittedInkCache,LiveInkLayer} from '../ink-cache-v0.1.14.js';
import {readFileSync} from 'node:fs';
function fakeCanvas(){const calls=[];const ctx={setTransform(...a){calls.push(['transform',...a])},clearRect(...a){calls.push(['clear',...a])}};return {width:1,height:1,calls,getContext:()=>ctx}}
const c=fakeCanvas(),l=fakeCanvas(),drawn=[];const draw=(ctx,s)=>drawn.push(s);const all=(ctx,ss)=>{for(const s of ss.filter(s=>s.tool==='photo'))draw(ctx,s);for(const s of ss.filter(s=>s.tool!=='photo'))draw(ctx,s)};
const cache=new CommittedInkCache(c,draw,all),live=new LiveInkLayer(l,draw);const page={width:600,height:800,strokes:Array.from({length:500},(_,i)=>({tool:'pencil',id:i,points:[{x:10,y:10}]}))};
assert.equal(cache.sync(page,1200,1600),'rebuild');assert.equal(drawn.length,500);drawn.length=0;c.calls.length=0;
const pen={tool:'pen',width:3,points:[{x:20,y:20}]};
for(let i=0;i<120;i++){pen.points.push({x:20+i*.2,y:20+i*.2});assert.equal(cache.sync(page,1200,1600),'reuse');live.paint(page,pen,1200,1600)}
assert.equal(drawn.length,120);assert.ok(drawn.every(s=>s===pen));assert.equal(c.calls.length,0);assert.ok(l.calls.filter(a=>a[0]==='clear').every(a=>a[3]*a[4]<1200*1600/10));
drawn.length=0;page.strokes.push(pen);assert.equal(cache.sync(page,1200,1600),'append');live.paint(page,null,1200,1600);assert.deepEqual(drawn,[pen]);assert.equal(live.previous,null);
// Erase/undo, lasso replacement, photo ordering, resize, page identity and image decode invalidation.
const before=page.strokes.slice();page.strokes=page.strokes.filter((_,i)=>i!==0);assert.equal(cache.sync(page,1200,1600),'rebuild');page.strokes=before;assert.equal(cache.sync(page,1200,1600),'rebuild');page.strokes[0]={...page.strokes[0]};assert.equal(cache.sync(page,1200,1600),'rebuild');
const photo={tool:'photo'};page.strokes.push(photo);drawn.length=0;assert.equal(cache.sync(page,1200,1600),'rebuild');assert.equal(drawn[0],photo);assert.equal(cache.sync(page,1800,2400),'rebuild');assert.equal(cache.sync({...page},1800,2400),'rebuild');cache.invalidate();assert.equal(cache.sync(page,1800,2400),'rebuild');const view={sx:4,sy:4,tx:-800,ty:-900};assert.equal(cache.sync(page,800,600,view),'rebuild');assert.equal(cache.sync(page,800,600,{...view}),'reuse');assert.equal(cache.sync(page,800,600,{...view,tx:-801}),'rebuild');cache.release();assert.equal(c.width,1);live.release();assert.equal(l.height,1);
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');assert.match(app,/before:currentPage\(\)\.strokes\.slice\(\)/);assert.match(app,/projectedInk\.sync\(/);assert.match(app,/committedInk\.invalidate\(\);projectedInk\?\.invalidate\(\)/);
console.log('PASS: 500 cached pencil strokes, 120 live frames, zero committed redraws, single append, edits, photo order, resolution, page invalidation, and cache release.');
