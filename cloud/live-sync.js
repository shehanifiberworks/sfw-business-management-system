/* SFW 2.0 Step 62 — safe two-way Google Sheets sync.
 * Only Firebase Email Login grants cloud access. Never sync passwords, Firebase tokens or access keys.
 * Every logical record has a separate revision. Offline edits queue locally; conflicting edits are
 * preserved for explicit review instead of silently replacing financial history.
 */
(()=>{'use strict';
const VERSION=62, PREFIX='sfwLiveSync62', CONFIG_KEY='sfw_live_sync_bridge_url_v62', ACTIVE_KEY='sfw_live_sync_enabled_v62', SHADOW_KEY='sfw_live_sync_shadow_v62';
// After deploying the NEW Apps Script bridge, enter its /exec URL here ONCE and upload this file.
// All devices will then find the same URL automatically. Settings may override it per device.
const DEFAULT_BRIDGE_URL='';
const MAPS={savedDrafts:'sfg_all_drafts',autoDrafts:'sfg_auto_drafts_v1',jobTracker:'sfw_quotation_job_tracker_v1',paymentMetadata:'sfg_document_payment_metadata_v1',hidden:'sfg_documents_hidden_v1'};
const SINGLE={doLedger:'sfw_do_number_ledger_v52',workerPayments:'sfw_worker_payments_main_v1',settings:'sfg_quotation_settings',theme:'sfw_theme_design_v42',stampLibrary:'sfw_stamp_image_library_v41',namedStyles:'sfw_named_theme_styles_v43',companySealLibrary:'sfw_company_seal_library_v44'};
// The last three singletons use a map of labels above but live as whole records.
const ALIASES={theme:'settings',namedStyles:'settings',companySealLibrary:'settings'};
const SINGLE_RAW={officeCompanySeal:'sfw_office_company_seal_v42',explicitNumberStart:'sfw_explicit_next_quotation_start_v54'};
const VALID_URL=/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec(?:\?.*)?$/;
const $$=id=>document.getElementById(id);
let frame=null,remoteOrigin='',readyPromise=null,readyResolve=null,rpcCounter=0,rpcPending=new Map(),timer=null,busy=null,lastRun=0,statusText='',lastError='',lastCounts={pulled:0,pushed:0,conflicts:0},conflicts=new Map(),stopped=false;
let shadow=readJSON(SHADOW_KEY)||{version:VERSION,records:{}};
if(!shadow||shadow.version!==VERSION||typeof shadow.records!=='object')shadow={version:VERSION,records:{}};
function config(){const custom=(localStorage.getItem(CONFIG_KEY)||'').trim();return custom||DEFAULT_BRIDGE_URL;}
function enabled(){return localStorage.getItem(ACTIVE_KEY)==='1'&&VALID_URL.test(config());}
function readJSON(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}}
function saveShadow(){try{localStorage.setItem(SHADOW_KEY,JSON.stringify(shadow))}catch(e){setStatus('Cannot store sync checkpoint. Export a local backup.',true)}}
function stable(v){if(Array.isArray(v))return '['+v.map(x=>stable(x??null)).join(',')+']';if(v&&typeof v==='object'){const keys=Object.keys(v).filter(k=>v[k]!==undefined).sort();return '{'+keys.map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')+'}'}return JSON.stringify(v)}
async function hash(s){const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return Array.from(new Uint8Array(buf),b=>b.toString(16).padStart(2,'0')).join('')}
function idFor(d,key){return d+'/'+encodeURIComponent(String(key))}
function parseID(id){const i=id.indexOf('/');if(i<1)return null;const d=id.slice(0,i);try{return {domain:d,key:decodeURIComponent(id.slice(i+1))}}catch{return null}}
function collect(){
 const out=new Map();
 for(const [domain,store] of Object.entries(MAPS)){
   const map=readJSON(store);if(!map||typeof map!=='object'||Array.isArray(map))continue;
   for(const [key,value] of Object.entries(map))if(value!==undefined&&value!==null)out.set(idFor(domain,key),value);
 }
 for(const [domain,store] of Object.entries(SINGLE)){
   const value=readJSON(store);if(value===null||value===undefined)continue;
   // Fresh devices generate an empty Worker Payments shell before the first cloud pull.
   // Treat it as absent rather than a conflicting financial ledger.
   if(domain==='workerPayments' && Array.isArray(value.workers)&&Array.isArray(value.payments)&&value.workers.length===0&&value.payments.length===0)continue;
   if(domain==='doLedger' && !Number(value.highWater)&&(!value.reservations||Object.keys(value.reservations).length===0))continue;
   const label=ALIASES[domain]||domain;
   out.set(idFor(label,domain),{value});
 }
 for(const [name,store] of Object.entries(SINGLE_RAW)){const v=localStorage.getItem(store);if(v!==null&&v!=='')out.set(idFor('settings',name),{text:v})}
 return out;
}
function getLocal(id){return collect().get(id)}
function updateLocal(id,data,deleted){
 const parsed=parseID(id);if(!parsed)throw Error('Unrecognized cloud key');const {domain,key}=parsed;
 if(MAPS[domain]){
   const store=MAPS[domain],map=readJSON(store)||{};
   if(deleted)delete map[key];else map[key]=data;
   localStorage.setItem(store,JSON.stringify(map));return;
 }
 if(domain==='settings'&&SINGLE_RAW[key]){if(deleted)localStorage.removeItem(SINGLE_RAW[key]);else if(data&&typeof data.text==='string')localStorage.setItem(SINGLE_RAW[key],data.text);else throw Error('Invalid raw settings record');return;}
 const singleton=Object.keys(SINGLE).find(d=>(ALIASES[d]||d)===domain&&d===key);
 if(!singleton)throw Error('Unsupported sync record '+id);
 if(deleted)localStorage.removeItem(SINGLE[singleton]);else if(data&&Object.prototype.hasOwnProperty.call(data,'value'))localStorage.setItem(SINGLE[singleton],JSON.stringify(data.value));
 else throw Error('Invalid singleton backup');
}
function setStatus(message,error=false){statusText=message;lastError=error?message:'';const el=$$('sfw-live-sync-status');if(el){el.textContent=message;el.dataset.error=String(error)}const dot=$$('sfw-live-sync-indicator');if(dot){dot.textContent=error?'● Sync issue':!enabled()?'○ Live Sync off':'● '+(busy?'Syncing':'Live Sync');dot.dataset.error=String(error)}window.dispatchEvent(new CustomEvent('sfw-live-sync-status',{detail:{message,error,counts:lastCounts}}));}
function bridgeCheck(event){
 if(!frame||event.source!==frame.contentWindow||!event.data||event.data.sfwBridge!==VERSION)return false;
 if(!/^https:\/\/([a-z0-9-]+\.)*googleusercontent\.com$/.test(event.origin)&&event.origin!=='https://script.google.com')return false;
 return true;
}
window.addEventListener('message',e=>{
 if(!bridgeCheck(e))return;
 const d=e.data;
 if(d.type==='ready'){
   remoteOrigin=e.origin;
   if(readyResolve){readyResolve();readyResolve=null;}
 }else if(d.type==='response'){
   const row=rpcPending.get(d.id);if(!row)return;clearTimeout(row.timer);rpcPending.delete(d.id);row.resolve(d.result);
 }
});
function removeFrame(){if(frame){frame.remove();frame=null}for(const row of rpcPending.values()){clearTimeout(row.timer);row.reject(Error('Sync bridge changed'))}rpcPending.clear();readyPromise=null;readyResolve=null;remoteOrigin=''}
async function ensureBridge(){
 const url=config();if(!VALID_URL.test(url))throw Error('Deploy the SFW Live Sync Apps Script and enter its /exec URL in Settings → Cloud.');
 if(frame&&frame.dataset.url===url&&remoteOrigin)return;
 if(!frame||frame.dataset.url!==url){removeFrame();frame=document.createElement('iframe');frame.hidden=true;frame.setAttribute('aria-hidden','true');frame.style.cssText='position:absolute;left:-9999px;width:1px;height:1px;border:0';frame.dataset.url=url;frame.src=url;document.body.append(frame);readyPromise=new Promise(r=>{readyResolve=r})}
 await Promise.race([readyPromise,new Promise((_,reject)=>setTimeout(()=>reject(Error('Google Sheets bridge did not start. Check deployment access and /exec URL.')),25000))]);
}
async function rpc(action,fields={}){
 await ensureBridge();const token=await window.SFWAuth?.getFreshIdToken?.();if(!token)throw Error('Sign in using Firebase Email & Password. Offline login cannot sync.');
 const id='req'+(++rpcCounter)+'_'+Date.now();
 const payload={sfwBridge:VERSION,type:'request',id,data:{...fields,action,token}};
 const response=await new Promise((resolve,reject)=>{
   const timeout=setTimeout(()=>{rpcPending.delete(id);reject(Error('Google Sheets request timed out. Data stays local.'))},60000);
   rpcPending.set(id,{resolve,reject,timer:timeout});frame.contentWindow.postMessage(payload,remoteOrigin);
 });
 if(!response||response.ok===false&&!response.conflict)throw Error(response?.error||'Google Sheets request failed');
 return response;
}
function notifyApplied(keys){
 if(!keys.length)return;
 try{window.SFWJobTracker?.refresh?.(true);window.updateDraftDropdown?.();if(document.getElementById('dashboard-modal')?.style.display==='flex')window.renderDashboardList?.();}catch(e){console.warn('SFW sync refresh:',e)}
 window.dispatchEvent(new CustomEvent('sfw-cloud-records-applied',{detail:{keys}}));
}
async function snapshot(){const out=new Map();for(const [id,value] of collect()){const json=stable(value);out.set(id,{json,sha:await hash(json)})}return out;}
function putConflict(id,remote,localSha){conflicts.set(id,{id,remote,localSha});}
function reconcileShadow(id,remote){shadow.records[id]={revision:remote.revision||0,sha:remote.sha||'',deleted:!!remote.deleted};}
async function applyRemote(id,remote,start){
 const detail=await rpc('get',{key:id});
 if(detail.revision!==remote.revision)throw Error('Cloud changed during read; retry next sync');
 const current=getLocal(id),currentJSON=current===undefined?null:stable(current),currentSHA=currentJSON===null?'':await hash(currentJSON);
 if(currentSHA!==start) {putConflict(id,remote,currentSHA);return false;}
 if(!detail.deleted){const value=JSON.parse(detail.json);if(await hash(stable(value))!==detail.sha)throw Error('Cloud integrity check failed for '+id);updateLocal(id,value,false)}else updateLocal(id,null,true);
 reconcileShadow(id,remote);return true;
}
async function sendLocal(id,remote,value,hashValue){
 const data={key:id,expectedRevision:remote?.revision||0,requestId:'sfw'+Date.now().toString(36)+Math.random().toString(36).slice(2,12),deleted:value===undefined,json:value===undefined?'':stable(value)};
 const result=await rpc('put',data);
 if(result.conflict){putConflict(id,{revision:result.currentRevision,sha:'',deleted:false},hashValue);return false;}
 if(result.ok){reconcileShadow(id,{revision:result.revision,sha:result.sha,deleted:result.deleted});return true;}
 throw Error(result.error||'Cloud write not confirmed');
}
async function run(){
 if(!enabled())return false;
 if(!window.SFWAuth?.isLoggedIn?.()||window.SFWAuth?.loginMode?.()!=='email'){setStatus('Email & Password Login required for Live Sync. Local backups remain available.');return false;}
 await ensureBridge();await rpc('ping');
 const manifest=(await rpc('manifest')).records||[];
 if(!Array.isArray(manifest))throw Error('Invalid cloud manifest');
 const remoteMap=new Map(manifest.map(r=>[r.key,r]));
 const start=await snapshot(),allKeys=new Set([...remoteMap.keys(),...Object.keys(shadow.records),...start.keys()]);
 let pulled=0,pushed=0;
 const applied=[];
 for(const id of [...allKeys].sort()){
   const parsed=parseID(id);if(!parsed||!(MAPS[parsed.domain]||Object.keys(SINGLE).some(d=>(ALIASES[d]||d)===parsed.domain&&d===parsed.key)||(parsed.domain==='settings'&&!!SINGLE_RAW[parsed.key])))continue;
   const base=shadow.records[id],remote=remoteMap.get(id),local=start.get(id);
   const localHash=local?.sha||'',remoteHash=remote?.sha||'';
   const localDeleted=!local,remoteDeleted=!remote||remote.deleted;
   const same=(localDeleted&&remoteDeleted)||(!localDeleted&&!remoteDeleted&&localHash===remoteHash);
   const localChanged=!base?!!local:localHash!==(base.deleted?'':base.sha)||localDeleted!==base.deleted;
   const remoteChanged=!base?!!remote:(remote?.revision||0)!==base.revision;
   if(same){if(remote)reconcileShadow(id,remote);conflicts.delete(id);continue;}
   if(remoteChanged&&localChanged){putConflict(id,remote||{revision:0,deleted:true,sha:''},localHash);continue;}
   if(remoteChanged){if(!remote){putConflict(id,{revision:0,deleted:true,sha:''},localHash);continue;}if(await applyRemote(id,remote,localHash)){pulled++;applied.push(id);conflicts.delete(id)}continue;}
   if(localChanged){if(await sendLocal(id,remote,local?JSON.parse(local.json):undefined,localHash)){pushed++;conflicts.delete(id)}continue;}
   if(!base&&remote){if(await applyRemote(id,remote,localHash)){pulled++;applied.push(id)}continue;}
 }
 saveShadow();lastCounts={pulled,pushed,conflicts:conflicts.size};notifyApplied(applied);
 setStatus(conflicts.size?`Sync checked · received ${pulled}, uploaded ${pushed}. ${conflicts.size} conflict(s) need review.`:`Cloud synchronized · received ${pulled}, uploaded ${pushed} · ${new Date().toLocaleTimeString()}`,conflicts.size>0);
 updateConflictsUI();lastRun=Date.now();return conflicts.size===0;
}
async function syncNow(){if(busy)return busy;if(!enabled()){setStatus('Live Sync is not enabled. Configure Google Sheets bridge in Cloud Settings.');return false;}
 busy=(async()=>{setStatus('Checking Google Sheets and local changes…');try{return await run()}catch(e){setStatus('Live Sync paused: '+(e.message||e)+'. Local data preserved.',true);return false}finally{busy=null;updateConflictsUI();setStatus(statusText,!!lastError)}})();return busy;}
async function saveUrl(url){const value=String(url||'').trim().split('?')[0];if(!VALID_URL.test(value))throw Error('Use the NEW Apps Script Live Sync /exec URL (not the existing legacy Cloud URL).');const prior=config();localStorage.setItem(CONFIG_KEY,value);localStorage.setItem(ACTIVE_KEY,'1');if(prior!==value){removeFrame();shadow={version:VERSION,records:{}};saveShadow();conflicts.clear()};setStatus('Live Sync configured. Firebase Email Login required.');return syncNow()}
function updateConflictsUI(){const count=$$('sfw-live-conflict-count');if(count)count.textContent=conflicts.size+' conflict(s)';}
async function resolveConflict(id,strategy){const remote=conflicts.get(id)?.remote;if(!remote)throw Error('Conflict no longer available');
 if(!window.confirm(`Resolve ${id} using ${strategy==='local'?'THIS DEVICE':'GOOGLE SHEETS'}? The losing version must be backed up first.`))return false;
 // Always make a human-downloadable recovery copy before overwriting either version.
 const local=getLocal(id),cloud=remote.revision?await rpc('get',{key:id}):{deleted:true,revision:0};
 const recovery={id,createdAt:new Date().toISOString(),local:local===undefined?null:local,cloud:cloud.deleted?null:JSON.parse(cloud.json),cloudRevision:cloud.revision};
 downloadJSON('SFW_SYNC_CONFLICT_RECOVERY_'+Date.now()+'.json',recovery);
 if(strategy==='cloud'){
   updateLocal(id,cloud.deleted?null:JSON.parse(cloud.json),cloud.deleted);
   reconcileShadow(id,{revision:cloud.revision,sha:cloud.sha||'',deleted:cloud.deleted});
 }else{
   const response=await sendLocal(id,{revision:cloud.revision,sha:cloud.sha,deleted:cloud.deleted},local,local===undefined?'':await hash(stable(local)));
   if(!response){setStatus('Conflict changed again. Retry after sync.',true);return false;}
 }
 conflicts.delete(id);saveShadow();updateConflictsUI();notifyApplied([id]);return true;
}
function downloadJSON(name,obj){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2500)}
function showConflicts(){const dialog=document.createElement('div');dialog.className='sfw-live-dialog';const panel=document.createElement('section');panel.className='sfw-live-dialog-panel';
 const heading=document.createElement('h3');heading.textContent=`Google Sheets conflicts — ${conflicts.size}`;panel.append(heading);
 const desc=document.createElement('p');desc.textContent='Both devices changed the same record. No version has been overwritten. Resolve each after reviewing its backup.';panel.append(desc);
 for(const [id] of conflicts){const line=document.createElement('div');line.className='sfw-live-dialog-line';const name=document.createElement('span');name.textContent=id;const local=document.createElement('button');local.textContent='Keep this device';const cloud=document.createElement('button');cloud.textContent='Use Google Sheets';line.append(name,local,cloud);panel.append(line);
   const act=async(strategy,btn)=>{btn.disabled=true;try{if(await resolveConflict(id,strategy)){line.remove();heading.textContent=`Google Sheets conflicts — ${conflicts.size}`}}catch(e){alert('Could not resolve: '+e.message)}finally{btn.disabled=false}};
   local.onclick=()=>act('local',local);cloud.onclick=()=>act('cloud',cloud);
 }
 const close=document.createElement('button');close.textContent='Close';close.className='sfw-live-close';close.onclick=()=>dialog.remove();panel.append(close);dialog.append(panel);document.body.append(dialog);
}
function timerStart(){clearInterval(timer);timer=setInterval(()=>{if(enabled()&&navigator.onLine&&!document.hidden)syncNow()},20000)}
let dirtyTimer=null;
window.addEventListener('message',e=>{if(e.origin!==location.origin||e.data?.type!=='SFW_WORKER_PAYMENTS_DIRTY')return;if(!enabled())return;clearTimeout(dirtyTimer);dirtyTimer=setTimeout(syncNow,1300)});
window.addEventListener('online',()=>{if(enabled())syncNow()});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&enabled())syncNow()});
window.addEventListener('sfw-auth-changed',()=>{if(enabled())setTimeout(syncNow,600)});
window.addEventListener('storage',e=>{if(e.key===CONFIG_KEY||e.key===ACTIVE_KEY){removeFrame();if(enabled())syncNow()}else if(Object.values(MAPS).includes(e.key)||Object.values(SINGLE).includes(e.key)){ /* next poll catches local edits */ }});
window.SFWLiveSync=Object.freeze({enabled,config,syncNow,saveUrl,showConflicts,conflictCount:()=>conflicts.size,disable:()=>{localStorage.setItem(ACTIVE_KEY,'0');setStatus('Live Sync paused; local data unchanged.');},status:()=>statusText});
function init(){timerStart();if(enabled())setTimeout(syncNow,1500);else setStatus('Live Sync is not configured. Local backups remain active.');}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
