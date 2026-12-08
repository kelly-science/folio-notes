import {writeLibrary} from './storage-backup-v0.1.20.js';
let pending=new Map(),next=0;
async function records(){const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('folio-notes-v1',2);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onupgradeneeded=()=>{r.transaction.abort()}});try{return await new Promise((resolve,reject)=>{const t=db.transaction('items','readonly'),r=t.objectStore('items').getAll();t.oncomplete=()=>resolve(r.result);t.onabort=t.onerror=()=>reject(t.error||Error('Backup database read failed'))})}finally{db.close()}}
function render(record){return new Promise((resolve,reject)=>{const id=++next;pending.set(id,{resolve,reject});self.postMessage({type:'render',id,record})})}
self.onmessage=async({data:m})=>{
 if(m.type==='rendered'){const p=pending.get(m.id);if(!p)return;pending.delete(m.id);if(m.error){const e=Error(m.error.message);e.name=m.error.name;p.reject(e)}else p.resolve(m.blob);return}
 if(m.type!=='start')return;
 try{const manifest=await writeLibrary(m.handle,m.libraryId,await records(),m.portable?render:undefined,manifest=>self.postMessage({type:'recovery',manifest}));self.postMessage({type:'done',manifest})}
 catch(e){self.postMessage({type:'error',name:e.name,message:e.message})}
};
