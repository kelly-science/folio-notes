import {viewFor,tilesFor,changedStrokes,renderTiles} from './tile-render-v0.1.21.js';
const sameView=(a,b)=>!!a&&!!b&&a.page===b.page&&a.w===b.w&&a.h===b.h&&a.key===b.key;
const prefix=(a,b)=>a.length<=b.length&&a.every((s,i)=>s===b[i]);
export function expensiveInk(strokes){let points=0;for(const s of strokes){if(s.tool==='pencil')points+=s.points?.length||0;if(points>=700)return true}return false}
export class ProgressiveInkCache{
 constructor(canvas,drawStroke,drawPageStrokes,{onReady=()=>{},resolvePhoto=()=>null,live=null,overlay=null,makeCanvas=null,workerFactory=null}={}){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.drawStroke=drawStroke;this.drawPageStrokes=drawPageStrokes;this.resolvePhoto=resolvePhoto;this.onReady=onReady;this.live=live;this.overlay=overlay;this.previewView=null;this.previewDirty=false;this.makeCanvas=makeCanvas||((w,h)=>{const c=canvas.ownerDocument.createElement('canvas');c.width=w;c.height=h;return c});this.workerFactory=workerFactory||(()=>new Worker(new URL('./ink-worker-v0.1.21.js',import.meta.url),{type:'module'}));this.seq=0;this.ids=new WeakMap();this.nextId=1;this.known=new Set();this.stats={rebuilds:0,tiles:0,workerJobs:0,fallbackJobs:0,lastMs:0};this.waiters=[];this.painted=null;this.desired=null;this.job=null;this.worker=null;this.workerDisabled=false}
 get pending(){return !!this.job}
 idle(){return this.job?new Promise(resolve=>this.waiters.push(resolve)):Promise.resolve()}
 settle(){if(!this.job)for(const f of this.waiters.splice(0))f()}
 stopJob(){this.seq++;this.job=null;this.worker?.terminate();this.worker=null;this.known.clear();this.settle()}
 invalidate(){this.stopJob();this.painted=null;this.desired=null;this.previewView=null;this.previewDirty=false;this.clearOverlay();this.ctx.setTransform(1,0,0,1,0,0);this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height)}
 release(){this.invalidate();this.canvas.width=this.canvas.height=1;if(this.overlay)this.overlay.width=this.overlay.height=1}
 clearOverlay(){if(this.overlay&&(this.overlay.width!==1||this.overlay.height!==1)){this.overlay.width=this.overlay.height=1}}
 resize(w,h){if(this.canvas.width===w&&this.canvas.height===h)return;const old=this.previewView;if(!old){this.canvas.width=w;this.canvas.height=h;return}const view={sx:w/old.page.width,sy:h/old.page.height,tx:0,ty:0};this.remap({...old,w,h,view,key:JSON.stringify(view)})}
 remap(t){const old=this.previewView,c=this.canvas;if(old&&sameView(old,t)&&c.width===t.w&&c.height===t.h)return;
  let copy=null;if(old&&old.page===t.page){copy=this.makeCanvas(c.width,c.height);copy.getContext('2d').drawImage(c,0,0)}
  c.width=t.w;c.height=t.h;if(copy){const v=t.view,sx=v.sx/old.view.sx,sy=v.sy/old.view.sy;this.ctx.drawImage(copy,v.tx-old.view.tx*sx,v.ty-old.view.ty*sy,copy.width*sx,copy.height*sy);copy.width=copy.height=1}
  this.previewView=t;this.previewDirty=true;this.clearOverlay();
 }
 sync(page,w,h,view=null){
  const v=viewFor(page,w,h,view),key=JSON.stringify(v),strokes=page.strokes;
  const target={page,w,h,view:v,key,strokes};const prev=this.painted,oldDesired=this.desired;
  if(this.desired&&sameView(this.desired,target)&&prefix(this.desired.strokes,strokes)&&this.desired.strokes.length===strokes.length)return 'reuse';
  this.desired={...target,strokes:strokes.slice()};const next=this.desired;
  if(this.job&&this.job.target.page!==page)this.stopJob();
  if(!sameView(this.previewView,next)||this.canvas.width!==w||this.canvas.height!==h)this.remap(next);
  // New stroke append is cheap; reuse the actual live raster for long pencil strokes.
  if(!this.job&&!this.previewDirty&&sameView(prev,next)&&prefix(prev.strokes,next.strokes)&&!next.strokes.slice(prev.strokes.length).some(s=>s.tool==='photo')&&this.cheapAppend(prev,next)){
   this.append(prev,next);return 'append';
  }
  if(this.job){
   if(this.overlay&&sameView(oldDesired,next)&&prefix(oldDesired.strokes,next.strokes)&&!next.strokes.slice(oldDesired.strokes.length).some(s=>s.tool==='photo')){
    if(this.overlay.width!==w||this.overlay.height!==h){this.overlay.width=w;this.overlay.height=h}const x=this.overlay.getContext('2d');x.setTransform(v.sx,0,0,v.sy,v.tx,v.ty);for(const s of next.strokes.slice(oldDesired.strokes.length)){if(!this.live?.commitTo(x,page,s,w,h,v))this.drawStroke(x,s)}
   }else this.clearOverlay();return 'queued';
  }
  if(!expensiveInk(strokes)&&!expensiveInk(prev?.strokes||[])){this.paintSync(next);return 'rebuild'}
  this.start(next);return 'pending';
 }
 cheapAppend(prev,next){const tail=next.strokes.slice(prev.strokes.length);return !expensiveInk(tail)||(tail.length===1&&this.live?.fast?.stroke.points===tail[0].points)}
 append(prev,next){const x=this.ctx,v=next.view;x.setTransform(v.sx,0,0,v.sy,v.tx,v.ty);for(const s of next.strokes.slice(prev.strokes.length)){if(!this.live?.commitTo(x,next.page,s,next.w,next.h,v))this.drawStroke(x,s)}this.painted=next;this.previewView=next;this.previewDirty=false;this.clearOverlay()}
 paintSync(t){const x=this.ctx,v=t.view;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,t.w,t.h);x.setTransform(v.sx,0,0,v.sy,v.tx,v.ty);this.drawPageStrokes(x,t.strokes);this.painted=t;this.previewView=t;this.previewDirty=false;this.clearOverlay()}
 start(target){
  const prev=this.painted,changed=!this.previewDirty&&sameView(prev,target)?changedStrokes(prev.strokes,target.strokes):null,tiles=tilesFor(target.w,target.h,target.view,changed);
  if(!tiles.length){this.painted=target;this.previewView=target;this.previewDirty=false;this.clearOverlay();this.settle();return}
  const id=++this.seq,job=this.job={id,target,tiles,full:changed===null,start:performance.now()};this.stats.rebuilds++;
  const fallback=()=>{if(this.job!==job||job.fallingBack)return;job.fallingBack=true;this.stats.fallbackJobs++;this.workerDisabled=true;this.worker?.terminate();this.worker=null;this.known.clear();renderTiles({tiles,strokes:target.strokes,view:target.view},this.makeCanvas,this.resolvePhoto,{yieldFrame:()=>new Promise(r=>setTimeout(r,0)),isCanceled:()=>this.job!==job,draw:this.drawStroke}).then(result=>{if(result)this.complete(job,result.map(({canvas,...t})=>({...t,bitmap:canvas})))},e=>{console.error('Ink rebuild failed',e);if(this.job===job){this.job=null;this.desired=null;this.settle()}})};
  if(this.workerDisabled||typeof OffscreenCanvas==='undefined'){fallback();return}
  try{if(!this.worker)this.worker=this.workerFactory();this.worker.onmessage=({data:m})=>{if(m.id!==id||this.job!==job){for(const t of m.tiles||[])t.bitmap.close?.();return}if(m.error){console.warn('Ink worker fallback:',m.error);fallback();return}this.complete(job,m.tiles)};this.worker.onerror=fallback;
   const ids=target.strokes.map(s=>{let id=this.ids.get(s);if(!id){id=this.nextId++;this.ids.set(s,id)}return id}),added=[];for(let i=0;i<ids.length;i++)if(!this.known.has(ids[i]))added.push([ids[i],target.strokes[i]]);
   this.worker.postMessage({id,tiles,view:target.view,ids,added});this.known=new Set(ids);this.stats.workerJobs++;
  }catch(e){fallback()}
 }
 complete(job,tiles){if(this.job!==job){for(const t of tiles)t.bitmap.close?.();return}this.job=null;this.stats.tiles+=tiles.length;this.stats.lastMs=performance.now()-job.start;const t=job.target,next=this.desired;
  if(next&&sameView(t,next)&&this.canvas.width===t.w&&this.canvas.height===t.h&&(!this.previewDirty||job.full)){const x=this.ctx;x.setTransform(1,0,0,1,0,0);for(const a of tiles){x.clearRect(a.x,a.y,a.w,a.h);x.drawImage(a.bitmap,a.x,a.y)}this.painted=t;this.previewView=t;this.previewDirty=false;this.clearOverlay()}
  for(const a of tiles){if(a.bitmap.close)a.bitmap.close();else a.bitmap.width=a.bitmap.height=1}
  if(next&&this.painted!==next){if(!this.previewDirty&&sameView(this.painted,next)&&prefix(this.painted.strokes,next.strokes)&&!next.strokes.slice(this.painted.strokes.length).some(s=>s.tool==='photo')&&this.cheapAppend(this.painted,next))this.append(this.painted,next);else this.start(next)}
  this.settle();this.onReady();
 }
}
