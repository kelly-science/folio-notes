export function backupDeferred(){const e=Error('Readable PDF backup deferred until the editor closes');e.name='BackupDeferred';return e}
// File hashing, JSON serialization, directory I/O and the IDB read all live in a
// separate worker. Only PDF canvas rendering is delegated to the UI, when safe.
export async function performDiskBackup(handle,libraryId,{portable,render,onRecovery,allowMainThread,readRecords,writeLibrary}){
 let worker;
 try{worker=new Worker(new URL('./backup-worker-v0.1.20.js',import.meta.url),{type:'module'})}catch(e){if(!allowMainThread())throw backupDeferred();const manifest=await writeLibrary(handle,libraryId,await readRecords(),portable?render:undefined,onRecovery);return {manifest,portable}}
 try{return await new Promise((resolve,reject)=>{
  worker.onerror=e=>reject(Error(e.message||'Backup worker failed to start'));
  worker.onmessageerror=()=>reject(Error('Backup worker message could not be read'));
  worker.onmessage=async({data:m})=>{
   if(m.type==='recovery'){onRecovery?.(m.manifest);return}
   if(m.type==='done'){resolve({manifest:m.manifest,portable});return}
   if(m.type==='error'){const e=Error(m.message);e.name=m.name||'Error';reject(e);return}
   if(m.type==='render'){
    try{if(!allowMainThread())throw backupDeferred();const blob=await render(m.record);worker.postMessage({type:'rendered',id:m.id,blob})}
    catch(e){worker.postMessage({type:'rendered',id:m.id,error:{name:e.name,message:e.message}})}
   }
  };
  worker.postMessage({type:'start',handle,libraryId,portable});
 })}finally{worker.terminate()}
}
