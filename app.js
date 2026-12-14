import {drawStroke as renderStroke} from './stroke-render-v0.1.21.js';
import {recordSnapshot} from './save-snapshot-v0.1.21.js';
import {FAST_PENCIL_BRUSH,acceptPencilPoint} from './pencil-v0.1.21.js';
import {ProgressiveInkCache} from './progressive-ink-v0.1.21.js';
import {IncrementalLiveInk} from './live-ink-v0.1.21.js';
import {SAVE_IDLE,SAVE_MAX,BACKUP_IDLE,BACKUP_MAX,BACKUP_MIN,batchDelay,readInkSettings,recognizeShape,drawStyledInk,PENCIL_BRUSH,eraserDiameter,eraserFootprint,eraseStrokeHit} from './ink-v0.1.16.js';
import {inkDimensions,paintProjectedPage} from './rendering-v0.1.14.js';
import {VERSION,PDF_VERSION,VENDOR,assetURL,probeAsset,retryableEngineError,compareVersions,samplePDF} from './reliability-v0.1.33.js';
import {LaserInk,drawLaser} from './laser-v0.1.6.js';
import {canMove, strokeBounds, selectionBounds, lassoHits, transformStroke, resizeFactor, pinchGeometry} from './interactions-v0.1.9.js';
import {BACKUP_ROOT,writeLibrary,findLibraries,listSnapshots,readLibrary,unpackDocument} from './storage-backup-v0.1.33.js';
import {performDiskBackup,backupDeferred} from './backup-client-v0.1.33.js';
import {samplePageColor} from './eyedropper-v0.1.20.js';
const $=id=>document.getElementById(id), $$=s=>[...document.querySelectorAll(s)];
const paths={maximize:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',minimize:'<path d="M3 8h5V3m13 5h-5V3M8 21v-5H3m13 5v-5h5"/>',eyedropper:'<path d="m15 4 5 5m-7-3 3-3a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3l-3 3M14 8l4 4L8 22H3v-5z"/>',pencil:'<path d="m4 20 2-6L17 3l4 4-11 11-6 2zM14 6l4 4M6 14l4 4M3 22h10"/>',inkOptions:'<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="currentColor"/><circle cx="16" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="18" r="2" fill="currentColor"/>',photo:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="8" r="1.6"/><path d="m4 18 5-5 3 3 4-5 5 5"/>',filePlus:'<path d="M5 3h9l5 5v13H5zM14 3v5h5M9 14h6m-3-3v6"/>',laser:'<g transform="rotate(45 12 12)"><rect x="10" y="10" width="4" height="11" rx="1.5"/><path d="M10 13h4M12 3v4M6.5 5.5l2.5 2.5M17.5 5.5 15 8"/></g>',lasso:'<path stroke-dasharray="3 2" d="M6 16C-1 9 5 3 13 3s11 6 7 11-10 3-10 7"/><path d="m7 19 3 2 3-2"/>',duplicate:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V3H3v13h5m3-2h7m-3.5-3.5v7"/>',paste:'<rect x="5" y="5" width="14" height="16" rx="2"/><rect x="8" y="3" width="8" height="4" rx="1"/>',grip:'<path d="M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01" stroke-width="3"/>',monitor:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 17v4m-5 0h10"/>',book:'<path d="M4 3h13a2 2 0 0 1 2 2v16H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M7 3v14m-4 2a2 2 0 0 1 2-2h14"/>',plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h1M3 12h1M3 19h1"/>',star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z"/>',back:'<path d="m15 5-7 7 7 7"/>',chevron:'<path d="m9 5 7 7-7 7"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',undo:'<path d="m8 5-5 5 5 5M3 10h11a5 5 0 0 1 0 10"/>',redo:'<path d="m16 5 5 5-5 5m5-5H10a5 5 0 0 0 0 10"/>',share:'<path d="M12 15V3m-5 5 5-5 5 5M5 12H3v9h18v-9h-2"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',archive:'<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v11h14V9m-9 4h4"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="m10 3-.6 3-2 .9-2.6-1.5-2 3.4 2.2 2v2.4l-2.2 2 2 3.4 2.6-1.5 2 .9.6 3h4l.6-3 2-.9 2.6 1.5 2-3.4-2.2-2v-2.4l2.2-2-2-3.4-2.6 1.5-2-.9L14 3z"/>',hand:'<path d="M8 13V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-7 7h-2a5 5 0 0 1-4-2l-4-5a1.5 1.5 0 0 1 2-2l3 2"/>',pen:'<path d="m4 20 2-6L17 3l4 4-11 11-6 2zm10-14 4 4M3 22h18"/>',eraser:'<path d="m3 14 11-11 7 7-10 10H8zm5-5 7 7M11 20h10"/>',highlight:'<path d="m5 14 10-10 5 5-10 10H5zm0 5-2 2h10M12 7l5 5"/>',line:'<path d="M4 20 20 4"/>',square:'<rect x="4" y="4" width="16" height="16" rx="1"/>',text:'<path d="M4 5h16M12 5v15m-4 0h8M4 5v3m16-3v3"/>',stylus:'<path d="m4 20 3-7L18 2l4 4-11 11-7 3zm10-14 4 4M3 22h18"/><path d="m3 7 2 2 4-4"/>',folder:'<path d="M3 5h7l2 3h9v12H3z"/>',file:'<path d="M6 3h8l5 5v13H6zM14 3v6h5M9 13h7m-7 4h7"/>',trash:'<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>'};
const icon=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${paths[n]||paths.file}</svg>`; $$('[data-icon]').forEach(e=>{e.innerHTML=icon(e.dataset.icon);if(e.tagName==='BUTTON'&&e.title)e.setAttribute('aria-label',e.title)});
const uid=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2), clone=x=>structuredClone(x), now=()=>Date.now();
let db, records=[], folder=null, nav='documents', sort='date', view='grid', active=null, pageIndex=0, tabs=[], tool='pen', color='#171717', width=3, penOnly=localStorage.getItem('folio.penOnly')!=='false', zoom=1, fit=true, pageW=595,pageH=842, cssScale=1, renderVersion=0, pdfDoc=null,pdfId=null,pdfRendering=null, stroke=null, pan=null, history=[], future=[], saveQueue=Promise.resolve(), toastTimer, installEvent, busy=false;
const bg=$('backgroundCanvas'), ink=$('inkCanvas'), ctx=ink.getContext('2d'), bctx=bg.getContext('2d');
const laserCanvas=$('laserCanvas'),laserCtx=laserCanvas.getContext('2d'),laser=new LaserInk();
let laserFrame=0,laserTimer=0,laserOpacity=0,laserDirty=false;
function cancelLaserSchedule(){if(laserFrame)cancelAnimationFrame(laserFrame);laserFrame=0;clearTimeout(laserTimer);laserTimer=0}
function clearLaser(){cancelLaserSchedule();laser.clear();laserDirty=false;laserOpacity=0;laserCanvas.width=laserCanvas.height=1;laserCanvas.style.opacity='0';schedulePresentation()}
function paintLaser(){
  laserFrame=0;const t=performance.now(),alpha=laser.opacity(t);
  if(!alpha){clearLaser();return}
  if(laserCanvas.width!==ink.width||laserCanvas.height!==ink.height){laserCanvas.width=ink.width;laserCanvas.height=ink.height;laserDirty=true}
  if(laserDirty){laserCtx.clearRect(0,0,laserCanvas.width,laserCanvas.height);drawLaser(laserCtx,laser.paths,laserCanvas.width/pageW,laserCanvas.height/pageH,laserCanvas.width/pageW/Math.max(.05,cssScale));laserDirty=false}
  laserOpacity=alpha;laserCanvas.style.opacity=String(alpha);schedulePresentation();
  if(laser.fadeAt!==null){if(t<laser.fadeAt){clearTimeout(laserTimer);laserTimer=setTimeout(()=>{laserTimer=0;queueLaser()},Math.ceil(laser.fadeAt-t))}else queueLaser()}
}
function queueLaser(dirty=false){if(dirty)laserDirty=true;if(!laserFrame)laserFrame=requestAnimationFrame(paintLaser)}
function startLaser(e,p){if(!laser.begin(e.pointerId,p,performance.now()))return;clearTimeout(laserTimer);laserTimer=0;ink.setPointerCapture(e.pointerId);queueLaser(true)}
function moveLaser(e){e.preventDefault();const events=e.getCoalescedEvents?.()||[];laser.append(e.pointerId,(events.length?events:[e]).map(e=>point(e)));queueLaser(true)}
function finishLaser(e){const id=laser.pointer;if(id===null||e&&e.pointerId!==id)return false;const t=performance.now();if(e?.type==='pointercancel'||e?.type==='lostpointercapture'){laser.cancel(id,t)}else{if(e?.type==='pointerup')laser.append(id,[point(e)]);laser.end(id,t)}queueLaser(true);return true}
// Presentation is a local, read-only mirror of the page, saved ink and transient laser.
// No document bytes, snapshots or messages are sent to a network service.
let presentation=null, presentationFrame=0, presentationWatch=0, projectedInk=null,projectedLive=null;
function syncPresentationButton(){
  const b=$('present'),on=!!presentation;
  b.classList.toggle('presenting',on);b.setAttribute('aria-pressed',String(on));
  b.title=on?'Close external display':'Open external display';b.setAttribute('aria-label',b.title);
}
function stopPresentation(closeWindow=true){
  const previous=presentation;presentation=null;projectedInk?.release();projectedInk=null;projectedLive?.release();projectedLive=null;
  if(presentationFrame)cancelAnimationFrame(presentationFrame);presentationFrame=0;
  clearInterval(presentationWatch);presentationWatch=0;
  syncPresentationButton();
  if(closeWindow&&previous)try{if(!previous.win.closed)previous.win.close()}catch{}
}
function schedulePresentation(){
  if(!presentation||presentationFrame)return;
  presentationFrame=requestAnimationFrame(()=>{presentationFrame=0;paintPresentation()});
}
// Chrome overlays the real viewport; exclude its covered region from fit and presentation.
function coveredViewportTop(v){
  const bar=document.querySelector('.editor .toolbar');
  return Math.max(0,Math.min(v.clientHeight,(bar?.getBoundingClientRect().bottom??0)-v.getBoundingClientRect().top-v.clientTop));
}
function paintPresentation(){
  const p=presentation;if(!p)return;
  try{
    if(p.win.closed||p.win.document!==p.doc){stopPresentation(false);return}
    const {canvas,context:x}=p;
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    const dpr=Math.min(p.win.devicePixelRatio||1,2,4096/Math.max(w,h),Math.sqrt(10_000_000/(w*h)));
    const pw=Math.max(1,Math.round(w*dpr)),ph=Math.max(1,Math.round(h*dpr));
    if(canvas.width!==pw)canvas.width=pw;if(canvas.height!==ph)canvas.height=ph;
    x.setTransform(1,0,0,1,0,0);x.fillStyle='#292a2d';x.fillRect(0,0,pw,ph);
    // Never expose the library, dialogs or a partly rendered previous PDF page.
    if(!active||$('editor').hidden||$('paper').hidden||!bg.width||!ink.width)return;
    const v=$('viewport'),vr=v.getBoundingClientRect(),pr=$('paper').getBoundingClientRect();
    const covered=coveredViewportTop(v),vw=v.clientWidth,vh=v.clientHeight-covered;if(!vw||!vh||!pr.width||!pr.height)return;
    // Match the editor's visible region, preserving aspect ratio on other screens.
    const scale=Math.min(pw/vw,ph/vh),ox=(pw-vw*scale)/2,oy=(ph-vh*scale)/2;
    const left=pr.left-vr.left-v.clientLeft,top=pr.top-vr.top-v.clientTop-covered;
    x.save();x.beginPath();x.rect(ox,oy,vw*scale,vh*scale);x.clip();
    x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
    const dx=ox+left*scale,dy=oy+top*scale,dw=pr.width*scale,dh=pr.height*scale;
    const page=currentPage();
    if(!projectedInk){projectedLive=new IncrementalLiveInk(document.createElement('canvas'),drawStroke);projectedInk=new ProgressiveInkCache(document.createElement('canvas'),drawStroke,drawPageStrokes,{live:projectedLive,overlay:document.createElement('canvas'),resolvePhoto:getPhotoImage,onReady:schedulePresentation})}
    // Cache only the visible page region, at native projector pixel resolution.
    // Rebuild on pan/zoom/resize, but never on an unchanged live drawing frame.
    const leftPx=Math.max(0,Math.floor(Math.max(dx,ox))),topPx=Math.max(0,Math.floor(Math.max(dy,oy)));
    const rightPx=Math.min(pw,Math.ceil(Math.min(dx+dw,ox+vw*scale))),bottomPx=Math.min(ph,Math.ceil(Math.min(dy+dh,oy+vh*scale)));
    if(rightPx<=leftPx||bottomPx<=topPx){x.restore();return}
    const rw=rightPx-leftPx,rh=bottomPx-topPx,view={sx:dw/page.width,sy:dh/page.height,tx:dx-leftPx,ty:dy-topPx};
    projectedInk.sync(page,rw,rh,view);
    const fast=stroke?.tool==='pencil'&&stroke.brush===FAST_PENCIL_BRUSH;
    projectedLive.paint(page,fast?stroke:null,rw,rh,view);
    paintProjectedPage(x,{background:bg,page,docType:active.type,stroke:projectedInk.pending||fast?null:stroke,dx,dy,dw,dh,drawPageStrokes,drawStroke,paperDraw,committed:projectedInk.canvas,committedOrigin:[leftPx,topPx]});
    if(projectedInk.pending&&projectedInk.overlay.width===rw&&projectedInk.overlay.height===rh)x.drawImage(projectedInk.overlay,leftPx,topPx);
    if(fast)x.drawImage(projectedLive.canvas,leftPx,topPx);else if(projectedInk.pending&&stroke&&stroke.tool!=='eraser'){x.save();x.beginPath();x.rect(dx,dy,dw,dh);x.clip();x.setTransform(view.sx,0,0,view.sy,dx,dy);drawStroke(x,stroke);x.restore()}
    if(laserOpacity>0){x.globalAlpha=laserOpacity;x.drawImage(laserCanvas,dx,dy,dw,dh);x.globalAlpha=1}x.restore();
  }catch(e){console.warn('External display:',e);stopPresentation(false);toast('External display disconnected')}
}
function togglePresentation(){
  if(presentation){stopPresentation();toast('External display closed');return}
  if(!active)return;
  // The browser requires window.open to run directly inside a user gesture.
  let win;try{win=window.open('','_blank','popup=yes,width=1100,height=760,resizable=yes')}catch{}
  if(!win||win.closed){toast('Popup blocked. Allow popups for Folio Notes and try again.');return}
  try{
    const doc=win.document;doc.title='Folio Notes — External Display';doc.documentElement.lang='en';
    doc.documentElement.style.cssText='margin:0;width:100%;height:100%;overflow:hidden;background:#292a2d;color-scheme:dark';
    doc.body.style.cssText='margin:0;width:100%;height:100%;overflow:hidden;background:#292a2d';
    const canvas=doc.createElement('canvas');canvas.id='presentationCanvas';canvas.setAttribute('aria-label','Live read-only notes presentation');
    canvas.style.cssText='display:block;width:100%;height:100%;touch-action:none';
    doc.body.replaceChildren(canvas);
    const context=canvas.getContext('2d',{alpha:false});if(!context)throw Error('Canvas unavailable');
    const current={win,doc,canvas,context};presentation=current;
    const fullscreen=()=>{
      if(doc.fullscreenElement){doc.exitFullscreen?.().catch(()=>{});return}
      if(doc.documentElement.requestFullscreen)doc.documentElement.requestFullscreen().catch(()=>toast('Fullscreen unavailable. Try the browser fullscreen command.'));
      else toast('Use the browser fullscreen command on the external display.');
    };
    doc.addEventListener('dblclick',fullscreen);
    doc.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='f'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();fullscreen()}});
    win.addEventListener('resize',schedulePresentation);doc.addEventListener('fullscreenchange',schedulePresentation);
    win.addEventListener('pagehide',()=>{if(presentation===current)stopPresentation(false)},{once:true});
    // Detect manual closure and monitor DPI changes without repainting continuously.
    let lastDpr=win.devicePixelRatio;
    presentationWatch=setInterval(()=>{if(presentation!==current)return;try{if(win.closed||win.document!==doc){stopPresentation(false);return}if(win.devicePixelRatio!==lastDpr){lastDpr=win.devicePixelRatio;schedulePresentation()}}catch{stopPresentation(false)}},500);
    syncPresentationButton();paintPresentation();
    toast('External display opened. Drag it to your monitor; double-click it for fullscreen.');
  }catch(e){try{win.close()}catch{}stopPresentation(false);toast('Could not open external display: '+e.message)}
}
$('present').onclick=togglePresentation;
$('viewport').addEventListener('scroll',schedulePresentation,{passive:true});
if(typeof ResizeObserver!=='undefined')new ResizeObserver(schedulePresentation).observe($('viewport'));
window.addEventListener('pagehide',()=>stopPresentation());

function toast(s){const notice=$('backupNotice');if($('backupSettings')?.open&&notice){notice.textContent=s;notice.hidden=false;return}$('toast').textContent=s;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3800)}
function openDB(){return new Promise((res,rej)=>{let r=indexedDB.open('folio-notes-v1',2);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('items'))r.result.createObjectStore('items',{keyPath:'id'});if(!r.result.objectStoreNames.contains('settings'))r.result.createObjectStore('settings')};r.onblocked=()=>toast('Close older Folio Notes tabs to finish the storage update.');r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();toast('Folio Notes was updated in another tab. Reload this window.')};res(r.result)};r.onerror=()=>rej(r.error)})}
function tx(mode,fn){return new Promise((res,rej)=>{const t=db.transaction('items',mode), s=t.objectStore('items'), r=fn(s);t.oncomplete=()=>res(r?.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error||Error('Storage transaction aborted'))})}
function queueWrite(ids,fn){localPending++;renderBackupStatus();saveQueue=saveQueue.catch(()=>{}).then(()=>tx('readwrite',fn)).then(v=>{for(const id of ids)localFailures.delete(id);markBackupDirty();return v},e=>{for(const id of ids)localFailures.add(id);toast('Local save failed: '+e.message);throw e}).finally(()=>{localPending--;renderBackupStatus()});return saveQueue}
let dirtyRecord=null,dirtyFirst=0,dirtyLast=0,saveTimer=0;
function scheduleLocalSave(){clearTimeout(saveTimer);if(!dirtyRecord)return;saveTimer=setTimeout(()=>{if(stroke||selectionGesture){saveTimer=setTimeout(scheduleLocalSave,200);return}flushLocalSave().catch(()=>{})},batchDelay(dirtyFirst,dirtyLast,Date.now(),SAVE_IDLE,SAVE_MAX))}
function markLocalDirty(){if(!active)return;active.updated=now();if(!dirtyRecord){dirtyRecord=active;dirtyFirst=Date.now()}dirtyLast=Date.now();scheduleLocalSave();renderBackupStatus()}
function flushLocalSave(){clearTimeout(saveTimer);saveTimer=0;if(!dirtyRecord)return saveQueue;const r=dirtyRecord;dirtyRecord=null;dirtyFirst=dirtyLast=0;if(r===active){snapshotPage();renderPageList()}return persist(r).catch(e=>{if(r===active&&!dirtyRecord){dirtyRecord=r;dirtyFirst=dirtyLast=Date.now();scheduleLocalSave()}renderBackupStatus();throw e})}
let lastSaveMs=null;function persist(r){const start=performance.now(),snapshot=recordSnapshot(r);return queueWrite([r.id],s=>s.put(snapshot)).then(v=>{lastSaveMs=performance.now()-start;return v})}
function storeActive(){if(!active)return flushLocalSave();markLocalDirty();return flushLocalSave().catch(()=>{})}
const newPage=(paper='grid')=>({paper,width:595,height:842,strokes:[],thumb:null});
function makeDoc(name,type='note',parent=folder){return {id:uid(),type,name,parent:parent||null,created:now(),updated:now(),favorite:false,pages:type==='note'?[newPage()]:[],thumb:null}}
function get(id){return records.find(x=>x.id===id)}
function add(r){records.push(r);return persist(r)}
function descendants(id){const children=records.filter(r=>r.parent===id);return [id,...children.flatMap(c=>c.type==='folder'?descendants(c.id):[c.id])]}
let menuExit=null,menuAnchor=null;
function hideMenu(){const m=$('menu');if(m.hidden||menuExit)return;if(motionReduced()||!m.animate){m.hidden=true;return}m.style.pointerEvents='none';const a=m.animate([{opacity:1},{opacity:0,scale:.98}],{duration:110,easing:'ease-in',fill:'forwards'});menuExit=a;a.onfinish=()=>{if(menuExit!==a)return;menuExit=null;m.hidden=true;m.style.pointerEvents='';a.cancel()}}
function menu(anchor,items){const m=$('menu');if(!m.hidden&&!menuExit&&menuAnchor===anchor){hideMenu();return}menuAnchor=anchor;if(menuExit){menuExit.cancel();menuExit=null}m.style.pointerEvents='';m.replaceChildren();for(const item of items){if(!item){m.append(document.createElement('hr'));continue}const b=document.createElement('button');b.className=item.danger?'danger':'';if(item.icon)b.innerHTML=icon(item.icon);b.append(document.createTextNode(item.label));b.onclick=()=>{hideMenu();Promise.resolve(item.action()).catch(e=>toast(e.message))};m.append(b)}m.hidden=false;const r=anchor.getBoundingClientRect();m.style.left=Math.max(8,Math.min(r.left,innerWidth-m.offsetWidth-8))+'px';m.style.top=Math.max(8,r.bottom+m.offsetHeight+8>innerHeight?r.top-m.offsetHeight-5:r.bottom+5)+'px'}
document.addEventListener('pointerdown',e=>{
 const m=$('menu');if(m.hidden||menuExit||!(e.target instanceof Element)||m.contains(e.target)||menuAnchor?.contains(e.target))return;
 const dismissOnly=menuAnchor===$('editorMenu')&&!!e.target.closest('#viewport');
 hideMenu();
 // A tap on the document while its options menu is open only dismisses the menu.
 // Capture before the viewport's touch handler can stop propagation.
 if(dismissOnly){if(e.cancelable)e.preventDefault();e.stopImmediatePropagation()}
},true);
function dialog(title,fields,ok='Done'){return new Promise(resolve=>{const d=$('dialog'),body=$('dialogBody');$('dialogTitle').textContent=title;$('dialogOK').textContent=ok;body.replaceChildren();for(const f of fields){if(f.kind==='message'){let p=document.createElement('p');p.textContent=f.label;body.append(p);continue}let label=document.createElement('label');label.textContent=f.label;let input=document.createElement(f.kind==='select'?'select':'input');input.name=f.name;if(f.kind==='select'){for(const [v,t] of f.options){let o=document.createElement('option');o.value=v;o.textContent=t;input.append(o)}input.value=f.value??''}else{input.type=f.kind==='checkbox'?'checkbox':'text';if(input.type==='checkbox'){input.checked=!!f.value;input.setAttribute('role','switch');label.className='setting-switch';label.textContent='';const text=document.createElement('span');text.textContent=f.label;const control=document.createElement('span');control.className='switch-control';const track=document.createElement('span');track.className='switch-track';track.setAttribute('aria-hidden','true');control.append(input,track);label.append(text,control);body.append(label);continue}input.value=f.value||'';input.required=f.required!==false;input.maxLength=f.maxLength||200}label.append(input);body.append(label)}const finish=v=>{d.oncancel=null;$('dialogForm').onsubmit=null;d.close();resolve(v)};$('dialogForm').onsubmit=e=>{e.preventDefault();const out={};for(const el of body.querySelectorAll('[name]'))out[el.name]=el.type==='checkbox'?el.checked:el.value;finish(out)};$('dialogCancel').onclick=()=>finish(null);d.oncancel=e=>{e.preventDefault();finish(null)};d.showModal();const first=body.querySelector('input:not([type=checkbox])');if(first){first.focus();first.select()}})}
async function rename(r){let a=await dialog('Rename',[{label:'Name',name:'name',value:r.name}]);if(a&&a.name.trim()){r.name=a.name.trim();r.updated=now();await persist(r);if(tabs.some(t=>t.id===r.id))renderTabs();renderLibrary()}}
async function createFolder(){let a=await dialog('New folder',[{label:'Folder name',name:'name',value:'Untitled folder'}],'Create');if(a&&a.name.trim()){await add(makeDoc(a.name.trim(),'folder'));renderLibrary()}}
async function createNote(){let a=await dialog('New notebook',[{label:'Notebook name',name:'name',value:'Untitled Notebook'},{label:'Paper',name:'paper',kind:'select',options:[['grid','Graph paper'],['ruled','Ruled'],['dot','Dot grid'],['blank','Blank']],value:'grid'}],'Create');if(!a||!a.name.trim())return;let r=makeDoc(a.name.trim());r.pages=[newPage(a.paper)];r.thumb=thumbnailNote(r.pages[0]);r.pages[0].thumb=r.thumb;await add(r);await openDoc(r.id)}
function newMenu(anchor){menu(anchor,[{label:'New notebook',icon:'book',action:createNote},{label:'New folder',icon:'folder',action:createFolder},{label:'Import PDF',icon:'file',action:()=>$('pdfInput').click()}])}
async function favorite(r){r.favorite=!r.favorite;await persist(r);renderLibrary()}
async function move(r){const excluded=new Set(r.type==='folder'?descendants(r.id):[r.id]);const opts=[['','Documents'],...records.filter(x=>x.type==='folder'&&!excluded.has(x.id)).map(x=>[x.id,folderPath(x)])];let a=await dialog('Move item',[{label:'Destination',name:'parent',kind:'select',options:opts,value:r.parent||''}],'Move');if(a)await moveItem(r,a.parent||null)}
async function moveItem(r,parent){if(!canMove(records,r.id,parent))return false;const before={parent:r.parent,updated:r.updated};r.parent=parent;r.updated=now();try{await persist(r)}catch(e){Object.assign(r,before);renderLibrary();throw e}renderLibrary();toast('Moved to '+(get(parent)?.name||'Documents'));return true}
function folderPath(r){let parts=[r.name],p=get(r.parent),seen=new Set([r.id]);while(p&&!seen.has(p.id)){seen.add(p.id);parts.unshift(p.name);p=get(p.parent)}return parts.join(' / ')}
async function remove(r){let a=await dialog('Delete '+(r.type==='folder'?'folder':'document')+'?',[{kind:'message',label:r.type==='folder'?'This also removes all notebooks and PDFs inside it. This cannot be undone.':`“${r.name}” will be permanently removed from this device.`}],'Delete');if(!a)return;let ids=r.type==='folder'?descendants(r.id):[r.id];await queueWrite(ids,s=>ids.forEach(id=>s.delete(id)));records=records.filter(x=>!ids.includes(x.id));tabs=tabs.filter(x=>!ids.includes(x.id));renderLibrary();toast('Deleted')}
async function duplicate(r){let copy=clone(r);copy.id=uid();copy.name=r.name+' Copy';copy.created=copy.updated=now();copy.favorite=false;await add(copy);renderLibrary()}
function itemMenu(b,r){menu(b,[{label:'Rename',icon:'pen',action:()=>rename(r)},{label:'Move to folder',icon:'folder',action:()=>move(r)},...(r.type==='folder'?[]:[{label:'Duplicate',icon:'copy',action:()=>duplicate(r)}]),{label:r.favorite?'Remove from favorites':'Add to favorites',icon:'star',action:()=>favorite(r)},null,{label:'Delete',icon:'trash',danger:true,action:()=>remove(r)}])}
function renderLibrary(animate=false){const q=$('search').value.trim().toLowerCase();let bc=$('breadcrumbs');bc.replaceChildren();let ancestors=[],p=get(folder);while(p){ancestors.unshift(p);p=get(p.parent)};if(folder&&nav==='documents'){for(const r of [null,...ancestors]){if(r){let s=document.createElement('span');s.innerHTML=icon('chevron');bc.append(s)}let b=document.createElement('button');b.textContent=r?r.name:'Documents';b.dataset.dropParent=r?.id||'';b.title='Drop an item here to move it';if(r?.id===folder)b.setAttribute('aria-current','page');b.onclick=()=>{folder=r?.id||null;$('search').value='';renderLibrary(true)};bc.append(b)}}let shown=records.filter(r=>nav==='favorites'?r.favorite&&(!q||r.name.toLowerCase().includes(q)):q?r.name.toLowerCase().includes(q):r.parent===folder);shown.sort((a,b)=>{if(sort==='type'){let order={folder:0,note:1,pdf:2};return order[a.type]-order[b.type]||a.name.localeCompare(b.name)}if(a.type==='folder'&&b.type!=='folder')return -1;if(b.type==='folder'&&a.type!=='folder')return 1;return sort==='name'?a.name.localeCompare(b.name):b.updated-a.updated});const el=$('items');el.className='items'+(view==='list'?' list':'');el.replaceChildren();if(animate)animateLibrary();if(nav==='documents'&&!q){const b=document.createElement('button');b.className='tile new-tile';b.id='new';b.type='button';b.setAttribute('aria-label','New notebook, folder or PDF');b.innerHTML='<div class="preview"><span class="new-document-outline">'+icon('plus')+'</span></div><div class="name">New…</div><div class="meta"></div>';b.onclick=()=>newMenu(b);el.append(b)}for(const r of shown){let tile=document.createElement('div');tile.className='tile';tile.dataset.itemId=r.id;if(r.type==='folder')tile.dataset.dropParent=r.id;tile.tabIndex=0;tile.setAttribute('role','button');tile.setAttribute('aria-label',r.name);let preview=document.createElement('div');preview.className='preview';if(r.type==='folder')preview.innerHTML='<div class="folder-shape"></div>';else if(r.thumb){let im=document.createElement('img');im.src=r.thumb;im.alt='First page preview';im.draggable=false;preview.append(im)}else preview.innerHTML=`<div class="paper-fallback ${r.type==='pdf'?'pdf':''}">${icon(r.type==='pdf'?'file':'book')}</div>`;let name=document.createElement('div');name.className='name';name.textContent=r.name;let meta=document.createElement('div');meta.className='meta';meta.textContent=(r.type==='folder'?`${records.filter(x=>x.parent===r.id).length} items`:r.type==='pdf'?'PDF':'Notebook')+' · '+new Date(r.updated).toLocaleDateString();let star=null;if(r.favorite){star=document.createElement('button');star.className='favorite on';star.title='Remove from favorites';star.setAttribute('aria-label',star.title);star.innerHTML=icon('star');star.onclick=e=>{e.stopPropagation();favorite(r)}}let more=document.createElement('button');more.className='item-menu';more.title='Item options';more.innerHTML=icon('more');more.onclick=e=>{e.stopPropagation();itemMenu(more,r)};tile.append(preview,name,meta);if(star)tile.append(star);tile.append(more);tile.onclick=()=>{if(r.type==='folder'){folder=r.id;nav='documents';$('search').value='';selectNav();renderLibrary(true)}else openDoc(r.id)};tile.onkeydown=e=>{if(e.target===tile&&e.key==='Enter')tile.click()};el.append(tile)}$('empty').hidden=shown.length>0||(nav==='documents'&&!q);$('empty').textContent=q?'No matching documents.':nav==='favorites'?'No favorites yet.':'No documents yet. Use New to add a notebook, folder or PDF.'}
function selectNav(){$$('[data-nav]').forEach(b=>b.classList.toggle('selected',b.dataset.nav===nav||(nav==='search'&&b.dataset.nav==='search')))}
let pdfModule, pdfLib, lastPDFError='', importRunning=false;
async function engineError(label,name,cause,retry=false){
  console.error(label+' could not load:',cause);
  const result=await probeAsset(assetURL(import.meta.url,name,retry));
  return Error(`${label}: ${cause?.message||cause} (${result.detail}). Open Settings → PDF diagnostics.`);
}
async function pdfjs(retry=false){
 if(!retry&&pdfModule)return pdfModule;
 const name='pdf.compat.mjs';
 try{
  const lib=await import(assetURL(import.meta.url,name,retry));
  if(lib.version!==PDF_VERSION)throw Error(`PDF API version ${lib.version} does not match ${PDF_VERSION}`);
  lib.GlobalWorkerOptions.workerSrc=assetURL(import.meta.url,'pdf.worker.compat.mjs',retry);
  pdfModule=lib;return lib;
 }catch(e){throw await engineError('PDF engine',name,e,retry)}
}
async function openPDFBytes(bytes){
 const base=new URL(VENDOR,import.meta.url);
 const attempt=async(retry)=>{
  const lib=await pdfjs(retry);
  const task=lib.getDocument({data:new Uint8Array(bytes),cMapUrl:new URL('cmaps/',base).href,cMapPacked:true,standardFontDataUrl:new URL('standard_fonts/',base).href,isEvalSupported:false});
  try{return await task.promise}catch(e){try{await task.destroy()}catch{}throw e}
 };
 try{const pdf=await attempt(false);lastPDFError='';return pdf}
 catch(first){
  if(!retryableEngineError(first)){lastPDFError=first.message||String(first);throw first}
  console.warn('Retrying PDF with fresh release URLs:',first);pdfModule=null;
  try{const pdf=await attempt(true);lastPDFError='';return pdf}
  catch(second){lastPDFError=`${first.message||first} | Retry: ${second.message||second}`;throw Error(`PDF could not open after a fresh engine retry: ${second.message||second}. See Settings → PDF diagnostics.`)}
 }
}
async function loadPDF(r){return openPDFBytes(await r.pdf.arrayBuffer())}
async function importPDF(files){if(importRunning)return toast("A PDF import is already running.");importRunning=true;try{for(const f of files){try{toast('Importing '+f.name+'…');let r=makeDoc(f.name.replace(/\.pdf$/i,''),'pdf');r.pdf=new Blob([f],{type:'application/pdf'});const pdf=await loadPDF(r);try{for(let i=1;i<=pdf.numPages;i++){let p=await pdf.getPage(i),v=p.getViewport({scale:1});r.pages.push({width:v.width,height:v.height,strokes:[],thumb:null,sourcePage:i})}const p=await pdf.getPage(1),v=p.getViewport({scale:Math.min(240/r.pages[0].width,1)}),c=document.createElement('canvas');c.width=Math.ceil(v.width);c.height=Math.ceil(v.height);await p.render({canvasContext:c.getContext('2d'),viewport:v}).promise;r.thumb=c.toDataURL('image/jpeg',.8);r.pages[0].thumb=r.thumb;await add(r)}finally{await pdf.destroy()}renderLibrary();toast('Imported '+r.name)}catch(e){lastPDFError=e.message||String(e);toast('Could not import '+f.name+': '+e.message)}}}finally{importRunning=false}}
function paperDraw(c,w,h,paper){c.fillStyle='#fff';c.fillRect(0,0,w,h);c.lineWidth=.55;c.strokeStyle='#d5dce5';c.fillStyle='#c4ced9';let step=18;if(paper==='grid'||paper==='ruled'){c.beginPath();for(let y=step;y<h;y+=step){c.moveTo(0,y);c.lineTo(w,y)}if(paper==='grid')for(let x=step;x<w;x+=step){c.moveTo(x,0);c.lineTo(x,h)}c.stroke()}if(paper==='dot')for(let y=step;y<h;y+=step)for(let x=step;x<w;x+=step){c.beginPath();c.arc(x,y,.8,0,Math.PI*2);c.fill()}}
const photoImages=new Map();
function getPhotoImage(src){if(!src)return null;let im=photoImages.get(src);if(im)return im;im=new Image();photoImages.set(src,im);im.onload=()=>{if(active&&!$('paper').hidden&&currentPage()?.strokes.some(s=>s.tool==='photo'&&s.src===src)){committedInk.invalidate();projectedInk?.invalidate();redraw();snapshotPage();updateNav()}};im.src=src;return im}
async function preparePhotos(strokes){await Promise.all([...new Set(strokes.filter(s=>s.tool==='photo').map(s=>s.src))].map(async src=>{const im=getPhotoImage(src);if(!im)throw Error('Photo data missing');await im.decode()}))}
function drawPageStrokes(c,strokes,resolvePhoto=getPhotoImage){for(const s of strokes)if(s.tool==='photo')drawStroke(c,s,resolvePhoto);for(const s of strokes)if(s.tool!=='photo')drawStroke(c,s,resolvePhoto)}
function drawStroke(c,s,resolvePhoto=getPhotoImage){return renderStroke(c,s,resolvePhoto)}
function thumbnailNote(p){const c=document.createElement('canvas');c.width=200;c.height=Math.round(p.height/p.width*200);const x=c.getContext('2d');x.scale(c.width/p.width,c.height/p.height);paperDraw(x,p.width,p.height,p.paper);drawPageStrokes(x,p.strokes);return c.toDataURL('image/jpeg',.82)}
function currentPage(){return active?.pages[pageIndex]}
function snapshotPage(){let p=currentPage();if(!p||!bg.width||$('paper').hidden||committedInk.pending)return;let c=document.createElement('canvas');c.width=220;c.height=Math.round(pageH/pageW*220);let x=c.getContext('2d');x.drawImage(bg,0,0,c.width,c.height);x.drawImage(ink,0,0,c.width,c.height);p.thumb=c.toDataURL('image/jpeg',.82);if(pageIndex===0)active.thumb=p.thumb}
const liveInk=new IncrementalLiveInk($('liveInkCanvas'),drawStroke);
const committedInk=new ProgressiveInkCache(ink,drawStroke,drawPageStrokes,{live:liveInk,overlay:$('pendingInkCanvas'),resolvePhoto:getPhotoImage,onReady:()=>{if(active&&!$('paper').hidden){schedulePresentation();if(!committedInk.pending&&!stroke&&!selectionGesture){snapshotPage();renderPageList()}}}});
function redraw(){const p=currentPage();if(!p)return;committedInk.sync(p,ink.width,ink.height);liveInk.paint(p,stroke,ink.width,ink.height);paintSelection();schedulePresentation()}
function updateToolUI(){hideEraserCursor();$$('[data-tool]').forEach(b=>{
 const on=b.dataset.tool===tool,hasOptions=configurableTools.has(b.dataset.tool);
 b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on));
 if(hasOptions){b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-description',on?'Tap again to open tool options':'Select tool, then tap again for options');}
 });$('touchMode').classList.toggle('selected',penOnly);$('touchMode').setAttribute('aria-checked',String(penOnly));$('penStatus').textContent=penOnly?'Pen only · touch to pan / pinch':'Pen, mouse & touch · pinch to zoom';ink.classList.toggle('draw-touch',!penOnly&&tool!=='hand');ink.classList.toggle('hand',tool==='hand');ink.classList.toggle('lasso',tool==='lasso');ink.classList.toggle('laser',tool==='laser');$('touchMode').title=$('penStatus').textContent+' — toggle pen-only drawing';$('touchMode').setAttribute('aria-label','Pen only');if(tool!=='lasso')clearSelection();updateSelectionActions();syncInkOptions()}
let inkResizeTimer=0;
function sizeInk(){const size=inkDimensions(pageW,pageH,cssScale,window.devicePixelRatio||1);if(ink.width===size.width&&ink.height===size.height)return false;committedInk.resize(size.width,size.height);return true}
function scheduleInkResize(){clearTimeout(inkResizeTimer);const token=renderVersion;inkResizeTimer=setTimeout(()=>{inkResizeTimer=0;if(token!==renderVersion||!active||$('paper').hidden)return;if(sizeInk()){redraw();if(laser.paths.length)queueLaser(true)}},90)}
function setFit(){fit=true;zoom=1;displaySize()}
function displaySize(){hideEraserCursor();const avail=Math.max(150,$('viewport').clientWidth-(innerWidth<600?20:48));const normal=Math.min(avail/pageW,Math.max(150,$('viewport').clientHeight-coveredViewportTop($('viewport'))-38)/pageH,1.3);cssScale=normal*zoom;$('paper').style.width=pageW*cssScale+'px';$('paper').style.height=pageH*cssScale+'px';$('zoomLabel').textContent=Math.round(zoom*100)+'%';if(!$('paper').hidden)scheduleInkResize();paintSelection();if(laser.paths.length)queueLaser(true);schedulePresentation()}
async function renderPage(){cancelColorPick();hideEraserCursor();let p=currentPage(),r=active;if(!p)return;photoImages.clear();committedInk.invalidate();liveInk.release();projectedInk?.release();projectedLive?.release();const token=++renderVersion;clearTimeout(inkResizeTimer);clearLaser();clearSelection();resetTouches();stroke=null;pan=null;pageW=p.width;pageH=p.height;displaySize();$('paper').hidden=true;schedulePresentation();$('loadMessage').hidden=false;$('loadMessage').textContent='Loading page…';if(pdfRendering){try{pdfRendering.cancel();await pdfRendering.promise.catch(()=>{})}catch{}pdfRendering=null}if(token!==renderVersion)return;const resolution=Math.min(2.5,Math.max(1.25,cssScale*devicePixelRatio),2600/Math.max(pageW,pageH));bg.width=Math.ceil(pageW*resolution);bg.height=Math.ceil(pageH*resolution);sizeInk();try{if(r.type==='pdf'&&!p.appended){if(pdfId!==r.id||!pdfDoc){const loaded=await loadPDF(r);if(token!==renderVersion){await loaded.destroy();return}if(pdfDoc)await pdfDoc.destroy();pdfDoc=loaded;pdfId=r.id}const pg=await pdfDoc.getPage(p.sourcePage??pageIndex+1);if(token!==renderVersion)return;const v=pg.getViewport({scale:resolution});pdfRendering=pg.render({canvasContext:bctx,viewport:v});await pdfRendering.promise;pdfRendering=null}else{bctx.setTransform(bg.width/pageW,0,0,bg.height/pageH,0,0);paperDraw(bctx,pageW,pageH,p.paper)}await preparePhotos(p.strokes);if(token!==renderVersion)return;sizeInk();redraw();await committedInk.idle();if(token!==renderVersion)return;$('paper').hidden=false;animatePaper();schedulePresentation();$('loadMessage').hidden=true;if(!p.thumb){snapshotPage();persist(r).catch(()=>{})}renderPageList()}catch(e){if(token===renderVersion){$('loadMessage').textContent='Unable to display page: '+e.message;toast(e.message)}}updateNav()}
function syncChromeHeight(){const editor=$('editor');if(editor.hidden)return false;const height=Math.ceil(editor.querySelector('.editor-glass').getBoundingClientRect().height);if(!height||editor.style.getPropertyValue('--chrome-height')===height+'px')return false;editor.style.setProperty('--chrome-height',height+'px');return true}
if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>{if(syncChromeHeight()&&active&&!$('paper').hidden)displaySize()}).observe(document.querySelector('.editor-glass'));
function syncTabInset(){const el=$('tabs');const actions=document.querySelector('.header-controls');el.style.setProperty('--tab-inset',(actions.offsetWidth+(el.getBoundingClientRect().right-actions.getBoundingClientRect().right)+6)+'px')}
function revealActiveTab(){const el=$('tabs'),tab=el.querySelector('.tab.active');if(!tab)return;const outer=el.getBoundingClientRect(),box=tab.getBoundingClientRect(),edge=document.querySelector('.header-controls').getBoundingClientRect().left;if(box.left<outer.left)el.scrollLeft+=box.left-outer.left;else if(box.right>edge)el.scrollLeft+=Math.min(box.right-edge,box.left-outer.left)}
function updateTabMarquees(){for(const name of $('tabs').querySelectorAll('.tab-name')){const label=name.querySelector('.tab-name-text');if(!label||!name.clientWidth)continue;const distance=Math.max(0,label.scrollWidth-name.clientWidth);name.classList.toggle('is-overflowing',distance>1);name.style.setProperty('--marquee-distance',distance+'px');name.style.setProperty('--marquee-duration',Math.max(4.5,2.2+distance/18)+'s')}}
function renderTabs(){const el=$('tabs'),scroll=el.scrollLeft;el.replaceChildren();tabs=tabs.filter(t=>get(t.id));for(const t of tabs){const r=get(t.id),div=document.createElement('div');div.className='tab'+(r===active?' active':'');const name=document.createElement('button');name.className='tab-name';const titleText=document.createElement('span');titleText.className='tab-name-text';titleText.textContent=r.name;name.append(titleText);name.title=r===active?r.name:'Open '+r.name;name.setAttribute('aria-label',name.title);if(r===active)name.setAttribute('aria-current','page');name.onclick=e=>{e.stopPropagation();if(r!==active)openDoc(r.id)};const close=document.createElement('button');close.className='tab-close';close.title='Close '+r.name;close.setAttribute('aria-label',close.title);close.innerHTML=icon('close');close.onclick=e=>{e.stopPropagation();closeTab(r.id)};div.append(name,close);div.onclick=()=>{if(r!==active)openDoc(r.id)};el.append(div)}syncTabInset();el.scrollLeft=scroll;revealActiveTab();updateTabMarquees()}
$('tabs').addEventListener('wheel',e=>{const el=$('tabs');if(!e.deltaX&&e.deltaY&&el.scrollWidth>el.clientWidth){e.preventDefault();el.scrollLeft+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?el.clientWidth:1)}},{passive:false});
if(typeof ResizeObserver!=='undefined'){new ResizeObserver(()=>syncTabInset()).observe(document.querySelector('.header-controls'));new ResizeObserver(updateTabMarquees).observe($('tabs'))}window.addEventListener('resize',updateTabMarquees);document.fonts?.ready.then(updateTabMarquees);
async function openDoc(id){if(pageEditBusy)return;if(active?.id!==id){setPageEdit(false);closeToolPanel();panelReturnAfterPick=false;cancelColorPick()}let r=get(id);if(!r||r.type==='folder')return;if(active){finishStroke();try{await flushLocalSave()}catch{return}}if(active&&active.id!==id){let t=tabs.find(t=>t.id===active.id);if(t)t.page=pageIndex;await saveQueue.catch(()=>{})}if(active?.id!==id){active=r;history=[];future=[];zoom=1;fit=true;pageIndex=tabs.find(t=>t.id===id)?.page||0;if(!tabs.some(t=>t.id===id))tabs.push({id,page:pageIndex})}pageIndex=Math.min(pageIndex,r.pages.length-1);$('library').hidden=true;$('editor').hidden=false;syncChromeHeight();renderBackupStatus();$('viewport').scrollTop=0;renderTabs();updateToolUI();updateNav();await renderPage()}
async function back(){if(pageEditBusy)return;setPageEdit(false);closeToolPanel();panelReturnAfterPick=false;cancelColorPick();finishStroke();try{await flushLocalSave()}catch{return}photoImages.clear();clearLaser();clearSelection();resetTouches();if(active){let t=tabs.find(x=>x.id===active.id);if(t)t.page=pageIndex}renderVersion++;if(pdfRendering){pdfRendering.cancel();pdfRendering=null}active=null;committedInk.release();liveInk.release();projectedInk?.release();projectedLive?.release();$('editor').hidden=true;schedulePresentation();$('library').hidden=false;await saveQueue.catch(()=>{});renderLibrary();if(backupConfig?.enabled&&backedRevision!==backupRevision){if(backupPhase==='deferred')backupPhase='pending';renderBackupStatus();scheduleBackup()}}
async function closeTab(id){if(pageEditBusy)return;let was=active?.id===id;if(was){finishStroke();try{await flushLocalSave()}catch{return}}tabs=tabs.filter(x=>x.id!==id);if(was){if(tabs.length)await openDoc(tabs[tabs.length-1].id);else await back()}else renderTabs()}
// Keep the active page visible when navigating or rotating. Do not disturb manual
// thumbnail scrolling when background thumbnail generation refreshes the list.
const portraitNavigator=matchMedia('(orientation: portrait)');
let lastPageListDoc=null,lastPageListIndex=-1;
function navigatorScroller(){return $('pageScroll')}
function pageNavigatorOpen(){return $('pageSidebar').classList.contains('is-open')}
function revealPageThumbnail(){
 if(!pageNavigatorOpen())return;
 const item=$('pageList').querySelector('.selected');if(!item)return;
 const scroller=navigatorScroller(),a=scroller.getBoundingClientRect(),b=item.getBoundingClientRect();
 const left=a.left+scroller.clientLeft,top=a.top+scroller.clientTop;
 if(portraitNavigator.matches){if(b.left<left)scroller.scrollLeft+=b.left-left-3;else if(b.right>left+scroller.clientWidth)scroller.scrollLeft+=b.right-left-scroller.clientWidth+3}
 else{if(b.top<top)scroller.scrollTop+=b.top-top-3;else if(b.bottom>top+scroller.clientHeight)scroller.scrollTop+=b.bottom-top-scroller.clientHeight+3}
}
function setPageNavigator(open){if(!open)setPageEdit(false);const pane=$('pageSidebar');if(!open&&pane.contains(document.activeElement))$('pages').focus({preventScroll:true});pane.inert=!open;pane.setAttribute('aria-hidden',String(!open));pane.classList.toggle('is-open',open);$('pages').setAttribute('aria-expanded',String(open));$('pages').classList.toggle('selected',open);if(open){requestAnimationFrame(revealPageThumbnail);pane.addEventListener('transitionend',revealPageThumbnail,{once:true})}}
// Move the same accessible Edit/Done control rather than duplicating its state.
const pageEditFooter=$('pageSidebar').querySelector('.page-pane-footer');
function positionPageEditPill(){
 const pane=$('pageSidebar'),actions=pane.querySelector('.page-title-actions'),body=pane.querySelector('.page-pane-body');
 const target=portraitNavigator.matches?actions:body;
 if(pageEditFooter.parentElement===target)return;
 const focused=pageEditFooter.contains(document.activeElement);
 if(portraitNavigator.matches)actions.insertBefore(pageEditFooter,$('closePages'));else body.append(pageEditFooter);
 if(focused&&!pane.inert)$('editPages').focus({preventScroll:true});
}
positionPageEditPill();
portraitNavigator.addEventListener('change',()=>{positionPageEditPill();if(active&&!$('editor').hidden&&pageNavigatorOpen()){$('pageScroll').scrollTop=0;$('pageScroll').scrollLeft=0;requestAnimationFrame(revealPageThumbnail)}});
$('pageScroll').addEventListener('wheel',e=>{const el=$('pageScroll');if(portraitNavigator.matches&&!e.deltaX&&e.deltaY&&el.scrollWidth>el.clientWidth){e.preventDefault();el.scrollLeft+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?el.clientWidth:1)}},{passive:false});
let editingPages=false,pageEditBusy=false,pageDrag=null;
function syncPageEditControls(){for(const slot of $('pageList').querySelectorAll('.page-action-slot')){slot.inert=!editingPages;slot.setAttribute('aria-hidden',String(!editingPages))}}
function setPageEdit(on){if(pageDrag)finishPageDrag(false);editingPages=!!on&&!!active;const b=$('editPages');b.textContent=editingPages?'Done':'Edit';b.title=editingPages?'Finish editing pages':'Edit pages';b.setAttribute('aria-label',b.title);b.dataset.hoverLabel=b.title;b.setAttribute('aria-pressed',String(editingPages));$('pageSidebar').classList.toggle('editing-pages',editingPages);syncPageEditControls()}
$('editPages').onclick=()=>setPageEdit(!editingPages);
async function modifyPages(from,to,remove=false){
 const doc=active;if(!doc||pageEditBusy||from<0||from>=doc.pages.length||(!remove&&(to<0||to>=doc.pages.length||to===from))||(remove&&doc.pages.length<=1))return;
 pageEditBusy=true;
 try{
  if(remove){const ok=await dialog('Delete page '+(from+1)+'?',[{kind:'message',label:'This removes the page and its annotations from this document. This action cannot be undone with the ink undo button.'}],'Delete');if(!ok||active!==doc)return;}
  finishStroke();await flushLocalSave();if(active!==doc)return;
  const shown=currentPage(),item=doc.pages[from],previousPages=doc.pages.slice(),previousIndex=pageIndex,previousThumb=doc.thumb,previousUpdated=doc.updated,previousEdited=doc.pdfPagesEdited;
  if(doc.type==='pdf'){doc.pages.forEach((p,i)=>{if(!p.appended&&p.sourcePage==null)p.sourcePage=i+1});doc.pdfPagesEdited=true;}
  doc.pages.splice(from,1);if(!remove)doc.pages.splice(to,0,item);
  const kept=doc.pages.indexOf(shown);pageIndex=kept>=0?kept:Math.min(from,doc.pages.length-1);
  doc.thumb=doc.pages[0].thumb;const tab=tabs.find(t=>t.id===doc.id);if(tab)tab.page=pageIndex;
  doc.updated=now();try{await persist(doc)}catch(error){doc.pages=previousPages;doc.thumb=previousThumb;doc.updated=previousUpdated;doc.pdfPagesEdited=previousEdited;pageIndex=previousIndex;if(tab)tab.page=pageIndex;updateNav();throw error}
  if(active!==doc)return;if(kept<0){history=[];future=[];clearSelection();await renderPage();}updateNav();
 }catch(e){toast('Page edit failed: '+e.message)}finally{pageEditBusy=false;if(active===doc)renderPageList()}
}
function editControl(label,glyph,cls,disabled,action){const b=document.createElement('button');b.type='button';b.className=cls;b.title=label;b.setAttribute('aria-label',label);b.innerHTML=icon(glyph);b.disabled=disabled;b.onclick=action;return b}
const pageGrabberGlyph='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 7h14M5 12h14M5 17h14"/></svg>';
function startPageDrag(e,wrap){
 if(!editingPages||pageEditBusy||pageDrag||e.button!==0||!active)return;
 e.preventDefault();e.stopPropagation();const sc=navigatorScroller(),thumb=wrap.querySelector('.page-link'),r=thumb.getBoundingClientRect();
 pageDrag={id:e.pointerId,doc:active,from:Number(wrap.dataset.pageIndex),wrap,sc,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,offsetX:r.left-e.clientX,offsetY:r.top-e.clientY,w:r.width,h:r.height,ghost:null,raf:0,horizontal:portraitNavigator.matches};
 try{sc.setPointerCapture(e.pointerId)}catch{pageDrag=null;return}
}
function pageDragFrame(){
 const d=pageDrag;if(!d||!d.ghost)return;const horizontal=d.horizontal,r=d.sc.getBoundingClientRect(),pos=horizontal?d.x:d.y,lo=horizontal?r.left:r.top,hi=horizontal?r.right:r.bottom,cross=horizontal?d.y:d.x,crossLo=horizontal?r.top:r.left,crossHi=horizontal?r.bottom:r.right;
 if(cross>=crossLo-30&&cross<=crossHi+30){const edge=36,velocity=pos<lo+edge?-Math.min(16,(lo+edge-pos)*.35):pos>hi-edge?Math.min(16,(pos-hi+edge)*.35):0;if(horizontal)d.sc.scrollLeft+=velocity;else d.sc.scrollTop+=velocity;
  const list=$('pageList'),items=[...list.children],idx=items.indexOf(d.wrap);let target=null,after=false;
  const center=node=>{const q=node.getBoundingClientRect();return horizontal?(q.left+q.right)/2:(q.top+q.bottom)/2};
  if(idx>0&&pos<center(items[idx-1])-2){target=items[idx-1];while(items.indexOf(target)>0&&pos<center(items[items.indexOf(target)-1])-2)target=items[items.indexOf(target)-1]}
  else if(idx<items.length-1&&pos>center(items[idx+1])+2){target=items[idx+1];after=true;while(items.indexOf(target)<items.length-1&&pos>center(items[items.indexOf(target)+1])+2)target=items[items.indexOf(target)+1]}
  if(target){const before=new Map(items.map(n=>[n,n.getBoundingClientRect()]));if(after)target.after(d.wrap);else target.before(d.wrap);
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)for(const n of items){if(n===d.wrap)continue;const old=before.get(n),now=n.getBoundingClientRect(),dx=old.left-now.left,dy=old.top-now.top;if(Math.abs(dx)+Math.abs(dy)>1){n.getAnimations().forEach(a=>a.cancel());n.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'translate(0,0)'}],{duration:160,easing:'cubic-bezier(.2,.8,.2,1)'})}}
  }
 }
 d.ghost.style.left=(d.x+d.offsetX)+'px';d.ghost.style.top=(d.y+d.offsetY)+'px';d.raf=requestAnimationFrame(pageDragFrame);
}
function movePageDrag(e){const d=pageDrag;if(!d||e.pointerId!==d.id)return;e.preventDefault();d.x=e.clientX;d.y=e.clientY;if(!d.ghost&&Math.hypot(d.x-d.startX,d.y-d.startY)>=4){const g=d.wrap.querySelector('.page-link').cloneNode(true);g.className='page-drag-ghost';g.removeAttribute('aria-current');g.setAttribute('aria-hidden','true');g.tabIndex=-1;g.style.width=d.w+'px';g.style.height=d.h+'px';document.body.append(g);d.ghost=g;d.wrap.classList.add('dragging');$('pageSidebar').classList.add('is-reordering');pageDragFrame()}}
function finishPageDrag(commit,e){const d=pageDrag;if(!d||(e&&e.pointerId!==d.id))return;pageDrag=null;cancelAnimationFrame(d.raf);const r=d.sc.getBoundingClientRect(),x=e?.clientX??d.x,y=e?.clientY??d.y;const inside=x>=r.left-24&&x<=r.right+24&&y>=r.top-24&&y<=r.bottom+24;const to=[...$('pageList').children].indexOf(d.wrap);d.ghost?.remove();d.wrap.classList.remove('dragging');$('pageSidebar').classList.remove('is-reordering');try{if(d.sc.hasPointerCapture(d.id))d.sc.releasePointerCapture(d.id)}catch{};
 if(commit&&d.ghost&&inside&&active===d.doc&&to>=0&&to!==d.from)modifyPages(d.from,to);else if(d.ghost&&active===d.doc)renderPageList();
}
const reorderScroller=navigatorScroller();reorderScroller.addEventListener('pointermove',movePageDrag,{passive:false});reorderScroller.addEventListener('pointerup',e=>finishPageDrag(true,e));reorderScroller.addEventListener('pointercancel',e=>finishPageDrag(false,e));reorderScroller.addEventListener('lostpointercapture',e=>finishPageDrag(false,e));portraitNavigator.addEventListener('change',()=>finishPageDrag(false));window.addEventListener('blur',()=>finishPageDrag(false));document.addEventListener('keydown',e=>{if(e.key==='Escape'&&pageDrag){e.preventDefault();e.stopImmediatePropagation();finishPageDrag(false)}},true);
function renderPageList(){
 if(!active||pageDrag)return;const el=$('pageList'),scroller=navigatorScroller(),sameDoc=lastPageListDoc===active.id,changedPage=!sameDoc||lastPageListIndex!==pageIndex;
 const left=sameDoc?scroller.scrollLeft:0,top=sameDoc?scroller.scrollTop:0;
 el.replaceChildren();active.pages.forEach((p,i)=>{
  const b=document.createElement('button');b.className='page-link'+(i===pageIndex?' selected':'');b.setAttribute('aria-label','Page '+(i+1));if(i===pageIndex)b.setAttribute('aria-current','page');b.style.setProperty('--page-aspect',String(p.width/p.height));
  if(p.thumb){const im=document.createElement('img');im.src=p.thumb;im.alt='';im.draggable=false;b.append(im)}else{const s=document.createElement('div');s.className='page-mini';s.textContent=i+1;b.append(s)}
  const num=document.createElement('span');num.textContent=String(i+1);b.append(num);b.onclick=()=>goPage(i);
  const wrap=document.createElement('div');wrap.className='page-edit-item';wrap.dataset.pageIndex=i;
  const del=document.createElement('div');del.className='page-action-slot delete-slot';del.append(editControl('Delete page '+(i+1),'trash','delete-page',active.pages.length===1,()=>modifyPages(i,0,true)));
  const grab=document.createElement('div');grab.className='page-action-slot grab-slot';const handle=editControl('Drag to rearrange page '+(i+1),'menu','page-grabber',active.pages.length===1,()=>{});handle.innerHTML=pageGrabberGlyph;handle.setAttribute('aria-description','Drag to reorder, or use arrow keys while focused.');handle.onpointerdown=e=>startPageDrag(e,wrap);handle.onkeydown=e=>{const direction=({ArrowUp:-1,ArrowLeft:-1,ArrowDown:1,ArrowRight:1})[e.key];if(direction&&i+direction>=0&&i+direction<active.pages.length){e.preventDefault();modifyPages(i,i+direction).then(()=>el.querySelector(`[data-page-index="${i+direction}"] .page-grabber`)?.focus({preventScroll:true}))}};grab.append(handle);
  wrap.append(del,b,grab);el.append(wrap);
 });
 syncPageEditControls();lastPageListDoc=active.id;lastPageListIndex=pageIndex;scroller.scrollLeft=left;scroller.scrollTop=top;if(changedPage)revealPageThumbnail();
}
function updateNav(refreshPages=true){if(!active)return;$('pageIndicator').textContent=`${pageIndex+1} / ${active.pages.length}`;$('prevPage').disabled=pageIndex===0;$('nextPage').disabled=pageIndex===active.pages.length-1;$('addPageSide').hidden=false;const p=currentPage();$('addPageSide').classList.toggle('landscape',p.width>p.height);$('undo').disabled=!history.length;$('redo').disabled=!future.length;if(refreshPages)renderPageList()}
async function goPage(i){if(pageEditBusy)return;if(!active||i<0||i>=active.pages.length||i===pageIndex)return;finishStroke();try{await flushLocalSave()}catch{return}pageIndex=i;history=[];future=[];$('viewport').scrollTop=0;updateNav();await renderPage()}
async function addPage(){if(pageEditBusy)return;if(!active||!['note','pdf'].includes(active.type))return;finishStroke();const source=currentPage(),doc=active;let p={...newPage(source.paper??(doc.type==='pdf'?'blank':'grid')),width:source.width,height:source.height};if(doc.type==='pdf')p.appended=true;p.thumb=thumbnailNote(p);doc.pages.push(p);await storeActive();if(active===doc)await goPage(doc.pages.length-1)}
function remember(before){history.push(before);if(history.length>60)history.shift();future=[];updateNav(false)}
function changed(){redraw();updateNav(false);markLocalDirty()}
function undo(){if(!currentPage())return;finishStroke();if(!history.length)return;clearSelection();future.push(currentPage().strokes.slice());currentPage().strokes=history.pop();changed()}
function redo(){if(!currentPage())return;finishStroke();if(!future.length)return;clearSelection();history.push(currentPage().strokes.slice());currentPage().strokes=future.pop();changed()}
function point(e,r=ink.getBoundingClientRect()){return{x:Math.max(0,Math.min(pageW,(e.clientX-r.left)*pageW/r.width)),y:Math.max(0,Math.min(pageH,(e.clientY-r.top)*pageH/r.height)),p:e.pointerType==='pen'?Math.max(0,Math.min(1,Number.isFinite(e.pressure)?e.pressure:.5)):.5}}
function dist(a,b,p){let dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(a.x+dx*t-p.x,a.y+dy*t-p.y)}
function hit(s,p){if(s.tool==='photo'){const b=strokeBounds(s);return p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h}const a=s.points[0],b=s.points.at(-1),threshold=10+(s.tool==='highlighter'?s.width*2:s.width/2);if(s.tool==='text')return p.x>=a.x-8&&p.x<=a.x+s.text.length*s.width*.65+8&&p.y>=a.y-8&&p.y<=a.y+s.width+8;if(s.tool==='rect'){let c={x:a.x,y:b.y},d={x:b.x,y:a.y};return [dist(a,c,p),dist(c,b,p),dist(b,d,p),dist(d,a,p)].some(v=>v<threshold)}if(s.tool==='line')return dist(a,b,p)<threshold;return s.points.some((q,i)=>i?dist(s.points[i-1],q,p)<threshold:Math.hypot(q.x-p.x,q.y-p.y)<threshold)}
const eraseBounds=new WeakMap();
function hardwareEraser(e){return e.pointerType==='pen'&&(e.button===5||e.button===2||(e.buttons&32)||(e.buttons&2))}
let pickingColor=false;
function cancelColorPick(){pickingColor=false;ink.classList.remove('color-picking');$('colorPickHint').hidden=true;$('customColorButton')?.setAttribute('aria-pressed','false')}
function startColorPick(){if(!active||$('paper').hidden)return;finishStroke();hideEraserCursor();pickingColor=true;ink.classList.add('color-picking');$('colorPickHint').hidden=false;$('customColorButton')?.setAttribute('aria-pressed','true')}
function selectCustomColor(value){if(!/^#[0-9a-f]{6}$/i.test(value))return;if(panelReturnAfterPick){panelReturnAfterPick=false;setDraftHex(value);showToolPanel('custom');return;}customColor=color=value.toLowerCase();try{localStorage.setItem('folio.customColor',customColor)}catch{}renderColors()}
function pickAt(e){e.preventDefault();try{const r=ink.getBoundingClientRect();const value=samplePageColor(bg,ink,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);cancelColorPick();selectCustomColor(value);toast('Color picked: '+value)}catch(err){cancelColorPick();if(panelReturnAfterPick){panelReturnAfterPick=false;showToolPanel('custom')}toast('Could not sample color: '+err.message)}}
async function pickScreenColor(){if(!window.EyeDropper)return startColorPick();cancelColorPick();try{const {sRGBHex}=await new window.EyeDropper().open();selectCustomColor(sRGBHex)}catch(e){if(e.name!=='AbortError'){toast('Screen picker unavailable; tap a color on the page.');startColorPick()}}}
function hideEraserCursor(){$('eraserCursor').hidden=true;ink.classList.remove('eraser-cursor')}
function showEraserCursor(e,selected=stroke?.tool||(hardwareEraser(e)?'eraser':tool)){
 const r=ink.getBoundingClientRect();if(pickingColor||!active||$('paper').hidden||busy||pan||selectionGesture||selected!=='eraser'||e.pointerType==='touch'&&(penOnly||!stroke)||e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){hideEraserCursor();return}
 const f=eraserFootprint(point(e),stroke?.tool==='eraser'?stroke.width:inkPrefs.eraser.width,pageW,pageH),cursor=$('eraserCursor');
 for(const k of ['left','top','width','height'])cursor.style[k]=f[k]+'%';cursor.hidden=false;ink.classList.add('eraser-cursor');
}
function eraserHit(s,a,b,diameter){if(s.tool==='photo')return false;let bounds=eraseBounds.get(s);if(!bounds){bounds=strokeBounds(s,measureText);if(bounds)eraseBounds.set(s,bounds)}if(bounds){const pad=diameter/2+(s.tool==='pencil'&&s.brush!==PENCIL_BRUSH?.05*(s.width||1):0);if(Math.max(a.x,b.x)<bounds.x-pad||Math.min(a.x,b.x)>bounds.x+bounds.w+pad||Math.max(a.y,b.y)<bounds.y-pad||Math.min(a.y,b.y)>bounds.y+bounds.h+pad)return false}return eraseStrokeHit(s,a,b,diameter,bounds)}
function eraseAt(p){const pg=currentPage(),previous=stroke.points.at(-1),diameter=stroke.width;const remaining=pg.strokes.filter(s=>!eraserHit(s,previous,p,diameter));stroke.points[0]=p;if(remaining.length!==pg.strokes.length)pg.strokes=remaining}
let redrawPending=false,drawFrameLast=0,drawFrameMean=0,drawCost=0;function queueRedraw(){if(redrawPending)return;redrawPending=true;requestAnimationFrame(t=>{redrawPending=false;if(!active)return;const start=performance.now();if(stroke&&drawFrameLast&&t-drawFrameLast<250){const delta=t-drawFrameLast;drawFrameMean=drawFrameMean?drawFrameMean*.9+delta*.1:delta}drawFrameLast=stroke?t:0;redraw();drawCost=performance.now()-start})}
ink.addEventListener('pointerdown',async e=>{if(!active||pageEditBusy||$('paper').hidden||stroke||selectionGesture||laser.pointer!==null||busy)return;if(pickingColor){if(e.button===0)pickAt(e);return}if(e.pointerType==='pen'&&pan)pan=null;if(pan)return;if(e.pointerType==='touch'&&(penOnly||tool==='hand')){e.preventDefault();pan={id:e.pointerId,x:e.clientX,y:e.clientY,left:$('viewport').scrollLeft,top:$('viewport').scrollTop};ink.setPointerCapture(e.pointerId);return}if(tool==='hand'){if(e.button!==0)return;pan={id:e.pointerId,x:e.clientX,y:e.clientY,left:$('viewport').scrollLeft,top:$('viewport').scrollTop};ink.setPointerCapture(e.pointerId);return}if(e.button!==0&&!(e.pointerType==='pen'&&(e.button===5||e.button===2)))return;e.preventDefault();let p=point(e),selected=hardwareEraser(e)?'eraser':tool;if(selected==='laser'){startLaser(e,p);return}if(selected==='lasso'){startSelection(e);return}if(selected==='eraser'&&selectedIndices.length)clearSelection();if(selected==='text'){const r=active,pi=pageIndex,a=await dialog('Add text',[{label:'Text',name:'text',value:'',maxLength:500}],'Insert');if(a?.text&&r===active&&pi===pageIndex){remember(currentPage().strokes.slice());currentPage().strokes.push({tool:'text',text:a.text,color,width:Math.max(14,width*7),points:[p]});changed()}return}ink.setPointerCapture(e.pointerId);const options=inkPrefs[selected];stroke={id:e.pointerId,tool:selected,color,width,pressure:e.pointerType==='pen',...(options||{}),...(selected==='pencil'?{brush:FAST_PENCIL_BRUSH}:{}),smart:smartShapes&&selected==='pen',points:[p],before:currentPage().strokes.slice()};if(selected==='eraser'){eraseAt(p);showEraserCursor(e,selected)}redraw()});
ink.addEventListener('pointermove',e=>{showEraserCursor(e);if(laser.pointer===e.pointerId){moveLaser(e);return}if(selectionGesture?.id===e.pointerId){moveSelection(e);return}if(pan?.id===e.pointerId){$('viewport').scrollLeft=pan.left-(e.clientX-pan.x);$('viewport').scrollTop=pan.top-(e.clientY-pan.y);return}if(!stroke||stroke.id!==e.pointerId)return;e.preventDefault();let events=e.getCoalescedEvents?.()||[];if(!events.length)events=[e];const rect=ink.getBoundingClientRect();for(const ev of events){let p=point(ev,rect);if(stroke.tool==='eraser')eraseAt(p);else if(stroke.tool==='line'||stroke.tool==='rect')stroke.points=[stroke.points[0],p];else{const last=stroke.points.at(-1);if(stroke.tool==='pencil'?acceptPencilPoint(last,p,cssScale):p.x!==last.x||p.y!==last.y||p.p!==last.p)stroke.points.push(p)}}queueRedraw()});
function finishStroke(e){if(finishLaser(e))return;if(selectionGesture&&(!e||selectionGesture.id===e.pointerId)){finishSelection(e);return}if(pan&&(!e||e.pointerId===pan.id)){pan=null;return}if(!stroke||e&&stroke.id!==e.pointerId)return;const s=stroke;if(s.tool==='eraser'&&e?.type==='pointerup')eraseAt(point(e));stroke=null;let p=currentPage();if(!p)return;if(e?.type==='pointercancel'){hideEraserCursor();p.strokes=s.before;redraw();return}if(s.tool==='eraser'){hideEraserCursor();if(e?.type==='pointerup'&&e.pointerType!=='touch'&&tool==='eraser')showEraserCursor(e,'eraser');if(s.before.length===p.strokes.length){redraw();return}}else{if(e?.type==='pointerup'){const end=point(e);if(s.pressure&&end.p===0)end.p=s.points.at(-1).p;if(s.tool==='line'||s.tool==='rect')s.points=[s.points[0],end];else if(Math.hypot(end.x-s.points.at(-1).x,end.y-s.points.at(-1).y)>.2)s.points.push(end)}const {id,before,smart,...saved}=s;const shape=smart&&e?.type==='pointerup'?recognizeShape(saved.points):null;if(shape){saved.points=shape.points;saved.pressure=false;saved.shape=shape.kind}p.strokes.push(saved)}remember(s.before);changed()}
for(const ev of ['pointerup','pointercancel','lostpointercapture'])ink.addEventListener(ev,finishStroke);ink.addEventListener('contextmenu',e=>e.preventDefault());ink.addEventListener('pointerleave',hideEraserCursor);ink.addEventListener('pointerenter',e=>showEraserCursor(e));window.addEventListener('blur',hideEraserCursor);$('viewport').addEventListener('scroll',hideEraserCursor,{passive:true});
function download(blob,name){let url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)}
async function getPdfLib(){if(pdfLib)return pdfLib;const name='pdf-lib.mjs';try{pdfLib=await import(assetURL(import.meta.url,name));return pdfLib}catch(first){try{pdfLib=await import(assetURL(import.meta.url,name,true));return pdfLib}catch(e){throw await engineError('PDF export engine',name,e,true)}}}
async function waitForBackupInkIdle(){
  await new Promise(resolve=>setTimeout(resolve,0));
  if(active)throw backupDeferred();
}
async function drawBackupStrokes(x,strokes,resolvePhoto){
  // Preserve photo/ink stacking, but yield so navigation can interrupt PDF generation.
  for(const photos of [true,false]){
    let start=performance.now();
    for(const item of strokes){if((item.tool==='photo')!==photos)continue;drawStroke(x,item,resolvePhoto);if(performance.now()-start>=8){await waitForBackupInkIdle();start=performance.now()}}
    await waitForBackupInkIdle();
  }
}
export async function makeDocumentPDF(r,{background=false}={}){
  if(background)await waitForBackupInkIdle();
  // No changes to an imported PDF: keep its searchable text, links and original bytes.
  if(r.type==='pdf'&&!r.pdfPagesEdited&&r.pages.every(p=>!p.strokes?.length&&!p.appended))return r.pdf;
  const {PDFDocument}=await getPdfLib();
  // A PDF with only extra blank pages can retain the original vector/text content.
  if(r.type==='pdf'&&r.pages.every(p=>!p.strokes?.length)&&r.pages.filter(p=>p.appended).every(p=>p.paper==='blank')){
    try{
      const original=await PDFDocument.load(await r.pdf.arrayBuffer());
      if(r.pdfPagesEdited){
        const edited=await PDFDocument.create();
        for(const [i,p] of r.pages.entries()){
          if(p.appended)edited.addPage([p.width,p.height]);
          else{const [copied]=await edited.copyPages(original,[(p.sourcePage??i+1)-1]);edited.addPage(copied)}
        }
        return new Blob([await edited.save()],{type:'application/pdf'});
      }
      for(const p of r.pages)if(p.appended)original.addPage([p.width,p.height]);
      return new Blob([await original.save()],{type:'application/pdf'});
    }catch(error){console.warn('Could not preserve PDF vector content; using existing page export:',error)}
  }
  const out=await PDFDocument.create();let pdf=null;
  try{
    if(r.type==='pdf')pdf=await loadPDF(r);
    for(let i=0;i<r.pages.length;i++){
      if(background)await waitForBackupInkIdle();
      const p=r.pages[i],c=document.createElement('canvas'),scale=Math.min(2,3000/Math.max(p.width,p.height));
      c.width=Math.ceil(p.width*scale);c.height=Math.ceil(p.height*scale);const x=c.getContext('2d');
      try{
        if(pdf&&!p.appended){const pg=await pdf.getPage(p.sourcePage??i+1);await pg.render({canvasContext:x,viewport:pg.getViewport({scale})}).promise;pg.cleanup?.()}
        else{x.setTransform(scale,0,0,scale,0,0);paperDraw(x,p.width,p.height,p.paper)}
        // Local photo resolver: changing pages in the editor cannot evict these images.
        const images=new Map();for(const item of p.strokes)if(item.tool==='photo'&&!images.has(item.src)){const im=new Image();im.src=item.src;images.set(item.src,im);await im.decode()}
        if(background)await waitForBackupInkIdle();
        x.setTransform(scale,0,0,scale,0,0);if(background)await drawBackupStrokes(x,p.strokes,src=>images.get(src));else drawPageStrokes(x,p.strokes,src=>images.get(src));
        const blob=await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Could not encode PDF page')),'image/png'));
        if(background)await waitForBackupInkIdle();const bytes=await blob.arrayBuffer();if(background)await waitForBackupInkIdle();const image=await out.embedPng(bytes);out.addPage([p.width,p.height]).drawImage(image,{x:0,y:0,width:p.width,height:p.height});
      }finally{c.width=c.height=1}
    }
    if(background)await waitForBackupInkIdle();
    return new Blob([await out.save()],{type:'application/pdf'});
  }finally{if(pdf)await pdf.destroy().catch(()=>{})}
}
async function exportPDF(){if(!active||busy)return;finishStroke();const r=clone(active);busy=true;$('export').disabled=true;try{toast('Preparing annotated PDF…');download(await makeDocumentPDF(r),r.name+'.pdf');toast('Annotated PDF exported')}catch(e){toast('Export failed: '+e.message)}finally{busy=false;$('export').disabled=false}}

async function backup(){finishStroke();await flushLocalSave();await saveQueue.catch(()=>{});if(localFailures.size)throw Error('A browser save failed. Retry the edit first.');const arr=[];for(const r of await tx('readonly',s=>s.getAll())){let v={...r};if(r.pdf)v.pdf=await new Promise((resolve,reject)=>{let f=new FileReader;f.onload=()=>resolve(f.result);f.onerror=reject;f.readAsDataURL(r.pdf)});arr.push(v)}download(new Blob([JSON.stringify({format:'folio-notes',version:1,items:arr})],{type:'application/json'}),'folio-backup-'+new Date().toISOString().slice(0,10)+'.json');toast('Library backup exported')}
async function restoreItems(src){
  if(!Array.isArray(src)||src.some(r=>!r||typeof r.id!=='string'||typeof r.name!=='string'||!['note','pdf','folder'].includes(r.type)||(r.type!=='folder'&&(!Array.isArray(r.pages)||!r.pages.length||r.pages.some(p=>!p||!Array.isArray(p.strokes)||!(Number.isFinite(p.width)&&Number.isFinite(p.height)&&p.width>0&&p.height>0))))||(r.type==='pdf'&&typeof r.pdf!=='string'&&!(r.pdf instanceof Blob))))throw Error('Invalid library data');
  const map=new Map(src.map(r=>[r.id,uid()]));if(map.size!==src.length)throw Error('Duplicate item IDs');const old=new Map(src.map(r=>[r.id,r]));for(const r of src){let visited=new Set([r.id]),p=r.parent;while(p){if(visited.has(p)||old.get(p)?.type!=='folder')throw Error('Invalid folder hierarchy');visited.add(p);p=old.get(p).parent}}
  if(!src.length){toast('This backup is empty');return}
  let ok=await dialog('Restore library?',[{kind:'message',label:`Import ${src.length} items as new copies? Existing files will not be replaced.`}],'Restore');if(!ok)return;
  const prepared=[];for(const r of src){let copy={...r,id:map.get(r.id),parent:map.get(r.parent)||null};if(r.type==='pdf'&&typeof r.pdf==='string'){if(!r.pdf.startsWith('data:application/pdf'))throw Error('Invalid PDF data');copy.pdf=await (await fetch(r.pdf)).blob()}prepared.push(copy)}
  await queueWrite(prepared.map(r=>r.id),s=>prepared.forEach(r=>s.put(r)));records.push(...prepared);renderLibrary();toast('Backup restored as new copies');
}
async function restore(f){try{if(/\.folio$/i.test(f.name)){const r=await unpackDocument(f);await restoreItems([{...r,parent:null}]);return}let data=JSON.parse(await f.text());if(data.format==='folio-disk-library')throw Error('Use Restore from Folder to restore this library index and its documents');if(data.format!=='folio-notes'||data.version!==1)throw Error('Not a Folio backup');await restoreItems(data.items)}catch(e){toast('Restore failed: '+e.message)}}
async function openPerformanceDiagnostics(){const pg=currentPage(),stats=committedInk.stats;const count=pg?.strokes.length??0,points=pg?.strokes.reduce((n,s)=>n+(s.points?.length||0),0)??0;
 await dialog('Performance diagnostics',[{kind:'message',label:`Folio Notes ${VERSION} · ${count} strokes / ${points.toLocaleString()} samples on current page`},{kind:'message',label:`Ink backing store: ${ink.width} × ${ink.height}; ${((ink.width*ink.height+$('liveInkCanvas').width*$('liveInkCanvas').height+$('pendingInkCanvas').width*$('pendingInkCanvas').height)*4/1048576).toFixed(1)} MiB estimated canvas pixels (excludes PDF and browser overhead)`},{kind:'message',label:`Background jobs: ${stats.workerJobs}; fallback jobs: ${stats.fallbackJobs}; tiles rendered: ${stats.tiles}; last job: ${Math.round(stats.lastMs)} ms; ${committedInk.pending?'rebuilding':'idle'}`},{kind:'message',label:`New pencil input processed: ${liveInk.samples.toLocaleString()} samples; last browser save: ${lastSaveMs===null?'not measured':Math.round(lastSaveMs)+' ms'}`},{kind:'message',label:`Recent drawing frame interval: ${drawFrameMean?drawFrameMean.toFixed(1)+' ms (about '+Math.round(1000/drawFrameMean)+' drawing frames/s)':'not measured'}; last redraw call: ${drawCost.toFixed(1)} ms (excludes deferred GPU work)`}],'Done')}
async function settings(){let a=await dialog('Settings',[{kind:'message',label:'Folio Notes v'+VERSION},{kind:'checkbox',name:'penOnly',label:'Pen-only touch mode (fingers scroll; mouse still draws)',value:penOnly},{kind:'checkbox',name:'persistent',label:'Request persistent browser storage',value:false}]);if(!a)return;penOnly=a.penOnly;localStorage.setItem('folio.penOnly',String(penOnly));updateToolUI();if(a.persistent){let yes=await navigator.storage?.persist?.();toast(yes?'Persistent storage granted':'Browser did not grant persistent storage')}}
$('pdfInput').onchange=e=>{let files=[...e.target.files];e.target.value='';importPDF(files)};$('restoreInput').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)restore(f)};$('search').oninput=()=>{renderLibrary()};$$('[data-sort]').forEach(b=>b.onclick=()=>{sort=b.dataset.sort;$$('[data-sort]').forEach(x=>x.classList.toggle('selected',x===b));renderLibrary()});$('gridView').onclick=()=>{view='grid';$('gridView').classList.add('selected');$('listView').classList.remove('selected');renderLibrary()};$('listView').onclick=()=>{view='list';$('listView').classList.add('selected');$('gridView').classList.remove('selected');renderLibrary()};$$('[data-nav]').forEach(b=>b.onclick=()=>{nav=b.dataset.nav;if(nav==='documents'){folder=null;$('search').value=''}if(nav==='favorites')$('search').value='';if(nav==='search')$('search').focus();selectNav();renderLibrary(true)});$('back').onclick=back;$('undo').onclick=undo;$('redo').onclick=redo;$('export').onclick=exportPDF;$('pages').onclick=()=>setPageNavigator(!pageNavigatorOpen());$('closePages').onclick=()=>setPageNavigator(false);$('prevPage').onclick=()=>goPage(pageIndex-1);$('nextPage').onclick=()=>goPage(pageIndex+1);$('addPageSide').onclick=addPage;$('pageIndicator').onclick=async()=>{if(!active)return;let a=await dialog('Go to page',[{label:`Page (1–${active.pages.length})`,name:'page',value:String(pageIndex+1)}],'Go');if(a&&/^\d+$/.test(a.page))goPage(Number(a.page)-1)};$('zoomIn').onclick=()=>{zoom=Math.min(4,zoom*1.25);fit=false;displaySize()};
// Main-window fullscreen is independent of the external presentation window.
function mainFullscreenElement(){return document.fullscreenElement||document.webkitFullscreenElement||null}
function syncFullscreenButton(){
 const b=$('fullscreen'),on=!!mainFullscreenElement();
 b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on));
 b.title=on?'Exit fullscreen':'Enter fullscreen';b.setAttribute('aria-label',b.title);
 b.dataset.icon=on?'minimize':'maximize';b.innerHTML=icon(b.dataset.icon);
}
async function toggleMainFullscreen(){
 const root=document.documentElement;
 try{
  if(mainFullscreenElement()){
   const exit=document.exitFullscreen||document.webkitExitFullscreen;
   if(!exit)throw Error('Fullscreen exit unavailable');
   await exit.call(document);
  }else{
   const enter=root.requestFullscreen||root.webkitRequestFullscreen;
   const enabled=document.fullscreenEnabled??document.webkitFullscreenEnabled;
   if(!enter||enabled===false){toast('Fullscreen is unavailable here. Use your browser fullscreen command or the installed app.');return}
   await enter.call(root);
  }
 }catch(e){toast('Fullscreen unavailable. Try your browser fullscreen command or the installed app.')}
 finally{syncFullscreenButton()}
}
$('fullscreen').onclick=toggleMainFullscreen;
for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,()=>{syncFullscreenButton();schedulePresentation()});
syncFullscreenButton();
$('zoomOut').onclick=()=>{zoom=Math.max(.35,zoom/1.25);fit=false;displaySize()};$('zoomLabel').onclick=()=>{zoom=1;fit=true;displaySize()};window.addEventListener('resize',()=>{if(active){syncChromeHeight();syncTabInset();displaySize()}});$$('[data-tool]').forEach(b=>b.onclick=()=>{
 const next=b.dataset.tool;
 const repeat=tool===next;
 cancelColorPick();panelReturnAfterPick=false;finishStroke();
 if(repeat&&configurableTools.has(next)){if(panelOpen())closeToolPanel();else openInkOptions();return;}
 const keepOptions=panelMode==='tool'&&panelOpen();
 tool=next;
 if(tool==='highlighter'&&color==='#171717'){color='#f6db46';renderColors()}
 updateToolUI();
 if(keepOptions){if(configurableTools.has(next))openInkOptions();else closeToolPanel();}
});// A repeated tap on the active configurable tool opens its options.
const configurableTools=new Set(['pen','pencil','highlighter','eraser','line','rect','text','laser']);
let inkPrefs=readInkSettings(null),smartShapes=false;
try{inkPrefs=readInkSettings(JSON.parse(localStorage.getItem('folio.inkPrefs')||'null'));smartShapes=localStorage.getItem('folio.smartShapes')==='true'}catch{}
function syncInkOptions(){const penButton=document.querySelector('#tools [data-tool="pen"]');if(!penButton)return;penButton.classList.toggle('smart-on',smartShapes);penButton.setAttribute('aria-description',(tool==='pen'?'Tap again to open tool options':'Select tool, then tap again for options')+(smartShapes?' · Smart shapes on':' · Smart shapes off'))}
function openInkOptions(){finishStroke();const prefs=inkPrefs[tool],d=$('inkSettings'),label=tool==='pen'?'Pen':tool==='highlighter'?'Highlighter':tool==='pencil'?'Colored pencil':tool==='eraser'?'Eraser':tool==='line'?'Straight line':tool==='rect'?'Rectangle':tool==='text'?'Text':tool==='laser'?'Laser pointer':'Drawing';$('inkHeading').textContent=label;const art=document.querySelector('#tools [data-tool="'+tool+'"] img');$('toolHeroArt').replaceChildren();if(art){const image=art.cloneNode();image.removeAttribute('class');$('toolHeroArt').append(image)}else{$('toolHeroArt').innerHTML=icon(tool==='rect'?'square':tool)}$('toolHeroSubtitle').textContent=({pen:'Pressure-sensitive ink',pencil:'Textured pigment',highlighter:'Translucent ink',eraser:'Whole-stroke eraser',laser:'Temporary presentation ink',line:'Straight geometry',rect:'Clean geometry',text:'Typed annotations'})[tool]||'Drawing tool';$('regularInkOptions').hidden=tool==='laser';$('laserOptions').hidden=tool!=='laser';$('toolColorLink').hidden=['eraser','laser'].includes(tool);const slider=$('inkWidth'),eraser=tool==='eraser';slider.min=eraser?'4':tool==='text'?'14':'0.5';slider.max=eraser?'80':tool==='text'?'126':'18';slider.step=eraser||tool==='text'?'1':'0.5';$('inkSample').dataset.preview=tool;$('inkWidthName').textContent=eraser?'Eraser diameter':tool==='text'?'Text size':'Point size';$('eraserHelp').hidden=!eraser;$('pencilHelp').hidden=tool!=='pencil';$('inkSmartRow').hidden=eraser||['line','rect','text'].includes(tool);$('inkWidth').value=tool==='text'?Math.max(14,width*7):prefs?.width??width;$('inkTip').value=prefs?.tip??'round';$('inkType').value=prefs?.ink??'fountain';$('inkOpacity').value=Math.round((prefs?.opacity??.45)*100);$('inkTipRow').hidden=!['pen','highlighter'].includes(tool);$('inkTypeRow').hidden=tool!=='pen';$('inkOpacityRow').hidden=!['highlighter','pencil'].includes(tool);$('smartShapes').checked=smartShapes;showToolPanel('tool');if(tool!=='laser')updateInkLabels();syncPanelColor();}
function updateInkLabels(){$('inkWidthLabel').textContent=Number($('inkWidth').value).toFixed(1)+' pt';$('inkOpacityLabel').textContent=$('inkOpacity').value+'%';const c=$('inkSample'),w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;const dpr=Math.min(3,window.devicePixelRatio||1);const bw=Math.round(w*dpr),bh=Math.round(h*dpr);if(c.width!==bw)c.width=bw;if(c.height!==bh)c.height=bh;const x=c.getContext('2d');x.setTransform(bw/w,0,0,bh/h,0,0);x.clearRect(0,0,w,h);if(tool==='eraser'){x.save();x.strokeStyle='#24262b';x.lineWidth=1.5;const d=eraserDiameter($('inkWidth').value);x.beginPath();x.arc(w/2,h/2,Math.min(d/2,h/2-3),0,Math.PI*2);x.stroke();x.restore();return}if(tool==='text'){x.save();x.fillStyle='#24262b';let size=Math.min(+$('inkWidth').value,h-12);x.font=`${size}px sans-serif`;const tw=x.measureText('Sample text').width;if(tw>w-16){size*=Math.max(1,w-16)/tw;x.font=`${size}px sans-serif`;}x.textAlign='center';x.textBaseline='middle';x.fillText('Sample text',w/2,h/2);x.restore();return;}if(tool==='line'||tool==='rect'){x.save();x.strokeStyle=color;x.lineWidth=+$('inkWidth').value;x.lineCap='round';x.beginPath();if(tool==='line'){x.moveTo(20,h*.7);x.lineTo(w-20,h*.3)}else{x.rect(24,12,w-48,h-24)}x.stroke();x.restore();return;}const points=Array.from({length:50},(_,i)=>({x:14+i*(w-28)/49,y:h/2+9*Math.sin(i/49*Math.PI*2),p:.2+.7*i/49}));renderStroke(x,{tool:['pen','pencil','highlighter'].includes(tool)?tool:'pen',brush:tool==='pencil'?FAST_PENCIL_BRUSH:undefined,color,width:+$('inkWidth').value,tip:$('inkTip').value,ink:$('inkType').value,opacity:+$('inkOpacity').value/100,pressure:true,points})}
function commitInkOptions(){if(tool==='laser')return;const chosenWidth=+$('inkWidth').value;if(tool==='eraser')inkPrefs.eraser={width:eraserDiameter(chosenWidth)};else if(inkPrefs[tool])inkPrefs[tool]={...inkPrefs[tool],width:chosenWidth,tip:tool==='pencil'?'round':$('inkTip').value,ink:$('inkType').value,opacity:+$('inkOpacity').value/100};else width=tool==='text'?chosenWidth/7:chosenWidth;smartShapes=$('smartShapes').checked;try{localStorage.setItem('folio.inkPrefs',JSON.stringify(inkPrefs));localStorage.setItem('folio.smartShapes',String(smartShapes))}catch{}syncInkOptions();}
if(typeof ResizeObserver!=='undefined'){new ResizeObserver(()=>{if(panelOpen()&&panelMode==='tool'&&tool!=='laser')updateInkLabels()}).observe($('inkSample'));}
for(const id of ['inkWidth','inkTip','inkType','inkOpacity'])$(id).oninput=()=>{updateInkLabels();commitInkOptions()};$('smartShapes').onchange=commitInkOptions;$('inkSettingsForm').onsubmit=e=>{e.preventDefault();commitInkOptions()};

const colors=['#171717','#d52b34','#1a72dd','#f6db46'];let customColor='#5cb8aa',recentColor=colors[3];
const paletteBase=['#171717','#646464','#999999','#d4d4d4','#ffffff','#802894','#db1818','#ff5555','#ff9a9b','#f5a12b','#1684f5','#095099','#087e62','#88c537','#faff87','#ffff00','#c454f7','#ff811e','#704b32','#e1e1e1','#d52b34','#1a72dd','#f6db46','#5cb8aa'];
let extraColors=[],panelMode='',paletteFromTool=false,panelReturnAfterPick=false,draft={h:180,s:.4,v:.7},draftHex='#5cb8aa';
try{const valid=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);const saved=localStorage.getItem('folio.customColor');if(valid(saved))customColor=saved.toLowerCase();const stored=JSON.parse(localStorage.getItem('folio.paletteColors')||'[]');if(Array.isArray(stored))extraColors=[...new Set(stored.filter(valid).map(c=>c.toLowerCase()))];if(!paletteBase.includes(customColor)&&!extraColors.includes(customColor))extraColors.push(customColor);const recent=localStorage.getItem('folio.recentColor');if(valid(recent)&&!colors.slice(0,3).includes(recent))recentColor=recent.toLowerCase();}catch{}
const addGlyph='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M12 1.4a10.6 10.6 0 1 1 0 21.2 10.6 10.6 0 0 1 0-21.2ZM10.9 6.5v4.4H6.5v2.2h4.4v4.4h2.2v-4.4h4.4v-2.2h-4.4V6.5Z"/></svg>';
function panelOpen(){return $('inkSettings').classList.contains('is-open')}
function closeToolPanel(){const panel=$('inkSettings');panel.classList.remove('is-open');panel.inert=true;panel.setAttribute('aria-hidden','true');$('customColorButton')?.setAttribute('aria-expanded','false');panelMode='';}
function showToolPanel(mode){hideMenu();const panel=$('inkSettings');if(mode==='tool')paletteFromTool=false;panelMode=mode;const nav=$('panelNavigation');nav.dataset.view=mode;for(const [key,id] of [['tool','panelToolView'],['palette','expandedPalette'],['custom','customPalette']]){const screen=$(id);screen.inert=key!==mode;screen.setAttribute('aria-hidden',String(key!==mode));}panel.classList.add('is-open');panel.inert=false;panel.setAttribute('aria-hidden','false');$('rightPanelTitle').textContent=mode==='tool'?'Tool options':mode==='custom'?'Custom color':'Ink color';const back=$('panelBack');back.hidden=!(mode==='custom'||(mode==='palette'&&paletteFromTool));back.title=mode==='custom'?'Back to palette':'Back to tool options';back.setAttribute('aria-label',back.title);$('customColorButton')?.setAttribute('aria-expanded',String(mode!=='tool'));if(mode==='palette')renderExpandedPalette();if(mode==='custom')updateDraftUI();panel.querySelector('.right-panel-scroll').scrollTop=0;}

function makeAddButton(label,action){const b=document.createElement('button');b.type='button';b.className='palette-add-button';b.title=label;b.setAttribute('aria-label',label);b.innerHTML=addGlyph;b.onclick=action;return b}
function selectPaletteColor(c){panelReturnAfterPick=false;cancelColorPick();color=c;if(!colors.slice(0,3).includes(c))recentColor=c;renderColors();syncPanelColor();if(panelMode==='palette')renderExpandedPalette();if(panelMode==='tool'&&tool!=='laser')updateInkLabels()}
function renderColors(){if(!colors.slice(0,3).includes(color))recentColor=color;try{localStorage.setItem('folio.recentColor',recentColor)}catch{}const p=$('colors');p.replaceChildren();for(const c of [...colors.slice(0,3),recentColor]){let b=document.createElement('button');b.type='button';b.title='Ink '+c;b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(c===color));b.className=c===color?'selected':'';let sw=document.createElement('span');sw.className='swatch';sw.style.setProperty('--swatch',c);b.append(sw);b.onclick=()=>selectPaletteColor(c);p.append(b)}const b=makeAddButton('More ink colors',()=>{panelReturnAfterPick=false;cancelColorPick();finishStroke();if(panelOpen()&&panelMode==='palette'){closeToolPanel();return;}paletteFromTool=panelOpen()&&panelMode==='tool';showToolPanel('palette')});b.id='customColorButton';b.setAttribute('aria-controls','inkSettings');b.setAttribute('aria-expanded',String(panelOpen()&&panelMode!=='tool'));p.append(b);syncPanelColor()}
function syncPanelColor(){for(const id of ['toolColorDot','paletteColorSample'])$(id).style.background=color;$('paletteColorHex').textContent=color.toUpperCase()}
function renderExpandedPalette(){const p=$('expandedSwatches');p.replaceChildren();for(const c of [...new Set([...paletteBase,...extraColors])]){const b=document.createElement('button');b.type='button';b.title='Ink '+c;b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(c===color));b.classList.toggle('selected',c===color);const sw=document.createElement('span');sw.className='panel-swatch';sw.style.setProperty('--swatch',c);b.append(sw);b.onclick=()=>selectPaletteColor(c);p.append(b)}p.append(makeAddButton('Add custom color',()=>{setDraftHex(customColor);showToolPanel('custom')}));syncPanelColor()}
function hsvHex({h,s,v}){let f=n=>{let k=(n+h/60)%6;return Math.round(255*(v-v*s*Math.max(0,Math.min(k,4-k,1))))};return '#'+[f(5),f(3),f(1)].map(x=>x.toString(16).padStart(2,'0')).join('')}
function hexHSV(hex){const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),v=Math.max(r,g,b),m=Math.min(r,g,b),d=v-m;let h=0;if(d){h=v===r?((g-b)/d)%6:v===g?(b-r)/d+2:(r-g)/d+4;h=(60*h+360)%360}return{h,s:v?d/v:0,v}}
function setDraftHex(c){if(!/^#[a-f0-9]{6}$/i.test(c))return false;draftHex=c.toLowerCase();draft=hexHSV(draftHex);updateDraftUI();return true}
function updateDraftUI(keepHex=false){draftHex=hsvHex(draft);$('saturationField').style.backgroundColor=`hsl(${draft.h} 100% 50%)`;$('saturationField').setAttribute('aria-valuenow',String(Math.round(draft.s*100)));$('saturationField').setAttribute('aria-valuetext',`Saturation ${Math.round(draft.s*100)}%, brightness ${Math.round(draft.v*100)}%`);$('saturationHandle').style.left=draft.s*100+'%';$('saturationHandle').style.top=(1-draft.v)*100+'%';$('colorHue').value=Math.round(draft.h)%360;if(!keepHex)$('colorHex').value=draftHex.toUpperCase();$('draftColorSample').style.background=draftHex;$('rgbReadout').textContent='RGB  '+[1,3,5].map(i=>parseInt(draftHex.slice(i,i+2),16)).join(' · ')}
function updateSat(e){const r=$('saturationField').getBoundingClientRect();const clamp=x=>Math.max(0,Math.min(1,x));draft.s=clamp((e.clientX-r.left)/r.width);draft.v=1-clamp((e.clientY-r.top)/r.height);updateDraftUI()}
$('saturationField').onpointerdown=e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);updateSat(e)};$('saturationField').onpointermove=e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))updateSat(e)};$('saturationField').onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft')draft.s=Math.max(0,draft.s-.03);if(e.key==='ArrowRight')draft.s=Math.min(1,draft.s+.03);if(e.key==='ArrowUp')draft.v=Math.min(1,draft.v+.03);if(e.key==='ArrowDown')draft.v=Math.max(0,draft.v-.03);updateDraftUI()};
$('colorHue').oninput=e=>{draft.h=+e.target.value;updateDraftUI()};$('colorHex').oninput=e=>{let v=e.target.value.trim();if(/^[a-f0-9]{6}$/i.test(v))v='#'+v;if(/^#[a-f0-9]{6}$/i.test(v)){draftHex=v;draft=hexHSV(v);updateDraftUI(true)}};$('colorHex').onblur=()=>updateDraftUI();
$('nativeColorPicker').onclick=()=>{const input=$('customColorInput');input.value=draftHex;try{if(input.showPicker)input.showPicker();else input.click()}catch{input.click()}};
$('customColorInput').oninput=$('customColorInput').onchange=e=>setDraftHex(e.target.value);
$('pageEyedropper').onclick=()=>{panelReturnAfterPick=true;closeToolPanel();startColorPick()};$('screenEyedropper').hidden=!window.EyeDropper;$('screenEyedropper').onclick=async()=>{try{const {sRGBHex}=await new window.EyeDropper().open();setDraftHex(sRGBHex)}catch(e){if(e.name!=='AbortError'){$('pageEyedropper').click()}}};
$('addPaletteColor').onclick=()=>{customColor=draftHex;if(!paletteBase.includes(draftHex)&&!extraColors.includes(draftHex))extraColors.push(draftHex);try{localStorage.setItem('folio.customColor',customColor);localStorage.setItem('folio.paletteColors',JSON.stringify(extraColors))}catch{}selectPaletteColor(draftHex);showToolPanel('palette')};
$('panelBack').onclick=()=>{if(panelMode==='palette'&&paletteFromTool)openInkOptions();else showToolPanel('palette')};$('closeToolPanel').onclick=closeToolPanel;$('toolColorLink').onclick=()=>{paletteFromTool=true;showToolPanel('palette')};$('cancelColorPick').onclick=()=>{cancelColorPick();if(panelReturnAfterPick){panelReturnAfterPick=false;showToolPanel('custom')}};
try{const hold=Number(localStorage.getItem('folio.laserHold')),fade=Number(localStorage.getItem('folio.laserFade'));if(hold>=250&&hold<=3000)laser.hold=hold;if(fade>=100&&fade<=1000)laser.fade=fade}catch{}
$('laserHold').value=laser.hold;$('laserFade').value=laser.fade;$('laserHoldLabel').textContent=(laser.hold/1000).toFixed(2)+' s';$('laserFadeLabel').textContent=laser.fade+' ms';
$('laserHold').oninput=e=>{laser.hold=+e.target.value;try{localStorage.setItem('folio.laserHold',String(laser.hold))}catch{}$('laserHoldLabel').textContent=(laser.hold/1000).toFixed(2)+' s'};$('laserFade').oninput=e=>{laser.fade=+e.target.value;try{localStorage.setItem('folio.laserFade',String(laser.fade))}catch{}$('laserFadeLabel').textContent=laser.fade+' ms'};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&(panelOpen()||panelReturnAfterPick)){e.preventDefault();e.stopImmediatePropagation();if(panelReturnAfterPick){panelReturnAfterPick=false;cancelColorPick();showToolPanel('custom')}else closeToolPanel()}},true);
renderColors();
$('touchMode').onclick=()=>{penOnly=!penOnly;localStorage.setItem('folio.penOnly',String(penOnly));updateToolUI();toast(penOnly?'Pen-only touch mode enabled':'Finger drawing enabled')};$('settings').onclick=e=>menu(e.currentTarget,[{label:'General settings · v'+VERSION,icon:'settings',action:settings},{label:'Check for updates',icon:'download',action:openUpdateSettings},{label:'Performance diagnostics',icon:'settings',action:openPerformanceDiagnostics},{label:'PDF diagnostics',icon:'file',action:openPDFDiagnostics},{label:'Local Storage & Backup',icon:'archive',action:openBackupSettings}]);$('backup').onclick=openBackupSettings;$('editorMenu').onclick=e=>menu(e.currentTarget,[{label:presentation?'Close external display':'Open external display',icon:'monitor',action:togglePresentation},{label:'Rename',icon:'pen',action:()=>rename(active)},{label:'Export annotated PDF',icon:'share',action:exportPDF},...(active?.type==='pdf'?[{label:'Download original PDF',icon:'download',action:()=>download(active.pdf,active.name+' original.pdf')}]:[{label:'Change paper template',icon:'book',action:async()=>{let p=currentPage(),a=await dialog('Paper template',[{label:'Paper',name:'paper',kind:'select',options:[['grid','Graph paper'],['ruled','Ruled'],['dot','Dot grid'],['blank','Blank']],value:p.paper}]);if(a){p.paper=a.paper;await renderPage();snapshotPage();storeActive()}}}]),{label:'Clear annotations on page',icon:'eraser',action:async()=>{let a=await dialog('Clear page annotations?',[{kind:'message',label:'All ink and text on this page will be removed. You can undo this action.'}],'Clear');if(a&&active){remember(currentPage().strokes.slice());currentPage().strokes=[];clearSelection();changed()}}},{label:'Local Storage & Backup',icon:'archive',action:openBackupSettings},{label:'Check for updates',icon:'download',action:openUpdateSettings},{label:'Performance diagnostics',icon:'settings',action:openPerformanceDiagnostics},{label:'PDF diagnostics',icon:'file',action:openPDFDiagnostics},{label:'Settings · v'+VERSION,icon:'settings',action:settings}]);
document.addEventListener('keydown',e=>{if($('dialog').open||$('backupSettings').open||$('updateSettings').open||$('pdfDiagnostics').open||['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return;if(e.key==='Escape'){cancelColorPick();hideMenu();if(active)clearSelection();return}if(!active)return;if(selectionKeyboard(e))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();redo()}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();finishStroke();storeActive().then(()=>{if(backupConfig?.enabled)runBackup();else if(!localFailures.size)toast('Saved locally')})}if(e.key==='PageDown'){e.preventDefault();goPage(pageIndex+1)}if(e.key==='PageUp'){e.preventDefault();goPage(pageIndex-1)}});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;$('install').hidden=false});$('install').onclick=async()=>{if(installEvent){await installEvent.prompt();installEvent=null;$('install').hidden=true}};window.addEventListener('appinstalled',()=>{$('install').hidden=true});
// Automatic disk backup is secondary to the original IndexedDB working library.
let backupConfig=null,backupPhase='off',backupMessage='',backupLast=0,backupTimer=0,firstDirtyAt=0,backupRevision=0,backedRevision=-1,recoveryRevision=-1,backupRunning=null,backupConfigBusy=false,localPending=0,lastBackupWrite=0,lastBackupDirtyAt=0;
const localFailures=new Set(),diskSupported=typeof window.showDirectoryPicker==='function',permissionOptions={mode:'readwrite'};
function settingTx(mode,fn){return new Promise((res,rej)=>{const t=db.transaction('settings',mode),r=fn(t.objectStore('settings'));t.oncomplete=()=>res(r?.result);t.onerror=t.onabort=()=>rej(t.error||Error('Settings transaction failed'))})}
function renderBackupStatus(){
  let status='Saved locally',detail='Browser storage is active. Automatic disk backups are off.',tone='neutral';
  if(backupConfig?.enabled){
    if(backupPhase==='ready'&&backedRevision===backupRevision){status='Saved to device';detail='Browser storage, editable recovery files and readable PDFs are up to date.';tone='good'}
    else if(backupPhase==='permission'){status='Reconnect backup';detail='Browser copy saved. Grant access to the backup folder again.';tone='warn'}
    else if(backupPhase==='error'){status='Backup unavailable';detail='Browser copy retained. '+backupMessage;tone='warn'}
    else {status='Backup pending';detail='Browser storage is active. A local disk backup is queued.';tone='busy';if(backupPhase==='writing'){status='Backing up…';detail='Saving recovery files separately from the drawing engine.'}else if(backupPhase==='deferred'){status='Backup queued';detail='Browser copy saved. Disk backup will resume when you return to the library.'}else if(recoveryRevision===backupRevision){status='PDFs queued';detail='Editable recovery is saved to your device. Readable PDFs update after you return to the library or choose Back Up Now.'}}
  }
  if(!diskSupported&&!backupConfig?.enabled)detail='This browser does not offer automatic folder access. Manual export and restore still work.';
  if(localPending||dirtyRecord){status='Saving…';tone='busy';detail='Changes are in memory and queued for browser storage.'}
  if(localFailures.size){status='Save failed';tone='warn';detail='One or more changes could not be written to browser storage. Retry the edit before closing.'}
  const label=$('saved');label.textContent=status;label.dataset.tone=tone;label.title=status+' — '+detail+' Click for backup settings.';label.setAttribute('aria-label',label.title);
  $('backupStatus').textContent=status;$('backupStatus').dataset.tone=tone;$('backupDetail').textContent=detail;
  $('backupLocation').textContent=backupConfig?.handle?backupConfig.handle.name+' / '+BACKUP_ROOT+' / '+backupConfig.libraryId:'No folder selected';
  $('backupLast').textContent=backupLast?new Date(backupLast).toLocaleString():'Not verified in this session';
  const busy=!!backupRunning||backupConfigBusy;
  $('backupEnabled').checked=!!backupConfig?.enabled;$('backupEnabled').disabled=busy||!diskSupported||!backupConfig?.handle;
  $('chooseBackup').disabled=busy||!diskSupported||!db;$('reconnectBackup').hidden=!backupConfig?.enabled||backupPhase!=='permission';$('reconnectBackup').disabled=busy;
  $('backupNow').disabled=busy||!backupConfig?.enabled||!diskSupported;$('restoreFolder').disabled=busy||!diskSupported||!db;
  $('manualBackup').disabled=!db||backupConfigBusy;$('manualRestore').disabled=!db||backupConfigBusy;
  $('backup').title='Local Storage & Backup — '+status;$('backup').setAttribute('aria-label',$('backup').title);
}
function markBackupDirty(){backupRevision++;if(!backupConfig?.enabled)return;if(backupPhase!=='permission'&&backupPhase!=='deferred')backupPhase=backupRunning?'writing':'pending';lastBackupDirtyAt=Date.now();if(!firstDirtyAt)firstDirtyAt=lastBackupDirtyAt;scheduleBackup();renderBackupStatus()}
function scheduleBackup(){clearTimeout(backupTimer);backupTimer=0;if(!backupConfig?.enabled||backupRunning||backupConfigBusy||backupPhase==='permission'||(active&&(recoveryRevision===backupRevision||backupPhase==='deferred')))return;const t=Date.now();backupTimer=setTimeout(()=>{runBackup()},batchDelay(firstDirtyAt||t,lastBackupDirtyAt||t,t,BACKUP_IDLE,BACKUP_MAX,lastBackupWrite?lastBackupWrite+BACKUP_MIN:0))}
async function initBackup(){
  try{backupConfig=await settingTx('readonly',s=>s.get('diskBackup'))||null;if(backupConfig?.enabled){backupPhase='pending';if(diskSupported)runBackup();else{backupPhase='error';backupMessage='Automatic folder access is unsupported in this browser.'}}}catch(e){backupPhase='error';backupMessage=e.message;console.warn('Backup settings:',e)}renderBackupStatus();
}
function runBackup(manual=false){
  clearTimeout(backupTimer);backupTimer=0;
  if(!backupConfig?.enabled||backupConfigBusy)return Promise.resolve(false);
  if(backupRunning)return backupRunning;
  if(!manual&&active&&recoveryRevision===backupRevision)return Promise.resolve(true);
  const config=backupConfig;firstDirtyAt=0;let target=backupRevision;
  // Yield once so the running promise is set before permission checks update the UI.
  backupRunning=Promise.resolve().then(async()=>{
    try{
      if(!diskSupported)throw Error('Automatic folder access is unsupported in this browser.');
      const permission=await config.handle.queryPermission(permissionOptions);if(permission!=='granted'){backupPhase='permission';if(manual)toast('Reconnect your backup folder to continue.');return false}
      backupPhase='writing';renderBackupStatus();
      const task=async()=>{if(manual){finishStroke();await flushLocalSave()}await saveQueue.catch(()=>{});if(localFailures.size)throw Error('A browser save failed. Retry the edit first.');target=backupRevision;const portable=manual||!active;return performDiskBackup(config.handle,config.libraryId,{portable,render:r=>makeDocumentPDF(r,{background:!manual}),onRecovery:result=>{recoveryRevision=target;backupLast=result.created;renderBackupStatus()},allowMainThread:()=>manual||!active,readRecords:()=>tx('readonly',s=>s.getAll()),writeLibrary})};
      const result=await (navigator.locks?navigator.locks.request('folio-disk-backup-'+config.libraryId,task):task());
      backupLast=result.manifest.created;lastBackupWrite=Date.now();if(result.portable)backedRevision=target;backupPhase=backedRevision===backupRevision?'ready':'pending';backupMessage='';if(manual)toast('Local backup is up to date');return true;
    }catch(e){if(e.name==='BackupDeferred'){backupPhase=active&&recoveryRevision!==backupRevision?'deferred':'pending';return false}backupPhase=['NotAllowedError','SecurityError'].includes(e.name)?'permission':'error';backupMessage=e.message;console.warn('Local backup:',e);if(manual)toast('Backup failed: '+e.message);return false}
  }).finally(()=>{backupRunning=null;renderBackupStatus();if(backupPhase==='pending'||(backupPhase==='ready'&&backedRevision!==backupRevision))scheduleBackup()});
  renderBackupStatus();return backupRunning;
}
function openBackupSettings(){if(!db){toast('Library is still opening');return}finishStroke();renderBackupStatus();if(!$('backupSettings').open){$('backupNotice').hidden=true;$('backupNotice').textContent='';$('backupSettings').showModal()}}
async function updateBackupConfig(config){await settingTx('readwrite',s=>s.put(config,'diskBackup'));backupConfig=config;backupLast=0;backedRevision=recoveryRevision=-1;backupPhase=config.enabled?'pending':'off';backupMessage='';firstDirtyAt=0;clearTimeout(backupTimer)}
$('chooseBackup').onclick=async()=>{
  if(!diskSupported||backupRunning||backupConfigBusy)return;backupConfigBusy=true;renderBackupStatus();
  try{const handle=await window.showDirectoryPicker({id:'folio-backup',mode:'readwrite',startIn:'documents'});const same=backupConfig?.handle&&await handle.isSameEntry(backupConfig.handle);const libraryId=same?backupConfig.libraryId:'Library-'+crypto.randomUUID();await updateBackupConfig({handle,libraryId,enabled:true});navigator.storage?.persist?.().catch(()=>{});toast('Backup folder connected')}
  catch(e){if(e.name!=='AbortError')toast('Could not connect folder: '+e.message)}finally{backupConfigBusy=false;renderBackupStatus();if(backupPhase==='pending')runBackup()}
};
$('backupEnabled').onchange=async()=>{
  if(!backupConfig||backupRunning||backupConfigBusy){renderBackupStatus();return}const enabled=$('backupEnabled').checked;backupConfigBusy=true;renderBackupStatus();
  try{await updateBackupConfig({...backupConfig,enabled});if(!enabled)toast('Automatic backups paused. Existing files are kept.')}
  catch(e){toast('Could not change backup settings: '+e.message)}finally{backupConfigBusy=false;renderBackupStatus();if(backupPhase==='pending')runBackup()}
};
$('reconnectBackup').onclick=async()=>{
  if(!backupConfig?.enabled||backupConfigBusy||backupRunning)return;backupConfigBusy=true;renderBackupStatus();
  try{const permission=await backupConfig.handle.requestPermission(permissionOptions);if(permission==='granted')backupPhase='pending';else toast('Folder access not granted. Browser copies remain available.')}
  catch(e){toast('Could not reconnect: '+e.message)}finally{backupConfigBusy=false;renderBackupStatus();if(backupPhase==='pending')runBackup(true)}
};
$('backupNow').onclick=()=>runBackup(true);
$('saved').onclick=openBackupSettings;
$('backupClose').onclick=()=>$('backupSettings').close();
$('manualBackup').onclick=()=>{$('backupSettings').close();backup().catch(e=>toast('Export failed: '+e.message))};
$('manualRestore').onclick=()=>{$('backupSettings').close();$('restoreInput').click()};
$('restoreFolder').onclick=async()=>{
  if(!diskSupported||backupConfigBusy||backupRunning)return;backupConfigBusy=true;renderBackupStatus();
  try{
    const root=await window.showDirectoryPicker({id:'folio-restore',mode:'read',startIn:'documents'});const versions=[];
    for(const library of await findLibraries(root))for(const manifest of await listSnapshots(library))versions.push({library,manifest});
    versions.sort((a,b)=>b.manifest.created-a.manifest.created);if(!versions.length)throw Error('No Folio backup versions found. Choose the original backup folder or a Library folder.');
    $('backupSettings').close();
    const a=await dialog('Choose a backup version',[{kind:'message',label:'Select a saved version. Your current library will not be overwritten.'},{kind:'select',name:'version',label:'Backup version',options:versions.map(({manifest:m,library:l},i)=>[String(i),`${new Date(m.created).toLocaleString()} · ${m.entries.length} items · ${l.name.slice(8,16)}`]),value:'0'}],'Continue');
    if(a){const {library,manifest}=versions[Number(a.version)];await restoreItems(await readLibrary(library,manifest))}
  }catch(e){if(e.name!=='AbortError')toast('Restore failed: '+e.message)}finally{backupConfigBusy=false;renderBackupStatus();if(backupPhase==='pending')scheduleBackup()}
};
// Browser permission can change while Folio is closed or in the background.
window.addEventListener('focus',()=>{if(backupConfig?.enabled&&!backupRunning&&!backupConfigBusy&&backedRevision!==backupRevision&&!backupTimer)scheduleBackup()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){finishStroke();flushLocalSave().catch(()=>{});if(backupConfig?.enabled&&backedRevision!==backupRevision&&!backupTimer)scheduleBackup()}});
window.addEventListener('beforeunload',e=>{if(dirtyRecord||localPending||localFailures.size||stroke||selectionGesture){e.preventDefault();e.returnValue=''}});

// Library navigation and pointer-based drag/drop (mouse, pen, or touch on thumbnail).
const motionReduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function animateLibrary(){if(!motionReduced())$('items').animate?.([{opacity:.2,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:180,easing:'ease-out'})}
function animatePaper(){if(!motionReduced())$('paper').animate?.([{opacity:.45},{opacity:1}],{duration:150,easing:'ease-out'})}
let libraryDrag=null, suppressLibraryClickUntil=0;
const library=$('library');
function clearDropTarget(){libraryDrag?.target?.classList.remove('drop-target');if(libraryDrag)libraryDrag.target=null}
function endLibraryDrag(e,commit=false){const d=libraryDrag;if(!d||e&&d.id!==e.pointerId)return;if(commit&&d.dragging&&e){const t=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-drop-parent]');const parent=t?t.dataset.dropParent||null:undefined;d.destination=t&&canMove(records,d.item,parent)?parent:undefined}clearDropTarget();libraryDrag=null;d.ghost?.remove();d.tile.classList.remove('dragging');if(d.dragging){suppressLibraryClickUntil=performance.now()+350;try{if(library.hasPointerCapture(d.id))library.releasePointerCapture(d.id)}catch{}if(commit&&d.destination!==undefined){const r=get(d.item);if(r)moveItem(r,d.destination).catch(e=>toast('Move failed: '+e.message))}}}
library.addEventListener('pointerdown',e=>{const tile=e.target.closest('[data-item-id]');if(!tile||libraryDrag||e.button!==0||e.target.closest('button')||e.pointerType==='touch'&&!e.target.closest('.preview'))return;libraryDrag={id:e.pointerId,item:tile.dataset.itemId,tile,x:e.clientX,y:e.clientY,dragging:false};});
window.addEventListener('pointermove',e=>{const d=libraryDrag;if(!d||d.id!==e.pointerId)return;if(!d.dragging){if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<7)return;d.dragging=true;d.tile.classList.add('dragging');d.ghost=document.createElement('div');d.ghost.className='drag-ghost';d.ghost.innerHTML=icon(get(d.item)?.type==='folder'?'folder':'file');d.ghost.append(document.createTextNode(get(d.item)?.name||'Document'));document.body.append(d.ghost);try{library.setPointerCapture(e.pointerId)}catch{}hideMenu()}if(e.cancelable)e.preventDefault();d.ghost.style.left=e.clientX+12+'px';d.ghost.style.top=e.clientY+12+'px';const t=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-drop-parent]');const parent=t?t.dataset.dropParent||null:undefined;const valid=t&&canMove(records,d.item,parent);clearDropTarget();d.destination=undefined;if(valid){d.target=t;d.destination=parent;t.classList.add('drop-target')}const lr=library.getBoundingClientRect();if(e.clientY>lr.bottom-48)library.scrollTop+=12;else if(e.clientY<lr.top+55&&e.clientY>lr.top)library.scrollTop-=12;},{passive:false});
window.addEventListener('pointerup',e=>endLibraryDrag(e,true));window.addEventListener('pointercancel',e=>endLibraryDrag(e));library.addEventListener('lostpointercapture',e=>endLibraryDrag(e));window.addEventListener('blur',()=>endLibraryDrag());
library.addEventListener('click',e=>{if(performance.now()<suppressLibraryClickUntil){e.preventDefault();e.stopImmediatePropagation()}},true);library.addEventListener('dragstart',e=>e.preventDefault());

// Selection is transient; only committed strokes go into storage, thumbnails and the external display.
const selectionCanvas=$('selectionCanvas'), selectionCtx=selectionCanvas.getContext('2d');
let selectedIndices=[],selectionGesture=null,annotationClipboard=[];
const measureText=(t,w)=>{selectionCtx.save();selectionCtx.font=`${w}px sans-serif`;const n=selectionCtx.measureText(t).width;selectionCtx.restore();return n};
function selectedStrokes(){const p=currentPage();return p?selectedIndices.map(i=>p.strokes[i]).filter(Boolean):[]}
function selectedBounds(){return selectionBounds(selectedStrokes(),measureText)}
function handles(b){return [{x:b.x,y:b.y},{x:b.x+b.w,y:b.y},{x:b.x+b.w,y:b.y+b.h},{x:b.x,y:b.y+b.h}]}
function boxContains(b,p,pad=0){return p.x>=b.x-pad&&p.x<=b.x+b.w+pad&&p.y>=b.y-pad&&p.y<=b.y+b.h+pad}
function updateSelectionActions(){const count=selectedStrokes().length,show=!!active&&tool==='lasso';$('selectionActions').hidden=!show||(!count&&!annotationClipboard.length);$('selectionCount').textContent=count?`${count} selected`:'Annotations';for(const id of ['selectionCopy','selectionDuplicate','selectionDelete','selectionClear'])$(id).hidden=!count;$('selectionPaste').hidden=!annotationClipboard.length}
function paintSelection(){if(!active||tool!=='lasso'){if(selectionCanvas.width!==1||selectionCanvas.height!==1)selectionCanvas.width=selectionCanvas.height=1;return}if(selectionCanvas.width!==ink.width)selectionCanvas.width=ink.width;if(selectionCanvas.height!==ink.height)selectionCanvas.height=ink.height;const c=selectionCtx;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,selectionCanvas.width,selectionCanvas.height);if(!active||tool!=='lasso'||!pageW||!pageH)return;c.setTransform(selectionCanvas.width/pageW,0,0,selectionCanvas.height/pageH,0,0);const unit=1/Math.max(.05,cssScale);c.strokeStyle='#1684df';c.fillStyle='#1684df18';c.lineWidth=1.5*unit;c.lineJoin='round';if(selectionGesture?.kind==='lasso'){const pts=selectionGesture.points;if(!pts.length)return;c.beginPath();c.moveTo(pts[0].x,pts[0].y);for(const p of pts.slice(1))c.lineTo(p.x,p.y);c.save();c.closePath();c.fill();c.restore();c.setLineDash([5*unit,4*unit]);c.stroke();c.setLineDash([]);return}const b=selectedBounds();if(!b)return;c.setLineDash([5*unit,3*unit]);c.strokeRect(b.x,b.y,b.w,b.h);c.setLineDash([]);for(const h of handles(b)){c.beginPath();c.fillStyle='#fff';c.arc(h.x,h.y,4.5*unit,0,2*Math.PI);c.fill();c.stroke()}}
function clearSelection(){if(selectionGesture?.kind==='move'||selectionGesture?.kind==='resize'){const p=currentPage();if(p)p.strokes=selectionGesture.before;selectionGesture=null;if(active)redraw()}selectionGesture=null;selectedIndices=[];paintSelection();updateSelectionActions()}
function startSelection(e){const p=point(e),b=selectedBounds(),g={id:e.pointerId,pointerType:e.pointerType,start:p};if(b){const hs=handles(b),radius=12/Math.max(.05,cssScale),index=hs.findIndex(h=>Math.hypot(h.x-p.x,h.y-p.y)<radius);if(index>=0){g.kind='resize';g.anchor=hs[(index+2)%4];g.from=hs[index];g.bounds=b}else if(boxContains(b,p,5/cssScale)){g.kind='move';g.bounds=b}}if(g.kind){g.before=currentPage().strokes.slice();g.indices=[...selectedIndices];g.changed=false}else{g.kind='lasso';g.points=[p];selectedIndices=[]}selectionGesture=g;ink.setPointerCapture(e.pointerId);paintSelection();updateSelectionActions()}
function moveSelection(e){const g=selectionGesture,p=point(e);if(!g)return;e.preventDefault();if(g.kind==='lasso'){const events=e.getCoalescedEvents?.()||[];for(const event of events.length?events:[e]){const q=point(event),last=g.points.at(-1);if(Math.hypot(q.x-last.x,q.y-last.y)>1/Math.max(.05,cssScale))g.points.push(q)}paintSelection();return}let dx=0,dy=0,scale=1,anchor=g.anchor||g.start;if(g.kind==='move'){dx=p.x-g.start.x;dy=p.y-g.start.y;const b=g.bounds;if(b.w<=pageW)dx=Math.max(-b.x,Math.min(pageW-b.x-b.w,dx));if(b.h<=pageH)dy=Math.max(-b.y,Math.min(pageH-b.y-b.h,dy))}else{const to={x:g.from.x+p.x-g.start.x,y:g.from.y+p.y-g.start.y};const b=g.bounds;const limitX=g.from.x>=anchor.x?(pageW-anchor.x)/b.w:anchor.x/b.w,limitY=g.from.y>=anchor.y?(pageH-anchor.y)/b.h:anchor.y/b.h;scale=resizeFactor(anchor,g.from,to,.1,Math.max(1,Math.min(10,limitX,limitY)))}g.changed=Math.abs(dx)+Math.abs(dy)>0.01||Math.abs(scale-1)>0.001;const pg=currentPage();for(const i of g.indices)pg.strokes[i]=transformStroke(g.before[i],anchor,scale,dx,dy);queueRedraw()}
function finishSelection(e){const g=selectionGesture;if(!g)return;if(e?.type==='pointerup')moveSelection(e);selectionGesture=null;const pg=currentPage();if(!pg)return;if(e?.type==='pointercancel'||e?.type==='lostpointercapture'){if(g.before)pg.strokes=g.before;redraw();updateSelectionActions();return}if(g.kind==='lasso'){const p=g.points,first=p[0];let distance=0;for(const q of p)distance=Math.max(distance,Math.hypot(q.x-first.x,q.y-first.y));if(distance<6/cssScale||p.length<3){let i=pg.strokes.findLastIndex(s=>hit(s,first));selectedIndices=i<0?[]:[i]}else selectedIndices=pg.strokes.flatMap((s,i)=>lassoHits(s,p,measureText)?[i]:[]);paintSelection();updateSelectionActions()}else if(g.changed){remember(g.before);changed();updateSelectionActions()}else{redraw();updateSelectionActions()}}
function copySelection(){const strokes=selectedStrokes();if(!strokes.length)return;annotationClipboard=clone(strokes);updateSelectionActions();toast('Copied '+strokes.length+' annotation'+(strokes.length===1?'':'s'))}
function pasteAnnotations(strokes=annotationClipboard){const pg=currentPage();if(!pg||!strokes.length||$('paper').hidden)return;finishStroke();const before=pg.strokes.slice(),copies=clone(strokes),b=selectionBounds(copies,measureText);if(!b)return;let dx=16,dy=16;if(b.x+b.w+dx>pageW)dx=pageW-b.x-b.w;if(b.y+b.h+dy>pageH)dy=pageH-b.y-b.h;if(b.x+dx<0)dx=-b.x;if(b.y+dy<0)dy=-b.y;const start=pg.strokes.length;pg.strokes.push(...copies.map(s=>transformStroke(s,{x:0,y:0},1,dx,dy)));tool='lasso';selectedIndices=copies.map((_,i)=>start+i);updateToolUI();remember(before);changed();updateSelectionActions()}
function deleteSelection(){finishStroke();const pg=currentPage();if(!pg||!selectedIndices.length)return;const before=pg.strokes.slice(),set=new Set(selectedIndices);pg.strokes=pg.strokes.filter((_,i)=>!set.has(i));selectedIndices=[];remember(before);changed();updateSelectionActions()}
$('selectionCopy').onclick=copySelection;$('selectionDuplicate').onclick=()=>pasteAnnotations(selectedStrokes());$('selectionPaste').onclick=()=>pasteAnnotations();$('selectionDelete').onclick=deleteSelection;$('selectionClear').onclick=clearSelection;
function selectionKeyboard(e){const mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();if(mod&&k==='v'&&annotationClipboard.length){e.preventDefault();pasteAnnotations();return true}if(!selectedIndices.length)return false;if(mod&&k==='c'){e.preventDefault();copySelection();return true}if(mod&&k==='x'){e.preventDefault();copySelection();deleteSelection();return true}if(mod&&k==='d'){e.preventDefault();pasteAnnotations(selectedStrokes());return true}if(k==='delete'||k==='backspace'){e.preventDefault();deleteSelection();return true}return false}

// Touch gestures intercept only touch events, never active pen or mouse strokes.
const viewport=$('viewport'),touches=new Map(),ignoredTouches=new Set();let touchMode=null,pinch=null,touchPan=null;
function resetTouches(){for(const id of touches.keys())ignoredTouches.add(id);touches.clear();touchMode=null;pinch=null;touchPan=null}
function consumeTouch(e){if(e.cancelable)e.preventDefault();e.stopImmediatePropagation()}
function touchPoint(e){return{x:e.clientX,y:e.clientY}}
function cancelFingerDrawing(){hideEraserCursor();if(laser.pointer!==null){laser.cancel(laser.pointer,performance.now());queueLaser(true)}if(stroke){const pg=currentPage();if(pg)pg.strokes=stroke.before;stroke=null;redraw()}if(selectionGesture){clearSelection();redraw()}pan=null}
function beginTouchPan(id){const p=touches.get(id);if(!p)return;touchPan={id,x:p.x,y:p.y,left:viewport.scrollLeft,top:viewport.scrollTop};touchMode='pan'}
function beginPinch(){const ids=[...touches.keys()].slice(0,2),g=pinchGeometry(touches.get(ids[0]),touches.get(ids[1])),r=$('paper').getBoundingClientRect();pinch={ids,distance:g.distance,zoom,x:(g.x-r.left)/Math.max(.001,cssScale),y:(g.y-r.top)/Math.max(.001,cssScale)};touchMode='pinch';touchPan=null}
viewport.addEventListener('pointerdown',e=>{if(pickingColor&&e.pointerType==='touch'&&e.target===ink){pickAt(e);consumeTouch(e);return}if(e.pointerType!=='touch'){if(e.pointerType==='pen'&&touches.size){if(touchMode==='draw')cancelFingerDrawing();resetTouches()}return}if(!active||pageEditBusy||$('paper').hidden||busy){ignoredTouches.add(e.pointerId);consumeTouch(e);return}if((stroke||laser.pointer!==null)&&touchMode!=='draw'||selectionGesture&&selectionGesture.pointerType!=='touch'||pan&&touchMode===null){ignoredTouches.add(e.pointerId);consumeTouch(e);return}touches.set(e.pointerId,touchPoint(e));if(touches.size>=2){if(touchMode==='draw')cancelFingerDrawing();if(touchMode!=='pinch')beginPinch();try{viewport.setPointerCapture(e.pointerId)}catch{}consumeTouch(e);return}const drawing=!penOnly&&tool!=='hand'&&e.target===ink;if(drawing){touchMode='draw';return}beginTouchPan(e.pointerId);try{viewport.setPointerCapture(e.pointerId)}catch{}consumeTouch(e);},true);
viewport.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')return;if(ignoredTouches.has(e.pointerId)){consumeTouch(e);return}if(!touches.has(e.pointerId))return;touches.set(e.pointerId,touchPoint(e));if(touchMode==='draw')return;consumeTouch(e);if(touchMode==='pinch'&&pinch){const [a,b]=pinch.ids.map(id=>touches.get(id));if(!a||!b)return;const g=pinchGeometry(a,b);zoom=Math.min(4,Math.max(.35,pinch.zoom*g.distance/pinch.distance));fit=false;displaySize();const r=$('paper').getBoundingClientRect();viewport.scrollLeft+=r.left+pinch.x*cssScale-g.x;viewport.scrollTop+=r.top+pinch.y*cssScale-g.y;schedulePresentation()}else if(touchMode==='pan'&&touchPan?.id===e.pointerId){viewport.scrollLeft=touchPan.left-(e.clientX-touchPan.x);viewport.scrollTop=touchPan.top-(e.clientY-touchPan.y)}},true);
function endTouch(e){if(e.pointerType!=='touch')return;if(ignoredTouches.delete(e.pointerId)){consumeTouch(e);return}if(!touches.has(e.pointerId))return;const old=touchMode;touches.delete(e.pointerId);if(old!=='draw')consumeTouch(e);if(!touches.size){touchMode=null;pinch=null;touchPan=null;return}if(old==='pinch'||old==='pan'){if(touches.size>=2){if(!pinch?.ids.every(id=>touches.has(id)))beginPinch()}else{pinch=null;beginTouchPan(touches.keys().next().value)}}}
for(const type of ['pointerup','pointercancel','lostpointercapture'])viewport.addEventListener(type,endTouch,true);

let photoTarget=null;
$('insertPhoto').onclick=()=>{if(!active||$('paper').hidden||busy)return;finishStroke();photoTarget={doc:active,page:currentPage()};$('photoInput').click()};
$('photoInput').onchange=async e=>{const file=e.target.files[0],target=photoTarget;e.target.value='';photoTarget=null;if(!file||!target)return;
 const button=$('insertPhoto');button.disabled=true;let url;
 try{
  if(file.size>40*1024*1024)throw Error('Choose a photo smaller than 40 MB.');
  url=URL.createObjectURL(file);const original=new Image();original.src=url;await original.decode();
  if(!original.naturalWidth||!original.naturalHeight)throw Error('Unsupported image. Try JPEG, PNG or WebP.');
  const factor=Math.min(1,2048/Math.max(original.naturalWidth,original.naturalHeight));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(original.naturalWidth*factor));canvas.height=Math.max(1,Math.round(original.naturalHeight*factor));canvas.getContext('2d').drawImage(original,0,0,canvas.width,canvas.height);
  const src=canvas.toDataURL('image/webp',.92),im=new Image();im.src=src;await im.decode();
  if(active!==target.doc||currentPage()!==target.page||$('paper').hidden){toast('Return to the original page and insert the photo again.');return}
  finishStroke();clearSelection();const pg=currentPage(),before=pg.strokes.slice();const scale=Math.min(pg.width*.64/canvas.width,pg.height*.55/canvas.height);const w=canvas.width*scale,h=canvas.height*scale,x=(pg.width-w)/2,y=(pg.height-h)/2;
  photoImages.set(src,im);pg.strokes.push({tool:'photo',src,width:1,points:[{x,y},{x:x+w,y:y+h}]});tool='lasso';selectedIndices=[pg.strokes.length-1];updateToolUI();remember(before);changed();toast('Photo inserted. Drag to move or use a corner to resize.');
 }catch(err){toast('Unable to insert photo. '+(err.message||'Try JPEG, PNG or WebP.'))}finally{if(url)URL.revokeObjectURL(url);button.disabled=false}
};

// Release checks never clear browser storage or force a reload during editing.
let updateRegistration=null, latestVersion=null, updateChecking=null, updateError='', updating=false;
function renderUpdateStatus(){
 $('installedVersion').textContent='Running version: '+VERSION;
 $('latestVersion').textContent='Latest published version: '+(latestVersion||'Not verified');
 const waiting=!!updateRegistration?.waiting, newer=latestVersion&&compareVersions(latestVersion,VERSION)>0;
 $('updateBanner').hidden=!(waiting||newer);$('updateBanner').textContent='Update available'+(newer?' · v'+latestVersion:'');
 $('applyUpdate').disabled=updating||!(waiting||newer);
 $('checkUpdate').disabled=updating||!!updateChecking;$('updateClose').disabled=updating;
 $('updateDetail').textContent=updating?'Saving your work…':updateChecking?'Checking for updates…':updateError|| (waiting?'A new release is ready to install.':newer?'New release published. Save and reload to install.':latestVersion?'You are running the latest verified release.':'Check when connected to the internet.');
}
function watchWorker(worker){if(!worker)return;worker.addEventListener('statechange',renderUpdateStatus)}
async function initUpdates(){
 if(!('serviceWorker'in navigator)||location.protocol==='file:'){updateError='Offline installation is unavailable in this browser.';renderUpdateStatus();return}
 try{updateRegistration=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});updateRegistration.addEventListener('updatefound',()=>{watchWorker(updateRegistration.installing);renderUpdateStatus()});watchWorker(updateRegistration.installing);renderUpdateStatus();await checkUpdates()}
 catch(e){updateError='Service worker registration failed: '+e.message;renderUpdateStatus()}
 setInterval(()=>{if(!document.hidden)checkUpdates()},300000);
 window.addEventListener('online',checkUpdates);window.addEventListener('focus',checkUpdates);
}
function checkUpdates(){
 if(updateChecking)return updateChecking;
 updateError='';updateChecking=Promise.resolve().then(async()=>{
  const results=await Promise.allSettled([(async()=>{const r=await fetch(new URL('version.json',import.meta.url),{cache:'no-store'});if(!r.ok)throw Error('Version check HTTP '+r.status);const v=await r.json();if(!/^\d+\.\d+\.\d+$/.test(v.version))throw Error('Invalid version response');latestVersion=v.version})(),updateRegistration?.update()]);
  const failures=results.filter(x=>x.status==='rejected');if(failures.length)updateError=failures.map(x=>x.reason?.message||String(x.reason)).join(' · ');
 }).finally(()=>{updateChecking=null;renderUpdateStatus()});renderUpdateStatus();return updateChecking;
}
function openUpdateSettings(){renderUpdateStatus();if(!$('updateSettings').open)$('updateSettings').showModal();checkUpdates()}
async function applyUpdate(){
 if(updating)return;
 if(importRunning||busy||$('insertPhoto').disabled||backupConfigBusy){$('updateDetail').textContent='Finish the current import, export or backup operation first.';return}
 updating=true;renderUpdateStatus();
 try{
  finishStroke();if(active)await storeActive();await saveQueue;if(localFailures.size)throw Error('A local save failed. Resolve it before updating.');
  if(backupRunning)await backupRunning;
  if(backupConfig?.enabled&&backedRevision!==backupRevision){const ok=await runBackup(true);if(!ok)throw Error('Browser copy is saved, but the disk backup is not current. Reconnect your backup or pause automatic backup before updating.');}
  await checkUpdates();
  const worker=updateRegistration?.waiting;
  if(worker){await new Promise((resolve,reject)=>{const timer=setTimeout(()=>{navigator.serviceWorker.removeEventListener('controllerchange',changed);reject(Error('Update activation timed out. Try again.'))},20000);function changed(){clearTimeout(timer);navigator.serviceWorker.removeEventListener('controllerchange',changed);resolve()}navigator.serviceWorker.addEventListener('controllerchange',changed);worker.postMessage({type:'SKIP_WAITING'})})}
  else if(updateRegistration?.installing)throw Error('The new release is still downloading. Check again shortly.');
  else if(!latestVersion||compareVersions(latestVersion,VERSION)<=0)throw Error('No newer release is ready.');
  location.reload();
 }catch(e){updating=false;updateError=e.message;renderUpdateStatus()}
}
$('updateBanner').onclick=openUpdateSettings;$('checkUpdate').onclick=checkUpdates;$('applyUpdate').onclick=applyUpdate;$('updateClose').onclick=()=>{if(!updating)$('updateSettings').close()};$('updateSettings').addEventListener('cancel',e=>{if(updating)e.preventDefault()});
async function openPDFDiagnostics(){
 if(importRunning||busy){toast('Finish the current PDF operation first.');return}const d=$('pdfDiagnostics');if(!d.open)d.showModal();$('pdfDiagnosticResult').textContent='Running checks…';$('pdfDiagnosticRetry').disabled=true;
 try{
  const prior=lastPDFError;const lines=['App: '+VERSION,'Expected PDF.js: '+PDF_VERSION,'Connection: '+(navigator.onLine?'online':'offline'),'Service worker: '+(navigator.serviceWorker?.controller?'active':'not controlling this page')];
  if(prior)lines.push('Last PDF error: '+prior);
  lines.push('PDF asset directory: '+new URL(VENDOR,import.meta.url).href);
  try{const r=await fetch(new URL('version.json',import.meta.url),{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);const v=await r.json();lines.push('Published build: '+v.version);if(v.version!==VERSION)lines.push('App and published build differ. Save work and use Check for updates.');if(v.pdfVendor!==VENDOR.slice(2,-1))lines.push('Published PDF directory does not match this app.')}catch(e){lines.push('Published build manifest unavailable: '+e.message+' — check GitHub Pages is set to GitHub Actions, not branch deployment.')}
  const names=['pdf.compat.mjs','pdf.worker.compat.mjs','pdf-lib.mjs'];const checks=await Promise.all(names.map(n=>probeAsset(assetURL(import.meta.url,n))));names.forEach((n,i)=>lines.push(n+': '+checks[i].detail+(checks[i].ok?'':' · check failed')));
  try{const pdf=await openPDFBytes(samplePDF());try{const page=await pdf.getPage(1),v=page.getViewport({scale:1}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;await page.render({canvasContext:c.getContext('2d'),viewport:v}).promise;lines.push('PDF render test: passed')}finally{await pdf.destroy()}}catch(e){lines.push('PDF render test: '+e.message)}
  try{const lib=await getPdfLib();const pdf=await lib.PDFDocument.create();pdf.addPage();await pdf.save();lines.push('PDF export test: passed')}catch(e){lines.push('PDF export test: '+e.message)}
  if(prior)lastPDFError=prior;$('pdfDiagnosticResult').textContent=lines.join('\n');
 }catch(e){$('pdfDiagnosticResult').textContent=e.message}finally{$('pdfDiagnosticRetry').disabled=false}
}
$('pdfDiagnosticRetry').onclick=openPDFDiagnostics;$('pdfDiagnosticClose').onclick=()=>$('pdfDiagnostics').close();$('pdfDiagnosticCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('pdfDiagnosticResult').textContent);toast('Diagnostics copied')}catch{toast('Select the diagnostic text to copy it.')}};
async function init(){try{db=await openDB();records=await tx('readonly',s=>s.getAll());renderLibrary();updateToolUI();await initBackup();initUpdates()}catch(e){toast('Could not open local library: '+e.message)}}init();

// UI gesture isolation; document gestures remain in the editor pointer controller.

(() => {
  const textTarget = target => target instanceof Element && !!target.closest('input,textarea,[contenteditable]:not([contenteditable="false"]),pre');
  const stopNative = e => { if (e.cancelable) e.preventDefault(); };
  // Safari may ignore the viewport zoom limit. Cancel native gesture defaults,
  // without stopping pointer events used by Folio's document zoom controller.
  for (const type of ['gesturestart','gesturechange','gestureend']) {
    document.addEventListener(type, stopNative, {capture:true,passive:false});
  }
  // Fallback for browser pinch outside the canvas; the canvas already owns its
  // touch gestures and uses pointer capture for its independent pinch zoom.
  document.addEventListener('touchmove', e => {
    if (e.touches.length > 1 && !(e.target instanceof Element && e.target.closest('#viewport'))) stopNative(e);
  }, {capture:true,passive:false});
  // Trackpad pinch is commonly delivered as Ctrl+wheel in Chromium.
  document.addEventListener('wheel', e => { if (e.ctrlKey) stopNative(e); }, {capture:true,passive:false});
  document.addEventListener('selectstart', e => { if (!textTarget(e.target)) stopNative(e); }, true);
  document.addEventListener('contextmenu', e => {
    if (!textTarget(e.target) && (e.pointerType === 'pen' || e.pointerType === 'touch' || (!e.pointerType && matchMedia('(any-pointer:coarse)').matches))) stopNative(e);
  }, true);
})();

// Shared editor hover labels: immediate, no native title bubbles or touch popups.
(() => {
 const editor=$('editor');
 const scope='.toolbar button,.header-controls button,.page-navigation button,.selection-actions button,.sidebar-title button';
 const pill=document.createElement('div');pill.id='toolHoverLabel';pill.className='tool-hover-label';pill.setAttribute('aria-hidden','true');pill.hidden=true;document.body.append(pill);
 let current=null;
 const buttonFor=target=>target instanceof Element?target.closest(scope):null;
 const normalize=b=>{
  if(b.hasAttribute('title')){const title=b.getAttribute('title');b.dataset.hoverLabel=title;if(title&&!b.hasAttribute('aria-label'))b.setAttribute('aria-label',title);b.removeAttribute('title');}
 };
 const hide=()=>{current=null;pill.hidden=true;};
 const place=()=>{
  if(!current||!current.isConnected||editor.hidden||!current.getClientRects().length){hide();return;}
  const r=current.getBoundingClientRect(),w=pill.offsetWidth,h=pill.offsetHeight,gap=8,edge=8;
  const vw=document.documentElement.clientWidth,vh=document.documentElement.clientHeight;
  const preferAbove=!!current.closest('.page-navigation');
  const below=r.bottom+gap,above=r.top-gap-h;
  let y=preferAbove?above:below;
  if(y<edge||y+h>vh-edge)y=preferAbove?below:above;
  pill.style.left=Math.max(edge,Math.min(vw-edge-w,r.left+(r.width-w)/2))+'px';
  pill.style.top=Math.max(edge,Math.min(vh-edge-h,y))+'px';
 };
 const show=b=>{
  if(!b||editor.hidden||b.disabled)return hide();normalize(b);
  const label=b.dataset.hoverLabel||b.getAttribute('aria-label');if(!label)return hide();
  if(current===b&&!pill.hidden&&pill.textContent===label)return;
  current=b;pill.textContent=label;pill.hidden=false;place();
 };
 editor.querySelectorAll(scope).forEach(normalize);
 const observer=new MutationObserver(records=>{
  for(const m of records){
   if(m.type==='attributes'&&m.attributeName==='title'&&m.target.matches(scope)){normalize(m.target);if(m.target===current)show(current);}
   if(m.type==='childList')for(const n of m.addedNodes)if(n instanceof Element){if(n.matches(scope))normalize(n);n.querySelectorAll(scope).forEach(normalize);}
  }
  if(current&&(!current.isConnected||editor.hidden||current.disabled||!current.getClientRects().length))hide();
 });
 observer.observe(editor,{subtree:true,childList:true,attributes:true,attributeFilter:['title','hidden','disabled']});
 editor.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse'&&!(e.pointerType==='pen'&&e.buttons===0&&e.pressure===0))return;const b=buttonFor(e.target);if(b&&b!==buttonFor(e.relatedTarget))show(b);});
 editor.addEventListener('pointerout',e=>{if(current===buttonFor(e.target)&&current!==buttonFor(e.relatedTarget))hide();});
 editor.addEventListener('focusin',e=>{const b=buttonFor(e.target);if(b?.matches(':focus-visible'))show(b);});
 editor.addEventListener('focusout',e=>{if(current===buttonFor(e.target))hide();});
 document.addEventListener('pointerdown',hide,true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')hide();},true);
 window.addEventListener('resize',hide);window.addEventListener('scroll',hide,true);window.addEventListener('blur',hide);
 for(const type of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(type,hide);
})();

// Expandable view dock: preserve document viewport; adjust only the floating page strip.
(()=>{
 const dock=$('viewDock'),btn=$('expandViewDock'),group=$('dockViewControls'),editor=$('editor');
 const setExpanded=on=>{dock.dataset.expanded=String(on);group.inert=!on;group.setAttribute('aria-hidden',String(!on));btn.setAttribute('aria-expanded',String(on));btn.title=on?'Hide viewing controls':'Show viewing controls';btn.setAttribute('aria-label',btn.title);};
 btn.addEventListener('click',()=>setExpanded(dock.dataset.expanded!=='true'));
 const updateDockOffset=()=>{if(editor.hidden||!dock.offsetHeight)return;editor.style.setProperty('--nav-bottom',`calc(max(12px,env(safe-area-inset-bottom,0px)) + ${dock.offsetHeight+10}px)`);};
 if(window.ResizeObserver)new ResizeObserver(updateDockOffset).observe(dock);
 window.addEventListener('resize',updateDockOffset);updateDockOffset();
})();

