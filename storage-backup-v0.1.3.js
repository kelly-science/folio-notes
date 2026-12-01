// Folio's disk backup format. No network, browser storage or UI dependencies.
export const BACKUP_ROOT='Folio Notes Backups';
const magic='FOLIO01\n', encoder=new TextEncoder(),decoder=new TextDecoder();
const itemPattern=/^item-[a-z0-9-]{1,50}-[a-f0-9]{64}\.folio$/;
const historyPattern=/^library-\d{13}-[a-f0-9-]{36}\.json$/;
const libraryPattern=/^Library-[a-f0-9-]{36}$/;
const isFolder=r=>r?.type==='folder';
function meta(r){const {pdf,...item}=r;return item}
export function packDocument(r){
  if(!['note','pdf'].includes(r.type))throw Error('Not a document');
  if(r.type==='pdf'&&!(r.pdf instanceof Blob))throw Error('Original PDF is missing');
  const bytes=encoder.encode(JSON.stringify({format:'folio-document',version:1,item:meta(r)}));
  if(bytes.length>0xffffffff)throw Error('Document metadata too large');
  const prefix=new Uint8Array(12);prefix.set(encoder.encode(magic));new DataView(prefix.buffer).setUint32(8,bytes.length,true);
  return new Blob([prefix,bytes,...(r.type==='pdf'?[r.pdf]:[])],{type:'application/octet-stream'});
}
export async function unpackDocument(file){
  const head=await file.slice(0,12).arrayBuffer();
  if(head.byteLength!==12||decoder.decode(head.slice(0,8))!==magic)throw Error('Not a Folio document');
  const n=new DataView(head).getUint32(8,true);if(!n||12+n>file.size)throw Error('Incomplete Folio document');
  const data=JSON.parse(await file.slice(12,12+n).text()),r=data.item;
  if(data.format!=='folio-document'||data.version!==1||!r||!['note','pdf'].includes(r.type))throw Error('Invalid Folio document');
  if(r.type==='pdf'){if(file.size===12+n)throw Error('Original PDF is missing');r.pdf=file.slice(12+n,file.size,'application/pdf')}
  else if(file.size!==12+n)throw Error('Unexpected document data');
  return r;
}
async function digest(s){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(s))),x=>x.toString(16).padStart(2,'0')).join('')}
function safeName(name){return name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,50)||'document'}
async function fileInfo(r){const blob=packDocument(r);const hash=await digest(JSON.stringify([meta(r),r.pdf?.size??0,r.pdf?.type??'']));return {name:`item-${safeName(r.name)}-${hash}.folio`,blob}}
async function openDir(d,name,create=false){return d.getDirectoryHandle(name,{create})}
async function getFile(d,name){return (await d.getFileHandle(name)).getFile()}
async function readJSON(d,name){return JSON.parse(await (await getFile(d,name)).text())}
async function optionalJSON(d,name){try{return await readJSON(d,name)}catch(e){if(e.name==='NotFoundError')return null;throw e}}
async function write(d,name,contents){const f=await d.getFileHandle(name,{create:true}),w=await f.createWritable();try{await w.write(contents);await w.close()}catch(e){try{await w.abort()}catch{}throw e}}
async function exists(d,name,size){try{return (await getFile(d,name)).size===size}catch(e){if(e.name==='NotFoundError')return false;throw e}}
function validManifest(m){return m?.format==='folio-disk-library'&&m.version===1&&historyPattern.test(m.snapshot)&&Number.isFinite(m.created)&&Array.isArray(m.entries)&&m.entries.every(e=>e&&typeof e.id==='string'&&(e.folder?isFolder(e.folder)&&e.folder.id===e.id:itemPattern.test(e.file)&&Number.isSafeInteger(e.size)&&e.size>0))&&new Set(m.entries.map(e=>e.id)).size===m.entries.length}
async function historyList(history){const out=[];for await(const [name,h] of history.entries()){if(h.kind!=='file'||!historyPattern.test(name))continue;const m=await readJSON(history,name);if(!validManifest(m)||m.snapshot!==name)throw Error('Invalid backup history: '+name);out.push(m)}return out.sort((a,b)=>b.created-a.created||b.snapshot.localeCompare(a.snapshot))}
export async function writeLibrary(root,libraryId,records){
  if(!libraryPattern.test(libraryId))throw Error('Invalid backup library ID');
  const base=await openDir(root,BACKUP_ROOT,true),library=await openDir(base,libraryId,true),docs=await openDir(library,'Documents',true),history=await openDir(library,'Previous Versions',true);
  let current=await optionalJSON(library,'library.json');if(current&&!validManifest(current))throw Error('Existing library index is invalid; choose another backup folder or restore first');
  const entries=[];
  for(const r of [...records].sort((a,b)=>a.id.localeCompare(b.id))){
    if(isFolder(r)){entries.push({id:r.id,folder:meta(r)});continue}
    const {name,blob}=await fileInfo(r);if(!await exists(docs,name,blob.size))await write(docs,name,blob);
    entries.push({id:r.id,file:name,size:blob.size});
  }
  // Only commit a new generation after every document file has closed successfully.
  if(current&&JSON.stringify(entries)===JSON.stringify(current.entries))return current;
  const created=Math.max(Date.now(),(current?.created||0)+1),snapshot=`library-${String(created).padStart(13,'0')}-${crypto.randomUUID()}.json`;
  const manifest={format:'folio-disk-library',version:1,created,snapshot,entries};
  const json=JSON.stringify(manifest,null,2);await write(history,snapshot,json);await write(library,'library.json',json);
  // Keep the latest three complete generations. Never delete unrelated files, and
  // skip pruning entirely if the history cannot be validated.
  try{
    const all=await historyList(history),keep=[manifest,...all.filter(m=>m.snapshot!==snapshot)].slice(0,3),kept=new Set(keep.map(m=>m.snapshot)),referenced=new Set(keep.flatMap(m=>m.entries.filter(e=>e.file).map(e=>e.file)));
    const obsolete=all.filter(m=>!kept.has(m.snapshot));
    for(const m of obsolete)await history.removeEntry(m.snapshot);
    // Only prune files explicitly referenced by an expired Folio manifest.
    for(const name of new Set(obsolete.flatMap(m=>m.entries.filter(e=>e.file).map(e=>e.file))))if(!referenced.has(name))try{await docs.removeEntry(name)}catch(e){if(e.name!=='NotFoundError')throw e}
  }catch(e){console.warn('Folio backup retention skipped:',e)}
  return manifest;
}
export async function findLibraries(root){
  if(libraryPattern.test(root.name))return [root];
  let base=root;if(root.name!==BACKUP_ROOT){try{base=await openDir(root,BACKUP_ROOT)}catch(e){if(e.name==='NotFoundError')return [];throw e}}
  const out=[];for await(const [name,h] of base.entries())if(h.kind==='directory'&&libraryPattern.test(name))out.push(h);return out;
}
export async function listSnapshots(library){
  const found=new Map();
  try{const current=await optionalJSON(library,'library.json');if(validManifest(current))found.set(current.snapshot,current)}catch(e){console.warn('Could not read latest backup index:',e)}
  try{const history=await openDir(library,'Previous Versions');for await(const [name,h] of history.entries()){if(h.kind!=='file'||!historyPattern.test(name))continue;try{const m=await readJSON(history,name);if(validManifest(m)&&m.snapshot===name)found.set(name,m)}catch(e){console.warn('Skipping unreadable backup version:',e)}}}catch(e){if(e.name!=='NotFoundError')throw e}
  return [...found.values()].sort((a,b)=>b.created-a.created||b.snapshot.localeCompare(a.snapshot));
}
export async function readLibrary(library,manifest){
  if(!validManifest(manifest))throw Error('Invalid library index');const out=[],docs=await openDir(library,'Documents');
  for(const e of manifest.entries){if(e.folder){out.push(e.folder);continue}const f=await getFile(docs,e.file);if(f.size!==e.size)throw Error('Incomplete backup: '+e.file);const r=await unpackDocument(f);if(r.id!==e.id)throw Error('Mismatched backup document');out.push(r)}return out;
}
