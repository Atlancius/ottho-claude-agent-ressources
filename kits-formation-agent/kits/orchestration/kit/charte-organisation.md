Kit vérifié le 21/12/2026 pour Hermes v1.0.8 et Paperclip v2026.1214.0.

# Ma charte d’organisation : équipe d’agents gouvernée

Module 07 · Ottho Academy · gabarit à personnaliser. Cette charte alimente les rubriques 3 à 9 de ta fiche d’orchestration : agents, moteurs, source de vérité, bornes, budgets, approbations et arrêt. Elle décrit **ton** organisation, relevée sur **ton** instance. Les valeurs observées en septembre 2026 sur le serveur de démonstration du formateur (Paperclip 2026.831.0, Hermes 0.21.3) sont des repères datés, pas les tiens : les versions stables au 21/12/2026 sont Paperclip v2026.1214.0 (14 décembre 2026) et Hermes v1.0.8 (20 décembre 2026). Les emplacements de menus cités ont été observés en 2026.831.0 ; le menu a été remanié depuis (espace Coordinator standard en v2026.1117.0, page Connectors devenue **Plugins** en v2026.1207.0) : relève-les sur ta version.

Document de travail privé, daté, conservé hors du VPS et jamais dans la mémoire d’un agent. Il ne contient **aucune valeur secrète** : pour chaque clé, note son rôle, son emplacement et son lieu de révocation, jamais sa valeur. Remplace chaque valeur en MAJUSCULES et chaque « À compléter ».

Chaque ligne porte un **état** : observé (vu sans rien changer), préparé, appliqué (geste fait, valeur relue), vérifié (effet constaté, refus attendu compris) ou à reprendre (preuve manquante, cause notée).

Date : JJ/MM/AAAA · Responsable (le conseil) : À compléter · Prochaine revue : JJ/MM/AAAA

## 1. Identité de l’organisation

| Élément | Ta valeur | État |
|---|---|---|
| Organisation (nom, sans doublon dans le sélecteur) | NOM_ORGANISATION | À compléter |
| Préfixe des tâches, lu dans l’adresse `https://TON_SOUS_DOMAINE/PREFIXE/dashboard` | PREFIXE | À compléter |
| UUID de l’organisation, relevé avant tout incident | Emplacement de la note, pas dans un chat | À compléter |
| Objectif : résultat, mesure, échéance | À compléter | À compléter |
| Projet rattaché à l’objectif, et son statut | NOM_PROJET | À compléter |
| Versions relevées : Paperclip, Hermes | VERSION_PAPERCLIP ; VERSION_HERMES | À compléter |

Sur la démonstration, l’assistant de création ne demandait ni objectif ni budget, et aucune page **Goals** n’était visible en 2026.831.0 : sans page, recopie l’objectif dans la description du projet et dans `AGENTS.md`, et note « à reprendre ».

## 2. Orchestrateur unique et source de vérité

Un seul chef annonce les bons. Si Paperclip distribue le travail, Hermes exécute sans redistribuer.

| Décision | Ta valeur | État |
|---|---|---|
| Orchestrateur unique | NOM_ORCHESTRATEUR | À compléter |
| Source de vérité (lieu unique, hors des agents) | Tâches Paperclip, ou OUTIL | À compléter |
| Délégation Hermes du profil exécutant | Bornée (section 5) | À compléter |
| Cartes Kanban pour le profil exécutant | Aucune ; découpage automatique coupé | À compléter |
| Cron ou destination de messages qui relance du travail pour ce profil | Aucun | À compléter |
| Profil Hermes réservé à Paperclip, séparé de ton agent personnel | NOM_PROFIL | À compléter |

La documentation de Hermes 1.0 appelle désormais les profils des « agents » ; la commande reste `hermes profile`.

## 3. Agents et organigramme

L’organigramme est un arbre strict : un seul manager par agent, l’escalade passe par lui, et le premier agent rend compte au conseil. Sur la démonstration, ce premier agent affichait le rôle **General**, et non **CEO** comme dans la documentation : note le rôle réellement affiché. Depuis la v2026.1117.0, l’assistant de création n’admet que Claude ou Codex pour ce premier agent.

| Agent | Rôle affiché et Title | Reports to | Mission en une phrase | Dossier de travail | Interdits écrits | État |
|---|---|---|---|---|---|---|
| NOM_AGENT_1 | À compléter | Aucun (rend compte au conseil) | À compléter | À compléter | À compléter | À compléter |
| NOM_AGENT_2 | À compléter | NOM_AGENT_1 | À compléter | À compléter | À compléter | À compléter |

