/* SFW Step 46 PWA bootstrap; static cache only, no client records or cloud responses. */
(()=>{'use strict';let installEvent;
  if(!('serviceWorker' in navigator)||!window.isSecureContext)return;
  navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(e=>console.warn('Offline shell unavailable:',e));
  const button=document.getElementById('sfw-install-pwa');
  window.addEventListener('beforeinstallprompt',e=>{
    e.preventDefault();installEvent=e;if(button)button.hidden=false;
  });
  window.addEventListener('appinstalled',()=>{installEvent=null;if(button)button.hidden=true;});
  if(button)button.addEventListener('click',async()=>{
    if(!installEvent){button.hidden=true;return;}
    const prompt=installEvent;installEvent=null;button.hidden=true;
    try{await prompt.prompt();await prompt.userChoice;}catch(e){console.warn(e);}
  });
})();
