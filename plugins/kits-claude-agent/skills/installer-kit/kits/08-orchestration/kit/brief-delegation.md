Kit vérifié le 21/12/2026 pour Hermes v1.0.8 et Paperclip v2026.1214.0.

# Mon brief de délégation : gabarit à personnaliser

Module 07 · Ottho Academy · gabarit à personnaliser. Il prolonge la **carte de délégation** du module 5 : la rubrique Arrêt devient un **critère de fin** explicite, conduite en cas de blocage comprise, et un **budget** s’ajoute. Remplis-le pour **ton** besoin réel ; aucun cas n’est imposé.

Ce document ne contient jamais de valeur secrète : ni clé d’API, ni mot de passe, ni jeton. Si une sous-tâche a besoin d’un accès, écris le **nom** de la variable ou de la référence de secret, jamais sa valeur. Remplace chaque valeur en MAJUSCULES.

Rappel du principe : le **sous-agent** (l’enfant lancé par `delegate_task`) démarre avec une conversation neuve. Il ne voit que `goal`, `context` et les fichiers de contexte de son dossier de travail (`.hermes.md`, `AGENTS.md`, `CLAUDE.md`, `.cursorrules`). Ce qui n’est pas écrit dans le brief n’existe pas pour lui.

## 1. Vérifier que la délégation a un sens

Réponds avant d’écrire. Une réponse « non » te renvoie vers la [grille de décision](grille-decision.md).

| Question | Ta réponse | Preuve ou remarque |
|---|---|---|
| La sous-tâche est-elle indépendante du reste du travail ? | À compléter | À compléter |
| Est-elle en lecture seule, ou un seul agent écrit-il le livrable ? | À compléter | À compléter |
| Sais-tu vérifier le résultat sans croire l’enfant ? | À compléter | À compléter |
| Exige-t-elle de **comprendre** (enfant) ou seulement de **répéter** (script `execute_code`) ? | À compléter | À compléter |
| Exige-t-elle une commande dangereuse ? Un enfant la refusera : confie-la au parent | À compléter | À compléter |

## 2. Relever les bornes réellement chargées

**Lieu : le shell du conteneur Hermes**, ouvert depuis la console de l’hôte avec le compte du service (`sudo docker exec -it -u COMPTE_HERMES NOM_CONTENEUR_HERMES sh`). La ligne `id` doit afficher `COMPTE_HERMES` après `uid=` ; sinon, tu lirais un autre `config.yaml`. Ajoute `-p NOM_PROFIL` après `hermes` pour un profil nommé.

| Clé relue avec `hermes config get` | Défaut du code (Hermes v1.0.8) | Ta valeur | Date et profil |
|---|---|---|---|
| `delegation.max_iterations` | Aucune borne depuis Hermes 1.0 (250 avant) | À compléter | À compléter |
| `delegation.max_concurrent_children` | 10 | À compléter | À compléter |
| `delegation.max_spawn_depth` | 1 | À compléter | À compléter |
| `agent.max_turns` (budget du parent) | Aucune borne de tours (documenté) | À compléter | À compléter |

Un chiffre écrit dans le brief est une **consigne** ; seul un chiffre dans la configuration est une **limite**. Depuis Hermes 1.0, sans clé `delegation.max_iterations` dans la configuration, un enfant n’a plus aucune borne d’itérations : pose-la (`hermes config set delegation.max_iterations 8`, par exemple) et relis-la. Un `max_iterations` passé dans l’appel est ignoré : ce n’est pas un argument de `delegate_task`. Avec `max_concurrent_children` à 1, un lot de deux tâches est refusé par une erreur d’outil : enchaîne des délégations successives.

## 3. Placer chaque rubrique au bon endroit

| Rubrique | Où elle va dans l’appel | Question de contrôle |
|---|---|---|
| Objectif | `goal` | Quoi obtenir, et pourquoi ? |
| Contexte nécessaire | `context` | Qu’est-ce qui est déjà décidé ? |
| Sources autorisées | `context` | Quels chemins ou liens exactement ? |
| Périmètre et interdits | `context` | Qu’est-ce qui est inclus, exclu, interdit ? |
| Format de sortie | `output_schema` | Quels champs pourras-tu vérifier ? |
| Critère de fin | `context` | Quand est-ce assez, et que faire si c’est bloqué ? |
| Budget | `context` (borne réelle dans `config.yaml`) | Combien de lectures, de constats, d’appels ? |

Dernier contrôle, le **test avant envoi** : relis le brief à la place de quelqu’un qui n’a rien suivi. « Ce qu’on disait », « le fichier » sans chemin ou « une analyse complète » sans critère obligent l’enfant à inventer.

## 4. Le brief à coller dans la conversation Hermes

**Lieu : une conversation avec le parent Hermes** (Desktop, terminal ou messagerie), sur le profil qui doit déléguer. Les trois dernières lignes transforment la demande en contrôle : sans la ligne d’attente, le parent pourrait afficher le JSON et lancer l’enfant dans la même réponse.

```text
Prépare une délégation unique avec delegate_task, sans l'argument max_iterations.

OBJECTIF : RÉSULTAT_ATTENDU, pour DÉCISION_QUE_CE_RÉSULTAT_PERMET.
CONTEXTE : DÉCISIONS_DÉJÀ_PRISES ; VERSION_OU_DATE_DE_RÉFÉRENCE.
SOURCES AUTORISÉES : SOURCE_1 ; SOURCE_2. Aucune autre recherche.
PÉRIMÈTRE ET INTERDITS : lecture seule. Ne rien installer, écrire ou envoyer.
Citer la phrase exacte qui soutient chaque constat.
FORMAT DE SORTIE : output_schema avec une liste "constats" (constat, citation
exacte, source) et un champ "limites" obligatoire.
CRITÈRE DE FIN : CONDITION_VÉRIFIABLE, ou NOMBRE_MAX constats retenus.
Si une source est inaccessible : s'arrêter et le dire dans "limites".
BUDGET : NOMBRE_DE_LECTURES lectures au plus, NOMBRE_MAX constats au plus.

Avant l'appel, montre-moi le JSON exact que tu vas envoyer.
Attends ma confirmation explicite avant d'appeler delegate_task.
Après le retour, donne l'identifiant de l'enfant, status, exit_reason, truncated
et schema_valid.
```

