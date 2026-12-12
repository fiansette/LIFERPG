'use strict';
const academy=(()=>{
  const {lessons,paths,axes,weeks,links,formats,checks}=studioContent;
  const byId=id=>lessons.find(x=>x.id===id);
  const number=x=>lessons.indexOf(x);
  const reward=x=>'academy_'+x.id;
  const earnedLesson=x=>state.log.some(l=>l.questId===reward(x));
  const blank=()=>({version:1,work:{},tracks:[],posts:[],urls:{},pace:4,limit:2});
  const data=()=>state.music||blank();
  const work=x=>data().work[x.id]||{};
  const done=x=>!!work(x).completed;
  const at=x=>Math.floor(number(x)/data().pace)+1;
  const next=()=>lessons.filter(x=>!done(x)&&!work(x).skip)
    .sort((a,b)=>Math.sign(Number((work(a).date||'')>day())-Number((work(b).date||'')>day()))||
      (work(a).date||day()).localeCompare(work(b).date||day())||Number(b.id===data().resume)-Number(a.id===data().resume))[0];
  const status=['Idée','Composition','Arrangement','Mixage','Mastering','Terminé','Publié','Archivé'];
  let section='map',selected='',path='',short=false,phone=false;
  const safeURL=u=>{try{const url=new URL(u);return /^https?:$/.test(url.protocol)?url.href:''}catch{return ''}};
  function validateData(s){
    const d=s.music;
    if(d===undefined)return;
    const record=o=>o&&typeof o==='object'&&!Array.isArray(o);
    const plain=o=>record(o)&&Object.values(o).every(v=>typeof v==='string'||typeof v==='boolean');
    const list=a=>Array.isArray(a)&&a.every(x=>plain(x)&&safeId(x.id))&&new Set(a.map(x=>x.id)).size===a.length;
    const small=n=>Number.isInteger(n)&&n>=1&&n<=7;
    if(!record(d)||d.version!==1||!small(d.pace)||!Number.isInteger(d.limit)||d.limit<1||d.limit>99||
      !list(d.tracks)||!d.tracks.every(t=>typeof t.title==='string'&&status.includes(t.status))||!list(d.posts)||!plain(d.urls)||Object.values(d.urls).some(v=>typeof v!=='string')||!record(d.work)||
      !Object.entries(d.work).every(([k,r])=>safeId(k)&&plain(r)&&['proof','file',...observations.map((_,i)=>'axis'+i)].every(key=>r[key]===undefined||typeof r[key]==='string')&&(!r.date||validDate(r.date))&&(!r.completed||validDate(r.completed)))||
      (d.initial&&!plain(d.initial))||(d.history&&!Array.isArray(d.history))||d.history?.some(x=>!plain(x)||!validDate(x.when)))throw Error('Sauvegarde Music Academy invalide.');
  }
  const button=(act,t,id='',cls='')=>'<button type="button" class="'+cls+'" data-studio="'+act+'" data-key="'+esc(id)+'">'+esc(t)+'</button>';
  const badgeText=x=>(x.phone?'iPhone possible':'Ordinateur · Live ou autre DAW')+' · 50 min';
  const label=x=>work(x).title||x.title;
  const fields=(o,defs)=>defs.map(([k,t,type='text'])=>{
    const v=esc(o[k]??'');
    const control=Array.isArray(type)?'<select name="'+k+'">'+type.map(opt=>'<option '+(o[k]===opt?'selected':'')+'>'+esc(opt)+'</option>').join('')+'</select>':
      type==='area'?'<textarea name="'+k+'">'+v+'</textarea>':'<input type="'+type+'" name="'+k+'" value="'+v+'" '+(type==='number'?'min="0" step="any"':'')+'>';
    return '<label>'+esc(t)+control+'</label>';
  }).join('');
  const check=(o,k,t)=>'<label class="tick"><input type="checkbox" name="'+k+'" '+(o[k]?'checked':'')+'>'+esc(t)+'</label>';
  const group=(t,body)=>'<details class="card"><summary>'+esc(t)+'</summary>'+body+'</details>';
  function persist(){
    if(save(true))return true;
    notify(storageError);return false;
  }
  function homeCard(){
    const x=next();
    return '<div class="card studio compact"><div><div class="eyebrow">Music Academy'+(x?' · S'+at(x):'')+'</div><h3>'+esc(x?label(x):'Parcours et historique')+'</h3><span class="subtle">'+(x?badgeText(x)+' '+esc(work(x).date):'')+'</span></div>'+
      button('open','Académie')+(x&&state.energy!=='rest'?button('lesson',data().resume===x.id?'Reprendre':'Voir la séance',x.id,'primary'):'')+'</div>';
  }
  function map(){
    const d=data(),n=next(),sum=lessons.filter(done).length;
    const chapters=Object.entries(paths).map(([k,t])=>{
      const list=lessons.filter(x=>x.paths.includes(k)),count=list.filter(done).length;
      return '<button data-studio="path" data-key="'+k+'" class="chapter '+(path===k?'lit':'')+'"><strong>'+t+'</strong><span>'+count+' / '+list.length+'</span>'+bar(count/list.length*100)+'</button>';
    }).join('');
    const cards=[];
    for(let i=0;i<lessons.length;i+=d.pace){
      const list=lessons.slice(i,i+d.pace).filter(x=>(!path||x.paths.includes(path))&&(!phone||x.phone));
      if(!list.length)continue;
      const topic=[...new Set(list.map(x=>weeks[Math.floor(number(x)/4)]))].join(' · ');
      cards.push('<details class="card" '+(list.includes(n)||path||phone?'open':'')+'><summary>S'+at(list[0])+' · '+topic+' · '+list.filter(done).length+'/'+list.length+'</summary>'+
        list.map(x=>'<button class="lessonLink" data-studio="lesson" data-key="'+x.id+'"><span class="pill">'+(done(x)?'✓':work(x).skip?'Passée':String(number(x)+1).padStart(2,'0'))+'</span><span>'+esc(label(x))+'<small>'+badgeText(x)+' '+esc(work(x).date)+'</small></span></button>').join('')+'</details>');
    }
    return '<div class="card hero"><div class="eyebrow">'+sum+' / 64 exercices · '+Math.ceil(64/d.pace)+' semaines</div>'+bar(sum/64*100)+
      (n?'<h2>Semaine '+at(n)+' · '+esc(label(n))+'</h2><p>'+esc(n.goal)+' · '+esc(work(n).date)+'</p><div class="actions">'+button('lesson','Séance complète',n.id,'primary')+button('short','Format court · 10 min',n.id)+'</div>':'<h2>'+(sum===64?'Cycle terminé':'Reprends une séance passée à ton rythme')+'</h2>')+
      '<label>Rythme hebdomadaire<select id="pace">'+[2,4,1,3,5,6,7].map(i=>'<option value="'+i+'" '+(i===d.pace?'selected':'')+'>'+(i===2?'Léger':i===4?'Standard':'Personnalisé')+' · '+i+' séance(s)</option>').join('')+'</select></label></div>'+
      '<p class="subtle">Durées et partis pris artistiques sont des pistes à tester, sans réglage imposé ni logiciel payant obligatoire. Les ateliers communs comptent une seule fois dans le cycle. Avance selon tes exercices. Les dates choisies priment sur l’ordre proposé.</p><div class="goalgrid">'+chapters+'</div><div class="actions">'+button('path','Tous les chapitres')+button('phone',phone?'Tous les appareils':'iPhone uniquement')+'</div>'+cards.join('');
  }
  const observations=['Structure','Groove','Équilibre tonal','Impact','Dynamique','Espace'];
  const diag=[['file','Témoin et deux références'],...observations.map((t,i)=>['axis'+i,t]),...axes.map((t,i)=>['base'+i,t+' · autonomie',['Non notée','1','2','3','4','5']])];
  function projectField(r){
    const choices=data().tracks.map(t=>[t.id,t.title]);
    if(r.trackId&&!choices.some(([id])=>id===r.trackId))choices.push([r.trackId,'Projet retiré']);
    return '<label>Morceau de travail<select name="trackId"><option value="">Sans rattachement</option>'+
      choices.map(([id,t])=>'<option value="'+esc(id)+'" '+(id===r.trackId?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>';
  }
  function lesson(x){
    const r=work(x),paid=earnedLesson(x);
    const steps=x.steps.map((v,i)=>check(r,'step'+i,[10,20,20][i]+' min · '+(r['custom'+i]||v)));
    const ref=x.refs.map(id=>{
      const [name,url]=links[id],u=safeURL(data().urls[id])||url;
      return '<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(name)+' ↗</a>';
    }).join(' ');
    return button('open','← Parcours')+'<article class="card hero"><div class="eyebrow">'+[...x.paths].map(k=>paths[k]).join(' · ')+'</div><h2>'+esc(label(x))+'</h2><p>'+esc(x.goal)+'</p><small>'+badgeText(x)+' · '+(paid?'XP déjà reçus':'25 XP')+'</small></article>'+
      '<form class="card" data-work="'+x.id+'"><h3>Avant de commencer</h3><p>'+esc(x.needs)+'</p><h3>Pourquoi ce geste compte</h3><p>'+esc(x.lesson)+'</p><div class="references">'+ref+'</div>'+
      (x.paths.includes('X')?'<p class="subtle">Pour isoler la technique, travaille sur un multipiste autorisé puis sur ta production. Pas de publication externe sans accord.</p>':'')+
      (x.paths.includes('A')?'<p class="subtle">Les fiches de tournage sont dans Publications. Vérifie ton éligibilité aux fonctions artistes.</p>':'')+
      '<h3>Atelier guidé · essai puis application</h3>'+button('size',short?'Afficher les trois étapes':'Passer en format court')+
      (short?'<p>Travaille dix minutes sur la prochaine étape. Coche seulement si le geste est terminé.</p>'+(steps.find((_,i)=>!r['step'+i])||'Étapes terminées.'):steps.join(''))+
      '<h3>Piège et diagnostic</h3><p>'+esc(x.test)+'</p><h3>Critère de réussite et livrable</h3><p>'+esc(x.proof)+'</p>'+
      (x.id==='ecart'?fields(r,diag):'')+
      (['comparaison','cycle'].includes(x.id)?diagnostic():'')+
      projectField(r)+fields(r,[['proof','Preuve concrète · fichier, référence ou décision'],['notes','Notes et conclusions','area'],['rating','Autonomie facultative · '+axes[x.skill],['Non notée','1','2','3','4','5']],['date','Déplacer à cette date','date']])+
      group('Adapter ma séance',fields(r,[['title','Titre personnel · vide pour le modèle'],...x.steps.map((v,i)=>['custom'+i,'Étape '+(i+1)+' · '+v,'area'])]))+
      '<p class="subtle" role="status" id="workStatus">Reprise locale · ne joins aucun fichier audio.</p>'+
      '<div class="actions">'+button('finish',done(x)&&!r.repeat?'Exercice terminé':paid?'Enregistrer la répétition':'Valider le livrable · 25 XP',x.id,'primary')+
      button('repeat','Recommencer',x.id)+(paid?button('undo','Annuler la validation',x.id):button('skip',r.skip?'Réintégrer':'Passer',x.id))+button('open','Retour au parcours')+'</div></form>';
  }
  function diagnostic(){
    return group('Diagnostic initial',data().initial?diag.map(([k,t])=>'<p><b>'+t+'</b> · '+esc(data().initial[k]||'—')+'</p>').join(''):'Valide la séance 03 pour conserver ta première comparaison.');
  }
  function radar(){
    const values=axes.map((_,i)=>{
      const all=lessons.filter(x=>x.skill===i),passed=all.filter(done);
      const scores=passed.map(x=>Number(work(x).rating)).filter(n=>n>=1&&n<=5);
      const self=scores.length?scores.reduce((a,b)=>a+b,0)/scores.length/5:null;
      return [passed.length/all.length,self];
    });
    const polygon=(v,c)=>'<polygon stroke="'+c+'" stroke-width="2" fill="'+c+'22" points="'+v.map((n,i)=>[100+84*n*Math.sin(i*Math.PI/3),100-84*n*Math.cos(i*Math.PI/3)].join(',')).join(' ')+'"/>';
    return '<div class="card"><h2>Radar des compétences</h2><svg class="radar" viewBox="0 0 200 200" role="img" aria-label="Progression des exercices et autonomie déclarée">'+[1,.75,.5,.25].map(n=>polygon(axes.map(()=>n),'#464659')).join('')+polygon(values.map(v=>v[0]),'#ba79ff')+polygon(values.map(v=>v[1]||0),'#00d5bd')+'</svg><p class="subtle">Depuis le haut, sens horaire. Violet · exercices validés. Vert · autonomie moyenne déclarée. Une note absente reste à l’origine. Aucun jugement automatique de qualité.</p>'+
      axes.map((t,i)=>'<p class="between">'+t+'<span>'+Math.round(values[i][0]*100)+' % · '+(values[i][1]===null?'—':(values[i][1]*5).toFixed(1)+'/5')+'</span></p>').join('')+'</div>';
  }
  function stats(){
    const d=data(),a=d.tracks;
    const counts=[a.filter(t=>t.c16).length,a.filter(t=>t.c4).length,a.filter(t=>t.c6).length,Number(done(byId('livrer'))),d.posts.length,a.filter(t=>t.c14).length,Number(lessons.every(done))];
    const bosses=['Morceau terminé et exporté','Mix complet','Master validé','Compte artistique','Vidéo publiée','Morceau publié','Cycle artistique terminé'];
    return radar()+diagnostic()+'<h2>Boss et résultats</h2><p class="subtle">Les résultats de production proviennent des checklists et du journal. Les emblèmes ne doublent pas les XP.</p><div class="goalgrid">'+bosses.map((t,i)=>'<div class="badge '+(counts[i]?'earned':'')+'">'+glyph(['music','creative','life','profile','vision','growth','home'][i])+t+' · '+counts[i]+'</div>').join('')+'</div>'+
      '<h2>Historique des apprentissages</h2>'+[...(d.history||[])].reverse().map(v=>group(v.when+' · '+v.title,'<p>'+esc(v.project)+'</p><p>'+esc(v.proof)+'</p><p>'+esc(v.notes)+'</p>')).join('');
  }

  const trackFields=[['title','Titre provisoire'],['status','État',status],['genre','Genre'],['bpm','BPM facultatif','number'],['refs','Références'],['date','Début','date'],['next','Prochaine action'],['notes','Notes','area'],['link','Chemin local ou lien · texte uniquement'],['versions','Versions · une ligne datée par export','area'],['feedback','Retours reçus','area']];
  const postFields=[['platform','Plateforme'],['date','Date de publication','date'],['link','Lien ou référence'],['track','Morceau'],['format','Format'],['hook','Accroche'],['duration','Durée en secondes','number'],['hypothesis','Hypothèse · une variable'],...['Vues','Temps moyen en secondes','Rétention en %','Commentaires','Partages','Enregistrements','Abonnements obtenus'].map((t,i)=>['metric'+i,t,'number']),['result','Conclusion','area'],['test','Prochain test']];
  function library(kind){
    const tracks=kind==='tracks',d=data();
    const list=d[kind].map(o=>'<article class="card"><h3>'+esc(o.title||o.platform)+'</h3><p>'+esc(o.date)+' · '+esc(o.status||o.track)+'</p><p>'+esc(o.next||o.test)+'</p>'+ (tracks?group('Livrables associés',(d.history||[]).filter(v=>v.trackId===o.id).map(v=>'<p>'+v.when+' · '+esc(v.title)+' · '+esc(v.proof)+'</p>').join('')||'Choisis ce morceau dans une séance avant de valider.'):'')+button('edit','Modifier',o.id)+'</article>').join('');
    return (tracks?'<h2>Productions</h2><label>Limite de titres actifs<input type="number" id="trackLimit" min="1" max="99" value="'+d.limit+'"></label>':
      '<h2>Journal de publication</h2><p>Consigne uniquement les contenus publiés. Les mesures sont facultatives et sans effet sur les XP. La durée ne garantit aucune visibilité.</p>'+
      group('Six fiches de tournage',formats.map(([title,hook,how,cta,test])=>'<article><h3>'+title+'</h3><p>« '+hook+' »</p><p>'+how+'</p><p>Invitation facultative · '+cta+'</p><p>Expérience · '+test+'</p></article>').join('')))+button('edit',tracks?'+ Morceau':'+ Contenu publié','','primary')+list;
  }
  function editorPage(kind,id){
    const track=kind==='tracks',o=data()[kind].find(x=>x.id===id)||{date:day()};
    return '<form class="card" data-record="'+kind+'">'+fields(o,track?trackFields:postFields)+
      (track?'<h3>Protocole de finalisation et de diffusion</h3>'+checks.map((t,i)=>check(o,'c'+i,t)).join(''):'')+
      '<div class="actions"><button class="primary">Enregistrer</button>'+button('tab','Annuler',kind)+(id?button('remove','Supprimer',id,'danger'):'')+'</div></form>';
  }
  function resources(){
    return '<form class="card" data-record="urls"><p>Les cours restent lisibles hors ligne. Les ressources externes nécessitent une connexion. Vide le champ pour rétablir le lien proposé.</p>'+
      Object.entries(links).map(([k,[t,url]])=>'<label>'+esc(t)+'<input type="url" name="'+k+'" placeholder="'+esc(url)+'" value="'+esc(data().urls[k])+'"></label>').join('')+'<button>Enregistrer les liens</button></form>';
  }
  function pageView(){
    const nav=[['map','Parcours'],['tracks','Morceaux'],['posts','Publications'],['stats','Progression'],['resources','Ressources']];
    let body;
    if(section==='lesson')body=lesson(byId(selected));
    else if(section==='map')body=map();
    else if(section==='stats')body=stats();
    else if(section==='resources')body=resources();
    else body=selected?editorPage(section,selected==='new'?'':selected):library(section);
    return '<section class="studio stack"><div class="actions">'+nav.map(([key,t])=>button('tab',t,key,key===section?'primary':'')).join('')+'</div>'+body+'</section>';
  }
  function show(where='map',id=''){
    section=where;selected=id;go('academy');
  }
  function updateWork(e){
    const target=e.target,form=target.closest('form[data-work]');
    if(!form||!target.name||target.validity?.badInput)return;
    const d=state.music??=blank(),id=form.dataset.work;
    const r=d.work[id]??={};
    r[target.name]=target.type==='checkbox'?target.checked:target.value;
    d.resume=id;
    $('#workStatus').textContent=persist()?'Reprise enregistrée sur cet appareil.':storageError;
  }
  function act(action,id){
    const d=state.music??=blank();
    if(action==='open'){path='';phone=false;return show()}
    if(action==='tab')return show(id);
    if(action==='edit')return show(section,id||'new');
    if(action==='path'){path=id;return show()}
    if(action==='phone'){phone=!phone;return show()}
    if(action==='size'){short=!short;return render()}
    if(action==='remove'){
      if(confirm('Supprimer cette fiche ?')){d[section]=d[section].filter(o=>o.id!==id);persist();show(section)}
      return;
    }
    const x=byId(id);
    if(!x)return;
    const r=d.work[id]??={};
    if(action==='short'||action==='lesson'){
      short=action==='short';if(!r.completed&&!r.skip)d.resume=id;persist();return show('lesson',id);
    }
    if(action==='repeat'){
      if(!confirm('Recommencer les étapes ? Les validations et les preuves déjà enregistrées restent dans l’historique.'))return;
      for(let i=0;i<3;i++)r['step'+i]=false;
      r.repeat=true;r.proof='';r.skip=false;d.resume=id;persist();return render();
    }
    if(action==='skip'){r.skip=!r.skip;delete d.resume}
    if(action==='undo'){
      if(!confirm('Annuler cette validation et retirer uniquement ses XP ?'))return;
      state.log=state.log.filter(l=>l.questId!==reward(x));
      delete r.completed;r.repeat=false;
      d.history=(d.history||[]).filter(v=>v.lesson!==id);
    }
    let message='';
    if(action==='finish'){
      if(done(x)&&!r.repeat)return notify('Déjà terminée. Tu peux recommencer sans XP supplémentaires.');
      if(!r.step0||!r.step1||!r.step2||!r.proof?.trim())return notify('Termine les trois étapes et indique le livrable.');
      if(id==='ecart'&&!d.initial){
        if(!diag.slice(0,7).every(([k])=>r[k]?.trim()))return notify('Décris le témoin et les six axes de comparaison.');
        d.initial={...r,when:day()};
      }
      const paid=earnedLesson(x);
      if(!paid)state.log.push({questId:reward(x),title:x.title,domain:'music',date:day(),type:'once',xp:25,academy:true});
      r.completed=day();r.repeat=false;r.skip=false;delete d.resume;
      (d.history??=[]).push({...r,title:label(x),project:d.tracks.find(t=>t.id===r.trackId)?.title||'',when:day(),lesson:id});
      message=paid?'Répétition consignée.':'Séance validée · +25 XP';
    }
    const saved=persist();show();if(saved&&message)notify(message);
  }
  function bind(){
    const root=$('#view');
    root.addEventListener('click',e=>{
      const b=e.target.closest('[data-studio]');
      if(b)act(b.dataset.studio,b.dataset.key);
    });
    root.addEventListener('input',updateWork);
    root.addEventListener('change',e=>{
      const el=e.target;
      if(!['pace','trackLimit'].includes(el.id))return;
      if(!el.value||!el.checkValidity())return;
      const d=state.music??=blank();
      d[el.id==='pace'?'pace':'limit']=+el.value;
      persist();render();
    });
    root.addEventListener('submit',e=>{
      const form=e.target;
      if(form.dataset.work){e.preventDefault();return}
      const kind=form.dataset.record;if(!kind)return;
      e.preventDefault();
      const d=state.music??=blank(),values=Object.fromEntries(new FormData(form));
      if(kind==='urls'){
        if(Object.values(values).some(v=>v&&!safeURL(v)))return notify('Utilise des liens HTTP ou HTTPS.');
        d.urls=values;
      }else{
        const list=d[kind],old=list.find(x=>x.id===selected);
        if(kind==='tracks'){
          if(!values.title.trim())return notify('Donne un titre au morceau.');
          const active=o=>status.indexOf(o.status)<5;
          if(active(values)&&(!old||!active(old))&&list.filter(active).length>=d.limit)return notify('Limite atteinte. Archive un titre ou ajuste la limite.');
          checks.forEach((_,i)=>values['c'+i]=!!values['c'+i]);
          if(values.status==='Publié')values.c14=true;
        }else if(!values.platform.trim()||!validDate(values.date)||values.date>day()||!values.track.trim())return notify('Indique plateforme, morceau et date de publication effective.');
        if(old)Object.assign(old,values);else list.push({...values,id:uid()});
      }
      if(persist()){show(kind==='urls'?'resources':kind);notify('Enregistré sur cet appareil.')}
    });
  }
  return {pageView,homeCard,validateData,bind};
})();
