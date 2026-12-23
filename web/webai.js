(()=>{
if(window.Android)return;
const V='https://cdn.jsdelivr.net/npm/@wllama/wllama@2.3.5/esm';
const MODEL='https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf';
let ai=null,loading=false;
const note=t=>{const d=document.createElement('div');d.className='amsg';d.textContent=t;document.getElementById('alog').append(d);d.scrollIntoView();return d};
const b=document.createElement('button');b.textContent='🧠 Load AI (~490 MB)';document.getElementById('achips').prepend(b);
b.onclick=async()=>{if(ai||loading)return;loading=true;const n=note('Loading AI…');
 try{const{Wllama}=await import(V+'/index.js');const w=new Wllama({'single-thread/wllama.wasm':V+'/single-thread/wllama.wasm','multi-thread/wllama.wasm':V+'/multi-thread/wllama.wasm'});
  await w.loadModelFromUrl(MODEL,{n_ctx:1024,useCache:true,progressCallback:({loaded,total})=>n.textContent=`Loading AI ${Math.round(loaded/total*100)}%`});
  ai=w;n.textContent='AI ready. It runs inside this browser.';b.textContent='🧠 AI ready'}
 catch(e){n.textContent='AI could not load: '+e.message}loading=false};
window.aiRewrite=raw=>{if(!ai)return false;const n=note('Thinking…');
 ai.createChatCompletion([{role:'system',content:"Rewrite the shop owner's request (Bengali, English or Banglish) as ONE command: today sales report | month sales report | low stock | NAME due | NAME paid AMOUNT | add QTY stock PRODUCT | sell QTY PRODUCT | complete sale. If none fits answer unknown."},{role:'user',content:'ajke koto bikri holo'},{role:'assistant',content:'today sales report'},{role:'user',content:raw.slice(0,200)}],{nPredict:30,sampling:{temp:0}})
 .then(r=>{const c=String(r).trim().split('\n')[0].slice(0,120);if(!c||/^(yes|ok|confirm|হ্যাঁ|unknown)\W*$/i.test(c)){n.textContent='বুঝতে পারিনি · Not understood';return}n.remove();ask_(c,true)}).catch(e=>n.textContent='AI error: '+e.message);return true};
})();