Permissions de l’onglet **Configuration**, à relire agent par agent. Valeurs observées par défaut sur la démonstration : **Can create new agents** désactivé, **Can create/import skills** et **Can assign tasks** activés, préréglage **Trust** « Standard », sans effet documenté.

| Agent | Can create new agents | Can create/import skills | Can assign tasks | Justification |
|---|---|---|---|---|
| NOM_AGENT_1 | À compléter | À compléter | À compléter | À compléter |
| NOM_AGENT_2 | À compléter | À compléter | À compléter | À compléter |

## 4. Moteurs et branchement

| Agent | Adaptateur (`adapterType`) | Contournement relu | Parade écrite | Résultat du bouton Test | État |
|---|---|---|---|---|---|
| NOM_AGENT_1 | À compléter | À compléter | À compléter | À compléter | À compléter |
| NOM_AGENT_2 | À compléter | À compléter | À compléter | À compléter | À compléter |

Contournements à connaître : `claude_local` agit sans demander (`dangerouslySkipPermissions` à `true` par défaut, documenté) ; **Bypass sandbox** était activé par défaut sur `codex_local` (observé) ; `hermes_local` ajoute toujours `--yolo` ; `hermes_gateway` laisse s’appliquer `unattended_mode` du profil Hermes. Depuis la v2026.1001.0, tous les harnais (Claude, Codex, OpenCode…) démarrent en « full auto », sans approbation côté fournisseur, sauf mode restrictif posé explicitement sur l’agent : c’est la parade officielle à écrire pour un agent qui doit garder ses validations. La carte « Hermes » de **Configure a runtime manually** ouvre `hermes_local` : pour la passerelle, choisis **Adapter type** = « Hermes Gateway ».

Depuis la v2026.1106.0, un nouvel agent Claude Code ou Codex s’exécute par défaut via le **Paperclip Runner** si l’hôte est qualifié (Linux x64 avec glibc 2.39 ou plus) ; un agent existant garde son runner. Note le runner réellement affiché (à vérifier sur ton instance).

Pour un agent passerelle, remplis ce tableau **sans jamais y écrire la clé** :

| Champ du formulaire | Valeur retenue | État |
|---|---|---|
| API base URL | `http://NOM_CONTENEUR_HERMES:8642/p/NOM_PROFIL` (préparé, non testé sur la démonstration) | À compléter |
| API key | `API_SERVER_KEY` du profil, collée par toi au dernier moment | À compléter |
| Paperclip API URL | `https://TON_SOUS_DOMAINE`, adresse publique autorisée | À compléter |
| Session key strategy | Issue scoped | À compléter |
| Dangerously allow remote HTTP | Décision humaine, justifiée par un réseau interne non routé | À compléter |
| Heartbeat on interval | Désactivé | À compléter |

Le préfixe `/p/NOM_PROFIL/` suppose le multiplexage : depuis Hermes 0.22.0, un seul gateway sert tous les profils par défaut ; une installation antérieure se migre par `hermes gateway migrate --multiplex` (à vérifier sur ton instance). L’API server donne à son appelant tous les outils de l’agent, terminal compris : ne relaie jamais vers lui un texte venu d’un tiers sans contrôle.

Avant **Test Agent** ou **Create agent**, relis chaque champ : sur la démonstration, le gestionnaire de mots de passe du navigateur a rempli seul **API base URL** et **API key**. Désactive le remplissage automatique pour ce site ou vide ces champs.

## 5. Bornes

Côté Hermes, relis les valeurs du profil exécutant dans le shell du conteneur Hermes, ouvert avec le compte du service, par `hermes -p NOM_PROFIL config get CLÉ`. Le bloc suivant reprend, dans la forme de `config.yaml`, les valeurs du profil durci de la démonstration (observé le 24 septembre 2026, Hermes 0.21.3). Il sert à **comparer** tes relevés ; ne le colle jamais à la place de ton fichier.

```yaml
approvals:
  mode: manual
  unattended_mode: deny
memory:
  write_approval: true
skills:
  write_approval: true
agent:
  max_turns: 20
delegation:
  max_iterations: 8
  max_concurrent_children: 1
  max_spawn_depth: 1
```

Depuis Hermes 1.0, sans clé `delegation.max_iterations`, un enfant n’a plus aucune borne d’itérations (250 avant) : une valeur absente ou illimitée après ton durcissement signale un mauvais compte, un mauvais profil ou une borne à poser.

