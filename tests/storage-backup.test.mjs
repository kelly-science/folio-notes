import assert from 'node:assert/strict';
import {BACKUP_ROOT,packDocument,unpackDocument,writeLibrary,findLibraries,listSnapshots,readLibrary} from '../storage-backup-v0.1.33.js';
// In-memory implementation of the File System Access directory/file contract.
const missing=()=>Object.assign(Error('Not found'),{name:'NotFoundError'});
let writes=0,failName=null;
class FileHandle{
  constructor(name){this.name=name;this.kind='file';this.blob=new Blob()}
  async getFile(){return this.blob}
  async createWritable(){let pending=null;return {write:async data=>{if(failName===this.name)throw Error('Disk full');pending=new Blob([data])},close:async()=>{this.blob=pending;writes++},abort:async()=>{pending=null}}}
}
class Dir{
  constructor(name){this.name=name;this.kind='directory';this.children=new Map()}
  async getDirectoryHandle(name,{create=false}={}){return this.entry(name,create,Dir)}
  async getFileHandle(name,{create=false}={}){return this.entry(name,create,FileHandle)}
  entry(name,create,Class){if(!this.children.has(name)){if(!create)throw missing();this.children.set(name,new Class(name))}const v=this.children.get(name);if(!(v instanceof Class))throw Error('Wrong handle type');return v}
  async *entries(){yield* this.children.entries()}
  async removeEntry(name){if(!this.children.delete(name))throw missing()}
}
const note={id:'n',type:'note',parent:'f',name:'Class notes',pages:[{width:595,height:842,strokes:[{tool:'pen',points:[{x:1,y:2,p:.5}]}]}]};
const folder={id:'f',type:'folder',parent:null,name:'School'};
const original=new Uint8Array([37,80,68,70,0,255,10,0,80]);
const pdf={...note,id:'p',type:'pdf',name:'Lab PDF',pdf:new Blob([original],{type:'application/pdf'})};
assert.deepEqual(await unpackDocument(packDocument(note)),note);
let decoded=await unpackDocument(packDocument(pdf));assert.deepEqual(new Uint8Array(await decoded.pdf.arrayBuffer()),original);assert.equal(decoded.pdf.type,'application/pdf');assert.deepEqual(decoded.pages,pdf.pages);
await assert.rejects(unpackDocument(new Blob(['bad'])),/Not a Folio/);assert.throws(()=>packDocument({...pdf,pdf:null}),/missing/);
const root=new Dir('Folio Notes'),id='Library-'+crypto.randomUUID();
let m1=await writeLibrary(root,id,[note,folder,pdf]);assert.equal(m1.entries.length,3);const [library]=await findLibraries(root);assert.equal(library.name,id);assert.equal((await findLibraries(await root.getDirectoryHandle(BACKUP_ROOT)))[0],library);assert.equal((await findLibraries(library))[0],library);
let documents=await library.getDirectoryHandle('Documents'),history=await library.getDirectoryHandle('Previous Versions');assert.equal(documents.children.size,2);assert.equal(history.children.size,1);
let recovered=await readLibrary(library,m1);assert.deepEqual(recovered.find(r=>r.id==='n'),note);assert.deepEqual(new Uint8Array(await recovered.find(r=>r.id==='p').pdf.arrayBuffer()),original);assert.deepEqual(recovered.find(r=>r.id==='f'),folder);
const afterFirst=writes;assert.equal((await writeLibrary(root,id,[folder,pdf,note])).snapshot,m1.snapshot);assert.equal(writes,afterFirst);
let edited=structuredClone(note);edited.pages[0].strokes.push({tool:'highlighter',points:[{x:3,y:7}]});let m2=await writeLibrary(root,id,[folder,pdf,edited]);assert.equal(writes-afterFirst,3,'one changed document plus two indexes');assert.equal(documents.children.size,3);assert.equal(m2.entries.find(x=>x.id==='p').file,m1.entries.find(x=>x.id==='p').file);
let m3=await writeLibrary(root,id,[folder,pdf,{...edited,name:'Renamed'}]);assert.equal((await listSnapshots(library)).length,3);
// Preserve an unrelated file in the app's Documents directory.
await documents.getFileHandle('user-file.txt',{create:true});
let m4=await writeLibrary(root,id,[folder,pdf,{...edited,name:'Moved',parent:null}]);const versions=await listSnapshots(library);assert.deepEqual(versions.map(m=>m.snapshot),[m4.snapshot,m3.snapshot,m2.snapshot]);assert.ok(documents.children.has('user-file.txt'));assert.ok(!documents.children.has(m1.entries.find(e=>e.id==='n').file));assert.deepEqual((await readLibrary(library,m2)).find(r=>r.id==='n'),edited);
// Failed current-index commit cannot destroy the previous complete snapshot.
failName='library.json';await assert.rejects(writeLibrary(root,id,[folder,pdf]),/Disk full/);failName=null;const oldIndex=JSON.parse(await (await (await library.getFileHandle('library.json')).getFile()).text());assert.equal(oldIndex.snapshot,m4.snapshot);assert.equal((await readLibrary(library,m4)).length,3);assert.ok((await listSnapshots(library)).some(m=>m.snapshot===m4.snapshot));
// Recovered or reset browser uses a distinct library, never overwrites prior backups.
let newId='Library-'+crypto.randomUUID();await writeLibrary(root,newId,[]);assert.equal((await findLibraries(root)).length,2);assert.equal((await readLibrary(library,m4)).length,3);
// Detect incomplete files, no silently partial restores.
let file=await documents.getFileHandle(m4.entries.find(e=>e.id==='p').file);file.blob=new Blob(['corrupt']);await assert.rejects(readLibrary(library,m4),/Incomplete backup/);
console.log('PASS: editable notes and byte-exact PDFs, folder recovery, incremental writes, 3-version retention, failed commit safety, independent libraries, incomplete-file detection.');
const photoNote=structuredClone(note);photoNote.pages[0].strokes.push({tool:'photo',src:'data:image/webp;base64,AA==',width:1,points:[{x:10,y:20},{x:100,y:120}]});assert.deepEqual(await unpackDocument(packDocument(photoNote)),photoNote);console.log('PASS: photo data retained in document backup.');
// Portable PDF copies coexist with the original editable recovery format.
const portableRoot=new Dir('Portable'),portableId='Library-'+crypto.randomUUID();
const {samplePDF}=await import('../reliability-v0.1.20.js');
const rawPDF=new Blob([samplePDF()],{type:'application/pdf'}),rawRecord={...pdf,id:'p2',pdf:rawPDF,pages:[{width:100,height:100,strokes:[]}]};
let rendered=0,renderFailure=false;
const renderer=async r=>{rendered++;if(renderFailure&&r.id==='n')throw Error('Export unavailable');return r.type==='pdf'?r.pdf:rawPDF};
let pm=await writeLibrary(portableRoot,portableId,[folder,note,rawRecord],renderer);const [portableLibrary]=await findLibraries(portableRoot);const pdfs=await portableLibrary.getDirectoryHandle('PDFs');
assert.equal(rendered,2);assert.equal(pdfs.children.size,2);const firstPDF=[...pdfs.children.keys()].find(n=>n.startsWith('Class notes - '));assert.ok(firstPDF.endsWith('.pdf'));assert.equal(await (await (await pdfs.getFileHandle(firstPDF)).getFile()).slice(0,5).text(),'%PDF-');
let rawFile=[...pdfs.children.keys()].find(n=>n.startsWith('Lab PDF - '));assert.deepEqual(new Uint8Array(await (await (await pdfs.getFileHandle(rawFile)).getFile()).arrayBuffer()),new Uint8Array(await rawPDF.arrayBuffer()));
await writeLibrary(portableRoot,portableId,[folder,{...note,favorite:true,thumb:'changed'},rawRecord],renderer);assert.equal(rendered,2,'metadata changes never redraw a portable PDF');
await writeLibrary(portableRoot,portableId,[folder,{...note,name:'Class notes renamed'},rawRecord],renderer);assert.equal(rendered,2,'rename reuses the generated PDF');assert.equal(pdfs.children.size,3,'old name retained for recovery');
const nextNote={...edited,name:'Class notes renamed'};await writeLibrary(portableRoot,portableId,[folder,nextNote,rawRecord],renderer);assert.equal(rendered,3,'only edited content rerenders');
const newest=structuredClone(nextNote);newest.pages[0].strokes.push({tool:'pen',points:[{x:40,y:22}]});renderFailure=true;await assert.rejects(writeLibrary(portableRoot,portableId,[folder,newest,rawRecord],renderer),/Editable recovery saved; PDF copies incomplete/);
const [latest]=await listSnapshots(portableLibrary);assert.deepEqual((await readLibrary(portableLibrary,latest)).find(r=>r.id==='n'),newest);renderFailure=false;
await writeLibrary(portableRoot,portableId,[folder,newest,rawRecord],renderer);assert.equal(rendered,5,'retry only regenerates the failed document');
const renamedPDF=[...pdfs.children.keys()].find(n=>n.startsWith('Class notes renamed - '));await pdfs.removeEntry(renamedPDF);await writeLibrary(portableRoot,portableId,[folder,newest,rawRecord],renderer);assert.equal(rendered,6,'missing PDF is repaired even if editable snapshot unchanged');
console.log('PASS: automatic PDF copies, unchanged-content reuse, rename, original bytes, failed PDF recovery isolation, retry and missing-file repair.');

