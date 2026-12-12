'use strict';
// L'instantané local constitue la file persistante. Le serveur compare les révisions.
let session=null, cloudStatus='Mode local', syncDelay, running=false, conflict=null;
const binding='life-rpg-owner', checkpoint='life-rpg-revision';
function syncStatus(t){
  cloudStatus=t;
  const label=document.getElementById('syncLabel');
  if(label)label.textContent=t;
}
function scheduleSync(){
  if(!session)return;
  syncStatus(navigator.onLine?'Modifications en attente':'Hors connexion');
  clearTimeout(syncDelay);syncDelay=setTimeout(()=>synchronize(),1200);
}
function sharedData(s){
  const {journal,energyDays,energy,showNotes,timer,music,...data}=s;
  return {...data,log:data.log.filter(l=>!l.academy)};
}
async function digest(s){
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(s)));
  return Array.from(new Uint8Array(hash)).join('-');
}
async function connectCloud(f){
  const url=f.get('url').trim().replace(/\/$/,'');
  const key=f.get('public').trim();
  if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)||!/^sb_publishable_[\w-]+$/.test(key))throw Error('Adresse ou clé publique invalide.');
  const result=await fetch(url+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({email:f.get('email'),password:f.get('password')}),cache:'no-store'});
  if(!result.ok)throw Error('Connexion refusée. Vérifie le projet et le compte.');
  const auth=await result.json(),owner=url+'/'+auth.user.id;
  if(localStorage.getItem(binding)&&localStorage.getItem(binding)!==owner)throw Error('Ce navigateur est lié à un autre compte. Utilise un profil de navigateur distinct.');
  localStorage.setItem(binding,owner);
  session={url,key,id:auth.user.id,token:auth.access_token};
  scheduleSync();
}
async function logout(){
  const s=session;
  session=null;conflict=null;clearTimeout(syncDelay);syncStatus('Mode local');
  if(s)try{
    const r=await fetch(s.url+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:s.key,Authorization:'Bearer '+s.token}});
    if(!r.ok)throw Error();
  }catch{syncStatus('Session locale fermée. Révocation distante non confirmée.')}
  render();
}
async function synchronize(choice=''){
  if(!session||running)return;
  if(!navigator.onLine)return syncStatus('Hors connexion');
  if(storageError)return syncStatus('Erreur de stockage');
  running=true;syncStatus('Synchronisation en cours…');
  const s=session;
  try{
    if(document.querySelector('dialog[open]'))return syncStatus('Modifications en attente');
    const snapshot=raw;
    const local=sharedData(JSON.parse(JSON.stringify(state)));
    const hash=await digest(local);
    const previous=JSON.parse(localStorage.getItem(checkpoint)||'null');
    const endpoint=s.url+'/rest/v1/life_saves';
    const headers={apikey:s.key,Authorization:'Bearer '+s.token,'Content-Type':'application/json',Prefer:'return=representation'};
    async function request(query,method='GET',body){
      const res=await fetch(endpoint+query,{headers,method,body:body&&JSON.stringify(body),cache:'no-store'});
      if(!res.ok)throw Error();
      return res.json();
    }
    const [remote]=await request('?user_id=eq.'+s.id);
    if(document.querySelector('dialog[open]')||session!==s||snapshot!==raw||localStorage.getItem(KEY)!==raw||storageError)return syncStatus('Modifications en attente');
    let revision=remote?.revision||0;
    const changed=revision!==(previous?.revision||0);
    if(choice&&conflict?.revision!==revision)choice='';
    if(!remote&&previous)throw Error();
    if(changed&&hash!==previous?.hash&&!choice){
      conflict=remote;
      syncStatus('Conflit · choisir une version dans les paramètres');
      if(page==='settings')render();
      return;
    }
    let finalHash=hash;
    if(changed&&choice!=='local'){
      const incoming=migrate({...remote.payload,music:state.music,log:[...remote.payload.log.filter(l=>!l.academy),...state.log.filter(l=>l.academy)],journal:state.journal,energyDays:state.energyDays,timer:state.timer});
      if(!replaceData(incoming,false))throw Error();
      finalHash=await digest(sharedData(incoming));
    }else if(hash!==previous?.hash||!remote||choice==='local'){
      if(remote)localStorage.setItem('life-rpg-cloud-backup',JSON.stringify(remote.payload));
      const body={user_id:s.id,revision:revision+1,payload:local};
      const rows=remote?await request('?user_id=eq.'+s.id+'&revision=eq.'+revision,'PATCH',body):await request('','POST',body);
      if(rows.length!==1||rows[0].revision!==revision+1)throw Error();
      revision++;
    }
    if(session!==s)return;
    localStorage.setItem(checkpoint,JSON.stringify({revision,hash:finalHash}));
    const resolved=!!conflict;conflict=null;
    if(resolved&&page==='settings')render();
    if(storageError||finalHash!==await digest(sharedData(state)))scheduleSync();
    else syncStatus('Synchronisé');
  }catch{if(session===s)syncStatus('Erreur de synchronisation · réessaie ou reconnecte-toi')}
  finally{running=false}
}
window.addEventListener('online',scheduleSync);
window.addEventListener('offline',()=>syncStatus('Hors connexion'));
window.addEventListener('focus',scheduleSync);
setInterval(()=>{if(session&&!document.hidden&&!conflict)synchronize()},60000);
