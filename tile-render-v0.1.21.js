import {strokeBounds} from './interactions-v0.1.9.js';
import {drawStroke} from './stroke-render-v0.1.21.js';
export const TILE=512;
export const viewFor=(page,w,h,view)=>view||{sx:w/page.width,sy:h/page.height,tx:0,ty:0};
const boundsCache=new WeakMap();
export function pixelBounds(s,v){let b=boundsCache.get(s);if(!b){b=strokeBounds(s,(t,w)=>t.length*w*1.2);if(b)boundsCache.set(s,b)}if(!b)return null;
 const pad=4+Math.ceil((s.width||1)*.1*Math.max(v.sx,v.sy));return {x:Math.floor(b.x*v.sx+v.tx-pad),y:Math.floor(b.y*v.sy+v.ty-pad),r:Math.ceil((b.x+b.w)*v.sx+v.tx+pad),b:Math.ceil((b.y+b.h)*v.sy+v.ty+pad)};
}
export function tilesFor(w,h,v,changed=null){const tiles=[];const bounds=changed?.map(s=>pixelBounds(s,v)).filter(Boolean);for(let y=0;y<h;y+=TILE)for(let x=0;x<w;x+=TILE){const t={x,y,w:Math.min(TILE,w-x),h:Math.min(TILE,h-y)};if(!bounds||bounds.some(b=>overlap(b,t)))tiles.push(t)}return tiles}
const overlap=(b,t)=>b.x<t.x+t.w&&b.r>t.x&&b.y<t.y+t.h&&b.b>t.y;
export function changedStrokes(previous,next){const a=new Set(previous),b=new Set(next),commonA=previous.filter(s=>b.has(s)),commonB=next.filter(s=>a.has(s));if(commonA.some((s,i)=>s!==commonB[i]))return null;return [...previous.filter(s=>!b.has(s)),...next.filter(s=>!a.has(s))]}
export async function renderTiles({tiles,strokes,view},makeCanvas,resolvePhoto,{yieldFrame=async()=>{},isCanceled=()=>false,draw=drawStroke}={}){
 const ordered=[...strokes.filter(s=>s.tool==='photo'),...strokes.filter(s=>s.tool!=='photo')];
 const indexed=ordered.map(s=>[s,pixelBounds(s,view)]),result=[];let start=performance.now();
 for(const t of tiles){if(isCanceled())return null;const canvas=makeCanvas(t.w,t.h),ctx=canvas.getContext('2d');ctx.setTransform(view.sx,0,0,view.sy,view.tx-t.x,view.ty-t.y);
  for(const [s,b] of indexed){if(!b||!overlap(b,t))continue;if(isCanceled())return null;draw(ctx,s,resolvePhoto);if(performance.now()-start>8){await yieldFrame();start=performance.now()}}
  result.push({...t,canvas});await yieldFrame();
 }return result;
}
