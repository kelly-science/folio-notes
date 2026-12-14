# v0.1.34 — Tool Indicator Cleanup

Removed the blue Smart Shapes dot on the pen tool. Smart Shapes settings and selected-tool highlighting remain unchanged.

## v0.1.33 — Expandable View Toolbar

Centered overlay dock with page navigation, green plus / red X, pan, labeled Pen only switch, zoom and fullscreen. Add page remains in the navigator. The document viewport and projection geometry are unchanged.

## v0.1.32 — Glass Tool & Color Panel

- Replaces modal ink options with a floating right-side overlay matching the page navigator. Re-select a tool to open or close its settings; changes apply immediately.
- Expanded five-column palette, sliding custom color editor, saved custom colors, hue/saturation/brightness and HEX controls, page and supported screen eyedroppers.
- Natural-aspect eraser and text previews; laser persistence and fade settings are stored locally. The first three toolbar presets remain fixed, with the fourth showing the latest additional color.
- The document and presentation viewport are independent of the panel. Existing PDF, storage, page editing, and ink engines are retained.

## v0.1.31 — Drawing Tools & Page Editing

Approved PNG drawing tools, reselect-to-configure, flat header, page editing with drag handles and persistent PDF page mapping, and outside-tap menu dismissal. Export and backups respect the edited page order; original imported PDFs are retained.

## v0.1.29 — Elevated Glass & Settings Switches

- Animated accessible switches for general settings, automatic backups, and smart shapes.
- Restored the original v0.1.26 fullscreen glyph.
- Copied the CMDeck Build 126 universal command pill dark-glass material; compact Folio dimensions retained. Save status is separate and still opens backup settings.
- Updated tab overflow inset to account for the complete header control group.

## v0.1.23 — Floating glass navigator and UI gesture isolation

- Approved floating navigator: left slide-over in landscape, bottom slide-up in portrait, rounded translucent glass, independent of document dimensions and presentation crop.
- Browser viewport zoom protection and Safari gesture guards; document-only pinch remains enabled. UI text selection and native touch/pen callouts are suppressed outside editable text and diagnostic reports.
- Existing storage, rendering workers, PDF dependencies and manifest identity remain unchanged.

# v0.1.18 — Notebook Icon

Replaces the installed PWA icon, favicon, Apple touch icon, and library header with supplied notebook artwork. A separately padded maskable icon protects the notebook from OS icon cropping. Existing manifest identity, storage, PDF engine and backup behavior are unchanged. Installed icon refresh timing is controlled by the browser/OS.

# v0.1.9 — Unified Glass & Photos

Merges approved experimental preview v4 into the full PWA. The New tile replaces the toolbar button; tabs have fixed width, centered marquee labels, and a matching action pill. Insert Photo creates editable, locally stored image annotations; lasso to move, resize, copy or delete. PDF export waits for embedded photos to decode. Existing IndexedDB and backup formats are retained. The GitHub build uses versioned app and stylesheet assets.

# Folio Notes · v0.1.8

A dark, Goodnotes-inspired, local-first notebook and PDF annotation PWA designed for ChromeOS, tablets, and desktop browsers. The app name is provisional. No account or server is required for documents. GitHub Pages serves only the application code, not your files.

## Publish with GitHub Pages

1. Extract this ZIP. Create a new repository named `folio-notes` in GitHub Desktop, with the extracted project files at the repository root (including the hidden `.github/workflows/pages.yml` and `.gitignore`). Use `main` as the default branch.
2. Commit and publish the repository to GitHub. A public repository is simplest for free GitHub Pages. Do not commit student files, backups or private PDFs.
3. In GitHub, open the repository → **Settings → Pages → Build and deployment → Source → GitHub Actions**.
4. Go to the **Actions** tab → **Deploy Folio Notes** → **Run workflow** on `main` (or push a new commit). This builds the site and hosts PDF.js and PDF-lib locally with it.
5. Open the Pages URL shown by GitHub. For a repository called `folio-notes`, it is normally `https://YOUR-USERNAME.github.io/folio-notes/`.
6. On a Chromebook, open the site in Chrome and use its install icon / browser menu → Install page as app (if school policy permits).

