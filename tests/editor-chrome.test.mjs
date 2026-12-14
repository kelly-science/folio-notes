import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const html=read('index.html'),js=read('app.js'),css=read('style.css');
assert.ok(!html.includes('editor-header')&&!html.includes('docTitle')&&!js.includes('docTitle'));
const tab=html.slice(html.indexOf('class="tab-strip"'),html.indexOf('class="toolbar"'));
for(const id of ['tabs','saved','undo','redo','present','export','editorMenu'])assert.ok(tab.includes(`id="${id}"`),id);
assert.match(html,/class="toolbar-back"><button id="back"/);
assert.ok(!js.includes('if(r===active)rename(r)'));assert.ok(js.includes('updateTabMarquees'));assert.ok(js.includes('new-document-outline'));assert.ok(html.includes('class="editor-glass"'));assert.ok(html.includes('id="insertPhoto"'));assert.ok(css.includes('--active-pill-fill'));assert.ok(css.includes('tab-title-marquee'));
assert.match(css,/\.tab-actions\{position:absolute;right:5px/);
assert.match(css,/\.tabs::after\{content:'';flex:0 0 var\(--tab-inset/);
assert.ok(!js.includes('drag-grip'));
assert.match(js,/e.pointerType==='touch'&&!e.target.closest\('\.preview'\)/);
assert.match(js,/classList.toggle\('landscape',p.width>p.height\)/);
assert.match(js,/width:source.width,height:source.height/);
assert.match(html,/id="addPageSide"[^>]*><span class="add-page-outline"[^>]*><span data-icon="plus"/);
assert.ok(!html.includes('id="addPage"'));
assert.ok(!css.includes('.page-navigation .landscape .add-page-outline'));
assert.match(css,/\.tab-actions\{[^}]*border-radius:999px;[^}]*backdrop-filter:blur\(20px\)/);
assert.match(css,/\.tab-strip \.tab\{[^}]*border-radius:999px/);
assert.match(css,/\.tab-strip \.tabs\{[^}]*background:transparent/);
assert.match(css,/\.searchbox\{[^}]*border-radius:999px/);
assert.match(css,/\.segmented\{[^}]*border-radius:999px/);
assert.ok(!css.match(/\.toolbar-back\{[^}]*border-right/));
assert.ok(!js.includes('Documents are saved in this browser'));
assert.ok(js.includes('rotate(45 12 12)')); 
assert.match(css,/\.page-sidebar \.landscape \.add-page-outline\{width:110px;height:78px\}/);
const pkg=JSON.parse(read('package.json'));assert.equal(pkg.version,'0.1.34');for(const f of ['build.mjs','sw.js','.github/workflows/pages.yml'])assert.ok(read(f).includes('laser-v0.1.6.js'));
assert.match(css,/\.tab-strip\{[^}]*background:rgba\(139,141,147,\.44\);[^}]*backdrop-filter:blur\(14px\)/);
for(const selector of ['.tab-strip .tab','.tab-actions'])assert.ok(css.includes(selector+'{')&&css.slice(css.indexOf(selector+'{')).split('}')[0].includes('height:var(--tab-pill-height)'));
assert.match(css,/\.tab-strip \.tab-close\{[^}]*width:var\(--tab-hit\);height:var\(--tab-hit\);[^}]*border-radius:50%/);
assert.match(css,/\.editor \.workspace\{position:absolute;inset:0;z-index:0;margin:0\}/);
assert.match(js,/clientHeight-coveredViewportTop/);
assert.match(css,/@media \(orientation:portrait\)/);
assert.match(css,/\.editor \.workspace\{flex-direction:row\}/);
assert.match(css,/\.page-sidebar \.page-scroll\{[^}]*overflow-x:auto;overflow-y:hidden;touch-action:pan-x/);
assert.match(html,/id="pageScroll" class="page-scroll"><div id="pageList"><\/div><button id="addPageSide"/);
assert.match(js,/matchMedia\('\(orientation: portrait\)'\)/);
assert.match(js,/aria-expanded',String\(open\)/);
assert.match(css,/\.editor \.page-sidebar\{position:absolute;inset:calc\(var\(--chrome-height\)/);
assert.match(css,/\.editor \.page-sidebar\.is-open\{opacity:1;visibility:visible;pointer-events:auto/);
assert.match(css,/backdrop-filter:blur\(19px\) saturate\(135%\)/);
assert.match(html,/id="pageSidebar"[^>]*aria-hidden="true" inert/);
assert.ok(!js.slice(js.indexOf('function setPageNavigator('),js.indexOf('portraitNavigator.addEventListener')).includes('displaySize('));
assert.match(html,/maximum-scale=1,user-scalable=no/);
assert.match(css,/user-select:none;-webkit-touch-callout:none/);
assert.match(js,/\['gesturestart','gesturechange','gestureend'\]/);
assert.match(js,/if \(e.ctrlKey\) stopNative\(e\)/);
assert.match(js,/if \(!textTarget\(e.target\)\) stopNative\(e\)/);
console.log('PASS: two-row editor, action cluster, centered marquee titles, thumbnail drag, orientation-aware add-page controls, and versioned deployment wiring (source checks).');

assert.match(css,/bottom:auto;height:fit-content;max-height:max\(0px,calc\(100% - var\(--chrome-height\)/);
assert.match(css,/width:max-content;max-width:calc\(100% - 2 \* var\(--nav-gap\)\);height:fit-content/);
assert.match(js,/\$\('addPageSide'\)\.hidden=false/);
assert.match(js,/if\(doc.type==='pdf'\)p.appended=true/);
assert.match(js,/if\(pdf&&!p.appended\)/);
assert.match(js,/if\(r.type==='pdf'&&!r.pdfPagesEdited&&r.pages.every\(p=>!p.strokes\?\.length&&!p.appended\)\)return r.pdf/);
console.log('PASS: content-sized overlay, add-page tile and appended PDF page routing.');

// Fullscreen control lives immediately after zoom, not in the presentation popup.
assert.match(html,/id="zoomIn"[^>]*><\/button><\/div><button id="fullscreen"/);
assert.match(js,/const enter=root.requestFullscreen\|\|root.webkitRequestFullscreen/);
assert.match(js,/const exit=document.exitFullscreen\|\|document.webkitExitFullscreen/);
assert.match(js,/\['fullscreenchange','webkitfullscreenchange'\]/);
assert.match(js,/b.dataset.icon=on\?'minimize':'maximize'/);
console.log('PASS: fullscreen button placement, native request/exit and browser state synchronization wiring.');

// Restore the first fullscreen outline glyph (v0.1.26), not the solid ChromeOS corners.
assert.ok(js.includes(`maximize:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',minimize:'<path d="M3 8h5V3m13 5h-5V3M8 21v-5H3m13 5v-5h5"/>'`));
assert.match(html,/class="header-controls"><button id="saved"[^>]*>[^<]*<\/button><div class="tab-actions"/);
assert.match(js,/querySelector\('.header-controls'\)/);
assert.match(css,/\.tab-strip \.header-controls \.tab-actions\{background:none;border:0;border-radius:0;box-shadow:none;backdrop-filter:none/);
assert.match(css,/\.tab-strip \.header-controls \.tab-actions \.icon-btn svg\{width:21px;height:21px/);
for(const id of ['backupEnabled','smartShapes'])assert.match(html,new RegExp(`class="switch-control"><input[^>]*id="${id}"[^>]*><span class="switch-track"`));
assert.ok(js.includes("input.setAttribute('role','switch')"));assert.ok(js.includes("label.className='setting-switch'"));
assert.match(css,/input:checked\+\.switch-track::before\{transform:translateX\(18px\)/);
console.log('PASS: original fullscreen glyph, separate status, flat header controls, and accessible animated switches.');

// Approved raster tools, separate grouping, selected-tool settings and page editing.
for(const t of ['pen','eraser','pencil','highlighter','laser']){const path=`icons/tool-${t}-v0.1.34.png`;const png=readFileSync(new URL('../'+path,import.meta.url));assert.equal(png.readUInt32BE(0),0x89504e47);assert.ok(html.includes(path));assert.ok(read('sw.js').includes(path))}
assert.ok(!html.includes('id="inkOptions"')&&!js.includes("$('inkOptions')"));
assert.match(js,/if\(repeat&&configurableTools.has\(next\)\)\{if\(panelOpen\(\)\)closeToolPanel\(\);else openInkOptions\(\);return;/);
assert.match(html,/data-tool="laser"[^]*?<\/div><div class="utility-tool-section"/);
assert.ok(html.includes('id="editPages"')&&js.includes('startPageDrag')&&js.includes('finishPageDrag'));
assert.ok(js.includes('pdfDoc.getPage(p.sourcePage??pageIndex+1)')&&js.includes('pdf.getPage(p.sourcePage??i+1)')&&js.includes('edited.copyPages(original'));
assert.match(js,/dismissOnly[^]*?stopImmediatePropagation\(\)\}\n\},true\);/);
assert.ok(read('storage-backup-v0.1.34.js').includes('appended,sourcePage'));
console.log('PASS: approved drawing icons, grouped toolbar, direct options, page editing, source PDF identity and outside-tap dismissal.');

// Collapsed portrait edit slots must fit their zero-height grid row.
assert.match(css,/\.page-edit-item \.page-action-slot\{grid-row:2;min-height:0;align-self:stretch\}/);

// Approved glass panel replaces the old modal; palette navigation stays mounted.
assert.match(html,/<aside id="inkSettings"[^>]*right-tool-panel[^>]*aria-hidden="true" inert/);
assert.ok(!html.includes('<dialog id="inkSettings"'));
for(const id of ['panelToolView','expandedPalette','customPalette','panelBack','toolHeroArt','colorHex','pageEyedropper','addPaletteColor','laserHold','laserFade'])assert.ok(html.includes(`id="${id}"`),id);
assert.match(css,/\.editor \.right-tool-panel\{position:absolute/);
assert.match(css,/\.panel-screen\{[^}]*transition:transform 260ms/);
assert.match(js,/c\.clientWidth,h=c\.clientHeight/);
assert.ok(js.includes("localStorage.setItem('folio.paletteColors'"));
assert.ok(js.includes("localStorage.setItem('folio.laserHold'"));
assert.ok(js.includes("panelReturnAfterPick=false;setDraftHex(value);showToolPanel('custom')"));
console.log('PASS: glass tool panel, mounted palette navigation, proportional previews, persistent custom colors and laser timing.');

// Navigation and viewing controls are exclusively in the expandable overlay.
const dock=html.slice(html.indexOf('<nav id="viewDock"'),html.indexOf('</nav>',html.indexOf('<nav id="viewDock"')));
for(const id of ['pages','prevPage','nextPage','pageIndicator','touchMode','zoomOut','zoomIn','zoomLabel','fullscreen','expandViewDock'])assert.ok(dock.includes(`id="${id}"`),id);
assert.ok(dock.includes('data-tool="hand"')&&dock.includes('role="switch" aria-checked="true"')&&dock.includes('aria-hidden="true" inert'));
assert.ok(!html.slice(html.indexOf('<div class="toolbar">'),html.indexOf('<div class="workspace">')).includes('data-tool="hand"'));
assert.ok(!dock.includes('id="addPage"')&&!js.includes("$('addPage')"));
assert.match(js,/setAttribute\('aria-checked',String\(penOnly\)\)/);
assert.match(css,/\.view-dock\[data-expanded="true"\] #expandViewDock svg\{transform:rotate\(45deg\)\}/);
assert.ok(js.includes('observe(dock)')&&js.includes("group.inert=!on"));
console.log('PASS: centered expandable dock, negative-space plus, accessible pen-only switch, independent overlay geometry wiring.');

// Smart Shapes remains configurable without a redundant toolbar dot.
assert.ok(!read("style.css").includes("smart-on"));
assert.ok(!read("app.js").includes("smart-on"));
assert.ok(read("app.js").includes("Smart shapes on"));
