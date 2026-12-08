/* SFW Step 62.5: bridge the authoritative main quotation store to Worker Payments.
 * Same-origin iframe only; no passwords, Firebase credentials or payment ledgers
 * are transferred. Old receipt/worker data remains managed by the worker module.
 */
(()=>{'use strict';
 const root=document.getElementById('sfw-worker-panel');
 const frame=document.getElementById('sfw-worker-frame');
 const closeButton=document.getElementById('sfw-worker-close');
 let loaded=false;
 const read=key=>{try{const v=JSON.parse(localStorage.getItem(key)||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}catch{return {}}};
 function currentDocs(){
  const pick=d=>({rdno:d.rdno,qno:d.qno,date:d.date,docType:d.docType,savedAt:d.savedAt,
   items:Array.isArray(d.items)?d.items.map(i=>({desc:i?.desc,size:i?.size,qty:i?.qty,l:i?.l,r:i?.r,doNo:i?.doNo,delDate:i?.delDate,deliveryConfirmed:i?.deliveryConfirmed})):[],
   mouldItems:Array.isArray(d.mouldItems)?d.mouldItems.map(i=>({desc:i?.desc,size:i?.size,qty:i?.qty,l:i?.l,r:i?.r,doNo:i?.doNo,delDate:i?.delDate})):[]});
  const savedDrafts={},autoDrafts={};
  // One authority for Tracker, Register and Worker module: this same registry
  // indexes all current manual + auto documents. Never consult tombstones here.
  const registry=window.SFWQuotationRegistry;
  const records=registry?.records?.();
  if(Array.isArray(records)){
   for(const job of records){
    for(const doc of Object.values(job.variants||{})){
     if(!doc || !doc.key || !doc.data)continue;
     (doc.isAuto?autoDrafts:savedDrafts)[doc.key]=pick(doc.data);
    }
   }
   return {backupVersion:2,savedDrafts,autoDrafts,expectedJobs:records.length,bridge:'main-quotation-registry'};
  }
  // Compatibility only for older index.html builds that lack the registry.
  const valid=store=>Object.fromEntries(Object.entries(read(store))
    .filter(([,d])=>d&&typeof d==='object'&&!Array.isArray(d))
    .map(([key,d])=>[key,pick(d)]));
  return {backupVersion:2,savedDrafts:valid('sfg_all_drafts'),autoDrafts:valid('sfg_auto_drafts_v1'),bridge:'legacy-stores'};
 }

 function sendSnapshot(silent=true){
  if(!loaded || !frame.contentWindow)return;
  // Save a pending local autosave before taking a snapshot. This writes only
  // the existing edit-draft store; it never promotes a draft into a Saved Job.
  try{window.flushPendingAutoSave?.()}catch(e){console.warn('Autosave flush before worker sync:',e)}
  try{frame.contentWindow.postMessage({type:'SFW_MAIN_QUOTES_SNAPSHOT',silent:!!silent,snapshot:currentDocs()},location.origin)}
  catch(e){console.warn('Worker quotation snapshot:',e)}
 }
 function open(){
  if(!window.SFWAuth?.isLoggedIn?.())return;
  window.SFWWorkspace37?.close?.();
  root.hidden=false;document.body.classList.add('sfw-worker-visible');
  if(!loaded){frame.src='worker-payments.html?v=629';loaded=true;}
  else sendSnapshot(true);
  try{frame.contentWindow?.focus()}catch{}
 }
 function close(){root.hidden=true;document.body.classList.remove('sfw-worker-visible')}
 closeButton?.addEventListener('click',close);
 frame?.addEventListener('load',()=>{if(loaded)sendSnapshot(true)});
 window.addEventListener('message',event=>{
  if(event.origin!==location.origin||event.source!==frame.contentWindow)return;
  if(event.data?.type==='SFW_WORKER_CLOSE')close();
  if(event.data?.type==='SFW_WORKER_REQUEST_QUOTES')sendSnapshot(!!event.data.silent);
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!root.hidden){e.preventDefault();close()}});
 function sync(){if(loaded)sendSnapshot(true)}
 window.addEventListener('focus',()=>{if(!root.hidden)sync()});
 window.SFWWorkerPanel61=Object.freeze({open,close,sync});
})();
