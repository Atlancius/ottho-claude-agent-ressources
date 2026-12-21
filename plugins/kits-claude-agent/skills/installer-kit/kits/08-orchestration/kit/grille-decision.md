Kit vérifié le 21/12/2026 pour Hermes v1.0.8 et Paperclip v2026.1214.0.

# Ma grille de décision : un agent ou plusieurs

Module 07 · Ottho Academy · gabarit à personnaliser. Cette grille alimente les rubriques 1 (Besoin) et 2 (Pattern) de ta fiche d’orchestration. Elle se remplit pour **ton** besoin réel, avec des essais réels ; aucun cas n’est imposé.

Règle de départ : le plus simple d’abord (un appel, puis un workflow), ensuite un agent, et seulement ensuite plusieurs. Réponds aux questions dans l’ordre, arrête-toi à la première réponse qui bloque et joins une preuve à chacune. Les seuils sont **qualitatifs** : ils guident ton jugement sans le remplacer. Conclure qu’un seul agent suffit est une décision valable.

Chaque preuve porte un **état** : documenté (source officielle datée), observé (constaté sur ton serveur ou tes essais), appliqué (geste réalisé, comme la mesure de base), vérifié (preuve indépendante de l’agent : facture, test), sinon à reprendre. Aucune valeur secrète dans ce document.

Date : JJ/MM/AAAA · Versions : Hermes VERSION_HERMES ; Paperclip VERSION_PAPERCLIP · Prochaine revue : JJ/MM/AAAA

## 1. Décrire le besoin en trois phrases

| Élément | Ton texte |
|---|---|
| Résultat attendu | À compléter |
| Fréquence | À compléter |
| Destinataire du résultat | À compléter |
| Marche où tu es aujourd’hui (appel, workflow, agent, sous-agents, profils ou plan de contrôle) | À compléter |
| Critère de fin, vérifiable sans croire l’agent | À compléter |
| Liste des éléments attendus dans chaque réponse | À compléter |

## 2. Mesurer la base avec un agent seul

La **mesure de base** est le coût et la qualité de la solution la plus simple, relevés sur trois demandes réelles, courtes et en lecture seule. **Lieu : le shell du conteneur Hermes**, ouvert avec le compte du service (`sudo docker exec -it -u COMPTE_HERMES NOM_CONTENEUR_HERMES sh` depuis la console de l’hôte). Vérifie d’abord `id` puis `hermes config get delegation.max_iterations` : un compte différent, ou une borne absente ou illimitée (défaut d’Hermes depuis la v1.0.0, 250 auparavant) malgré ton durcissement, signale un autre profil.

La commande de mesure lance un vrai travail et consomme ; exécute-la une fois par demande, sans guillemets ni signe `$` dans le texte de la demande :

```bash
hermes -z "TA_DEMANDE_EN_LECTURE_SEULE. Ne lance aucun sous-agent." --usage-file /tmp/mesure-base-1.json
echo $?
cat /tmp/mesure-base-1.json
```

Attention : selon son aide en v1.0.8, `hermes -z` contourne les approbations. « Ne lance aucun sous-agent » est une demande au modèle, pas un verrou : une demande qui ne serait pas en lecture seule s’exécuterait sans validation. N’y mets qu’une demande strictement en lecture seule.

Seul un code de sortie `0` donne une base. Relève `total_including_auxiliary`, le total qui inclut les appels auxiliaires.

| Demande | Code de sortie | `total_including_auxiliary` | Éléments attendus présents | Défaut observé |
|---|---|---|---|---|
| 1 | À compléter | À compléter | À compléter | À compléter |
| 2 | À compléter | À compléter | À compléter | À compléter |
| 3 | À compléter | À compléter | À compléter | À compléter |

Pour nommer la cause d’un défaut, change **un seul facteur à la fois** : consigne réécrite, entrée plus courte, outils renommés ou retirés. Celui qui fait disparaître le défaut désigne la cause.

Cause nommée : À compléter · Correction moins chère essayée sur l’agent seul : À compléter · Résultat : À compléter

## 3. Répondre aux six questions

