Kit vérifié le 21/12/2026 pour Hermes v1.0.8.

# Mon plan de sauvegarde et de restauration

Module 06 · Ottho · gabarit à compléter pour ton installation réelle. Document de travail privé : conserve les emplacements logiques et références utiles, jamais les clés, mots de passe ou jetons eux-mêmes.

**Deux preuves distinctes :** produire une copie vérifiée ; puis récupérer depuis cette copie ce que tu voulais conserver. Une restauration de fichier ne prouve pas la reprise complète de l’agent. Le niveau réellement atteint doit apparaître en fin de fiche.

## 1. Le besoin de reprise

| Information | Ta valeur |
|---|---|
| Responsable de la reprise et remplaçant | À compléter |
| VPS, projet et profil Hermes concernés | À compléter |
| Service utile à retrouver | À compléter |
| RPO : durée maximale de perte de données acceptable | À compléter |
| RTO : délai cible de remise en service | À compléter |
| Dernier changement majeur connu | À compléter |
| Emplacement de la procédure accessible sans le VPS | À compléter |
| Accès de secours vérifié, date et responsable | À compléter |

Choisis tes objectifs avant la fréquence de copie. Vérifie ensuite que la rétention et le temps nécessaire à la reconstruction sont compatibles avec ces objectifs. Une copie stockée dans le même volume modifiable par l’agent ne répond pas à la perte de ce volume.

## Repères de lecture

Le **profil actif** est celui du service Hermes réellement utilisé. `HERMES_HOME` désigne son dossier de données ; son chemin doit être retrouvé sur ton installation. La **gateway** est le processus d’Hermes qui porte les conversations et les messageries ; **cron** lance des tâches à des moments prévus ; une boucle **`/loop`**, qui remplace l’ancien heartbeat depuis Hermes 1.0, relance périodiquement une demande dans une session. Tous peuvent produire des actions après une restauration. Un **clone** est ici une seconde copie du système préparée pour la reprise. La **rétention** indique combien de temps les copies sont conservées. **ACME** est le mécanisme utilisé pour obtenir ou renouveler des certificats ; certains fichiers associés contiennent des secrets.

Le chapitre Exploitation décrit une première récupération guidée par SFTP d’un fichier personnel dans un dossier distinct. Si tu ne réalises que ce geste, renseigne la ligne « Fichier réel restauré » avec son périmètre et laisse les preuves de reprise complète en attente.

## 2. Ce que la copie doit contenir

Pour chaque ligne, indique le chemin réel, la version ou référence et le responsable. Retire les lignes sans objet.

| Ensemble | Emplacement / référence | Méthode de cohérence | Protection de la copie |
|---|---|---|---|
| Compose, noms de projet, réseaux et ports | À compléter | Configuration conservée avec les données | À compléter |
| Références des images Hermes et Traefik | À compléter | Référence liée à cette version des données | À compléter |
| HERMES_HOME du profil actif, bases et sessions | À compléter | Tous les programmes qui écrivent arrêtés, ou sauvegarde native adaptée | À compléter |
| Mémoire, instructions, personnalité et skills | À compléter | Version identifiée et revue | À compléter |
| Connaissances Obsidian réellement utilisées | À compléter | Copie de référence et historique utile | À compléter |
| État des tâches, livraisons et files d’attente | À compléter | Déclencheurs suspendus, état rapproché | À compléter |
| Configuration MCP et intégrations | À compléter | Versions et permissions connues | À compléter |
| Secrets et récupération des accès | Référence vers gestionnaire, sans valeur | Renouvellement prévu à la reprise | Accès séparé et limité |
| Configuration Traefik et état ACME nécessaire | À compléter | Copie cohérente du service | Clés privées protégées |

