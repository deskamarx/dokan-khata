/* Dokan Khata v6.0 — Business OS (Phase 1)
 * Adds: IndexedDB device mirror, audit trail, stock movements, cash reconciliation,
 * sales returns / void / invoice editing, line-item purchases, customer & supplier
 * ledgers and statements, Code 128 barcode labels, and Bangla/English invoice exports. */
(()=>{
const KEY='dokanKhataDemo';
const $=id=>document.getElementById(id);
const shopName=()=>localStorage.getItem('dkShop')||'Dokan Khata';
const userName=()=>sessionStorage.getItem('dkUser')||'local';
const round2=n=>Math.round((Number(n)||0)*100)/100;
const num=n=>Number(n)||0;
const same=(a,b)=>String(a??'').trim().toLowerCase()===String(b??'').trim().toLowerCase();
const nowISO=()=>new Date().toISOString();
const ARRAYS=['products','customers','suppliers','sales','purchases','expenses','movements','returns','closings','collections','audit','supplierPayments'];
function ensureArrays(d){for(const k of ARRAYS)if(!Array.isArray(d[k]))d[k]=[];return d}
function normalize(d){
  ensureArrays(d);
  for(const p of d.products){p.stock=num(p.stock);p.price=num(p.price);p.cost=num(p.cost);if(!Array.isArray(p.images))p.images=[];if(!Array.isArray(p.features))p.features=[];if(!Array.isArray(p.specs))p.specs=[]}
  for(const s of d.sales){s.total=num(s.total);s.paid=num(s.paid);s.due=num(s.due);if(s.got===undefined)s.got=num(s.paid);if(s.void===undefined)s.void=false}
  for(const p of d.purchases){p.total=num(p.total);p.paid=num(p.paid);p.due=num(p.due);if(p.got===undefined)p.got=num(p.paid)}
  for(const c of d.customers)c.due=num(c.due);
  for(const s of d.suppliers)s.due=num(s.due);
  for(const e of d.expenses)e.amount=num(e.amount);
  for(const r of d.returns){r.total=num(r.total);r.refund=num(r.refund);r.applied=num(r.applied);r.cost=num(r.cost);if(!Array.isArray(r.items))r.items=[]}
  for(const c of d.closings){c.opening=num(c.opening);c.counted=num(c.counted);c.expected=num(c.expected);c.variance=num(c.variance)}
  d.schemaVersion=6;
  return d;
}
normalize(db);
if(!db.audit.length){
  db.audit.unshift({id:uid(),at:nowISO(),date:today(),user:userName(),action:'System',detail:'Business OS v6 storage & ledgers ready'});
}

/* Cross-tab / IndexedDB recovery: adopt a newer device copy when localStorage was full. */
if(window.dkStore&&window.dkStore.onNewer){
  dkStore.onNewer(rec=>{
    try{
      const parsed=JSON.parse(rec.json);
      if(!parsed||!Array.isArray(parsed.products))return;
      if(num(parsed.updatedAt)<=num(db.updatedAt))return;
      db=normalize(parsed);
      renderAll();
      toast('Loaded newest device backup from IndexedDB');
    }catch(e){}
  });
}

const baseModal=window.modal;
window.modal=function(title,body,submit){
  const m=document.querySelector('#modalbg .modal');if(m)m.classList.remove('wide');
  baseModal(title,body,submit);
};
function wideModal(title,body,submit){
  window.modal(title,body,submit);
  const m=document.querySelector('#modalbg .modal');if(m)m.classList.add('wide');
}

function audit(action,detail){
  db.audit.unshift({id:uid(),at:nowISO(),date:today(),user:userName(),action,detail:String(detail||'')});
  if(db.audit.length>800)db.audit.length=800;
}
window.v6Audit=audit;
function logMovement(p,delta,type,ref,note){
  if(!p||!delta)return;
  db.movements.unshift({id:uid(),date:today(),at:nowISO(),productId:p.id,name:p.name,sku:p.sku||'',delta:Number(delta),type,ref:ref??'',note:note||'',user:userName()});
  if(db.movements.length>3000)db.movements.length=3000;
}
const person=(type,name)=>db[type].find(x=>same(x.name,name));
function adjustDue(type,name,delta){
  if(!delta||!name)return;
  const c=person(type,name);
  if(c)c.due=Math.max(0,round2(num(c.due)+delta));
}
function saleCost(s){
  if(s.cost!==undefined&&s.cost!==null)return num(s.cost);
  return round2((s.items||[]).reduce((n,it)=>{const p=db.products.find(x=>x.id===it.id);return n+num(it.qty)*num(p?p.cost:0)},0));
}
const voidedSaleReturn=r=>r.kind==='void'||r.saleVoided===true;
const activeReturns=()=>db.returns.filter(r=>!voidedSaleReturn(r));

/* Reassign global sum/last7Days so voided sales stay out of every old and new report. */
const baseSum=window.sum;
window.sum=(arr,key)=>baseSum((arr||[]).filter(x=>x&&!x.void),key);
window.last7Days=function(){
  const days=[],now=new Date();
  for(let i=6;i>=0;i--){const d=new Date(now);d.setDate(now.getDate()-i);days.push({iso:ymd(d),label:d.toLocaleDateString('en-US',{weekday:'short'}),value:0})}
  db.sales.forEach(s=>{if(s.void)return;const d=days.find(x=>x.iso===s.date);if(d)d.value+=num(s.total)});
  return days;
};

/* ───────────────────────── Code 128 barcode ───────────────────────── */
const C128=['212222','222122','222221','121223','121322','131222','122213','122312','132212','221213','221312','231212','112232','122132','122231','113222','123122','123221','223211','221132','221231','213212','223112','312131','311222','321122','321221','312212','322112','322211','212123','212321','232121','111323','131123','131321','112313','132113','132311','211313','231113','231311','112133','112331','132131','113123','113321','133121','313121','211331','231131','213113','213311','213131','311123','311321','331121','312113','312311','332111','314111','221411','431111','111224','111422','121124','121421','141122','141221','112214','112412','122114','122411','142112','142211','241211','221114','413111','241112','134111','111242','121142','121241','114212','124112','124211','411212','421112','421211','212141','214121','412121','111143','111341','131141','114113','114311','411113','411311','113141','114131','311141','411131','211412','211214','211232','2331112'];
function barcodeText(text){
  const s=String(text||'').toUpperCase();
  const ok=[...s].length>0&&[...s].every(ch=>ch.charCodeAt(0)>=32&&ch.charCodeAt(0)<=126);
  return ok?s:'DK-'+String(text||'0').replace(/[^\x20-\x7E]/g,'').toUpperCase();
}
function barcodeSVG(text,opts={}){
  const value=barcodeText(text), mods=[];
  const codes=[104];
  for(const ch of value)codes.push(ch.charCodeAt(0)-32);
  let chk=104; codes.slice(1).forEach((v,i)=>{chk+=v*(i+1)});
  codes.push(chk%103,106);
  let units=0; const pats=codes.map(c=>C128[c]||C128[0]); pats.forEach(p=>{for(const d of p)units+=Number(d)});
  const quiet=10, W=units+quiet*2, H=opts.height||62, barH=H-(opts.showText===false?4:18);
  let x=quiet, rects='', bar=true;
  for(const pat of pats){
    for(const d of pat){
      const w=Number(d); if(bar)rects+=`<rect x="${x}" y="2" width="${w}" height="${barH}"/>`; x+=w; bar=!bar;
    }
  }
  const txt=opts.showText===false?'':`<text x="${W/2}" y="${H-4}" text-anchor="middle" font-family="ui-monospace,Menlo,Consolas,monospace" font-size="10" fill="#111">${esc(value)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Barcode ${esc(value)}"><rect width="${W}" height="${H}" fill="#fff"/><g fill="#111">${rects}</g>${txt}</svg>`;
}

const LABEL_CSS=`*{box-sizing:border-box}body{font-family:'Hind Siliguri','Noto Sans Bengali',Arial,sans-serif;margin:10mm;color:#111;background:#fff}.labels{display:grid;grid-template-columns:repeat(2,1fr);gap:4mm}.lab{border:1px dashed #999;border-radius:2mm;padding:2.5mm;text-align:center;break-inside:avoid;page-break-inside:avoid}.shop{font-size:8pt;font-weight:800;letter-spacing:.4px;text-transform:uppercase;color:#555}.nm{font-size:9pt;font-weight:700;margin:1mm 0;line-height:1.25;min-height:8mm;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.lab svg{width:100%;height:auto;display:block}.meta{display:flex;justify-content:space-between;gap:2mm;font-size:9pt;font-weight:800;margin-top:1mm}.meta small{font-size:8pt;color:#444;font-weight:600}@media print{.lab{border-color:#888}}`;

function renderBarcodePreview(id){
  const p=db.products.find(x=>x.id===id);if(!p)return;
  const copies=Math.max(1,Math.min(24,Math.floor(num(val('bcCopies'))||1)));
  const svg=barcodeSVG(p.sku||('DK-'+p.id));
  if($('bcPreview'))$('bcPreview').innerHTML=Array.from({length:copies},()=>`<div class="bclabel"><div class="bcshop">${esc(shopName())}</div><div class="bcname">${esc(p.name)}</div>${svg}<div class="bcmeta"><span>${money(p.price)}</span><small>${esc(p.sku||'')}</small></div></div>`).join('');
}
function openBarcode(id){
  const p=db.products.find(x=>x.id===id);if(!p){toast('Product not found');return}
  wideModal('Barcode label · '+p.name,`<div class="formgrid">${field('Label copies (1–24)','bcCopies','4','number',4)}<div class="field"><label>Barcode value</label><input value="${esc(barcodeText(p.sku||('DK-'+p.id)))}" readonly></div></div><div class="bcpreview" id="bcPreview"></div>${modalButtons('Print labels')}`,()=>printBarcodeLabels(id));
  const inp=$('bcCopies');
  if(inp){inp.oninput=()=>renderBarcodePreview(id);inp.onchange=()=>{inp.value=Math.max(1,Math.min(24,Math.floor(num(inp.value)||1)));renderBarcodePreview(id)}}
  renderBarcodePreview(id);
}
window.openBarcode=openBarcode;
function printBarcodeLabels(id){
  const p=db.products.find(x=>x.id===id);if(!p)return;
  const copies=Math.max(1,Math.min(24,Math.floor(num(val('bcCopies'))||1)));
  const svg=barcodeSVG(p.sku||('DK-'+p.id));
  const labels=Array.from({length:copies},()=>`<div class="lab"><div class="shop">${esc(shopName())}</div><div class="nm">${esc(p.name)}</div>${svg}<div class="meta"><span>${money(p.price)}</span><small>${esc(p.sku||'')}</small></div></div>`).join('');
  printDoc(`<!doctype html><html><head><meta charset="utf-8"><title>Barcode labels · ${esc(p.name)}</title><style>${LABEL_CSS}</style></head><body><div class="labels">${labels}</div></body></html>`);
  audit('Barcode labels',`${p.name} × ${copies}`);
}

/* ───────────────────────── Printable documents ───────────────────────── */
const DOC_FONT="'Hind Siliguri','Noto Sans Bengali','Segoe UI',Arial,sans-serif";
const shopInfo=()=>({name:shopName(),addr:localStorage.getItem('dkAddr')||'',phone:localStorage.getItem('dkPhone')||'',bkash:localStorage.getItem('dkbKash')||'',nagad:localStorage.getItem('dkNagad')||''});
const shopLines=s=>`<div class="sname">${esc(s.name)}</div>${s.addr?`<div>${esc(s.addr)}</div>`:''}${s.phone?`<div>📞 ${esc(s.phone)}</div>`:''}`;
const payMethod=s=>s.method||'Cash';
function printDoc(html){
  const clean=String(html).replace(/<script[\s\S]*?<\/script>/gi,'');
  if(window.Android){try{Android.print(clean);return}catch(e){}}
  let w=null;try{w=window.open('','_blank','width=900,height=720')}catch(e){}
  if(!w){save('dokan-khata-document.html',clean,'text/html');toast('Pop-up blocked — document downloaded instead');return}
  w.document.open();
  w.document.write(clean.replace(/<\/body>/i,'<script>setTimeout(function(){window.print()},350)<\/script></body>'));
  w.document.close();
}
function receiptHTML(sale){
  const s=shopInfo(),c=person('customers',sale.party);
  const lines=(sale.items&&sale.items.length?sale.items:[{name:'Invoice amount',qty:1,price:num(sale.total)}]);
  const sub=sale.items&&sale.items.length?lines.reduce((n,x)=>n+num(x.price)*num(x.qty),0):num(sale.total);
  const disc=Math.max(0,num(sale.discount)||round2(sub-num(sale.total)));
  const method=payMethod(sale);
  const extra=c&&num(c.due)>0?`<tr><td>Current due · বর্তমান বাকি</td><td class="r">${money(c.due)}</td></tr>`:'';
  return `<!doctype html><html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Receipt ${esc(sale.id)}</title><style>*{box-sizing:border-box}body{font:12px/1.45 ${DOC_FONT};max-width:330px;margin:16px auto;color:#111;padding:0 8px}.logo{width:38px;height:38px;border-radius:10px;background:#17655f;color:#fff;display:grid;place-items:center;font-weight:900;font-size:18px;margin:0 auto 5px}.sname{font-size:17px;font-weight:800;text-align:center}.sub{text-align:center;color:#555;font-size:10px;line-height:1.5}.rule{border-top:1px dashed #999;margin:8px 0}.meta{display:flex;justify-content:space-between;font-size:10px;color:#333;line-height:1.6}table{width:100%;border-collapse:collapse}td,th{padding:4px 1px;text-align:left;vertical-align:top;font-size:11px}th{border-bottom:1px solid #333;font-size:9px;text-transform:uppercase;letter-spacing:.4px}.r{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.items td{border-bottom:1px dotted #ddd}.tot td{padding:3px 1px}.tot .grand td{font-weight:800;font-size:14px;border-top:1px solid #222;padding-top:6px}.due{color:#b42318}.thanks{text-align:center;font-size:11px;margin-top:8px;font-weight:700}.foot{text-align:center;font-size:9px;color:#666;margin-top:4px}@media print{body{margin:0 auto}}</style></head><body><div class="logo">${esc((s.name||'D').trim().charAt(0).toUpperCase())}</div><div class="sname">${esc(s.name)}</div><div class="sub">${s.addr?esc(s.addr)+'<br>':''}${s.phone?'📞 '+esc(s.phone)+'<br>':''}Sales Receipt · বিক্রয় রসিদ</div><div class="rule"></div><div class="meta"><span>Invoice · চালান<br><b>#${esc(sale.id)}</b></span><span style="text-align:right">Date · তারিখ<br><b>${esc(sale.date)}</b></span></div><div class="meta"><span>Customer · ক্রেতা<br><b>${esc(sale.party)}</b></span><span style="text-align:right">Payment · পেমেন্ট<br><b>${esc(method)}</b></span></div><div class="rule"></div><table><thead><tr><th>Item · পণ্য</th><th class="r">Amount</th></tr></thead><tbody class="items">${lines.map(x=>`<tr><td>${esc(x.name)} × ${x.qty}<br><small style="color:#666">${money(x.price)} each</small></td><td class="r">${money(num(x.price)*num(x.qty))}</td></tr>`).join('')}</tbody><tbody class="tot"><tr><td>Subtotal · উপমোট</td><td class="r">${money(sub)}</td></tr>${disc?`<tr><td>Discount · ছাড়</td><td class="r">−${money(disc)}</td></tr>`:''}<tr class="grand"><td>Total · মোট</td><td class="r">${money(sale.total)}</td></tr><tr><td>Paid · জমা</td><td class="r">${money(sale.paid)}</td></tr><tr><td class="${num(sale.due)>0?'due':''}">Due · বাকি</td><td class="r ${num(sale.due)>0?'due':''}">${money(sale.due)}</td></tr>${extra}</tbody></table><div class="rule"></div><div class="thanks">ধন্যবাদ! Thank you for shopping with us.</div><div class="foot">${s.bkash?'bKash: '+esc(s.bkash)+' · ':''}${s.nagad?'Nagad: '+esc(s.nagad):''}</div><div class="foot">${sale.void?'** VOID / বাতিল ইনভয়েস **':''}</div><script>setTimeout(function(){window.print()},250)<\/script></body></html>`;
}
function invoiceHTML(sale){
  const s=shopInfo(),c=person('customers',sale.party),rets=db.returns.filter(r=>r.saleId===sale.id);
  const lines=(sale.items&&sale.items.length?sale.items:[{name:'Invoice amount',qty:1,price:num(sale.total)}]);
  const sub=sale.items&&sale.items.length?lines.reduce((n,x)=>n+num(x.price)*num(x.qty),0):num(sale.total);
  const disc=Math.max(0,num(sale.discount)||round2(sub-num(sale.total)));
  const rows=lines.map((x,i)=>`<tr><td class="ctr">${i+1}</td><td><b>${esc(x.name)}</b>${x.sku?`<br><small>${esc(x.sku)}</small>`:''}</td><td class="ctr">${x.qty}</td><td class="r">${money(x.price)}</td><td class="r">${money(num(x.price)*num(x.qty))}</td></tr>`).join('');
  const returned=rets.filter(r=>!voidedSaleReturn(r)||r.kind==='void').reduce((n,r)=>n+num(r.total),0);
  const css=`*{box-sizing:border-box}body{font-family:${DOC_FONT};margin:0;color:#14201f;background:#fff;font-size:12px;line-height:1.5}.page{max-width:820px;margin:0 auto;padding:26px 30px}.top{display:flex;justify-content:space-between;gap:20px;border-bottom:4px solid #17655f;padding-bottom:14px}.brand{display:flex;gap:12px;align-items:flex-start}.logo{width:48px;height:48px;border-radius:13px;background:#17655f;color:#fff;display:grid;place-items:center;font-size:24px;font-weight:900;flex:0 0 auto}.sname{font-size:23px;font-weight:800;line-height:1.15}.muted{color:#63736f;font-size:11px}.title{text-align:right}.title h1{margin:0;font-size:27px;letter-spacing:2px;color:#17655f}.title .bn{font-size:13px;color:#63736f}.badge{display:inline-block;margin-top:6px;padding:4px 9px;border-radius:20px;font-size:10px;font-weight:800;background:#e6f8ee;color:#127a5c}.badge.due{background:#fff1e3;color:#a35b00}.badge.void{background:#fee4e2;color:#b42318}.parties{display:grid;grid-template-columns:1.3fr 1fr;gap:18px;margin:18px 0}.box{background:#f5f8f7;border-radius:11px;padding:12px 14px}.box small{display:block;color:#63736f;font-weight:700;text-transform:uppercase;letter-spacing:.6px;font-size:9px;margin-bottom:4px}.box b{font-size:15px}.box div{font-size:11px;margin-top:2px}.kv{display:grid;grid-template-columns:1fr 1fr;gap:2px 14px;font-size:11px}.kv span{color:#63736f}.kv b{text-align:right}table{width:100%;border-collapse:collapse}th{background:#17655f;color:#fff;text-align:left;padding:8px 9px;font-size:10px;letter-spacing:.4px;text-transform:uppercase}td{padding:9px 9px;border-bottom:1px solid #e3eae8;vertical-align:top}td small{color:#63736f;font-size:10px}.ctr{text-align:center}.r{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.bottom{display:grid;grid-template-columns:1.2fr .8fr;gap:20px;margin-top:16px}.notes{font-size:10px;color:#63736f;line-height:1.7}.notes b{color:#14201f}.totals td{border-bottom:1px solid #e3eae8;padding:6px 8px}.totals tr:last-child td{border:0}.totals .grand td{background:#17655f;color:#fff;font-weight:800;font-size:15px;border-radius:8px}.footer{margin-top:24px;border-top:1px solid #dbe5e2;padding-top:10px;display:flex;justify-content:space-between;gap:14px;font-size:10px;color:#63736f}.watermark{position:fixed;top:38%;left:8%;font-size:92px;font-weight:900;color:#b4231822;transform:rotate(-22deg);pointer-events:none;letter-spacing:6px}@page{size:A4;margin:10mm}@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}.page{padding:8mm 6mm}}`;
  return `<!doctype html><html lang="bn"><head><meta charset="utf-8"><title>Invoice ${esc(sale.id)} · ${esc(sale.party)}</title><style>${css}</style></head><body>${sale.void?'<div class="watermark">VOID · বাতিল</div>':''}<div class="page"><div class="top"><div class="brand"><div class="logo">${esc((s.name||'D').trim().charAt(0).toUpperCase())}</div><div><div class="sname">${esc(s.name)}</div><div class="muted">${s.addr?esc(s.addr)+'<br>':''}${s.phone?'📞 '+esc(s.phone):''}</div></div></div><div class="title"><h1>INVOICE</h1><div class="bn">বিক্রয় চালান / বিল</div><span class="badge ${sale.void?'void':num(sale.due)>0?'due':''}">${sale.void?'VOID · বাতিল':num(sale.due)>0?'DUE · বাকি':'PAID · পরিশোধিত'}</span></div></div><div class="parties"><div class="box"><small>Bill to · ক্রেতা</small><b>${esc(sale.party)}</b>${c?`<div>${c.phone?'📞 '+esc(c.phone):''}${c.address?' · '+esc(c.address):''}</div><div>Current due · বর্তমান বাকি: <b>${money(c.due)}</b></div>`:''}</div><div class="box"><div class="kv"><span>Invoice no · চালান নং</span><b>#${esc(sale.id)}</b><span>Date · তারিখ</span><b>${esc(sale.date)}</b><span>Payment · পেমেন্ট</span><b>${esc(payMethod(sale))}</b><span>Items · পণ্য সংখ্যা</span><b>${lines.reduce((n,x)=>n+num(x.qty),0)}</b></div></div></div><table><thead><tr><th style="width:34px">#</th><th>Description · বিবরণ</th><th class="ctr" style="width:55px">Qty</th><th class="r" style="width:110px">Rate · দর</th><th class="r" style="width:120px">Amount · টাকা</th></tr></thead><tbody>${rows}</tbody></table><div class="bottom"><div class="notes"><b>Terms · শর্তাবলী</b><br>• Goods once sold may be returned/exchanged within 3 days with this invoice.<br>• পণ্য ফেরত বা বদল ৩ দিনের মধ্যে এই চালানসহ করতে হবে।<br>• Warranty is as per manufacturer / brand policy.<br>• বিলটি কম্পিউটারে তৈরি; স্বাক্ষরের প্রয়োজন নেই।${returned?`<br><b>Returned / void credit: ${money(returned)}</b>`:''}</div><div><table class="totals"><tr><td>Subtotal · উপমোট</td><td class="r">${money(sub)}</td></tr>${disc?`<tr><td>Discount · ছাড়</td><td class="r">−${money(disc)}</td></tr>`:''}<tr class="grand"><td>Total · সর্বমোট</td><td class="r">${money(sale.total)}</td></tr><tr><td>Paid · জমা</td><td class="r">${money(sale.paid)}</td></tr><tr><td>Due · বাকি</td><td class="r">${money(sale.due)}</td></tr></tbody></table></div></div><div class="footer"><div><b>${esc(s.name)}</b><br>${s.bkash?'bKash: '+esc(s.bkash)+' · ':''}${s.nagad?'Nagad: '+esc(s.nagad):''}</div><div>Thank you · ধন্যবাদ<br>Computer-generated invoice · কম্পিউটারে তৈরি চালান</div></div></div></body></html>`;
}

/* ───────────────────────── Invoice preview / edit / return / void ───────────────────────── */
function openInvoice(id){
  const s=db.sales.find(x=>x.id===id);if(!s){toast('Invoice not found');return}
  const rets=db.returns.filter(r=>r.saleId===s.id),returned=sum(rets,'total');
  const items=(s.items&&s.items.length?s.items:[{name:'Invoice amount',qty:1,price:num(s.total)}]);
  const rows=items.map(x=>`<tr><td>${esc(x.name)}</td><td class="num">${x.qty}</td><td class="num">${money(x.price)}</td><td class="num">${money(num(x.price)*num(x.qty))}</td></tr>`).join('');
  const retRows=rets.map(r=>`<tr><td>${esc(r.date)}</td><td>${r.kind==='void'?'Void':'Return'} #${esc(r.id)}${r.reason?' · '+esc(r.reason):''}</td><td class="num">${money(r.total)}</td><td class="num">${money(r.refund)}</td></tr>`).join('');
  wideModal('Invoice #'+s.id,`<div class="v6card"><div class="ledgerhead"><div><h4>${esc(s.party)}</h4><small>${esc(s.date)} · ${esc(payMethod(s))} · ${s.items?.length||0} line item(s)</small></div><div>${s.void?'<span class="pill void">VOIDED</span>':num(s.due)>0?'<span class="pill due">DUE</span>':'<span class="pill">PAID</span>'}</div></div><div class="tablewrap"><table class="v6table"><thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">Amount</th></tr></thead><tbody>${rows}</tbody></table></div><table class="v6sum" style="margin-top:8px"><tr><td>Subtotal</td><td>${money(s.items?.length?items.reduce((n,x)=>n+num(x.price)*num(x.qty),0):s.total)}</td></tr>${num(s.discount)?`<tr><td>Discount</td><td>−${money(s.discount)}</td></tr>`:''}<tr class="total"><td>Total</td><td>${money(s.total)}</td></tr><tr><td>Paid</td><td>${money(s.paid)}</td></tr><tr><td>Due</td><td>${money(s.due)}</td></tr>${returned?`<tr class="minor"><td>Returned / void credit</td><td>${money(returned)}</td></tr>`:''}</table>${s.void?`<p class="v6note">Voided on ${esc(s.voidAt?String(s.voidAt).slice(0,10):'—')}${s.voidReason?' · '+esc(s.voidReason):''}.</p>`:''}</div>${retRows?`<div class="v6card" style="margin-top:12px"><h4>Returns & credits</h4><div class="tablewrap"><table class="v6table compact"><thead><tr><th>Date</th><th>Record</th><th class="num">Credit</th><th class="num">Refund</th></tr></thead><tbody>${retRows}</tbody></table></div></div>`:''}<div class="modalactions"><button class="btn mini" type="button" onclick="printInvoice(${s.id})">🖨 A4 invoice / PDF</button><button class="btn mini light" type="button" onclick="printReceipt(${s.id})">🧾 Thermal receipt</button>${s.void?'':`<button class="btn mini light" type="button" onclick="editSale(${s.id})">Edit</button><button class="btn mini light" type="button" onclick="returnSale(${s.id})">Return</button><button class="btn mini danger" type="button" onclick="voidSale(${s.id})">Void</button>`}<button class="btn mini light" type="button" onclick="window.invoice&&invoice(${s.id})">WhatsApp</button><button class="btn mini light" type="button" onclick="closeModal()">Close</button></div>`);
}
window.openInvoice=openInvoice;
function printInvoice(id){const s=db.sales.find(x=>x.id===id);if(!s)return;printDoc(invoiceHTML(s))}
function printReceipt(id){const s=db.sales.find(x=>x.id===id);if(!s)return;printDoc(receiptHTML(s))}
window.printInvoice=printInvoice;window.printReceipt=printReceipt;window.invoiceHTML=invoiceHTML;window.receiptHTML=receiptHTML;

function returnedCredit(saleId){return round2(db.returns.filter(r=>r.saleId===saleId&&!voidedSaleReturn(r)).reduce((n,r)=>n+num(r.total),0))}
function returnedQtyFor(saleId,productId){let q=0;for(const r of db.returns)if(r.saleId===saleId&&!voidedSaleReturn(r))for(const it of r.items||[])if(it.id===productId)q+=num(it.qty);return q}

window.editSale=function(id){
  const s=db.sales.find(x=>x.id===id);if(!s){toast('Invoice not found');return}
  if(s.void){toast('Voided invoices cannot be edited');return}
  const rets=db.returns.filter(r=>r.saleId===id&&!voidedSaleReturn(r)),hasRet=rets.length>0,hasItems=Array.isArray(s.items)&&s.items.length>0;
  let body=hasRet
    ?`<div class="formgrid"><div class="field"><label for="esParty">Customer / party</label><input id="esParty" type="text" value="${esc(s.party)}" readonly></div>${field('Date','esDate','','date',s.date)}</div>`
    :`<div class="formgrid">${field('Customer / party','esParty','Customer name','text',s.party)}${field('Date','esDate','','date',s.date)}</div>`;
  if(hasRet){
    body+=`<div class="notice" style="margin-top:12px">This invoice already has a return/credit note, so only its date can be changed here. Use the invoice view to record further returns or void it.</div>`;
  }else if(hasItems){
    body+=`<div class="tablewrap" style="margin-top:12px"><table class="v6table returntable"><thead><tr><th>Item</th><th>Qty</th><th>Unit price (৳)</th><th class="num">Line</th></tr></thead><tbody>`+s.items.map((it,i)=>`<tr class="esline" data-i="${i}"><td>${esc(it.name)}</td><td><input class="esqty" type="number" min="0" step="1" value="${it.qty}" aria-label="Quantity"></td><td><input class="esprice" type="number" min="0" step="0.01" value="${it.price}" aria-label="Price"></td><td class="num">${money(num(it.qty)*num(it.price))}</td></tr>`).join('')+`</tbody></table></div><div class="formgrid" style="margin-top:12px">${field('Discount (৳)','esDiscount','0','number',s.discount||0)}${field('Amount received (৳)','esPaid','0','number',s.paid)}</div>`;
  }else{
    body+=`<div class="formgrid" style="margin-top:12px">${field('Total amount (৳)','esTotal','0','number',s.total)}${field('Amount received (৳)','esPaid','0','number',s.paid)}</div>`;
  }
  modal('Edit invoice #'+s.id,body+modalButtons('Update invoice'),()=>{
    const party=hasRet?s.party:val('esParty').trim(),date=val('esDate')||s.date;
    if(!party){toast('Customer name is required');return}
    const oldDue=num(s.due),oldPaid=num(s.paid),oldTotal=num(s.total);
    let newItems=null,newTotal=num(s.total),newPaid=oldPaid,newDiscount=num(s.discount)||0,newCost=s.cost,stockPlan=[];
    if(hasRet){
      newPaid=oldPaid;
    }else if(hasItems){
      const rows=[...document.querySelectorAll('#modalContent .esline')];
      let sub=0;newItems=[];const want=new Map(),oldMap=new Map();
      for(const it of s.items)oldMap.set(it.id,(oldMap.get(it.id)||0)+num(it.qty));
      for(const row of rows){
        const it=s.items[Number(row.dataset.i)],qty=Math.floor(num(row.querySelector('.esqty').value)),price=round2(num(row.querySelector('.esprice').value));
        if(!Number.isInteger(qty)||qty<0||price<0){toast('Use whole non-negative quantities and valid prices');return}
        if(qty>0){newItems.push({...it,qty,price});sub=round2(sub+qty*price);want.set(it.id,(want.get(it.id)||0)+qty)}
      }
      newDiscount=round2(num(val('esDiscount')));newPaid=round2(num(val('esPaid')));
      if(!(sub>0)){toast('Invoice needs at least one item');return}
      if(newDiscount<0||newDiscount>sub){toast('Discount must be between 0 and subtotal');return}
      newTotal=round2(sub-newDiscount);
      if(newPaid<0||newPaid>newTotal){toast('Paid must be between 0 and the new total');return}
      for(const [pid,qty] of want){
        const p=db.products.find(x=>x.id===pid);if(!p){toast('A product on this invoice no longer exists');return}
        const delta=qty-num(oldMap.get(pid)||0);
        if(p.stock-delta<0){toast('Not enough stock to increase '+p.name);return}
        if(delta)stockPlan.push({p,delta});
      }
      // quantities removed completely also give stock back
      for(const [pid,qty] of oldMap){
        if(want.has(pid))continue;const p=db.products.find(x=>x.id===pid);if(p&&qty>0)stockPlan.push({p,delta:-qty});
      }
      newCost=round2(newItems.reduce((n,it)=>{const p=db.products.find(x=>x.id===it.id);return n+num(it.qty)*num(p?p.cost:0)},0));
    }else{
      newTotal=round2(num(val('esTotal')));newPaid=round2(num(val('esPaid')));
      if(!(newTotal>0)){toast('Total must be greater than zero');return}
      if(newPaid<0||newPaid>newTotal){toast('Paid must be between 0 and total');return}
    }
    for(const {p,delta} of stockPlan){const pr=db.products.find(x=>x.id===p.id);if(pr&&pr.stock-delta<0){toast('Not enough stock for '+pr.name);return}}
    for(const {p,delta} of stockPlan){
      if(delta)p.stock-=delta;
      logMovement(p,-delta,'sale-edit',s.id,`Invoice #${s.id} edited`);
    }
    const oldName=s.party,newDue=round2(newTotal-newPaid);
    if(!hasRet){
      adjustDue('customers',oldName,-oldDue);
      adjustDue('customers',party,newDue);
    }
    if(newItems){s.items=newItems;s.discount=newDiscount;s.cost=num(newCost)}
    if(!hasRet){s.total=newTotal;s.paid=newPaid;s.due=newDue;s.got=Math.max(0,Math.min(newPaid,num(s.got!==undefined?s.got:oldPaid)+(newPaid-oldPaid)))}
    s.party=party;s.date=date;s.editedAt=nowISO();
    persist();audit('Edit invoice',`#${s.id} · ${oldName} → ${party} · ${money(oldTotal)} → ${money(num(s.total))} · paid ${money(newPaid)}`);
    closeModal();renderAll();toast('Invoice updated');
  });
};
function returnSale(id){
  const s=db.sales.find(x=>x.id===id);if(!s||s.void){toast('Invoice is not returnable');return}
  const remain=round2(num(s.total)-returnedCredit(s.id));
  if(remain<=0){toast('This invoice is already fully returned');return}
  const hasItems=Array.isArray(s.items)&&s.items.length>0;
  let table='';
  if(hasItems){
    table=`<div class="tablewrap" style="margin-top:12px"><table class="v6table returntable"><thead><tr><th>Item</th><th>Return qty</th><th class="num">Rate</th><th class="num">Returned before</th></tr></thead><tbody>`+s.items.map((it,i)=>{const prev=returnedQtyFor(s.id,it.id),avail=Math.max(0,num(it.qty)-prev);return `<tr><td>${esc(it.name)}</td><td><input class="rqty" data-i="${i}" type="number" min="0" max="${avail}" step="1" value="0" ${avail?'':'disabled'} aria-label="Return quantity"></td><td class="num">${money(it.price)}</td><td class="num">${prev}</td></tr>`}).join('')+`</tbody></table></div>`;
  }else{
    table=`<div class="formgrid" style="margin-top:12px">${field('Return amount (৳)','retAmount','Up to '+money(remain),'number',remain)}</div>`;
  }
  wideModal('Sales return · invoice #'+s.id,`<div class="notice">A return first cancels any outstanding due on this invoice; anything left over is recorded as a refund. Returned items go back into stock unless you untick the restock option.</div>${table}<div class="formgrid" style="margin-top:12px">${field('Return date','retDate','','date',today())}${field('Reason','retReason','e.g. damaged / exchanged')}<div class="field"><label for="retMethod">Refund method</label><select id="retMethod">${['Cash','bKash','Nagad'].map(m=>`<option ${m===payMethod(s)?'selected':''}>${m}</option>`).join('')}</select></div>${hasItems?'<label class="v6check"><input type="checkbox" id="retRestock" checked onchange="v6ReturnPreview('+s.id+')"> Return items to stock</label>':''}</div><div class="pusummary"><span>Credit note value</span><b id="retPreview">৳ 0</b></div><p class="v6note" id="retSummary"></p>${modalButtons('Save return')}`,()=>saveReturn(s.id));
  document.querySelectorAll('#modalContent .rqty').forEach(el=>el.oninput=()=>v6ReturnPreview(s.id));
  v6ReturnPreview(s.id);
}
window.returnSale=returnSale;
function returnPreviewValues(sale){
  const remain=round2(num(sale.total)-returnedCredit(sale.id)),hasItems=Array.isArray(sale.items)&&sale.items.length>0;
  if(!hasItems)return {total:round2(num(val('retAmount'))),qty:0,restock:false,lines:[]};
  const restock=!!$('retRestock')?.checked;const lines=[];let qty=0,raw=0,availTotal=0,rawAll=0;
  const rows=[...document.querySelectorAll('#modalContent .rqty')];
  for(const row of rows){
    const it=sale.items[Number(row.dataset.i)],prev=returnedQtyFor(sale.id,it.id),avail=Math.max(0,num(it.qty)-prev);
    availTotal+=avail;rawAll+=num(it.qty)*num(it.price);
    const q=Math.max(0,Math.min(avail,Math.floor(num(row.value))));
    if(q>0){lines.push({id:it.id,name:it.name,price:num(it.price),qty:q,restock});qty+=q;raw=round2(raw+q*num(it.price))}
  }
  let total=0;
  if(qty>0){if(availTotal>0&&qty===availTotal)total=remain;else{const f=rawAll>0?num(sale.total)/rawAll:1;total=round2(Math.min(remain,raw*f))}}
  return {total,qty,restock,lines};
}
function v6ReturnPreview(saleId){
  const sale=db.sales.find(x=>x.id===saleId);if(!sale)return;
  const pv=returnPreviewValues(sale),applied=Math.min(num(sale.due),pv.total),refund=round2(pv.total-applied);
  if($('retPreview'))$('retPreview').textContent=money(pv.total);
  if($('retSummary'))$('retSummary').textContent=pv.total>0?`Cancels ${money(applied)} of outstanding due · refund ${money(refund)} (${val('retMethod')||'Cash'})${pv.lines.length?` · ${pv.qty} unit(s)${pv.restock?' back to stock':''}`:''}.`:'Choose a quantity or enter an amount to see the credit value.';
}
window.v6ReturnPreview=v6ReturnPreview;
function saveReturn(saleId){
  const s=db.sales.find(x=>x.id===saleId);if(!s||s.void){toast('Invoice is not returnable');return}
  const remain=round2(num(s.total)-returnedCredit(s.id)),pv=returnPreviewValues(s);
  if(!(pv.total>0)){toast('Choose at least one item or enter a return amount');return}
  if(pv.total>remain+0.01){toast('Return value cannot exceed '+money(remain));return}
  const total=round2(Math.min(pv.total,remain)),applied=round2(Math.min(num(s.due),total)),refund=round2(total-applied);
  if(pv.qty>0&&pv.lines.reduce((n,l)=>n+l.qty,0)<=0){toast('Enter a return quantity');return}
  const method=val('retMethod')||payMethod(s),reason=val('retReason').trim()||'Customer return',date=val('retDate')||today();
  const rid=uid(),items=pv.lines.map(l=>({id:l.id,name:l.name,price:l.price,qty:l.qty,restock:pv.restock}));
  let cost=0;
  if(pv.restock)for(const it of items){const p=db.products.find(x=>x.id===it.id);if(p){p.stock+=it.qty;cost+=it.qty*num(p.cost);logMovement(p,it.qty,'sale-return',rid,`Return for invoice #${s.id}`)}}
  s.due=round2(num(s.due)-applied);
  adjustDue('customers',s.party,-applied);
  db.returns.unshift({id:rid,kind:'return',saleId:s.id,party:s.party,date,items,total,applied,refund,method,restock:pv.restock,cost:round2(cost),reason,at:nowISO(),user:userName()});
  persist();audit('Sales return',`Invoice #${s.id} · ${s.party} · credit ${money(total)} · refund ${money(refund)} (${method})${reason?' · '+reason:''}`);
  closeModal();renderAll();toast(`Return saved · ${money(total)} credit${refund>0?` · ${money(refund)} refund`:''}`);
}
window.voidSale=function(id){
  const s=db.sales.find(x=>x.id===id);if(!s){toast('Invoice not found');return}
  if(s.void){toast('Invoice is already void');return}
  const prior=db.returns.filter(r=>r.saleId===s.id&&!voidedSaleReturn(r));
  const remain=round2(num(s.total)-prior.reduce((n,r)=>n+num(r.total),0));
  const applied=round2(Math.min(num(s.due),Math.max(0,remain))),refund=round2(Math.max(0,remain)-applied);
  wideModal('Void invoice #'+s.id,`<div class="notice">Voiding reverses the remaining value of this invoice, returns the remaining items to stock and keeps the invoice in history marked <b>VOID</b>. Previously recorded returns for this invoice stay in the cash history.</div><table class="v6sum"><tr><td>Remaining invoice value</td><td>${money(Math.max(0,remain))}</td></tr><tr><td>Outstanding due cancelled</td><td>${money(applied)}</td></tr><tr class="total"><td>Refund to customer</td><td>${money(refund)}</td></tr></table><div class="formgrid" style="margin-top:12px"><div class="field"><label for="voidMethod">Refund method</label><select id="voidMethod">${['Cash','bKash','Nagad'].map(m=>`<option ${m===payMethod(s)?'selected':''}>${m}</option>`).join('')}</select></div>${field('Reason','voidReason','e.g. wrong entry / customer cancelled')}</div>${modalButtons('Void invoice')}`,()=>saveVoid(s.id));
};
function saveVoid(saleId){
  const s=db.sales.find(x=>x.id===saleId);if(!s||s.void)return;
  const method=val('voidMethod')||payMethod(s),reason=val('voidReason').trim()||'Voided';
  const prior=db.returns.filter(r=>r.saleId===s.id&&!voidedSaleReturn(r));
  const remain=round2(Math.max(0,num(s.total)-prior.reduce((n,r)=>n+num(r.total),0)));
  const applied=round2(Math.min(num(s.due),remain)),refund=round2(remain-applied);
  const rid=uid(),items=[];
  for(const it of s.items||[]){const q=Math.max(0,num(it.qty)-returnedQtyFor(s.id,it.id));if(q>0)items.push({id:it.id,name:it.name,price:it.price,qty:q,restock:true})}
  let cost=0;
  for(const it of items){const p=db.products.find(x=>x.id===it.id);if(p){p.stock+=it.qty;cost+=it.qty*num(p.cost);logMovement(p,it.qty,'sale-void',rid,`Void invoice #${s.id}`)}}
  for(const r of prior)r.saleVoided=true;
  s.due=0;s.void=true;s.voidAt=nowISO();s.voidReason=reason;s.voidReturnId=rid;
  adjustDue('customers',s.party,-applied);
  db.returns.unshift({id:rid,kind:'void',saleId:s.id,party:s.party,date:today(),items,total:remain,applied,refund,method,restock:true,cost:round2(cost),reason,at:nowISO(),user:userName()});
  persist();audit('Void invoice',`#${s.id} · ${s.party} · reversed ${money(remain)} · refund ${money(refund)} (${method}) · ${reason}`);
  closeModal();renderAll();toast(`Invoice #${s.id} voided${refund>0?` · ${money(refund)} refund`:''}`);
}
function voidSale(id){window.voidSale(id)}

/* ───────────────────────── Line-item purchases ───────────────────────── */
function purchaseLineHTML(pid){
  const p=db.products.find(x=>x.id===pid);
  const opts='<option value="">— Select product —</option>'+db.products.map(x=>`<option value="${x.id}" ${x.id===pid?'selected':''}>${esc(x.name)} · ${esc(x.sku||'')} (stock ${x.stock})</option>`).join('');
  return `<div class="puline"><select class="puProd" aria-label="Product" onchange="v6PurchaseProductChange(this)">${opts}</select><input class="puQty" type="number" min="1" step="1" value="1" aria-label="Quantity" oninput="v6PurchasePreview()"><input class="puCost" type="number" min="0" step="0.01" value="${p?num(p.cost):''}" aria-label="Unit cost" oninput="v6PurchasePreview()"><button type="button" class="rm" title="Remove line" aria-label="Remove line" onclick="this.closest('.puline').remove();v6PurchasePreview()">×</button></div>`;
}
function v6PurchaseProductChange(sel){
  const row=sel.closest('.puline'),p=db.products.find(x=>x.id===Number(sel.value));
  if(row&&p){const c=row.querySelector('.puCost');c.value=num(p.cost);if(!num(row.querySelector('.puQty').value))row.querySelector('.puQty').value=1}
  v6PurchasePreview();
}
function purchaseTotals(){
  let total=0;document.querySelectorAll('#pulines .puline').forEach(row=>{const q=Math.max(0,Math.floor(num(row.querySelector('.puQty').value))),c=Math.max(0,num(row.querySelector('.puCost').value));total+=q*c});
  return round2(total);
}
function v6PurchasePreview(){
  const total=purchaseTotals(),paid=Math.max(0,num(val('puPaid')));
  if($('puTotal'))$('puTotal').textContent=money(total);
  if($('puDue'))$('puDue').textContent=money(Math.max(0,round2(total-paid)));
}
window.v6PurchaseProductChange=v6PurchaseProductChange;window.v6PurchasePreview=v6PurchasePreview;
window.openPurchase=function(){
  if(!db.products.length){toast('Add at least one product before recording a purchase');return}
  const first=db.products[0];
  wideModal('Record purchase',`<div class="formgrid">${field('Supplier','puParty','Supplier / shop name')}${field('Date','puDate','','date',today())}<div class="field"><label for="puMethod">Payment method</label><select id="puMethod"><option>Cash</option><option>bKash</option><option>Nagad</option></select></div>${field('Amount paid now (৳)','puPaid','0','number',0)}</div><p class="v6note">Add the products received. Stock increases immediately and the product cost becomes a weighted average of old and new stock.</p><div class="pulinehead" style="margin-top:12px"><span>Product</span><span>Qty</span><span>Unit cost (৳)</span><span></span></div><div class="pulines" id="pulines">${purchaseLineHTML(first.id)}</div><button class="btn light mini" type="button" style="margin-top:8px" onclick="document.getElementById('pulines').insertAdjacentHTML('beforeend',purchaseLineHTML(0));v6PurchasePreview()">＋ Add line</button><div class="pusummary"><span>Purchase total · <span id="puDue">${money(0)}</span> due</span><b id="puTotal">${money(0)}</b></div>${modalButtons('Save purchase')}`,()=>savePurchase());
  const paid=$('puPaid');if(paid)paid.oninput=v6PurchasePreview;
  v6PurchasePreview();
};
window.purchaseLineHTML=purchaseLineHTML;
function savePurchase(){
  const party=val('puParty').trim();if(!party){toast('Supplier name is required');return}
  const date=val('puDate')||today(),method=val('puMethod')||'Cash',paid=round2(num(val('puPaid')));
  const lines=[];
  for(const row of document.querySelectorAll('#pulines .puline')){
    const pid=Number(row.querySelector('.puProd').value),qty=Math.floor(num(row.querySelector('.puQty').value)),cost=round2(num(row.querySelector('.puCost').value));
    if(!pid){if(qty>0&&row.querySelector('.puProd').selectedIndex>0){toast('Choose a product on every line');return}continue}
    const p=db.products.find(x=>x.id===pid);if(!p){toast('A selected product no longer exists');return}
    if(!Number.isInteger(qty)||qty<=0){toast('Enter a whole quantity for '+p.name);return}
    if(cost<0){toast('Cost cannot be negative');return}
    lines.push({p,qty,cost});
  }
  if(!lines.length){toast('Add at least one product line');return}
  const total=round2(lines.reduce((n,l)=>n+l.qty*l.cost,0));
  if(!(total>0)){toast('Purchase total must be greater than zero');return}
  if(paid<0||paid>total){toast('Paid must be between 0 and the total');return}
  const id=uid(),due=round2(total-paid),items=lines.map(l=>({id:l.p.id,name:l.p.name,sku:l.p.sku||'',qty:l.qty,cost:l.cost}));
  for(const l of lines){
    const p=l.p,oldStock=p.stock,oldCost=num(p.cost);
    p.cost=round2(oldStock>0?((oldStock*oldCost)+(l.qty*l.cost))/(oldStock+l.qty):l.cost);
    p.stock=oldStock+l.qty;
    logMovement(p,l.qty,'purchase',id,`Purchase from ${party} @ ${money(l.cost)}`);
  }
  let sp=person('suppliers',party);
  if(!sp){sp={id:uid(),name:party,phone:'',address:'',due:0};db.suppliers.push(sp)}
  sp.due=round2(num(sp.due)+due);
  db.purchases.unshift({id,party,date,total,paid,due,items,discount:0,method,got:paid,at:nowISO(),user:userName(),v6:true});
  persist();audit('Purchase',`#${id} · ${party} · ${money(total)} · paid ${money(paid)} (${method}) · ${lines.reduce((n,l)=>n+l.qty,0)} unit(s)`);
  closeModal();renderAll();toast('Purchase saved · stock and cost updated');
}
window.viewPurchase=function(id){
  const p=db.purchases.find(x=>x.id===id);if(!p){toast('Purchase not found');return}
  const sp=person('suppliers',p.party),items=p.items||[];
  const rows=items.length?items.map(it=>`<tr><td>${esc(it.name)}${it.sku?`<br><small>${esc(it.sku)}</small>`:''}</td><td class="num">${it.qty}</td><td class="num">${money(it.cost)}</td><td class="num">${money(num(it.qty)*num(it.cost))}</td></tr>`).join(''):`<tr><td>Supplier bill</td><td class="num">1</td><td class="num">${money(p.total)}</td><td class="num">${money(p.total)}</td></tr>`;
  wideModal('Purchase #'+p.id,`<div class="v6card"><div class="ledgerhead"><div><h4>${esc(p.party)}</h4><small>${esc(p.date)} · ${esc(payMethod(p))} · ${items.length||1} line(s)</small></div><span class="pill ${num(p.due)>0?'due':''}">${num(p.due)>0?'DUE':'PAID'}</span></div><div class="tablewrap"><table class="v6table"><thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Unit cost</th><th class="num">Amount</th></tr></thead><tbody>${rows}</tbody></table></div><table class="v6sum" style="margin-top:8px"><tr class="total"><td>Total</td><td>${money(p.total)}</td></tr><tr><td>Paid</td><td>${money(p.paid)}</td></tr><tr><td>Due</td><td>${money(p.due)}</td></tr></table>${items.length?'<p class="v6note">Line items and stock/cost effects are recorded for purchases entered from v6 onward. Older purchases remain as bill totals.</p>':''}</div><div class="modalactions">${sp&&num(sp.due)>0?`<button class="btn mini green" type="button" onclick="pay('suppliers',${sp.id})">Record payment</button>`:''}${sp?`<button class="btn mini light" type="button" onclick="openLedger('suppliers',${sp.id})">Supplier ledger</button>`:''}<button class="btn mini light" type="button" onclick="closeModal()">Close</button></div>`);
};

/* ───────────────────────── Payments, expenses & shop settings ───────────────────────── */
window.v6ApplyCustomerPayment=function(c,amount,method='Cash',note='',date=''){
  const a=round2(num(amount));if(!(a>0))return false;
  let r=a;const allocations=[];
  for(const s of [...db.sales].reverse()){
    if(r<=0.001)break;
    if(s.void||num(s.due)<=0||!same(s.party,c.name))continue;
    const m=round2(Math.min(r,num(s.due)));s.due=round2(num(s.due)-m);s.paid=round2(num(s.paid)+m);r=round2(r-m);allocations.push({saleId:s.id,amount:m});
  }
  if(r>0.009)allocations.push({saleId:null,amount:round2(r)});
  c.due=Math.max(0,round2(num(c.due)-a));
  db.collections.unshift({id:uid(),v6:true,date:date||today(),amount:a,party:c.name,partyId:c.id,method:method||'Cash',note:note||'',allocations,at:nowISO(),user:userName()});
  return true;
};
window.v6ApplySupplierPayment=function(s,amount,method='Cash',note='',date=''){
  const a=round2(num(amount));if(!(a>0))return false;
  let r=a;const allocations=[];
  for(const p of [...db.purchases].reverse()){
    if(r<=0.001)break;
    if(num(p.due)<=0||!same(p.party,s.name))continue;
    const m=round2(Math.min(r,num(p.due)));p.due=round2(num(p.due)-m);p.paid=round2(num(p.paid)+m);r=round2(r-m);allocations.push({saleId:p.id,amount:m});
  }
  if(r>0.009)allocations.push({saleId:null,amount:round2(r)});
  s.due=Math.max(0,round2(num(s.due)-a));
  db.supplierPayments.unshift({id:uid(),v6:true,date:date||today(),amount:a,party:s.name,partyId:s.id,method:method||'Cash',note:note||'',allocations,at:nowISO(),user:userName()});
  return true;
};
window.pay=function(type,id){
  const x=db[type]?.find(a=>a.id===id);if(!x){toast('Record not found');return}
  if(!(num(x.due)>0)){toast('No outstanding balance');return}
  const isCust=type==='customers';
  modal('Record payment',`<div class="formgrid">${field('Amount (৳)','amt','','number',x.due)}<div class="field"><label for="payMethod">Payment method</label><select id="payMethod"><option>Cash</option><option>bKash</option><option>Nagad</option></select></div>${field('Payment date','payDate','','date',today())}${field('Note (optional)','payNote','e.g. bKash TrxID')}</div><div class="notice" style="margin-top:12px">Outstanding ${isCust?'receivable':'payable'} for <b>${esc(x.name)}</b>: ${money(x.due)}. ${isCust?'The payment is applied to the oldest due invoices first.':'The payment is applied to the oldest due purchases first.'}</div>${modalButtons('Save payment')}`,()=>{
    const a=round2(num(val('amt')));if(!(a>0)||a>num(x.due)+0.001){toast('Enter an amount up to '+money(x.due));return}
    const method=val('payMethod')||'Cash',note=val('payNote').trim(),payDate=val('payDate')||today();
    const ok=isCust?v6ApplyCustomerPayment(x,a,method,note,payDate):v6ApplySupplierPayment(x,a,method,note,payDate);
    if(!ok){toast('Enter a valid payment amount');return}
    persist();audit('Payment',`${isCust?'Customer':'Supplier'} · ${x.name} · ${money(a)} (${method}) · ${payDate}${note?' · '+note:''}`);
    closeModal();renderAll();toast('Payment recorded');
  });
};
window.openExpense=function(){
  modal('Add expense',`<div class="formgrid">${field('Expense name','ename','e.g. Electricity bill')}${field('Category','ecat','Rent / Delivery / Utility')}${field('Amount (৳)','eamount','0','number')}${field('Date','edate','','date',today())}<div class="field"><label for="emethod">Paid from</label><select id="emethod"><option>Cash</option><option>bKash</option><option>Nagad</option></select></div></div>${modalButtons('Save expense')}`,()=>{
    if(!val('ename').trim()||!(+val('eamount')>0)){toast('Enter expense and amount');return}
    const x={name:val('ename').trim(),cat:val('ecat'),date:val('edate')||today(),amount:round2(num(val('eamount'))),method:val('emethod')||'Cash'};
    db.expenses.unshift(x);audit('Expense',`${x.name} · ${money(x.amount)} (${x.method})`);
    persist();closeModal();renderAll();toast('Expense saved');
  });
};
window.settings=function(){
  modal('Settings · সেটিংস',`<div class="formgrid">${field('Shop name','sn','','text',localStorage.getItem('dkShop')||'')}${field('Phone','sp','01XXXXXXXXX','text',localStorage.getItem('dkPhone')||'')}${field('Address','sa','Shop address, city','text',localStorage.getItem('dkAddr')||'')}${field('bKash number','bk','01XXXXXXXXX','text',localStorage.getItem('dkbKash')||'')}${field('Nagad number','ng','01XXXXXXXXX','text',localStorage.getItem('dkNagad')||'')}</div><p class="v6note">These details appear on invoices, receipts, statements and barcode labels. They are stored only on this device.</p>${modalButtons()}`,()=>{
    for(const [k,i] of [['dkShop','sn'],['dkPhone','sp'],['dkAddr','sa'],['dkbKash','bk'],['dkNagad','ng']])localStorage.setItem(k,val(i).trim());
    closeModal();renderAll();toast('Settings saved');
  });
};

/* ───────────────────────── Customer & supplier ledgers ───────────────────────── */
function ledgerRows(type,pr){
  const isCust=type==='customers',rows=[];
  if(isCust){
    const sales=db.sales.filter(s=>!s.void&&same(s.party,pr.name)),saleIds=new Set(sales.map(s=>s.id));
    const allocBySale=new Map();
    for(const c of db.collections){if(c.v6!==true)continue;for(const al of c.allocations||[])if(al.saleId!=null)allocBySale.set(al.saleId,round2(num(allocBySale.get(al.saleId))+num(al.amount)))}
    const doneRets=new Set();
    for(const s of sales){
      const got=num(s.got!==undefined?s.got:s.paid),alloc=num(allocBySale.get(s.id)),extra=round2(num(s.paid)-got-alloc);
      rows.push({date:s.date,order:1,desc:`Invoice #${s.id} · ${payMethod(s)}`,debit:round2(num(s.total)),credit:got});
      if(extra>0.009)rows.push({date:s.date,order:2,desc:`Payments recorded earlier · #${s.id}`,debit:0,credit:extra});
      for(const r of db.returns){
        if(r.saleId!==s.id)continue;
        doneRets.add(r.id);
        if(voidedSaleReturn(r))continue;
        rows.push({date:r.date,order:3,desc:`Sales return #${r.id}${r.reason?' · '+r.reason:''}`,debit:0,credit:round2(num(r.total))});
        if(num(r.refund)>0)rows.push({date:r.date,order:4,desc:`Cash refund · ${r.method||'Cash'}`,debit:round2(num(r.refund)),credit:0});
      }
    }
    // Returns tied to invoices that are no longer normal active sales are skipped above; ignore voided ones.
    for(const c of db.collections){
      if(c.v6!==true||!same(c.party,pr.name))continue;
      let un=round2(num(c.amount));
      for(const al of c.allocations||[]){
        const amt=round2(num(al.amount));
        if(al.saleId!=null&&saleIds.has(al.saleId)){rows.push({date:c.date,order:5,desc:`Payment received · ${c.method||'Cash'}${c.note?' · '+c.note:''}`,debit:0,credit:amt});un=round2(un-amt)}
      }
      if(un>0.009)rows.push({date:c.date,order:5,desc:`Payment on account · ${c.method||'Cash'}${c.note?' · '+c.note:''}`,debit:0,credit:un});
    }
  }else{
    const purchases=db.purchases.filter(p=>same(p.party,pr.name)),pIds=new Set(purchases.map(p=>p.id));
    const allocByP=new Map();
    for(const sp of db.supplierPayments){if(sp.v6!==true)continue;for(const al of sp.allocations||[])if(al.saleId!=null)allocByP.set(al.saleId,round2(num(allocByP.get(al.saleId))+num(al.amount)))}
    for(const p of purchases){
      const got=num(p.got!==undefined?p.got:p.paid),alloc=num(allocByP.get(p.id)),extra=round2(num(p.paid)-got-alloc);
      rows.push({date:p.date,order:1,desc:`Purchase #${p.id} · ${payMethod(p)}`,debit:got,credit:round2(num(p.total))});
      if(extra>0.009)rows.push({date:p.date,order:2,desc:`Payments recorded earlier · #${p.id}`,debit:extra,credit:0});
    }
    for(const sp of db.supplierPayments){
      if(sp.v6!==true||!same(sp.party,pr.name))continue;
      let un=round2(num(sp.amount));
      for(const al of sp.allocations||[]){
        const amt=round2(num(al.amount));
        if(al.saleId!=null&&pIds.has(al.saleId)){rows.push({date:sp.date,order:5,desc:`Payment made · ${sp.method||'Cash'}${sp.note?' · '+sp.note:''}`,debit:amt,credit:0});un=round2(un-amt)}
      }
      if(un>0.009)rows.push({date:sp.date,order:5,desc:`Payment on account · ${sp.method||'Cash'}${sp.note?' · '+sp.note:''}`,debit:un,credit:0});
    }
  }
  rows.sort((a,b)=>String(a.date).localeCompare(String(b.date))||a.order-b.order);
  const net=round2(rows.reduce((n,r)=>n+(isCust?r.debit-r.credit:r.credit-r.debit),0));
  const diff=round2(num(pr.due)-net);
  if(Math.abs(diff)>0.009){
    const d=rows.length?rows[0].date:today();
    rows.unshift(isCust
      ?{date:d,order:0,desc:'Opening / balance adjustment',debit:diff>0?diff:0,credit:diff<0?-diff:0}
      :{date:d,order:0,desc:'Opening / balance adjustment',debit:diff<0?-diff:0,credit:diff>0?diff:0});
  }
  let bal=0;rows.forEach(r=>{bal=round2(bal+(isCust?r.debit-r.credit:r.credit-r.debit));r.balance=bal});
  return rows;
}
function ledgerTableHTML(type,rows,opts={}){
  if(!rows.length)return '<div class="v6empty">No ledger entries yet</div>';
  return `<div class="tablewrap"><table class="v6table compact ledgertable"><thead><tr><th>Date</th><th>Description</th><th class="num">Debit</th><th class="num">Credit</th><th class="num">Balance</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.date)}</td><td>${esc(r.desc)}</td><td class="num">${r.debit?money(r.debit):'—'}</td><td class="num">${r.credit?money(r.credit):'—'}</td><td class="num"><b>${money(r.balance)}</b></td></tr>`).join('')}</tbody></table></div>${opts.foot||''}`;
}
function openLedger(type,id){
  const isCust=type==='customers',pr=db[type]?.find(x=>x.id===id);if(!pr){toast('Record not found');return}
  const rows=ledgerRows(type,pr),title=isCust?'Customer ledger':'Supplier ledger';
  wideModal(title+' · '+pr.name,`<div class="ledgerhead"><div><h4>${esc(pr.name)}</h4><small>${esc(pr.phone||'No phone')}${pr.address?' · '+esc(pr.address):''}</small></div><div class="ledgerclose">${isCust?'Closing receivable':'Closing payable'}: ${money(pr.due)}</div></div>${ledgerTableHTML(type,rows)}<p class="v6note">Balance movement: debit increases what the customer owes; credit reduces it. For suppliers, a purchase increases payable and a payment reduces it.</p><div class="modalactions"><button class="btn mini" type="button" onclick="printStatement('${type}',${pr.id})">🖨 Print / PDF statement</button><button class="btn mini light" type="button" onclick="downloadStatementCSV('${type}',${pr.id})">⇩ CSV</button><button class="btn mini light" type="button" onclick="closeModal()">Close</button></div>`);
}
window.openLedger=openLedger;
function statementHTML(type,pr,rows){
  const s=shopInfo(),isCust=type==='customers';
  const css=`*{box-sizing:border-box}body{font-family:${DOC_FONT};margin:0;color:#14201f;font-size:12px;line-height:1.5}.page{max-width:820px;margin:0 auto;padding:24px 30px}.head{display:flex;justify-content:space-between;border-bottom:4px solid #17655f;padding-bottom:12px;gap:16px}.sname{font-size:22px;font-weight:800;line-height:1.2}.muted{color:#63736f;font-size:11px}.title{text-align:right}.title h1{margin:0;font-size:23px;letter-spacing:1.5px;color:#17655f}.party{background:#f5f8f7;border-radius:11px;padding:12px 14px;margin:16px 0;display:flex;justify-content:space-between;gap:14px}.party small{display:block;color:#63736f;font-size:9px;font-weight:800;letter-spacing:.6px;text-transform:uppercase}.party b{font-size:15px}.due{text-align:right;font-size:16px;font-weight:800;color:#17655f}table{width:100%;border-collapse:collapse}th{background:#17655f;color:#fff;text-align:left;padding:8px;font-size:10px;text-transform:uppercase;letter-spacing:.4px}td{padding:8px;border-bottom:1px solid #e3eae8;vertical-align:top}.num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.total td{font-weight:800;border-top:2px solid #17655f;font-size:14px}.foot{margin-top:22px;display:flex;justify-content:space-between;gap:16px;border-top:1px solid #dbe5e2;padding-top:10px;font-size:10px;color:#63736f}@page{size:A4;margin:10mm}@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}.page{padding:8mm 6mm}}`;
  return `<!doctype html><html lang="bn"><head><meta charset="utf-8"><title>${isCust?'Customer':'Supplier'} statement · ${esc(pr.name)}</title><style>${css}</style></head><body><div class="page"><div class="head"><div><div class="sname">${esc(s.name)}</div><div class="muted">${s.addr?esc(s.addr)+'<br>':''}${s.phone?'📞 '+esc(s.phone):''}</div></div><div class="title"><h1>${isCust?'STATEMENT':'STATEMENT'}</h1><div class="muted">${isCust?'হিসাব বিবরণী · Receivable':'হিসাব বিবরণী · Payable'}</div><div class="muted">Date: ${today()}</div></div></div><div class="party"><div><small>${isCust?'Customer · কাস্টমার':'Supplier · সাপ্লায়ার'}</small><b>${esc(pr.name)}</b><div class="muted">${esc(pr.phone||'')}${pr.address?' · '+esc(pr.address):''}</div></div><div><small>${isCust?'Closing receivable · পাওনা':'Closing payable · দেনা'}</small><div class="due">${money(pr.due)}</div></div></div><table><thead><tr><th>Date · তারিখ</th><th>Description · বিবরণ</th><th class="num">Debit · ডেবিট</th><th class="num">Credit · ক্রেডিট</th><th class="num">Balance · স্থিতি</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.date)}</td><td>${esc(r.desc)}</td><td class="num">${r.debit?money(r.debit):'—'}</td><td class="num">${r.credit?money(r.credit):'—'}</td><td class="num"><b>${money(r.balance)}</b></td></tr>`).join('')}</tbody></table><div class="foot"><div>${s.bkash?'bKash: '+esc(s.bkash)+' · ':''}${s.nagad?'Nagad: '+esc(s.nagad):''}</div><div>Computer-generated statement · কম্পিউটারে তৈরি হিসাব</div></div></div></body></html>`;
}
function printStatement(type,id){
  const pr=db[type]?.find(x=>x.id===id);if(!pr){toast('Record not found');return}
  printDoc(statementHTML(type,pr,ledgerRows(type,pr)));audit('Print statement',`${type==='customers'?'Customer':'Supplier'} · ${pr.name}`);
}
function downloadStatementCSV(type,id){
  const pr=db[type]?.find(x=>x.id===id);if(!pr)return;
  const rows=[['Date','Description','Debit','Credit','Balance'],...ledgerRows(type,pr).map(r=>[r.date,r.desc,r.debit,r.credit,r.balance])];
  const csv=rows.map(r=>r.map(v=>'"'+String(v??'').replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')+'"').join(',')).join('\n');
  save('statement-'+String(pr.name).replace(/[^a-z0-9]+/gi,'-').toLowerCase()+'.csv','\ufeff'+csv,'text/csv');toast('Statement CSV exported');
}
window.printStatement=printStatement;window.downloadStatementCSV=downloadStatementCSV;

/* ───────────────────────── Daily cash reconciliation ───────────────────────── */
const METHODS=['Cash','bKash','Nagad'];
function cashDetail(date){
  const d={};METHODS.forEach(m=>d[m]={sales:0,collections:0,purchases:0,supplierPayments:0,refunds:0,expenses:0});
  const bucket=m=>METHODS.includes(m)?m:'Cash';
  for(const s of db.sales)if(s.date===date)d[bucket(s.method)].sales=round2(d[bucket(s.method)].sales+num(s.got!==undefined?s.got:s.paid));
  for(const c of db.collections)if(c.v6===true&&c.date===date)d[bucket(c.method)].collections=round2(d[bucket(c.method)].collections+num(c.amount));
  for(const p of db.purchases)if(p.date===date)d[bucket(p.method)].purchases=round2(d[bucket(p.method)].purchases+num(p.got!==undefined?p.got:p.paid));
  for(const sp of db.supplierPayments)if(sp.v6===true&&sp.date===date)d[bucket(sp.method)].supplierPayments=round2(d[bucket(sp.method)].supplierPayments+num(sp.amount));
  for(const r of db.returns)if(r.date===date&&num(r.refund)>0)d[bucket(r.method)].refunds=round2(d[bucket(r.method)].refunds+num(r.refund));
  for(const e of db.expenses)if(e.date===date)d[bucket(e.method)].expenses=round2(d[bucket(e.method)].expenses+num(e.amount));
  return d;
}
function cashOpening(date){
  const ex=db.closings.find(c=>c.date===date);if(ex)return num(ex.opening);
  const prev=db.closings.filter(c=>c.date<date).sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0];
  return prev?num(prev.counted):0;
}
function v6CashSummary(date,openingOverride){
  const d=cashDetail(date),opening=openingOverride===undefined?cashOpening(date):round2(num(openingOverride));
  const byMethod={};METHODS.forEach(m=>{const x=d[m],net=round2(x.sales+x.collections-x.purchases-x.supplierPayments-x.refunds-x.expenses);byMethod[m]={inflow:round2(x.sales+x.collections),outflow:round2(x.purchases+x.supplierPayments+x.refunds+x.expenses),net}});
  return {date,opening,detail:d,byMethod,netCash:byMethod.Cash.net,expectedCash:round2(opening+byMethod.Cash.net)};
}
window.v6CashSummary=v6CashSummary;
let ccState=null;
window.openCashClose=function(date){
  date=(date||today()).slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(date)){toast('Choose a valid date');return}
  const existing=db.closings.find(c=>c.date===date);
  const opening=existing?num(existing.opening):cashOpening(date);
  const counted=existing?num(existing.counted):null;
  const summary=v6CashSummary(date,opening),c=summary.detail.Cash;
  const digital=METHODS.filter(m=>m!=='Cash').map(m=>`<div class="ccrow"><span>${m} net</span><b>${money(summary.byMethod[m].net)}</b></div>`).join('');
  wideModal('Cash closing · ক্যাশ মিলানো',`<div class="formgrid">${field('Closing date','ccDate','','date',date)}${field('Opening cash float (৳)','ccOpening','0','number',opening)}</div>${existing?'<div class="notice" style="margin-top:12px">A closing for this date already exists. Saving will update it.</div>':''}<div class="cashgrid"><div class="cashbox"><h4>Cash drawer · নগদ</h4><div class="ccrow"><span>Sales received</span><b>+${money(c.sales)}</b></div><div class="ccrow"><span>Customer payments</span><b>+${money(c.collections)}</b></div><div class="ccrow"><span>Purchases paid</span><b>−${money(c.purchases)}</b></div><div class="ccrow"><span>Supplier payments</span><b>−${money(c.supplierPayments)}</b></div><div class="ccrow"><span>Refunds paid</span><b>−${money(c.refunds)}</b></div><div class="ccrow"><span>Expenses paid</span><b>−${money(c.expenses)}</b></div><div class="ccrow total"><span>Net cash movement</span><b>${money(summary.netCash)}</b></div><div class="ccrow total"><span>Expected drawer cash</span><b id="ccExpected">${money(summary.expectedCash)}</b></div></div><div class="cashbox"><h4>Digital wallets · মোবাইল ওয়ালেট</h4>${digital}<div class="ccrow" style="border-top:1px solid var(--line);margin-top:4px;padding-top:9px"><span><b>Counted cash in drawer (৳)</b></span></div>${field('','ccCounted','Enter counted cash','number',counted===null?'':counted)}<p class="v6note">Count all notes and coins in the drawer, then enter the total. Difference = counted − expected. If expected is negative, enter the opening float you started the day with.</p><div class="ccrow total"><span>Difference</span><b class="variance" id="ccDiff">—</b></div></div></div><div class="field" style="margin-top:12px"><label for="ccNote">Note (optional)</label><input id="ccNote" placeholder="e.g. small change shortage / owner withdrawal" value="${esc(existing?.note||'')}"></div>${modalButtons('Save closing')}`,()=>saveCashClose());
  ccState={date,detail:summary.detail,netCash:summary.netCash,existingId:existing?.id||null};
  window.__ccNet=summary.netCash;
  const o=$('ccOpening'),cnt=$('ccCounted'),d=$('ccDate');
  if(d)d.onchange=()=>openCashClose(d.value);
  if(o)o.oninput=ccPreview;if(cnt)cnt.oninput=ccPreview;
  ccPreview();
};
function ccPreview(){
  if(!$('ccExpected'))return;
  const open=Math.max(0,num(val('ccOpening'))),net=num(window.__ccNet),exp=round2(open+net);
  $('ccExpected').textContent=money(exp);
  const raw=val('ccCounted'),diffEl=$('ccDiff');
  if(raw===''||raw===null){diffEl.textContent='—';diffEl.className='variance';return}
  const diff=round2(num(raw)-exp);
  diffEl.textContent=(diff>0?'+':'')+money(diff)+(diff===0?' · balanced':'');
  diffEl.className='variance '+(diff===0?'ok':'bad');
}
function saveCashClose(){
  if(!ccState){toast('Reopen the closing form');return}
  if(val('ccCounted')===''||val('ccCounted')===null){toast('Enter the counted cash in the drawer');return}
  const date=(val('ccDate')||ccState.date).slice(0,10),opening=round2(num(val('ccOpening'))),counted=round2(num(val('ccCounted')));
  if(opening<0||counted<0){toast('Amounts cannot be negative');return}
  const summary=v6CashSummary(date,opening),expected=summary.expectedCash,variance=round2(counted-expected),note=val('ccNote').trim();
  const rec={id:ccState.existingId||uid(),date,opening,counted,expected,variance,note,byMethod:summary.byMethod,closedAt:nowISO(),user:userName()};
  db.closings=db.closings.filter(c=>c.date!==date);
  db.closings.unshift(rec);
  db.closings.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  persist();audit('Cash closing',`${date} · expected ${money(expected)} · counted ${money(counted)} · difference ${money(variance)}${note?' · '+note:''}`);
  closeModal();renderAll();toast(variance===0?'Cash closing saved · balanced':`Cash closing saved · ${variance>0?'over':'short'} ${money(Math.abs(variance))}`);
}

/* ───────────────────────── Activity log & device storage panels ───────────────────────── */
function openAudit(){
  const rows=db.audit.slice(0,150);
  wideModal('Activity log · কার্যকলাপ',`<p class="v6note" style="margin-top:0">Every v6 business action is stamped with the local user and time. This log stays on this device.</p><div class="tablewrap"><table class="v6table compact"><thead><tr><th>When</th><th>User</th><th>Action</th><th>Detail</th></tr></thead><tbody>${rows.map(a=>`<tr><td>${esc(String(a.at||a.date||'').replace('T',' ').slice(0,16))}</td><td>${esc(a.user||'—')}</td><td><span class="v6tag">${esc(a.action||'')}</span></td><td>${esc(a.detail||'')}</td></tr>`).join('')||'<tr><td colspan="4" class="v6empty">No activity yet</td></tr>'}</tbody></table></div><div class="modalactions"><button class="btn mini light" type="button" onclick="exportAuditCSV()">⇩ Export CSV</button><button class="btn mini light" type="button" onclick="closeModal()">Close</button></div>`);
}
window.openAudit=openAudit;
window.exportAuditCSV=function(){
  const rows=[['Time','Date','User','Action','Detail'],...db.audit.map(a=>[a.at||'',a.date||'',a.user||'',a.action||'',a.detail||''])];
  const csv=rows.map(r=>r.map(v=>'"'+String(v??'').replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')+'"').join(',')).join('\n');
  save('dokan-khata-activity.csv','\ufeff'+csv,'text/csv');toast('Activity CSV exported');
};
const fmtBytes=n=>{n=Number(n)||0;if(n<1024)return n+' B';if(n<1048576)return (n/1024).toFixed(1)+' KB';return (n/1048576).toFixed(2)+' MB'};
window.openStorage=function(){
  const body=`<div id="v6storeBody"><p class="v6note" style="margin-top:0">Checking device storage…</p></div><div class="modalactions"><button class="btn mini" type="button" onclick="save('dokan-khata-backup.json',JSON.stringify(db),'application/json')">⇩ Export backup</button><button class="btn mini light" type="button" onclick="document.getElementById('v6restoreInput').click()">Restore from file</button><button class="btn mini light" type="button" onclick="restoreDeviceBackup()">Restore latest device copy</button><button class="btn mini light" type="button" onclick="closeModal()">Close</button><input type="file" id="v6restoreInput" accept=".json,application/json" hidden onchange="restore(this.files[0])"></div>`;
  wideModal('Device backup & storage',body);
  const paint=info=>{
    const el=$('v6storeBody');if(!el)return;
    const pct=Math.min(100,Math.max(0,info.localBytes/5242880*100));
    const hist=(info.history||[]).length;
    el.innerHTML=`<div class="v6grid" style="margin-top:0"><div class="v6card"><h4>Local storage (fast copy)</h4><b>${fmtBytes(info.localBytes)}</b> <small style="color:var(--muted)">of ~5 MB browser limit</small><div class="storagebar"><i style="width:${pct.toFixed(1)}%"></i></div><p>${pct>80?'Close to the limit. IndexedDB mirror keeps saving larger data.':'Used by the synchronous local copy of your shop.'}</p></div><div class="v6card"><h4>Device backup (IndexedDB mirror)</h4><b>${info.supported?'Active':'Not available in this browser'}</b>${info.supported?`<p>${info.lastSaved?'Last saved: '+esc(new Date(info.lastSaved).toLocaleString()):'No device snapshot yet'}${hist?' · '+hist+' recent version(s) retained':''}${info.pending?' · saving…':''}${info.error?' · '+esc(info.error):''}</p>`:'<p>Data still works in localStorage, but automatic mirroring needs IndexedDB.</p>'}</div></div><dl class="v6kv"><dt>Products</dt><dd>${db.products.length}</dd><dt>Sales / purchases</dt><dd>${db.sales.length} / ${db.purchases.length}</dd><dt>Returns / payments</dt><dd>${db.returns.length} / ${db.collections.length+db.supplierPayments.length}</dd><dt>Stock movements / activity</dt><dd>${db.movements.length} / ${db.audit.length}</dd><dt>Schema</dt><dd>v${db.schemaVersion||6} ${window.dkStore?'· storage.js loaded':'· storage.js missing'}</dd></dl>`;
  };
  if(window.dkStore&&dkStore.info)dkStore.info().then(paint).catch(e=>paint({supported:false,localBytes:0,error:String(e),history:[]}));
  else paint({supported:false,localBytes:0,history:[]});
};
window.restoreDeviceBackup=function(){
  if(!window.dkStore||!dkStore.supported){toast('Device backup is not available in this browser');return}
  modal('Restore latest device copy?',`<p>This replaces the shop currently in localStorage with the newest IndexedDB snapshot and reloads the app.</p>${modalButtons('Restore & reload')}`,async()=>{
    try{
      const rec=await dkStore.load();if(!rec||!rec.json){toast('No device snapshot found');return}
      const d=JSON.parse(rec.json);if(!d||!Array.isArray(d.products))throw new Error('invalid');d.updatedAt=Date.now();
      localStorage.setItem(KEY,JSON.stringify(d));dkStore.save(d);await dkStore.flush();
      closeModal();location.reload();
    }catch(e){toast('Could not restore device copy: '+(e.message||e))}
  });
};
window.restore=async function(f){
  if(!f)return;
  try{
    const d=JSON.parse(await f.text());
    if(!d||typeof d!=='object'||!Array.isArray(d.products))throw new Error('invalid');
    for(const k of ARRAYS)if(d[k]!==undefined&&!Array.isArray(d[k]))throw new Error('invalid');
    d.updatedAt=Date.now();
    localStorage.setItem(KEY,JSON.stringify(d));
    if(window.dkStore){dkStore.save(d);await dkStore.flush()}
    location.reload();
  }catch(e){toast('Invalid backup file')}
};

/* ───────────────────────── Reports ───────────────────────── */
function setStat(id,val){const el=$(id);if(el)el.textContent=money(val)}
function setCardLabel(id,txt){const c=$(id)?.closest('.card'),h=c?.querySelector('.stathead');if(!h)return;if(h.firstChild&&h.firstChild.nodeType===3)h.firstChild.textContent=txt+' ';else h.insertBefore(document.createTextNode(txt+' '),h.firstChild)}
window.renderReports=function(){
  const active=db.sales.filter(s=>!s.void),rets=activeReturns();
  const gross=round2(sum(active,'total')),returnsTotal=round2(sum(rets,'total')),netSales=round2(gross-returnsTotal);
  const purchases=round2(sum(db.purchases,'total')),expenses=round2(sum(db.expenses,'amount'));
  const cogsActive=round2(active.reduce((n,s)=>n+saleCost(s),0)),cogsReturned=round2(rets.reduce((n,r)=>n+num(r.cost),0));
  const cogs=round2(Math.max(0,cogsActive-cogsReturned)),grossProfit=round2(netSales-cogs),netProfit=round2(grossProfit-expenses);
  setStat('rSales',netSales);setStat('rPurchases',purchases);setStat('rExpenses',expenses);setStat('rNet',netProfit);
  setCardLabel('rSales','Net sales');setCardLabel('rPurchases','Purchases');setCardLabel('rExpenses','Expenses');setCardLabel('rNet','Est. net profit');
  const dueCust=round2(sum(db.customers,'due')),dueSup=round2(sum(db.suppliers,'due'));
  const stockCost=round2(db.products.reduce((n,p)=>n+num(p.stock)*num(p.cost),0)),stockRetail=round2(db.products.reduce((n,p)=>n+num(p.stock)*num(p.price),0));
  const out=db.products.filter(p=>num(p.stock)<=0).length,low=db.products.filter(p=>num(p.stock)>0&&num(p.stock)<10).length;
  const topMap=new Map();
  for(const s of active)for(const it of s.items||[]){const k=it.id??it.name,o=topMap.get(k)||{name:it.name,qty:0,value:0};o.qty+=num(it.qty);o.value=round2(o.value+num(it.qty)*num(it.price));topMap.set(k,o)}
  const top=[...topMap.values()].sort((a,b)=>b.value-a.value).slice(0,6);
  const lowList=[...db.products].filter(p=>num(p.stock)<10).sort((a,b)=>num(a.stock)-num(b.stock)).slice(0,7);
  const recentRet=[...db.returns].sort((a,b)=>num(b.id)-num(a.id)).slice(0,5);
  const closes=[...db.closings].sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.closedAt||'').localeCompare(String(a.closedAt||''))).slice(0,5);
  const recentAudit=db.audit.slice(0,6);
  const todayCash=v6CashSummary(today(),0);
  const row=(l,v,cls='')=>`<tr class="${cls}"><td>${l}</td><td>${money(v)}</td></tr>`;
  const topHTML=top.length?`<table class="v6table compact"><thead><tr><th>Product</th><th class="num">Qty sold</th><th class="num">Sales</th></tr></thead><tbody>${top.map(t=>`<tr><td>${esc(t.name)}</td><td class="num">${t.qty}</td><td class="num">${money(t.value)}</td></tr>`).join('')}</tbody></table>`:'<div class="v6empty">No line-item sales recorded yet</div>';
  const lowHTML=lowList.length?`<table class="v6table compact"><thead><tr><th>Low stock product</th><th class="num">Stock</th><th class="num">Cost</th><th class="num">Price</th></tr></thead><tbody>${lowList.map(p=>`<tr><td>${esc(p.name)}<br><small style="color:var(--muted)">${esc(p.sku||'')}</small></td><td class="num"><span class="pill ${num(p.stock)<=0?'low':'due'}">${p.stock}</span></td><td class="num">${money(p.cost)}</td><td class="num">${money(p.price)}</td></tr>`).join('')}</tbody></table>`:'<div class="v6empty">All products have 10 or more units</div>';
  const retHTML=recentRet.length?`<table class="v6table compact"><thead><tr><th>Date</th><th>Type</th><th>Invoice</th><th>Party</th><th class="num">Credit</th><th class="num">Refund</th></tr></thead><tbody>${recentRet.map(r=>`<tr><td>${esc(r.date)}</td><td>${r.kind==='void'?'Void':'Return'}</td><td>#${esc(r.saleId)}</td><td>${esc(r.party||'')}</td><td class="num">${money(r.total)}</td><td class="num">${money(r.refund)}</td></tr>`).join('')}</tbody></table>`:'<div class="v6empty">No returns or void invoices yet</div>';
  const closeHTML=closes.length?`<table class="v6table compact"><thead><tr><th>Date</th><th class="num">Opening</th><th class="num">Expected</th><th class="num">Counted</th><th class="num">Diff.</th><th></th></tr></thead><tbody>${closes.map(c=>`<tr><td>${esc(c.date)}</td><td class="num">${money(c.opening)}</td><td class="num">${money(c.expected)}</td><td class="num">${money(c.counted)}</td><td class="num" style="color:${num(c.variance)===0?'var(--green)':'var(--red)'}">${money(c.variance)}</td><td><button class="btn mini light" type="button" onclick="openCashClose('${esc(c.date)}')">Open</button></td></tr>`).join('')}</tbody></table>`:'<div class="v6empty">No cash closings yet</div>';
  const auditHTML=recentAudit.map(a=>`<div class="frow"><span><b>${esc(a.action)}</b><br><small>${esc(a.detail)}</small></span><small>${esc(String(a.at||'').replace('T',' ').slice(5,16))}</small></div>`).join('')||'<div class="v6empty">No activity yet</div>';
  const cashLine=METHODS.map(m=>`<span class="v6tag">${m} ${money(todayCash.byMethod[m].net)}</span>`).join(' ');
  $('reportDetails').innerHTML=`<div class="v6actions"><button class="btn mini" type="button" onclick="openCashClose()">💵 Daily cash closing</button><button class="btn mini light" type="button" onclick="openAudit()">📜 Activity log</button><button class="btn mini light" type="button" onclick="openStorage()">💾 Device backup</button></div><div class="v6grid"><div class="v6card"><h4>Estimated profit & loss</h4><table class="v6sum"><tr><td>Gross sales</td><td>${money(gross)}</td></tr><tr><td>Less: sales returns</td><td>−${money(returnsTotal)}</td></tr><tr><td><b>Net sales</b></td><td>${money(netSales)}</td></tr><tr><td>Less: estimated cost of goods sold</td><td>−${money(cogs)}</td></tr><tr><td>Gross profit</td><td>${money(grossProfit)}</td></tr><tr><td>Less: operating expenses</td><td>−${money(expenses)}</td></tr><tr class="total"><td>Estimated net profit</td><td>${money(netProfit)}</td></tr></table><p>Estimated from recorded sale costs and purchase costs. Excludes tax/VAT, wastage, depreciation and owner drawings.</p></div><div class="v6card"><h4>Balance snapshot</h4><table class="v6sum"><tr><td>Customer receivables · পাওনা</td><td>${money(dueCust)}</td></tr><tr><td>Supplier payables · দেনা</td><td>${money(dueSup)}</td></tr><tr><td>Inventory at cost</td><td>${money(stockCost)}</td></tr><tr><td>Inventory at retail price</td><td>${money(stockRetail)}</td></tr><tr><td>Potential stock margin</td><td>${money(round2(stockRetail-stockCost))}</td></tr><tr><td>Low stock / out of stock</td><td>${low} / ${out}</td></tr></table><p>Today’s net cash movement: ${cashLine}</p><p>Sales entries: <b>${db.sales.length}</b> · Purchase entries: <b>${db.purchases.length}</b> · Expense entries: <b>${db.expenses.length}</b> · Product SKUs: <b>${db.products.length}</b>${db.returns.length?' · Returns/voids: <b>'+db.returns.length+'</b>':''}</p></div><div class="v6card"><h4>Top products by sales value</h4>${topHTML}</div><div class="v6card"><h4>Low stock & out of stock</h4>${lowHTML}</div><div class="v6card"><h4>Recent returns & voids</h4>${retHTML}</div><div class="v6card"><h4>Cash closings · ক্যাশ মিলানো</h4>${closeHTML}</div><div class="v6card v6full"><h4>Recent activity</h4>${auditHTML}</div></div>`;
};
const baseRenderDashboard=window.renderDashboard;
window.renderDashboard=function(){
  baseRenderDashboard();
  const gross=round2(sum(db.sales,'total')),ret=round2(sum(activeReturns(),'total'));
  const el=$('totalSales');if(el)el.textContent=money(round2(gross-ret));
  const foot=$('totalSales')?.closest('.card')?.querySelector('.statfoot');if(foot)foot.innerHTML='<span class="positive">●</span> Net of returns';
  const rows=[...db.sales.filter(s=>!s.void).map(x=>({...x,type:'Sale'})),...db.purchases.map(x=>({...x,type:'Purchase'}))].sort((a,b)=>num(b.id)-num(a.id)).slice(0,5);
  const rb=$('recentRows');if(rb)rb.innerHTML=rows.map(x=>`<tr><td><b>${x.type} #${esc(x.id)}</b></td><td>${esc(x.party)}</td><td>${esc(x.date)}</td><td><b>${money(x.total)}</b></td><td><span class="pill ${num(x.due)>0?'due':''}">${num(x.due)>0?'Due':'Paid'}</span></td></tr>`).join('')||'<tr><td colspan="5" class="empty">No transactions yet</td></tr>';
};
window.renderTransactions=function(type){
  const arr=db[type],q=($(type+'Search')?.value||'').toLowerCase(),el=$(type==='sales'?'salesRows':'purchaseRows');if(!el)return;
  if(type==='sales'){
    el.innerHTML=arr.filter(x=>((x.party||'')+' '+x.id).toLowerCase().includes(q)).map(x=>{
      const ret=round2(db.returns.filter(r=>r.saleId===x.id&&!r.saleVoided&&r.kind!=='void').reduce((n,r)=>n+num(r.total),0));
      const status=x.void?'<span class="pill void">Voided</span>':num(x.due)>0?'<span class="pill due">Due</span>':'<span class="pill">Paid</span>';
      const acts=x.void?`<button class="btn mini light" type="button" onclick="openInvoice(${x.id})">View</button>`:`<button class="btn mini light" type="button" onclick="openInvoice(${x.id})">View</button><button class="btn mini light" type="button" onclick="editSale(${x.id})">Edit</button><button class="btn mini light" type="button" onclick="returnSale(${x.id})">Return</button><button class="btn mini danger" type="button" onclick="voidSale(${x.id})">Void</button>`;
      return `<tr class="${x.void?'voidrow':''}"><td><b>#${esc(x.id)}</b></td><td>${esc(x.party)}</td><td>${esc(x.date)}</td><td>${money(x.total)}</td><td>${money(x.paid)}</td><td>${money(x.due)}</td><td>${status}${ret>0?`<br><span class="v6tag">Return ${money(ret)}</span>`:''}</td><td><div class="rowactions">${acts}</div></td></tr>`;
    }).join('')||'<tr><td colspan="8" class="empty">No records found</td></tr>';
  }else{
    el.innerHTML=arr.filter(x=>((x.party||'')+' '+x.id).toLowerCase().includes(q)).map(x=>{
      const cnt=(x.items||[]).length,sp=person('suppliers',x.party);
      const acts=`<button class="btn mini light" type="button" onclick="viewPurchase(${x.id})">View</button>${num(x.due)>0&&sp?`<button class="btn mini green" type="button" onclick="pay('suppliers',${sp.id})">Pay</button>`:''}`;
      return `<tr><td><b>#${esc(x.id)}</b></td><td>${esc(x.party)}</td><td>${esc(x.date)}</td><td>${money(x.total)}</td><td>${money(x.paid)}</td><td>${money(x.due)}</td><td><span class="pill ${num(x.due)>0?'due':''}">${num(x.due)>0?'Due':'Paid'}</span>${cnt?`<br><span class="v6tag">${cnt} line(s)</span>`:''}</td><td><div class="rowactions">${acts}</div></td></tr>`;
    }).join('')||'<tr><td colspan="8" class="empty">No records found</td></tr>';
  }
};
window.renderPeople=function(type){
  const isCust=type==='customers',a=isCust?db.customers:db.suppliers,q=($(isCust?'customerSearch':'supplierSearch')?.value||'').toLowerCase(),el=$(isCust?'customerRows':'supplierRows');if(!el)return;
  el.innerHTML=a.filter(x=>((x.name||'')+' '+(x.phone||'')).toLowerCase().includes(q)).map(x=>{
    const initial=(x.name||'').trim().charAt(0).toUpperCase()||'?';
    return `<tr><td><div class="person"><span class="avatar">${esc(initial)}</span>${esc(x.name)}</div></td><td>${esc(x.phone||'—')}</td><td>${esc(x.address||'—')}</td><td><b>${money(x.due)}</b></td><td><div class="rowactions"><button class="btn mini light" type="button" onclick="openLedger('${type}',${x.id})">Ledger</button>${num(x.due)>0?`<button class="btn mini green" type="button" onclick="pay('${type}',${x.id})">Payment</button>${isCust?`<button class="btn mini light" type="button" onclick="remind(${x.id})">WhatsApp</button>`:''}`:''}<button class="btn mini light" type="button" onclick="editPerson('${type}',${x.id})">Edit</button><button class="btn mini light" type="button" onclick="del('${type}',${x.id})">Delete</button></div></td></tr>`;
  }).join('')||'<tr><td colspan="5" class="empty">No records found</td></tr>';
};
window.renderExpenses=function(){
  const el=$('expenseRows');if(!el)return;
  el.innerHTML=db.expenses.map((x,i)=>`<tr><td><b>${esc(x.name)}</b></td><td>${esc(x.cat||'General')}<br><span class="v6tag">${esc(x.method||'Cash')}</span></td><td>${esc(x.date)}</td><td><b>${money(x.amount)}</b> <button class="btn mini light" type="button" onclick="del('expenses',${i})">Delete</button></td></tr>`).join('')||'<tr><td colspan="4" class="empty">No expenses yet</td></tr>';
};
const baseRenderProducts=window.renderProducts;
window.renderProducts=function(){
  baseRenderProducts();
  document.querySelectorAll('#productGrid .product').forEach(card=>{
    const edit=card.querySelector('button[onclick^="editProduct("]');if(!edit)return;
    const m=(edit.getAttribute('onclick')||'').match(/editProduct\((\d+)\)/);if(!m)return;
    const box=edit.parentNode;if(box.querySelector('.bcbtn'))return;
    box.insertAdjacentHTML('beforeend',`<button class="btn light bcbtn" type="button" style="font-size:10px;padding:7px 9px" title="Barcode label" onclick="openBarcode(${m[1]})">🏷</button>`);
  });
};
const baseViewProduct=window.viewProduct;
window.viewProduct=function(id){
  baseViewProduct(id);
  const box=document.querySelector('#modalContent .modalactions');if(box&&!box.querySelector('.bcbtn'))box.insertAdjacentHTML('afterbegin',`<button class="btn light bcbtn" type="button" onclick="closeModal();openBarcode(${id})">🏷 Barcode label</button>`);
};

/* Hook POS checkout so stock movements and the audit trail stay in sync. */
const baseCompletePOS=window.completePOS;
window.completePOS=function(){
  const before=new Set(db.sales.map(s=>s.id));
  baseCompletePOS();
  const sale=db.sales.find(s=>!before.has(s.id));
  if(!sale)return;
  if(sale.got===undefined)sale.got=num(sale.paid);
  for(const it of sale.items||[]){const p=db.products.find(x=>x.id===it.id);if(p)logMovement(p,-num(it.qty),'sale',sale.id,`Invoice #${sale.id}`)}
  audit('Sale',`#${sale.id} · ${sale.party} · ${money(sale.total)} (${sale.method||'Cash'})`);
  persist();renderAll();
};

/* Populate v6 shortcuts in the mobile More menu and re-render with new actions. */
const more=$('more');
if(more&&!$('v6cashmore'))more.insertAdjacentHTML('beforeend','<button type="button" id="v6cashmore" onclick="openCashClose()">Cash closing · ক্যাশ মিলানো</button><button type="button" onclick="openAudit()">Activity log · কার্যকলাপ</button><button type="button" onclick="openStorage()">Device backup · ব্যাকআপ</button>');

renderAll();
})();
