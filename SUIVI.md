# Suivi V2

## En place
- storage.js gère V1 → V2, copies de secours, occurrences, XP et annulations. La V1 et son export restent lisibles.
- campaign.js contient les modèles. app.js conserve les écrans initiaux et les formulaires. views.js ajoute navigation, personnage, objectifs, arbres, planning, appartement, minuteur, bilan, journal local et récompenses.
- Manifest, trois icônes PNG, navigation portrait, cache statique versionné et procédure de publication dans README.md.
- Tests sur données fictives. Chrome à 390 px, formulaires, navigation, migration, import répété, niveau, bonus et annulation, historique, minuteur, confidentialité, bilan. Cache de 12 ressources, récupération de la page et d’app.js après coupure du serveur. Tests JS sur les périodes, cycles, restauration, concurrence locale et synchronisation avec réponses simulées.

## Partiel
- sync.js et supabase.sql utilisent un instantané par utilisateur, révision conditionnelle et choix manuel de version. Session en mémoire à renouveler après rechargement ou expiration. Pas de fusion par champ. Journal et énergie toujours locaux. Ne pas annoncer une validation Supabase en production.
- Un jalon reste une quête ponctuelle marquée. Les enfants obligatoires comptent à sa place dans le pourcentage. Le boss d’objectif verse le bonus lors du passage à 100 % par validation. Les dépendances sont indiquées par texte dans les branches, sans graphe transversal.
- Les périodes souples proposent des dates disponibles. Le planning permet la validation du jour et le report, sans saisie rétroactive. Certaines animations avancées et la personnalisation fine des emblèmes restent à compléter.
- L’export allégé exclut le journal et l’énergie, sans anonymisation automatique des textes libres. La remise à zéro locale conserve les copies de secours.

## À vérifier ou compléter
- Publication HTTPS, installation et relance hors ligne sur iPhone physique, clavier et changements de version en situation réelle.
- Projet Supabase réel, vérification RLS avec deux comptes, double appareil, expiration et reconnexion. Prévoir un renouvellement de session sûr et un consentement distinct si le journal doit un jour quitter l’appareil.
- Automatiser les tests de régression dans un environnement isolé. Ne jamais tester avec les clés de stockage personnelles.

## Music Academy · v2.2
- music-content.js contient le catalogue v1 de 64 ateliers à identifiants fixes. music-academy.js gère les six parcours, la progression, les notes et adaptations, le radar, les productions, les contenus et la reprise. Ne pas changer les identifiants existants.
- state.music et validations academy exclues des envois et préservées à la réception distante. Export complet pour la sauvegarde. Aucun service ajouté.
- Chrome isolé à 390 px, 64 fiches ouvertes, diagnostic, reprise, XP, répétition, annulation, journal, productions, migration V1, routine et lecture des deux scripts hors connexion. À vérifier sur iPhone physique et dans la pratique musicale. Pas de mesure audio ni de collecte automatique des statistiques.
