(()=>{
const $=id=>document.getElementById(id);
const hash=async(p,s)=>{const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(p),'PBKDF2',false,['deriveBits']);return [...new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(s),iterations:150000},k,256))].map(b=>b.toString(16).padStart(2,'0')).join('')};
const SEED=[{"u": "admin", "r": "admin", "s": "c26a56b724a5cfa175fc4a4971ceaec2", "h": "27da5128fbda4acc49882aad97d846c20848f853fd7dd259582bc79e926f0b88"}, {"u": "manager", "r": "manager", "s": "86baa5b398d936d2ae52ef6174d16720", "h": "4bc52b9619ab5e789983cbd56e1c753c5b178ff137d1952d4cc2e3173e6992a5"}, {"u": "cashier", "r": "cashier", "s": "758e4e507ec3a4d3bba755e95fa92786", "h": "2216af759af99ee2160fdd3f109aa94a8b204aff6b70cd63b0febfb16ca8d0ad"}];
const users=()=>{try{const u=JSON.parse(localStorage.getItem('dkUsers'));if(u&&u.length)return u}catch(e){}return SEED};
const store=u=>localStorage.setItem('dkUsers',JSON.stringify(u));
const me=users().find(x=>x.u===sessionStorage.getItem('dkUser'));
const out=()=>{sessionStorage.removeItem('dkUser');localStorage.removeItem('dkChat');location.reload()};
if(!me){
 document.body.classList.add('locked');
 document.body.insertAdjacentHTML('beforeend','<div id="login"><form><h2>🏪 Dokan Khata</h2><p>Sign in · লগইন</p><input id="lu" placeholder="Username" autocomplete="username" autocapitalize="none" required><input id="lp" type="password" placeholder="Password" autocomplete="current-password" required><p id="le" role="alert"></p><button class="btn">Sign in</button></form></div>');
 let fails=0;
 $('login').querySelector('form').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;const u=users().find(x=>x.u===$('lu').value.trim().toLowerCase());
  if(u&&await hash($('lp').value,u.s)===u.h){sessionStorage.setItem('dkUser',u.u);location.reload();return}
  $('le').textContent='Wrong username or password';setTimeout(()=>b.disabled=false,Math.min(++fails,10)*1000)};
 window.deny=()=>true;return;
}
const role=me.r,cashier=role==='cashier';
document.body.classList.add('role-'+role);
const blocked=role==='admin'?[]:role==='manager'?['startFresh','restore','restoreDeviceBackup']:['startFresh','restore','restoreDeviceBackup','save','editProduct','openProduct','del','openExpense','openPurchase','openSale','editPerson','addCat','settings','shopName','returnSale','voidSale','editSale','openStorage','openAudit','openBarcode'];
const no=()=>toast('Your role does not allow this · অনুমতি নেই');
for(const n of blocked)if(window[n])window[n]=no;
if(cashier){const g=go;window.go=p=>['dashboard','pos','sales','customers'].includes(p)?g(p):no()}
window.deny=t=>cashier&&/stock|স্টক|price|দাম|expense|খরচ|report|summary|রিপোর্ট|হিসাব|purchase|from|theke|থেকে|কিনলাম|kinlam|supplier|month|মাস/.test(t);
window.account=()=>modal(`${esc(me.u)} (${role})`,`<div class="formgrid">${field('New password (8+ characters)','np','','password')}</div>${role==='admin'?'<h4>Users</h4>'+users().map(x=>`<div class="frow"><span>${esc(x.u)} · ${esc(x.r)}</span>${x.u===me.u?'':`<button type="button" class="btn light" onclick="dropUser('${esc(x.u)}')">Remove</button>`}</div>`).join('')+`<div class="formgrid">${field('New username','nu','')}${field('Their password','nw','','password')}<label>Role<select id="nr"><option>cashier</option><option>manager</option><option>admin</option></select></label></div>`:''}<button type="button" class="btn light" onclick="signOut()">Sign out · লগআউট</button>${modalButtons()}`,async()=>{
 const list=users().slice(),mk=async(u,r,p)=>{const s=crypto.randomUUID();return{u,r,s,h:await hash(p,s)}};
 const np=val('np'),nu=role==='admin'?val('nu').trim().toLowerCase():'';
 if(np&&np.length<8||nu&&val('nw').length<8)return toast('Password needs 8+ characters');
 if(nu&&(!/^[a-z0-9_.-]{3,20}$/.test(nu)||list.some(x=>x.u===nu)))return toast('Username: 3–20 letters or numbers, not already used');
 if(np)list[list.findIndex(x=>x.u===me.u)]=await mk(me.u,role,np);
 if(nu)list.push(await mk(nu,val('nr'),val('nw')));
 store(list);closeModal();toast('Saved')});
window.dropUser=u=>{store(users().filter(x=>x.u!==u));account()};
window.signOut=out;
const btn='<button type="button" onclick="account()">👤 Account · অ্যাকাউন্ট</button>';
$('more').insertAdjacentHTML('afterbegin',btn);
document.querySelector('.sidebottom').insertAdjacentHTML('afterbegin',btn.replace('<button','<button class="btn light"'));
})();
