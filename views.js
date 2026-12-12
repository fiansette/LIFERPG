'use strict';
let cursor,weekOf,chosen,calendarMode='week',planDomain='',treeDomain='',treeGoal='';
const glyphs={
 home:'M3 11L12 3L21 11V21H15V14H9V21H3Z',vision:'M2 12Q12 -3 22 12Q12 27 2 12ZM9 12A3 3 0 1 0 15 12A3 3 0 1 0 9 12',
 growth:'M4 20V14H8V20ZM10 20V9H14V20ZM16 20V4H20V20Z',create:'M12 4V20M4 12H20',
 plan:'M3 5H21V21H3ZM3 10H21M8 3V7M16 3V7',profile:'M3 21Q12 6 21 21M7 8A5 5 0 1 0 17 8A5 5 0 1 0 7 8',
 settings:'M3 7H21M3 17H21M7 4V10M17 14V20',report:'M5 3H19V21H5ZM9 8H15M9 12H15M9 16H13',
 music:'M8 18V6L20 3V15M8 18A3 3 0 1 1 7 16M20 15A3 3 0 1 1 19 13',career:icons.case,health:icons.sport,
 mind:icons.out,money:'M3 12L12 3L21 12L12 21ZM8 12H16',social:'M3 19Q8 9 13 19M11 19Q16 9 21 19M8 6V9M16 6V9',
 life:icons.days,creative:icons.export,org:icons.first,flat:icons.house
};
function glyph(k){
  return '<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="'+(Object.hasOwn(glyphs,k)?glyphs[k]:icons.days)+'"/></svg>';
}
function menu(){
  $('#nav').innerHTML=[['home','Aujourd’hui'],['vision','Ma vision'],['growth','Progression'],['create','Créer'],['plan','Planning'],['report','Bilan'],['profile','Profil'],['settings','Paramètres']].map(([k,t])=>'<button data-page="'+k+'">'+glyph(k)+'<span>'+t+'</span></button>').join('');
}
const titles=[[1,'L’Explorateur'],[5,'L’Apprenti'],[10,'Le Bâtisseur'],[20,'L’Architecte'],[35,'Le Stratège'],[50,'Le Maître d’œuvre'],[75,'Le Visionnaire'],[100,'Le Légendaire']];
function portrait(){
  const level=1+Math.floor(total()/500),p=state.person||{},tier=titles.filter(t=>level>=t[0]).length;
  const symbol=state.avatar?'<img alt="" src="'+state.avatar+'">':p.alias?esc(p.alias.slice(0,2).toUpperCase()):glyph('life');
  return '<div class="portrait"><div class="ring" style="--pct:'+total()%500/5+'%"><div>'+symbol+'</div></div><div><h2>'+esc(p.alias||'Mon personnage')+'</h2><p class="muted">'+esc(state.titleChoice&&titles.some(([n,t])=>n<=level&&t===state.titleChoice)?state.titleChoice:p.rank||titles[tier-1][1])+'</p></div><div class="crest">'+glyph(Object.keys(glyphs)[tier-1])+' NV. '+level+'</div></div>';
}
const navTo=(id,t)=>btn('nav',t,id);
function shortcuts(){
  return '<div class="actions shortcuts">'+navTo('academy','Music Academy')+navTo('goals','Objectifs')+navTo('quests','Quêtes')+navTo('flat','Appartement')+navTo('vision','Ma vision')+navTo('report','Bilan')+navTo('settings','Paramètres')+'</div>';
}
function visionPage(){
  const v=state.vision||{};
  return '<div class="card hero"><h2>Mon identité</h2><p>'+esc(state.person?.aim||'Qui veux-tu devenir ?')+'</p><div class="actions">'+btn('person','Mon identité')+btn('vision','Modifier ma vision')+'</div></div><div class="goalgrid section">'+Object.keys(vision).map(k=>'<div class="card stack"><div class="eyebrow">'+prompts[k]+'</div><p>'+esc(v[k]||'À définir')+'</p>'+state.goals.filter(g=>g.horizon===k).map(g=>btn('editGoal',esc(g.title),g.id)).join('')+'</div>').join('')+'</div>';
}
function links(list){return [['','Aucun'],...list.map(x=>[x.id,x.title])]}
function extraFields(type,x){
  if(type==='goal')return selectField('horizon','Vision',[['','Aucune'],...Object.keys(vision).map(k=>[k,prompts[k]])],x.horizon)+
    selectField('seasonId','Saison',links(state.seasons),x.seasonId||state.seasons.find(s=>s.links.includes(x.id))?.id)+
    selectField('status','État',[['active','Actif'],['pause','En pause'],['done','Terminé']],x.status)+input('begin','Début',x.begin,'date')+
    selectField('dep','Après cet objectif',links(state.goals.filter(g=>g.id!==x.id)),x.dep)+tick('important','1','Objectif prioritaire',x.important)+
    tick('boss','1','Boss à la dernière étape obligatoire',x.boss)+input('prize','Bonus de boss',x.prize||500,'number','min="1" max="1000"');
  return input('time','Heure',x.time,'time')+input('minutes','Durée en minutes',x.minutes,'number','min="1" max="1440"')+
    selectField('milestone','Jalon associé',links(state.quests.filter(q=>q.step&&q.id!==x.id)),x.milestone)+
    tick('optional','1','Facultative pour la progression',x.optional)+tick('boss','1','Jalon boss (récompense de la quête)',x.boss)+tick('planned','1','Session de concentration planifiée',x.planned);
}
function enrich(obj,type,old,f,get){
  if(type==='goal'){
    Object.assign(obj,{horizon:get('horizon'),begin:get('begin'),dep:get('dep'),status:get('status'),important:f.has('important'),boss:f.has('boss'),prize:+get('prize')||500,seasonId:get('seasonId')});
    if(hasCycle(obj.id,obj.dep,state.goals))return 'Cette dépendance crée une boucle.';
    if(obj.begin&&obj.due&&obj.begin>obj.due)return 'Vérifie les dates.';
    for(const s of state.seasons){
      if(s.id===obj.seasonId&&!s.links.includes(obj.id)&&!s.secondary?.includes(obj.id))s.links.push(obj.id);
      if(s.id!==obj.seasonId&&(s.id===old?.seasonId||!old?.seasonId)){
        s.links=s.links.filter(id=>id!==obj.id);
        if(s.secondary)s.secondary=s.secondary.filter(id=>id!==obj.id);
      }
    }
    if(old)for(const q of state.quests)if(q.goalId===old.id)q.domain=obj.domain;
  }else{
    Object.assign(obj,{minutes:get('minutes'),time:get('time'),milestone:get('milestone'),optional:f.has('optional'),boss:f.has('boss'),planned:f.has('planned'),anchor:old?.anchor||obj.due||day()});
    if(obj.step&&(obj.type!=='once'||obj.milestone||(!obj.goalId&&!old?.pendingParent)))return 'Un jalon est ponctuel et rattaché à un objectif.';
    if(obj.boss&&!obj.step)return 'Coche Jalon pour créer un boss.';
    if(obj.milestone&&!state.quests.some(m=>m.id===obj.milestone&&m.goalId===obj.goalId&&m.step))return 'Sélectionne un jalon de cet objectif.';
    if(old?.step&&(!obj.step||obj.goalId!==old.goalId)&&state.quests.some(x=>x.milestone===obj.id))return 'Détache d’abord les quêtes de ce jalon.';
    if(obj.type==='fortnight'&&obj.due)obj.anchor=obj.due;
  }
}
function tree(){
  const gs=state.goals.filter(g=>!g.archived&&(!treeDomain||g.domain===treeDomain)&&(!treeGoal||g.id===treeGoal));
  function branch(g){
    const qs=state.quests.filter(q=>q.goalId===g.id&&!q.archived);
    const dep=state.goals.find(x=>x.id===g.dep),wait=dep&&progress(dep).percent<100&&dep.status!=='done';
    const p=progress(g);
    const node=q=>btn('editQuest',(completed(q)?'✓ ':'')+(q.boss?'Boss · ':q.step?'Jalon · ':'')+esc(q.title)+' · '+q.xp+' XP',q.id,completed(q)?'lit':'');
    return '<article class="card branch" style="--color:'+domain(g.domain)[2]+'">'+pill(g.domain)+
      '<p class="subtle">'+(p.percent===100||g.status==='done'?'Terminé':wait?'Après '+esc(dep.title):g.status==='pause'?'En pause':p.done?'En cours':'Disponible')+'</p>'+
      btn('editGoal',(g.boss?'Boss · ':'')+esc(g.title)+' · '+p.percent+' %',g.id,wait?'locked':'')+
      '<div class="twigs">'+qs.filter(q=>!q.milestone||!qs.some(x=>x.id===q.milestone)).map(q=>node(q)+(q.step?'<div class="twigs">'+qs.filter(c=>c.milestone===q.id).map(node).join('')+'</div>':'')).join('')+'</div>'+btn('detailTree','Isoler cet objectif',g.id)+'</article>';
  }
  return shortcuts()+head('Domaines',btn('newGoal','+ Objectif'))+'<div class="domains">'+domainCards()+'</div>'+head('Arbres de progression',btn('allTree','Tout afficher'))+
    selectField('treeDomain','Domaine',[['','Tous'],...domains],treeDomain)+'<div class="goalgrid">'+(gs.map(branch).join('')||empty('Aucun objectif dans cette sélection.'))+'</div>';
}
function apartment(){
  const qs=state.quests.filter(q=>q.domain==='flat'&&!q.archived);
  const logs=state.log.filter(l=>l.domain==='flat');
  return '<div class="card hero"><h2>'+logs.filter(l=>l.date>=monday()).length+' actions cette semaine</h2><div class="actions">'+btn('quick','Ranger · 5 min','5')+btn('quick','Ranger · 10 min','10')+'</div></div>'+
    qs.map(q=>{
      const last=logs.filter(l=>l.questId===q.id).at(-1);
      const next=Array.from({length:62},(_,i)=>datePlus(day(),i)).find(d=>onDate(q,d)&&count(q,d)<quota(q)&&!state.log.some(l=>l.questId===q.id&&l.date===d));
      return '<div class="section"><p class="subtle">Dernière fois · '+(last?.date||'—')+'　Prochaine · '+(next||'Au choix')+'</p>'+quest(q)+'</div>';
    }).join('')+head('Historique')+logs.slice(-20).reverse().map(l=>'<p>'+l.date+' · '+esc(l.title)+'</p>').join('');
}
function optionsPage(){
  return shortcuts()+settings()+head('Personnalisation')+'<div class="actions">'+btn('style','Apparence et XP')+btn('avatar','Avatar et titre')+btn('priorities','Priorités du jour')+navTo('quests','Routines')+btn('domain','+ Domaine')+'</div>'+
    domains.map(([id,t,c,hidden])=>'<div class="between flow">'+pill(id)+'<div class="actions">'+(hidden?'Archivé':'')+(id===domains[0][0]?'':btn('up','Monter',id))+btn('domain','Modifier',id)+'</div></div>').join('')+
    head('Sauvegardes')+'<div class="actions">'+btn('export','Export complet')+btn('light','Sans journal, énergie ni académie')+btn('import','Importer JSON')+btn('restore','Restaurer la copie locale')+btn('old','Restaurer la V1')+btn('cloudCopy','Copie avant envoi')+btn('reset','Réinitialiser','','danger')+'</div>'+
    head('Synchronisation')+'<div class="card stack"><p id="syncLabel">'+esc(cloudStatus)+'</p><p class="subtle">Journal et énergie du jour restent locaux. Les autres données, y compris les textes libres et bilans, seront partagées avec ton projet si tu actives la synchronisation.</p><div class="actions">'+
    (session?btn('sync','Synchroniser')+btn('logout','Déconnexion'):btn('login','Configurer Supabase'))+
    (conflict?btn('remote','Garder la version distante')+btn('local','Garder cet appareil')+btn('inspect','Exporter la version distante'):'')+'</div></div>'+
    head('Installation iPhone')+'<p>Ouvre le site HTTPS dans Safari, touche Partager puis Sur l’écran d’accueil et active Ouvrir comme app web.</p>';
}

