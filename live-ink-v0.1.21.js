import {LiveInkLayer} from './ink-cache-v0.1.14.js';
import {FAST_PENCIL_BRUSH,pencilCursor,paintPencil} from './pencil-v0.1.21.js';
export class IncrementalLiveInk extends LiveInkLayer{
 constructor(canvas,draw){super(canvas,draw);this.fast=null;this.samples=0}
 clearFast(){if(!this.fast)return;this.ctx.setTransform(1,0,0,1,0,0);this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height);this.fast=null}
 paint(page,stroke,w,h,view=null){
  if(stroke?.brush!==FAST_PENCIL_BRUSH||stroke.tool!=='pencil'){this.clearFast();return super.paint(page,stroke,w,h)}
  const v=view||{sx:w/page.width,sy:h/page.height,tx:0,ty:0},key=JSON.stringify(v),c=this.canvas,x=this.ctx;
  if(!this.fast||this.fast.stroke!==stroke||this.fast.key!==key||c.width!==w||c.height!==h||this.fast.cursor.count>stroke.points.length){
   this.clearFast();if(c.width!==w)c.width=w;if(c.height!==h)c.height=h;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,w,h);this.previous=null;this.active=null;this.count=0;this.bounds=null;this.fast={stroke,key,cursor:pencilCursor()};
  }
  const cursor=this.fast.cursor,before=cursor.count;x.setTransform(v.sx,0,0,v.sy,v.tx,v.ty);paintPencil(x,stroke,cursor);this.samples+=cursor.count-before;
 }
 // Transfer the actual completed live raster rather than replaying a long stroke.
 commitTo(ctx,page,stroke,w,h,view=null){
  const f=this.fast;if(!f||f.stroke.points!==stroke.points||stroke.brush!==FAST_PENCIL_BRUSH)return false;
  this.paint(page,f.stroke,w,h,view);ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(this.canvas,0,0);ctx.restore();return true;
 }
 release(){this.fast=null;super.release()}
}