| Question | Seuil qualitatif pour répondre oui | Ta réponse | Preuve | État |
|---|---|---|---|---|
| Q1. Un appel ou un workflow suffit-il ? | Les étapes et leur ordre sont connus d’avance | À compléter | À compléter | À compléter |
| Q2. Un agent seul échoue-t-il sur des essais réels ? | Plusieurs essais mesurés, même défaut, cause nommée | À compléter | À compléter | À compléter |
| Q3. Un signal est-il constaté ? | Un des six signaux, relié à la cause trouvée en Q2 | À compléter | À compléter | À compléter |
| Q4. Les contre-indications sont-elles écartées ? | Aucune présente, ou une réorganisation qui la neutralise | À compléter | À compléter | À compléter |
| Q5. La valeur couvre-t-elle le coût estimé ? | Estimation de la section 6 acceptable, relances comprises | À compléter | À compléter | À compléter |
| Q6. Le critère de fin est-il vérifiable ? | Un test, une source ou un état contrôlable sans croire l’agent | À compléter | À compléter | À compléter |

Conséquences : Q1 oui, reste là ; Q2 non, un agent ; Q3 non, améliore l’agent seul ; Q4 non, un agent ; Q5 non, redescends d’une marche ; Q6 non, écris d’abord le critère.

## 4. Les six signaux, constatés ou non

Un signal ne compte que s’il est **constaté** sur tes essais. Aucun ne l’emporte sur une contre-indication forte.

| Signal | Constaté quand… | Constaté chez toi ? | Preuve |
|---|---|---|---|
| Parallélisme en lecture | Supprimer la piste B ne change rien au travail sur la piste A | À compléter | À compléter |
| Séparation des contextes | L’agent seul perd des informations parce que son contexte déborde | À compléter | À compléter |
| Vérification indépendante | Le rédacteur valide ses propres erreurs | À compléter | À compléter |
| Prompt ou outils surchargés | La confusion persiste après renommage et retrait des outils en trop | À compléter | À compléter |
| Permissions distinctes | Un même agent lit du contenu non fiable et détient un outil d’écriture | À compléter | À compléter |
| Gouvernance et budget | Tu ne sais plus dire ce que coûte chaque agent ni qui a validé quoi | À compléter | À compléter |

Limite à garder en tête : dans Hermes, un sous-agent hérite des outils (moins six outils bloqués) et des identifiants de son parent, et un profil tourne sous le même compte système. Des droits vraiment distincts demandent des instances séparées.

## 5. Les contre-indications

| Contre-indication | Présente chez toi ? | Ce que tu fais plutôt |
|---|---|---|
| Travail très séquentiel | À compléter | Un agent seul ou une chaîne d’étapes |
| Écriture concurrente d’un même artefact | À compléter | Plusieurs lisent, un seul écrit |
| Contexte fortement partagé | À compléter | Un agent au contexte bien préparé |
| Tâche de faible valeur | À compléter | Un appel ou un agent seul |
| Aucune vérification possible | À compléter | Écrire d’abord un critère vérifiable |

## 6. Estimer le coût de ton architecture

Le facteur qui fait passer de la base à l’équipe ne s’emprunte pas : il se construit, boucle par boucle. Mesure F avec la même commande sur la demande « Réponds seulement OK ».

```text
B  base, agent seul, 3 demandes   = COUT_MOYEN_PAR_DEMANDE
F  coût fixe d'une boucle         = COUT_DEMANDE_TRES_COURTE
N  boucles ajoutées par demande   = NOMBRE_TOTAL_DE_BOUCLES − 1
Coût estimé par demande           = B + N × F + COUT_DES_RESUMES_RELUS
Facteur estimé                    = coût estimé ÷ B
Runs par mois                     = demandes humaines + réveils automatiques + relances
Coût mensuel                      = coût estimé × runs par mois + marge pour l'imprévu
```