If you prefer terminal instead of GitHub Desktop, from the extracted folder run:

```bash
git init -b main
git add .
git commit -m "Initial Folio Notes PWA"
git remote add origin https://github.com/YOUR-USERNAME/folio-notes.git
git push -u origin main
```

Create the empty GitHub repository first. Set Pages source to GitHub Actions as described above. The workflow is triggered on subsequent pushes; no manual vendor files are needed.

## PDF engine troubleshooting (v0.1.2)

This release bundles the compatibility (legacy) PDF.js distribution with its matching worker. The deployed HTML references a new versioned application script so older cached source files do not mask the fix. PDF loading errors report the underlying import error or HTTP status. No CDN or npm installation is required for end users.

If PDF import still fails, confirm Pages Source is **GitHub Actions**, check that the latest **Deploy Folio Notes** workflow succeeds, and test in a private browser window. Do not clear all site data: local notebooks are stored in IndexedDB. Export a library backup before any destructive browser storage changes.

## Run locally (macOS/Linux)

Install Node.js 22 and Python 3, then from the extracted folder:

```bash
npm install
npm run build
npm start
```

Visit `http://localhost:8080/`. Use the built `dist/` directory, not the source HTML opened directly. The app depends on ES modules and a secure context (HTTPS or localhost) for PWA features.

## Features

- Visual grid with live first-page thumbnails, nested folders, favorites, search, grid/list toggle and sort.
- Rename, move, duplicate and delete documents. Delete folders recursively with confirmation.
- Multi-page notebooks with blank, graph, dot or ruled paper; tabbed editor and page navigator.
- PDF import via PDF.js 4.10.38, page-by-page display and independent editable ink layers. PDF file remains unchanged.
- Pressure-aware pen, highlighter, stroke eraser, line, rectangle, typed text, widths and colors. Undo/redo scoped to the current page session.
- Pointer Events distinguish active pens, mouse and touch. Pen-only mode (default) ignores finger ink and supports finger panning; physical palm rejection depends on device and OS. Switch off via the stylus toolbar icon to enable finger drawing. Mouse remains enabled for desktop use. Some pen eraser/barrel buttons map to the eraser if the browser exposes them.
- Page-fit and zoom buttons, keyboard shortcuts Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, Ctrl/Cmd+S and Page Up/Down.
- IndexedDB local storage and autosave after each completed edit; backup and restore (merge as copies) via library toolbar.
- Annotated PDF export uses PDF-lib 1.17.1. Export flattens pages into raster images at up to 2x PDF point resolution, so searchable/selectable original text is not retained in exports. Original PDF remains downloadable separately. Password-protected PDFs are not supported in this initial release.
- PWA manifest and service worker precache the built app and PDF dependencies. First visit must be online and caching must finish before offline use. Changes to deployment receive a content-hashed cache version.

## External display / presentation mode (v0.1.1)

1. Open a notebook or PDF. Click the monitor icon in the editor header (also available in Document options).
2. Drag the new, read-only window onto the extended external display.
3. Double-click the presentation surface or press **F** while the presentation window is focused to enter fullscreen. Escape exits fullscreen. Browser/OS fullscreen controls are a fallback when the API is unavailable.
4. Return focus to the main editor and write normally. The audience sees the same visible page area, in-progress pen strokes, erasing, undo/redo, page/tab changes, pan and zoom. The presentation scales proportionally with the window; different aspect ratios may leave empty margins.
5. Click the highlighted monitor icon to stop, or close the presentation window. Returning to the document library blanks the audience view; opening another document resumes it. Reloading or closing the editor closes the presentation.

