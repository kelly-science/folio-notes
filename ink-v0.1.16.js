// All geometry is in document coordinates; no bitmap ink is stored.
export const SAVE_IDLE=1500,SAVE_MAX=8000,BACKUP_IDLE=12000,BACKUP_MAX=60000,BACKUP_MIN=30000;
export function batchDelay(first,last,now,idle,max,notBefore=0){return Math.max(0,Math.max(notBefore,Math.min(last+idle,first+max))-now)}
export const defaults={pen:{width:3,tip:'round',ink:'fountain',opacity:1},highlighter:{width:3,tip:'round',opacity:.32},pencil:{width:3,tip:'round',opacity:.65},eraser:{width:20}};
export function readInkSettings(raw){const out=structuredClone(defaults);for(const key of Object.keys(out)){const s=raw?.[key];if(!s)continue;const w=Number(s.width),a=Number(s.opacity);if(Number.isFinite(w))out[key].width=key==='eraser'?Math.min(80,Math.max(4,w)):Math.min(18,Math.max(.5,w));if(Number.isFinite(a))out[key].opacity=Math.min(1,Math.max(.1,a));if(['round','chisel'].includes(s.tip)&&key!=='pencil')out[key].tip=s.tip;if(key==='pen'&&['ballpoint','fountain','gel'].includes(s.ink))out[key].ink=s.ink}return out}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function segmentDistance(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)}
function simplify(p,eps){if(p.length<=2)return p;let k=0,max=eps;for(let i=1;i<p.length-1;i++){const d=segmentDistance(p[i],p[0],p.at(-1));if(d>max){max=d;k=i}}if(!k)return [p[0],p.at(-1)];return [...simplify(p.slice(0,k+1),eps).slice(0,-1),...simplify(p.slice(k),eps)]}
const dot=(a,b,c)=>{const x=a.x-b.x,y=a.y-b.y,u=c.x-b.x,v=c.y-b.y;return (x*u+y*v)/(Math.hypot(x,y)*Math.hypot(u,v)||1)};
const pathLength=p=>p.slice(1).reduce((s,q,i)=>s+distance(q,p[i]),0);
// Conservative single-stroke recognition. Small handwriting and imperfect shapes are retained.
export function recognizeShape(input){if(input.length<4)return null;const p=input.length>500?input.filter((_,i)=>i%Math.ceil(input.length/500)===0||i===input.length-1):input;const xs=p.map(q=>q.x),ys=p.map(q=>q.y),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y,d=Math.hypot(w,h),length=pathLength(p),gap=distance(p[0],p.at(-1));if(d<32||!length)return null;
 const pt=(x,y)=>({x,y,p:.5});const clean=(kind,points)=>({kind,points:points.map(q=>pt(q.x,q.y))});
 if(gap/d>.85&&length/gap<1.12&&p.every(q=>segmentDistance(q,p[0],p.at(-1))<Math.max(2,d*.045)))return clean('line',[p[0],p.at(-1)]);
 if(gap>d*.16||Math.min(w,h)<18)return null;
 const closed=[...p.slice(0,-1),p[0]];let far=1;for(let i=2;i<closed.length-1;i++)if(distance(closed[0],closed[i])>distance(closed[0],closed[far]))far=i;
 let verts=[...simplify(closed.slice(0,far+1),d*.065).slice(0,-1),...simplify(closed.slice(far),d*.065).slice(0,-1)];
 // The stroke may begin halfway along an edge; remove nearly collinear vertices.
 for(let i=0;i<verts.length&&verts.length>3;){const a=verts[(i+verts.length-1)%verts.length],b=verts[i],c=verts[(i+1)%verts.length];if(dot(a,b,c)<-.92){verts.splice(i,1);i=0}else i++}
 const convex=verts.length>=3&&verts.every((b,i)=>{const a=verts[(i+verts.length-1)%verts.length],c=verts[(i+1)%verts.length];const cross=(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x);return Math.sign(cross)===Math.sign((verts[1].x-verts[0].x)*(verts[2].y-verts[1].y)-(verts[1].y-verts[0].y)*(verts[2].x-verts[1].x))});
 if(convex&&verts.length===3&&verts.every((b,i)=>Math.abs(dot(verts[(i+2)%3],b,verts[(i+1)%3]))<.94))return clean('triangle',[...verts,verts[0]]);
 if(convex&&verts.length===4&&verts.every((b,i)=>Math.abs(dot(verts[(i+3)%4],b,verts[(i+1)%4]))<.26)){
   // Fit a rotated rectangle: average opposite edges and project onto orthogonal axes.
   const [a,b,c,e]=verts,dx=(b.x-a.x+c.x-e.x)/2,dy=(b.y-a.y+c.y-e.y)/2,mag=Math.hypot(dx,dy);if(mag>1){const u={x:dx/mag,y:dy/mag},v={x:-u.y,y:u.x},us=verts.map(q=>q.x*u.x+q.y*u.y),vs=verts.map(q=>q.x*v.x+q.y*v.y),lo=Math.min(...us),hi=Math.max(...us),bot=Math.min(...vs),top=Math.max(...vs);const corners=[[lo,bot],[hi,bot],[hi,top],[lo,top],[lo,bot]].map(([i,j])=>pt(i*u.x+j*v.x,i*u.y+j*v.y));return clean('rectangle',corners)}
 }
 // Compare against an ellipse; require a full turn and enough perimeter samples.
 if(p.length>=12){const cx=x+w/2,cy=y+h/2,rx=w/2,ry=h/2;let err=0,turn=0,prev=null;for(const q of p){const a=(q.x-cx)/rx,b=(q.y-cy)/ry,t=Math.atan2(b,a);err+=Math.abs(Math.hypot(a,b)-1);if(prev!==null)turn+=Math.atan2(Math.sin(t-prev),Math.cos(t-prev));prev=t}if(err/p.length<.12&&Math.abs(turn)>5.2&&Math.abs(turn)<7.1){const circle=Math.abs(w-h)/Math.max(w,h)<.13,r=circle?(rx+ry)/2:rx,s=circle?r:ry;return clean(circle?'circle':'ellipse',Array.from({length:73},(_,i)=>pt(cx+r*Math.cos((i%72)*Math.PI/36),cy+s*Math.sin((i%72)*Math.PI/36))))}}
 return null;
}
function polygon(c,p){c.moveTo(p[0].x,p[0].y);for(let i=1;i<p.length;i++)c.lineTo(p[i].x,p[i].y);c.closePath()}
function hull(p){p=[...p].sort((a,b)=>a.x-b.x||a.y-b.y);const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);const half=list=>{let h=[];for(const q of list){while(h.length>1&&cross(h.at(-2),h.at(-1),q)<=0)h.pop();h.push(q)}return h};return [...half(p).slice(0,-1),...half([...p].reverse()).slice(0,-1)]}
// Grain is anchored in page coordinates, not screen pixels. Two reusable pigment
// patterns render a sparse edge and denser pressure-dependent center. No random
// calls during drawing, no per-stroke bitmaps, and no external texture assets.
export const LEGACY_PENCIL_BRUSH='grain-v1',PENCIL_BRUSH='grain-v2';
const grainSize=128,grainScale=.55,grainCache=new Map();
function grainNoise(x,y,seed){let n=Math.imul(x+71,0x1f123bb5)^Math.imul(y+137,0x5f356495)^seed;n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296}
export function grainCoverage(x,y,core=false){x=((x%grainSize)+grainSize)%grainSize;y=((y%grainSize)+grainSize)%grainSize;const fine=grainNoise(x,y,0x12345),tooth=grainNoise(x>>1,y>>1,0x723456),coarse=grainNoise(x>>2,y>>2,0x139876);const value=.49*fine+.36*tooth+.15*coarse;const threshold=core?.20:.39;return value<=threshold?0:Math.min(1,(value-threshold)/(core?.34:.33))}
function pigmentTiles(c,color){let tiles=grainCache.get(color);if(tiles){grainCache.delete(color);grainCache.set(color,tiles);return tiles}const doc=c.canvas?.ownerDocument??globalThis.document;if(!doc&&!globalThis.OffscreenCanvas)return null;tiles=[false,true].map(core=>{const tile=doc?doc.createElement('canvas'):new OffscreenCanvas(grainSize,grainSize);tile.width=tile.height=grainSize;const t=tile.getContext('2d');t.fillStyle=color;t.fillRect(0,0,grainSize,grainSize);const data=t.getImageData(0,0,grainSize,grainSize);for(let y=0;y<grainSize;y++)for(let x=0;x<grainSize;x++){const i=(y*grainSize+x)*4+3;data.data[i]=Math.round(data.data[i]*grainCoverage(x,y,core))}t.putImageData(data,0,0);return tile});grainCache.set(color,tiles);if(grainCache.size>24)grainCache.delete(grainCache.keys().next().value);return tiles}
const contextPatterns=new WeakMap();
function pigmentPatterns(c,color){let map=contextPatterns.get(c);if(!map){map=new Map();contextPatterns.set(c,map)}if(map.has(color)){const p=map.get(color);map.delete(color);map.set(color,p);return p}const tiles=pigmentTiles(c,color);if(!tiles)return null;const Matrix=c.canvas?.ownerDocument?.defaultView?.DOMMatrix??globalThis.DOMMatrix;const patterns=tiles.map(tile=>{const pattern=c.createPattern(tile,'repeat');if(!pattern||!Matrix||!pattern.setTransform)return null;pattern.setTransform(new Matrix([grainScale,0,0,grainScale,0,0]));return pattern});if(patterns.some(p=>!p))return null;map.set(color,patterns);if(map.size>24)map.delete(map.keys().next().value);return patterns}
function roundPath(c,p,radius,start=0){for(let i=start;i<p.length;i++){const q=p[i],r=radius(q);c.moveTo(q.x+r,q.y);c.arc(q.x,q.y,r,0,Math.PI*2);if(i){const a=p[i-1],ar=radius(a),d=distance(a,q);if(d>.0001){const nx=-(q.y-a.y)/d,ny=(q.x-a.x)/d;polygon(c,[{x:a.x+nx*ar,y:a.y+ny*ar},{x:a.x-nx*ar,y:a.y-ny*ar},{x:q.x-nx*r,y:q.y-ny*r},{x:q.x+nx*r,y:q.y+ny*r}])}}}}
// Only the active pencil holds incremental Path2D geometry; completed strokes
// use the committed canvas cache instead. Single fills preserve pigment opacity.
const livePencilPaths=new WeakMap();
function drawGrainPencil(c,s){
 const patterns=pigmentPatterns(c,s.color);if(!patterns)return false;
 const pressure=q=>s.pressure?Math.max(0,Math.min(1,q.p??.5)):.65;
 const radius=q=>s.width/2*(s.pressure?.55+.85*pressure(q):1),radii=[radius,q=>radius(q)*(.35+.55*pressure(q))];
 const alpha=Math.max(0,Math.min(1,s.opacity??.45));
 // Pointer strokes have an id and before snapshot; neither is persisted.
 const Path=globalThis.Path2D;let state=null;
 if(Path&&s.id!==undefined&&s.before){
  state=livePencilPaths.get(s);
  if(!state||state.points!==s.points||state.count>s.points.length){state={points:s.points,count:0,paths:[new Path(),new Path()]};livePencilPaths.set(s,state)}
  for(let i=0;i<2;i++)roundPath(state.paths[i],s.points,radii[i],state.count);
  state.count=s.points.length;
 }
 c.save();try{for(let i=0;i<2;i++){c.fillStyle=patterns[i];c.globalAlpha=alpha*(i===0?.4:.6);if(state)c.fill(state.paths[i]);else{c.beginPath();roundPath(c,s.points,radii[i]);c.fill()}}}finally{c.restore()}return true
}
// Pressure bands are unions, not repeated dabs. A stationary stylus cannot
// darken the same stroke simply by producing more samples. Completed geometry
// is cached by the existing renderer; active paths append only new samples.
const pressurePaths=new WeakMap();
export const pencilPressure=q=>Math.max(0,Math.min(1,Number.isFinite(q.p)?q.p:.5));
const pressureBands=[.18,.36,.54,.72,.90];
export function pressureSegment(a,b,level,pressure=pencilPressure){
 const x=pressure(a),y=pressure(b);if(x<level&&y<level)return null;
 const at=t=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,p:x+(y-x)*t});
 return [x<level?at((level-x)/(y-x)):a,y<level?at((level-x)/(y-x)):b];
}
function drawPressurePencil(c,s){
 const patterns=pigmentPatterns(c,s.color);if(!patterns)return false;
 const pressure=s.pressure?pencilPressure:()=>.65;
 const radius=q=>s.width/2*(s.pressure?.55+.85*pressure(q):1);
 const core=q=>radius(q)*(.35+.55*pressure(q));
 const specs=[{radius,pattern:0,alpha:.22},{radius:core,pattern:1,alpha:.12},...pressureBands.map(level=>({radius:core,pattern:1,alpha:.15,level}))];
 const alpha=Math.max(0,Math.min(1,s.opacity??.65)),Path=globalThis.Path2D;
 let state=Path&&s.id!==undefined&&s.before?pressurePaths.get(s):null;
 if(!state||state.points!==s.points||state.count>s.points.length){state={points:s.points,count:0,paths:Path?specs.map(()=>new Path()):null};if(Path&&s.id!==undefined&&s.before)pressurePaths.set(s,state)}
 c.save();try{for(let i=0;i<specs.length;i++){
  const spec=specs[i],path=state.paths?.[i]||c;if(!state.paths)c.beginPath();
  if(spec.level===undefined)roundPath(path,s.points,spec.radius,state.count);
  else for(let j=state.count;j<s.points.length;j++){
   const b=s.points[j],a=s.points[j-1]||b,part=pressureSegment(a,b,spec.level,pressure);
   if(part)roundPath(path,part,spec.radius);
  }
  c.fillStyle=patterns[spec.pattern];c.globalAlpha=alpha*spec.alpha;
  if(state.paths)c.fill(path);else c.fill();
 }state.count=s.points.length}finally{c.restore()}return true;
}
// Swept circular object eraser. All dimensions are page points, not screen pixels.
export function eraserDiameter(value){const n=Number(value);return Number.isFinite(n)?Math.max(4,Math.min(80,n)):20}
export function eraserFootprint(p,diameter,w,h){const d=eraserDiameter(diameter);return {left:100*p.x/w,top:100*p.y/h,width:100*d/w,height:100*d/h}}
const cross2=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
function segmentsMeet(a,b,c,d){const o=[cross2(a,b,c),cross2(a,b,d),cross2(c,d,a),cross2(c,d,b)];return o[0]*o[1]<=0&&o[2]*o[3]<=0&&Math.max(Math.min(a.x,b.x),Math.min(c.x,d.x))<=Math.min(Math.max(a.x,b.x),Math.max(c.x,d.x))&&Math.max(Math.min(a.y,b.y),Math.min(c.y,d.y))<=Math.min(Math.max(a.y,b.y),Math.max(c.y,d.y))}
function segmentsDistance(a,b,c,d){return segmentsMeet(a,b,c,d)?0:Math.min(segmentDistance(a,c,d),segmentDistance(b,c,d),segmentDistance(c,a,b),segmentDistance(d,a,b))}
function polyHit(poly,a,b,r){if(poly.length<3)return false;const inside=p=>{const o=poly.map((q,i)=>cross2(q,poly[(i+1)%poly.length],p));return o.every(v=>v>=0)||o.every(v=>v<=0)};return inside(a)||inside(b)||poly.some((q,i)=>segmentsDistance(a,b,q,poly[(i+1)%poly.length])<=r)}
export function eraseStrokeHit(s,a,b,diameter,textBounds){
 const p=s.points,r=eraserDiameter(diameter)/2,w=s.width||1;if(!p?.length||s.tool==='photo')return false;
 if(s.tool==='text'){const t=textBounds;if(!t)return false;return polyHit([{x:t.x,y:t.y},{x:t.x+t.w,y:t.y},{x:t.x+t.w,y:t.y+t.h},{x:t.x,y:t.y+t.h}],a,b,r)}
 if(s.tool==='line'||s.tool==='rect'){const u=p[0],v=p.at(-1),q=s.tool==='rect'?[u,{x:v.x,y:u.y},v,{x:u.x,y:v.y},u]:[u,v];return q.slice(1).some((t,i)=>segmentsDistance(a,b,q[i],t)<=r+w/2)}
 const highlight=s.tool==='highlighter',pencil=s.tool==='pencil',chisel=s.tip==='chisel'&&!pencil;
 const radius=q=>w*(highlight?2:.5)*(s.pressure&&!highlight&&s.ink!=='ballpoint'?(pencil?((s.brush===PENCIL_BRUSH||s.brush===LEGACY_PENCIL_BRUSH)?.55+.85*pencilPressure(q):.55+.9*pencilPressure(q)):.35+1.05*pencilPressure(q)):1);
 const nib=q=>{const z=radius(q),k=Math.SQRT1_2;return [[-z*.94,-z*.28],[z*.94,-z*.28],[z*.94,z*.28],[-z*.94,z*.28]].map(([x,y])=>({x:q.x+k*(x-y),y:q.y+k*(x+y)}))};
 if(chisel){let previous=nib(p[0]);if(polyHit(previous,a,b,r))return true;for(let i=1;i<p.length;i++){const next=nib(p[i]);if(polyHit(hull([...previous,...next]),a,b,r))return true;previous=next}return false}
 for(let i=0;i<p.length;i++){const q=p[i],qr=radius(q);if(segmentDistance(q,a,b)<=r+qr)return true;if(i){const u=p[i-1],ur=radius(u),d=distance(u,q);if(d){const nx=-(q.y-u.y)/d,ny=(q.x-u.x)/d;if(polyHit([{x:u.x+nx*ur,y:u.y+ny*ur},{x:u.x-nx*ur,y:u.y-ny*ur},{x:q.x-nx*qr,y:q.y-ny*qr},{x:q.x+nx*qr,y:q.y+ny*qr}],a,b,r))return true}}}return false;
}
// Single fill per stroke keeps translucent ink consistent, even at overlapping sample points.
export function drawStyledInk(c,s){const p=s.points;if(!p?.length)return;if(s.tool==='pencil'&&((s.brush===PENCIL_BRUSH&&drawPressurePencil(c,s))||(s.brush===LEGACY_PENCIL_BRUSH&&drawGrainPencil(c,s))))return;const highlight=s.tool==='highlighter',pencil=s.tool==='pencil',ink=s.ink||'fountain',width=s.width*(highlight?4:1),alpha=highlight?(s.opacity??.32):pencil?(s.opacity??.45):ink==='gel'?.88:1;
 const radius=q=>width/2*(s.pressure&&!highlight&&ink!=='ballpoint'?(pencil?.55+.9*(q.p??.5):.35+1.05*(q.p??.5)):1);
 c.save();c.fillStyle=s.color;c.globalAlpha=alpha;c.beginPath();
 if(s.tip==='chisel'&&!pencil){const nib=q=>{const r=radius(q),a=r*.94,b=r*.28,k=Math.SQRT1_2;return [[-a,-b],[a,-b],[a,b],[-a,b]].map(([x,y])=>({x:q.x+k*(x-y),y:q.y+k*(x+y)}))};let prev=nib(p[0]);polygon(c,prev);for(let i=1;i<p.length;i++){const next=nib(p[i]);polygon(c,hull([...prev,...next]));prev=next}}
 else{roundPath(c,p,radius)}
 c.fill();c.restore();
}
