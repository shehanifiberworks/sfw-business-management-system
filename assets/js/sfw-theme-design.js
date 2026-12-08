/* SFW Step 41 — focused live document styling and independent seal assets. */
(()=>{
'use strict';
const KEY='sfw_theme_design_v42';
const OFFICE_SEAL_KEY='sfw_office_company_seal_v42';
const NAMED_STYLES_KEY='sfw_named_theme_styles_v43';
const prevKeys=['sfw_theme_design_v41','sfw_theme_design_v40','sfw_theme_design_v38'];
const DEFAULT=()=>({
  colors:{body:'#172c46',primary:'#004085',accent:'#004085',table:'#004085',total:'#004085',line:'#d9e2ec'},
  typography:{description:{size:14,color:'#172c46',bold:false,italic:false,underline:false},notes:{size:12.5,color:'#172c46',bold:false,italic:false,underline:false}},
  logoQuotation:'',logoInvoice:'',signature:'',companySeal:'',statusSeal:'',companySizeCm:5.5,statusSizeCm:4.5,companyPosition:0,statusPosition:0,enabled:false
});
const $=id=>document.getElementById(id);
const hex=x=>/^#[0-9a-f]{6}$/i.test(String(x))?String(x):null;
const clamp=(n,a,b,f=a)=>Number.isFinite(Number(n))?Math.max(a,Math.min(b,Number(n))):f;
const safeAsset=src=>(/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(src||'')&&src.length<1500000)?src:'';
let state=DEFAULT();
function normalize(raw){
  const def=DEFAULT(),t=raw?.typography||{};
  const result={...def,...raw,colors:{...def.colors,...raw?.colors},typography:{description:{...def.typography.description,...t.description},notes:{...def.typography.notes,...t.notes}}};
  // A Step 40 'seal' could be a PAID/REJECT status. Never assume it is the company seal.
  if(!raw?.companySeal || (raw?.seal && raw.companySeal===raw.seal)) result.companySeal='';
  result.colors.primary=hex(raw?.colors?.primary)||hex(raw?.colors?.table)||hex(raw?.colors?.accent)||def.colors.primary;
  for(const k of ['accent','table','total'])result.colors[k]=result.colors.primary;
  result.companySizeCm=clamp(result.companySizeCm,3,6,5.5);
  result.statusSizeCm=clamp(result.statusSizeCm,2.1,5.5,4.5);
  return result;
}
try{
  let stored=localStorage.getItem(KEY);if(!stored)for(const k of prevKeys){stored=localStorage.getItem(k);if(stored)break;}
  if(stored){
    const existing=JSON.parse(stored);
    state=normalize(existing);
    // Migrate Step 40 colour selections that were saved while its extra
    // Enable checkbox was off. Step 41 always previews those choices.
    if(!localStorage.getItem(KEY) && !existing.enabled){
      const def=DEFAULT();
      const paletteChanged=Object.keys(def.colors).some(k=>hex(existing.colors?.[k])&&existing.colors[k].toLowerCase()!==def.colors[k]);
      const textChanged=['description','notes'].some(k=>JSON.stringify(existing.typography?.[k]||{})!==JSON.stringify(def.typography[k])&&existing.typography?.[k]);
      if(paletteChanged||textChanged)state.enabled=true;
    }
  }
}catch(e){}
// Company seal is an office-wide saved asset, independent of status seals and document loading.
try{
  // Keep the last uploaded company image available for explicit re-use, not as
  // an automatic seal on every new document.
  if(!localStorage.getItem(OFFICE_SEAL_KEY) && state.companySeal)
    localStorage.setItem(OFFICE_SEAL_KEY,safeAsset(state.companySeal));
}catch(e){}
const COMPANY_POSITIONS=[
 {x:-22,y:5,deg:-8},{x:12,y:0,deg:7},{x:24,y:-6,deg:-14},
 {x:-10,y:-8,deg:13},{x:3,y:7,deg:2},{x:-30,y:-3,deg:-3}
];
const STATUS_POSITIONS=[
 {x:0,y:-9,deg:-9},{x:22,y:-1,deg:6},{x:-23,y:-13,deg:-15},
 {x:12,y:-17,deg:13},{x:-11,y:1,deg:-3},{x:28,y:-10,deg:1}
];
function persist(){
 try{
  localStorage.setItem(KEY,JSON.stringify(state));
  // Keep the active document's recovery snapshot in sync when seals or theme
  // controls are clicked, without copying these assets into another job.
  if(typeof saveAllFormState==='function' && (typeof isLoadingDraft==='undefined'||!isLoadingDraft)){
   saveAllFormState();
  }
  return true;
 }catch(e){msg('Device storage is full. Reduce image sizes or export your backups.',true);return false;}
}
function msg(s,error=false){const inSeals=$('sfw-settings-seals')&&!$('sfw-settings-seals').hidden;const el=(inSeals?$('sfw-seal-status'):null)||$('sfw-design-status');if(el){el.textContent=s;el.classList.toggle('sfw-error',error);}}
function setCss(el,key,val){el.style.setProperty('--sfw-design-'+key,val);}
function apply(){
  const sheet=document.querySelector('.preview-container');if(!sheet)return;
 for(const k of ['accent','table','total'])state.colors[k]=state.colors.primary;
  sheet.classList.toggle('sfw-design-custom',!!state.enabled);
  for(const [k,v] of Object.entries(state.colors)){const h=hex(v);if(h)setCss(sheet,k,h);}
 const primary=hex(state.colors.primary)||'#004085';
 setCss(sheet,'primary',primary);
 const rgb=[1,3,5].map(i=>parseInt(primary.slice(i,i+2),16)/255);
 const linear=rgb.map(v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4));
 const lum=.2126*linear[0]+.7152*linear[1]+.0722*linear[2];
 sheet.style.setProperty('--sfw-primary-contrast',lum>.48?'#122438':'#ffffff');
  for(const key of ['description','notes']){
    const t=state.typography[key],short=key==='description'?'desc':'notes';
    setCss(sheet,short+'-color',hex(t.color)||'#172c46');
    setCss(sheet,short+'-size',clamp(t.size,key==='description'?10:9,key==='description'?24:18)+'px');
    setCss(sheet,short+'-weight',t.bold?'700':'400');
    setCss(sheet,short+'-style',t.italic?'italic':'normal');
    setCss(sheet,short+'-decoration',t.underline?'underline':'none');
  }
  const logo=$('out-logo'),sign=document.querySelector('.sign-block .sign-img');
  if(logo){const original=document.body.classList.contains('invoice-design')?'assets/images/Logo02.png':'assets/images/Logo01.png',selected=document.body.classList.contains('invoice-design')?state.logoInvoice:state.logoQuotation;const wanted=safeAsset(selected)||original;if(logo.getAttribute('src')!==wanted)logo.src=wanted;}
  if(sign){const wanted=safeAsset(state.signature)||'assets/images/sign.png';if(sign.getAttribute('src')!==wanted)sign.src=wanted;}
  const zone=$('sfw-seal-middle'),main=$('sfw-company-seal'),status=$('sfw-status-seal');
  if(zone&&main&&status){
    const company=safeAsset(state.companySeal),sub=safeAsset(state.statusSeal);
    zone.hidden=!company&&!sub;main.hidden=!company;status.hidden=!sub;
    if(company){
      if(main.getAttribute('src')!==company)main.src=company;
      const pos=COMPANY_POSITIONS[Math.abs(Number(state.companyPosition)||0)%COMPANY_POSITIONS.length];
      main.style.width=clamp(state.companySizeCm,3,6,5.5)+'cm';
      main.style.left=`calc(50% + ${pos.x}px)`;
      main.style.top=`calc(69% + ${pos.y}px)`;
      main.style.bottom='auto';
      main.style.transform=`translate(-50%,-50%) rotate(${pos.deg}deg)`;
    }
    if(sub){
      if(status.getAttribute('src')!==sub)status.src=sub;
      const pos=STATUS_POSITIONS[Math.abs(Number(state.statusPosition)||0)%STATUS_POSITIONS.length];
      status.style.width=clamp(state.statusSizeCm,2.1,5.5,4.5)+'cm';
      status.style.left=`calc(50% + ${pos.x}px)`;
      status.style.top=`calc(27% + ${pos.y}px)`;
      status.style.bottom='auto';
      status.style.transform=`translate(-50%,-50%) rotate(${pos.deg}deg)`;
    }
    zone.classList.toggle('sfw-two-seals',!!company&&!!sub);
  }
}
function snapshot(){return JSON.parse(JSON.stringify(state));}
function clearStatus(){state.statusSeal='';state.sfwAutoPaidSeal=false;delete state.sfwPriorStatusSeal;apply();persist();}
function resetForNew(){
  // Stored named styles and saved company image remain available for re-use.
  // Only the active sheet is cleared and Original styling becomes active.
  const base=DEFAULT();
  state={...base,colors:{...base.colors},typography:{description:{...base.typography.description},notes:{...base.typography.notes}}};
  populate();apply();persist();
}
function restore(raw){
 if(!raw||typeof raw!=='object'){resetForNew();return;}
 // Keep each saved sheet's own seal choices. Do not carry the previous
 // document's status or company seal into a different sheet.
 state=normalize(raw);
 populate();apply();persist();
}
function changed(){state.enabled=true;const ck=$('sfw-design-enabled');if(ck)ck.checked=true;apply();persist();}
function setAsset(which,data){if(which==='statusSeal'){state.sfwAutoPaidSeal=false;delete state.sfwPriorStatusSeal;}if(!['logoQuotation','logoInvoice','signature','companySeal','statusSeal'].includes(which))return;state[which]=safeAsset(data);if(which==='companySeal'&&state.companySeal){try{localStorage.setItem(OFFICE_SEAL_KEY,state.companySeal);}catch(e){}}if(which==='companySeal'||which==='statusSeal')rotatePosition(which==='companySeal'?'company':'status');apply();persist();msg(which+' updated for this document.');}
function imageData(file,kind){return new Promise((resolve,reject)=>{
  if(!file||!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>4*1024*1024)return reject(new Error('Choose a PNG, JPG or WebP image under 4MB.'));
  const url=URL.createObjectURL(file),im=new Image();
  im.onload=()=>{try{const lim=kind.startsWith('logo')?[1600,550]:[720,600],k=Math.min(1,lim[0]/im.width,lim[1]/im.height);const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);const ctx=c.getContext('2d');ctx.drawImage(im,0,0,c.width,c.height);const data=c.toDataURL(kind.startsWith('logo')?'image/jpeg':'image/png',.9);if(data.length>1350000)throw Error('Image too large after resizing.');resolve(data);}catch(e){reject(e);}finally{URL.revokeObjectURL(url);}};
  im.onerror=()=>{URL.revokeObjectURL(url);reject(Error('Could not read image.'));};im.src=url;
});}
function pick(which,event){const file=event.target.files?.[0];if(file)imageData(file,which).then(s=>{setAsset(which,s);event.target.value='';}).catch(e=>msg(e.message,true));}
function genStatus(label,color){
  const c=document.createElement('canvas');c.width=1024;c.height=500;const ctx=c.getContext('2d');
  ctx.save();ctx.translate(512,250);ctx.rotate(-.095);ctx.strokeStyle=color;ctx.fillStyle=color;
  ctx.lineWidth=18;ctx.strokeRect(-462,-174,924,348);ctx.lineWidth=7;ctx.strokeRect(-434,-146,868,292);
  let size=170;ctx.font=`900 ${size}px Arial, sans-serif`;while(ctx.measureText(label).width>780&&size>72){size-=4;ctx.font=`900 ${size}px Arial, sans-serif`;}
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,0,9,790);
  ctx.restore();return c.toDataURL('image/png');
}
const presets={COMPLETE:'#278044',REJECT:'#bb2532',PENDING:'#d47a08','IN PROGRESS':'#1669ae',HOLD:'#c18018',PAID:'#278044'};
function setPaidSealFromPaymentDetails(paid, seal){
 const asset=safeAsset(seal);
 if(paid){if(!state.sfwAutoPaidSeal)state.sfwPriorStatusSeal=state.statusSeal||'';state.statusSeal=asset || genStatus('PAID',presets.PAID);state.sfwAutoPaidSeal=true;}
 else if(state.sfwAutoPaidSeal){state.statusSeal=arguments[2]||state.sfwPriorStatusSeal||'';state.sfwAutoPaidSeal=false;delete state.sfwPriorStatusSeal;}
 apply();persist();
}
function preset(label){const color=presets[label];if(!color)return;state.sfwAutoPaidSeal=false;delete state.sfwPriorStatusSeal;const originalCompany=state.companySeal;state.statusSeal=genStatus(label,color);state.companySeal=originalCompany;rotatePosition('status');apply();persist();msg(label+' status seal added to this sheet. Company seal unchanged.');}
function rotatePosition(which){
 const key=which==='company'?'companyPosition':'statusPosition';
 const positions=which==='company'?COMPANY_POSITIONS:STATUS_POSITIONS;
 state[key]=(Number(state[key]||0)+1+Math.floor(Math.random()*(positions.length-1)))%positions.length;
}
function randomPosition(which){rotatePosition(which);apply();persist();}
function useSavedCompany(){
 let data='';try{data=safeAsset(localStorage.getItem(OFFICE_SEAL_KEY)||'');}catch(e){}
 if(!data){msg('No company seal image has been saved yet.',true);return;}
 state.companySeal=data;rotatePosition('company');apply();persist();msg('Saved company seal loaded into this document.');
}
function saveDesign(){
 const oldBody=state.colors.body;
 const newBody=hex($('sfw-design-body')?.value)||oldBody;
 const newPrimary=hex($('sfw-design-primary')?.value)||state.colors.primary;
 const newLine=hex($('sfw-design-line')?.value)||state.colors.line;
 state.colors.body=newBody;state.colors.primary=newPrimary;state.colors.line=newLine;
 // Keep legacy keys synchronized for older drafts and renderer integration.
 state.colors.accent=newPrimary;state.colors.table=newPrimary;state.colors.total=newPrimary;
 if(newBody!==oldBody){
   // Body text includes descriptions; their dedicated picker can still override this afterward.
   state.typography.description.color=newBody;
   const descPicker=$('sfw-design-desc-color');if(descPicker)descPicker.value=newBody;
 }

 for(const [k,short,min,max] of [['description','desc',10,24],['notes','notes',9,18]]){
  const v=state.typography[k];v.size=clamp($('sfw-design-'+short+'-size')?.value,min,max);v.color=hex($('sfw-design-'+short+'-color')?.value)||v.color;
  for(const z of ['bold','italic','underline'])v[z]=!!$('sfw-design-'+short+'-'+z)?.checked;
 }
 state.enabled=!!$('sfw-design-enabled')?.checked;
 apply();persist();msg('Theme styles applied to live sheet preview.');
}
function resetColors(){const d=DEFAULT();state.colors=d.colors;state.typography=d.typography;state.enabled=false;populate();apply();persist();msg('Original theme colors and text styling restored. Seals and images remain saved.');}
function populate(){
 for(const [k,v] of Object.entries(state.colors)){const el=$('sfw-design-'+k);if(el)el.value=hex(v)||'#004085';}
 const en=$('sfw-design-enabled');if(en)en.checked=state.enabled;
 for(const [k,s] of [['description','desc'],['notes','notes']]){const t=state.typography[k];for(const prop of ['color','size']){const el=$('sfw-design-'+s+'-'+prop);if(el)el.value=t[prop];}for(const z of ['bold','italic','underline']){const el=$('sfw-design-'+s+'-'+z);if(el)el.checked=!!t[z];}}
 for(const [id,v] of [['sfw-company-size',state.companySizeCm],['sfw-status-size',state.statusSizeCm]]){const e=$(id);if(e)e.value=v;}
 for(const [id,value] of [['sfw-company-size-output',state.companySizeCm],['sfw-status-size-output',state.statusSizeCm]]){const e=$(id);if(e)e.textContent=Number(value).toFixed(1)+' cm';}
}