Deux pièges de lecture : les chiffres publiés d’environ 4 et 15 fois les tokens se comparent **à un chat**, pas à un agent seul ; et un 0 $ affiché par Paperclip ne prouve pas qu’aucun usage n’a eu lieu (depuis la v2026.1023.0, un usage remonté sans prix connu y est marqué `unpriced`). Ta référence reste le tableau de bord du fournisseur. Compte aussi le coût d’installation et d’entretien de la marche du haut : réseau interne, profil dédié, clés, relectures.

## 7. Choisir la forme, puis le pattern

Choisis la forme la **moins structurée** qui répond au besoin.

| Décision | Quand la choisir | Ton choix |
|---|---|---|
| Un agent | Q2, Q3 ou Q4 t’arrête | À compléter |
| Sous-agents (`delegate_task`) | Besoin ponctuel, parties indépendantes surtout en lecture, un seul écrivain | À compléter |
| Profils Hermes (« agents » dans la doc Hermes 1.0, commande `hermes profile`) | Rôles qui reviennent, avec mémoire, skills ou configuration propres | À compléter |
| Plan de contrôle (Paperclip) | Plusieurs agents durables, tickets, budgets, approbations | À compléter |

| Pattern | Quand le choisir | Risque principal |
|---|---|---|
| P1 Chaîne | Étapes fixes et ordonnées | Erreur en amont propagée |
| P2 Routeur | Catégories de demandes distinctes | Mauvais aiguillage |
| P3 Découpage parallèle | Parts indépendantes, surtout en lecture | Trous, doublons, morceaux incompatibles |
| P4 Vote | Décision courte à fiabiliser | Erreur commune validée par tous |
| P5 Orchestrateur et travailleurs | Sous-tâches imprévisibles, un responsable final | Délégation vague, sur-délégation |
| P6 Évaluateur-optimiseur | Critères clairs, itération utile | Boucle sans fin, juge complaisant |
| P7 Transfert | Spécialiste capable de répondre seul | Fil perdu, ping-pong |
| P8 Tableau partagé | Nombreuses tâches, travail durable | Statuts non tenus, écrasements |

Pattern retenu : À compléter · Raison : À compléter · Parade contre son risque principal : À compléter

## 8. Faire contester la grille

**Lieu : une conversation Hermes.** Ce message demande une critique, pas une exécution. Lis la réponse comme un avis : l’agent peut être complaisant.

```text
Voici ma grille de décision pour un besoin réel. Critique-la sans décider.
Besoin : DESCRIPTION_EN_TROIS_PHRASES
Mesure de base (agent seul) : RESULTATS_ET_COUT_OBSERVES
Réponses Q1 à Q6 avec leurs preuves : GRILLE_REMPLIE
Pour chaque réponse, indique :
1. si la preuve est une observation ou une supposition ;
2. la contre-indication que j'aurais pu oublier ;
3. la marche inférieure que je n'ai pas testée.
Termine par la question à vérifier avant de construire.
Réponds sans lancer d'outil ni de sous-agent.
```

## 9. Écrire la décision

```text
DÉCISION      : FORME_RETENUE, pattern PATTERN_RETENU
JE NE MONTE PAS PLUS HAUT PARCE QUE : RAISON
CRITÈRE DE FIN : CONDITION_VÉRIFIABLE
COÛT MENSUEL ESTIMÉ : MONTANT, facteur FACTEUR_ESTIMÉ
CHANGERAIT SI : CONDITION_1 ; CONDITION_2
ÉTAT          : observé, appliqué, vérifié ou à reprendre, avec sa trace
```

Une grille mal remplie se reconnaît : des « oui » sans preuve, la forme la plus complexe par réflexe, aucune mesure de base, un critère de fin du type « quand ce sera bon ». Repasse la grille quand le besoin change. La suite se prépare dans le [brief de délégation](brief-delegation.md) et, pour une équipe durable, dans la [charte d’organisation](charte-organisation.md).

Sources : [Anthropic : Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), [OpenAI : A practical guide to building agents](https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf), [Google Research : Towards a science of scaling agent systems](https://research.google/blog/towards-a-science-of-scaling-agent-systems-when-and-why-agent-systems-work/), [Hermes Agent : Référence CLI](https://hermesagent.com/docs/reference/cli-commands).
