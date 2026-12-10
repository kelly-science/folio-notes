import {recordSnapshot} from '../save-snapshot-v0.1.21.js';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {SAVE_IDLE,SAVE_MAX,BACKUP_IDLE,BACKUP_MAX,BACKUP_MIN,batchDelay,readInkSettings,recognizeShape,drawStyledInk,grainCoverage,PENCIL_BRUSH} from '../ink-v0.1.16.js';
const point=(x,y,p=.5)=>({x,y,p});
const sample=(vertices,n=15)=>vertices.slice(1).flatMap((q,i)=>Array.from({length:n},(_,j)=>point(vertices[i][0]+(q[0]-vertices[i][0])*j/n,vertices[i][1]+(q[1]-vertices[i][1])*j/n))).concat([point(...vertices.at(-1))]);
const rect=sample([[0,0],[100,1],[101,70],[0,70],[0,0]]),tri=sample([[20,0],[110,80],[0,80],[20,0]]),ellipse=Array.from({length:81},(_,i)=>point(100+60*Math.cos(i*Math.PI/40),100+35*Math.sin(i*Math.PI/40))),circle=Array.from({length:81},(_,i)=>point(100+40*Math.cos(i*Math.PI/40),100+40*Math.sin(i*Math.PI/40)));
for(const [kind,p] of [['line',sample([[0,0],[100,20]])],['rectangle',rect],['triangle',tri],['ellipse',ellipse],['circle',circle]]){const r=recognizeShape(p);assert.equal(r?.kind,kind);assert.ok(r.points.every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y)));if(kind!=='line')assert.deepEqual(r.points[0],r.points.at(-1))}
assert.equal(recognizeShape(sample([[0,0],[10,0],[10,10],[0,10],[0,0]])),null);
assert.equal(recognizeShape(sample([[0,0],[50,50],[100,0],[150,50]])),null);
assert.equal(recognizeShape(sample([[0,0],[80,0],[80,80],[0,80]])),null);
const settings=readInkSettings({pencil:{width:100,opacity:.35},pen:{tip:'bad',ink:'ballpoint'}});assert.equal(settings.pencil.width,18);assert.equal(settings.pencil.opacity,.35);assert.equal(settings.pen.tip,'round');assert.equal(settings.pen.ink,'ballpoint');
const actions=[],ctx=Object.fromEntries(['save','restore','beginPath','moveTo','arc','lineTo','closePath','fill'].map(k=>[k,(...a)=>actions.push([k,...a])]));
for(const s of [{tool:'pen',tip:'round',ink:'ballpoint',opacity:1},{tool:'pen',tip:'round',ink:'fountain',opacity:1},{tool:'highlighter',tip:'chisel',opacity:.32},{tool:'pencil',tip:'round',opacity:.25}]){actions.length=0;drawStyledInk(ctx,{...s,width:3,color:'#ff0000',pressure:true,points:[point(0,0,.1),point(20,0,.9)]});assert.equal(actions.filter(a=>a[0]==='fill').length,1);assert.equal(actions.at(-1)[0],'restore');if(s.tip==='chisel'){assert.ok(actions.some(a=>a[0]==='closePath'));assert.equal(ctx.globalAlpha,.32)}else{const radii=actions.filter(a=>a[0]==='arc').map(a=>a[3]);assert.ok(s.ink==='ballpoint'?radii[0]===radii[1]:radii[1]>radii[0])}}
// Page-anchored paper grain must be deterministic, nonuniform and pressure-layered.
const grain=Array.from({length:128*128},(_,i)=>[grainCoverage(i%128,i>>7),grainCoverage(i%128,i>>7,true)]);
assert.ok(grain.some(([edge])=>edge===0));assert.ok(grain.some(([edge])=>edge>.8));assert.ok(grain.every(([edge,core])=>edge>=0&&core<=1&&core>=edge));assert.ok(grain.some(([edge,core])=>core>edge));
for(let i=0;i<128;i++){assert.equal(grainCoverage(i,17),grainCoverage(i+128,17));assert.equal(grainCoverage(i,17),grainCoverage(i,17))}
assert.equal(PENCIL_BRUSH,'grain-v2');
assert.equal(batchDelay(0,1000,1000,SAVE_IDLE,SAVE_MAX),1500);assert.equal(batchDelay(0,7900,7900,SAVE_IDLE,SAVE_MAX),100);assert.equal(batchDelay(0,59000,59000,BACKUP_IDLE,BACKUP_MAX),1000);assert.equal(batchDelay(5000,5000,5000,BACKUP_IDLE,BACKUP_MAX,BACKUP_MIN),25000);
// Exercise the real autosave controller with fake time/transactions. No persistence per stroke.
const src=readFileSync(new URL('../app.js',import.meta.url),'utf8'),code=src.slice(src.indexOf('let dirtyRecord=null'),src.indexOf('const newPage='));
let t=100,serial=0,writes=[],thumbnails=0,fail=false;const timers=new Map();const rec={id:'n',updated:0,points:0};
const box={SAVE_IDLE,SAVE_MAX,batchDelay,active:rec,stroke:null,selectionGesture:null,saveQueue:Promise.resolve(),now:()=>t,Date:{now:()=>t},clone:structuredClone,recordSnapshot,performance:{now:()=>t},renderBackupStatus(){},snapshotPage(){thumbnails++},renderPageList(){},setTimeout:(f,ms)=>{timers.set(++serial,{f,time:t+ms});return serial},clearTimeout:i=>timers.delete(i),queueWrite:(_ids,fn)=>{if(fail)return Promise.reject(Error('disk'));fn({put:r=>writes.push(r)});return Promise.resolve()}};
vm.createContext(box);vm.runInContext(code,box);const run=s=>vm.runInContext(s,box);async function advance(to){while(true){const entry=[...timers].sort((a,b)=>a[1].time-b[1].time)[0];if(!entry||entry[1].time>to)break;t=entry[1].time;timers.delete(entry[0]);entry[1].f();await Promise.resolve();await Promise.resolve()}t=to}
for(let i=0;i<6;i++){rec.points++;run('markLocalDirty()');await advance(t+100)}assert.equal(writes.length,0);assert.equal(thumbnails,0);await advance(t+SAVE_IDLE);assert.equal(writes.length,1);assert.equal(writes[0].points,6);assert.equal(thumbnails,1);
rec.points++;run('markLocalDirty()');await run('flushLocalSave()');assert.equal(writes.length,2);assert.equal(writes[1].points,7);assert.equal(timers.size,0);
fail=true;rec.points++;run('markLocalDirty()');await assert.rejects(run('flushLocalSave()'));assert.ok(run('dirtyRecord'));fail=false;await run('flushLocalSave()');assert.equal(writes.at(-1).points,8);
assert.match(src,/const shape=smart&&e\?\.type==='pointerup'\?recognizeShape/);assert.match(readFileSync(new URL('../stroke-render-v0.1.21.js',import.meta.url),'utf8'),/drawStyledInk\(c,s\)/);assert.match(src,/function changed\(\)\{redraw\(\);updateNav\(false\);markLocalDirty\(\)\}/);
console.log('PASS: batched autosave, failure retry, backup timing, ink preferences, pressure/chisel/pencil rendering and conservative smart shapes.');