| Clé Hermes | Valeur relue chez toi | Date | État |
|---|---|---|---|
| `approvals.unattended_mode` | À compléter | À compléter | À compléter |
| `approvals.mode` | À compléter | À compléter | À compléter |
| `agent.max_turns` | À compléter | À compléter | À compléter |
| `delegation.max_iterations` / `max_concurrent_children` / `max_spawn_depth` | À compléter | À compléter | À compléter |

Côté Paperclip, la **Run Policy** de chaque agent :

| Réglage | Observé par défaut sur la démonstration | Ton choix | État |
|---|---|---|---|
| Heartbeat on interval | Désactivé | À compléter | À compléter |
| Wake on demand | Activé | À compléter | À compléter |
| Cooldown (sec) | 10 | À compléter | À compléter |
| Max concurrent runs | 20 | À compléter | À compléter |
| Continue after max-turn stop, Continuation attempts | Activé, 2 | À compléter | À compléter |
| Timeout (sec) | 0, sens non documenté pour Codex | À compléter | À compléter |

Depuis la v2026.1005.0, une @mention ne réveille plus un agent : seuls l’assignation, une demande de revue, un commentaire sur une tâche qui lui est assignée, une routine, la résolution d’une approbation ou **Run Heartbeat** (appelé **Run now** dans la documentation actuelle, libellé à relever) le font travailler.

## 6. Budgets

L’interface affiche des dollars ; l’API stocke des centimes (`budgetMonthlyCents` : 10 $ s’écrivent `1000`). Pour l’organisation, 0 signifie « aucune limite ». À 80 %, l’agent passe en alerte ; à 100 %, il est mis en pause. Depuis la v2026.1202.0, seul le conseil modifie un budget : un agent ne peut plus changer son `budgetMonthlyCents`.

Depuis la v2026.1023.0, **Costs** est un grand livre exact : chaque événement y est marqué **reported**, **estimated** ou **unpriced**, un abonnement ChatGPT ou Claude connecté y figure avec son forfait mensuel, et un budget bloque par défaut l’usage non tarifé (politique `block`, réglable sur `allow`). Un agent arrêté sans dépense affichée peut venir de là.

| Niveau | Où le régler | Montant | Période | État |
|---|---|---|---|---|
| Organisation | **Costs → Budgets**, champ **Monthly Budget** (version observée ; la page Costs a été refondue en v2026.1023.0, relève où ta version range les budgets) | À compléter | Mensuelle | À compléter |
| Chaque agent | Page de l’agent, onglet **Budget** | À compléter | Mensuelle | À compléter |
| Projet (si utile) | Page du projet, onglet **Budget** | À compléter | Cumulée | À compléter |
| Fournisseur de modèle | Console du fournisseur | À compléter | À compléter | À compléter |

Ce que le budget Paperclip ne voit pas, et qui le couvre : À compléter (cron, Kanban et délégations lancés hors Paperclip, abonnements ni connectés ni déclarés dans **Billers**, appels auxiliaires de Hermes).

## 7. Approbations et interdits

| Décision | Contrôle réel | Où le régler | Ton réglage | État |
|---|---|---|---|---|
| Embauche demandée par un agent | Approbation `hire_agent` | **Settings**, section **HIRING** : **Require board approval for new hires** | À compléter | À compléter |
| Stratégie du premier agent | `approve_ceo_strategy`, documentée pour un CEO | **Approvals**, onglet **Pending** | À compléter | À compléter |
| Dépassement de budget | `budget_override_required` | **Costs** | À compléter | À compléter |
| Dépense ponctuelle | `request_board_approval`, demandée par l’agent lui-même | **Approvals** | Aucun moyen de paiement confié | À compléter |
| Commande dangereuse sous `hermes_gateway` | `unattended_mode: deny` | Profil Hermes | À compléter | À compléter |
| Commande d’un agent Claude, Codex ou autre harnais | Mode restrictif explicite (défaut « full auto » depuis la v2026.1001.0) | Configuration de l’agent | À compléter | À compléter |
| Demandes d’agent (Confirmations, questions…) | **INTERACTION GOVERNANCE** | **Settings** | À compléter | À compléter |

Un message d’agent, un commentaire ou une carte Kanban ne valent jamais consentement. Les approbations n’expirent pas : un agent en attente reste bloqué. Une demande lancée par `hermes -z` dans le profil contourne les approbations (aide de la v1.0.8) : n’y passe que des demandes en lecture seule.

## 8. Secrets

