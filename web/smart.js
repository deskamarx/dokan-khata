window.smart=(raw,{norm,find,ask,say,L})=>{
const VERB=/(^| )(bought|buys|purchased|took|sold to|kinlo|kinse|kinlam|nilo|niyeche|কিনল|কিনলো|কিনেছে|কিনলেন|কিনলাম|কিনেছি|নিল|নিলো|নিয়েছে|নিলেন)(?= |$)/;
let t=norm(String(raw).replace(/[,;।]+(?!\d{3})/g,' and ').replace(/([0-9০-৯]+)\s*(pcs?|pieces?|পিস|টার|টির)(?![a-z])/gi,'$1pc'));
t=t.replace(/(\d) (pc)(?= |$)/g,'$1pc');
if(!VERB.test(t))return false;
const verb=t.match(VERB)[2],buy=/(^| )(from|theke|থেকে)( |$)|^(i|we|আমি|আমরা) |কিনলাম|কিনেছি|kinlam/.test(t);
let paid=null,paidU=null,due=null,dueU=null,full=false;
const M='(?:taka|tk|টাকা)',P='(?:paid|payment|joma|dilo|diyeche|জমা|দিল|দিলো|দিয়েছে)';
const cut=(re,fn)=>{const m=t.match(new RegExp(re));if(m){fn(+m[1]);t=t.replace(m[0],' and ')}};
cut('full paid|paid (?:in )?full|fully paid|সব টাকা[^ ]*|পুরো টাকা[^ ]*',()=>full=true);
cut(P+' for (\\d+)(?:pc)?(?: an)?',n=>paidU=n);
cut('(\\d+)pc (?:এর )?(?:'+M+' |দাম )?'+P,n=>paidU=n);
cut(P+' (\\d+)(?!pc|\\d)(?: '+M+')?',n=>paid=n);
cut('(\\d+) '+M+' '+P,n=>paid=n);
cut('(\\d+) '+M+' (?:is )?(?:due|baki|বাকি)',n=>due=n);
cut('(?:due|baki|বাকি) (\\d+) '+M,n=>due=n);
cut('(\\d+)(?:pc)? (?:is |are )?(?:due|baki|বাকি)',n=>dueU=n);
const onCredit=/(^| )(due|baki|credit|বাকি|বাকিতে)( |$)/.test(t),method=/bkash|বিকাশ/.test(t)?'bKash':/nagad|নগদে/.test(t)?'Nagad':'Cash';
t=t.replace(/(^| )(due|baki|credit|বাকি|বাকিতে|cash|bkash|nagad|বিকাশ|নগদে|today|আজ|আজকে|rest|বাকিটা)(?= |$)/g,' ');
const vocab=new Set(db.products.flatMap(p=>norm(p.name+' '+p.cat).split(' ')).concat('bulb switch socket light fan panel holder breaker'.split(' ')));
let name='';
if(buy){const m=t.match(/(?:from) (.+?)(?= \d| at | and |$)/)||t.match(/^(.*?) (?:থেকে|theke)/);if(m){name=m[1];t=t.replace(m[0],' ')}}
else{const w=t.split(' '),a=[];while(w.length&&!/\d/.test(w[0])&&!vocab.has(w[0])&&!VERB.test(w[0]))a.push(w.shift());name=a.join(' ');t=w.join(' ')}
name=name.replace(/^(আমি|আমরা|i|we) ?| (ne|নে)$/g,'').trim().replace(/(^|[ .])([a-z])/g,(m,a,b)=>a+b.toUpperCase());
t=t.replace(verb,' and ');
const items=[];
for(let s of t.split(/(?:^| )(?:and|আর|এবং)(?= |$)/)){let price=null,qty=null;
s=s.replace(new RegExp('(?:at )?(\\d+) '+M+' (?:each|করে)|at (\\d+)(?: '+M+')?(?: each)?'),(m,a,b)=>{price=+(a||b);return ' '});
s=s.replace(/(^| )(\d+)(pc)?(?= |$)/,(m,a,n)=>{qty=+n;return ' '});
const q=s.replace(/(^| )(pc|an|a|the|of|for|টাকা|taka|and|he|she|we|i|আমি|আমরা|থেকে|theke)(?= |$)/g,' ').replace(/\s+/g,' ').trim();
if(q)items.push({q,qty:qty||1,price})}
if(!items.length){say(L('কোন পণ্য, তা বুঝিনি','I did not catch which product'));return true}
const table=buy?'suppliers':'customers',found=name?find(db[table],name.replace(/^(Mr|Mrs|Md)\.? ?/,''),p=>p.name):[];
const party=found.length===1?found[0].name:name;
const pick=i=>{
 if(i===items.length)return confirm();
 const it=items[i],specs=it.q.match(/\d+(w|gang|way|pin)/g)||[];
 let c=find(db.products,it.q,p=>p.name+' '+p.sku);
 const exact=c.filter(p=>specs.every(s=>norm(p.name).split(' ').includes(s)));
 if(exact.length===1){it.p=exact[0];return pick(i+1)}
 if(!exact.length)c=find(db.products,it.q.replace(/\d+(w|gang|way|pin)/g,''),p=>p.name);else c=exact;
 say(esc(`"${it.q}" `)+(c.length?L('— কোনটি?','— which one?'):L('পাওয়া যায়নি। আগে পণ্যটি যোগ করুন।','not found. Add the product first.')));
 const box=document.getElementById('alog').lastChild;
 c.slice(0,6).forEach(p=>{const b=document.createElement('button');b.className='btn light';b.style.margin='4px';b.textContent=p.name+' · '+money(p.price);b.onclick=()=>{box.querySelectorAll('button').forEach(x=>x.remove());it.p=p;pick(i+1)};box.append(b)})};
const confirm=()=>{
 const lines=items.map(i=>({...i.p,qty:i.qty,price:i.price??(buy?+i.p.cost||0:+i.p.price)}));
 if(lines.some(l=>!(l.price>0)))return say(L('দাম বলুন, যেমন "১০০ টাকা করে"','Say the price, e.g. "at 100 each"'));
 if((paidU!==null||dueU!==null)&&lines.length>1)return say(L('একাধিক পণ্যে টাকার অঙ্ক বলুন','With several products, say the amount paid in taka'));
 const total=lines.reduce((n,l)=>n+l.price*l.qty,0),u=lines[0].price,q=lines[0].qty;
 if(paidU!==null&&dueU!==null&&paidU+dueU!==q)return say(L('সংখ্যা মিলছে না','Numbers do not add up: ')+`${paidU} + ${dueU} ≠ ${q}`);
 let got=full?total:paid??(paidU!==null?paidU*u:due!==null?total-due:dueU!==null?total-dueU*u:onCredit?0:total);
 if(got<0||got>total)return say(L('টাকার অঙ্ক মোটের চেয়ে বেশি বা ভুল। মোট ','Amount does not fit the total of ')+money(total));
 if(got<total&&!party)return say(L('বাকির জন্য নাম বলুন','Say a name for a due amount'));
 if(!buy&&lines.some(l=>l.qty>db.products.find(p=>p.id===l.id).stock))return say(L('পর্যাপ্ত স্টক নেই: ','Not enough stock: ')+lines.map(l=>esc(l.name)+' ('+db.products.find(p=>p.id===l.id).stock+')').join(', '));
 const isNew=party&&!db[table].some(c=>c.name===party);
 const addParty=()=>{if(isNew)db[table].push({id:uid(),name:party,phone:'',address:'',due:0})};
 const save=()=>{
  if(buy){addParty();lines.forEach(l=>{const p=db.products.find(x=>x.id===l.id);p.stock+=l.qty;p.cost=l.price});const s=db.suppliers.find(c=>c.name===party);if(s)s.due+=total-got;db.purchases.unshift({id:uid(),party:party||'Cash purchase',date:today(),total,paid:got,due:total-got});persist();renderAll();return say('✅ '+L('ক্রয় সেভ হয়েছে','Purchase saved'))}
  const keep=cart,n=db.sales.length;addParty();cart=lines;
  posCustomer.value=party;posDiscount.value=0;posPaid.value=got;paym.value=method;completePOS();
  cart=keep;renderCart();say(db.sales.length>n?'✅ '+L('বিক্রি সেভ হয়েছে','Sale saved'):L('সেভ হয়নি','Not saved'))};
 ask(`${buy?L('ক্রয়','PURCHASE'):L('বিক্রি','SALE')} · ${party||'Walk-in'}${isNew?L(' (নতুন)',' (new)'):''}\n${lines.map(l=>`${l.name} — ${l.qty} × ${money(l.price)}`).join('\n')}\n${L('মোট','Total')} ${money(total)} · ${L('জমা','Paid')} ${money(got)} (${method}) · ${L('বাকি','Due')} ${money(total-got)}\n${L('সেভ করব?','Save?')}`,save);
 const box=document.getElementById('alog').lastChild;box.style.whiteSpace='pre-line';
 if(!buy){const b=document.createElement('button');b.className='btn light';b.textContent=L('POS-এ বদলান','Edit in POS');b.onclick=()=>{cart=lines;go('pos');posCustomer.value=party;posPaid.value=got;paym.value=method;renderCart();box.querySelectorAll('button').forEach(x=>x.remove());document.getElementById('apanel').classList.remove('show')};box.append(b)}};
pick(0);return true};
