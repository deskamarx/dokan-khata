(()=>{
const $=id=>document.getElementById(id),A=window.Android,log=$('alog');
const KEY='dkChat',on=()=>localStorage.getItem('dkMem')!=='off';
log.innerHTML='';
try{for(const m of JSON.parse(localStorage.getItem(KEY)||'[]')){const d=document.createElement('div');d.className='amsg'+(m.me?' me':'');d.textContent=m.t;log.append(d)}}catch(e){}
new MutationObserver(ms=>{for(const m of ms)for(const d of m.addedNodes){if(!d.classList)continue;const me=d.classList.contains('me'),t=d.innerText.replace(/\n?(হ্যাঁ|Yes) (না|No)$/,'');
 if(on()){const h=JSON.parse(localStorage.getItem(KEY)||'[]');h.push({me,t});localStorage.setItem(KEY,JSON.stringify(h.slice(-60)))}
 if(!me&&A&&localStorage.getItem('dkMute')!=='1')A.speak(t.slice(0,300),/[\u0980-\u09ff]/.test(t))}}).observe(log,{childList:true});
const bar=document.createElement('div');bar.className='ain';
const btn=(label,fn)=>{const b=document.createElement('button');b.className='btn light';b.textContent=label();b.onclick=()=>{fn();b.textContent=label()};bar.append(b)};
if(A)btn(()=>localStorage.getItem('dkMute')==='1'?'🔇':'🔊',()=>{localStorage.setItem('dkMute',localStorage.getItem('dkMute')==='1'?'0':'1');A&&A.speak('',false)});
btn(()=>on()?'Memory on':'Memory off',()=>{localStorage.setItem('dkMem',on()?'off':'on');if(!on())localStorage.removeItem(KEY)});
btn(()=>'Clear',()=>{localStorage.removeItem(KEY);log.innerHTML=''});
if(A)btn(()=>A.aiReady()?'AI ready':'Get AI (~400 MB)',()=>{if(!A.aiReady())A.aiDownload()});
log.before(bar);
if(A){const off=()=>localStorage.getItem('dkVoice')!=='phone';A.offlineVoice(off());
 if(A.voiceReady()||off())btn(()=>off()?'Voice: built-in':'Voice: phone',()=>{localStorage.setItem('dkVoice',off()?'phone':'built');A.offlineVoice(off())});setTimeout(()=>A.aiInstall(),1500)}
const chips=document.createElement('div');chips.id='achips';
for(const q of ['আজকের বিক্রি রিপোর্ট','বাকি কত','low stock','this month report']){const b=document.createElement('button');b.textContent=q;b.onclick=()=>ask_(q);chips.append(b)}
log.after(chips);
let waiting=0;
window.aiNote=t=>{const d=document.createElement('div');d.className='amsg';d.textContent=t;log.append(d);d.scrollIntoView();[...bar.children].forEach(b=>{if(/AI/.test(b.textContent))b.textContent=A.aiReady()?'AI ready':'AI…'})};
window.aiRewrite=raw=>{if(!A||!A.aiReady())return false;waiting=Date.now();aiNote('…');A.aiAsk(raw);return true};
window.aiResult=t=>{if(!waiting||Date.now()-waiting>60000)return;waiting=0;const c=String(t).trim().split('\n')[0].slice(0,120);
 if(!c||/^(yes|ok|confirm|হ্যাঁ|হাঁ|জি|ঠিক আছে|unknown)\W*$/i.test(c))return aiNote('বুঝতে পারিনি · Not understood');ask_(c,true)};
})();
