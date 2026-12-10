import {renderTiles} from './tile-render-v0.1.21.js';
// Each cache owns its own worker. Stroke payloads are sent only once per object.
const records=new Map(),photos=new Map();
self.onmessage=async({data:m})=>{try{
 for(const [id,s] of m.added)records.set(id,s);const wanted=new Set(m.ids);for(const id of records.keys())if(!wanted.has(id))records.delete(id);
 const strokes=m.ids.map(id=>records.get(id));if(strokes.some(s=>!s))throw Error('Missing stroke data');
 const sources=new Set(strokes.filter(s=>s.tool==='photo').map(s=>s.src));for(const [src,im] of photos)if(!sources.has(src)){im.close();photos.delete(src)}
 for(const src of sources)if(!photos.has(src))photos.set(src,await createImageBitmap(await (await fetch(src)).blob()));
 const tiles=await renderTiles({...m,strokes},(w,h)=>new OffscreenCanvas(w,h),src=>photos.get(src));
 const result=tiles.map(({canvas,...t})=>({...t,bitmap:canvas.transferToImageBitmap()}));self.postMessage({id:m.id,tiles:result},result.map(t=>t.bitmap));
 }catch(e){self.postMessage({id:m.id,error:e.message||String(e)})}};
