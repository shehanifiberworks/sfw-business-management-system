/* SFW Step 41 — independent named library for uploaded document stamps. */
(()=>{
'use strict';
const KEY='sfw_stamp_image_library_v41', $=id=>document.getElementById(id);
let entries=[];
try{const data=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(data))entries=data.filter(x=>x&&typeof x.id==='string'&&/^data:image\/(png|jpeg|webp);base64,/.test(x.src||'')).slice(0,12);}catch(e){}
const safeName=s=>String(s||'Stamp').replace(/[<>"'&]/g,'').trim().slice(0,70)||'Stamp';
function write(){try{localStorage.setItem(KEY,JSON.stringify(entries));return true;}catch(e){status('Not enough browser storage for this image. Try a smaller image.',true);return false;}}
function status(s,err=false){const e=$('sfw-stamp-status');if(e){e.textContent=s;e.classList.toggle('sfw-error',!!err);}}
function current(){const img=$('out-stamp');const src=img?.getAttribute('src')||'';return /^data:image\/(png|jpeg|webp);base64,/.test(src)?src:'';}
function saveImage(name,src){
 if(!src||src.length>1000000){status('No usable stamp in the current document or image is too large.',true);return false;}
 const record={id:'stamp_'+Date.now()+'_'+Math.floor(Math.random()*10000),name:safeName(name),src};
 // If the same image exists, reuse it rather than create duplicates.
 const duplicate=entries.find(x=>x.src===src);if(duplicate){status('This stamp is already saved as '+duplicate.name+'.');render();return true;}
 const before=entries.slice();entries.unshift(record);entries=entries.slice(0,12);
 if(!write()){entries=before;return false;}render();status('Saved '+record.name+' in this device stamp library.');return true;
}
function render(){
 const root=$('sfw-stamp-library-settings');if(!root)return;
 const prev=$('sfw-stamp-select')?.value||'';
 root.innerHTML=`<p>These stamps belong to the document's existing Upload Stamp feature. They are separate from Company and Status Seals.</p>
 <label class="sfw-v41-file">Current stamp name<input type="text" id="sfw-stamp-name" maxlength="70" placeholder="e.g. Received stamp" value="Saved Stamp"></label>
 <div class="sfw-v41-buttons"><button id="sfw-stamp-save-current">Save current stamp</button><button id="sfw-stamp-use-upload">Upload new stamp</button></div>
 <label class="sfw-v41-file">Saved stamps<select id="sfw-stamp-select"></select></label>
 <div class="sfw-v41-stamp-preview"><img id="sfw-stamp-thumb" alt="Selected saved stamp" hidden><span id="sfw-stamp-empty">Choose a saved stamp</span></div>
 <label class="sfw-v41-file">Rename selected stamp<input id="sfw-stamp-rename" type="text" maxlength="70" placeholder="New stamp name"></label>
 <div class="sfw-v41-buttons"><button id="sfw-stamp-apply">Use selected</button><button id="sfw-stamp-rename-btn">Rename</button><button id="sfw-stamp-delete" class="sfw-v41-red">Delete saved</button></div>
 <p id="sfw-stamp-status" role="status" aria-live="polite"></p>`;
 const select=$('sfw-stamp-select');select.append(new Option('-- Choose saved stamp --',''));
 for(const e of entries)select.append(new Option(e.name,e.id));
 if(entries.some(e=>e.id===prev))select.value=prev;
 function selected(){return entries.find(e=>e.id===select.value);}
 function preview(){const e=selected(),im=$('sfw-stamp-thumb');im.hidden=!e;if(e)im.src=e.src;else im.removeAttribute('src');$('sfw-stamp-empty').hidden=!!e;$('sfw-stamp-rename').value=e?.name||'';}
 select.addEventListener('change',preview);
 $('sfw-stamp-save-current').addEventListener('click',()=>saveImage($('sfw-stamp-name').value,current()));
 $('sfw-stamp-use-upload').addEventListener('click',()=>{$('in-stamp-file')?.click();status('Select an image. It will appear on the sheet and be added to this library.');});
 $('sfw-stamp-apply').addEventListener('click',()=>{const e=selected();if(!e)return status('Select a stamp first.',true);const img=$('out-stamp');img.src=e.src;img.style.display='block';window.sync?.();window.saveAllFormState?.();window.checkAutoSave?.();status(e.name+' applied to the current sheet.');});
 $('sfw-stamp-rename-btn').addEventListener('click',()=>{const e=selected();if(!e)return status('Choose a stamp first.',true);e.name=safeName($('sfw-stamp-rename').value);if(write()){const id=e.id;render();$('sfw-stamp-select').value=id;$('sfw-stamp-select').dispatchEvent(new Event('change'));status('Stamp renamed.');}});
 $('sfw-stamp-delete').addEventListener('click',()=>{const e=selected();if(!e)return status('Choose a saved stamp.',true);entries=entries.filter(x=>x.id!==e.id);write();render();status('Saved stamp removed from library. Current document was not changed.');});
 preview();
}
function mountAutoSave(){
 const input=$('in-stamp-file'),img=$('out-stamp');if(!input||!img)return;
 let pending='';input.addEventListener('change',()=>{pending=input.files?.[0]?.name?.replace(/\.[^.]+$/,'')||'';});
 img.addEventListener('load',()=>{
  if(pending&&current()){const n=pending;pending='';saveImage(n,current());}
 });
}
window.SFWStampLibrary=Object.freeze({render,saveImage});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{mountAutoSave();render();},{once:true});else{mountAutoSave();render();}
})();
