import {grainCoverage} from './ink-v0.1.16.js';
export const FAST_PENCIL_BRUSH='grain-v3';
// A fixed-distance pigment brush: input frequency does not control opacity.
// Each cursor advances only through new samples. Replaying saved geometry uses
// exactly the same sequence of stamps, including pressure interpolation.
export function pencilCursor(){return {count:0,remaining:0,last:null,dabs:0}}
export function acceptPencilPoint(a,b,scale=1){return !a||Math.hypot(a.x-b.x,a.y-b.y)>=Math.max(.12,.45/Math.max(.05,scale))||Math.abs((a.p??.5)-(b.p??.5))>=.035}
export function advancePencil(s,state,emit){
 const p=s.points,step=Math.max(.32,(s.width||1)*.22),pressure=q=>s.pressure?Math.min(1,Math.max(0,q.p??.5)):.65;
 const dab=(x,y,q)=>{state.dabs++;emit(x,y,q)};
 for(let i=state.count;i<p.length;i++){
  const b=p[i],q=pressure(b),a=state.last;
  if(!a){dab(b.x,b.y,q);state.remaining=step}
  else{const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d>0){let at=state.remaining;while(at<=d+1e-9){const t=Math.min(1,at/d);dab(a.x+dx*t,a.y+dy*t,pressure(a)+(q-pressure(a))*t);at+=step}state.remaining=at-d}}
  state.last=b;state.count=i+1;
 }
 return state;
}
const stamps=new Map(),SIZE=128;
function stamp(ctx,color){let c=stamps.get(color);if(c){stamps.delete(color);stamps.set(color,c);return c}
 c=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(SIZE,SIZE):ctx.canvas.ownerDocument.createElement('canvas');c.width=c.height=SIZE;
 const x=c.getContext('2d');x.fillStyle=color;x.fillRect(0,0,SIZE,SIZE);const data=x.getImageData(0,0,SIZE,SIZE);
 for(let y=0;y<SIZE;y++)for(let i=0;i<SIZE;i++){const r=Math.hypot((i+.5-SIZE/2)/(SIZE/2),(y+.5-SIZE/2)/(SIZE/2)),edge=Math.max(0,Math.min(1,(1-r)*3));data.data[(y*SIZE+i)*4+3]=Math.round(255*edge*grainCoverage(i,y,true))}
 x.putImageData(data,0,0);stamps.set(color,c);if(stamps.size>24)stamps.delete(stamps.keys().next().value);return c;
}
export function paintPencil(ctx,s,state=pencilCursor()){
 if(!s.points?.length)return state;
 const image=stamp(ctx,s.color),alpha=Math.max(0,Math.min(1,s.opacity??.65));ctx.save();try{
 advancePencil(s,state,(x,y,p)=>{const d=(s.width||1)*(s.pressure?.55+.9*p:1);ctx.globalAlpha=alpha*(.035+.47*p**1.25);ctx.drawImage(image,x-d/2,y-d/2,d,d)});
 }finally{ctx.restore()}return state;
}
