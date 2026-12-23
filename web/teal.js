(()=>{
const sel=document.querySelector('.poscatalog select');
if(sel){const row=document.createElement('div');row.id='cats';
[...sel.options].forEach((o,i)=>{const b=document.createElement('button');b.type='button';b.textContent=o.text;if(!i)b.className='on';
b.onclick=()=>{sel.value=o.value;sel.dispatchEvent(new Event('input',{bubbles:true}));sel.dispatchEvent(new Event('change',{bubbles:true}));[...row.children].forEach(x=>x.classList.toggle('on',x===b))};row.append(b)});
sel.closest('.toolbar').after(row)}
document.querySelector('meta[name=theme-color]')?.setAttribute('content','#ffc25e');
})();