function timerPanel(){
  return '<div class="card between flow"><strong id="clock">'+clockText()+'</strong><div class="actions">'+(state.timer?btn('pause',state.timer.until?'Pause':'Reprendre')+btn('stop','Arrêter'):btn('timer','Concentration'))+btn('manual','Saisir une durée')+'</div></div>';
}
const remaining=t=>t.until?Math.max(0,t.until-Date.now()):t.ms;
function clockText(){
  if(!state.timer)return 'Temps de concentration';
  const n=Math.ceil(remaining(state.timer)/1000);
  return Math.floor(n/60)+' min '+String(n%60).padStart(2,'0')+' s';
}
function tickTimer(){
  if(!state.timer)return;
  if(remaining(state.timer)<=0){
    const unlocked=state.awards.filter(a=>a.event==='focus'&&!earned(a));
    state.sessions.push({...state.timer,id:uid(),date:day(new Date(state.timer.until||Date.now()))});
    delete state.timer;save();render();notify('Session terminée. '+unlocked.filter(earned).map(a=>a.title).join(' · '));
  }
  if($('#clock'))$('#clock').textContent=clockText();
}
// Seules les dates de la fenêtre consultée sont projetées.
function projected(q,d){
  if(!onDate(q,d))return false;
  if(q.type==='once'||q.type==='daily'||q.moves?.some(x=>x.to===d))return true;
  if(q.type==='need'||count(q,d)>=quota(q))return false;
  const start=periodStart(q,d);
  if(start<periodStart(q,day()))return false;
  let left=quota(q)-count(q,d);
  for(let t=start<day()?day():start;t<d;t=datePlus(t,1)){
    if(onDate(q,t)&&!state.log.some(l=>l.questId===q.id&&l.date===t))left--;
    if(!left)return false;
  }
  return left>0;
}
function planning(){
  cursor??=day();chosen??=cursor;
  const month=calendarMode==='month',first=month?cursor.slice(0,7)+'-01':cursor;
  const offset=(new Date(first+'T12:00:00').getDay()+6)%7;
  const start=calendarMode==='list'?cursor:datePlus(first,-offset);
  const dates=Array.from({length:month?42:calendarMode==='list'?14:7},(_,i)=>datePlus(start,i));
  if(!dates.includes(chosen))chosen=first;
  const match=x=>!x.archived&&(!planDomain||x.domain===planDomain);
  const items=d=>state.quests.filter(q=>match(q)&&(projected(q,d)||state.log.some(l=>l.questId===q.id&&l.date===d))&&(q.type==='once'||count(q,d)<quota(q)||state.log.some(l=>l.questId===q.id&&l.date===d)));
  const goals=d=>state.goals.filter(g=>match(g)&&g.due===d);
  function agenda(d){
    return head(d,btn('at','+ Quête',d))+goals(d).map(g=>btn('editGoal','Objectif · '+esc(g.title),g.id)).join('')+
      items(d).sort((a,b)=>String(a.time||'').localeCompare(b.time||'')).map(q=>d===day()?quest(q):
      '<div class="between flow">'+btn('editQuest',(q.moves?.some(x=>x.to===d)?'Reportée · ':'')+(state.log.some(l=>l.questId===q.id&&(q.type==='once'||l.date===d))?'✓ ':d>day()?'À venir · ':'Disponible · ')+(q.step?'Jalon · ':q.planned?'Session · ':'')+esc(q.time)+' '+esc(q.title),q.id)+btn('moveDay','Reporter',q.id+'|'+d)+'</div>').join('');
  }
  return '<div class="actions">'+btn('mode','Mois','month')+btn('mode','Semaine','week')+btn('mode','Liste','list')+btn('now','Aujourd’hui')+'</div>'+
    selectField('planDomain','Domaine',[['','Tous'],...domains],planDomain)+
    '<div class="between">'+btn('period','←','-1')+'<strong>'+new Date(first+'T12:00:00').toLocaleDateString('fr-FR',{month:'long',year:'numeric'})+'</strong>'+btn('period','→','1')+'</div>'+
    (calendarMode==='list'?dates.map(agenda).join(''):'<div class="calendar">'+['L','M','M','J','V','S','D'].map(t=>'<span>'+t+'</span>').join('')+dates.map(d=>btn('date',Number(d.slice(-2))+'<small>'+(items(d).length+goals(d).length||'')+'</small>',d,d===chosen?'primary':d===day()?'lit':'')).join('')+'</div>'+agenda(chosen))+
    head('Sans échéance')+state.quests.filter(q=>match(q)&&!q.due&&q.type==='once'&&!completed(q)).map(quest).join('');
}
function report(){
  weekOf??=monday();
  const dates=Array.from({length:7},(_,i)=>datePlus(weekOf,i));
  const logs=state.log.filter(l=>dates.includes(l.date));
  const xp=list=>list.reduce((a,l)=>a+l.xp,0);
  const amounts=dates.map(d=>xp(logs.filter(l=>l.date===d)));
  const sessions=state.sessions.filter(s=>dates.includes(s.date));
  return '<div class="between">'+btn('weekNav','←','-7')+weekOf+' → '+dates[6]+btn('weekNav','→','7')+'</div>'+
    '<div class="card hero section"><h2>'+xp(logs)+' XP · '+sessions.reduce((n,x)=>n+x.minutes,0)+' min</h2><p>'+logs.filter(l=>!l.bonus&&!l.step).length+' quêtes · '+logs.filter(l=>l.step).length+' jalons · '+logs.filter(l=>l.boss).length+' boss · '+state.goals.filter(g=>dates.includes(g.finished)).length+' objectifs</p><p>'+new Set(state.log.map(l=>l.date)).size+' jours actifs cumulés</p>'+
    '<div class="chart">'+amounts.map((n,i)=>'<div class="chartcol">'+n+'<span style="height:'+90*n/Math.max(1,...amounts)+'px"></span>'+dates[i].slice(-2)+'</div>').join('')+'</div>'+btn('week','Mon bilan facultatif',weekOf)+'</div>'+
    domains.filter(d=>logs.some(l=>l.domain===d[0])).map(d=>'<p class="section">'+pill(d[0])+' '+xp(logs.filter(l=>l.domain===d[0]))+' XP</p>').join('')+
    head('Concentration')+sessions.map(s=>'<p>'+s.date+' · '+s.minutes+' min · '+esc(s.label)+'</p>').join('')+
    head('Objectifs principaux')+mainGoals().map(goal).join('');
}
function mainGoals(){
  const s=currentSeason();
  return state.goals.filter(active).sort((a,b)=>Number(b.important||s?.links.includes(b.id)||false)-Number(a.important||s?.links.includes(a.id)||false)).slice(0,4);
}
function addOns(){
  return head('Journal local',btn('note','+ Note'))+'<div class="card stack"><p class="subtle">Stockage local non chiffré, accessible aux personnes utilisant ce profil de navigateur. Hors synchronisation.</p>'+btn('hideNotes',state.showNotes?'Masquer':'Afficher les notes')+
    (state.showNotes?[...state.journal].reverse().map(n=>btn('note',n.date+' · '+esc(n.note),n.id)).join(''):'')+'</div>'+
    head('Récompenses personnelles',btn('gift','+ Récompense'))+state.gifts.map(x=>btn('gift',esc(x.title)+' · '+(x.used?'Utilisée':ready(x)?'Disponible':'Verrouillée'),x.id)).join('');
}
function ready(x){
  if(x.link?.startsWith?.('goal:'))return state.goals.some(g=>'goal:'+g.id===x.link&&(progress(g).percent===100||g.status==='done'));
  if(x.link?.startsWith?.('award:'))return state.awards.some(a=>'award:'+a.id===x.link&&earned(a));
  return 1+Math.floor(total()/500)>=x.level;
}
function panels(kind,id){
  const q=state.quests.find(x=>x.id===id.split('|')[0]);
  const d=domains.find(d=>d[0]===id);
  const n=state.journal.find(x=>x.id===id)||{};
  const gift=state.gifts.find(x=>x.id===id)||{};
  switch(kind){
    case 'login':return ['Supabase · compte existant','<p>Utilise un profil de navigateur privé dédié à ce compte. La déconnexion conserve les données locales. La session réseau prend fin au rechargement.</p>'+input('url','Adresse du projet','','url','required')+input('public','Clé sb_publishable_','','text','required')+input('email','E-mail','','email','required')+input('password','Mot de passe','','password','required')+'<label class="tick"><input type="checkbox" required>J’autorise l’envoi de mes données, y compris les objectifs de santé et les bilans, hors journal et énergie quotidienne.</label>'];
    case 'domain':return ['Domaine',input('title','Nom',d?.[1],'text','required')+input('color','Couleur',d?.[2]||'#a855f7','color')+tick('hidden','1','Archiver',d?.[3])];
    case 'style':return ['Apparence',input('accent','Accent',state.accent||'#a855f7','color')+selectField('fx','Effets',[['intense','Intenses'],['normal','Normaux'],['quiet','Sobres']],state.fx)+input('base','XP par défaut',state.base||25,'number','min="1" max="1000" required')];
    case 'avatar':return ['Personnage',selectField('rank','Titre débloqué',[['','Titre du profil'],...titles.filter(t=>t[0]<=1+Math.floor(total()/500)).map(t=>[t[1],t[1]])],state.titleChoice)+'<label>Image personnelle<input name="picture" type="file" accept="image/*"></label>'+tick('clear','1','Retirer l’image',false)];
    case 'moveDay':case 'move':return ['Reporter · '+q.title,input('to','Nouvelle date',datePlus(id.split('|')[1]||day(),1),'date','required')+(q.type==='once'?'':tick('ignore','1','Ignorer cette occurrence',false))];
    case 'timer':case 'manual':return ['Concentration',input('minutes','Minutes',id||25,'number','required min="1" max="1440" list="minutes"')+'<datalist id="minutes">'+[5,15,25,45,60].map(m=>'<option>'+m+'</option>').join('')+'</datalist>'+selectField('task','Quête',links(state.quests.filter(available)),'')+selectField('area','Domaine',[['','Aucun'],...domains],id?'flat':'')];
    case 'note':return ['Journal',input('date','Date',n.date||day(),'date','required')+['Humeur','Énergie','Stress'].map(t=>input(t,t,n[t],'number','min="1" max="5"')).join('')+'<label>Note personnelle<textarea name="note">'+esc(n.note)+'</textarea></label>'+(id?tick('remove','1','Supprimer',false):'')];
    case 'gift':return ['Récompense',input('title','Activité ou expérience',gift.title,'text','required')+selectField('link','Condition',[['','Niveau'],...state.goals.map(g=>['goal:'+g.id,g.title]),...state.awards.map(a=>['award:'+a.id,a.title])],gift.link)+input('level','Niveau',gift.level||2,'number','required min="1"')+(gift.used||ready(gift)?tick('used','1','Utilisée',gift.used):'')];
  }
}
async function submitPanel(kind,id,f,get){
  switch(kind){
    case 'login':await connectCloud(f);break;
    case 'domain':{
      const data=[id||uid(),get('title'),get('color'),f.has('hidden')];
      if(!data[1])throw Error('Nom obligatoire');
      if(id)domains[domains.findIndex(d=>d[0]===id)]=data;else domains.push(data);break;
    }
    case 'avatar':{
      const file=f.get('picture');
      if(file?.size){
        const bitmap=await createImageBitmap(file),size=Math.min(bitmap.width,bitmap.height);
        const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
        canvas.getContext('2d').drawImage(bitmap,(bitmap.width-size)/2,(bitmap.height-size)/2,size,size,0,0,192,192);
        state.avatar=canvas.toDataURL('image/jpeg',.84);bitmap.close();
      }else if(f.has('clear'))delete state.avatar;
      state.titleChoice=get('rank');break;
    }
    case 'style':Object.assign(state,{accent:get('accent'),base:+get('base'),fx:get('fx')});break;
    case 'moveDay':case 'move':{
      const [qid,from=day()]=id.split('|'),q=state.quests.find(x=>x.id===qid);
      if(q.type==='once')q.due=get('to');
      else{
        q.moves=(q.moves||[]).filter(m=>m.from!==from);
        q.moves.push({from,to:f.has('ignore')?'':get('to')});
      }break;
    }
    case 'timer':case 'manual':{
      const minutes=+get('minutes'),task=state.quests.find(q=>q.id===get('task'));
      const entry={minutes,label:task?.title||domains.find(d=>d[0]===get('area'))?.[1]||'',questId:get('task'),domain:task?.domain||get('area')};
      if(kind==='manual')state.sessions.push({...entry,date:day(),id:uid()});
      else{
        if(state.timer)throw Error('Une session est déjà en cours.');
        state.timer={...entry,ms:minutes*60000,until:Date.now()+minutes*60000};
      }break;
    }
    case 'gift':case 'note':{
      const arr=kind==='gift'?state.gifts:state.journal;
      const item={...Object.fromEntries(f),id:id||uid()};
      if(f.has('remove')&&!confirm('Supprimer cette note ?'))return false;
      if(id)arr.splice(arr.findIndex(x=>x.id===id),1);
      if(!f.has('remove'))arr.push(item);
      break;
    }
  }
  return true;
}

