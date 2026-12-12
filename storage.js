'use strict';
const defaults=[['music','Musique','#A855F7'],['career','Carrière','#387BFF'],['health','Santé physique','#00EF98'],['mind','Santé mentale','#D88BFF'],['money','Finances','#FFC342'],['social','Vie sociale','#FF782E'],['life','Vie personnelle','#FF438B'],['creative','Créativité','#00D9FF'],['org','Organisation','#9BAAC9'],['flat','Appartement','#00D5BD']];
let domains=defaults;
const colorOK=c=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c);
const cycleTypes=['once','daily','weekly','monthly','fortnight','need'];
const backupKey='life-rpg-backup-v2';
const occurrence=(q,d)=>q.id+'|'+(q.type==='once'?'once':d);
function migrate(s){
  if(!s||![1,2].includes(s.version))throw Error('Version inconnue');
  s.domains??=defaults.map(d=>[...d]);
  if(!Array.isArray(s.domains)||!s.domains.length||!s.domains.every(d=>Array.isArray(d)&&safeId(d[0])&&typeof d[1]==='string'&&colorOK(d[2]))||new Set(s.domains.map(d=>d[0])).size!==s.domains.length)throw Error('Domaines invalides');
  const previous=domains;
  try{
    domains=s.domains;
    validate(s);
    academy.validateData(s);
    for(const k of ['sessions','journal','gifts'])s[k]??=[];
    s.energyDays??={};
    if(s.version===1&&s.energy)s.energyDays[day()]=s.energy;
    s.version=2;
    const ids=new Set();
    for(const g of s.goals){
      if(g.prize!==undefined&&(!Number.isInteger(g.prize)||g.prize<1||g.prize>1000)||g.dep&&!safeId(g.dep)||hasCycle(g.id,g.dep,s.goals))throw Error('Dépendance circulaire');
    }
    for(const q of s.quests){
      if(q.step&&q.type!=='once')q.step=false;
      if(q.milestone&&!s.quests.some(m=>m.step&&m.id===q.milestone&&m.goalId===q.goalId&&!q.step))throw Error('Jalon invalide');
      if(q.moves&&(!Array.isArray(q.moves)||!q.moves.every(x=>x&&validDate(x.from)&&(!x.to||validDate(x.to)))))throw Error('Report invalide');
    }
    for(const l of s.log){
      l.occurrence=occurrence({id:l.questId,type:l.type},l.date);
      if(ids.has(l.occurrence))throw Error('Occurrence en double');
      ids.add(l.occurrence);
    }
    if(s.daily&&(!validDate(s.daily.date)||!Array.isArray(s.daily.ids)||!s.daily.ids.every(safeId))||
       !Array.isArray(s.sessions)||!s.sessions.every(x=>x&&validDate(x.date)&&Number.isFinite(x.minutes))||
       !Array.isArray(s.journal)||!s.journal.every(x=>x&&safeId(x.id)&&validDate(x.date))||
       !Array.isArray(s.gifts)||!s.gifts.every(x=>x&&safeId(x.id))||
       !s.energyDays||typeof s.energyDays!=='object'||Array.isArray(s.energyDays)||
       s.timer&&(!Number.isFinite(s.timer.ms)||s.timer.until&&!Number.isFinite(s.timer.until))||
       s.avatar&&(typeof s.avatar!=='string'||!/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(s.avatar)))throw Error('Données V2 invalides');
    return s;
  }finally{domains=previous}
}
function hasCycle(id,next,goals){
  const seen=new Set([id]);
  while(next){
    if(seen.has(next))return true;
    seen.add(next);next=goals.find(g=>g.id===next)?.dep;
  }
  return false;
}
function loadLocal(){
  try{
    raw=localStorage.getItem(KEY);
    if(raw===null){
      const old=localStorage.getItem('life-rpg-v1');
      if(old!==null){
        const converted=migrate(JSON.parse(old));
        state=converted;domains=state.domains;
        if(!localStorage.getItem('life-rpg-backup-v1'))localStorage.setItem('life-rpg-backup-v1',old);
        save();
      }
    }else state=migrate(JSON.parse(raw));
  }catch{
    raw=undefined;
    storageError='Lecture ou migration impossible. Les données originales sont conservées. Vérifie le stockage avant de poursuivre.';
  }
  domains=state.domains;
}
function save(localOnly=false){
  try{
    if(raw===undefined||localStorage.getItem(KEY)!==raw)throw Error();
    const next=JSON.stringify(migrate(state));
    localStorage.setItem(KEY,next);
    raw=next;storageError='';
    if(!localOnly)scheduleSync();
    return true;
  }catch{
    storageError='Non enregistré. Stockage indisponible, données invalides ou autre onglet modifié. Exporte ta session avant de fermer.';
    return false;
  }
}
function replaceData(data,ask=true){
  const next=migrate(data);
  if(ask&&!confirm(next.goals.length+' objectifs, '+next.quests.length+' quêtes, '+next.log.length+' validations et '+next.journal.length+' notes. Remplacer les données après sauvegarde locale ?'))return false;
  if(raw===undefined||localStorage.getItem(KEY)!==raw)throw Error('Stockage modifié ou inaccessible');
  localStorage.setItem(backupKey,JSON.stringify(state));
  const before=state;
  state=next;domains=next.domains;
  if(!save()){state=before;domains=before.domains;throw Error(storageError)}
  filterDomain='all';render();return true;
}
function download(data){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  a.download='life-rpg-'+day()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function periodStart(q,d){
  if(q.type==='monthly')return d.slice(0,7)+'-01';
  if(q.type==='fortnight'){
    const base=Date.parse(validDate(q.anchor)?q.anchor:'2024-01-01');
    return datePlus(d,-(((Date.parse(d)-base)/86400000%14+14)%14));
  }
  return q.type==='weekly'?datePlus(d,-((new Date(d+'T12:00:00').getDay()+6)%7)):d;
}
function count(q,d=day()){
  const start=periodStart(q,d);
  return state.log.filter(l=>l.questId===q.id&&(q.type==='once'||periodStart(q,l.date)===start)).length;
}
function onDate(q,d){
  if(q.archived)return false;
  if(q.type==='once')return q.due===d;
  if(q.moves?.some(x=>x.from===d))return false;
  if(q.moves?.some(x=>x.to===d))return true;
  if(q.due&&q.due>d||q.moves?.some(x=>x.from<=d&&x.to>d)||q.type==='need'&&q.due!==d)return false;
  const w=(new Date(d+'T12:00:00').getDay()+6)%7;
  return !q.days?.length||q.days.includes(String(w));
}
function active(g){return !g.archived&&!['pause','done'].includes(g.status)}
function toggle(q){
  const key=occurrence(q,day()),i=state.log.findIndex(l=>l.occurrence===key);
  const source=document.querySelector('[data-action="toggle"][data-id="'+q.id+'"]')?.getBoundingClientRect?.();
  const old=total(),g=state.goals.find(x=>x.id===q.goalId);
  const won=state.awards.filter(a=>earned(a));
  const was=g&&progress(g).percent===100;
  const linkedBonus=i>=0&&state.log[i].goalId;
  if(i>=0)state.log.splice(i,1);
  else{
    if(completed(q)||q.archived)return;
    state.log.push({occurrence:key,questId:q.id,title:q.title,domain:q.domain,date:day(),event:q.event||'',xp:q.xp,type:q.type,step:!!q.step,boss:!!q.boss,goalId:q.goalId||''});
  }
  const finished=g&&progress(g).percent===100;
  if(g&&finished&&!was){
    g.finished=day();
    if(g.boss&&!state.log.some(l=>l.questId==='boss_'+g.id))
      state.log.push({questId:'boss_'+g.id,title:g.title,domain:g.domain,date:day(),type:'once',xp:g.prize||500,boss:true,bonus:g.id});
  }else if(g&&was&&!finished){
    delete g.finished;state.log=state.log.filter(l=>l.bonus!==g.id);
  }
  if(linkedBonus&&linkedBonus!==g?.id){
    const prior=state.goals.find(x=>x.id===linkedBonus);
    if(prior&&progress(prior).percent<100)state.log=state.log.filter(l=>l.bonus!==linkedBonus);
  }
  const saved=save();render();
  if(!saved)return notify('');
  if(i>=0)return notify('Validation annulée.');
  const unlocked=state.awards.filter(a=>!won.includes(a)&&earned(a));
  const level=Math.floor(total()/500)>Math.floor(old/500);
  const message=(q.boss||finished&&!was&&g.boss?'Boss vaincu':level?'Niveau supérieur':finished&&!was?'Objectif terminé':'Quête accomplie')+' · +'+(total()-old)+' XP';
  if(source&&state.fx!=='quiet'){
    const pop=document.createElement('span');
    pop.className='xpWave';pop.textContent='+'+(total()-old)+' XP';
    pop.style.left=Math.max(8,Math.min(innerWidth-95,source.left))+'px';
    pop.style.top=source.top+'px';document.body.append(pop);
    setTimeout(()=>pop.remove(),950);
  }
  notify([message,...unlocked.map(a=>a.title)].join(' · '));
  if((level||q.boss||finished&&!was)&&state.fx!=='quiet'){
    document.querySelector('#victory h2').textContent=message;
    document.querySelector('#victory').showModal();
  }
}
