/* SFW Step 38 — client-side access gate and optional Firebase Email/Password sign in.
 * IMPORTANT: This gate is not an authorization boundary for a public static site.
 * Protect Apps Script/Drive data server-side and do not publish private records.
 */
(()=>{
'use strict';
const STORE='sfw_local_pin_pbkdf2_v38';
const KEY='sfw_firebase_api_key_v38';
// Firebase Web API keys are public project identifiers, not authentication secrets.
// This default is intentionally shipped so Email/Password sign-in works across devices.
// NEVER put Firebase user passwords or Google Apps Script access keys here.
const DEFAULT_FIREBASE_WEB_API_KEY='AIzaSyCAlmH-I_MqqEVtX05E74e10rpjZJruGIo';
const validWebApiKey=value=>/^[A-Za-z0-9_-]{20,}$/.test(value) && !/^https?:/i.test(value);
function firebaseWebApiKey(){
 const stored=(localStorage.getItem(KEY)||'').trim();
 return validWebApiKey(stored)?stored:DEFAULT_FIREBASE_WEB_API_KEY;
}
const SESSION='sfw_session_v38';
const SYNC_AUTH='sfw_live_sync_firebase_tokens_v62';
function persistFirebaseTokens(v){if(!v||!v.idToken||!v.refreshToken)return;sessionStorage.setItem(SYNC_AUTH,JSON.stringify({idToken:v.idToken,refreshToken:v.refreshToken,expiresAt:Date.now()+Math.max(120,Number(v.expiresIn||3600)-60)*1000,email:v.email||'',localId:v.localId||''}));}
async function getFreshIdToken(){
 if(!loggedIn||mode!=='email')throw Error('Sign in with Email & Password to use Google Sheets Live Sync.');
 let t=getJSONFromSession(SYNC_AUTH);if(!t?.refreshToken)throw Error('Email token unavailable. Log out, then sign in with Email & Password.');
 if(t.idToken&&t.expiresAt>Date.now()+60000)return t.idToken;
 const api=firebaseWebApiKey();const resp=await fetch('https://securetoken.googleapis.com/v1/token?key='+encodeURIComponent(api),{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'refresh_token',refresh_token:t.refreshToken}).toString()});
 const data=await resp.json();if(!resp.ok||!data.id_token)throw Error('Email login expired. Please sign in again.');
 t={...t,idToken:data.id_token,refreshToken:data.refresh_token||t.refreshToken,expiresAt:Date.now()+Math.max(120,Number(data.expires_in||3600)-60)*1000};sessionStorage.setItem(SYNC_AUTH,JSON.stringify(t));return t.idToken;
}
function getJSONFromSession(k){try{return JSON.parse(sessionStorage.getItem(k)||'null')}catch{return null}}
const MAX_AGE=8*60*60*1000;
const BLOCK='sfw_pin_attempts_v38';
const DEFAULT='123456'; // First-run convenience only. Change immediately.
// One-time PIN reset for the SFW 2.0 folder-organized release.
// Remove only previous local password verifiers and lock state; NEVER clear
// saved quotations, worker payments, cloud settings, or other user data.
const PIN_RESET_MARKER='sfw_offline_pin_reset_to_123456_v1';
function resetPreviousOfflinePINOnce(){
 try{
  if(localStorage.getItem(PIN_RESET_MARKER)==='done')return;
  localStorage.removeItem(STORE);
  localStorage.removeItem(BLOCK);
  localStorage.removeItem('sfw_worker_prod_pin_not_used');
  localStorage.removeItem('sfw_worker_demo_attempts_v5');
  sessionStorage.removeItem(SESSION);
  sessionStorage.removeItem(SYNC_AUTH);
  localStorage.setItem(PIN_RESET_MARKER,'done');
 }catch(error){console.warn('Offline PIN reset not available on this device:',error)}
}
resetPreviousOfflinePINOnce();
let loggedIn=false;
let mode='offline';
let unlockUi=null;
const $=id=>document.getElementById(id);
function getJSON(key){try{return JSON.parse(localStorage.getItem(key)||'null');}catch(e){return null;}}
function setMessage(text,isError=false){const el=$('sfw-auth-message');if(el){el.textContent=text;el.classList.toggle('sfw-error',isError);}}
function bufferHex(buffer){return Array.from(new Uint8Array(buffer)).map(x=>x.toString(16).padStart(2,'0')).join('');}
async function hashed(pin,salt){
 if(!window.crypto?.subtle)throw new Error('Secure browser context required. Open using HTTPS (or localhost).');
 const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);
 const key=await crypto.subtle.deriveBits({name:'PBKDF2',salt:Uint8Array.from(salt.match(/../g).map(x=>parseInt(x,16))),iterations:180000,hash:'SHA-256'},material,256);
 return bufferHex(key);
}
function cooldown(){const s=getJSON(BLOCK);if(s?.until>Date.now())return Math.ceil((s.until-Date.now())/1000);return 0;}
function fail(){const x=getJSON(BLOCK)||{count:0};const n=(x.count||0)+1;const until=n>=5?Date.now()+60000:0;localStorage.setItem(BLOCK,JSON.stringify({count:until?0:n,until}));}
function clearFail(){localStorage.removeItem(BLOCK);}
async function check(pin){
 if(cooldown())throw new Error(`Too many attempts. Try again in ${cooldown()} seconds.`);
 if(!/^\d{6,}$/.test(pin)){fail();return false;}
 let row=getJSON(STORE);
 if(!row){
  if(pin!==DEFAULT){fail();return false;}
  const random=new Uint8Array(16);crypto.getRandomValues(random);const salt=bufferHex(random);
  row={salt,hash:await hashed(pin,salt),iterations:180000,version:1};
  localStorage.setItem(STORE,JSON.stringify(row));
 }
 const got=await hashed(pin,row.salt);const ok=got===row.hash;
 if(!ok)fail();else clearFail();
 return ok;
}
function sessionOK(){try{const s=JSON.parse(sessionStorage.getItem(SESSION)||'null');return !!(s&&s.expires>Date.now()&&['offline','email'].includes(s.mode));}catch(e){return false;}}
function lock(){window.SFWWorkerPanel61?.close?.();loggedIn=false;sessionStorage.removeItem(SESSION);sessionStorage.removeItem(SYNC_AUTH);window.dispatchEvent(new CustomEvent('sfw-auth-changed',{detail:{mode:'locked'}}));document.documentElement.classList.remove('sfw-login-pending');document.body.classList.add('sfw-locked');$('sfw-auth-root')?.removeAttribute('hidden');if($('sfw-auth-pin'))$('sfw-auth-pin').value='';setMessage('Enter your offline password to unlock this device.');}
function unlock(method){loggedIn=true;mode=method;sessionStorage.setItem(SESSION,JSON.stringify({mode:method,expires:Date.now()+MAX_AGE}));document.body.classList.remove('sfw-locked');$('sfw-auth-root').hidden=true;document.documentElement.classList.remove('sfw-login-pending');window.dispatchEvent(new CustomEvent('sfw-auth-changed',{detail:{mode:method}}));}
async function emailLogin(email,password){
 const api=firebaseWebApiKey();
 if(!api)throw new Error('Email login is not configured. Sign in offline, then set the Firebase Web API Key in Settings → Security.');
 if(/^https?:\/\//i.test(api)||api.includes('script.google.com'))throw new Error('Firebase API Key is incorrect: an Apps Script URL was entered. Open Firebase Console → Project settings → Web app config → apiKey.');
 if(!navigator.onLine)throw new Error('Internet is required for email login. Use the offline password instead.');
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
 try{
  const resp=await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(api)}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true}),signal:controller.signal});
  const data=await resp.json();
  if(!resp.ok||!data.idToken)throw new Error('Email or password is incorrect, or the Firebase account/provider is not configured.');
  return data;
 }finally{clearTimeout(timer);}
}
function makeUI(){
 const root=document.createElement('div');root.id='sfw-auth-root';root.className='sfw-auth-root no-print';root.innerHTML=`
 <section class="sfw-auth-panel" role="dialog" aria-modal="true" aria-labelledby="sfw-auth-title">
 <div class="sfw-auth-brand"><span>SFW</span><div><strong id="sfw-auth-title">Quotation and Invoice System</strong><small>Shehani Fiber Works · Private workspace</small></div></div>
 <h2>Sign in to continue</h2><p class="sfw-auth-helper">Offline access uses this device's password. Email login requires Firebase setup and an internet connection.</p>
 <div class="sfw-auth-tabs"><button type="button" id="sfw-auth-offline-tab" aria-pressed="true">Offline Password</button><button type="button" id="sfw-auth-email-tab" aria-pressed="false">Email &amp; Password</button></div>
 <form id="sfw-auth-offline-form"><label for="sfw-auth-pin">Offline password</label><input id="sfw-auth-pin" type="password" minlength="6" inputmode="numeric" autocomplete="current-password" required placeholder="6-digit or longer password"><button type="submit">Unlock Workspace</button></form>
 <form id="sfw-auth-email-form" hidden><label for="sfw-auth-email">Email address</label><input id="sfw-auth-email" type="email" autocomplete="username" required placeholder="name@example.com"><label for="sfw-auth-email-pass">Email account password</label><input id="sfw-auth-email-pass" type="password" autocomplete="current-password" required><button type="submit">Sign In Online</button></form>
 <p id="sfw-auth-message" class="sfw-auth-message" role="status"></p><p id="sfw-auth-hint" class="sfw-auth-hint">First use on this device: offline password <strong>123456</strong>. Change it in Settings immediately. This is a local convenience lock, not encryption or server-side security.</p>
 </section>`;
 document.body.append(root);
 const select=(isEmail)=>{mode=isEmail?'email':'offline';$('sfw-auth-offline-form').hidden=isEmail;$('sfw-auth-email-form').hidden=!isEmail;$('sfw-auth-offline-tab').setAttribute('aria-pressed',String(!isEmail));$('sfw-auth-email-tab').setAttribute('aria-pressed',String(isEmail));setMessage(isEmail?'Email login needs an account created in Firebase Authentication.':'Enter your offline password to unlock this device.');};
 $('sfw-auth-offline-tab').addEventListener('click',()=>select(false));$('sfw-auth-email-tab').addEventListener('click',()=>select(true));
 $('sfw-auth-offline-form').addEventListener('submit',async ev=>{ev.preventDefault();const button=ev.target.querySelector('button[type=submit]');button.disabled=true;try{if(await check($('sfw-auth-pin').value))unlock('offline');else setMessage('Incorrect password.',true);}catch(e){setMessage(e.message,true);}finally{button.disabled=false;}});
 $('sfw-auth-email-form').addEventListener('submit',async ev=>{ev.preventDefault();const button=ev.target.querySelector('button[type=submit]');button.disabled=true;try{const result=await emailLogin($('sfw-auth-email').value.trim(),$('sfw-auth-email-pass').value);persistFirebaseTokens(result);unlock('email');}catch(e){setMessage(e.message,true);}finally{button.disabled=false;}});
}
async function changePIN(){const old=$('sfw-pin-old').value, fresh=$('sfw-pin-new').value,confirm=$('sfw-pin-confirm').value;const status=$('sfw-pin-status');
 try{if(!await check(old))throw new Error('Current password is incorrect.');if(!/^\d{6,12}$/.test(fresh))throw new Error('New password must contain 6–12 digits.');if(fresh===DEFAULT)throw new Error('Choose a password different from the default.');if(fresh!==confirm)throw new Error('The confirmation password does not match.');
 const bytes=new Uint8Array(16);crypto.getRandomValues(bytes);const salt=bufferHex(bytes);const row={salt,hash:await hashed(fresh,salt),iterations:180000,version:1};localStorage.setItem(STORE,JSON.stringify(row));$('sfw-pin-old').value='';$('sfw-pin-new').value='';$('sfw-pin-confirm').value='';status.textContent='Password changed on this device.';status.classList.remove('sfw-error');
 }catch(e){status.textContent=e.message;status.classList.add('sfw-error');}}