| Secret | Sens | Emplacement (sans valeur) | Lieu de révocation | État |
|---|---|---|---|---|
| Clé du fournisseur de modèle | Hermes vers le fournisseur | À compléter | Console du fournisseur, puis `.env` des profils qui la portent | À compléter |
| `API_SERVER_KEY` du profil dédié | Paperclip vers l’API Hermes | `.env` du profil | Nouvelle clé, redémarrage, champ **API key** de l’agent | À compléter |
| Clé ou jeton d’agent Paperclip | Hermes vers l’API Paperclip | À établir par la tâche de test | **Configuration → API Keys** (déduit) | À compléter |
| Clé maître `master.key` de Paperclip | Chiffre le coffre des secrets | Copie protégée hors du VPS | Sans objet : sa perte rend les secrets illisibles | À compléter |

Mode strict des secrets (`PAPERCLIP_SECRETS_STRICT_MODE`) : À compléter · Un compte humain par personne, aucun compte partagé : À compléter

Point MCP `/mcp/paperclip` : depuis la v2026.1202.0, une instance authentifiée avec une URL publique le sert sans interrupteur pour le couper ; si tu ne t’en sers pas, filtre ce chemin dans Traefik (règle exacte à relever sur ton instance) : À compléter

## 9. Procédure d’arrêt, du plus fin au plus large

Répète-la une fois à blanc : pause faite puis levée par **Resume**, visible dans **Activity**. Ne supprime jamais un conteneur ni un volume pour arrêter.

| Étape | Lieu | Geste | Preuve d’arrêt |
|---|---|---|---|
| 1. Nouveaux réveils | Interface Paperclip | **Pause** des agents (en statut `error`, **Clear error** d’abord, enchaînement déduit) ; routines désactivées | Statut `paused`, ligne **Activity** |
| 2. Runs en cours | Page du run | **Cancel** | Aucun run actif |
| 3. Sous-agents Hermes | Conversation Hermes | `/agents`, puis `/stop` ; relis `delegation.auto_resume` (un enfant coupé reprendrait au redémarrage s’il vaut `true`) | Aucun enfant listé |
| 4. Cron et boucles du profil | Shell du conteneur Hermes, puis conversation du profil en CLI ou terminal web (Desktop ne propose pas `/cron`) | `hermes -p NOM_PROFIL cron list`, puis `/cron pause ID` pour chaque tâche ; `/loop status`, puis `/loop pause` (ex-`/heartbeat`, qui n’exécute plus rien depuis Hermes 1.0) | Tâches et boucles en pause |
| 5. Cartes Kanban du profil | Shell du conteneur Hermes | `hermes -p NOM_PROFIL kanban list --status running` (puis `ready`, `todo`, `triage`), et `kanban block ID_CARTE` pour chacune | Cartes bloquées |
| 6. Appels de Paperclip vers Hermes | Hôte | `sudo docker network disconnect NOM_RESEAU_COMMUN NOM_CONTENEUR_PAPERCLIP` (le réseau Docker partagé par Paperclip et Hermes), seulement après **Cancel** | Ce geste ne prouve pas l’arrêt : il bloque les nouveaux appels |
| 7. Conteneur Hermes, clé exposée | Hôte ; console du fournisseur | `sudo docker compose stop` dans `/docker/NOM_PROJET_HERMES` ; révocation si fuite suspectée | Conteneur arrêté ; ton agent personnel l’est aussi |
| 8. Projet Paperclip, dernier recours | Hôte | `sudo docker compose stop` dans `/docker/NOM_PROJET_PAPERCLIP` | Interface Paperclip arrêtée |

Dernière vérification : consommation figée chez le fournisseur. Toute tâche coupée au milieu d’un envoi ou d’une écriture s’examine avant d’être relancée.

## 10. Validation de la charte

| Contrôle | Réponse |
|---|---|
| Chaque ligne porte un état et une trace | À compléter |
| Aucune valeur secrète dans ce document | À compléter |
| Charte relue par un regard neuf (humain ou vérificateur à contexte propre) | À compléter |
| Points à reprendre, cause et prochaine action | À compléter |

La décision de monter en équipe vient de ta [grille de décision](grille-decision.md) ; chaque sous-tâche confiée suit le [brief de délégation](brief-delegation.md) ; chaque changement et chaque relecture se consignent dans le [journal d’orchestration](journal-orchestration.md).

Sources : [Paperclip : Org Structure](https://docs.paperclip.ing/guides/org/org-structure/), [Paperclip : Costs](https://docs.paperclip.ing/guides/day-to-day/costs/), [Paperclip : Approvals](https://docs.paperclip.ing/guides/day-to-day/approvals/), [Paperclip : Hermes Gateway adapter](https://docs.paperclip.ing/reference/adapters/hermes-gateway/), [Paperclip : Secrets](https://docs.paperclip.ing/reference/deploy/secrets/), [Hermes Agent : Security](https://hermesagent.com/docs/user-guide/security).