The popup is local and uses the existing rendered paper and ink canvases, so it requires no screen-capture permission, network connection, separate PDF rendering, or additional database. It never shows library thumbnails, dialog boxes, menus or editor toolbars. Browser or device policies may retain a title/address bar in normal window mode, prevent popups, or prevent fullscreen. Extend rather than mirror the physical displays for independent windows. The app does not automatically move windows to a specific monitor.

## Storage and school use

No user data is sent to GitHub by this app. The site is public but the library is local to the browser profile and origin. Clearing site data, switching profiles, school-managed session resets, storage eviction, or moving to a different URL may remove access. Export backups regularly. For student use, confirm district policies and test storage persistence and install permissions on managed Chromebooks. No cloud sync, accounts, collaborative editing, handwriting recognition or teacher dashboard yet. The app does not claim compliance certification.

## Validation and next steps

Source JavaScript syntax checks and presentation controller unit tests (`npm test`) passed. Tests cover canvas composition, coalesced updates, scroll geometry, resize, privacy blanking, fullscreen request dispatch, popup close and blocked-popup handling using mocked browser APIs. Actual browser execution was blocked by environment policy, and PDF dependencies were not installed; real popup/fullscreen behavior, physical monitors, PDF rendering/export, PWA installation, offline caching, and pen hardware behavior have not been verified. Test these before classroom deployment. Recommended acceptance sequence: create folder, create notebook, draw and undo, reload, import multi-page PDF, annotate page 2 with active pen, check finger panning and palm behavior, export and open PDF, install PWA, disconnect network, reopen, export/restore backup. Test large PDFs and district-managed Chromebook policies. GitHub Actions builds the dependencies on deployment.

