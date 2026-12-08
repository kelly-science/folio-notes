import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {BACKUP_IDLE,BACKUP_MAX,BACKUP_MIN,batchDelay} from '../ink-v0.1.16.js';
const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const code=source.slice(source.indexOf('let backupConfig=null'),source.indexOf('// Library navigation and pointer-based drag/drop'));
const elements=new Map(),timers=new Map(),events={},messages=[];let timerId=0,permission='granted',config=null,picked=0,permissionRequests=0,writeCalls=0,committed=[{id:'note',type:'note'}],delay=null;
// All timestamps in this test share a deterministic clock. CI scheduling and
// locale initialization must not change the expected debounce interval.
let clock=1_800_000_000_000;
class TestDate extends Date {
  constructor(...args){super(...(args.length?args:[clock]))}
  static now(){return clock}
}
const advance=ms=>{clock+=ms};
const elem=id=>{if(!elements.has(id))elements.set(id,{textContent:'',dataset:{},setAttribute(){},open:false,showModal(){this.open=true},close(){this.open=false}});return elements.get(id)};
const handle={name:'My files',async queryPermission(){return permission},async requestPermission(){permissionRequests++;permission='granted';return permission},async isSameEntry(other){return other===this}};
const db={transaction(){let t={objectStore(){return {get(){return {result:config}},put(v){config=v}}}};queueMicrotask(()=>t.oncomplete?.());return t}};
const sandbox={active:null,BACKUP_IDLE,BACKUP_MAX,BACKUP_MIN,batchDelay,dirtyRecord:null,stroke:null,selectionGesture:null,flushLocalSave:async()=>{},$:elem,db,saveQueue:Promise.resolve(),console,crypto,Date:TestDate,BACKUP_ROOT:'Folio Notes Backups',setTimeout:(fn,ms)=>{timers.set(++timerId,{fn,ms});return timerId},clearTimeout:id=>timers.delete(id),window:{showDirectoryPicker:async()=>{picked++;return handle},addEventListener:(name,fn)=>events[name]=fn},document:{addEventListener:(name,fn)=>events[name]=fn,hidden:false},navigator:{storage:{persist:async()=>true},locks:{request:async(_name,fn)=>fn()}},tx:async()=>committed,writeLibrary:async(_h,_id,records,renderer)=>{assert.equal(records,committed);assert.equal(typeof renderer,'function');writeCalls++;if(delay)await delay;return {created:TestDate.now()}},performDiskBackup:async(h,id,o)=>{assert.equal(typeof o.render,'function');const manifest=await sandbox.writeLibrary(h,id,committed,o.render);o.onRecovery(manifest);return {manifest,portable:o.portable}},toast:s=>messages.push(s),finishStroke(){},backup:async()=>{},findLibraries:async()=>[],listSnapshots:async()=>[],readLibrary:async()=>[],restoreItems:async()=>{}};
vm.createContext(sandbox);vm.runInContext(code,sandbox);
const ev=s=>vm.runInContext(s,sandbox);const settle=async()=>{await Promise.resolve();const p=ev('backupRunning');if(p)await p};
await ev('initBackup()');assert.equal(elem('saved').textContent,'Saved locally');assert.equal(writeCalls,0);
await elem('chooseBackup').onclick();await settle();assert.equal(picked,1);assert.equal(writeCalls,1);assert.equal(config.enabled,true);assert.equal(elem('saved').textContent,'Saved to device');
ev('markBackupDirty();markBackupDirty()');assert.equal(elem('saved').textContent,'Backup pending');assert.equal(timers.size,1);assert.equal([...timers.values()][0].ms,BACKUP_MIN);
// A new edit two seconds later must preserve the minimum interval.
advance(2000);ev('markBackupDirty()');assert.equal(timers.size,1);assert.equal([...timers.values()][0].ms,BACKUP_MIN-2000);
// A late edit must also respect the idle interval, even when the minimum
// spacing between backups would allow an earlier write.
advance(BACKUP_MIN-2000-3000);ev('markBackupDirty()');assert.equal(timers.size,1);assert.equal([...timers.values()][0].ms,BACKUP_IDLE);
assert.equal(writeCalls,1);
const [scheduledId,scheduled]=[...timers.entries()][0];advance(scheduled.ms);timers.delete(scheduledId);scheduled.fn();await settle();assert.equal(writeCalls,2);assert.equal(elem('saved').textContent,'Saved to device');
permission='prompt';ev('markBackupDirty()');await ev('runBackup()');assert.equal(writeCalls,2);assert.equal(elem('saved').textContent,'Reconnect backup');assert.equal(elem('reconnectBackup').hidden,false);
await elem('reconnectBackup').onclick();await settle();assert.equal(permissionRequests,1);assert.equal(writeCalls,3);assert.equal(elem('saved').textContent,'Saved to device');
// A change during a disk write must queue another backup, not claim it was saved.
let release;delay=new Promise(r=>release=r);ev('markBackupDirty()');let work=ev('runBackup()');for(let i=0;i<10&&writeCalls<4;i++)await Promise.resolve();assert.equal(writeCalls,4);ev('markBackupDirty()');release();await work;delay=null;assert.equal(elem('saved').textContent,'Backup pending');assert.equal(timers.size,1);await ev('runBackup()');assert.equal(elem('saved').textContent,'Saved to device');
// Pausing keeps the folder connection, and changes no longer trigger disk writes.
elem('backupEnabled').checked=false;await elem('backupEnabled').onchange();assert.equal(config.enabled,false);assert.equal(config.handle,handle);ev('markBackupDirty()');assert.equal(timers.size,0);assert.equal(elem('saved').textContent,'Saved locally');
// Reopening with stored configuration can reconnect automatically if permission persists.
elem('backupEnabled').checked=true;await elem('backupEnabled').onchange();await settle();assert.equal(elem('saved').textContent,'Saved to device');
// An editor can keep saving editable recovery while PDF generation waits.
sandbox.active={id:'note'};ev('markBackupDirty()');await ev('runBackup()');assert.equal(elem('saved').textContent,'PDFs queued');assert.equal(timers.size,0);const before=writeCalls;await ev('runBackup()');assert.equal(writeCalls,before);sandbox.active=null;ev('scheduleBackup()');assert.equal(timers.size,1);await ev('runBackup()');assert.equal(elem('saved').textContent,'Saved to device');
console.log('PASS: backup controller enable, debounce, permission loss/reconnect, changes during writes, pause/resume, and status transitions.');
