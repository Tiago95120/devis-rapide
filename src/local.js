// Version autonome : remplace les services de Claude (base, téléchargement, identité)
// par un stockage sur l'appareil (IndexedDB). Le reste de l'appli est inchangé.
(()=>{
const mem=new Map(),subs=new Set();
let idb=null;
const open=new Promise(res=>{
 try{
  const r=indexedDB.open('devis-a-la-voix',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('docs');
  r.onsuccess=()=>{
   idb=r.result;
   const c=idb.transaction('docs').objectStore('docs').openCursor();
   c.onsuccess=()=>{const k=c.result;if(k){mem.set(k.key,k.value);k.continue()}else res()};
   c.onerror=()=>res();
  };
  r.onerror=()=>res();
 }catch(e){res()}
});
const tx=fn=>new Promise((res,rej)=>{
 if(!idb)return rej({code:'unavailable'});
 const t=idb.transaction('docs','readwrite');fn(t.objectStore('docs'));
 t.oncomplete=()=>res();
 t.onerror=t.onabort=()=>rej({code:t.error?.name==='QuotaExceededError'?'quota_exceeded':'unavailable'});
});
const fire=()=>subs.forEach(f=>{try{f()}catch(e){console.error(e)}});
const meta={fromCache:false,hasPendingWrites:false};
const snap=p=>{const v=mem.get(p);return{id:p.split('/').pop(),exists:v!==undefined,data:()=>v,metadata:meta}};
const clone=o=>JSON.parse(JSON.stringify(o));
const sub=g=>{subs.add(g);open.then(()=>subs.has(g)&&g());return()=>subs.delete(g)};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,10);
const doc=p=>({id:p.split('/').pop(),path:p,
 get:async()=>{await open;return snap(p)},
 set:async d=>{await open;const v=clone(d);await tx(s=>s.put(v,p));mem.set(p,v);fire()},
 update:async d=>{await open;if(!mem.has(p))throw{code:'invalid_argument'};const v={...mem.get(p),...clone(d)};await tx(s=>s.put(v,p));mem.set(p,v);fire()},
 delete:async()=>{await open;await tx(s=>s.delete(p));mem.delete(p);fire()},
 onSnapshot:f=>sub(()=>f(snap(p)))});
const collection=c=>({path:c,doc:id=>doc(c+'/'+(id||uid())),
 onSnapshot:f=>sub(()=>{
  const docs=[...mem.keys()].filter(k=>k.startsWith(c+'/')&&!k.slice(c.length+1).includes('/')).sort().map(snap);
  f({docs,size:docs.length,empty:!docs.length,metadata:meta});
 })});

// Fichiers : feuille de partage du téléphone (WhatsApp, mail, Fichiers…), sinon téléchargement.
const TYPES={pdf:'application/pdf',csv:'text/csv',json:'application/json'};
const downloads={save:async({filename,data})=>{
 const file=new File([data],filename,{type:TYPES[filename.split('.').pop().toLowerCase()]||'application/octet-stream'});
 if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){
  try{await navigator.share({files:[file],title:filename});return}
  catch(e){if(e.name==='AbortError')throw e}
 }
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=filename;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}};
const user={isOwner:async()=>true,id:async()=>null};
const caps={db:{doc,collection},downloads,user};
window.claude={local:true,use:async n=>caps[n]??null};

// Sauvegarde et restauration de toutes les données.
addEventListener('DOMContentLoaded',()=>{
 const host=document.querySelector('#v-entreprise .wrap');if(!host)return;
 const box=document.createElement('div');
 box.innerHTML='<h3>Sauvegarde</h3><p class="hint">Tes clients, tes devis, ta grille et ta fiche entreprise sont enregistrés sur cet appareil seulement. Exporte une sauvegarde de temps en temps et garde-la ailleurs (mail, cloud) : elle sert aussi à passer sur un autre téléphone.</p><div class="row"><button type="button" id="bexp">Exporter une sauvegarde</button><button type="button" id="bimp">Restaurer une sauvegarde</button><input type="file" id="bfile" accept="application/json,.json" hidden><span class="ok" id="bok" role="status"></span></div>';
 host.append(box);
 const $=id=>document.getElementById(id),say=t=>{$('bok').textContent=t};
 $('bexp').onclick=async()=>{
  await open;
  const txt=JSON.stringify({app:'devis-a-la-voix',version:1,date:new Date().toISOString(),docs:Object.fromEntries(mem)});
  try{await downloads.save({filename:'Sauvegarde devis '+new Date().toISOString().slice(0,10)+'.json',data:new TextEncoder().encode(txt).buffer});say('Sauvegarde exportée.')}
  catch(e){say('Sauvegarde non exportée.')}
 };
 let picked=null;
 $('bimp').onclick=async()=>{
  if(!picked){$('bfile').click();return}
  const docs=picked;picked=null;
  try{await tx(s=>{s.clear();for(const[k,v]of Object.entries(docs))s.put(v,k)});location.reload()}
  catch(e){say('Restauration impossible.');$('bimp').textContent='Restaurer une sauvegarde'}
 };
 $('bfile').onchange=async()=>{
  const f=$('bfile').files[0];$('bfile').value='';if(!f)return;
  try{
   const j=JSON.parse(await f.text());
   if(j.app!=='devis-a-la-voix'||!j.docs||typeof j.docs!=='object')throw 0;
   picked=j.docs;const n=k=>Object.keys(j.docs).filter(x=>x.startsWith(k+'/')).length;
   say('Sauvegarde du '+new Date(j.date).toLocaleDateString('fr-FR')+' : '+n('clients')+' clients, '+n('devis')+' devis. Elle remplacera tout ce qui est sur cet appareil.');
   $('bimp').textContent='Confirmer la restauration';
  }catch(e){say('Ce fichier n\'est pas une sauvegarde de l\'appli.')}
 };
});
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker' in navigator&&location.protocol==='https:'||location.hostname==='localhost')navigator.serviceWorker?.register('sw.js').catch(()=>{});
})();
