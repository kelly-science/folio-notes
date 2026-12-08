import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {samplePageColor} from '../eyedropper-v0.1.20.js';
import {performDiskBackup,backupDeferred} from '../backup-client-v0.1.20.js';
let coords=[];
const canvas=(width,height,pixel)=>({width,height,getContext:()=>({getImageData:(x,y)=>{coords.push([x,y]);return {data:pixel}}})});
const bg=canvas(200,400,[255,255,255,255]), ink=canvas(800,1600,[0,0,255,128]);
assert.equal(samplePageColor(bg,ink,.25,.5),'#7f7fff');assert.deepEqual(coords,[[50,200],[200,800]]);coords=[];
assert.equal(samplePageColor(bg,ink,1,1),'#7f7fff');assert.deepEqual(coords,[[199,399],[799,1599]]);
assert.equal(samplePageColor(canvas(1,1,[20,100,40,255]),canvas(1,1,[0,0,0,0]),0,0),'#146428');
assert.throws(()=>samplePageColor(bg,ink,NaN,0),/not ready/);
const messages=[];let instance,mode='normal',allowed=true,rendered=0,recovered=0;
class FakeWorker {
 constructor(){instance=this;this.terminated=false}
 postMessage(m){messages.push(m);if(m.type==='start'){queueMicrotask(()=>{this.onmessage({data:{type:'recovery',manifest:{created:1}}});if(m.portable)this.onmessage({data:{type:'render',id:1,record:{id:'a'}}});else this.onmessage({data:{type:'done',manifest:{created:1}}})})}else if(m.type==='rendered'){queueMicrotask(()=>this.onmessage({data:m.error?{type:'error',...m.error}:{type:'done',manifest:{created:1}}}))}}
 terminate(){this.terminated=true}
}
const original=globalThis.Worker;globalThis.Worker=FakeWorker;
const options={render:async r=>{rendered++;return new Blob(['%PDF-'])},onRecovery:()=>recovered++,allowMainThread:()=>allowed,readRecords:()=>{throw Error('main thread read not expected')},writeLibrary:()=>{throw Error('main thread write not expected')}};
try{
 const r=await performDiskBackup({},'test',{...options,portable:false});assert.equal(r.portable,false);assert.equal(rendered,0);assert.equal(recovered,1);assert.ok(instance.terminated);
 allowed=true;await performDiskBackup({},'test',{...options,portable:true});assert.equal(rendered,1);assert.equal(recovered,2);assert.ok(instance.terminated);
 allowed=false;await assert.rejects(performDiskBackup({},'test',{...options,portable:true}),{name:'BackupDeferred'});assert.equal(rendered,1);assert.equal(recovered,3);assert.ok(instance.terminated);
 globalThis.Worker=class{constructor(){throw Error('unsupported')}};await assert.rejects(performDiskBackup({},'test',{...options,portable:false}),{name:'BackupDeferred'});assert.equal(backupDeferred().name,'BackupDeferred');
}finally{if(original===undefined)delete globalThis.Worker;else globalThis.Worker=original}
for(const f of ['build.mjs','sw.js']){const t=readFileSync(new URL('../'+f,import.meta.url),'utf8');for(const asset of ['eyedropper-v0.1.20.js','backup-worker-v0.1.20.js','backup-client-v0.1.20.js'])assert.ok(t.includes(asset))}
console.log('PASS: composite eyedropper sampling, scale and edge clamping, worker recovery without PDF rendering, deferred PDF requests, and offline asset wiring.');