## 5. Relire le JSON avant de répondre « Lance »

- [ ] Une seule tâche dans `tasks`, si ta borne d’enfants simultanés vaut 1.
- [ ] `goal` porte l’objectif **et** son pourquoi.
- [ ] `context` reprend, dans l’ordre, contexte, sources, périmètre, critère de fin et budget.
- [ ] `output_schema` exige tes champs, dont `limites`, sous `required`.
- [ ] Aucun `max_iterations`, `role` ni `toolsets` : ces arguments sont ignorés ou n’existent pas.
- [ ] Aucune valeur secrète dans `goal` ni dans `context`.

Si un point manque, demande la correction et relis de nouveau. Si l’appel part malgré tout, arrête l’enfant (`/stop`, ou touche `x` dans la liste interactive **Ctrl+T** ou **F6**) et regarde ce qu’il a déjà fait : un fichier écrit reste écrit. Depuis Hermes 1.0, un enfant arrêté reste reprenable pendant 48 heures (`delegate_task` avec `action` à `continue`), et reprend seul au redémarrage si `delegation.auto_resume` vaut `true` (`false` par défaut) : relis ce réglage.

## 6. Lire le retour avant le résumé

| Champ | Ce que tu notes | Signal d’alerte |
|---|---|---|
| Identifiant (`sa-…`) | À compléter | Aucun identifiant : rien ne prouve la délégation |
| `status` | À compléter | `failed`, `interrupted`, `timeout`, `stalled`, `unknown` |
| `exit_reason` | À compléter | `max_iterations` : travail coupé |
| `truncated` | À compléter | `true` : résultat partiel, même s’il paraît fini |
| `schema_valid` | À compléter | `false` : texte brut après une seule relance corrective |
| Champ `limites` | À compléter | Vide alors qu’une source manquait |

Puis vérifie **dans sa source** l’élément qui soutient le plus la conclusion : retrouve la citation dans la page, lis le fichier annoncé, relance la commande rapportée. Un statut `completed` dit que l’enfant a fini, pas qu’il a raison.

## 7. Variante : une tâche Paperclip qui se comprend seule

Dans Paperclip, la description de la tâche joue le rôle du brief. Relis-la avant d’assigner : l’assignation réveille l’agent aussitôt. Une @mention, elle, ne réveille plus personne depuis la v2026.1005.0 : seules l’assignation ou une demande de revue lancent le travail.

```text
Titre : VERBE_D_ACTION + RÉSULTAT

Objectif : RÉSULTAT_ATTENDU, pour DÉCISION_QUE_CE_RÉSULTAT_PERMET.
Contexte : ce qui est déjà décidé ; documents attachés à consulter.
Périmètre : lecture et rédaction uniquement. Aucune publication, aucun envoi, aucun achat.
Livrable : NOM_DU_DOCUMENT attaché + un commentaire de cinq lignes au plus.
Définition de fini : CRITÈRE_VÉRIFIABLE.
Si bloqué : déclarer le blocage (paperclip_block pour un agent du Paperclip
Runner, sinon statut blocked) et nommer précisément ce qui manque.
```

Un agent du Paperclip Runner, runner par défaut des nouveaux agents Claude et Codex sur un hôte qualifié depuis la v2026.1106.0, conclut par `paperclip_finish` ou `paperclip_block` : depuis la v2026.1117.0, son propre changement de statut reçoit `409 native_run_status_reported_by_finish`.

## 8. Variante : une relecture à contexte propre

Pour un livrable qui sert à une décision, confie la relecture à un enfant qui ignore le raisonnement du rédacteur. Donne-lui la demande initiale, le livrable et les critères, rien d’autre.

```text
OBJECTIF   : vérifier LIVRABLE contre la demande ci-dessous
DEMANDE    : COPIE_DE_LA_DEMANDE_INITIALE, sans le raisonnement du rédacteur
CRITÈRES   : CRITÈRE_1 ; CRITÈRE_2
MÉTHODE    : ouvrir chaque source citée ; ne pas réécrire le texte
FORMAT     : une ligne par critère → conforme / non conforme → preuve
SI DOUTE   : marquer "non vérifiable" plutôt que "conforme"
```

## 9. Consigner la délégation

Recopie cette ligne dans ton [journal d’orchestration](journal-orchestration.md) ; l’état suit les cinq états du module : observé, préparé, appliqué, vérifié ou à reprendre.

```text
Délégation du JJ/MM/AAAA, profil NOM_PROFIL, enfant IDENTIFIANT_ENFANT
status STATUT ; exit_reason RAISON ; truncated VRAI_OU_FAUX ; schema_valid VRAI_OU_FAUX
Élément vérifié dans sa source : ÉLÉMENT, ou « non vérifié » et sa raison
Coût relevé : MONTANT ou « inclusion des enfants non confirmée »
Décision : INTÉGRÉ, À_REPRENDRE ou ABANDONNÉ, avec sa cause    [ÉTAT]
```

Sources : [Hermes Agent : Subagent Delegation](https://hermesagent.com/docs/user-guide/features/delegation), [Anthropic : How we built our multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system), [Paperclip : Issues](https://docs.paperclip.ing/guides/day-to-day/issues/).
