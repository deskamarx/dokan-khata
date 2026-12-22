(()=>{
const $=id=>document.getElementById(id),shop=()=>localStorage.getItem('dkShop')||'';
function greet(){const s=document.querySelector('.brand strong');s.textContent=shop()||'Dokan Khata';if(page!=='dashboard')return;const h=new Date().getHours();$('pageTitle').textContent=(h<12?'Good morning':h<17?'Good afternoon':'Good evening')+(shop()?', '+shop():'')}
const g=go;window.go=p=>{g(p);greet();$('more').classList.remove('show');$('mbtn').classList.toggle('active',!['dashboard','pos','sales','products'].includes(p));scrollTo(0,0)};
window.shopName=()=>{modal('Shop name',`<div class="formgrid">${field('Shown on the dashboard and receipts','shop','My Shop','text',shop())}</div>${modalButtons()}`,()=>{localStorage.setItem('dkShop',val('shop').trim().slice(0,40));closeModal();greet();toast('Saved')})};
window.startFresh=()=>{modal('Start with an empty shop?',`<p>This erases <b>all</b> products, people, sales, purchases and expenses on this device. A backup is not made automatically: use Reports → Backup first.</p><div class="formgrid">${field('Type DELETE to confirm','conf','DELETE')}</div>${modalButtons('Erase all')}`,()=>{if(val('conf').trim()!=='DELETE'){toast('Type DELETE to confirm');return}for(const k in db)if(Array.isArray(db[k]))db[k]=[];cart=[];persist();closeModal();renderAll();toast('Your shop is now empty')})};
const nav=document.querySelector('.bottomnav');
[...nav.children].forEach(b=>{if(!['dashboard','pos','sales','products'].includes(b.dataset.page))b.remove()});
nav.insertAdjacentHTML('beforeend','<button id="mbtn"><span>☰</span>More</button>');
document.body.insertAdjacentHTML('beforeend','<div id="more">'+[['purchases','Purchases · ক্রয়'],['customers','Customers · কাস্টমার'],['suppliers','Suppliers · সাপ্লায়ার'],['expenses','Expenses · খরচ'],['reports','Reports & backup · রিপোর্ট']].map(a=>`<button onclick="go('${a[0]}')">${a[1]}</button>`).join('')+'<button onclick="shopName()">Shop name · দোকানের নাম</button><button onclick="startFresh()">Erase sample data · নতুন করে শুরু</button></div>');
$('mbtn').onclick=()=>$('more').classList.toggle('show');
document.addEventListener('click',e=>{if(!e.target.closest('#more,#mbtn')||e.target.closest('#more button'))$('more').classList.remove('show')});
document.querySelector('.sidebottom').insertAdjacentHTML('afterbegin','<button class="btn light" onclick="shopName()">Shop name</button> <button class="btn light" onclick="startFresh()">Erase data</button><br><br>');
const b=window.back;window.back=()=>{if($('more').classList.contains('show')){$('more').classList.remove('show');return 1}return b()};
greet();
})();
