'use strict';
const $=s=>document.querySelector(s), KEY='life-rpg-v2';

const day=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const uid=()=>globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`;
const fresh=()=>({version:1,goals:[],quests:[],log:[]});
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const domain=id=>domains.find(d=>d[0]===id)||domains[0];
const validDomain=id=>domains.some(d=>d[0]===id);
const safeId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(id);
const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&day(new Date(d+'T12:00:00'))===d;
function validate(s){if(!s||![1,2].includes(s.version)||!Array.isArray(s.goals)||!Array.isArray(s.quests)||!Array.isArray(s.log))throw Error('Format de sauvegarde invalide.');const unique=a=>new Set(a.map(x=>x.id)).size===a.length;
if(!s.goals.every(g=>g&&safeId(g.id)&&typeof g.title==='string'&&g.title.trim()&&typeof g.description==='string'&&validDomain(g.domain)&&(!g.due||validDate(g.due))&&typeof g.archived==='boolean')||!unique(s.goals))throw Error('Objectifs invalides.');
if(!s.quests.every(q=>q&&safeId(q.id)&&typeof q.title==='string'&&q.title.trim()&&typeof q.description==='string'&&validDomain(q.domain)&&cycleTypes.includes(q.type)&&Number.isInteger(q.xp)&&q.xp>=1&&q.xp<=1000&&(!q.due||validDate(q.due))&&(!q.goalId||s.goals.some(g=>g.id===q.goalId&&g.domain===q.domain))&&typeof q.priority==='boolean')||!unique(s.quests))throw Error('Quêtes invalides.');
if(!s.log.every(l=>l&&safeId(l.questId)&&typeof l.title==='string'&&validDomain(l.domain)&&validDate(l.date)&&Number.isInteger(l.xp)&&l.xp>=1&&l.xp<=1000&&cycleTypes.includes(l.type))||new Set(s.log.map(l=>l.questId+'|'+(l.type==='once'?'once':l.date))).size!==s.log.length)throw Error('Historique invalide.');return extend(s);}
const frequencies=[['once','Ponctuelle'],['daily','Quotidienne'],['weekly','Hebdomadaire'],['monthly','Mensuelle'],['fortnight','Toutes les deux semaines'],['need','Selon besoin']];
const modes=[['low','Énergie faible'],['normal','Énergie normale'],['high','Énergie élevée'],['rest','Repos']];
const datePlus=(date,n)=>{let d=new Date(date+'T12:00:00');d.setDate(d.getDate()+n);return day(d)};
const weekday=()=> (new Date().getDay()+6)%7;
const monday=()=>datePlus(day(),-weekday());
const quota=q=>q.type==='weekly'?q.target||1:1;

const todayDone=q=>state.log.some(l=>l.questId===q.id&&l.date===day());
const completed=q=>count(q)>=quota(q)||todayDone(q);
const available=q=>!q.archived&&!domain(q.domain)[3]&&!completed(q)&&!state.goals.some(g=>g.id===q.goalId&&!active(g));
const scheduled=q=>q.type==='once'?(!q.due||q.due<=datePlus(day(),7)):onDate(q,day());
const selectField=(k,label,items,v)=>'<label>'+label+'<select name="'+k+'">'+opts(items,v)+'</select></label>';
const tick=(name,v,t,on)=>'<label class="tick"><input type="checkbox" name="'+name+'" value="'+esc(v)+'" '+(on?'checked':'')+'>'+esc(t)+'</label>';
function detailsFor(q){
  return input('target','Séances par semaine (rythme hebdomadaire uniquement)',quota(q),'number','min="1" max="7"')+
  '<p class="subtle">Jours de récurrence, facultatifs. Une validation par jour au maximum.</p><div class="actions">'+
  ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'].map((t,i)=>tick('days',i,t,q.days?.includes(String(i)))).join('')+'</div>'+
  input('micro','Micro-action de 2 à 5 minutes',q.micro)+tick('step','1','Jalon',q.step)+
  selectField('event','Événement pour les succès',[['','Aucun'],...Object.entries(events).slice(0,6)],q.event);
}
function rhythm(q){
  return (q.archived?'Archivée · ':'')+(q.moves?.some(m=>m.to===day())?'Reportée · ':'')+(q.step?'Jalon · ':'')+frequencies.find(f=>f[0]===q.type)[1]+
    (q.type==='weekly'?' · '+count(q)+'/'+quota(q):'')+
    (q.type!=='once'&&!scheduled(q)?' · Hors jour suggéré':'');
}
function suggestions(){
  if(state.energy==='rest')return [];
  const list=state.quests.filter(q=>available(q)&&(scheduled(q)||q.priority&&q.type==='once'||state.daily?.date===day()&&state.daily.ids.includes(q.id)));
  const focus=currentSeason()?.focus||[];
  const score=q=>Number(state.daily?.date===day()?state.daily.ids.includes(q.id):q.priority)*10000+Number(focus.includes(q.domain))*8+Number(state.goals.some(g=>g.id===q.goalId&&g.important))*20+(q.due&&q.due<=datePlus(day(),2)?35:0)+(state.energy==='low'?-(+q.minutes||q.xp):state.energy==='high'?(+q.minutes||q.xp):0);
  list.sort((a,b)=>score(b)-score(a)||(a.due||'9999').localeCompare(b.due||'9999'));
  const picked=[];
  while(list.length&&picked.length<(state.energy==='low'?2:3)){
    let i=list.findIndex(q=>(state.daily?.date===day()?state.daily.ids.includes(q.id):q.priority)||!picked.some(x=>x.domain===q.domain));
    picked.push(list.splice(Math.max(i,0),1)[0]);
  }
  return picked;
}
function controls(){
  return '<div class="between flow">'+selectField('energy','Mon rythme',modes,state.energy||'normal')+
    btn('start','Je n’arrive pas à commencer')+btn('priorities','Choisir mes priorités','','ghost')+'</div>';
}
const groups={areas:'Domaines',person:'Profil',vision:'Vision et valeurs',season:'Saison de 90 jours',goals:'Objectifs',steps:'Jalons',quests:'Quêtes',routines:'Routines',awards:'Succès'};
function preview(){
  return '<p class="muted">Choisis les éléments à ajouter. Ouvre chaque rubrique pour les consulter. Tes données restent intactes.</p>'+
    Object.entries(groups).map(([k,t])=>{
      const list=templates[k];
      const body=list?list.map(x=>k==='routines'?tick('routine',x.key,x.title+' · '+frequencies.find(f=>f[0]===x.type)[1]+' × '+x.target+' · '+x.xp+' XP',true):'<p>'+esc(x.title)+' · '+(k==='awards'?events[x.event]+' × '+x.target:domain(x.domain)[1]+(k==='routines'?' · '+frequencies.find(f=>f[0]===x.type)[1]+' × '+x.target+' · '+x.xp+' XP':''))+'</p>').join(''):
        k==='areas'?defaults.map(d=>d[1]).join(' · '):k==='season'?theme:Object.entries(k==='person'?identity:vision).map(([id,v])=>'<p><b>'+prompts[id]+'</b> · '+esc(v)+'</p>').join('');
      return '<div class="choice">'+tick('parts',k,t,true)+'<details><summary>Aperçu '+(list?'('+list.length+')':'')+'</summary>'+body+'</details></div>';
    }).join('')+input('alias','Pseudo local facultatif, si Profil est sélectionné',state.person?.alias);
}
const normalize=t=>t.trim().toLowerCase().replace(/[’]/g,"'").replace(/\s+/g,' ');
function install(parts,alias,routines=null){
  const has=k=>parts.includes(k);
  if(has('areas'))for(const d of defaults)if(!domains.some(x=>x[0]===d[0]))domains.push([...d]);
  if(has('person')){
    state.person={...identity,...state.person};
    if(alias&&!state.person.alias)state.person.alias=alias;
  }
  if(has('vision'))state.vision={...vision,...state.vision};
  const match=(arr,x)=>arr.find(y=>y.key===x.key)||arr.find(y=>y.domain===x.domain&&normalize(y.title)===normalize(x.title));
  for(const [k,list] of Object.entries(templates)){
    if(!has(k))continue;
    const arr=k==='goals'?state.goals:k==='awards'?state.awards:state.quests;
    for(const x of list){
      if(k==='routines'&&routines&&!routines.includes(x.key))continue;
      if(match(arr,x)||state.log.some(l=>l.questId==='seed_'+x.key))continue;
      const obj={...x,id:'seed_'+x.key};
      if(arr===state.goals)obj.horizon=x.domain==='music'?'music':x.domain==='career'?'career':'quarter';
      if(arr.some(y=>y.id===obj.id))continue;
      if(arr===state.quests){
        const g=x.parent&&match(state.goals,templates.goals.find(y=>y.key===x.parent));
        obj.goalId=g?.id||'';
        if(x.parent&&!g)obj.pendingParent=x.parent;
        if(x.type==='fortnight')obj.anchor=day();
        if(g)obj.domain=g.domain;
      }
      arr.push(obj);
    }
  }
  if(has('goals')){
    for(const q of state.quests){
      if(!q.pendingParent||q.goalId)continue;
      const model=templates.goals.find(x=>x.key===q.pendingParent);
      const g=model&&match(state.goals,model);
      if(g&&g.domain===q.domain){q.goalId=g.id;delete q.pendingParent;}
    }
    const initial=state.seasons.find(s=>s.id==='initial'&&s.pendingGoals);
    if(initial){
      initial.links=state.goals.filter(g=>['tracks','cases'].includes(g.key)).map(g=>g.id);
      delete initial.pendingGoals;
    }
  }
  if(has('season')&&!state.seasons.some(s=>s.id==='initial'||normalize(s.title)===normalize(theme)))
    state.seasons.push({id:'initial',pendingGoals:!has('goals')&&!state.goals.some(g=>['tracks','cases'].includes(g.key)),title:theme,theme:'90 jours pour transformer mes intentions en résultats.',start:day(),end:datePlus(day(),89),focus:['music','career'],links:state.goals.filter(g=>['tracks','cases'].includes(g.key)).map(g=>g.id),notes:''});
  state.configured=true;
}
function achieved(a){
  const dates=[...new Set(state.log.map(l=>l.date))].sort();
  const n=a.event==='first'?state.log.filter(l=>!l.bonus).length:a.event==='focus'?state.sessions.length:a.event==='days'?dates.length:a.event==='back'?Number(dates.some((d,i)=>i&&datePlus(dates[i-1],1)<d)):state.log.filter(l=>l.event===a.event).length;
  return n;
}
function earned(a){return achieved(a)>=a.target}
function badge(a){
  const n=achieved(a);
  return '<button class="badge '+(n>=a.target?'earned':'')+'" data-action="award" data-id="'+a.id+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[a.event]+'"/></svg><span>'+esc(a.title)+'<small>'+events[a.event]+' · '+Math.min(n,a.target)+'/'+a.target+'</small></span></button>';
}
const currentSeason=()=>state.seasons.filter(s=>s.start<=day()&&day()<=s.end).at(-1);
function seasonCard(s){
  const links=state.goals.filter(g=>s.links.includes(g.id));
  return '<article class="card stack"><div class="between"><h3>'+esc(s.title)+'</h3>'+btn('season','Modifier',s.id)+'</div><p class="subtle">'+s.start+' → '+s.end+'</p><div class="actions">'+s.focus.map(pill).join('')+'</div>'+
    state.goals.filter(g=>s.secondary?.includes(g.id)).map(g=>'<p class="muted">Secondaire · '+esc(g.title)+'</p>').join('')+links.map(g=>'<p>'+esc(g.title)+' · '+progress(g).percent+' %</p>').join('')+'<p>'+esc(s.theme)+'</p><p>'+esc(s.notes)+'</p></article>';
}
function settings(){
  const p=state.person||{};
  return '<div class="card hero"><h2>'+esc([p.alias,p.rank,p.role].filter(Boolean).join(' · ')||'Mon personnage')+'</h2><p>'+esc(p.aim)+'</p><div class="actions">'+btn('person','Modifier mon profil')+btn('vision','Vision et valeurs')+btn('week','Bilan hebdomadaire')+'</div></div>'+
    head('Paramètres')+'<div class="card between flow">Campagne de vie '+btn('setup','Prévisualiser et ajouter','','primary')+'</div>'+
    head('Saisons',btn('season','+ Saison'))+'<div class="stack">'+state.seasons.map(seasonCard).join('')+'</div>'+
    (state.awards.length?head('Succès')+'<div class="goalgrid">'+state.awards.map(badge).join('')+'</div>':'');
}
function mini(){
  const item=suggestions()[0]||state.quests.find(available)||state.goals.find(active);
  if(!item)return '<p>Choisis une première tâche puis crée une quête.</p>';
  const action=item.micro||({music:'Ouvrir mon projet musical',career:'Sélectionner un visuel',flat:'Ranger cinq objets'})[item.domain]||'Écrire la première étape de cette tâche';
  return '<h3>'+esc(item.title)+'</h3><p class="level">'+esc(action)+'</p><p>2 à 5 minutes · Sans XP supplémentaire</p>'+input('ref','',item.id,'hidden')+
  (!state.timer?'<button type="button" id="miniTimer">Démarrer 5 minutes</button>':'')+
  (state.starts.some(x=>x.date===day()&&x.ref===item.id)?'<p>Déjà réalisée aujourd’hui.</p>':'');
}

const box=document.querySelector('#options');
const configForm=box.querySelector('form');
const questions=['finished','forward','scattered','prep','block','ease','top'];
function fields(keys,data={}){
  return keys.map(k=>'<label>'+prompts[k]+'<textarea name="'+k+'">'+esc(data[k])+'</textarea></label>').join('');
}
function configure(kind,id=''){
  let body='',title=groups[kind],submit='Enregistrer';
  switch(kind){
    case 'priorities':
      title='Mes priorités';
      body=state.quests.filter(available).map(q=>tick('important',q.id,q.title,state.daily?.date===day()?state.daily.ids.includes(q.id):q.priority)).join('')||empty('Aucune quête en attente.');
      break;
    case 'setup':title='Ma campagne de vie';body=preview();submit='Ajouter ma sélection';break;
    case 'person':body=fields(['alias',...Object.keys(identity)],state.person);break;
    case 'vision':body=fields(Object.keys(vision),state.vision);break;
    case 'week':
      id=id||monday();title='Semaine du '+id;
      body=selectField('period','Semaine',[...new Set([monday(),...Object.keys(state.weeks)])].sort().reverse().map(d=>[d,d]),id)+fields(questions,state.weeks[id]);break;
    case 'start':title='Un petit pas';body=mini();submit='Action réalisée';break;
    case 'award':{
      const a=state.awards.find(x=>x.id===id);
      title='Modifier le succès';body=input('title','Nom',a.title,'text','required')+selectField('event','Événement',Object.entries(events),a.event)+input('target','Seuil (reprise toujours à 1)',a.target,'number','required min="1" step="1"')+tick('remove','1','Retirer ce succès',false);break;
    }
    case 'season':{
      const s=state.seasons.find(x=>x.id===id)||{start:day(),end:datePlus(day(),89),focus:['music','career'],links:[]};
      body=input('theme','Thème',s.theme)+input('title','Titre',s.title,'text','required')+input('start','Début',s.start,'date','required')+input('end','Fin incluse',s.end,'date','required')+
        '<h3>Campagnes principales · deux conseillées</h3>'+domains.map(([k,t])=>tick('focus',k,t,s.focus.includes(k))).join('')+
        '<h3>Objectifs principaux</h3>'+state.goals.map(g=>tick('links',g.id,g.title,s.links.includes(g.id))).join('')+
        '<details><summary>Objectifs secondaires</summary>'+state.goals.map(g=>tick('secondary',g.id,g.title,s.secondary?.includes(g.id))).join('')+'</details>'+
        '<label>Bilan final<textarea name="notes">'+esc(s.notes)+'</textarea></label>';break;
    }
    default:{const view=panels(kind,id);if(!view)return false;[title,body]=view;}
  }
  configForm.dataset.kind=kind;configForm.dataset.id=id;
  box.querySelector('h2').textContent=title;
  box.querySelector('section').innerHTML=body;
  box.querySelector('.primary').textContent=kind==='login'?'Se connecter':kind==='timer'?'Démarrer':submit;
  if(kind==='start'&&$('#miniTimer'))$('#miniTimer').onclick=()=>{
    const ref=configForm.elements.ref.value;
    configure('timer','5');
    configForm.elements.area.value='';
    if(state.quests.some(q=>q.id===ref))configForm.elements.task.value=ref;
    else configForm.elements.area.value=state.goals.find(g=>g.id===ref)?.domain||'';
  };
  box.querySelector('.primary').hidden=kind==='start'&&!configForm.elements.ref;
  box.querySelector('.error').textContent='';
  if(!box.open)box.showModal();
  box.scrollTop=0;return true;
}
configForm.onchange=e=>{
  if(e.target.name==='parts'&&e.target.value==='routines')for(const el of configForm.querySelectorAll('[name=routine]'))el.checked=e.target.checked;
  if(e.target.name==='period')configure('week',e.target.value);
  if(e.target.name==='start'&&e.target.value)configForm.elements.end.value=datePlus(e.target.value,89);
};
box.querySelector('.ghost').onclick=()=>box.close();
box.addEventListener('close',()=>{if(configForm.elements.password)configForm.reset()});
configForm.onsubmit=async e=>{
  e.preventDefault();
  const {kind,id}=configForm.dataset,f=new FormData(configForm),get=k=>String(f.get(k)||'').trim();
  const values=keys=>Object.fromEntries(keys.map(k=>[k,get(k)]));
  const error=t=>box.querySelector('.error').textContent=t;
  switch(kind){
    case 'priorities':
      if(f.getAll('important').length>3)return error('Choisis trois priorités maximum.');
      state.daily={date:day(),ids:f.getAll('important')};
      break;
    case 'setup':install(f.getAll('parts'),get('alias'),f.getAll('routine'));break;
    case 'person':state.person=values(['alias',...Object.keys(identity)]);break;
    case 'vision':state.vision=values(Object.keys(vision));break;
    case 'week':state.weeks[id]=values(questions);break;
    case 'start':
      if(get('ref')&&!state.starts.some(x=>x.date===day()&&x.ref===get('ref')))state.starts.push({ref:get('ref'),date:day()});break;
    case 'award':
      if(!get('title')||!Number.isSafeInteger(+get('target')))return error('Vérifie le nom et le seuil.');
      if(f.has('remove'))state.awards=state.awards.filter(a=>a.id!==id);
      else Object.assign(state.awards.find(a=>a.id===id),values(['title','event']),{target:get('event')==='back'?1:+get('target')});break;
    case 'season':{
      if(!get('title')||get('end')<get('start')||!validDate(get('end'))||!validDate(get('start')))return error('Vérifie le thème et les dates.');
      if(f.getAll('focus').length>3)return error('Trois domaines prioritaires maximum.');
      const s={id:id||uid(),...values(['title','theme','start','end','notes']),focus:f.getAll('focus'),links:f.getAll('links'),secondary:f.getAll('secondary').filter(k=>!f.getAll('links').includes(k))};
      for(const g of state.goals){
        if(s.links.includes(g.id)||s.secondary.includes(g.id))g.seasonId=s.id;
        else if(g.seasonId===s.id)delete g.seasonId;
      }
      if(id)Object.assign(state.seasons.find(x=>x.id===id),s);else state.seasons.push(s);break;
    }
    default:
      try{if(!await submitPanel(kind,id,f,get))return}
      catch(e){return error(e.message)}
  }
  if(kind!=='login')save();box.close();configForm.reset();render();if(kind!=='login')notify(kind==='start'?'Petit pas enregistré.':'Enregistré.');
};
function extend(s){
  const strings=o=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.values(o).every(x=>typeof x==='string');
  const positive=n=>Number.isSafeInteger(n)&&n>0;
  const array=(a,test)=>Array.isArray(a)&&a.every(test);
  const items=(a,test)=>array(a,x=>x&&safeId(x.id)&&typeof x.title==='string'&&test(x))&&new Set(a.map(x=>x.id)).size===a.length;
  for(const k of ['seasons','awards','starts'])s[k]??=[];
  s.weeks??={};
  if(!items(s.seasons,x=>validDate(x.start)&&validDate(x.end)&&array(x.focus,validDomain)&&array(x.links,safeId)&&(x.secondary===undefined||array(x.secondary,safeId))&&typeof x.notes==='string')||
    !items(s.awards,x=>typeof x.event==='string'&&Object.hasOwn(events,x.event)&&positive(x.target))||
    !array(s.starts,x=>x&&validDate(x.date)&&safeId(x.ref))||
    ![s.person,s.vision].every(o=>o===undefined||strings(o))||
    !s.weeks||typeof s.weeks!=='object'||Array.isArray(s.weeks)||!Object.entries(s.weeks).every(([d,v])=>validDate(d)&&strings(v))||
    !s.quests.every(q=>(q.target===undefined||positive(q.target)&&q.target<=7)&&(q.days===undefined||array(q.days,d=>typeof d==='string'&&/^[0-6]$/.test(d)))))throw Error('Campagne invalide.');
  return s;
}

let storageError='',raw,state=migrate(fresh());
loadLocal();
let page='home',filter='open',filterDomain='all',editing=null,timer;

function notify(t){if(storageError)t='Non sauvegardé. Vérifie le message en haut de page.';$('#toast').textContent=t;$('#toast').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('#toast').classList.remove('show'),2800);}
const total=()=>state.log.reduce((a,l)=>a+l.xp,0);

function ratio(qs){const done=qs.filter(completed).length;return {done,total:qs.length,percent:qs.length?Math.round(done/qs.length*100):0};}
function progress(g){
 const qs=state.quests.filter(q=>q.goalId===g.id&&q.type==='once'&&!q.optional&&!q.archived);
 return ratio(qs.filter(q=>!q.step||!qs.some(x=>x.milestone===q.id)));
}
const bar=(p,c)=>`<div class="bar" role="progressbar" aria-label="Progression" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><span style="width:${p}%;--color:${c||'#b4a0ff'}"></span></div>`;
const pill=id=>{const d=domain(id);return `<span class="pill" style="--color:${d[2]}">${esc(d[1])}</span>`;};
const empty=t=>`<div class="empty">${t}</div>`;
const head=(t,a='')=>`<div class="sectionhead"><h2>${t}</h2>${a}</div>`;
const btn=(a,t,id='',cls='')=>`<button class="${cls}" data-action="${a}" data-id="${esc(id)}">${t}</button>`;
function quest(q){let done=completed(q),g=state.goals.find(g=>g.id===q.goalId);return `<article class="card quest ${done?'done':''}"><button class="check" ${done&&q.type!=='once'&&!todayDone(q)?'disabled title="Quota atteint"':''} data-action="toggle" data-id="${q.id}" aria-pressed="${done}" aria-label="${done?'Annuler':'Valider'} ${esc(q.title)}">${done?'✓':''}</button><div class="content"><h3>${esc(q.title)}</h3><div class="subtle">${rhythm(q)}${q.minutes?' · '+esc(q.minutes)+' min':''}${q.time?' · '+esc(q.time):''}${q.planned?' · Session':''}${q.priority?' · Prioritaire':''}${g?' · '+esc(g.title):''}${q.due?' · '+esc(q.due):''}</div>${q.description?`<p class="subtle">${esc(q.description)}</p>`:''}</div><div class="nowrap"><div>${pill(q.domain)}</div><div class="subtle" style="text-align:right">+${q.xp} XP</div></div><details class="manage"><summary aria-label="Actions de la quête">•••</summary><div class="actions">${btn('editQuest','Modifier',q.id)}${btn('clone','Dupliquer',q.id)}${btn('archiveQ',q.archived?'Réactiver':'Archiver',q.id)}${!q.archived&&!done?btn('move','Reporter',q.id):''}${btn('deleteQuest','Suppr.',q.id,'danger')}</div></details></article>`;}
function goal(g){const p=progress(g);return `<article class="card goal"><div class="between">${pill(g.domain)}<span class="subtle">${g.archived?'Archivé':g.status==='pause'?'En pause':g.status==='done'?'Terminé':g.due?esc(g.due):'Sans échéance'}</span></div><h3>${g.boss?'Boss · ':''}${esc(g.title)}</h3>${g.boss?`<p class="subtle">${p.total-p.done} étape(s) restante(s) · +${esc(g.prize||500)} XP</p>`:''}${g.description?`<p class="muted">${esc(g.description)}</p>`:''}<div class="between"><span class="subtle">${p.done}/${p.total} ${p.total?'étapes obligatoires':'aucune étape obligatoire'}</span><strong>${p.percent}%</strong></div>${bar(p.percent,domain(g.domain)[2])}<div class="actions">${btn('goalQuest','+ Quête',g.id)}${btn('editGoal','Modifier',g.id)}${btn('archiveGoal',g.archived?'Réactiver':'Archiver',g.id)}${btn('deleteGoal','Suppr.',g.id,'danger')}</div></article>`;}
function history(limit=10){return state.log.length?[...state.log].reverse().slice(0,limit).map(l=>`<div class="history between"><div><strong>${esc(l.title)}</strong><div class="subtle">${esc(l.date)} · ${esc(domain(l.domain)[1])}</div></div><span class="pill">+${l.xp} XP</span></div>`).join(''):empty('Tes accomplissements apparaîtront ici.');}
function domainCards(compact=false){const focus=currentSeason()?.focus||['music','career'];return domains.filter(d=>!d[3]&&(!compact||focus.includes(d[0]))).map(d=>{const xp=state.log.filter(l=>l.domain===d[0]).reduce((a,l)=>a+l.xp,0),goals=state.goals.filter(g=>g.domain===d[0]&&active(g)),p=goals.length?Math.round(goals.reduce((a,g)=>a+progress(g).percent,0)/goals.length):0;return `<article class="card domain" style="--color:${d[2]}"><div class="between"><h3>${glyph(d[0])} ${esc(d[1])}</h3><span class="pill" style="--color:${d[2]}">${xp} XP</span></div><div class="subtle">Niveau ${1+Math.floor(xp/500)} · ${xp%500}/500 XP</div>${bar(xp%500/5,d[2])}<div class="subtle">${goals.length} objectif(s) actif(s) · ${p}% réalisés en moyenne</div></article>`;}).join('');}
function home(){const xp=total(),today=state.log.filter(l=>l.date===day()),goals=state.goals.filter(active),pending=suggestions();return `${state.configured?'':'<div class="card between flow welcome"><strong>Ta campagne de vie</strong>'+btn('setup','Découvrir les modèles','','primary')+btn('skip','Plus tard','','ghost')+'</div>'}<div class="card hero">${portrait()}<div class="between"><div><div class="eyebrow">${esc(state.person?.role||'Créatif')} · ${esc(currentSeason()?.title||'Progression')}</div><div class="level">Niveau ${1+Math.floor(xp/500)}</div></div><span class="pill">${xp} XP cumulés</span></div>${bar(xp%500/5)}<div class="between subtle"><span>${xp%500} / 500 XP</span><span>${500-xp%500} XP avant le niveau suivant</span></div></div><div class="stats" style="margin-top:12px"><div class="card stat"><strong>${today.reduce((a,l)=>a+l.xp,0)}</strong><span class="muted">XP aujourd’hui</span></div><div class="card stat"><strong>${state.log.filter(l=>!l.bonus).length}</strong><span class="muted">Quêtes validées</span></div><div class="card stat"><strong>${goals.length}</strong><span class="muted">Objectifs actifs</span></div></div>${controls()}${head(state.energy==='rest'?'Repos':'Quêtes prioritaires',btn('nav','Toutes les quêtes','quests','ghost'))}<div class="stack">${pending.map(quest).join('')||empty(state.energy==='rest'?'Rien à faire aujourd’hui.':'Aucune suggestion pour le moment.')}</div>${academy.homeCard()}${timerPanel()}${shortcuts()}${['once','routines'].map(k=>'<details class="section"><summary>'+(k==='once'?'Autres quêtes':'Entretien et routines')+'</summary>'+state.quests.filter(q=>available(q)&&!pending.includes(q)&&(k==='once'?q.type==='once':q.type!=='once'&&scheduled(q))).map(quest).join('')+'</details>').join('')}${head('Domaines prioritaires')}<div class="domains">${domainCards(true)}</div>${head('Objectifs actifs',btn('newGoal','+ Objectif','','ghost'))}<div class="goalgrid">${mainGoals().map(goal).join('')||empty('Crée un objectif pour donner une direction à tes efforts.')}</div>${head('Derniers accomplissements')}<div class="card">${history(5)}</div>`;}
function goalsPage(){return `<div class="between intro"><p class="muted">Transforme tes ambitions en étapes concrètes.</p>${btn('newGoal','+ Objectif','','primary')}</div><div class="goalgrid">${state.goals.filter(g=>!g.archived).map(goal).join('')||empty('Aucun objectif actif.')}</div>${head('Objectifs archivés')}<div class="goalgrid">${state.goals.filter(g=>g.archived).map(goal).join('')||empty('Aucun objectif archivé.')}</div>`;}
function questsPage(){const qs=state.quests.filter(q=>(filter==='archived'?q.archived:!q.archived)&&(filter==='archived'||filter==='all'||(filter==='done'?completed(q):!completed(q)))&&(filterDomain==='all'||q.domain===filterDomain));return `<div class="filters">${[['open','À faire'],['done','Terminées aujourd’hui / ponctuelles'],['all','Toutes'],['archived','Archives']].map(([id,t])=>`<button data-action="filter" data-id="${id}" class="${filter===id?'active':''}">${t}</button>`).join('')}</div><label> Domaine <select id="domainFilter"><option value="all">Tous les domaines</option>${domains.map(d=>`<option value="${d[0]}" ${filterDomain===d[0]?'selected':''}>${esc(d[1])}</option>`).join('')}</select></label><div class="stack">${qs.map(quest).join('')||empty('Aucune quête dans cette catégorie.')}</div>`;}
function profile(){const days=Array.from({length:7},(_,i)=>{let d=new Date();d.setDate(d.getDate()-6+i);let k=day(d);return {label:d.toLocaleDateString('fr-FR',{weekday:'short'}),xp:state.log.filter(l=>l.date===k).reduce((a,l)=>a+l.xp,0)};}),max=Math.max(1,...days.map(d=>d.xp));return `${shortcuts()}${portrait()}${addOns()}<div class="card hero"><div class="eyebrow">Ton personnage</div><div class="level">Niveau ${1+Math.floor(total()/500)}</div><p>${total()} XP · ${new Set(state.log.map(l=>l.date)).size} jours actifs</p>${bar(total()%500/5)}</div>${head('Les 7 derniers jours')}<div class="card"><div class="chart">${days.map(d=>`<div class="chartcol"><b>${d.xp}</b><span style="height:${Math.round(d.xp/max*94)}px"></span>${d.label}</div>`).join('')}</div><p class="subtle">XP obtenus par jour</p></div>${head('Historique')}<div class="card">${history(100)}</div>${head('Sauvegarde')}<div class="card stack"><p class="muted">Les données restent dans ce navigateur. Exporte une copie JSON régulièrement. L’import remplace toutes les données actuelles.</p><div class="profileactions">${btn('export','Exporter JSON','','primary')}${btn('import','Importer JSON')}${btn('example','Ajouter un exemple musique')}</div></div>`;}
function render(){state.energy=state.energyDays[day()]||'normal';document.body.dataset.fx=state.fx||'intense';document.documentElement.style.setProperty('--accent',colorOK(state.accent)?state.accent:'#A855F7');document.querySelector('aside .small').textContent=currentSeason()?.title||'PROGRESSION';const pages={academy:['Music Academy',academy.pageView],home:['Aujourd’hui',home],vision:['Ma vision',visionPage],growth:['Progression',tree],plan:['Planning',planning],report:['Bilan',report],settings:['Paramètres',optionsPage],flat:['Appartement',apartment],goals:['Objectifs',goalsPage],quests:['Quêtes',questsPage],profile:['Profil',profile]};$('#pageTitle').textContent=pages[page][0];$('#date').textContent=new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});$('#view').innerHTML=(storageError?`<div class="card warning">${esc(storageError)}</div>`:'')+pages[page][1]();document.querySelectorAll('nav button').forEach(b=>{b.classList.toggle('active',b.dataset.page===page);if(b.dataset.page===page)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});$('#domainFilter')?.addEventListener('change',e=>{filterDomain=e.target.value;render();});}
function go(p){if(p==='create'){editor('quest');return;}if(!['academy','vision','growth','plan','report','settings','flat','home','goals','quests','profile'].includes(p))return;page=p;render();window.scrollTo(0,0);}
const opts=(items,selected)=>items.map(([v,t])=>`<option value="${esc(v)}" ${v===selected?'selected':''}>${esc(t)}</option>`).join('');
const input=(name,label,value='',type='text',extra='')=>`<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
function editor(type,id='',goalId=''){const obj=(type==='goal'?state.goals:state.quests).find(x=>x.id===id)||{},g=state.goals.find(g=>g.id===goalId);editing={type,id};$('#modalTitle').textContent=(id?'Modifier ':'Créer ')+(type==='goal'?'un objectif':'une quête');$('#formError').textContent='';$('#fields').innerHTML=input('title','Titre',obj.title,'text','required maxlength="120"')+`<label>Description (facultative)<textarea name="description" maxlength="1000">${esc(obj.description)}</textarea></label><label>Domaine<select name="domain">${opts(domains.map(d=>[d[0],d[1]]),obj.domain||g?.domain||'music')}</select></label>`+input('due','Échéance (facultative)',obj.due,'date')+(type==='quest'?`<label>Objectif associé<select name="goalId">${opts([['','Aucun objectif'],...state.goals.map(g=>[g.id,g.title])],obj.goalId||goalId)}</select></label><label>Fréquence<select name="type" ${obj.type==='once'&&state.log.some(l=>l.questId===id)?'disabled':''}>${opts(obj.type!=='once'&&state.log.some(l=>l.questId===id)?frequencies.slice(1):frequencies,obj.type||'once')}</select></label>`+input('xp','Récompense XP',obj.xp??state.base??25,'number','required min="1" max="1000" step="1"')+`<label style="display:flex;align-items:center"><input style="width:auto" type="checkbox" name="priority" ${obj.priority?'checked':''}> Quête prioritaire</label>`+detailsFor(obj):'')+extraFields(type,obj);const f=$('#editor');f.elements.goalId?.addEventListener('change',()=>{let goal=state.goals.find(g=>g.id===f.elements.goalId.value);if(goal)f.elements.domain.value=goal.domain;});$('#modal').showModal();}
$('#editor').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target),get=k=>String(f.get(k)||'').trim();let {type,id}=editing,arr=type==='goal'?state.goals:state.quests,old=arr.find(x=>x.id===id),obj={id:id||uid(),title:get('title'),description:get('description'),domain:get('domain'),due:get('due')};if(!obj.title){$('#formError').textContent='Le titre est obligatoire.';return;}if(type==='goal'){obj.archived=old?.archived||false;}else{obj.goalId=get('goalId');obj.type=get('type')||old?.type||'once';obj.xp=Number(get('xp'));obj.priority=f.has('priority');obj.target=Number(get('target'))||1;obj.micro=get('micro');obj.days=f.getAll('days');obj.event=get('event');obj.step=f.has('step');const g=state.goals.find(g=>g.id===obj.goalId);if(g)obj.domain=g.domain;if(!Number.isInteger(obj.xp)||obj.xp<1||obj.xp>1000){$('#formError').textContent='XP : nombre entier de 1 à 1000.';return;}}const issue=enrich(obj,type,old,f,get);if(issue){$('#formError').textContent=issue;return;}if(old){delete old.pendingParent;Object.assign(old,obj);}else arr.push(obj);save();$('#modal').close();render();notify('Enregistré.');});

