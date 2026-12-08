/* SFW Step 41 — in-workspace settings dock, full-sheet preview and paged dialogs. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
let previewRoot=null,previewKeyHandler=null;
function dockSettings(){
 const modal=$('settings-modal');if(!modal||modal.style.display==='none')return;
 const form=document.querySelector('.main-wrapper > .form-container');if(!form)return;
 const rect=form.getBoundingClientRect(),mobile=window.matchMedia('(max-width:900px)').matches;
 const left=mobile?8:Math.max(7,Math.round(rect.left)),width=mobile?window.innerWidth-16:Math.min(475,Math.max(320,rect.width));
 modal.style.setProperty('--sfw-dock-left',left+'px');
 modal.style.setProperty('--sfw-dock-width',width+'px');
 modal.style.setProperty('--sfw-dock-top',Math.max(6,Math.min(18,rect.top))+'px');
 // The underlying sheet to the right remains visible while options are changed.
}
function installDock(){
 const original=window.openSettingsModal;
 if(typeof original!=='function')return;
 window.openSettingsModal=function(){original.apply(this,arguments);requestAnimationFrame(dockSettings);};
 window.addEventListener('resize',()=>{if($('settings-modal')?.style.display==='flex')dockSettings();},{passive:true});
 // When workspace collapses, form stays in its original location.
 $('sfw-ws-collapse')?.addEventListener('click',()=>setTimeout(dockSettings,200));
}
function fullPreview(){
 if(previewRoot)closePreview();
 window.sync?.();window.SFWDesign?.apply?.();
 const original=document.querySelector('.preview-container');if(!original)return;
 const root=document.createElement('div');root.id='sfw-full-preview';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Full sheet preview');
 const bar=document.createElement('div');bar.className='sfw-full-preview-toolbar';
 const label=document.createElement('span');label.textContent='SFW · Full A4 Sheet Preview';
 const close=document.createElement('button');close.type='button';close.textContent='✕ Close Preview';close.addEventListener('click',closePreview);bar.append(label,close);
 const stage=document.createElement('div');stage.id='sfw-full-preview-stage';
 const clone=original.cloneNode(true);clone.removeAttribute('id');
 for(const el of clone.querySelectorAll('[id]'))el.removeAttribute('id');
 // Canvas QR bitmaps are not transferred by cloneNode. Copy them as images.
 const originalCanvases=original.querySelectorAll('canvas'),clones=clone.querySelectorAll('canvas');
 for(let i=0;i<clones.length;i++){try{const img=document.createElement('img');img.src=originalCanvases[i].toDataURL('image/png');img.width=originalCanvases[i].width;img.height=originalCanvases[i].height;clones[i].replaceWith(img);}catch(e){}}
 stage.append(clone);root.append(bar,stage);document.body.append(root);previewRoot=root;
 function rescale(){
  const sheetW=original.offsetWidth||794,sheetH=original.offsetHeight||1123;
  const scale=Math.min(1.2,(window.innerWidth-24)/sheetW,(window.innerHeight-73)/sheetH);
  stage.style.width=(sheetW*scale)+'px';stage.style.height=(sheetH*scale)+'px';
  clone.style.width=sheetW+'px';clone.style.height=sheetH+'px';
  clone.style.setProperty('transform','scale('+scale+')','important');
 }
 requestAnimationFrame(rescale);
 root._rescale=rescale;window.addEventListener('resize',rescale);
 previewKeyHandler=e=>{if(e.key==='Escape')closePreview();};window.addEventListener('keydown',previewKeyHandler);
 root.addEventListener('click',e=>{if(e.target===root)closePreview();});
 close.focus();
}
function closePreview(){if(!previewRoot)return;window.removeEventListener('resize',previewRoot._rescale);if(previewKeyHandler)window.removeEventListener('keydown',previewKeyHandler);previewRoot.remove();previewRoot=null;previewKeyHandler=null;}
function pager(container,selector,pageSize){
 const list=$(container),holder=$(selector);if(!list||!holder)return;
 let page=0,updating=false;
 const nav=document.createElement('div');nav.className='sfw-v41-pager';nav.id=container+'-pagination';
 const prev=document.createElement('button'),next=document.createElement('button'),info=document.createElement('span');
 prev.textContent='‹ Previous';next.textContent='Next ›';nav.append(prev,info,next);
 holder.append(nav);
 function update(reset=false){if(updating)return;updating=true;
  if(reset)page=0;
  const items=[...list.children].filter(e=>e.tagName!=='SCRIPT');
  const size=(window.innerWidth<700||window.innerHeight<700)?Math.min(2,pageSize):pageSize;const count=items.length,pages=Math.max(1,Math.ceil(count/size));page=Math.min(page,pages-1);
  items.forEach((el,i)=>{el.classList.toggle('sfw-v41-paged-hidden',i<page*size||i>=(page+1)*size);});
  prev.disabled=page===0;next.disabled=page>=pages-1;
  info.textContent=count?`${page*size+1}–${Math.min(count,(page+1)*size)} of ${count}`:'No entries';
  nav.hidden=count<=size;
  updating=false;
 }
 prev.addEventListener('click',()=>{page--;update();});next.addEventListener('click',()=>{page++;update();});
 const observer=new MutationObserver(muts=>{if(muts.some(m=>m.type==='childList'))requestAnimationFrame(()=>update(true));});observer.observe(list,{childList:true});
 update();
}
function settingsListPages(){
  const containers=['settings-customer-list','settings-address-list','settings-terms-list','settings-notes-list'];
  for(const id of containers){
    const box=$(id);if(!box||box.dataset.sfwPaged)return;box.dataset.sfwPaged='1';
    const nav=document.createElement('div');nav.className='sfw-v41-pager sfw-v41-list-pager';
    const left=document.createElement('button'),right=document.createElement('button'),txt=document.createElement('span');
    left.type='button';right.type='button';left.textContent='‹';right.textContent='›';
    nav.append(left,txt,right);box.after(nav);
    let page=0;
    function draw(added=false){
      const rows=[...box.children],limit=2,pages=Math.max(1,Math.ceil(rows.length/limit));
      if(added)page=pages-1;page=Math.min(page,pages-1);
      rows.forEach((e,i)=>e.classList.toggle('sfw-v41-paged-hidden',i<page*limit||i>=(page+1)*limit));
      left.disabled=page===0;right.disabled=page>=pages-1;txt.textContent=rows.length?`${page*limit+1}–${Math.min(rows.length,(page+1)*limit)} of ${rows.length}`:'No entries';nav.hidden=rows.length<=limit;
    }
    left.addEventListener('click',()=>{page--;draw();});right.addEventListener('click',()=>{page++;draw();});
    const observer=new MutationObserver(muts=>{if(muts.some(m=>m.type==='childList'))requestAnimationFrame(()=>draw(true));});observer.observe(box,{childList:true});
    draw();
  }
}
function init(){
 installDock();
 // General settings lists display every entry vertically (no page arrows).
 pager('sfw-template-gallery','sfw-templates-backdrop',6);
 // Dashboard displays all saved records in its independently scrollable list.
}
window.SFWStep41=Object.freeze({preview:fullPreview,closePreview,dockSettings});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
