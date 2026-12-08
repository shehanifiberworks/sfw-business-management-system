/* SFW Step 56 — shared logical job index. Display-only grouping: never deletes or overwrites either original document. */
(()=>{
'use strict';
const read=(name)=>{try{const v=JSON.parse(localStorage.getItem(name)||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}catch(_){return {}}};
const norm=x=>String(x??'').trim().replace(/\s+/g,' ').toUpperCase();
const typeOf=d=>norm(d?.docType)==='INVOICE'?'INVOICE':'QUOTATION';
const valid=d=>d&&typeof d==='object'&&!Array.isArray(d)&&!!(
  String(d.qno||d.rdno||d.subject||d.address||'').trim() ||
  (Array.isArray(d.items)&&d.items.some(i=>String(i?.desc||'').trim())) ||
  (Array.isArray(d.mouldItems)&&d.mouldItems.some(i=>String(i?.desc||'').trim())));
// Deduplicate manual-save / autosave of a *document*. Never combine independently
// entered documents if either RD or document number is missing.
function documents(){
  const merged=new Map();
  for(const [store,isAuto] of [['sfg_auto_drafts_v1',true],['sfg_all_drafts',false]]){
    for(const [key,data] of Object.entries(read(store))){
      if(!valid(data))continue;
      const rd=norm(data.rdno),number=norm(data.qno),type=typeOf(data);
      const id=rd&&number?type+'|RD:'+rd+'|NO:'+number:type+'|KEY:'+key;
      const next={key,data,isAuto,type};
      const prior=merged.get(id);
      if(!prior || (!isAuto&&prior.isAuto) || (isAuto===prior.isAuto&&String(data.savedAt||'')>String(prior.data.savedAt||''))) merged.set(id,next);
    }
  }
  return [...merged.values()];
}
// One job per RD + document number. If both types exist, preserve each of
// their independent records in variants, with Quotation as primary display.
function records(){
  const groups=new Map();
  for(const doc of documents()){
    const rd=norm(doc.data.rdno),number=norm(doc.data.qno);
    const id=rd&&number?'RD:'+rd+'|NO:'+number:'SINGLE:'+doc.type+':'+doc.key;
    if(!groups.has(id))groups.set(id,{id,variants:{}});
    groups.get(id).variants[doc.type]=doc;
  }
  return [...groups.values()].map(group=>{
    const choice=group.variants.QUOTATION||group.variants.INVOICE;
    return {...group,key:choice.key,data:choice.data,isAuto:choice.isAuto,
      hasQuotation:!!group.variants.QUOTATION,hasInvoice:!!group.variants.INVOICE};
  });
}
function delivered(item){return !!item&&/^\d{4}-\d{2}-\d{2}$/.test(String(item.delDate||''))&&!!String(item.doNo||'').trim()&&Number(item.qty)>0&&!!String(item.desc||'').trim()};
function isComplete(data){
 const items=(Array.isArray(data?.items)?data.items:[]).filter(i=>String(i?.desc||'').trim()&&Number(i.qty)>0);
 return items.length>0?(items.every(delivered)||(!!data?.completeDateManualOverride&&!!String(data?.cdate||'').trim())):!!String(data?.cdate||'').trim();
}
function highestSavedNumber(){let high=0;for(const {data:d} of documents()){const raw=String(d.qno||'').trim();if(/^\d+$/.test(raw)){const n=Number(raw);if(Number.isSafeInteger(n))high=Math.max(high,n);}}return high;}
function invoicesForRD(rd){const wanted=norm(rd);return wanted?documents().filter(r=>norm(r.data.rdno)===wanted&&r.type==='INVOICE'):[];}
function findByKey(key){return records().find(job=>job.key===key||Object.values(job.variants).some(v=>v.key===key));}
window.SFWQuotationRegistry=Object.freeze({records,documents,read,valid,delivered,isComplete,highestSavedNumber,invoicesForRD,findByKey});
})();