function saveEmailKey(){
 const val=($('sfw-firebase-key')?.value||'').trim();
 const status=$('sfw-email-key-status');
 if(val && (/^https?:\/\//i.test(val)||val.includes('script.google.com'))){
   status.textContent='This is a URL, not a Firebase API key. Use Firebase Console → Project Settings → General → Your apps → Web app configuration → apiKey (normally starts with AIza).';
   status.classList.add('sfw-error');return;
 }
 if(val && (val.length<20 || !/^[A-Za-z0-9_-]+$/.test(val))){
   status.textContent='Invalid API key format. Use the Firebase Web API Key, not an email password or Apps Script URL.';
   status.classList.add('sfw-error');return;
 }
 if(val)localStorage.setItem(KEY,val);else localStorage.removeItem(KEY);
 status.classList.remove('sfw-error');
 status.textContent=val?'Firebase API Key saved on this device.':'Using the preconfigured Firebase project API key for Email/Password sign-in.';
}
function renderSecuritySettings(){const el=$('sfw-security-settings');if(!el)return;el.innerHTML=`<p>Offline password is stored only as a salted PBKDF2 hash in this browser. Your files are not encrypted.</p>
 <div class="sfw-security-grid"><label>Current offline password <input type="password" id="sfw-pin-old" autocomplete="off"></label><label>New password (6–12 digits) <input type="password" id="sfw-pin-new" autocomplete="new-password" inputmode="numeric"></label><label>Confirm new password <input type="password" id="sfw-pin-confirm" autocomplete="new-password" inputmode="numeric"></label></div>
 <button type="button" class="sfw-extra-action" id="sfw-change-password">Change Offline Password</button><p id="sfw-pin-status" role="status"></p>
 <hr><label>Firebase Web API Key (optional Email + Password Login)<input type="text" id="sfw-firebase-key" autocomplete="off" placeholder="Enter your Firebase project Web API Key"></label>
 <p><strong>Already configured:</strong> the SFW Firebase Web API Key is included with this app. You do not need to enter it on each device. You can replace it here if the Firebase project changes.</p><p>Use the <strong>apiKey</strong> from Firebase Console → Project settings → General → Your apps → Web configuration (usually starts with AIza). <strong>Do NOT paste a script.google.com URL</strong> or Google Sheets access key here. Enable Email/Password in Firebase Authentication → Sign-in method, then create a user in Authentication → Users. The Firebase user password is separate from your email inbox password. The API key is a public project identifier, not a cloud access secret.</p>
 <button type="button" class="sfw-extra-action" id="sfw-save-firebase-key">Save Email Login Configuration</button><p id="sfw-email-key-status" role="status"></p>
 <hr><button type="button" class="sfw-extra-action" id="sfw-lock-workspace">Lock / Logout</button><p>Warning: a static-site login cannot prevent someone from reading published JavaScript or locally stored documents. Restrict your Apps Script backend separately.</p>`;
 $('sfw-firebase-key').value=firebaseWebApiKey();
 $('sfw-change-password').addEventListener('click',changePIN);$('sfw-save-firebase-key').addEventListener('click',saveEmailKey);$('sfw-lock-workspace').addEventListener('click',()=>{document.getElementById('settings-modal').style.display='none';lock();});
}
function verifyForSavedDocument(){return new Promise(resolve=>{
 if(!loggedIn){resolve(false);return;}
 const root=document.createElement('div');root.id='sfw-saved-auth';root.className='sfw-saved-auth no-print';
 root.innerHTML=`<form class="sfw-saved-auth-panel" role="dialog" aria-modal="true"><h2>Authorize Saved Document Changes</h2><p>This document was previously saved. Confirm your offline password before overwriting it.</p><label>Offline password <input type="password" id="sfw-recheck-pin" inputmode="numeric" autocomplete="off" required></label><p id="sfw-recheck-message" role="status"></p><div><button type="button" id="sfw-recheck-cancel">Cancel</button><button type="submit">Authorize Save</button></div></form>`;
 document.body.append(root);const done=v=>{root.remove();resolve(v);};
 root.querySelector('#sfw-recheck-cancel').addEventListener('click',()=>done(false));
 root.querySelector('form').addEventListener('submit',async e=>{e.preventDefault();const b=root.querySelector('button[type=submit]');b.disabled=true;try{if(await check(root.querySelector('#sfw-recheck-pin').value)){done(true);return;}root.querySelector('#sfw-recheck-message').textContent='Incorrect offline password.';}catch(err){root.querySelector('#sfw-recheck-message').textContent=err.message;}finally{b.disabled=false;}});
 root.querySelector('input').focus();
});}
function authorizeNumberChange(previous,suggested){return new Promise(resolve=>{
 if(!loggedIn){resolve(null);return;}
 const root=document.createElement('div');root.id='sfw-number-auth';root.className='sfw-saved-auth no-print';
 const panel=document.createElement('form');panel.className='sfw-saved-auth-panel';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');
 panel.innerHTML=`<h2>Change Quotation / Invoice Number</h2><p>Previous: <b id="sfw-number-old"></b><br>Recommended next: <b id="sfw-number-suggested"></b></p><label>New number <input id="sfw-number-new" type="text" maxlength="40" autocomplete="off" required></label><label>Offline password <input id="sfw-number-pin" type="password" inputmode="numeric" autocomplete="off" required></label><p id="sfw-number-error" role="status"></p><div><button type="button" id="sfw-number-cancel">Cancel</button><button type="submit">Authorize Number Change</button></div>`;
 root.append(panel);document.body.append(root);
 panel.querySelector('#sfw-number-old').textContent=String(previous||'—');
 panel.querySelector('#sfw-number-suggested').textContent=String(suggested||'—');
 const input=panel.querySelector('#sfw-number-new');input.value=String(previous||suggested||'');
 let finished=false;
 const done=v=>{if(finished)return;finished=true;root.remove();resolve(v);};
 panel.querySelector('#sfw-number-cancel').addEventListener('click',()=>done(null));
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();done(null);}});
 panel.addEventListener('submit',async e=>{
   e.preventDefault();const button=panel.querySelector('button[type=submit]');button.disabled=true;
   try{
     const value=input.value.trim();
     if(!value || value.length>40)throw Error('Enter a document number (up to 40 characters).');
     if(!await check(panel.querySelector('#sfw-number-pin').value))throw Error('Incorrect offline password.');
     done(value);
   }catch(error){panel.querySelector('#sfw-number-error').textContent=error.message;button.disabled=false;}
 });
 input.focus();input.select();
});}
// Step 59: every quotation/invoice deletion requires a fresh offline password.
// Client-side gate only; cloud/server authorization is separate.
function authorizeDelete(documentDescription='') {return new Promise(resolve=>{
  if(!loggedIn){resolve(false);return;}
  const root=document.createElement('div');root.id='sfw-delete-auth';root.className='sfw-saved-auth no-print';
  const panel=document.createElement('form');panel.className='sfw-saved-auth-panel';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');
  panel.innerHTML=`<h2>Authorize Document Deletion</h2><p id="sfw-delete-description"></p><p class="sfw-delete-caution">This cannot be undone without a backup. Enter your offline password to continue.</p><label>Offline password <input type="password" id="sfw-delete-pin" inputmode="numeric" autocomplete="off" required></label><p id="sfw-delete-error" role="status"></p><div><button type="button" id="sfw-delete-cancel">Cancel</button><button type="submit" class="sfw-delete-submit">Delete after verification</button></div>`;
  root.append(panel);document.body.append(root);
  panel.querySelector('#sfw-delete-description').textContent=String(documentDescription).slice(0,600);
  const prev=document.activeElement;let finished=false;
  const done=v=>{if(finished)return;finished=true;root.remove();prev?.focus?.({preventScroll:true});resolve(v);};
  panel.querySelector('#sfw-delete-cancel').addEventListener('click',()=>done(false));
  panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();done(false);}});
  panel.addEventListener('submit',async e=>{e.preventDefault();const button=panel.querySelector('button[type=submit]');button.disabled=true;
    try{if(await check(panel.querySelector('#sfw-delete-pin').value)){done(true);return;}
        panel.querySelector('#sfw-delete-error').textContent='Incorrect offline password. No records were deleted.';
    }catch(error){panel.querySelector('#sfw-delete-error').textContent=error.message;}
    finally{if(!finished)button.disabled=false;}
  });
  panel.querySelector('input').focus();
});}

const api=Object.freeze({isLoggedIn:()=>loggedIn,verifyForSavedDocument,authorizeNumberChange,authorizeDelete,lock,renderSecuritySettings,checkPIN:check,getFreshIdToken,loginMode:()=>loggedIn?mode:null});window.SFWAuth=api;
window.dispatchEvent(new Event('sfw-auth-ready'));
function init(){makeUI();if(getJSON(STORE)){$('sfw-auth-hint')?.remove();}if(sessionOK()){try{const s=JSON.parse(sessionStorage.getItem(SESSION));unlock(s.mode);}catch(e){lock();}}else lock();}
if(document.documentElement.classList.contains('sfw-electron')){
 // Electron: security UI should appear as soon as <body> exists, before the
 // heavy document/editor startup completes. Preserve all PIN/session checks.
 let started=false;
 const early=()=>{if(started||!document.body)return;started=true;observer?.disconnect();init();};
 let observer=null;
 if(document.body)early();
 else {observer=new MutationObserver(early);observer.observe(document.documentElement,{childList:true});early();}
}else if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
