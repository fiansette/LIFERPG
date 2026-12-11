// Modèles génériques. Aucune donnée du navigateur dans ce fichier.
const identity = {
  role:'Créatif polyvalent', rank:'L’Explorateur',
  aim:'Un créatif qui concrétise ses idées, développe son indépendance et construit une vie qui lui ressemble.'
};
const vision = {
  values:'Créativité, liberté, curiosité, accomplissement, réciprocité et autonomie.',
  quarter:'Retrouver une organisation stable et terminer plusieurs projets personnels.',
  year:'Construire une identité musicale, publier mes productions et évoluer professionnellement.',
  three:'Être reconnu pour ma créativité, développer des revenus complémentaires et gagner en autonomie.',
  five:'Construire une vie créative, indépendante, équilibrée et enrichissante.',
  avoid:'Accumuler des connaissances sans concrétiser mes ambitions, rester cantonné à l’exécution, multiplier les projets inachevés, négliger ma santé et subir mon quotidien.',
  music:'Devenir un artiste musical indépendant.',
  rule:'Privilégier la pratique et la finalisation avant l’achat de plugins ou de matériel.',
  career:'Évoluer vers la direction artistique et la conception créative. Respecter les droits et la confidentialité des projets.'
};
const prompts = {
  alias:'Pseudo local (facultatif)',role:'Classe',rank:'Titre',aim:'Identité à construire',
  values:'Valeurs',quarter:'Dans 3 mois',year:'Dans 1 an',three:'Dans 3 ans',five:'Dans 5 ans',
  avoid:'À éviter',music:'Vision musicale',rule:'Repère personnel',career:'Vision professionnelle',
  finished:'Qu’ai-je réellement terminé cette semaine ?',forward:'Qu’est-ce qui m’a fait avancer vers ma vision ?',
  scattered:'Qu’est-ce qui m’a dispersé ?',prep:'Ai-je passé trop de temps à préparer plutôt qu’à agir ?',
  ease:'Quelle difficulté puis-je réduire la semaine prochaine ?',top:'Quelles sont mes trois priorités ?'
};
const templates = {
  goals:[], steps:[], quests:[], routines:[], awards:[]
};
function objective(key,domain,title,description=''){
  templates.goals.push({key,domain,title,description,archived:false,due:''});
}
objective('tracks','music','Terminer trois morceaux cette saison');
objective('shorts','music','Publier cinq contenus musicaux courts');
objective('art','music','Développer une identité musicale et visuelle');
objective('single','music','Publier mon premier single');
objective('ep','music','Publier un premier EP à long terme');
objective('book','career','Développer un portfolio de direction artistique','Respecter les droits et la confidentialité des projets professionnels.');
objective('cases','career','Réaliser trois études de cas cette saison');
objective('brand','career','Développer des concepts de brand content');
objective('growth','career','Préparer mon évolution professionnelle et salariale');
objective('body','health','Prendre soin de ma santé physique','Activité régulière adaptée, sommeil et rendez-vous nécessaires.');
objective('mind','mind','Préserver mon équilibre','Mieux comprendre mon fonctionnement et réserver du temps sans objectif de performance.');
objective('budget','money','Construire une épargne de sécurité','Faire le bilan des dépenses, définir un budget et explorer un revenu complémentaire.');
objective('friends','social','Entretenir mes amitiés','Organiser des sorties et rencontrer des créatifs et musiciens.');
objective('free','life','Préserver du temps libre','Clarifier mes valeurs et mes besoins, développer mes loisirs et construire des relations réciproques.');
objective('create','creative','Développer mon identité artistique','Expérimenter le creative coding, explorer des références et réaliser de petits projets.');
objective('plan','org','Terminer les tâches commencées','Trois priorités par jour, un bilan hebdomadaire et peu de projets simultanés.');
objective('flat','flat','Maintenir un appartement agréable','Ménage, courses, cuisine, lessive et démarches administratives.');
function task(key,parent,title,event='',micro='',step=false){
  const domain=templates.goals.find(g=>g.key===parent).domain;
  templates[step?'steps':'quests'].push({key,parent,domain,title,event,micro,step,
    description:'',type:'once',xp:step?50:25,priority:false,due:''});
}
task('choose','tracks','Sélectionner un projet Ableton existant','','Ouvrir mon projet musical');
task('date','tracks','Fixer une échéance réaliste');
task('structure','tracks','Terminer la structure');
task('bass','tracks','Travailler le mix kick et basse');
task('mix','tracks','Finaliser le mixage');
task('listen','tracks','Écouter le résultat sur plusieurs systèmes','','Écouter mon dernier export');
task('film','shorts','Filmer une courte vidéo musicale');
task('visual','art','Préparer une identité visuelle','','Sélectionner un visuel');
task('meet','art','Rencontrer d’autres producteurs');
task('select','book','Sélectionner des projets représentatifs','','Sélectionner un visuel');
task('issue','cases','Présenter la problématique de chaque projet');
task('concept','cases','Décrire le concept créatif');
task('direction','cases','Mettre en valeur la direction artistique');
task('skills','growth','Identifier les compétences à développer');
task('review','growth','Préparer un bilan de mon évolution professionnelle');
for(let i=1;i<=5;i++){
  if(i<=3){
    task('export'+i,'tracks','Exporter le morceau '+i,'export','',true);
    task('case'+i,'cases','Finaliser l’étude de cas '+i,'case','',true);
  }
  task('publish'+i,'shorts','Publier la vidéo '+i,'publish','',true);
}
function routine(key,domain,title,xp,type='weekly',target=1,event=''){
  templates.routines.push({key,domain,title,xp,type,target,event,priority:false,due:'',description:''});
}
routine('production','music','Production musicale · 45 min',25,'weekly',3);
routine('portfolio','career','Portfolio',25,'weekly',2);
routine('sport','health','Sport adapté',30,'weekly',3,'sport');
routine('tidy','flat','Rangement rapide',10,'daily',1,'house');
routine('dishes','flat','Vaisselle',5,'daily',1,'house');
routine('pick','org','Choisir mes priorités',5,'daily');
routine('screen','life','Activité sans écran',10,'daily');
for(const [key,title,xp] of [['vacuum','Aspirateur',15],['bath','Salle de bain',20],['wash','Lessive',10],['shop','Courses',10],['cook','Préparation de repas',15]])
  routine(key,'flat',title,xp,'weekly',1,'house');
