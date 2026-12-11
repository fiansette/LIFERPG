# LIFE RPG V2

Application personnelle en français, utilisable sans compte. Les fichiers statiques suffisent. Ne publie jamais le contenu du stockage du navigateur.

## 1. Ouvrir sur ordinateur
Ouvre index.html dans Chrome ou Safari. Le mode fichier convient pour l’usage local mais ne permet pas de tester le cache PWA. Garde le même chemin et le même navigateur pour retrouver ta V1. Pour une première visite, choisis **Découvrir les modèles**. Pour y revenir, ouvre Profil → Paramètres → Campagne de vie.

## 2. Tester la PWA
Dans VS Code, installe si nécessaire l’extension gratuite Live Server de Ritwick Dey. Ouvre le dossier et lance **Open with Live Server** sur index.html. Utilise toujours le même port et la même adresse localhost ou 127.0.0.1. Dans les outils de développement de Chrome, ouvre Application → Service Workers. Attends l’activation, recharge, passe le réseau hors connexion, recharge et crée une quête de test. Rétablis le réseau. Une adresse HTTP locale sur le PC ne suffit pas pour l’installation sur iPhone.

## 3. Créer le projet Supabase facultatif
Sur [Supabase](https://supabase.com/dashboard), crée un compte et un nouveau projet sur le plan gratuit. Choisis une région et conserve le mot de passe de la base dans un gestionnaire de mots de passe. Ne colle jamais ce mot de passe dans LIFE RPG. Attends que le projet soit prêt.

## 4. Préparer la base
Dans SQL Editor, crée une requête, colle le contenu de supabase.sql et clique sur Run. Vérifie que la table life_saves a la [sécurité par ligne](https://supabase.com/docs/guides/database/postgres/row-level-security) activée. La clé primaire correspond au compte authentifié. La politique limite lecture et écriture à son propriétaire. Aucun accès anonyme n’est nécessaire.

## 5. Créer ton compte
Dans Authentication, active le fournisseur [Email avec mot de passe](https://supabase.com/docs/guides/auth/passwords). Dans Users, utilise Add user puis Create new user avec ton e-mail, un mot de passe unique et la confirmation de cet utilisateur. Désactive les nouvelles inscriptions publiques pour un projet personnel. N’utilise pas le mot de passe de la base.

## 6. Connexion
Dans Connect ou Project Settings → API Keys, relève l’URL HTTPS du projet et la clé publique commençant par sb_publishable_. N’utilise aucune clé secrète ou service_role. Dans LIFE RPG, ouvre Paramètres → Configurer Supabase. Renseigne ces deux champs et tes identifiants. Vérifie le périmètre avant d’accepter. Aucun identifiant n’est à ajouter au dépôt.

Le journal, les choix d’énergie et le minuteur actif restent sur l’appareil. Les bilans, profils, objectifs, quêtes, historiques et sessions terminées sont envoyés après consentement. Évite les informations sensibles dans les textes synchronisés. Pour tout garder privé, reste en mode local. Les données locales ne sont pas chiffrées par l’application. Utilise un profil de navigateur dédié par compte. Se déconnecter ferme la session réseau et conserve les données locales. Après un rechargement, reconnecte-toi pour reprendre la synchronisation.

## 7. Publier gratuitement
Crée un dépôt GitHub public nommé life-rpg. Avec Add file → Upload files, dépose à la racine uniquement index.html, style.css, app.js, campaign.js, storage.js, views.js, sync.js, manifest.json, service-worker.js, apple-touch-icon.png, icon-192.png et icon-512.png. Valide les fichiers sur main. Dans [Settings → Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site), choisis Deploy from a branch, main, /(root), puis Save. Une fois le déploiement terminé, ouvre https://TON-IDENTIFIANT.github.io/life-rpg/ en HTTPS. Utilise un compte d’hébergement de confiance, les autres sites sur la même origine peuvent partager le stockage.

## 8. Migrer
Avant de changer d’adresse, exporte le JSON complet depuis l’ancienne application et range-le hors du dépôt. À origine inchangée, LIFE RPG lit life-rpg-v1 et en conserve une copie sous life-rpg-backup-v1 avant d’écrire life-rpg-v2. La clé V1 n’est pas supprimée. Les XP restent la somme des validations.

Le stockage dépend du navigateur et de l’adresse. Pour passer de file à HTTPS, importe le JSON sur le nouvel ordinateur ou site avant la première connexion Supabase. Vérifie le niveau et l’historique. Connecte ce premier appareil et attends **Synchronisé**. Sur un deuxième appareil vide, choisis **Garder la version distante** si un conflit apparaît.

## 9. Installer sur iPhone
Ouvre l’adresse publiée dans Safari. Touche Partager (ou le menu puis Partager), choisis Sur l’écran d’accueil, active Ouvrir comme app web si proposé puis Ajouter. Voir le [guide Apple](https://support.apple.com/fr-fr/guide/iphone/iph42ab2f3a7/ios). Lance l’icône en ligne, importe ou connecte ton compte depuis cette fenêtre, puis vérifie la réouverture en mode avion. Ne présume pas que Safari et la fenêtre autonome partagent le même stockage.

## 10. Vérifier la synchronisation
Dans Paramètres, synchronise une quête test sur ordinateur. Sur iPhone connecté au même compte, touche Synchroniser, vérifie la quête et valide-la. Vérifie sur ordinateur que les XP augmentent une seule fois. Teste ensuite une modification en mode avion et rétablis la connexion avec l’app ouverte. Le dernier état enregistré localement constitue la file en attente. L’application compare les révisions au retour en ligne, au premier plan et périodiquement pendant la session.

Si les deux copies ont changé, exporte les deux versions avant de choisir. La résolution remplace un instantané entier et ne fusionne pas automatiquement les champs. Reporte à la main les modifications de l’autre version si nécessaire. Pour une erreur, vérifie le réseau, reconnecte-toi si le jeton a expiré et consulte les règles SQL. Une erreur de stockage impose d’exporter avant de fermer.

## 11. Mettre à jour
Exporte un JSON, incrémente le suffixe v2.1 du cache dans service-worker.js à chaque livraison, puis publie ensemble les fichiers modifiés. Rouvre en ligne, ferme tous les onglets et la fenêtre autonome puis relance pour laisser la nouvelle version prendre le relais. Ne vide pas les données du site. Le cache ne contient que les ressources publiques.

## 12. Sauvegarder et restaurer
Dans Profil → Paramètres → Sauvegardes, exporte régulièrement le JSON complet sur un support privé. L’export allégé exclut le journal, le minuteur et l’énergie, mais les autres textes peuvent toujours contenir des informations personnelles. Un import remplace les données locales après validation, résumé et confirmation. Une copie de l’état précédent est conservée. Utilise Restaurer la copie locale, Restaurer la V1 ou Copie avant envoi selon le besoin. Ces copies ne sont pas des archives permanentes. Un import allégé ne restaure pas le journal. Ferme les autres onglets avant d’importer. Pour réinitialiser, déconnecte-toi et suis les confirmations. Les copies de secours et la base distante sont conservées.
