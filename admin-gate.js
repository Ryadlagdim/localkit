// Admin gate: PBKDF2-hashed password in localStorage, first-run setup, lockout, tab session.
// Static-site layer only; server-side auth arrives with the Cloudflare backend (BACKEND.md).
(async()=>{
const $=s=>document.querySelector(s);
const enc=new TextEncoder();
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function pbkdf(pw,salt){const k=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);
 const b=await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:120000,hash:'SHA-256'},k,256);return b64(b)}
const store=()=>JSON.parse(localStorage.getItem('lk_admin')||'null');
const lock=()=>JSON.parse(localStorage.getItem('lk_admin_lock')||'{"fails":0,"until":0}');
const setLock=l=>localStorage.setItem('lk_admin_lock',JSON.stringify(l));
function showApp(){$('#gate').style.display='none';$('#app').style.display='';sessionStorage.setItem('lk_admin_ok','1')}
if(sessionStorage.getItem('lk_admin_ok')){showApp()}
else{
 const st=store();
 if(!st){ // first run: create the password
  $('#gatesub').textContent='First visit: create the admin password. Only its salted hash is stored.';
  $('#setupfields').style.display='';$('#gbtn').textContent='Create password';
 } else $('#gpw').style.display='';
 $('#gbtn').onclick=async()=>{
  const l=lock();if(Date.now()<l.until){$('#gerr').textContent='Too many tries - wait '+Math.ceil((l.until-Date.now())/60000)+' min.';return}
  if(!store()){
   const a=$('#gpw1').value,b=$('#gpw2').value;
   if(a.length<8){$('#gerr').textContent='Use at least 8 characters.';return}
   if(a!==b){$('#gerr').textContent='The two passwords do not match.';return}
   const salt=crypto.getRandomValues(new Uint8Array(16));
   localStorage.setItem('lk_admin',JSON.stringify({s:b64(salt),h:await pbkdf(a,salt)}));
   setLock({fails:0,until:0});showApp();return}
  const st2=store(),ok=await pbkdf($('#gpw').value,unb64(st2.s))===st2.h;
  if(ok){setLock({fails:0,until:0});showApp()}
  else{l.fails++;if(l.fails>=5){l.until=Date.now()+5*60*1000;l.fails=0;$('#gerr').textContent='Locked for 5 minutes.'}else $('#gerr').textContent='Wrong password ('+(5-l.fails)+' tries left).';setLock(l)}
 };}
$('#chpw').onclick=async()=>{
 const st=store();if(!st)return;
 const ok=await pbkdf($('#curpw').value,unb64(st.s))===st.h;
 if(!ok){$('#chmsg').textContent='Current password is wrong.';return}
 const a=$('#newpw').value;
 if(a.length<8){$('#chmsg').textContent='New password needs 8+ characters.';return}
 if(a!==$('#newpw2').value){$('#chmsg').textContent='New passwords do not match.';return}
 const salt=crypto.getRandomValues(new Uint8Array(16));
 localStorage.setItem('lk_admin',JSON.stringify({s:b64(salt),h:await pbkdf(a,salt)}));
 $('#chmsg').textContent='Password changed.';$('#curpw').value=$('#newpw').value=$('#newpw2').value=''};
$('#logout').onclick=()=>{sessionStorage.removeItem('lk_admin_ok');location.reload()};
})();