const appendedPDF={...rawRecord,pages:[...rawRecord.pages,{width:100,height:100,paper:'blank',strokes:[],appended:true}]};
const appendSnapshot=await writeLibrary(portableRoot,portableId,[folder,newest,appendedPDF],renderer);
assert.equal(rendered,7,'appending a blank page invalidates portable PDF cache');
const restoredAppend=(await readLibrary(portableLibrary,appendSnapshot)).find(r=>r.id==='p2');
assert.deepEqual(restoredAppend.pages,appendedPDF.pages);assert.deepEqual(new Uint8Array(await restoredAppend.pdf.arrayBuffer()),new Uint8Array(await rawPDF.arrayBuffer()));
console.log('PASS: appended PDF pages persist in editable backups, preserve source bytes and invalidate the portable PDF cache.');

// Reordered otherwise-identical PDF pages must invalidate portable copies.
const ordered={...rawRecord,pdfPagesEdited:true,pages:[{width:100,height:100,sourcePage:2,strokes:[]},{width:100,height:100,sourcePage:1,strokes:[]}]};
const orderedSnapshot=await writeLibrary(portableRoot,portableId,[folder,newest,ordered],renderer);
assert.equal(rendered,8);const reordered={...ordered,pages:[...ordered.pages].reverse()};
const reorderedSnapshot=await writeLibrary(portableRoot,portableId,[folder,newest,reordered],renderer);
assert.equal(rendered,9,'source page order changes invalidate portable PDF');
const restoredOrder=(await readLibrary(portableLibrary,reorderedSnapshot)).find(r=>r.id==='p2');
assert.deepEqual(restoredOrder.pages.map(p=>p.sourcePage),[1,2]);assert.equal(restoredOrder.pdfPagesEdited,true);assert.deepEqual(new Uint8Array(await restoredOrder.pdf.arrayBuffer()),new Uint8Array(await rawPDF.arrayBuffer()));
console.log('PASS: reordered source PDF identity is saved and invalidates the portable copy.');
