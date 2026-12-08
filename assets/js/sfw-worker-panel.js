/* SFW Step 62.5: bridge the authoritative main quotation store to Worker Payments.
 * Same-origin iframe only; no passwords, Firebase credentials or payment ledgers
 * are transferred. Old receipt/worker data remains managed by the worker module.
 */
(()=>{'use strict';
 const root=document.getElementById('sfw-worker-panel');
 const frame=document.getElementById('sfw-worker-frame');
 const closeButton=document.getElementById('sfw-worker-close');
 // Separate, same-origin tab; the main quotation editor remains open.
 let workerTab=null;
 const activeTab=()=>workerTab && !workerTab.closed ? workerTab : null;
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
  // Compatibility only for older ../../index.html builds that lack the registry.
  const valid=store=>Object.fromEntries(Object.entries(read(store))
    .filter(([,d])=>d&&typeof d==='object'&&!Array.isArray(d))
    .map(([key,d])=>[key,pick(d)]));
  return {backupVersion:2,savedDrafts:valid('sfg_all_drafts'),autoDrafts:valid('sfg_auto_drafts_v1'),bridge:'legacy-stores'};
 }

 function sendSnapshot(silent=true,target=activeTab()){
  if(!target)return;
  // Flush only pending drafts; never save/approve a quotation implicitly.
  try{window.flushPendingAutoSave?.()}catch(e){console.warn('Autosave before worker sync:',e)}
  try{target.postMessage({type:'SFW_MAIN_QUOTES_SNAPSHOT',silent:!!silent,snapshot:currentDocs()},location.origin)}
  catch(e){console.warn('Worker quotation snapshot:',e)}
 }
 function open(){
  if(!window.SFWAuth?.isLoggedIn?.())return;
  // Must run synchronously from the actual button click (popup blockers).
  const existing=activeTab();
  if(existing){existing.focus();sendSnapshot(true,existing);return}
  const tab=window.open('worker-payments.html?v=631','sfw_worker_payments');
  if(!tab){
   window.showCustomAlert?.('Allow pop-ups for this SFW site to open Worker Payments in a separate tab.','Worker Payments Tab Blocked',5000);
   return;
  }
  workerTab=tab;
  window.SFWWorkspace37?.close?.();
  try{tab.focus()}catch(_){ }
  // Worker page requests fresh records after its own scripts are ready.
 }
 function close(){
  const tab=activeTab();
  if(tab){try{tab.close()}catch(e){console.warn('Close Worker Payments tab:',e)}}
  workerTab=null;
 }
 // Accept only the actual same-origin child tab we opened, not arbitrary pages.
 window.addEventListener('message',event=>{
  if(event.origin!==location.origin || event.source!==activeTab())return;
  if(event.data?.type==='SFW_WORKER_CLOSE'){close();return}
  if(event.data?.type==='SFW_WORKER_REQUEST_QUOTES')sendSnapshot(!!event.data.silent,event.source);
 });
 function sync(){sendSnapshot(true)}
 window.addEventListener('focus',sync);
 window.SFWWorkerPanel61=Object.freeze({open,close,sync});
})();
