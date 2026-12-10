import assert from 'node:assert/strict';
import {pencilCursor,advancePencil,acceptPencilPoint,FAST_PENCIL_BRUSH} from '../pencil-v0.1.21.js';
import {tilesFor,changedStrokes,renderTiles} from '../tile-render-v0.1.21.js';
import {ProgressiveInkCache} from '../progressive-ink-v0.1.21.js';
import {recordSnapshot} from '../save-snapshot-v0.1.21.js';
const p=(x,y,pressure=.5)=>({x,y,p:pressure}),s={tool:'pencil',brush:FAST_PENCIL_BRUSH,width:12,pressure:true,points:[]},cursor=pencilCursor(),live=[];
for(let i=0;i<3000;i++){s.points.push(p(i*.4,20+Math.sin(i/20),i/3000));advancePencil(s,cursor,(...a)=>live.push(a));assert.equal(cursor.count,i+1)}
const replay=[];advancePencil(s,pencilCursor(),(...a)=>replay.push(a));assert.deepEqual(live,replay);assert.ok(live.length<1000);const before=cursor.dabs;advancePencil(s,cursor,()=>assert.fail('Repeated dab'));assert.equal(cursor.dabs,before);
assert.ok(!acceptPencilPoint(p(10,10,.5),p(10.01,10,.501),1));assert.ok(acceptPencilPoint(p(10,10,.5),p(10,10,.6),1));
const v={sx:2,sy:2,tx:0,ty:0};const a={tool:'pen',width:3,points:[p(50,50)]},b={tool:'pen',width:3,points:[p(600,600)]};assert.equal(tilesFor(1600,1600,v).length,16);assert.equal(tilesFor(1600,1600,v,[a]).length,1);assert.deepEqual(changedStrokes([a,b],[b]),[a]);assert.equal(changedStrokes([a,b],[b,a]),null);
const record={id:'x',pages:[{strokes:[a]}]},snap=recordSnapshot(record);record.pages[0].strokes.push(b);record.pages[0].strokes[0]=b;assert.deepEqual(snap.pages[0].strokes,[a]);assert.equal(snap.pages[0].strokes[0],a);
const calls=[];function canvas(w=1,h=1){const ctx={setTransform(){},clearRect(...a){calls.push(['clear',...a])},drawImage(...a){calls.push(['image',...a])}};return {width:w,height:h,getContext:()=>ctx}}
const pg={width:800,height:800,strokes:[s,b]},draw=(x,s)=>calls.push(['stroke',s]),all=(x,ss)=>ss.forEach(s=>draw(x,s));let worker;
class Worker {constructor(){worker=this;this.messages=[]}postMessage(m){this.messages.push(m)}terminate(){this.terminated=true}}
const original=globalThis.OffscreenCanvas;globalThis.OffscreenCanvas=class{};
const cache=new ProgressiveInkCache(canvas(),draw,all,{makeCanvas:canvas,workerFactory:()=>new Worker(),overlay:canvas()});
function finish(){const m=worker.messages.at(-1);worker.onmessage({data:{id:m.id,tiles:m.tiles.map(t=>({...t,bitmap:{close(){}}}))}})}
try{
 assert.equal(cache.sync(pg,1600,1600),'pending');assert.equal(worker.messages[0].added.length,2);assert.equal(calls.filter(c=>c[0]==='stroke').length,0);finish();await cache.idle();assert.equal(cache.pending,false);
 pg.strokes.push(a);assert.equal(cache.sync(pg,1600,1600),'append');assert.equal(calls.filter(c=>c[0]==='stroke').length,1);
 pg.strokes.pop();assert.equal(cache.sync(pg,1600,1600),'pending');assert.equal(worker.messages.at(-1).tiles.length,1);assert.equal(worker.messages.at(-1).added.length,0);finish();await cache.idle();
 cache.sync(pg,1800,1800);assert.equal(cache.pending,true);pg.strokes.push(a);assert.equal(cache.sync(pg,1800,1800),'queued');finish();await cache.idle();assert.equal(cache.painted.strokes.at(-1),a);
 cache.sync(pg,1600,1600);const oldWorker=worker;cache.release();assert.ok(oldWorker.terminated);assert.equal(cache.canvas.width,1);assert.equal(cache.pending,false);
}finally{if(original===undefined)delete globalThis.OffscreenCanvas;else globalThis.OffscreenCanvas=original}
const result=await renderTiles({tiles:tilesFor(1600,1600,v,[a]),strokes:[b,a],view:v},canvas,()=>null,{draw});assert.equal(result.length,1);assert.equal(calls.at(-1)[1],a);
console.log('PASS: 3000 incremental samples replay identically, adaptive sample filtering, immutable save snapshots, worker payload reuse, dirty tiles, append during zoom, cancellation and spatial culling.');
