// Render-only caches. Page strokes remain the authoritative editable data.
// Committed stroke objects are treated as immutable: edits replace objects.
export class CommittedInkCache {
 constructor(canvas,drawStroke,drawPageStrokes){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.drawStroke=drawStroke;this.drawPageStrokes=drawPageStrokes;this.invalidate()}
 invalidate(){this.page=null;this.previous=[];this.width=0;this.height=0;this.viewKey=null}
 sync(page,width,height,view=null){
  const c=this.canvas,x=this.ctx,strokes=page.strokes;
  const resize=c.width!==width||c.height!==height;
  if(resize){c.width=width;c.height=height}
  const viewKey=view?JSON.stringify(view):null;
  const samePage=this.viewKey===viewKey&&!resize&&this.page===page&&this.width===width&&this.height===height&&this.pageW===page.width&&this.pageH===page.height;
  const prefix=samePage&&strokes.length>=this.previous.length&&this.previous.every((s,i)=>s===strokes[i]);
  if(prefix&&strokes.length===this.previous.length)return 'reuse';
  // Photos are always behind ink. Appending a photo requires correct layer order.
  const append=prefix&&!strokes.slice(this.previous.length).some(s=>s.tool==='photo');
  x.setTransform(1,0,0,1,0,0);if(!append)x.clearRect(0,0,width,height);
  if(view)x.setTransform(view.sx,0,0,view.sy,view.tx,view.ty);else x.setTransform(width/page.width,0,0,height/page.height,0,0);
  if(append){for(let i=this.previous.length;i<strokes.length;i++)this.drawStroke(x,strokes[i])}
  else this.drawPageStrokes(x,strokes);
  this.viewKey=viewKey;this.page=page;this.pageW=page.width;this.pageH=page.height;this.width=width;this.height=height;this.previous=strokes.slice();
  return append?'append':'rebuild';
 }
 release(){this.invalidate();this.canvas.width=this.canvas.height=1}
}
// Live ink is isolated from completed strokes. Clear only its previous bounds.
// Conservative margins cover pressure, chisel, highlight and antialiasing.
export class LiveInkLayer {
 constructor(canvas,drawStroke){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.drawStroke=drawStroke;this.previous=null;this.active=null;this.count=0;this.bounds=null}
 paint(page,stroke,width,height){
  const c=this.canvas,x=this.ctx;
  if(!stroke||stroke.tool==='eraser'){if(this.previous){x.setTransform(1,0,0,1,0,0);x.clearRect(...this.previous)}this.previous=null;this.active=null;this.count=0;this.bounds=null;return}
  const resized=c.width!==width||c.height!==height;
  if(resized){c.width=width;c.height=height;this.previous=null}
  const pts=stroke.points;if(!pts.length)return;
  // Incremental bounds for freehand strokes; line/rect endpoints can change.
  const reset=this.active!==stroke||this.count>pts.length||stroke.tool==='line'||stroke.tool==='rect';
  if(reset){this.bounds=[Infinity,Infinity,-Infinity,-Infinity];this.count=0}
  for(let i=this.count;i<pts.length;i++){const p=pts[i],b=this.bounds;b[0]=Math.min(b[0],p.x);b[1]=Math.min(b[1],p.y);b[2]=Math.max(b[2],p.x);b[3]=Math.max(b[3],p.y)}
  this.active=stroke;this.count=pts.length;
  const sx=width/page.width,sy=height/page.height,pad=Math.max(3,(stroke.width||1)*3),b=this.bounds;
  const left=Math.max(0,Math.floor((b[0]-pad)*sx)-2),top=Math.max(0,Math.floor((b[1]-pad)*sy)-2),right=Math.min(width,Math.ceil((b[2]+pad)*sx)+2),bottom=Math.min(height,Math.ceil((b[3]+pad)*sy)+2);
  x.setTransform(1,0,0,1,0,0);if(this.previous)x.clearRect(...this.previous);
  x.setTransform(sx,0,0,sy,0,0);this.drawStroke(x,stroke);this.previous=[left,top,Math.max(0,right-left),Math.max(0,bottom-top)];
 }
 release(){this.previous=null;this.active=null;this.count=0;this.bounds=null;this.canvas.width=this.canvas.height=1}
}