Libraries: [PDF.js](https://github.com/mozilla/pdf.js) (Apache-2.0); [pdf-lib](https://github.com/Hopding/pdf-lib) (MIT). Third-party licenses are copied into the built site.

## Automatic local storage and recovery (v0.1.3)

Open **Local Storage & Backup** using the archive icon in the library, the editor's document options menu, or the save status in the editor header. Choose a dedicated folder in Chromebook Files (for example My files / Folio Notes; Chrome may block selecting system roots). Grant read/write access. If offered, allow access on every visit. Existing browser records are migrated in place; the database name and item store are unchanged.

- IndexedDB remains the primary working store. Each completed edit is queued for a browser save. After roughly 3 seconds of inactivity (or about 15 seconds of repeated completed edits), the app backs up the committed library. Click Back Up Now to trigger a write immediately. Wait for Saved to device before closing.
- The selected folder contains `Folio Notes Backups/Library-<id>/Documents`, `library.json`, and `Previous Versions`. Every `.folio` file contains a JSON metadata header, editable ink, thumbnails and the original PDF bytes, if applicable. Names and folder relationships are preserved in the library index rather than duplicated as physical folder paths. Unchanged documents are shared between versions; the latest three complete library versions are retained, and old referenced versions are pruned only after the new index is written. Interrupted writes may leave harmless unused files. No existing folder outside this backup namespace is removed.
- To recover the entire library, click **Restore from Folder** and select the original chosen folder, `Folio Notes Backups`, or the `Library-...` directory. Choose the desired dated version. For a single document, click **Restore file** and select a `.folio` file from Documents. Older manual JSON backups remain compatible. All restores import new copies and do not overwrite current items.
- The archive button and editor save status show when the browser copy has saved, when disk backup is pending, or when permission is missing. Use Reconnect when prompted. A paused backup leaves existing files intact. Backup permissions depend on Chrome/Edge, installation and school-managed device policy; browsers without the File System Access API retain manual JSON export and restore. Backups require an open application; background/closing browser writes are not guaranteed.
- The automatic folder is not a sync service or a substitute for a second-device backup. Files are not encrypted by Folio and can be lost if the device is wiped, so use a school-approved external or cloud backup where appropriate. Do not commit backup files to GitHub.

## Visual & interaction update (v0.1.4)

- **Library:** New is in the header beside Backup. The bottom navigation is a compact horizontal pill. The redundant Documents/count heading and New tile are removed. Drag a document or folder onto another folder to move it. In a folder, drop it onto a breadcrumb (including Documents for the root). A blue outline marks a valid destination. On touch screens, drag directly from the thumbnail; scroll using the surrounding list or grid. Choose Move to folder from the item menu for an accessible alternative. Circular folder moves are prevented.
- **Transitions:** library/editor and folder navigation, page changes, menus, dialogs, sidebar and toasts have short animations; reduced-motion preferences are respected.
- **Pinch zoom:** two fingers zoom and pan around the gesture midpoint. One finger pans in pen-only mode. With finger drawing enabled, adding a second finger cancels the unfinished touch stroke and begins a pinch. Pen and mouse strokes stay separate. Zoom is a display transform; it does not change the original PDF or page coordinates.
- **Colors:** round fixed-size palette buttons plus the rainbow-ring custom color control (browser color picker). The last custom color is remembered.
- **Lasso:** select the dashed-loop tool and enclose ink, highlights, shapes or typed text. Tap an annotation for single selection. Drag inside the dashed blue box to move; drag a corner handle to resize proportionally. Use the floating selection controls to copy, paste, duplicate, delete or deselect. Copy/paste works across pages and documents within the current app session. Keyboard shortcuts: Ctrl/Cmd+C, X, V, D, Delete/Backspace, Escape. Undo/redo works for committed transformations, deletion and paste. Selection handles do not appear in thumbnails, exports or the presentation display. The original PDF background and its embedded text/images are not selectable.
- **Compatibility:** IndexedDB names and stored annotation format are unchanged. Local backup and presentation modules are preserved. GitHub Actions packages the new interaction module and versioned script/styles for cache-safe deployment.

### v0.1.4 validation

Run `npm test` for presentation, backup storage, backup controller and geometry tests. Browser navigation is blocked in the build environment; physical touch/pen behavior, color picker UI, transitions, PDF rendering and live deployment need on-device verification. Before classroom use: test folder drops (including nested folders and root), pinch with pen-only on and off, lasso select/move/resize/copy/delete/undo on a PDF and a notebook, then reload and check backup status and external display.

## Editor cleanup & laser pointer (v0.1.5)

The zoom buttons are grouped tightly. Page thumbnails, previous/next, direct page jump and the notebook add-page glyph are now in the floating frosted-glass pill at the lower left. PDFs retain fixed page counts. The pen-only status is available from the stylus toggle.

Select the red laser tool and draw with your pen or mouse. Lift the pen for up to 1.25 seconds to add more marks to the same group. Every new stroke restarts the hold interval when released; the complete group then fades over 0.35 seconds. A new stroke during the fade starts a fresh group. Switching pages or leaving the editor clears the temporary marks. The external display mirrors the laser, but the marks never enter document records, undo history, thumbnails, PDF exports or backups. Finger drawing follows the existing pen-only setting.

Validation: the Node regression suite includes laser group hold/fade, pointer cancel, transient ink isolation and presentation compositing tests. HTML control wiring and JavaScript syntax were checked. Browser navigation in the test environment was blocked by administrator policy; physical stylus, live visual layout and external monitor tests remain to be performed. GitHub Actions installs and bundles PDF dependencies on deployment.

## Compact editor chrome (v0.1.6)
The title bar is removed. Tabs scroll horizontally beneath a fixed right-side action cluster. Click the active tab name to rename; click an inactive tab name to switch first. The back chevron is fixed at the left of the drawing toolbar. On smaller screens, swipe across the drawing tools or tabs; the saved status becomes a colored dot. Page-add controls show a dotted page outline with a plus and follow the current page orientation. New notebook pages inherit current page dimensions and paper. PDFs retain their original page count. The laser hold is 1.25 seconds and fade is 350 milliseconds.

## Glass refinements (v0.1.7)
The tab strip is lighter neutral gray with rounded tabs and a floating frosted-glass action pill. Search, sorting and layout controls are rounded pills. The toolbar back divider and browser-storage helper text in Settings are removed. The laser glyph is redrawn with a symmetric axis; its behavior and timing are unchanged. The floating page navigation uses the original file-plus icon, while the sidebar keeps the orientation-aware dotted page tile. No storage format changes.

## Floating pill tabs (v0.1.8)
Document tabs and the fixed right action cluster have matching 48 px pill heights (44 px on compact screens). Desktop close and action targets are 44 px, with 40 px on compact screens and 38 px on very narrow screens. The close hover and focus states are circular. The neutral gray translucent tab strip sits over the actual scrolling document, using backdrop blur rather than an opaque simulated glass background. The document starts below the toolbar; scrolling or panning can reveal paper behind the glass. The page fit calculation, sidebar and selection controls account for the overlay, and the external display excludes the covered area. Existing storage and PDF formats are unchanged.

## v0.1.10 — PDF engine and PWA reliability

- PDF.js 4.10.38, its worker and support files, and pdf-lib are deployed together under `vendor/v0.1.10/`. An engine/worker loading failure receives one retry using fresh URLs. No user PDF leaves the device.
- Settings (or the editor's document menu) → **PDF diagnostics** checks the actual asset response types and status codes and renders/exports a small independent test PDF. Copy the results if an import still fails.
- Settings → **Check for updates** displays the running and published release versions. Checks run on startup, focus, reconnect and every five minutes while visible. New workers wait until the user applies the update or all older clients close. Update Now finishes the current stroke, waits for browser storage, and checks configured disk backup before activating/reloading. It will ask you to reconnect or pause a failed disk backup rather than silently discard work. The previous release may need one manual hard refresh to load the new update interface.
- Navigation uses network-first with an offline fallback. Versioned PDF/app assets use exact release cache keys; explicit retry/diagnostic requests prefer the network. Older cached releases are retained for open older tabs rather than being deleted on activation; this can increase browser cache usage over time. The version manifest is always fetched from the network.
- The page navigator begins below the entire glass chrome on desktop and compact layouts; the main drawing surface still scrolls behind the glass.
- CI now checks the versioned files, runs unit tests, then runs a real browser smoke test of PDF import/render/export and offline reopening before deployment. Locally, npm downloads and full browser navigation were unavailable; the unit tests and isolated Chromium layout checks passed. The live smoke test must pass in Actions before this release deploys.

Never use Clear site data to update Folio Notes: it can delete the IndexedDB library. Use the new updater, or a hard refresh, and keep an independent disk backup.


## v0.1.11 — Portrait toolbar and high-resolution ink

- Four quick colors (black, red, blue, yellow) plus the existing custom picker. The compact toolbar fits at 768px portrait width; controls wrap instead of clipping on smaller screens. The measured height of the unified glass chrome keeps the page fit and thumbnail sidebar below it.
- Ink is redrawn from editable page-space stroke geometry at the current zoom and device pixel ratio, with a 90 ms resize debounce for pinch gestures. The backing store is limited to 4096 pixels per side and ten million pixels total to reduce memory pressure. The existing 400% zoom limit is unchanged. Unused laser and selection canvases release their large backing stores.
- The external display draws the original strokes and live in-progress ink directly into the destination canvas at display resolution, independently of the editor's raster ink layer. Notebook paper is also drawn at the destination resolution. PDF backgrounds and imported photos remain raster images at their original rendering/resolution limits; flattened PDF exports retain their previous resolution.
- The storage format, backup format and PDF engine version remain unchanged. The release-specific app and PDF dependency paths are now v0.1.11.
- Eight local Node regression suites passed. Isolated Chromium checks using the production HTML, CSS and rendering functions with an in-memory notebook verified toolbar clearance from 320–1280px, sidebar placement, and ink persistence through 305% zoom and fit reset. Full navigation was blocked by the local browser environment. CI includes a real PDF zoom and toolbar smoke test; physical Chromebook/projector performance remains unverified.

## v0.1.12 — Ink Studio & Batched Saving

- Drawing changes appear immediately. Completed edits are batched to IndexedDB after 1.5 seconds of inactivity or at an 8-second deadline during sustained writing (the write waits for an active stroke or lasso gesture to finish). Thumbnail generation is batched with the write. Switching pages/documents, leaving the editor, explicit save, manual backup/export of the library, and applying an update flush pending edits. Hidden-page events attempt to flush too; a sudden process shutdown or crash can lose the uncommitted interval.
- Automatic folder backup uses a 12-second idle delay, at least 30 seconds between automatic writes, and a 60-second deadline for committed changes. A folder backup may contain the most recently committed browser version while newer edits are still queued. Explicit Back Up Now and Ctrl/Cmd+S bypass the normal automatic interval. Before closing the app, use Back Up Now if an up-to-date independent folder copy is required; the app cannot write after it is closed. The existing recovery format and database are unchanged.
- Choose Pen, Highlighter, or Colored Pencil, then use the sliders icon in the drawing toolbar. Each has its own size preference; pen offers round/chisel nibs and ballpoint/fountain/gel ink, highlighter offers round/chisel tips and opacity, and pencil offers pressure-sensitive translucent color with adjustable opacity. Pencil is smooth digital ink, not a paper-grain simulation. Options persist locally and are recorded per stroke for faithful rendering on the editor, projection, thumbnails and PDF exports. Existing strokes retain their original rendering.
- Smart shapes are off by default. Enable them in Ink Options. Large, confidently recognized single-stroke pen shapes snap on pen lift: lines, rectangles, triangles, circles and ellipses. Ambiguous marks remain freehand. Recognized geometry is ordinary editable ink, so lasso, eraser, undo and export continue to work. Disable the toggle for handwriting. Shapes are not multi-stroke or handwriting recognition.
- Replaced the three width buttons with one settings button; the additional pencil tool still fits the one-row 768 px portrait layout. Narrower widths wrap.
- Validation: nine Node test suites, isolated Chromium toolbar layout at 320–1280 px and pixel checks for translucent pencil and chisel highlighter. Full browser navigation was blocked in the local test environment. The GitHub Actions smoke test exercises real PDF rendering, new tool settings, shape snapping, local save and navigation flush before deployment. Physical Chromebook pen/projector verification remains pending.

## v0.1.13 — Textured Colored Pencil

- New colored pencil strokes use a deterministic two-layer paper-grain brush (`brush: grain-v1`) with sparse edges, denser pigment at higher pressure, adjustable point size and opacity, and pigment buildup across overlapping strokes. Default pencil opacity for fresh settings is 65%; existing preferences are retained.
- Grain is generated procedurally in page coordinates from small reusable patterns, with bounded color caches. No external assets, random flicker or per-stroke bitmap data. Existing v0.1.12 pencil marks without the brush flag retain the smooth rendering they were created with. Ordinary pen and highlighter marks are unchanged.
- The same renderer is used for the live page, options preview, projection, thumbnails and PDF export. Selection transforms and backup preserve the brush marker with the other editable stroke data. Existing save timings and database schema are unchanged.
- Validation: nine Node regression suites and isolated real Chromium canvas checks for textured vs. legacy strokes, repeatability, pressure, opacity, overlapping strokes and zoom. The browser deployment smoke test now checks the real grain renderer and stored brush flag. Full PDF/PWA deployment and physical pen latency require verification on the target device.


## v0.1.14 — Ink Rendering & Performance

- Completed ink is cached at the current page resolution; new strokes render in a separate live layer and are appended once committed.
- Active textured pencil geometry is extended incrementally using Path2D where available; grain and opacity stay unchanged.
- Projection caches the visible page region at destination resolution; scroll, zoom, resize, and edits invalidate it when necessary.
- Undo snapshots share immutable stroke objects rather than copying every point. Eraser hit testing rejects distant strokes using cached bounds.
- Live ink clears only its previous bounds, exact duplicate samples are skipped, and the original save/backup throttling is retained.
- Erasing or moving existing ink still rebuilds the committed layer when the content changes; no document format migration is required.

Run `npm test` for ten automated suites. The deployment workflow also runs the full PDF/PWA browser smoke test, including pixel-equivalence and live-ink cache checks. Hardware stylus and projector performance require device testing.

## v0.1.15 — PDF deployment repair

PDF dependencies now use a stable, dependency-versioned directory (`vendor/pdfjs-4.10.38-pdflib-1.17.1/`) instead of changing URLs on every app update. The build also publishes the v0.1.14 PDF directory for online compatibility with that release. GitHub Actions checks the public deployed index, release manifest, module HTTP status, JavaScript MIME types and SHA-256 hashes after deployment. Settings → PDF diagnostics reports the published build and dependency directory.

**GitHub Pages must use Settings → Pages → Build and deployment → Source → GitHub Actions.** Branch deployment serves raw files, which do not include generated PDF libraries or the release manifest. A successful source push alone is not sufficient. Do not clear browser site data to troubleshoot missing hosted modules. No changes to notebooks, backups, or rendering behavior are required.

## v0.1.16 — Pressure pencil & eraser
New grain-v2 pencil strokes vary pigment strength with sampled pen pressure; earlier grain-v1 strokes retain their original appearance. Select Eraser then Ink Options to set a 4–80 point diameter (default 20). The circle follows the same document-space diameter as whole-stroke erasing, including hardware erasers; photos remain protected. PDF dependency URLs remain stable.

## v0.1.17 — Portable PDF backups and favorite indicators

Automatic folder backup now writes ordinary, readable PDF copies in `Folio Notes Backups/Library-…/PDFs/`, alongside the existing `Documents/` editable recovery store and three recovery versions. Existing folder permissions and recovery manifests are unchanged. On the next backup, all current documents receive PDF copies; subsequent backups regenerate only changed document content. Unannotated imported PDFs retain their original bytes; annotated PDFs and notebooks use the existing flattened, high-resolution PNG-per-page export format. Filename suffixes distinguish duplicate titles. Renaming copies the current PDF to its new name; renamed/deleted PDFs are not automatically removed. Keep the recovery files to restore individual editable strokes, photos, and original PDF content. A PDF-copy failure is reported independently of the already-committed editable recovery snapshot; the next backup retries missing or stale copies. Automatic PDF generation yields between pages and waits for active drawing to finish, but initial conversion of a large library can still consume CPU and disk space. PDF backup copies are managed exports, not a two-way synchronization mechanism.

Only favorited library items show a filled star. Add a favorite through the item options menu; click an existing star or use the same menu to remove it.

### v0.1.19 — Transparent notebook icon
The uploaded JPEG had an opaque white matte. The header, favicon and standard PWA icons now use transparent PNGs with new URLs. The maskable icon uses an opaque dark neutral background for platform masking. The PWA identity, storage and PDF dependency paths remain unchanged.

## v0.1.20 — Eyedropper & writing-safe backups
- Custom color opens a menu with native color picker, page eyedropper, and screen eyedropper when supported. Page sampling reads the visible PDF/paper and committed ink; selection and laser overlays are excluded.
- Automatic editable backups read IndexedDB and serialize/write files in a dedicated worker. Portable PDFs are queued until the library is open; explicit Back Up Now still requests both formats. The backup status distinguishes editable recovery from pending PDFs.
- If a worker is unavailable, automatic disk backup waits for the library; browser storage remains active. PDF conversion in the library yields between stroke batches and stops when an editor is opened. Existing PDF backups and editable recovery formats are unchanged.

## v0.1.21 — Rendering Engine 2.0

New pencil strokes use `grain-v3`, a fixed-distance, pressure-sensitive pigment stamp brush. It advances only through newly accepted input samples; the live raster is transferred to the committed layer on pen lift. Saved `grain-v1` and `grain-v2` strokes retain their original geometry and renderer. New stamps intentionally layer pigment differently; old notes are not converted. Near-duplicate pencil samples are filtered in screen space with pressure-aware retention.

Heavily shaded pages rebuild 512-pixel dirty tiles using a dedicated OffscreenCanvas module worker; the main editor and presentation window have independent caches. The previous raster is temporarily remapped during zoom/pan, then replaced when the requested resolution is ready. New drawing remains possible during a rebuild. A cooperative main-thread fallback yields between strokes/tiles if workers are unavailable. Large legacy strokes can still be costly in fallback mode. Individual erase/move updates may appear after the background job finishes. Canvas size limits still apply.

Browser saves now snapshot only the mutable document/page/array containers before the IndexedDB write; stroke geometry is shared as immutable data. The IndexedDB schema and backup format are unchanged: the browser still serializes an entire changed document during a write. Automatic readable PDF generation is still deferred until leaving the editor; editable disk backups continue in their dedicated worker.

The document options and library settings menus expose Performance diagnostics (stroke/sample counts, approximate ink canvas memory, render job statistics, recent drawing frame intervals, and browser save time). The deployment smoke test checks real worker execution and the new brush; unit tests check deterministic incremental replay and dirty-region invalidation. Local PWA identity `/folio-notes/` remains distinct from other apps on the same GitHub Pages origin.

## v0.1.22 — Adaptive Page Navigator

The existing page navigator opens as a horizontal, independently scrollable bottom strip in portrait viewports and as a left sidebar in landscape. The document refits to the available space, and the existing page controls remain accessible above the strip. The selected page is brought into view when opening, changing pages or rotating, without resetting manual thumbnail scroll during background refreshes. No document storage, rendering, backup or PWA identity changes.


### v0.1.24 — Workspace geometry hotfix
The editor workspace is absolutely anchored to the editor, rather than offset by a measured negative margin. This prevents a toolbar wrap from temporarily shifting the document viewport. Browser smoke tests wait for responsive chrome measurement before checking exact viewport, paper, scrolling and navigation control geometry across close and reopen.

## v0.1.25 — Content-sized glass navigator
- Navigator fits content until the viewport cap; vertical in landscape, horizontal in portrait. The overlay never resizes the editor or projection.
- Restores dotted Add Page tile for notebooks and allows appending blank pages to imported PDFs (original PDF bytes retained). Appended pages participate in export and editable/portable backups. Blank additions to unannotated PDFs preserve existing vector content.
- New release-specific backup modules avoid stale cache mixtures. Existing data is unchanged.

## v0.1.26 — Fullscreen control

The fullscreen toggle beside zoom enters/exits native browser fullscreen for the main window. The toolbar remains visible; document zoom and the external presentation window retain their independent controls. The glyph and accessibility label track fullscreen changes, including browser-driven exits. On unsupported browsers, the app offers a message instead of simulating fullscreen.

## v0.1.27 — ChromeOS-style fullscreen glyph

The fullscreen and exit-fullscreen icons use filled, squared rectangular corner brackets. Fullscreen behavior and toolbar dimensions are unchanged.

### v0.1.28 — Glass hover labels
Editor tools, status actions and navigation controls now share an immediate dock-inspired hover label, with a 90ms entrance animation and keyboard focus support. Touch taps do not open labels. This is a visual approximation of CMDeck dock labels, not a verified port of its source.
