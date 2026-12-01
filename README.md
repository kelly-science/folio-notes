# Folio Notes · v0.1.0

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

## Storage and school use

No user data is sent to GitHub by this app. The site is public but the library is local to the browser profile and origin. Clearing site data, switching profiles, school-managed session resets, storage eviction, or moving to a different URL may remove access. Export backups regularly. For student use, confirm district policies and test storage persistence and install permissions on managed Chromebooks. No cloud sync, accounts, collaborative editing, handwriting recognition, lasso, pinch zoom, or teacher dashboard yet. The app does not claim compliance certification.

## Validation and next steps

Source JavaScript syntax checks passed. Browser execution and npm installation were blocked in the authoring environment, so actual PDF rendering/export, PWA installation, offline caching, and pen hardware behavior have not been verified. Test these before classroom deployment. Recommended acceptance sequence: create folder, create notebook, draw and undo, reload, import multi-page PDF, annotate page 2 with active pen, check finger panning and palm behavior, export and open PDF, install PWA, disconnect network, reopen, export/restore backup. Test large PDFs and district-managed Chromebook policies. GitHub Actions builds the dependencies on deployment.

Libraries: [PDF.js](https://github.com/mozilla/pdf.js) (Apache-2.0); [pdf-lib](https://github.com/Hopding/pdf-lib) (MIT). Third-party licenses are copied into the built site.