function moreActions(a,id,q){
  try{
    switch(a){
      case 'sync':synchronize();return true;
      case 'logout':logout();return true;
      case 'inspect':download(conflict.payload);return true;
      case 'remote':case 'local':if(confirm('Remplacer l’autre version ? Une copie locale sera conservée.'))synchronize(a);return true;
      case 'light':download(sharedData(state));return true;
      case 'restore':case 'old':case 'cloudCopy':{
        const data=localStorage.getItem(a==='restore'?backupKey:a==='old'?'life-rpg-backup-v1':'life-rpg-cloud-backup');
        if(!data)throw Error('Aucune copie disponible.');
        replaceData(JSON.parse(data));return true;
      }
      case 'reset':
        if(session)throw Error('Déconnecte-toi avant la réinitialisation locale.');
        if(confirm('Télécharger une sauvegarde complète avant de continuer ?'))download(state);
        if(prompt('Saisis EFFACER pour réinitialiser les données actives de cet appareil. Les sauvegardes restent accessibles.')==='EFFACER')replaceData(fresh());
        return true;
      case 'quick':configure('timer',id);return true;
      case 'pause':{
        const t=state.timer;
        if(t.until){t.ms=remaining(t);delete t.until}else t.until=Date.now()+t.ms;
        break;
      }
      case 'stop':delete state.timer;break;
      case 'up':{
        const i=domains.findIndex(d=>d[0]===id);
        if(i>0)domains.splice(i-1,0,domains.splice(i,1)[0]);break;
      }
      case 'hideNotes':state.showNotes=!state.showNotes;break;
      case 'clone':{
        const copy={...q,id:uid(),title:q.title+' · copie',priority:false,moves:[]};
        delete copy.key;state.quests.push(copy);break;
      }
      case 'archiveQ':q.archived=!q.archived;break;
      case 'detailTree':treeGoal=id;break;
      case 'allTree':treeGoal=treeDomain='';break;
      case 'weekNav':weekOf=datePlus(weekOf,+id);break;
      case 'mode':calendarMode=id;cursor=chosen;break;
      case 'now':cursor=chosen=day();break;
      case 'period':
        if(calendarMode==='month'){
          const d=new Date(cursor.slice(0,7)+'-01T12:00:00');d.setMonth(d.getMonth()+Number(id));cursor=day(d);
        }else cursor=datePlus(cursor,(calendarMode==='list'?14:7)*Number(id));
        chosen=cursor;break;
      case 'date':chosen=id;break;
      case 'at':editor('quest');$('#editor').elements.due.value=id;return true;
      default:return false;
    }
    if(['pause','stop','up','hideNotes','clone','archiveQ'].includes(a))save();
    render();return true;
  }catch(e){alert(e.message);return true}
}
function bindUI(){
  menu();
  $('#view').addEventListener('change',e=>{
    if(e.target.name==='treeDomain'){treeDomain=e.target.value;treeGoal='';render()}
    if(e.target.name==='planDomain'){planDomain=e.target.value;render()}
  });
  setInterval(tickTimer,1000);
  window.addEventListener('focus',tickTimer);
  if('serviceWorker' in navigator&&location.protocol!=='file:'){
    navigator.serviceWorker.register('./service-worker.js').catch(()=>notify('Mode hors connexion indisponible.'));
  }
}
