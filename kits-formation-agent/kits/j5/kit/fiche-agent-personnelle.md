Kit vérifié le 21/12/2026 pour Hermes v1.0.8.

# Ma fiche d'agent (module 5)

Ce gabarit sert à documenter ton propre besoin et tes réalisations. Remplace les champs entre crochets ; ne le soumets pas comme une commande universelle d'installation. N'y inscris aucun secret.

- Besoin personnel : [ton besoin]
- Date de la dernière observation : [date]
- Environnement : [Hermes Agent, hébergeur, nom du projet et surface utilisés]
- Version observée : [version/build si accessible]
- Propriétaire de la fiche : [toi]

Pour chaque zone, choisis l'état réel : **préparé**, **observé**, **exécuté personnellement**, **vérifié**. Une démonstration du formateur reste observée jusqu'à ta propre réalisation.

## 1. Mission et critère de réussite

- État : [état réel]
- Résultat attendu : [sortie précise]
- Entrées nécessaires : [matière]
- Critère et source de vérification : [comment vérifier]
- Hors périmètre de cette première version : [limites]
- Condition de question ou d'arrêt : [condition]
- Trace personnelle : [preuve ou point encore manquant]

## 2. Profil, modèle et contexte

- État : [état réel]
- Profil et environnement observés : [repères]
- Desktop : [système, architecture et version de l’application ; l'application Desktop demande macOS 13 ou ultérieur sur Mac Apple Silicon, ou Windows 11 22H2 ou ultérieur ; sur Mac Intel, macOS 12 ou Windows 10, Hermes s'installe en ligne de commande]
- Connexion distante : [machine enregistrée dans Settings → Machines (Remote machine), Machine URL locale du tunnel (`http://127.0.0.1:9120` dans le parcours du cours), agent (profil) du VPS ; aucun secret]
- Serveur : [projet, image/version, Webapp de la gateway (port, résultat de `hermes webapp --status`) et volume effectivement observés]
- Continuité : [identifiant de session retrouvé (`/resume` affiche les sessions récentes) puis skill/source distant relu]
- Reconnexion : [comment rouvrir le tunnel et sélectionner la bonne machine et le bon agent]
- Fichiers locaux : [ce qui reste sur le poste et ce qui a été transféré explicitement]
- Modèle/fournisseur accessible : [choix et raison]
- Instructions durables et emplacement confirmé : [repères]
- Informations encore propres au fil courant : [éléments]
- Reprise ou nouvelle session : [méthode observée]
- Trace personnelle : [preuve ou point encore manquant]

## 3. Connaissances et mémoire

- État : [état réel]
- Source de référence, propriétaire et date : [source]
- Chemin ou mode d'accès effectivement observé : [accès]
- Copie manuelle, partage ou synchronisation : [mécanisme réel]
- Mise à jour de la source accessible à Hermes : [procédure]
- Fait durable sélectionné : [fait non sensible]
- Preuve de lecture : [détail comparé à la source]
- Preuve de mémoire en nouvelle session : [constat]

## 4. Skill et workflow

- État : [état réel]
- Nom exact et emplacement observé : [skill]
- Quand l'utiliser et quand ne pas l'utiliser : [conditions]
- Entrées et sortie : [contrat]
- Étapes et dépendances : [méthode]
- Accord ou arrêt nécessaire : [condition]
- Preuve de création, de chargement et d'application : [trois constats ; si le skill n'apparaît pas, `/reload skills`, en deux mots depuis Hermes 1.0, relance le balayage du catalogue]
- Dernière amélioration et sa raison : [changement]

## 5. Outils, MCP et extensions

- État : [état réel]
- Besoin justifiant l'accès : [valeur utile]
- Service/serveur/extension et origine : [repères ; un serveur MCP s'ajoute par `hermes mcp add` à partir de l'URL ou de la commande du service, le catalogue MCP ayant disparu en Hermes 1.0]
- Transport et environnement d'exécution : [repères]
- Compte et mécanisme d'authentification, sans secret : [repères]
- Outil découvert et portée retenue : [outil]
- Preuve d'appel et comparaison à la source : [constat]
- Conservation ou désactivation : [décision et état observé ; `/reload mcp`, en deux mots depuis Hermes 1.0, recharge les connexions]

## 6. Délégation et responsabilités

- État : [état réel]
- Apport attendu de la délégation : [raison]
- Objectif de la sous-tâche : [objectif limité]
- Contexte transmis et sortie attendue : [contrat]
- Limites demandées et garanties effectivement connues : [distinction ; la borne d'itérations d'un enfant se pose dans la configuration (`delegation.max_iterations`), sans borne par défaut depuis Hermes 1.0]
- Mécanisme de délégation observé : [outil]
- Contrôle du parent et résultat utile : [constat]
- Suivi/arrêt et état final : [procédure observée]

## 7. Déclenchement, horaires et livraison

- État : [état réel]
- Identifiant réel de la tâche : [identifiant]
- Ponctuelle ou récurrente : [type ; une boucle `/loop` remplace l'ancien `/heartbeat` depuis Hermes 1.0]
- Date, heure, fuseau et prochaine échéance observés : [repères]
- Source, skill, répertoire, profil et accès requis : [contexte]
- Destination exacte du résultat : [destination]
- Planificateur réellement disponible : [preuve ou point à vérifier ; `/cron list` en CLI ou terminal web, vue Routines dans Desktop]
- Exécution constatée : [trace ; non encore vérifiée si future]
- Résultat inspecté : [preuve et qualité]
- État final et procédure de reprise : [en attente, pause, terminé, supprimé… selon observation]

## 8. Évaluation, limites et reprise

- État : [état réel]
- Critères contrôlés et preuves : [correspondance]
- Incertitudes ou défauts observés : [constats]
- Première hypothèse et modification limitée : [raisonnement]
- Résultat du nouveau contrôle : [constat]
- Première action de reprise : [geste précis]
- Points préparés pour le module 6 : [accès, données, tâches, responsabilités]
- Prochaine amélioration utile : [une seule priorité]

## Déclaration de fonctionnement

Mon agent aide à produire [résultat personnel]. Il utilise [sources], suit [skill ou méthode], peut accéder à [outils] et s'arrête lorsque [condition]. J'ai vérifié [preuves]. Il reste à préparer ou à vérifier [éléments]. Son état actuel est [état observé], et je sais reprendre par [première action].