function action(a,id){if(configure(a,id))return;const q=state.quests.find(x=>x.id===id),g=state.goals.find(x=>x.id===id);if(moreActions(a,id,q))return;switch(a){case'skip':state.configured=true;break;case'nav':go(id);return;case'filter':filter=id;render();return;case'newGoal':editor('goal');return;case'goalQuest':editor('quest','',id);return;case'editQuest':if(q)editor('quest',id);return;case'editGoal':if(g)editor('goal',id);return;case'toggle':if(q)toggle(q);return;case'archiveGoal':if(g)g.archived=!g.archived;break;case'deleteGoal':if(!g||!confirm('Supprimer cet objectif ? Ses quêtes seront conservées sans objectif associé.'))return;state.goals=state.goals.filter(x=>x.id!==id);state.quests.filter(q=>q.goalId===id).forEach(q=>{q.goalId='';q.milestone='';q.step=false;q.boss=false;});break;case'deleteQuest':if(!q||!confirm('Supprimer cette quête ? Les XP déjà gagnés restent dans ton historique.'))return;state.quests=state.quests.filter(x=>x.id!==id);state.quests.filter(x=>x.milestone===id).forEach(x=>x.milestone='');break;case'export':{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));a.download=`life-rpg-${day()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);return;}case'import':$('#importFile').click();return;case'example':{if(!confirm('Ajouter un objectif exemple et trois quêtes ?'))return;const gid=uid();state.goals.push({id:gid,title:'Terminer un morceau',description:'Un premier export complet, même imparfait.',domain:'music',due:'',archived:false});[['Terminer l’arrangement',50],['Mixer le morceau',50],['Exporter le morceau',100]].forEach(([title,xp],i)=>state.quests.push({id:uid(),title,description:'',domain:'music',goalId:gid,due:'',type:'once',xp,priority:i===0}));break;}default:return;}save();render();notify('Modifications enregistrées.');}
$('#view').addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(b)action(b.dataset.action,b.dataset.id);});$('#nav').addEventListener('click',e=>{const b=e.target.closest('button[data-page]');if(b)go(b.dataset.page);});$('.brand').addEventListener('click',e=>{e.preventDefault();go('home');});$('#newQuest').addEventListener('click',()=>editor('quest'));$('#close').addEventListener('click',()=>$('#modal').close());$('#cancel').addEventListener('click',()=>$('#modal').close());$('#importFile').addEventListener('change',async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;try{if(replaceData(JSON.parse(await file.text())))notify('Sauvegarde importée.');}catch(err){alert('Import impossible : '+err.message);}});$('#view').addEventListener('change',e=>{if(e.target.name==='energy'){state.energyDays[day()]=e.target.value;save();render();}});
let lastDay=day();setInterval(()=>{if(lastDay!==day()){lastDay=day();render();}},30000);window.addEventListener('focus',()=>{if(lastDay!==day()){lastDay=day();render();}});bindUI();academy.bind();render();
