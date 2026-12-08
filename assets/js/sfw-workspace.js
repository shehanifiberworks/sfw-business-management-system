/* SFW Step 37 — left workspace, accessible central dialogs and document templates. */
(()=>{
 'use strict';
 const panel=document.getElementById('sfw-workspace');
 const toggle=document.getElementById('sfw-workspace-toggle');
 const backdrop=document.getElementById('sfw-workspace-backdrop');
 const dialog=document.getElementById('sfw-dialog-backdrop');
 const templateDialog=document.getElementById('sfw-templates-backdrop');
 const $=id=>document.getElementById(id);
 const mobile=()=>matchMedia('(max-width:900px)').matches;
 const tplOptions=[
  {id:'original',name:'Original SFW',desc:'Unchanged original print design',color:'#083a73',bg:'#ffffff'},
  {id:'t01',name:'01 · Corporate Blue',desc:'Structured tables and neat references',color:'#214f80',bg:'#f7faff'},
  {id:'t02',name:'02 · Classic Ledger',desc:'Traditional ledger lines and borders',color:'#454d5b',bg:'#ffffff'},
  {id:'t03',name:'03 · Teal Precision',desc:'Teal totals with clean item rows',color:'#0d747b',bg:'#f4fcfc'},
  {id:'t04',name:'04 · Monochrome',desc:'Minimal black-and-white paperwork',color:'#252525',bg:'#ffffff'},
  {id:'t05',name:'05 · Steel Grid',desc:'Compact bordered pricing grid',color:'#40596f',bg:'#f1f5f8'},
  {id:'t06',name:'06 · Heritage Navy',desc:'Formal headings and ruled captions',color:'#0b2b59',bg:'#fffefa'},
  {id:'t07',name:'07 · Warm Bronze',desc:'Warm accent on statements and totals',color:'#916431',bg:'#fffaf3'},
  {id:'t08',name:'08 · Modern Slate',desc:'Balanced slate table and summary',color:'#536174',bg:'#f8fafc'},
  {id:'t09',name:'09 · Ruby Accent',desc:'Distinctive invoice and quote accents',color:'#842d45',bg:'#fff8fa'},
  {id:'t10',name:'10 · Executive Contrast',desc:'Strong section blocks and final amount',color:'#183652',bg:'#f3f7fc'}
 ];
 let resolveDialog=null;
 let lastFocused=null;
 const templateNames=Object.fromEntries(tplOptions.map(t=>[t.id,t.name]));
 function close(){ panel?.classList.remove('sfw-open');backdrop?.classList.remove('sfw-visible');toggle?.setAttribute('aria-expanded','false'); }
 function show(){panel?.classList.add('sfw-open');backdrop?.classList.add('sfw-visible');toggle?.setAttribute('aria-expanded','true');}
 function collapse(){
   if(mobile())return;
   const state=panel.classList.toggle('sfw-collapsed');
   const b=$('sfw-ws-collapse');if(b){b.textContent=state?'❯':'❮';b.title=state?'Expand workspace':'Collapse workspace';b.setAttribute('aria-label',b.title);b.setAttribute('aria-expanded',String(!state));}
   try{localStorage.setItem('sfw_ws_collapsed_v37',state?'1':'0');}catch(_){}
   resize();
 }
 function go(section){
   close();
   if(mobile()&&typeof window.sfgSetMobileView==='function')window.sfgSetMobileView('edit');
   if(section==='details'){
     // The Quotation Details shortcut goes to the very top of the page,
     // not just to the first form field.
     requestAnimationFrame(()=>window.scrollTo({top:0,left:0,behavior:'smooth'}));
     return;
   }
   const target=section==='items'?$('sfw-items-section'):section==='mould'?$('sfw-mould-section'):section==='drafts'?$('sfw-drafts-section'):$('sfw-details-section');
   target?.scrollIntoView({behavior:'smooth',block:'start'});
   if(section==='drafts')setTimeout(()=>$('draft-select')?.focus({preventScroll:true}),350);
 }
 function theme(){const dark=document.body.classList.toggle('sfw-workspace-dark');try{localStorage.setItem('sfw_step36_dark',dark?'1':'0');}catch(_){} }
 function cloud(){const el=$('sfw-ws-cloud-status');if(!el)return;let on=false;try{on=Boolean(window.SFGCloud?.enabled?.()||window.SFWLiveSync?.enabled?.());}catch(_){}el.textContent=on?'Cloud configured · Sync not verified':'Local storage · Cloud not configured';}
 function resize(){
   if(mobile()||document.body.classList.contains('sheet-view'))return;
   const host=document.querySelector('.main-wrapper > .preview-viewport');if(!host)return;
   const width=host.getBoundingClientRect().width;
   const fit=Math.min(1,Math.max(.28,(width-3)/(210/25.4*96)));
   // Step 59: screen-only zoom percentage. The original A4 print/PDF canvas is unchanged.
   const percent=window.SFWPreviewZoom59?.get?.() ?? 80;
   const scale=fit*Math.max(.5,Math.min(1,percent/100));
   host.style.setProperty('--sfw-ws-preview-scale',String(scale));
   host.style.setProperty('--sfw-ws-preview-h',Math.ceil(297/25.4*96*scale)+5+'px');
 }
 // Dialog returns the selected action, never false positives on Cancel.
 function finish(value){if(!resolveDialog)return;const next=resolveDialog;resolveDialog=null;dialog.hidden=true;next(value);lastFocused?.focus?.({preventScroll:true});}
 function ask({title='Please confirm',message='',actions=[{id:'cancel',label:'Cancel'},{id:'ok',label:'Confirm',kind:'primary'}]}={}){
   if(resolveDialog)finish('cancel');
   lastFocused=document.activeElement;
   $('sfw-dialog-title').textContent=title;
   $('sfw-dialog-message').textContent=message;
   const root=$('sfw-dialog-actions');root.replaceChildren();
   for(const item of actions){
     const button=document.createElement('button');button.type='button';button.textContent=item.label;
     if(item.kind==='primary')button.classList.add('sfw-primary');
     if(item.kind==='danger')button.classList.add('sfw-danger');
     button.addEventListener('click',()=>finish(item.id));root.append(button);
   }
   dialog.hidden=false;requestAnimationFrame(()=>root.querySelector('button')?.focus());
   return new Promise(resolve=>{resolveDialog=resolve;});
 }
 async function askClear(){
   close();
   const choice=await ask({title:'Clear all document details?',message:'This will clear every field in the current editor, all line items, delivery details, tax, terms, notes, attached stamp and the active template. Saved documents in the Register are not deleted.\n\nWould you like to save the current document before clearing?',actions:[{id:'cancel',label:'Cancel'},{id:'clear',label:'Clear without saving',kind:'danger'},{id:'save',label:'Save & Clear',kind:'primary'}]});
   if(choice==='clear'){window.sfwClearEntireEditor?.();return;}
   if(choice==='save'){
     const saved=await window.sfwSaveAndClearEntireEditor?.();
     if(!saved)window.showCustomAlert?.('Save was not completed. The editor was not cleared.','Save Required',4500);
   }
 }
 function applyForType(type){
   const kind=String(type||'QUOTATION').toUpperCase()==='INVOICE'?'invoice':'quotation';
   const id=$('sfw-template-'+kind)?.value||'original';
   const template=templateNames[id]?id:'original';
   const preview=document.querySelector('.preview-container');
   if(preview){preview.classList.forEach(c=>{if(/^sfw-template-(t\d\d)$/.test(c))preview.classList.remove(c);});
     if(template!=='original')preview.classList.add('sfw-template-'+template);
     preview.dataset.sfwTemplate=template;
   }
   document.body.dataset.sfwTemplate=template;
   const el=$('sfw-current-template-name');if(el)el.textContent=templateNames[template]||'Original SFW';
   const context=$('sfw-template-context');if(context)context.textContent=kind==='invoice'?'Invoice template':'Quotation template';
   $('sfw-template-gallery')?.querySelectorAll('button').forEach(b=>{const active=b.dataset.templateId===template;b.classList.toggle('sfw-template-selected',active);b.setAttribute('aria-pressed',String(active));});
 }
 function chooseTemplate(id){if(!templateNames[id])return;const typ=document.body.classList.contains('invoice-design')?'invoice':'quotation';const el=$('sfw-template-'+typ);if(!el)return;el.value=id;applyForType(typ);try{if(typeof window.saveAllFormState==='function')window.saveAllFormState();}catch(_){}try{if(typeof window.checkAutoSave==='function')window.checkAutoSave();}catch(_){}resize();}
 function renderTemplates(){const area=$('sfw-template-gallery');if(!area)return;area.replaceChildren();tplOptions.forEach(o=>{
   const button=document.createElement('button');button.type='button';button.className='sfw-template-card';button.dataset.templateId=o.id;button.title='Apply '+o.name;button.style.setProperty('--taccent',o.color);button.style.setProperty('--tbg',o.bg);
   const visual=document.createElement('span');visual.className='sfw-template-visual';
   const name=document.createElement('strong');name.textContent=o.name;
   const desc=document.createElement('small');desc.textContent=o.desc;
   button.append(visual,name,desc);button.addEventListener('click',()=>chooseTemplate(o.id));area.append(button);
 });}
 function openTemplates(){renderTemplates();applyForType(document.body.classList.contains('invoice-design')?'INVOICE':'QUOTATION');close();templateDialog.hidden=false;templateDialog.querySelector('button')?.focus({preventScroll:true});}
 function closeTemplates(){templateDialog.hidden=true;}
 function attachActions(){
   const existing=document.querySelector('.form-container .bottom-btns');const target=$('sfw-ws-bottom-actions');
   if(!existing||!target)return;
   target.appendChild(existing); // same elements, IDs, and listeners: no duplicated buttons
   for(const button of existing.querySelectorAll('button')){
     let text=button.textContent.trim();
     const map={'btn-print':['🖨','Print'],'btn-save-jpg':['▧','Save JPG'],'btn-open-pdf':['📂','Open PDF'],'btn-save-editable-pdf':['▤','Editable PDF'],'save-btn':['💾','Save']};
     let icon,label;
     if(button.id&&map[button.id]) [icon,label]=map[button.id];
     else if(/New/i.test(text))[icon,label]=['＋','New'];
     else if(/Dashboard/i.test(text))[icon,label]=['⌕','Dashboard'];
     else if(/Sheets/i.test(text))[icon,label]=['▤','Register'];
     else [icon,label]=['•',text];
     button.replaceChildren();
     const ic=document.createElement('span');ic.className='sfw-ws-button-icon';ic.textContent=icon;
     const tx=document.createElement('span');tx.className='sfw-ws-button-text';tx.textContent=label;
     button.append(ic,tx);button.title=label;button.setAttribute('aria-label',label);
   }
 }
 const api=Object.freeze({go,close,show,collapse,theme,ask,askClear,applyForType,chooseTemplate,openTemplates,closeTemplates,resize,cloud});
 window.SFWWorkspace37=api;
 attachActions();renderTemplates();
 toggle?.addEventListener('click',()=>panel.classList.contains('sfw-open')?close():show());
 backdrop?.addEventListener('click',close);
 window.addEventListener('keydown',event=>{
    if(event.key==='Escape'){
      if(!dialog.hidden){event.preventDefault();finish('cancel');return;}
      if(!templateDialog.hidden){closeTemplates();return;}
      close();
    }
 });
 dialog?.addEventListener('click',e=>{if(e.target===dialog)finish('cancel');});
 templateDialog?.addEventListener('click',e=>{if(e.target===templateDialog)closeTemplates();});
 window.addEventListener('resize',()=>requestAnimationFrame(resize),{passive:true});
 window.addEventListener('orientationchange',()=>setTimeout(resize,100),{passive:true});
 try{if(localStorage.getItem('sfw_step36_dark')==='1')document.body.classList.add('sfw-workspace-dark');}catch(_){}
 try{if(localStorage.getItem('sfw_ws_collapsed_v37')==='1')collapse();}catch(_){}
 cloud();setInterval(cloud,6000);requestAnimationFrame(resize);setTimeout(resize,650);
 // The original document loader calls setDocType; initialize if it has not run yet.
 applyForType(document.body.classList.contains('invoice-design')?'INVOICE':'QUOTATION');
})();