routine('outing','social','Activité sociale',20,'weekly',1,'out');
routine('weekly','org','Bilan personnel',20);
routine('monthly','money','Bilan financier',25,'monthly');
const events={export:'Morceau exporté',publish:'Contenu musical publié',case:'Étude de cas terminée',house:'Tâche ménagère',sport:'Séance de sport',out:'Activité sociale',days:'Jours actifs',back:'Reprise après au moins un jour sans activité'};
const icons={
 export:'M5 14V10M9 19V5M13 16V8M17 20V4M21 14V10',
 publish:'M6 4L20 12L6 20Z',case:'M3 7H21V20H3ZM9 7V4H15V7M3 12H21M12 11V14',
 house:'M3 11L12 3L21 11M6 9V21H18V9M10 21V15H14V21',
 sport:'M2 12H22M5 6V18M19 6V18M2 9V15M22 9V15',
 out:'M2 17H22M6 17A6 6 0 0 1 18 17M12 4V7M4 8L6 10M20 8L18 10',
 days:'M12 2L15 9L22 10L17 15L18 22L12 18L6 22L7 15L2 10L9 9Z',
 back:'M4 4V10H10M4 10A8 8 0 1 1 5 17'
};
for(const [event,title,target] of [['export','Briser la boucle',1],['publish','Dans le monde réel',1],['case','Signature artistique',3],['house','Terrain conquis',20],['sport','Fondations solides',12],['out','Nouveaux horizons',3],['days','La constance',30],['back','Retour en jeu',1]])
  templates.awards.push({key:'award_'+event,event,title,target});
const theme='De l’exploration à l’accomplissement';
Object.assign(prompts,{current:'Priorités actuelles',block:'Qu’est-ce qui m’a freiné ?'});
vision.current='';
objective('network','music','Rencontrer d’autres producteurs');
objective('fans','music','Développer une audience');
objective('income','music','Explorer des revenus liés à la musique');
objective('design','career','Évoluer vers davantage de création');
const ideas={
 tracks:['Définir une référence musicale','Terminer l’arrangement','Finaliser synthétiseurs et mélodies'],
 network:['Participer à une rencontre musicale'],growth:['Réfléchir à une évolution de poste'],
 body:['Réaliser une séance adaptée','Marcher','Préparer un repas équilibré','Maintenir une routine de sommeil','Organiser mes rendez-vous de santé','Adapter mon activité à mes capacités'],
 mind:['Prendre du temps pour moi','Écrire ce que je ressens','Faire une activité sans objectif de performance','Sortir prendre l’air','Organiser un suivi si nécessaire'],
 budget:['Faire le bilan de mes dépenses','Définir mon budget','Fixer un objectif d’épargne','Faire le point sur mon épargne','Explorer une source de revenus complémentaires','Identifier des dépenses évitables'],
 friends:['Proposer une sortie','Participer à une activité','Découvrir un nouvel endroit','Rencontrer des créatifs','Rencontrer des musiciens','Entretenir mes amitiés'],
 free:['Clarifier mes besoins et valeurs','Développer mes loisirs','Découvrir une activité','Préserver mon temps libre','Entretenir des relations réciproques'],
 create:['Expérimenter le graphisme','Explorer le creative coding','Créer une identité visuelle','Constituer un moodboard','Terminer un projet créatif court'],
 plan:['Définir trois priorités','Terminer une tâche commencée','Faire une session de concentration','Préparer ma semaine','Faire mon bilan hebdomadaire','Réduire les projets simultanés'],
 flat:['Traiter les démarches administratives']
};
for(const [parent,list] of Object.entries(ideas))list.forEach((title,i)=>task(parent+'_v2_'+i,parent,title,parent==='body'&&!i?'sport':parent==='friends'&&i===1?'out':''));
templates.routines.find(x=>x.key==='weekly').days=['6'];
routine('sheets','flat','Changer mes draps',15,'fortnight',1,'house');
routine('fridge','flat','Nettoyer le réfrigérateur',25,'monthly',1,'house');
routine('sort','flat','Trier et désencombrer',30,'monthly',1,'house');
routine('bin','flat','Sortir les poubelles',5,'need',1,'house');
Object.assign(events,{first:'Quêtes terminées',focus:'Sessions de concentration'});
Object.assign(icons,{first:'M3 12L9 18L21 5',focus:'M12 3V12L17 15M4 5L2 8M20 5L22 8M4 12A8 8 0 1 0 20 12'});
templates.awards.push({key:'award_first',event:'first',title:'Première victoire',target:1},{key:'award_focus',event:'focus',title:'Concentration',target:10});
