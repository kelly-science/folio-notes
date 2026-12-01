// Page-space geometry shared by selection and gesture tests.
export function canMove(records,id,parent){
 const item=records.find(r=>r.id===id);if(!item||item.parent===parent||id===parent)return false;
 const seen=new Set([id]);let p=parent;
 while(p!==null){if(seen.has(p))return false;seen.add(p);const r=records.find(x=>x.id===p);if(!r||r.type!=='folder')return false;p=r.parent??null}
 return true;
}
export function strokeBounds(s,measure=(t,w)=>t.length*w*.65){
 const p=s.points;if(!p?.length)return null;const w=s.width||1;
 if(s.tool==='photo')return {x:Math.min(p[0].x,p[1].x),y:Math.min(p[0].y,p[1].y),w:Math.abs(p[1].x-p[0].x),h:Math.abs(p[1].y-p[0].y)};
 if(s.tool==='text')return {x:p[0].x,y:p[0].y,w:Math.max(1,measure(s.text,w)),h:w*1.2};
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 for(const q of p){minX=Math.min(minX,q.x);minY=Math.min(minY,q.y);maxX=Math.max(maxX,q.x);maxY=Math.max(maxY,q.y)}
 const pad=s.tool==='highlighter'?2*w:s.pressure?w*.7:w/2;
 return {x:minX-pad,y:minY-pad,w:maxX-minX+2*pad,h:maxY-minY+2*pad};
}
export function selectionBounds(strokes,measure){const b=strokes.map(s=>strokeBounds(s,measure)).filter(Boolean);if(!b.length)return null;const x=Math.min(...b.map(r=>r.x)),y=Math.min(...b.map(r=>r.y));return {x,y,w:Math.max(1,...b.map(r=>r.x+r.w-x)),h:Math.max(1,...b.map(r=>r.y+r.h-y))}}
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
function onSegment(a,b,p){return Math.abs(cross(a,b,p))<1e-7&&p.x>=Math.min(a.x,b.x)-1e-7&&p.x<=Math.max(a.x,b.x)+1e-7&&p.y>=Math.min(a.y,b.y)-1e-7&&p.y<=Math.max(a.y,b.y)+1e-7}
export function contains(poly,p){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if(onSegment(a,b,p))return true;if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside}return inside}
function intersects(a,b,c,d){const u=cross(a,b,c),v=cross(a,b,d),w=cross(c,d,a),z=cross(c,d,b);return (u*v<0&&w*z<0)||onSegment(a,b,c)||onSegment(a,b,d)||onSegment(c,d,a)||onSegment(c,d,b)}
function outline(r){return [{x:r.x,y:r.y},{x:r.x+r.w,y:r.y},{x:r.x+r.w,y:r.y+r.h},{x:r.x,y:r.y+r.h},{x:r.x,y:r.y}]}
export function lassoHits(s,poly,measure){if(poly.length<3||!s.points?.length)return false;const b=strokeBounds(s,measure);const q=selectionBounds([{points:poly,width:0.0001}]);if(b.x>q.x+q.w||b.y>q.y+q.h||q.x>b.x+b.w||q.y>b.y+b.h)return false;
 let p=s.points;if(s.tool==='text'||s.tool==='photo')p=outline(b);if(s.tool==='rect'){const a=p[0],z=p.at(-1);p=outline({x:Math.min(a.x,z.x),y:Math.min(a.y,z.y),w:Math.abs(a.x-z.x),h:Math.abs(a.y-z.y)})}
 if(p.some(v=>contains(poly,v)))return true;
 if((s.tool==='text'||s.tool==='photo')&&poly.some(v=>v.x>=b.x&&v.x<=b.x+b.w&&v.y>=b.y&&v.y<=b.y+b.h))return true;
 for(let i=1;i<p.length;i++)for(let j=0;j<poly.length;j++)if(intersects(p[i-1],p[i],poly[j],poly[(j+1)%poly.length]))return true;
 return false;
}
export function transformStroke(s,anchor,scale,dx=0,dy=0){return {...s,width:s.width*scale,points:s.points.map(p=>({...p,x:anchor.x+(p.x-anchor.x)*scale+dx,y:anchor.y+(p.y-anchor.y)*scale+dy}))}}
export function resizeFactor(anchor,from,to,min=.1,max=10){const x=from.x-anchor.x,y=from.y-anchor.y;return Math.max(min,Math.min(max,((to.x-anchor.x)*x+(to.y-anchor.y)*y)/(x*x+y*y||1)))}
export function pinchGeometry(a,b){return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}}
