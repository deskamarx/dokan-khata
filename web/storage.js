/* Dokan Khata v6 — device storage layer.
 * localStorage stays the fast synchronous copy. Every save is also mirrored to
 * IndexedDB (much larger quota) with the last few versions kept for recovery. */
(()=>{
  const DB_NAME='dokanKhataV6', DB_VERSION=1, STATE='state', HISTORY='history';
  const KEY='dokanKhataDemo', KEEP=8, BOOT_FLAG='dkBootRestored';
  const supported=typeof indexedDB!=='undefined';
  let dbp=null, pending=null, timer=null, flushing=null, lastError='', lastSaved=0, lastUpdated=0;
  let newer=null; const newerListeners=[];

  const req=r=>new Promise((res,rej)=>{r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error||new Error('IndexedDB request failed'))});
  const done=tx=>new Promise((res,rej)=>{tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error||new Error('IndexedDB transaction failed'));tx.onabort=()=>rej(tx.error||new Error('IndexedDB transaction aborted'))});
  function open(){
    if(!supported)return Promise.reject(new Error('IndexedDB is not available'));
    if(dbp)return dbp;
    dbp=new Promise((res,rej)=>{
      let r; try{r=indexedDB.open(DB_NAME,DB_VERSION)}catch(e){rej(e);return}
      r.onupgradeneeded=()=>{
        const d=r.result;
        if(!d.objectStoreNames.contains(STATE))d.createObjectStore(STATE,{keyPath:'id'});
        if(!d.objectStoreNames.contains(HISTORY))d.createObjectStore(HISTORY,{keyPath:'id',autoIncrement:true});
      };
      r.onsuccess=()=>res(r.result);
      r.onerror=()=>rej(r.error||new Error('Could not open device database'));
      r.onblocked=()=>rej(new Error('Device database is blocked by another tab'));
    }).catch(e=>{dbp=null;throw e});
    return dbp;
  }
  async function load(){
    if(!supported)return null;
    const idb=await open();
    const tx=idb.transaction(STATE,'readonly');
    return (await req(tx.objectStore(STATE).get('current')))||null;
  }
  async function listHistory(limit=KEEP){
    if(!supported)return [];
    const idb=await open();
    const tx=idb.transaction(HISTORY,'readonly');
    const all=(await req(tx.objectStore(HISTORY).getAll()))||[];
    return all.slice(-limit).reverse().map(x=>({id:x.id,savedAt:x.savedAt,updatedAt:x.updatedAt,bytes:(x.json||'').length}));
  }
  async function flush(){
    if(flushing)return flushing;
    if(!supported){pending=null;return false}
    const job=(async()=>{
      try{
        const idb=await open();
        while(true){
          if(!pending){
            // wait one more turn in case another persist arrives while writing
            await Promise.resolve();
            if(!pending)break;
          }
          const job=pending; pending=null;
          const tx=idb.transaction([STATE,HISTORY],'readwrite');
          tx.objectStore(STATE).put({id:'current',json:job.json,updatedAt:job.updatedAt,savedAt:job.savedAt});
          tx.objectStore(HISTORY).add({json:job.json,updatedAt:job.updatedAt,savedAt:job.savedAt});
          await done(tx);
          lastSaved=job.savedAt; lastUpdated=job.updatedAt; lastError='';
          // Trim old versions (best effort)
          try{
            const c=idb.transaction(HISTORY,'readwrite'), st=c.objectStore(HISTORY);
            const keys=await req(st.getAllKeys());
            for(const k of keys.slice(0,Math.max(0,keys.length-KEEP)))st.delete(k);
            await done(c);
          }catch(e){}
        }
        return true;
      }catch(e){
        lastError=(e&&e.message)||String(e);
        return false;
      }finally{flushing=null}
    })();
    flushing=job;
    return job;
  }
  function save(data){
    if(!data)return;
    lastUpdated=Number(data.updatedAt)||Date.now();
    if(!supported)return;
    pending={json:JSON.stringify(data),updatedAt:lastUpdated,savedAt:Date.now()};
    if(timer)clearTimeout(timer);
    timer=setTimeout(()=>{timer=null;flush()},300);
  }
  function localBytes(){
    try{const s=localStorage.getItem(KEY)||'';return (new TextEncoder().encode(s)).length}catch(e){return 0}
  }
  async function info(){
    let h=[];try{h=await listHistory(KEEP)}catch(e){}
    return {supported,lastSaved,lastUpdated,error:lastError,pending:!!pending,localBytes:localBytes(),history:h.slice(0,5),localUpdatedAt:localUpdatedAt()};
  }
  function localUpdatedAt(){
    try{const s=localStorage.getItem(KEY);if(!s)return 0;const d=JSON.parse(s);return Number(d.updatedAt)||0}catch(e){return 0}
  }
  function adoptNewer(rec){
    newer=rec;
    for(const fn of newerListeners){try{fn(rec)}catch(e){}}
  }
  // On startup, if IndexedDB has a newer copy than localStorage (for example
  // because localStorage was full), restore it and reload once.
  async function boot(){
    if(!supported)return;
    try{
      const rec=await load(); if(!rec||!rec.json)return;
      const lu=localUpdatedAt();
      if(Number(rec.updatedAt||0) > lu + 1000){
        let reloaded=false;
        if(!sessionStorage.getItem(BOOT_FLAG)){
          try{sessionStorage.setItem(BOOT_FLAG,'1')}catch(e){}
          try{localStorage.setItem(KEY,rec.json);reloaded=true}catch(e){}
          if(reloaded){location.reload();return}
        }
        adoptNewer(rec);
      }
    }catch(e){lastError=(e&&e.message)||String(e)}
  }

  window.dkStore={
    supported,save,flush,load,info,history:listHistory,
    onNewer(fn){newerListeners.push(fn);if(newer)fn(newer)},
    get newer(){return newer},
    async restoreNewerInMemory(){
      if(!newer)return false;
      try{localStorage.setItem(KEY,newer.json)}catch(e){}
      try{location.reload();return true}catch(e){return false}
    }
  };
  window.addEventListener('pagehide',()=>{if(pending)flush()});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&pending)flush()});
  boot();
})();