SQLite peut avoir des écritures dans son journal WAL. Une copie du seul fichier principal pendant l’activité ne constitue donc pas ta procédure de cohérence. [Sauvegarde SQLite](https://www.sqlite.org/backup.html) · [WAL SQLite](https://www.sqlite.org/wal.html)

Hermes fournit aussi `hermes backup -o FICHIER.zip` : il copie les bases SQLite par leur API de sauvegarde, même agent en marche, et `--routines-paused` met en pause les tâches dans l’archive. Cette archive contient aussi `.env`, donc tes clés : chiffre-la comme le reste. Vérifie ce comportement sur ton image avant de t’y fier.

## 3. Production et conservation de la copie

**Avant la maintenance :** date choisie, personnes informées si nécessaire, état des actions déjà réalisées, destinations et outils de copie vérifiés. Aucune restauration de production n’est déclenchée pour remplir ce formulaire.

- [ ] Les déclencheurs externes, gateways, crons et boucles `/loop` concernés sont suspendus.
- [ ] Toutes les écritures concernées sont arrêtées proprement, ou le mécanisme de sauvegarde cohérente est identifié et adapté.
- [ ] Les volumes persistants sont conservés ; aucune suppression de volume n’est incluse.
- [ ] L’ensemble est copié puis chiffré avec une méthode maîtrisée.
- [ ] La clé de déchiffrement reste disponible hors de la machine et hors du pouvoir de suppression de l’agent.
- [ ] La copie est placée hors du VPS dans la destination prévue.
- [ ] La présence, l’intégrité, le déchiffrement et le contenu attendu sont contrôlés.
- [ ] Les heures de début et de fin, le résultat et les éventuelles exclusions sont notés.
- [ ] La reprise des déclencheurs est faite après rapprochement de l’état des tâches.

| Élément de preuve | Résultat réel |
|---|---|
| Identifiant de la copie et date avec fuseau | À compléter |
| Destination et rétention observées | À compléter |
| Contrôle d’intégrité choisi et résultat | À compléter |
| Déchiffrement vérifié par | À compléter |
| Fichier connu retrouvé dans la copie | À compléter |
| Exclusions ou erreurs | À compléter |

Le snapshot de l’hébergeur est un point de retour temporaire. Chez Hostinger, l’hébergeur du cours, le parcours natif de restauration remplace le VPS concerné et la documentation ne propose pas le téléchargement direct de ces sauvegardes ; ailleurs, relève ces deux points dans la documentation de ton hébergeur. La cible indépendante ci-dessous utilise ta copie applicative préparée, sans supposer un bouton de clonage. [Sauvegardes et snapshots Hostinger](https://www.hostinger.com/support/1583232-how-to-back-up-or-restore-a-vps-at-hostinger/)

## 4. Barrière obligatoire avant le premier démarrage d’une cible

**Ne démarre pas le clone tant que la maîtrise des effets n’est pas établie.** Une absence de port public ne bloque pas les sorties. Prépare la copie hors exécution de l’agent ; une simple intention « ne rien envoyer » n’est pas une barrière technique.

| Condition avant démarrage | Contrôle réellement utilisé | Preuve / état |
|---|---|---|
| Cible distincte, sans volume de production monté en écriture | À compléter | À compléter |
| Aucun identifiant de production actif fourni au clone | À compléter | À compléter |
| Sorties de production techniquement empêchées | À compléter | À compléter |
| Aucune publication d’interface publique | À compléter | À compléter |
| Crons, gateways, boucles `/loop` et déclencheurs externes inactifs | À compléter | À compléter |
| Politiques de redémarrage, services hôte et timers examinés | À compléter | À compléter |
| Lecture des données et revue des instructions avant exécution | À compléter | À compléter |

**Si ces conditions ne sont pas établies :** limite le contrôle à un fichier restauré dans un dossier distinct. N’exécute pas l’agent restauré. Inscris « reprise système non validée ».

## 5. Vérification de la restauration

1. Restaure les fichiers dans la cible distincte, sans exécuter les scripts de la copie.
2. Compare une note et un skill que tu connais, leur contenu et leur version attendue.
3. Vérifie les bases avec un outil adapté à une copie cohérente, hors écritures de production.
4. Après validation de la barrière précédente, vérifie l’application avec canaux et tâches toujours désactivés.
5. Si un appel externe devient nécessaire, définis d’abord sa destination contrôlée, son identité limitée et l’action autorisée.
6. Compare tâches et effets externes déjà réalisés avant toute reprise de production. Une ancienne sauvegarde peut oublier une livraison déjà effectuée.
7. Autorise les flux utiles un par un, puis vérifie droits, refus, surveillance et nouvelle sauvegarde.

Une copie peut conserver une instruction contaminée ou un logiciel malveillant. Après incident, sa date seule ne prouve pas qu’elle est saine ; la restauration peut devoir être sélective. [ANSSI : sauvegarde des systèmes d’information](https://messervices.cyber.gouv.fr/guides/fondamentaux-sauvegarde-systemes-dinformation)

## 6. Résultat et prochaine vérification

| Niveau de preuve | État choisi et preuve |
|---|---|
| Copie produite et déchiffrable | À compléter |
| Fichier réel restauré | À compléter |
| Données et base cohérentes | À compléter |
| Application vérifiée dans une cible isolée | À compléter |
| Reprise de production sans double exécution | À compléter |
| Limites restantes, responsable et prochaine date | À compléter |

Choisis pour chaque ligne : **vérifié**, **appliqué mais non vérifié**, **à reprendre**, **sans objet justifié**. Ne remplace pas ces états par une affirmation générale de sécurité.
