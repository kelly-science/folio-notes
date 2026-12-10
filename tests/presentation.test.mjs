import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {paintProjectedPage} from '../rendering-v0.1.14.js';
// Unit test the production presentation controller without a browser or PDF dependencies.
const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const code=source.slice(source.indexOf('let presentation=null'),source.indexOf('function toast(s)'));
assert.ok(code.includes('togglePresentation'));
const calls=[],frames=new Map(),intervals=new Map();let serial=0,blocked=false;
const events=()=>({handlers:{},addEventListener(type,fn){this.handlers[type]=fn}});
const btn={classList:{toggle(_,v){btn.on=v}},setAttribute(k,v){btn[k]=v}};
const canvas={clientWidth:1000,clientHeight:600,width:0,height:0,style:{},setAttribute(){},getContext(){return ctx}};
const ctx={...Object.fromEntries(['setTransform','fillRect','save','beginPath','rect','clip','drawImage','restore'].map(n=>[n,(...args)=>calls.push([n,...args])]))};
const root={style:{},requestFullscreen(){calls.push(['fullscreen']);doc.fullscreenElement=root;return Promise.resolve()}};
const doc={...events(),documentElement:root,body:{style:{},replaceChildren(c){this.children=[c]}},createElement(){return canvas},exitFullscreen(){this.fullscreenElement=null;return Promise.resolve()}};
const popup={...events(),document:doc,devicePixelRatio:1,closed:false,close(){this.closed=true;this.handlers.pagehide?.()}};
const paper={hidden:false,getBoundingClientRect:()=>({left:150,top:30,width:400,height:800})};
const viewport={...events(),clientWidth:800,clientHeight:600,clientLeft:0,clientTop:0,getBoundingClientRect:()=>({left:0,top:0})};
const els={present:btn,editor:{hidden:false},paper,viewport};const bg={width:800},ink={width:800};
const toasts=[];
let chromeBottom=0;
const cacheCanvas={width:1,height:1};const testPage={width:400,height:800,strokes:[]};
const box={console,IncrementalLiveInk:class{paint(){}release(){}},ProgressiveInkCache:class{constructor(c){this.canvas=c}sync(){calls.push(['cacheSync'])}release(){}},getPhotoImage:()=>null,FAST_PENCIL_BRUSH:'grain-v3',inkDimensions:(w,h,s)=>({width:w*s,height:h*s}),document:{createElement:()=>cacheCanvas,querySelector:()=>({getBoundingClientRect:()=>({bottom:chromeBottom})})},$:id=>els[id],active:{type:'pdf'},bg,ink,stroke:null,currentPage:()=>testPage,paintProjectedPage,drawPageStrokes:(...a)=>calls.push(['vector',...a]),drawStroke:()=>{},paperDraw:()=>{},laserOpacity:0,laserCanvas:{width:800},toast:s=>toasts.push(s),window:{...events(),open(){if(blocked)return null;popup.closed=false;return popup}},requestAnimationFrame:f=>{let i=++serial;frames.set(i,f);return i},cancelAnimationFrame:i=>frames.delete(i),setInterval:f=>{let i=++serial;intervals.set(i,f);return i},clearInterval:i=>intervals.delete(i)};
vm.createContext(box);vm.runInContext(code,box);
function flush(){for(const [i,f] of [...frames]){frames.delete(i);f()}}
function draws(){return calls.filter(c=>c[0]==='drawImage')}
function transforms(){return calls.filter(c=>c[0]==='setTransform')}
btn.onclick();assert.equal(btn['aria-pressed'],'true');assert.deepEqual(doc.body.children,[canvas]);assert.equal(draws().length,2);assert.deepEqual(draws()[0],['drawImage',bg,250,30,400,800]);assert.deepEqual(transforms().at(-1),['setTransform',1,0,0,1,250,30]);assert.equal(calls.filter(c=>c[0]==='vector').length,0);assert.deepEqual(draws()[1],['drawImage',cacheCanvas,250,30]);
vm.runInContext('schedulePresentation();schedulePresentation()',box);assert.equal(frames.size,1);flush();assert.equal(draws().length,4);
viewport.clientHeight=400;viewport.handlers.scroll();flush();assert.equal(draws().length,6);assert.deepEqual(draws().at(-2),['drawImage',bg,187.5,87.5,500,1000]);
canvas.clientWidth=1200;popup.handlers.resize();flush();assert.equal(canvas.width,1200);
paper.hidden=true;vm.runInContext('schedulePresentation()',box);const count=draws().length;flush();assert.equal(draws().length,count);
paper.hidden=false;box.active=null;vm.runInContext('schedulePresentation()',box);flush();assert.equal(draws().length,count);
box.active={type:'pdf'};vm.runInContext('schedulePresentation()',box);flush();assert.equal(draws().length,count+2);
box.laserOpacity=.42;vm.runInContext('schedulePresentation()',box);flush();assert.deepEqual(draws().at(-1),['drawImage',box.laserCanvas,225,45,600,1200]);assert.equal(ctx.globalAlpha,1);box.laserOpacity=0;
// Overlay crops the presentation to the visible area below the editor toolbar.
chromeBottom=100;viewport.handlers.scroll();flush();assert.deepEqual(draws().at(-2),['drawImage',bg,225,-30,600,1200]);chromeBottom=0;
doc.handlers.dblclick();assert.ok(doc.fullscreenElement);doc.handlers.dblclick();assert.equal(doc.fullscreenElement,null);
btn.onclick();assert.equal(popup.closed,true);assert.equal(btn['aria-pressed'],'false');assert.equal(intervals.size,0);
btn.onclick();popup.closed=true;for(const f of intervals.values())f();assert.equal(btn['aria-pressed'],'false');
blocked=true;btn.onclick();assert.equal(btn['aria-pressed'],'false');assert.ok(toasts.at(-1).includes('Popup blocked'));
console.log('PASS: destination-resolution vector composition, coalescing, scroll geometry, resize, privacy blanking, fullscreen dispatch, close, manual closure, blocked popup.');
