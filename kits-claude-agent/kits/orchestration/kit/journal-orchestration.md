Kit vérifié le 21/12/2026 pour Hermes v1.0.8 et Paperclip v2026.1214.0.

# Mon journal d’orchestration

Module 07 · Ottho Academy · gabarit à personnaliser. Ce journal alimente la rubrique 10 (Preuves) de ta fiche d’orchestration et la ligne « À reprendre ». Il garde la trace de ce que **tu** as relevé, changé, vérifié ou laissé en suspens sur **ton** installation. Une démonstration du formateur reste « observé » pour toi : elle n’entre ici que comme repère.

## Comment tenir ce journal

- **Une entrée par événement**, datée, ajoutée à la suite des précédentes. Ne réécris pas une entrée ancienne : si elle était fausse, ajoute une correction qui la cite.
- **Un état par entrée** : observé (vu sans rien changer), préparé, appliqué (geste fait, valeur relue), vérifié (effet constaté, refus attendu compris) ou à reprendre (preuve manquante, cause notée).
- **Des traces que l’on peut rouvrir** : identifiant de run, identifiant de tâche (`PREFIXE-N`), identifiant d’enfant Hermes (`sa-…`), ligne du journal **Activity**, valeur relue, nom de fichier de sauvegarde.
- **Aucune valeur secrète** : ni clé, ni mot de passe, ni jeton, ni contenu de `.env`. Note le nom d’un secret et son emplacement, jamais sa valeur. Une transcription peut contenir des données de tiers : cite son identifiant, ne la recopie pas.
- **Hors du VPS** : garde le journal sur ton ordinateur ou dans un stockage séparé, jamais dans la mémoire d’un agent. Un agent ne relit pas son journal et peut écrire « fait » sans l’avoir fait ; seules comptent les traces produites par les outils.

Remplace chaque valeur en MAJUSCULES.

## 1. Entrée de départ

À remplir au chapitre Parcours, avant tout changement. Les valeurs Hermes se lisent dans le shell du conteneur Hermes ouvert avec le compte du service ; si `uid=` diffère de `COMPTE_HERMES`, note « à reprendre », jamais « vérifié ». Depuis Hermes 1.0, une borne d’itérations absente ne vaut plus 250 : c’est l’absence de borne, à noter comme telle.

```text
Journal d'orchestration : entrée de départ
Date du relevé : JJ/MM/AAAA
Projets : hermes-agent-SUFFIXE · paperclip-SUFFIXE · traefik-SUFFIXE
Compte du shell (uid lu par id) : UID_DU_SHELL · compte du service Hermes : COMPTE_HERMES
Hermes : version VERSION_HERMES · profil NOM_PROFIL
Délégation : ITÉRATIONS (ou « aucune borne ») / ENFANTS_SIMULTANÉS · Approbations : MODE
Écart Desktop / commandes : ÉCART_CONSTATÉ
Paperclip : version VERSION_PAPERCLIP · https://TON_SOUS_DOMAINE
Remplissage automatique du navigateur sur Paperclip : DÉSACTIVÉ_OU_CHAMPS_RELUS
Plafond fournisseur : MONTANT_PLAFOND (bloquant ou alerte)
Budget de test : MONTANT_BUDGET_TEST
Sauvegarde : TYPE_SAUVEGARDE, DATE_SAUVEGARDE · copie hors VPS : EMPLACEMENT_HORS_VPS
Qui décide / exécute / vérifie : aujourd'hui, toi et un seul agent
Comment on arrête : MOYEN_D_ARRÊT_CONNU
État : observé, préparé, appliqué, vérifié ou à reprendre
```

## 2. Mesure de base et facteur

À remplir au chapitre Décider, puis au chapitre Déléguer. Seules les mesures sorties avec le code `0` comptent ; relève `total_including_auxiliary`. Rappel : selon son aide en v1.0.8, `hermes -z` contourne les approbations ; ne mesure que des demandes strictement en lecture seule.

```text
Mesure du JJ/MM/AAAA, profil NOM_PROFIL, modèle MODÈLE
Base B (agent seul) : demande 1 MONTANT ; demande 2 MONTANT ; demande 3 MONTANT
Qualité : éléments attendus présents N sur N ; défaut récurrent DÉFAUT
Coût fixe F d'une boucle : MONTANT
Facteur estimé : FACTEUR ; facteur mesuré avec délégation : FACTEUR
Inclusion des coûts des enfants : confirmée par le fournisseur, ou non confirmée
État : [ÉTAT]
```