/* Named colour/typography styles. Original template is never overwritten. */
function allStyles(){try{
 const list=JSON.parse(localStorage.getItem(NAMED_STYLES_KEY)||'[]');return Array.isArray(list)?list.filter(x=>x&&typeof x.id==='string'&&typeof x.name==='string').slice(0,50):[];
}catch(e){return [];}}
function saveStyles(arr){try{localStorage.setItem(NAMED_STYLES_KEY,JSON.stringify(arr));return true;}catch(e){msg('Cannot save named styles on this device.',true);return false;}}
function refreshStylesList(selected=''){
 const el=$('sfw-theme-list');if(!el)return;el.replaceChildren();
 const empty=document.createElement('option');empty.value='';empty.textContent='— Choose saved style —';el.append(empty);
 for(const s of allStyles()){const o=document.createElement('option');o.value=s.id;o.textContent=s.name;el.append(o);}
 if(selected)el.value=selected;
}
function trimmedName(){return String($('sfw-theme-name')?.value||'').trim().slice(0,48);}
function styleSnapshot(){return {colors:{...state.colors},typography:{description:{...state.typography.description},notes:{...state.typography.notes}},enabled:!!state.enabled};}
function storeStyle(){
 saveDesign();const name=trimmedName();if(!name){msg('Enter a style name before saving.',true);return;}
 const list=allStyles();const existing=list.find(x=>x.name.toLowerCase()===name.toLowerCase());
 if(existing){msg('That name already exists. Select it and choose Rename, or enter another name.',true);return;}
 const id='style_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7);
 list.push({id,name,...styleSnapshot()});if(saveStyles(list)){refreshStylesList(id);msg('Saved as "'+name+'". New sheets will still use Original SFW.');}
}
function loadStyle(){
 const id=$('sfw-theme-list')?.value;const item=allStyles().find(x=>x.id===id);
 if(!item){msg('Choose a saved style first.',true);return;}
 const def=DEFAULT();state.colors={...def.colors,...item.colors};
 state.typography={description:{...def.typography.description,...item.typography?.description},notes:{...def.typography.notes,...item.typography?.notes}};
 state.enabled=item.enabled!==false;populate();apply();persist();msg('Loaded "'+item.name+'" for this sheet.');
}
function renameStyle(){
 const id=$('sfw-theme-list')?.value,name=trimmedName();const list=allStyles();const item=list.find(x=>x.id===id);
 if(!item){msg('Choose a saved style to rename.',true);return;}
 if(!name){msg('Enter a new style name.',true);return;}
 if(list.some(x=>x.id!==id&&x.name.toLowerCase()===name.toLowerCase())){msg('That style name already exists.',true);return;}
 item.name=name;if(saveStyles(list)){refreshStylesList(id);msg('Style renamed to "'+name+'".');}
}
function deleteStyle(){
 const id=$('sfw-theme-list')?.value;if(!id){msg('Choose a saved style to delete.',true);return;}
 const next=allStyles().filter(x=>x.id!==id);if(saveStyles(next)){refreshStylesList();$('sfw-theme-name').value='';msg('Saved style removed. Your current sheet is unchanged.');}
}
function typeControls(key,title,min,max){return `<div class="sfw-v41-type-card"><strong>${title}</strong><div class="sfw-v41-two"><label>Text colour<input id="sfw-design-${key}-color" type="color"></label><label>Font size<input id="sfw-design-${key}-size" type="number" min="${min}" max="${max}" step=".5"></label></div><div class="sfw-v41-checks"><label><input id="sfw-design-${key}-bold" type="checkbox"> Bold</label><label><input id="sfw-design-${key}-italic" type="checkbox"> Italic</label><label><input id="sfw-design-${key}-underline" type="checkbox"> Underline</label></div></div>`;}
function renderSettings(){
 const el=$('sfw-design-settings');if(!el)return;
 el.innerHTML=`<div class="sfw-v41-menu" id="sfw-theme-mini"><button data-mini="colors" class="active">Colours</button><button data-mini="text">Text Style</button><button data-mini="branding">Branding</button><button data-mini="templates">Templates</button></div>
 <section data-mini-pane="colors"><p>Click a colour to update the A4 sheet immediately. Original template remains available through Restore.</p><label class="sfw-design-check"><input type="checkbox" id="sfw-design-enabled"> Custom colours</label><div class="sfw-design-colors">${Object.entries({body:'Table Data Text Colour',primary:'Primary Bars (Subject, Table & Total)',line:'Borders'}).map(([k,v])=>`<label>${v}<input type="color" id="sfw-design-${k}"></label>`).join('')}</div><div class="sfw-v41-buttons"><button id="sfw-design-save">Apply Theme</button><button id="sfw-design-reset">Restore Original</button></div>
 <div class="sfw-theme-presets"><strong>Saved Theme Styles</strong><label>Style Name<input id="sfw-theme-name" type="text" maxlength="48" placeholder="e.g. Office Navy / Customer Red"></label>
 <label>Saved Styles<select id="sfw-theme-list"><option value="">— Choose saved style —</option></select></label>
 <div class="sfw-v41-buttons"><button type="button" id="sfw-theme-store">Save as Style</button><button type="button" id="sfw-theme-load">Load</button><button type="button" id="sfw-theme-rename">Rename</button><button type="button" id="sfw-theme-delete" class="sfw-v41-red">Delete</button></div>
 <small>Named styles are stored on this device. Every New sheet starts with Original SFW styling.</small></div></section>
 <section data-mini-pane="text" hidden><p>Table Data styling affects all entered item values. Underline applies to Description only. TERMS / NOTICE text has its own controls; Customer, Subject and reference details stay unchanged.</p>${typeControls('desc','Table Data (Description, Size, Side, Qty, Price, Total)',10,24)}${typeControls('notes','TERMS & CONDITIONS / NOTICE / NOTES',9,18)}<div class="sfw-v41-buttons"><button id="sfw-typography-save">Apply Text Style</button></div></section>
 <section data-mini-pane="branding" hidden><p>Saved logos and signature are reused until you replace them.</p>${[['logoQuotation','Quotation header logo'],['logoInvoice','Invoice header logo'],['signature','Signature']].map(([k,label])=>`<label class="sfw-v41-file">${label}<input type="file" id="sfw-design-${k}-file" accept="image/png,image/jpeg,image/webp"></label><button type="button" class="sfw-v41-light" id="sfw-design-reset-${k}">Use Original</button>`).join('')}</section>
 <section data-mini-pane="templates" hidden><p>Choose the original or an alternative Quotation / Invoice print template. Existing document designs and saved selections are preserved.</p><button type="button" class="sfw-v41-light" id="sfw-templates-in-theme" onclick="SFWWorkspace37.openTemplates()">▧ Open Quotation / Invoice Templates</button></section>
 <p id="sfw-design-status" role="status" aria-live="polite"></p>`;
 populate();
 for(const btn of el.querySelectorAll('[data-mini]'))btn.addEventListener('click',()=>{for(const e of el.querySelectorAll('[data-mini]'))e.classList.toggle('active',e===btn);for(const sec of el.querySelectorAll('[data-mini-pane]'))sec.hidden=sec.dataset.miniPane!==btn.dataset.mini;});
 const onStyle=event=>{
  // Any colour/size/format edit immediately enables styling; users need not
  // hunt for a separate checkbox to see the change on the A4 sheet.
  if(event.target.id!=='sfw-design-enabled'){
    const ck=$('sfw-design-enabled');if(ck)ck.checked=true;
  }
  saveDesign();
 };
 for(const input of el.querySelectorAll('input[type=color],input[type=number],input[type=checkbox]'))input.addEventListener('input',onStyle);
 $('sfw-design-save').addEventListener('click',saveDesign);$('sfw-typography-save').addEventListener('click',saveDesign);$('sfw-design-reset').addEventListener('click',resetColors);
 refreshStylesList();
 $('sfw-theme-store').addEventListener('click',storeStyle);
 $('sfw-theme-load').addEventListener('click',loadStyle);
 $('sfw-theme-rename').addEventListener('click',renameStyle);
 $('sfw-theme-delete').addEventListener('click',deleteStyle);
 $('sfw-theme-list').addEventListener('change',()=>{const o=$('sfw-theme-list').selectedOptions[0];if(o?.value)$('sfw-theme-name').value=o.textContent;});
 for(const k of ['logoQuotation','logoInvoice','signature']){$('sfw-design-'+k+'-file').addEventListener('change',ev=>pick(k,ev));$('sfw-design-reset-'+k).addEventListener('click',()=>setAsset(k,''));}
}
const COMPANY_LIB_KEY='sfw_company_seal_library_v44';
const SEAL_DB='sfw_seal_library_v45';
function cleanName(s){return String(s||'Company Seal').trim().replace(/[<>"'&]/g,'').slice(0,64)||'Company Seal';}
function sealDatabase(){return new Promise((resolve,reject)=>{
 if(!('indexedDB' in window))return reject(new Error('This browser does not support IndexedDB.'));
 const request=indexedDB.open(SEAL_DB,1);
 request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains('company'))db.createObjectStore('company',{keyPath:'id'});};
 request.onerror=()=>reject(request.error||new Error('Cannot open seal storage.'));
 request.onsuccess=()=>resolve(request.result);
});}
async function dbOperation(mode,action){const db=await sealDatabase();try{return await new Promise((resolve,reject)=>{
 const tx=db.transaction('company',mode),store=tx.objectStore('company');let response;
 try{response=action(store);}catch(e){reject(e);return;}
 let result;
 if(response){response.onsuccess=()=>{result=response.result;};response.onerror=()=>reject(response.error||new Error('Seal storage operation failed.'));}
 tx.oncomplete=()=>resolve(result);
 tx.onerror=()=>reject(tx.error||new Error('Seal storage transaction failed.'));
 tx.onabort=()=>reject(tx.error||new Error('Seal storage transaction cancelled.'));
});}finally{db.close();}}
async function getCompanyLibrary(){
 const list=await dbOperation('readonly',store=>store.getAll());
 const good=(Array.isArray(list)?list:[]).filter(x=>x?.id&&safeAsset(x.src));
 // Read older browser-storage entries without removing or changing their backups.
 let legacy=[];try{legacy=JSON.parse(localStorage.getItem(COMPANY_LIB_KEY)||'[]');}catch(_){}
 for(const item of Array.isArray(legacy)?legacy:[]){if(item?.id&&safeAsset(item.src)&&!good.some(x=>x.id===item.id))good.push(item);}
 return good.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)).slice(0,100);
}
async function updateCompanyLibrary(selectId){
 const list=$('sfw-company-saved-select');if(!list)return;
 try{
  const current=selectId||list.value,entries=await getCompanyLibrary();
  list.replaceChildren(new Option('— Choose saved seal —',''));
  for(const e of entries)list.append(new Option(e.name,e.id));
  if(entries.some(e=>e.id===current))list.value=current;
  const selected=entries.find(e=>e.id===list.value),preview=$('sfw-company-saved-preview');
  if(preview){preview.hidden=!selected;if(selected)preview.src=selected.src;else preview.removeAttribute('src');}
 }catch(e){msg('Cannot read saved seal images: '+e.message,true);}
}
async function selectedCompanySeal(){return (await getCompanyLibrary()).find(e=>e.id===$('sfw-company-saved-select')?.value);}
async function saveCompanySeal(){
 const data=safeAsset(state.companySeal);
 if(!data){msg('Upload a company seal or choose one for the current sheet first.',true);return;}
 try{
  const entries=await getCompanyLibrary();const identical=entries.find(e=>e.src===data);
  if(identical){await updateCompanyLibrary(identical.id);msg('This seal is already saved as '+identical.name+'.');return;}
  const name=cleanName($('sfw-company-name')?.value);
  const item={id:'seal_'+Date.now()+'_'+Math.random().toString(36).slice(2,7),name,src:data,createdAt:Date.now()};
  // Save independently of the current form/auto-draft and verify by reading back.
  await dbOperation('readwrite',store=>store.put(item));
  const verify=await dbOperation('readonly',store=>store.get(item.id));
  if(!verify?.src)throw new Error('Seal could not be verified after saving.');
  await updateCompanyLibrary(item.id);
  msg('Company seal saved successfully on this device.');
 }catch(e){msg('Company seal save failed: '+(e.message||String(e)),true);}
}
async function loadCompanySeal(){try{const item=await selectedCompanySeal();if(!item){msg('Choose a saved seal.',true);return;}state.companySeal=item.src;rotatePosition('company');apply();persist();msg('Saved company seal applied to this sheet.');}catch(e){msg(e.message,true);}}
async function renameCompanySeal(){try{const item=await selectedCompanySeal();if(!item){msg('Choose a saved seal.',true);return;}item.name=cleanName($('sfw-company-name')?.value);await dbOperation('readwrite',store=>store.put(item));await updateCompanyLibrary(item.id);msg('Saved company seal renamed.');}catch(e){msg('Rename failed: '+e.message,true);}}
async function deleteCompanySeal(){try{const item=await selectedCompanySeal();if(!item){msg('Choose a saved seal.',true);return;}await dbOperation('readwrite',store=>store.delete(item.id));await updateCompanyLibrary();msg('Saved company seal deleted from library. Current sheet unchanged.');}catch(e){msg('Delete failed: '+e.message,true);}}
function renderSeals(){
 const el=$('sfw-seal-settings');if(!el)return;
 el.innerHTML=`<p>Company Seal and Status Seal are separate images, saved on this device independently. They appear between the QR code and signature.</p>
 <div class="sfw-v41-seal-section"><strong>Main Company Seal — current sheet only</strong><label class="sfw-v41-file">Upload company seal<input id="sfw-company-file" type="file" accept="image/png,image/jpeg,image/webp"></label><label class="sfw-v41-slider">Width (3.0–6.0 cm) · Default 5.5 cm<input id="sfw-company-size" type="range" min="3" max="6" step=".1"><output id="sfw-company-size-output"></output></label>
 <label class="sfw-v41-file">Save as name<input type="text" id="sfw-company-name" maxlength="64" value="Company Seal"></label>
 <div class="sfw-v41-buttons"><button type="button" id="sfw-company-save-library">Save Current Seal</button><button type="button" id="sfw-company-random">Change Position &amp; Angle</button><button type="button" id="sfw-company-remove" class="sfw-v41-red">Remove from Sheet</button></div>
 <label class="sfw-v41-file">Saved company seals<select id="sfw-company-saved-select"><option value="">— Choose saved seal —</option></select></label>
 <div class="sfw-company-preview"><img id="sfw-company-saved-preview" alt="Saved company seal" hidden></div>
 <div class="sfw-v41-buttons"><button type="button" id="sfw-company-load-library">Use Selected</button><button type="button" id="sfw-company-rename-library">Rename</button><button type="button" id="sfw-company-delete-library" class="sfw-v41-red">Delete Saved</button><button id="sfw-company-use-saved">Use Last Uploaded Seal</button></div></div>
 <div class="sfw-v41-seal-section"><strong>Sub / Status Seal (+40% larger)</strong><div class="sfw-v41-presets">${Object.keys(presets).map(label=>`<button data-status="${label}" type="button" style="--status-color:${presets[label]}">${label}</button>`).join('')}</div><label class="sfw-v41-file">Or upload a status seal<input id="sfw-status-file" type="file" accept="image/png,image/jpeg,image/webp"></label><label class="sfw-v41-slider">Width<input id="sfw-status-size" type="range" min="2.1" max="5.5" step=".1"><output id="sfw-status-size-output"></output></label><div class="sfw-v41-buttons"><button id="sfw-status-random">Change Position</button><button id="sfw-status-remove" class="sfw-v41-red">Remove</button></div></div><p id="sfw-seal-status" aria-live="polite"></p>`;
 populate();
 $('sfw-company-file').addEventListener('change',ev=>pick('companySeal',ev));$('sfw-status-file').addEventListener('change',ev=>pick('statusSeal',ev));
 $('sfw-company-remove').addEventListener('click',()=>setAsset('companySeal',''));
 $('sfw-status-remove').addEventListener('click',()=>setAsset('statusSeal',''));
 $('sfw-company-use-saved').addEventListener('click',useSavedCompany);
 $('sfw-company-save-library').addEventListener('click',saveCompanySeal);
 $('sfw-company-load-library').addEventListener('click',loadCompanySeal);
 $('sfw-company-rename-library').addEventListener('click',renameCompanySeal);
 $('sfw-company-delete-library').addEventListener('click',deleteCompanySeal);
 $('sfw-company-saved-select').addEventListener('change',updateCompanyLibrary);
 updateCompanyLibrary();
 $('sfw-company-random').addEventListener('click',()=>randomPosition('company'));
 $('sfw-status-random').addEventListener('click',()=>randomPosition('status'));
 for(const b of el.querySelectorAll('[data-status]'))b.addEventListener('click',()=>preset(b.dataset.status));
 for(const [id,key,out,min,max] of [['sfw-company-size','companySizeCm','sfw-company-size-output',3,6],['sfw-status-size','statusSizeCm','sfw-status-size-output',2.1,5.5]]){
  $(id).addEventListener('input',ev=>{state[key]=clamp(ev.target.value,min,max);$(out).textContent=state[key].toFixed(1)+' cm';apply();persist();});
 }
}
function buildSettingsTabs(){
 const body=document.querySelector('#settings-modal .settings-body');if(!body||$('sfw-settings-tabs'))return;
 const footer=body.querySelector('.settings-footer'),general=document.createElement('section');general.className='sfw-settings-pane';general.id='sfw-settings-standard';
 for(const node of [...body.children])if(node!==footer)general.append(node);
 const tabs=document.createElement('nav');tabs.id='sfw-settings-tabs';tabs.className='sfw-settings-tabs';tabs.setAttribute('aria-label','Settings categories');
 for(const [id,label] of [['standard','General'],['design','Theme'],['seals','Seals'],['stamps','Stamps'],['security','Security']]){
  const b=document.createElement('button');b.type='button';b.dataset.tab=id;b.textContent=label;b.addEventListener('click',()=>showTab(id));tabs.append(b);
 }
 body.insertBefore(tabs,footer);body.insertBefore(general,footer);
 for(const [id,markup] of [['design','<div id="sfw-design-settings"></div>'],['seals','<div id="sfw-seal-settings"></div>'],['stamps','<div id="sfw-stamp-library-settings"></div>'],['security','<div id="sfw-security-settings"></div>']]){
  const pane=document.createElement('section');pane.className='sfw-settings-pane';pane.id='sfw-settings-'+id;pane.innerHTML=markup;body.insertBefore(pane,footer);
 }
 renderSettings();renderSeals();window.SFWAuth?.renderSecuritySettings();window.SFWStampLibrary?.render?.();
 // Restore one-to-one mapping between General sub-tabs and their true settings panels.
 // Use explicit keys, not section order; adding a new section cannot hide Cloud by accident.
 const sections=[...general.children].filter(x=>x.classList.contains('settings-section'));
 const categories=[['numbers','Numbers'],['customers','Customers'],['quotation-terms','Terms'],['invoice-terms','Notes'],['cloud','Cloud']];
 const nav=document.createElement('nav');nav.id='sfw-general-menu';nav.className='sfw-v41-menu sfw-v41-general-menu';nav.setAttribute('aria-label','General settings categories');
 for(const [idx,[key,label]] of categories.entries()){
   const btn=document.createElement('button');btn.type='button';btn.dataset.generalIndex=String(idx);btn.dataset.generalKey=key;btn.textContent=label;
   btn.addEventListener('click',()=>selectGeneral(idx));nav.append(btn);
 }
 general.prepend(nav);
 function selectGeneral(index){
   const activeKey=categories[index]?.[0] || 'numbers';
   sections.forEach(el=>{el.hidden=el.dataset.settingsGroup!==activeKey;});
   nav.querySelectorAll('button').forEach(b=>{const active=b.dataset.generalKey===activeKey;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
 }
 window.SFWGeneral=Object.freeze({show:selectGeneral});
 selectGeneral(0);showTab('standard');
}
function showTab(tab){
 for(const id of ['standard','design','seals','stamps','security']){
  const el=$('sfw-settings-'+id);if(el)el.hidden=id!==tab;
  document.querySelector(`#sfw-settings-tabs [data-tab="${id}"]`)?.classList.toggle('active',id===tab);
 }
 const footer=document.querySelector('#settings-modal .settings-footer');if(footer)footer.hidden=tab!=='standard';
 // The login script loads asynchronously on the web to show the login promptly.
 // Render Security on demand as well, so it cannot stay blank if the tab UI
 // was built before window.SFWAuth became available.
 if(tab==='security')window.SFWAuth?.renderSecuritySettings?.();
 if(tab==='stamps')window.SFWStampLibrary?.render?.();
}
const api=Object.freeze({apply,snapshot,restore,buildSettingsTabs,showTab,saveDesign,clearStatus,resetForNew,makePaidSeal:()=>genStatus('PAID',presets.PAID),setPaidSealFromPaymentDetails});window.SFWDesign=api;
window.addEventListener('sfw-auth-ready',()=>{
 const pane=$('sfw-settings-security');
 if(pane && !pane.hidden)window.SFWAuth?.renderSecuritySettings?.();
});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{buildSettingsTabs();apply();},{once:true});else{buildSettingsTabs();apply();}
})();
