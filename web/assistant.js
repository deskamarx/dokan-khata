(()=>{
const $=id=>document.getElementById(id);
const BN={ক:'k',খ:'k',গ:'g',ঘ:'g',ঙ:'ng',চ:'c',ছ:'c',জ:'j',ঝ:'j',ঞ:'n',ট:'t',ঠ:'t',ড:'d',ঢ:'d',ণ:'n',ত:'t',থ:'t',দ:'d',ধ:'d',ন:'n',প:'p',ফ:'f',ব:'b',ভ:'b',ম:'m',য:'j',র:'r',ল:'l',শ:'s',ষ:'s',স:'s',হ:'h',ড়:'r',ঢ়:'r','ং':'ng','ৎ':'t'};
const WORDS={'ওয়াট':'w','ওয়াট':'w',watt:'w',watts:'w','গ্যাং':'gang','পিন':'pin','ওয়ে':'way','সুইচ':'switch','সকেট':'socket','বাল্ব':'bulb','লাইট':'light','প্যানেল':'panel','ব্যাটেন':'batten','ফ্লাডলাইট':'floodlight','হোল্ডার':'holder','রেগুলেটর':'regulator','ফ্যান':'fan','ব্রেকার':'breaker','এলইডি':'led','অসলো':'oslo','পার্ল':'pearl','পিয়ানো':'piano','কসমো':'cosmo','ব্রাইট':'bright','এক':'1','একটা':'1','দুই':'2','দুটো':'2','দুইটা':'2','তিন':'3','তিনটা':'3','চার':'4','পাঁচ':'5','পাঁচটা':'5','দশ':'10','দশটা':'10',one:'1',two:'2',three:'3',four:'4',five:'5',ten:'10'};
function norm(t){t=String(t).toLowerCase().replace(/[০-৯]/g,d=>'০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/(\d),(?=\d)/g,'$1').replace(/(\d+)\s*(টা|টি|টো)(?=\s|$)/g,'$1');
 t=t.split(/[\s,;:?!।()\/&-]+/).filter(Boolean).map(w=>WORDS[w]||w).join(' ');
 return t.replace(/(\d+) ?(w|gang|way|pin)(?![a-z])/g,'$1$2')}
const skel=w=>/\d/.test(w)?w:[...w.normalize('NFC')].map(c=>BN[c]??(/[a-z]/.test(c)?c:'')).join('').replace(/ph/g,'f').replace(/sh/g,'s').replace(/ch/g,'c').replace(/(?!^)h(?=[^aeiou]|$)/g,m=>m).replace(/[aeiouyw]/g,'').replace(/z/g,'j').replace(/v/g,'b').replace(/(.)\1/g,'$1');
function find(list,q,key){const Q=norm(q).split(' ').map(w=>w.replace(/(ের|কে|এর)$/,'')),S=Q.map(skel);
 const scored=list.map(x=>{let n=0;new Set(norm(key(x)).split(' ')).forEach(w=>{const k=skel(w);if(Q.includes(w))n+=2;else if(k.length>1&&S.includes(k))n+=1.5});return[n,x]}).filter(a=>a[0]>0).sort((a,b)=>b[0]-a[0]);
 return scored.filter(a=>a[0]===scored[0][0]).map(a=>a[1])}
const prods=q=>find(db.products,q,p=>p.name+' '+p.sku),people=(t,q)=>find(db[t],q,p=>p.name);
const nums=t=>(t.match(/(?<![\w.-])\d+(\.\d+)?(?![\w.-])/g)||[]).map(Number);
const has=(t,re)=>new RegExp(re).test(t);
let bn=false,pending=null;const L=(b,e)=>bn?b:e;
function say(h,me){const d=document.createElement('div');d.className='amsg'+(me?' me':'');d[me?'textContent':'innerHTML']=h;$('alog').append(d);d.scrollIntoView()}
function ask(text,fn){pending=fn;say(esc(text)+`<br><button class="btn green" data-yes>${L('হ্যাঁ','Yes')}</button> <button class="btn light" data-no>${L('না','No')}</button>`)}
function done(){persist();renderAll();say(L('✅ হয়ে গেছে','✅ Done'))}
function one(a,what){if(a.length===1)return a[0];say(a.length?L('কোনটি? পুরো নাম বলুন:','Which one? Say the full name:')+'<br>'+a.slice(0,6).map(x=>esc(x.name)).join('<br>'):L(what+' খুঁজে পাইনি',what+' not found'))}
const list=(a,f)=>a.length?a.slice(0,15).map(f).join('<br>'):L('কিছু নেই','Nothing found');
const pline=p=>`${esc(p.name)} — ${p.stock} · ${money(p.price)}`;
function run(raw,fromAI){
 say(raw,true);bn=/[\u0980-\u09ff]/.test(raw);const t=norm(raw),n=nums(t);
 if(pending&&has(t,'^(yes|ok|confirm|হ্যাঁ|হাঁ|জি|ঠিক আছে)$')){const f=pending;pending=null;return f()}
 if(pending&&has(t,'^(no|cancel|না|বাতিল)$')){pending=null;return say(L('বাতিল করা হলো','Cancelled'))}
 pending=null;
 if(window.deny&&deny(t))return say(L('আপনার ভূমিকায় এই কাজের অনুমতি নেই','Your role does not allow this'));
 if(window.smart&&smart(raw,{norm,find,ask,say,L}))return;
 const amt=re=>{const m=t.match(new RegExp('(?:'+re+') (?:is |of |৳ ?)?(\\d+)|(\\d+) (?:টাকা )?(?:'+re+')'));return m?+(m[1]||m[2]):null};
 if(has(t,'complete|checkout|বিল (করো|কর|শেষ)|বিক্রি (শেষ|সম্পন্ন)')){
  if(!cart.length)return say(L('কার্ট খালি','Cart is empty'));
  const disc=amt('discount|ছাড়|ডিসকাউন্ট')||0,total=Math.max(0,cart.reduce((s,l)=>s+l.price*l.qty,0)-disc),got=amt('paid|received|দিয়েছে|জমা|পেলাম'),paid=got??(has(t,'due|credit|বাকি')?0:total),c=people('customers',t),name=c.length===1?c[0].name:'';
  if(paid<total&&!name)return say(L('বাকি বিক্রির জন্য কাস্টমারের নাম বলুন','Name the customer for a due sale'));
  return ask(L('বিক্রি সম্পন্ন করব? ','Complete sale? ')+(name||'Walk-in')+' · '+money(total)+L(' · জমা ',' · paid ')+money(paid),()=>{$('posCustomer').value=name;$('posDiscount').value=disc;$('posPaid').value=paid;completePOS();say(L('✅ বিক্রি হয়েছে','✅ Sale completed'))})}
 if(has(t,'expense|খরচ')&&n.length&&!has(t,'report|summary|কত|দেখা|রিপোর্ট')){const name=raw.replace(/[\d০-৯]+|add|expense|for|taka|খরচ|টাকা|যোগ|লেখো|করো/gi,'').trim()||L('সাধারণ খরচ','General expense');
  return ask(L('খরচ যোগ করব? ','Add expense? ')+name+' · '+money(n[0]),()=>{db.expenses.unshift({name,cat:'General',date:today(),amount:n[0]});done()})}
 if(has(t,'(new|add) customer|নতুন কাস্টমার|কাস্টমার যোগ')){const phone=(t.match(/\d{6,}/)||[''])[0],name=raw.replace(/[\d০-৯+]+|new|add|customer|phone|নতুন|কাস্টমার|যোগ|করো|ফোন|নম্বর/gi,'').trim();
  if(!name)return say(L('নাম বলুন','Say the name'));return ask(L('কাস্টমার যোগ করব? ','Add customer? ')+name+' '+phone,()=>{db.customers.push({id:uid(),name,phone,address:'',due:0});done()})}
 if(has(t,'stock|স্টক|মজুদ')&&has(t,'add|increase|set|reduce|remove|যোগ|বাড়া|কমা|করো')&&n.length){const p=one(prods(t),L('পণ্য','Product'));if(!p)return;const q=n[n.length-1],v=has(t,'reduce|remove|কমা')?p.stock-q:has(t,'set|করো')&&!has(t,'যোগ|বাড়া|add')?q:p.stock+q;
  if(v<0||!Number.isInteger(v))return say(L('স্টক সংখ্যা ঠিক নয়','Invalid stock number'));return ask(`${p.name}: ${L('স্টক','stock')} ${p.stock} → ${v}?`,()=>{p.stock=v;done()})}
 if(has(t,'price|দাম|মূল্য')){const p=one(prods(t),L('পণ্য','Product'));if(!p)return;if(n.length&&has(t,'set|change|update|করো|বদল')){const v=n[n.length-1];return ask(`${p.name}: ${money(p.price)} → ${money(v)}?`,()=>{p.price=v;done()})}return say(pline(p))}
 if(has(t,'(^| )sell|cart|বিক্রি করো|বিক্রি কর$|কার্ট|বিলে')){const p=one(prods(t),L('পণ্য','Product'));if(!p)return;const q=n[0]||1,have=cart.find(l=>l.id===p.id)?.qty||0;
  if(!Number.isInteger(q)||have+q>p.stock)return say(L('পর্যাপ্ত স্টক নেই','Not enough stock'));for(let i=0;i<q;i++)addToCart(p.id);go('pos');return say(`🛒 ${q} × ${esc(p.name)}. ${L('শেষ হলে বলুন "বিল করো"','Say "complete sale" when ready')}`)}
 if(has(t,'(paid|payment|received|জমা|দিল|দিয়েছে|পরিশোধ)')&&n.length){const c=one(people('customers',t),L('কাস্টমার','Customer'));if(!c)return;const a=n[n.length-1];if(!(a>0)||a>c.due)return say(L('বাকি আছে ','Due is only ')+money(c.due));
  return ask(`${c.name}: ${L('জমা','payment')} ${money(a)}?`,()=>{if(window.v6ApplyCustomerPayment){v6ApplyCustomerPayment(c,a,'Cash','Assistant');window.v6Audit&&v6Audit('Payment',`Customer · ${c.name} · ${money(a)} (Assistant)`)}else{let r=a;c.due-=a;(db.collections=db.collections||[]).push({date:today(),amount:a});for(const s of [...db.sales].reverse())if(s.party===c.name&&s.due>0){const m=Math.min(r,s.due);s.due-=m;s.paid+=m;r-=m}}done()})}
 if(has(t,'low stock|কম স্টক|স্টক কম|শেষ হয়ে'))return say(list(db.products.filter(p=>p.stock<10),pline));
 if(has(t,'(due|বাকি|পাওনা)')){const c=people('customers',t);return say(c.length===1?`${esc(c[0].name)}: ${money(c[0].due)}`:list(db.customers.filter(x=>x.due>0),x=>`${esc(x.name)} — ${money(x.due)}`)+`<br><b>${L('মোট','Total')} ${money(sum(db.customers,'due'))}</b>`)}
 if(has(t,'report|summar|sales|sale today|expense|রিপোর্ট|হিসাব|বিক্রি|খরচ|সারাংশ')&&!people('customers',t).length&&!prods(t).length){const day=has(t,'today|আজ'),mon=has(t,'month|মাস'),week=has(t,'week|সপ্তাহ'),from=new Date(Date.now()-6*864e5-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
  const f=a=>a.filter(x=>day?x.date===today():mon?x.date.slice(0,7)===today().slice(0,7):week?x.date>=from:true),s=f(db.sales),e=f(db.expenses);
  return say(`<b>${day?L('আজ','Today'):mon?L('এই মাস','This month'):week?L('৭ দিন','Last 7 days'):L('সর্বমোট','All time')}</b><br>${L('বিক্রি','Sales')}: ${money(sum(s,'total'))} (${s.length})<br>${L('বাকি','Due')}: ${money(sum(s,'due'))}<br>${L('ক্রয়','Purchases')}: ${money(sum(f(db.purchases),'total'))}<br>${L('খরচ','Expenses')}: ${money(sum(e,'amount'))}`)}
 for(const[p,re]of[['pos','pos|পস'],['sales','sales|বিক্রি'],['purchases','purchase|ক্রয়'],['products','products?|পণ্য|ইনভেন্টরি'],['customers','customers|কাস্টমার'],['suppliers','supplier|সাপ্লায়ার'],['expenses','expenses|খরচ'],['reports','report|রিপোর্ট'],['dashboard','home|dashboard|হোম']])if(has(t,'(open|go to) ('+re+')|('+re+') (খোলো|খুলো|পেজ)')){go(p);return toggle(false)}
 const c=people('customers',t);if(c.length){return say(c.slice(0,3).map(x=>{const s=db.sales.filter(v=>v.party===x.name);return `<b>${esc(x.name)}</b> ${esc(x.phone)}<br>${L('বাকি','Due')} ${money(x.due)} · ${L('মোট কেনা','Bought')} ${money(sum(s,'total'))}<br>`+s.slice(0,5).map(v=>`${v.date}: ${money(v.total)}`).join('<br>')}).join('<hr>'))}
 const cat=[['switch|socket|সুইচ','Switches & sockets'],['lighting|লাইটিং','LED lighting'],['protection|সুরক্ষা','Electrical protection'],['accessor|এক্সেসরিজ','Accessories']].find(a=>has(t,'(type|category|ধরন|ক্যাটাগরি).*('+a[0]+')|('+a[0]+').*(type|category|ধরন|ক্যাটাগরি)'));
 const p=cat?db.products.filter(x=>x.cat===cat[1]):prods(t);if(p.length)return say(list(p,pline));
 if(!fromAI&&window.aiRewrite&&aiRewrite(raw))return;
 say(L('বুঝতে পারিনি। যেমন: "আজকের বিক্রি", "রহিমের বাকি", "১৫ ওয়াট বাল্ব স্টক ১০ যোগ করো", "২টা ১৮ ওয়াট বাল্ব বিক্রি করো", "বিল করো"','Try: "today sales report", "Rahim due", "add 10 stock to 15w bulb", "sell 2 18w bulb", "complete sale"'));
}
document.body.insertAdjacentHTML('beforeend',`<button id="afab" aria-label="Voice assistant">🎙</button><div id="apanel"><div class="ahead"><b>সহকারী · Assistant</b><select id="alang"><option value="bn-BD">বাংলা</option><option value="en-US">English</option></select><button class="close" id="ax">×</button></div><div id="alog"></div><div class="ain"><button class="btn" id="amic">🎙</button><input id="atext" placeholder="বলুন বা লিখুন · Speak or type"><button class="btn light" id="asend">➤</button></div></div><button id="abill"></button>`);
const toggle=v=>$('apanel').classList.toggle('show',v);
const send=()=>{const v=$('atext').value.trim();if(v){$('atext').value='';run(v)}};
window.heard=v=>{$('amic').classList.remove('on');run(v)};
window.heardError=m=>{$('amic').classList.remove('on');say(esc(m))};
$('afab').onclick=()=>toggle();$('ax').onclick=()=>toggle(false);$('asend').onclick=send;$('atext').onkeydown=e=>{if(e.key==='Enter')send()};
$('alog').onclick=e=>{const y=e.target.hasAttribute('data-yes');if(!y&&!e.target.hasAttribute('data-no'))return;const f=pending;pending=null;e.target.parentNode.querySelectorAll('button').forEach(b=>b.remove());if(f)y?f():say(L('বাতিল','Cancelled'))};
$('alang').value=localStorage.getItem('dkLang')||'bn-BD';$('alang').onchange=e=>localStorage.setItem('dkLang',e.target.value);
$('amic').onclick=()=>{const lang=$('alang').value;$('amic').classList.add('on');if(window.Android)return Android.listen(lang);const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R)return heardError('Voice is not supported in this browser. Type instead.');const r=new R();r.lang=lang;r.onresult=e=>heard(e.results[0][0].transcript);r.onerror=e=>heardError('Voice error: '+e.error);r.onend=()=>$('amic').classList.remove('on');r.start()};
// POS: bill as a bottom sheet on phones
const bill=document.querySelector('.posbill');
bill.querySelector('.billtotals').insertAdjacentHTML('afterend','<button class="btn light checkout" id="afull">Full amount paid · পুরো টাকা জমা</button>');
$('afull').onclick=()=>{$('posPaid').value=Math.max(0,cart.reduce((s,l)=>s+l.price*l.qty,0)-(+$('posDiscount').value||0));renderCart()};
bill.querySelector('.cardtitle').insertAdjacentHTML('beforeend','<button class="close" id="aclose">×</button>');
const sheet=v=>document.body.classList.toggle('billopen',v);$('aclose').onclick=()=>sheet(false);$('abill').onclick=()=>sheet(true);
function sync(){const q=cart.reduce((s,l)=>s+l.qty,0);$('abill').innerHTML=`<span>${q} items</span><b>${$('cartTotal').textContent}</b><span>View bill ▲</span>`;document.body.classList.toggle('hascart',q>0);document.body.classList.toggle('onpos',page==='pos');if(!q||page!=='pos')sheet(false);
 document.querySelectorAll('.posproduct').forEach(b=>{const id=+b.getAttribute('onclick').match(/\d+/)[0],l=cart.find(x=>x.id===id);b.dataset.q=l?l.qty:''})}
for(const k of ['renderCart','renderPOSProducts','go']){const f=window[k];window[k]=(...a)=>{f(...a);sync()}}
window.back=()=>{if($('apanel').classList.contains('show')){toggle(false);return 1}if(document.body.classList.contains('billopen')){sheet(false);return 1}return 0};
window.ask_=run;sync();
})();
