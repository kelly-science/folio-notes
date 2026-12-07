// Page-space geometry is independent of backing-store pixels. Bound memory on low-end devices.
export function inkDimensions(w,h,cssScale,dpr=1){
 if(![w,h,cssScale,dpr].every(n=>Number.isFinite(n)&&n>0))return {width:1,height:1};
 const scale=Math.min(Math.max(1.25,cssScale*dpr),4096/Math.max(w,h),Math.sqrt(10_000_000/(w*h)));
 return {width:Math.max(1,Math.floor(w*scale)),height:Math.max(1,Math.floor(h*scale))};
}
// Paint in the destination's pixel space rather than enlarging the editor bitmap.
export function paintProjectedPage(ctx,{background,page,docType,stroke,dx,dy,dw,dh,drawPageStrokes,drawStroke,paperDraw,committed,committedOrigin}){
 if(!page||dw<=0||dh<=0)return;
 ctx.save();ctx.beginPath();ctx.rect(dx,dy,dw,dh);ctx.clip();
 ctx.fillStyle='#fff';ctx.fillRect(dx,dy,dw,dh);
 if(docType==='pdf')ctx.drawImage(background,dx,dy,dw,dh);
 ctx.setTransform(dw/page.width,0,0,dh/page.height,dx,dy);
 if(docType!=='pdf')paperDraw(ctx,page.width,page.height,page.paper);
 if(committed&&committedOrigin){ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(committed,...committedOrigin);ctx.setTransform(dw/page.width,0,0,dh/page.height,dx,dy)}
 else if(committed)ctx.drawImage(committed,0,0,page.width,page.height);else drawPageStrokes(ctx,page.strokes);if(stroke&&stroke.tool!=='eraser')drawStroke(ctx,stroke);
 ctx.restore();
}
