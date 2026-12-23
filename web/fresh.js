(()=>{
const $=id=>document.getElementById(id),get=k=>localStorage.getItem(k)||'',en=()=>get('dkUi')==='en',L=(b,e)=>en()?e:b;
const list=k=>db[k]=db[k]||[];
const url=u=>window.Android?location.href=u:window.open(u,'_blank','noopener');
window.wa=(phone,text)=>{let n=String(phone||'').replace(/\D/g,'');if(n.startsWith('0'))n='88'+n;url('https://wa.me/'+n+'?text='+encodeURIComponent(text))};
const sign=()=>'\n— '+(get('dkShop')||'Dokan Khata')+(get('dkbKash')?'\nbKash: '+get('dkbKash'):'')+(get('dkNagad')?'\nNagad: '+get('dkNagad'):'');
window.remind=id=>{const c=db.customers.find(x=>x.id===id);wa(c.phone,`প্রিয় ${c.name}, আপনার বাকি ${money(c.due)}। অনুগ্রহ করে পরিশোধ করুন।`+sign())};
window.invoice=id=>{const s=db.sales.find(x=>x.id===id),c=db.customers.find(x=>x.name===s.party);wa(c&&c.phone,`Invoice ${s.date}\n${s.party}\n`+(s.items||[]).map(i=>`${i.name} × ${i.qty} = ${money(i.price*i.qty)}`).join('\n')+`\nTotal ${money(s.total)} · Paid ${money(s.paid)} · Due ${money(s.due)}`+sign())};
const info=(title,html)=>modal(title,html+modalButtons('OK'),closeModal);
window.dueList=()=>info(L('বাকির তালিকা','Due list'),db.customers.filter(c=>c.due>0).map(c=>`<div class="frow"><span>${esc(c.name)}<br><b>${money(c.due)}</b></span><button class="btn green" type="button" onclick="remind(${c.id})">WhatsApp</button></div>`).join('')||'<p>—</p>');
window.parcels=()=>{info('Steadfast '+L('পার্সেল','parcels'),list('parcels').map((p,i)=>`<div class="frow"><span>${esc(p.name)}<br>${esc(p.code)}</span><button class="btn light" type="button" onclick="deliver(${i})">${p.done?'✅ Delivered':'Active'}</button></div>`).join('')+`<div class="frow"><input id="pn" placeholder="${L('কাস্টমার','Customer')}"><input id="pc" placeholder="Tracking code"></div><button class="btn" type="button" onclick="addParcel()">${L('যোগ করুন','Add')}</button> <button class="btn light" type="button" onclick="openSite()">steadfast.com.bd</button>`)};
window.openSite=()=>url('https://steadfast.com.bd');
window.addParcel=()=>{const name=$('pn').value.trim(),code=$('pc').value.trim();if(!name||!code)return toast('Enter customer and code');list('parcels').unshift({name,code});persist();parcels();renderAll()};
window.deliver=i=>{db.parcels[i].done=!db.parcels[i].done;persist();parcels();renderAll()};
window.settings=()=>modal(L('সেটিংস','Settings'),`<div class="formgrid">${field('Shop name','sn','','text',get('dkShop'))}${field('bKash number','bk','01XXXXXXXXX','text',get('dkbKash'))}${field('Nagad number','ng','01XXXXXXXXX','text',get('dkNagad'))}</div>${modalButtons()}`,()=>{for(const[k,i]of[['dkShop','sn'],['dkbKash','bk'],['dkNagad','ng']])localStorage.setItem(k,val(i).trim());closeModal();renderAll()});
const CAT=[['img/transtec/ts-bulb-bright-1.webp','LED Bright Bulb','TS-BULB-BRIGHT',160],['img/transtec/ts-bulb-backup-1.webp','LED Backup Bulb','TS-BULB-BACKUP',650],['img/transtec/ts-pearl-5pin-1.webp','Pearl 5-Pin Socket','TS-PEARL-5PIN',335],['img/transtec/ts-panel-conceal-1.webp','LED Panel Light Conceal','TS-PANEL-CONCEAL',420]];
window.addCat=i=>{const[img,name,sku,price]=CAT[i];const p=db.products.find(x=>String(x.sku||'').toLowerCase()===sku.toLowerCase());if(p)viewProduct(p.id);else toast(L('পণ্যটি ক্যাটালগে নেই','Product not in your catalogue'))};
window.ask=q=>{$('apanel').classList.add('show');if(q)ask_(q)};
const home=document.createElement('div');home.id='home';$('dashboard').prepend(home);
function render(){
 const t=today(),S=db.sales.filter(s=>s.date===t),E=sum(db.expenses.filter(x=>x.date===t),'amount'),C=list('collections').filter(x=>x.date===t);
 const cash=m=>sum(S.filter(s=>(s.method||'Cash')===m),'got')+sum(S.filter(s=>s.got===undefined&&(s.method||'Cash')===m),'paid')+(m==='Cash'?sum(C,'amount'):0);
 const known=S.filter(s=>s.cost!==undefined),profit=sum(known,'total')-sum(known,'cost')-E,h=new Date().getHours();
 const stat=(c,i,v,l)=>`<div class="st ${c}"><i>${i}</i><b>${money(v)}</b><span>${l}</span></div>`;
 const tile=(c,p,i,a,b)=>`<button class="tile ${c}" onclick="go('${p}')"><i>${i}</i><b>${a}</b><span>${b}</span></button>`;
 const head=(a,b,f)=>`<div class="fhead"><h3>${a}</h3>${b?`<button onclick="${f}">${b} ›</button>`:''}</div>`;
 home.innerHTML=`<div class="fhead"><h3>🏪 ${esc(get('dkShop')||'Dokan Khata')}</h3><span><button class="chip theme-toggle" type="button" onclick="toggleTheme()" aria-label="Toggle dark mode">${window.themeIcon?themeIcon():'🌙'}</button><button class="chip" id="flang">${en()?'বাং':'EN'}</button><button class="chip" onclick="dueList()" aria-label="WhatsApp">💬</button><button class="chip" onclick="settings()" aria-label="Settings">⚙️</button><button class="chip" onclick="ask('low stock')" aria-label="Stock alerts">🔔</button></span></div>
<div class="hero"><small>Dokan Khata — Smart Business Manager</small><h2>${h<12?L('শুভ সকাল!','Good morning!'):h<17?L('শুভ অপরাহ্ন!','Good afternoon!'):L('শুভ সন্ধ্যা!','Good evening!')}<br>${L('আসুন ব্যবসাটা আরও বড় করি!','Let’s grow the business!')}</h2><button onclick="go('pos')">${L('বিল বানান','Make a bill')} →</button> <button class="ghost" onclick="go('reports')">${L('রিপোর্ট','Reports')}</button></div>
<div class="glass">${head(L('আজকের হিসাব','Today'),L('বিস্তারিত দেখুন','Details'),"go('reports')")}<div class="g2">${stat('a','🛒',sum(S,'total'),L('বিক্রি','Sales'))}${stat('b','🚚',sum(db.purchases.filter(x=>x.date===t),'total'),L('কেনাকাটা','Purchases'))}${stat('c','📊',profit,L('আনুমানিক লাভ','Est. profit'))}${stat('d','👛',sum(C,'amount'),L('বাকি আদায়','Due collected'))}</div></div>
<form class="glass" id="fsearch"><input placeholder="${L('পণ্য, কাস্টমার, বিল খুঁজুন...','Search product, customer...')}" aria-label="Search"></form>
<div class="glass cash">${L('আজকের ক্যাশ','Cash today')}: <b>Cash ${money(cash('Cash'))}</b><b>bKash ${money(cash('bKash'))}</b><b>Nagad ${money(cash('Nagad'))}</b><b>${L('খরচ','Expense')} −${money(E)}</b></div>
${head(L('প্রধান মডিউল','Modules'))}<div class="g3">${tile('t1','pos','🛒','POS',L('বিল কাউন্টার','Counter'))}${tile('t2','products','📦',L('পণ্য','Products'),L('ইনভেন্টরি','Inventory'))}${tile('t3','customers','👥',L('কাস্টমার','Customers'),L('বাকির খাতা','Dues'))}${tile('t4','suppliers','🚚',L('সাপ্লায়ার','Suppliers'),L('দেনা','Payables'))}${tile('t5','reports','📊',L('রিপোর্ট','Reports'),L('হিসাব-নিকাশ','Accounts'))}${tile('t6','expenses','👛',L('খরচ','Expenses'),L('খরচাপাতি','Spending'))}</div>
<button class="hero ai" onclick="ask()"><b>🤖 AI Assistant · এআই সহকারী</b><br>“আজকের বিক্রি কত?” · “খরচ যোগ করো ৫০০ টাকা” 🎙</button>
${head('⚡ Transtec Electrical · '+db.products.length+' '+L('পণ্য','products'),L('পুরো ক্যাটালগ','Catalogue'),"go('products')")}<div class="g2">${CAT.map((c,i)=>`<button class="glass item" onclick="addCat(${i})"><img src="img/${c[0]}.webp" alt=""><span>${c[1]}</span><b>${c[3]?money(c[3]):L('দাম দিন','Set price')}</b></button>`).join('')}</div>
<div class="glass">${head(L('পেমেন্ট ও ডেলিভারি','Payments & delivery'),L('সেট করুন','Set up'),'settings()')}<p>bKash <b>${esc(get('dkbKash')||'—')}</b><br>Nagad <b>${esc(get('dkNagad')||'—')}</b></p><button class="btn green" onclick="dueList()">WhatsApp reminder</button> <button class="btn light" onclick="parcels()">Steadfast · ${list('parcels').filter(p=>!p.done).length} active</button></div>
<div class="g2">${stat('a','📥',sum(db.customers,'due'),L('আপনি পাবেন','Customers owe you'))}${stat('d','📤',sum(db.suppliers,'due'),L('আপনি দেবেন','You owe suppliers'))}</div>
<div class="glass">${head(L('দ্রুত অ্যাক্সেস','Quick access'))}<button class="chip" onclick="go('sales')">🧾 Sales bills</button><button class="chip" onclick="ask('low stock')">📉 Stock alert</button><button class="chip" onclick="dueList()">📒 Due list</button></div>
<div class="glass">${head(L('সাম্প্রতিক বিক্রি','Recent sales'),L('সব দেখুন','All'),"go('sales')")}${db.sales.slice(0,4).map(s=>`<div class="frow"><span>${esc(s.party)}<br><small>${esc(s.date)} · ${s.due>0?'Due':'Paid'}</small></span><b>${money(s.total)}</b><button class="chip" onclick="invoice(${s.id})">💬</button></div>`).join('')}</div>`;
 $('flang').onclick=()=>{localStorage.setItem('dkUi',en()?'bn':'en');render()};
 $('fsearch').onsubmit=e=>{e.preventDefault();const q=e.target[0].value.trim();if(q)ask(q)};
}
document.querySelector('.billtotals').insertAdjacentHTML('beforebegin','<label class="paym">Payment method · পেমেন্ট<select id="paym"><option>Cash</option><option>bKash</option><option>Nagad</option></select></label>');
const done=completePOS;window.completePOS=()=>{const ids=new Set(db.sales.map(s=>s.id)),method=$('paym').value,cost=cart.reduce((n,l)=>n+(+db.products.find(p=>p.id===l.id)?.cost||0)*l.qty,0);done();const s=db.sales.find(x=>!ids.has(x.id));if(s){Object.assign(s,{method,cost,got:s.paid});persist();$('paym').value='Cash';renderAll()}};
const all=renderAll;window.renderAll=()=>{all();render()};
const nav=document.querySelector('.bottomnav');['dashboard','sales','pos','products'].forEach(p=>nav.append(nav.querySelector(`[data-page="${p}"]`)));nav.append($('mbtn'));
const g=go;window.go=p=>{g(p);document.body.classList.toggle('home',p==='dashboard');if(p==='dashboard')render()};
document.body.classList.toggle('home',page==='dashboard');render();
})();