## 3. Délégation Hermes

Une entrée par délégation lancée, avec le brief préparé depuis le [brief de délégation](brief-delegation.md).

```text
Délégation du JJ/MM/AAAA, profil NOM_PROFIL, enfant IDENTIFIANT_ENFANT
JSON relu avant l'appel : oui ou non
status STATUT ; exit_reason RAISON ; truncated VRAI_OU_FAUX ; schema_valid VRAI_OU_FAUX
Élément vérifié dans sa source : ÉLÉMENT, ou « non vérifié » et sa raison
Décision : INTÉGRÉ, À_REPRENDRE ou ABANDONNÉ, avec sa cause
État : [ÉTAT]
```

## 4. Changement de configuration

Lire avant d’écrire, sauvegarder avant de modifier, un changement à la fois, relire après. Le retour arrière s’écrit **avant** le changement.

```text
Changement du JJ/MM/AAAA, LIEU (hôte, conteneur Hermes, conteneur Paperclip, interface Paperclip)
Besoin : POURQUOI_CE_CHANGEMENT
Sauvegarde : CHEMIN_DU_DOSSIER_DE_SAUVEGARDE, droits vérifiés
Valeur avant : VALEUR_AVANT · valeur après : VALEUR_APRÈS
Relecture : COMMANDE_OU_ÉCRAN_DE_RELECTURE → RÉSULTAT
Preuve positive : RÉSULTAT_ATTENDU_OBTENU
Contrôle négatif : REFUS_ATTENDU_OBTENU
Retour arrière écrit : ÉTAPES_DU_RETOUR
État : [ÉTAT]
```

Exemple de preuve complète, obtenue sur le serveur de démonstration le 24 septembre 2026 (Hermes 0.21.3) : la clé du profil `paperclip-worker` ouvre son préfixe `/p/paperclip-worker/` (200) et reste refusée sur le profil par défaut (401). Une preuve positive et un contrôle négatif : c’est le format à reproduire chez toi.

## 5. Run Paperclip relu de bout en bout

La page d’un run se lit dans l’onglet **Runs** de l’agent : source du réveil, statut, transcription, coût. La tâche se lit sur sa page, son historique dans **Activity**.

```text
Run du JJ/MM/AAAA, agent NOM_AGENT, tâche PREFIXE-N, run ID_RUN
Source du réveil : Assignment, On-demand, Timer ou Automation
Réservation : réussie, ou 409 non réessayé
Transcription relue : oui ; outils appelés : OUTILS
Coût du run : MONTANT (reported, estimated ou unpriced) · même période chez le fournisseur : MONTANT
Disposition : done, cancelled, in_review avec RELECTEUR, blocked avec BLOQUEUR, ou sous-tâche
Action de récupération ouverte : aucune, ou MESSAGE
État : [ÉTAT]
```

Un agent du Paperclip Runner (runner par défaut des nouveaux agents Claude et Codex sur un hôte qualifié depuis la v2026.1106.0) conclut par `paperclip_finish` ou `paperclip_block`. Depuis la v2026.1117.0, s’il change lui-même son statut, il reçoit `409 native_run_status_reported_by_finish` : ce 409 n’est pas un conflit de réservation.

Un run qui échoue en quelques secondes se lit avant toute relance : sur la démonstration, un quota d’abonnement atteint a produit trois runs en échec, puis une tâche `blocked` en attente d’une décision du conseil, avec un coût affiché de 0 $. Une relance ne répare pas un quota épuisé. Depuis la v2026.1023.0, un budget bloque aussi par défaut l’usage non tarifé (`unpriced`) : un agent arrêté sans dépense affichée peut venir de là.

## 6. Incident et diagnostic en cinq étapes

Ne modifie rien avant l’étape Correction : changer un statut pour « débloquer » brouille la trace. Lis sans marteler l’interface ; une série rapide de requêtes peut provoquer « Request failed: 429 ».

