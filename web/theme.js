(()=>{
const KEY='dkTheme',root=document.documentElement;
const mq=window.matchMedia?window.matchMedia('(prefers-color-scheme: dark)'):null;
const stored=()=>{try{const t=localStorage.getItem(KEY);return t==='dark'||t==='light'?t:null}catch(e){return null}};
const icon=()=>root.dataset.theme==='dark'?'☀️':'🌙';
function apply(theme){
  root.dataset.theme=theme;
  const meta=document.querySelector('meta[name=theme-color]');
  if(meta)meta.setAttribute('content',theme==='dark'?'#0e1514':'#ffc25e');
  document.querySelectorAll('.theme-toggle').forEach(b=>{
    b.textContent=icon();
    const label=theme==='dark'?'Switch to light mode':'Switch to dark mode';
    b.title=label;b.setAttribute('aria-label',label);
  });
  const more=document.getElementById('thememore');
  if(more)more.textContent=theme==='dark'?'☀️ Light mode · লাইট মোড':'🌙 Dark mode · ডার্ক মোড';
}
window.themeIcon=icon;
window.toggleTheme=()=>{
  const next=root.dataset.theme==='dark'?'light':'dark';
  try{localStorage.setItem(KEY,next)}catch(e){}
  apply(next);
  if(typeof toast==='function')toast(next==='dark'?'Dark mode on':'Light mode on');
};
function sync(){apply(stored()||(mq&&mq.matches?'dark':'light'))}
const more=document.getElementById('more');
if(more&&!document.getElementById('thememore')){
  const b=document.createElement('button');
  b.type='button';b.id='thememore';b.onclick=()=>window.toggleTheme();
  more.insertBefore(b,more.querySelector('button:last-of-type'));
}
sync();
if(mq&&mq.addEventListener)mq.addEventListener('change',()=>{if(!stored())sync()});
window.addEventListener('storage',e=>{if(e.key===KEY)sync()});
})();
