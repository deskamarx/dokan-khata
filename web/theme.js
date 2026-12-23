(()=>{
const $=id=>document.getElementById(id),get=k=>localStorage.getItem(k)||'';
const G={b:'#1677ff,#00a3ff',g:'#0da271,#34d399',o:'#ff8a1e,#ffb020',v:'#8b5cf6,#c084fc',c:'#00a8b5,#22d3ee',p:'#ff4d7e,#fb7185'};
const chip=(c,i)=>`<i class="chip" style="background:linear-gradient(145deg,${G[c]})">${i}</i>`;
const dash=$('dashboard');[...dash.children].forEach(e=>e.hidden=true);
dash.insertAdjacentHTML('afterbegin','<div id="dkhome"></div>');
function home(){const t=today(),h=new Date().getHours(),day=a=>a.filter(x=>x.date===t),s=day(db.sales),by=m=>money(sum(s.filter(x=>(x.method||'Cash')===m),'paid'));
$('dkhome').innerHTML=`<div class="hero"><div><h2>${h<12?'শুভ সকাল!':h<17?'শুভ অপরাহ্ন!':'শুভ সন্ধ্যা!'}<br><span>আসুন ব্যবসাটা আরও বড় করি!</span></h2><button onclick="go('pos')">বিল বানান</button> <button class="ghost" onclick="go('reports')">রিপোর্ট</button></div></div>
<div class="glass"><h3>আজকের হিসাব</h3><div class="tiles">${[['b','↗',sum(s,'total'),'বিক্রি','#e7f9f0'],['g','↙',sum(day(db.purchases),'total'),'কেনাকাটা','#e8f1ff'],['v','◷',sum(db.customers,'due'),'মোট বাকি','#f1eaff'],['o','◈',sum(day(db.expenses),'amount'),'খরচ','#fff2e2']].map(a=>`<div style="background:${a[4]}">${chip(a[0],a[1])}<b>${money(a[2])}</b><small>${a[3]}</small></div>`).join('')}</div></div>
<div class="glass cash"><b>আজকের জমা:</b><span>Cash ${by('Cash')}</span><span>bKash ${by('bKash')}</span><span>Nagad ${by('Nagad')}</span></div>
<h3>প্রধান মডিউল</h3><div class="mods">${[['pos','b','▣','POS','বিল কাউন্টার'],['products','g','▤','পণ্য','ইনভেন্টরি'],['customers','o','♙','কাস্টমার','বাকির খাতা'],['suppliers','v','♧','সাপ্লায়ার','দেনা'],['reports','c','▥','রিপোর্ট','হিসাব-নিকাশ'],['expenses','p','◈','খরচ','খরচাপাতি']].map(a=>`<button onclick="go('${a[0]}')">${chip(a[1],a[2])}<b>${a[3]}</b><small>${a[4]}</small></button>`).join('')}</div>
<button class="aibar" onclick="event.stopPropagation();document.getElementById('afab').click()">🎙 AI Assistant · এআই সহকারী</button>
<h3>পেমেন্ট নম্বর</h3><div class="mods two">${['bKash','Nagad'].map(m=>`<button onclick="payNo('${m}')"><b>${m}</b><small>${esc(get('dk'+m))||'নম্বর দিন'}</small></button>`).join('')}</div>
<h3>সাম্প্রতিক বিক্রি</h3><div class="glass">${db.sales.slice(0,5).map(x=>`<p><span>${esc(x.party||'Walk-in')}<small> ${esc(x.date)}</small></span><b>${money(x.total)}</b></p>`).join('')||'এখনো কোনো বিক্রি নেই'}</div>`}
window.payNo=m=>modal(m+' number',`<div class="formgrid">${field('Your merchant number','no','01XXXXXXXXX','text',esc(get('dk'+m)))}</div>${modalButtons()}`,()=>{localStorage.setItem('dk'+m,val('no').trim().slice(0,20));closeModal();home()});
window.remind=id=>{const c=db.customers.find(x=>x.id===id);let n=String(c.phone).replace(/\D/g,'');if(n.startsWith('01'))n='88'+n;if(n.length<11)return toast('Add a valid phone number first');
const pay=['bKash','Nagad'].filter(m=>get('dk'+m)).map(m=>m+': '+get('dk'+m)).join(', ');
const u='https://wa.me/'+n+'?text='+encodeURIComponent(`প্রিয় ${c.name}, ${get('dkShop')||'আমাদের দোকান'}-এ আপনার বাকি ${money(c.due)}। ${pay}`);window.Android?location.href=u:window.open(u,'_blank','noopener')};
$('posPaid').closest('.posbill').querySelector('.billtotals').insertAdjacentHTML('beforebegin','<label class="method">Payment method <select id="posMethod"><option>Cash</option><option>bKash</option><option>Nagad</option></select></label>');
const done=completePOS;window.completePOS=(...a)=>{const n=db.sales.length;done(...a);if(db.sales.length>n){db.sales[0].method=$('posMethod').value;$('posMethod').value='Cash';persist();home()}};
const r=renderAll;window.renderAll=(...a)=>{r(...a);home()};const g=go;window.go=p=>{g(p);if(p==='dashboard')home()};
document.querySelector('meta[name=theme-color]')?.setAttribute('content','#d7f5e3');
renderAll();
})();