```text
Incident du JJ/MM/AAAA, NOM_COURT
Symptôme : PHRASE_FACTUELLE_SANS_HYPOTHÈSE
Trace : ID_RUN ; PREFIXE-N ; LIGNE_ACTIVITY ; EXTRAIT_DE_JOURNAL
Cause : CODE_MAST ou ligne de la fiche de fiabilité
Correction : RÉGLAGE_OU_CONSIGNE_CHANGÉ ; sauvegarde faite avant : CHEMIN
Preuve : RUN_OBSERVÉ ; contrôle négatif : CONTRÔLE
Arrêt nécessaire : aucun, ou étapes de la charte appliquées : ÉTAPES
État : [ÉTAT]
```

## 7. Arrêt répété à blanc

L’arrêt se répète avant d’en avoir besoin, selon la procédure de ta [charte d’organisation](charte-organisation.md).

```text
Arrêt répété le JJ/MM/AAAA
Pause des agents Paperclip : AGENTS ; ligne Activity : LIGNE
Runs en cours annulés : aucun, ou ID_RUN
Sous-agents Hermes : aucun dans /agents ; delegation.auto_resume relu : VALEUR
Cron du profil : en pause ou aucun · boucles /loop du profil : en pause ou aucune · cartes Kanban du profil : bloquées ou aucune
Consommation figée chez le fournisseur : oui ou non
Reprise par Resume : faite ; ligne Activity : LIGNE
État : [ÉTAT]
```

## 8. Relecture de suivi

La première semaine, relis chaque run, réussites comprises, puis l’**Inbox** (onglet **Blocked**), les **Approvals** (onglet **Pending**) et **Activity** (emplacements observés en 2026.831.0, à relever sur ta version). Ensuite, relis une fois par semaine et après chaque mise à jour, changement de fiche ou alerte.

Avant une mise à jour de Paperclip, sauvegarde d’abord, puis lis toutes les notes de version jusqu’à la cible en repérant les paliers : v2026.1012.0 (arrêter tous les anciens processus, serveur et workers, avant de mettre à jour ou de revenir en arrière), v2026.1117.0 (nouveau plancher de retour arrière), v2026.1202.0 (requête SQL des comptes Better Auth en double avant la migration). Leur exécution sur l’image Hostinger reste à relever sur ton instance.

```text
Relecture du JJ/MM/AAAA : runs relus N ; réussis N ; sans disposition N
Dépense : Paperclip MONTANT ; fournisseur MONTANT
En attente : approbations N ; Blocked N ; écritures Hermes N
Versions : Paperclip VERSION ; Hermes VERSION ; notes de version lues : oui ou non
Paliers Paperclip franchis (1012.0, 1117.0, 1202.0) : oui, non ou sans objet
Point /mcp/paperclip filtré au reverse proxy : oui, non ou sans objet
Sauvegardes : copie hors du VPS du JJ/MM/AAAA ; restauration essayée : oui ou non
Décision : AUCUN_CHANGEMENT ou CORRECTION_PRÉVUE, avec sa cause
Prochaine relecture : JJ/MM/AAAA
```

Signaux d’alerte à reporter aussitôt dans la ligne « À reprendre » : un agent proche de 80 % de son budget sans travail utile, un écart inexpliqué entre **Month Spend** et la facture du fournisseur, des réveils répétés sur la même tâche, une copie de sauvegarde introuvable.

## 9. Ligne « À reprendre »

| Point ouvert | Cause | Prochaine action | Date prévue | État |
|---|---|---|---|---|
| À compléter | À compléter | À compléter | À compléter | À compléter |

Une ligne vide dans ce journal n’est pas un échec : c’est ta prochaine action. Le journal Activity de Paperclip joue le rôle du cahier de cuisine relu après le service, avec une limite : il enregistre ce qui a changé, pas ce qui aurait dû changer. Ton journal complète ce qu’il ne voit pas, et ta [grille de décision](grille-decision.md) dit quand revenir à une équipe plus simple.

Sources : [Paperclip : Activity Log](https://docs.paperclip.ing/guides/day-to-day/activity-log/), [Paperclip : Debug a stuck heartbeat](https://docs.paperclip.ing/how-to/debug-stuck-heartbeat/), [Hermes Agent : Référence CLI](https://hermesagent.com/docs/reference/cli-commands), [Why Do Multi-Agent LLM Systems Fail?](https://arxiv.org/abs/2503.13657).
