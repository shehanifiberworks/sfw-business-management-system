/* Step 59 — desktop-only A4 screen zoom; no saved data or print CSS changes. */
(()=>{
  'use strict';
  const KEY='sfw_desktop_a4_zoom_v59';
  const clamp=n=>Math.max(50,Math.min(100,Math.round(Number(n||80)/5)*5));
  const isWebRelease=document.documentElement.classList.contains('sfw-web-release');
  const desktop=document.documentElement.classList.contains('sfw-electron')||isWebRelease;
  // EXE 2.0.1 parity: start desktop preview at 95%; user may adjust with existing zoom bar.
  let amount=desktop?95:80;
  if(!desktop){try{const n=Number(localStorage.getItem(KEY));if(Number.isFinite(n)&&n>=50&&n<=100)amount=clamp(n);}catch(_){}}
  const panel=document.getElementById('sfw-step59-zoom');
  const slider=document.getElementById('sfw-step59-range');
  const output=document.getElementById('sfw-step59-percent');
  if(!panel||!slider||!output)return;
  function apply(next){
    amount=clamp(next);
    slider.value=String(amount);output.value=amount+'%';output.textContent=amount+'%';
    try{localStorage.setItem(KEY,String(amount));}catch(_){}
    if(matchMedia('(min-width:901px)').matches)window.SFWWorkspace37?.resize?.();
  }
  slider.addEventListener('input',()=>apply(slider.value));
  document.getElementById('sfw-step59-plus')?.addEventListener('click',()=>apply(amount+5));
  document.getElementById('sfw-step59-minus')?.addEventListener('click',()=>apply(amount-5));
  window.SFWPreviewZoom59=Object.freeze({get:()=>amount,set:apply});
  apply(amount);
  window.addEventListener('resize',()=>window.SFWWorkspace37?.resize?.(),{passive:true});
})();
