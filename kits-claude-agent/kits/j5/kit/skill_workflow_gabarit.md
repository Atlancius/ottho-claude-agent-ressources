Kit vérifié le 21/12/2026 pour Hermes v1.0.8.

# Gabarit : faire évoluer ton skill en workflow

Ce document est une grille de conception. Il ne déploie rien et n’est pas une machine d’état exécutable. Complète-le avec ta propre méthode, puis demande à Hermes d’intégrer les règles validées dans ton skill existant.

## Ton objectif

- Skill concerné : [nom réel]
- Version de départ : [version ou date]
- Amélioration recherchée : [à compléter]
- Critère de réussite final : [à compléter]

## Étapes et conditions de passage

| Étape | Entrées nécessaires | Action précise | Sortie observable | Condition de passage | Si la condition manque |
|---|---|---|---|---|---|
| 1 | [à compléter] | [à compléter] | [à compléter] | [à compléter] | [à compléter] |
| 2 | [à compléter] | [à compléter] | [à compléter] | [à compléter] | [à compléter] |
| 3 | [à compléter] | [à compléter] | [à compléter] | [à compléter] | [à compléter] |

Ajoute ou retire des lignes selon ta méthode. Le nombre d’étapes ne mesure pas la qualité du workflow.

## Sources et preuves

- Source de référence : [à compléter]
- Comment vérifier sa date et son périmètre : [à compléter]
- Résultat partiel acceptable : [à compléter]
- Preuve indépendante attendue : [à compléter]

## Actions et décisions

- Opérations préparatoires autorisées : [à compléter]
- Action nécessitant ta décision : [à compléter]
- Destination et effet attendu : [à compléter]
- Effet d’une deuxième exécution : [à compléter]
- Nombre de tentatives accepté et condition de reprise : [à compléter]
- Motifs d’arrêt : [à compléter]

## Branche de délégation optionnelle

N’ajoute cette branche que si elle résout un besoin réel et si `delegate_task` est effectivement disponible. Il n’existe pas de champ universel `subagent: true` qui crée cette capacité.

Le plafond d’itérations d’un enfant n’est pas un argument de `delegate_task` : il se pose dans la configuration (`hermes config set delegation.max_iterations 8`, par exemple). Depuis Hermes 1.0, sans ce réglage, un enfant n’a aucun plafond d’itérations.

- Sous-tâche indépendante : [à compléter]
- But transmis : [à compléter]
- Contexte indispensable, sans secret inutile : [à compléter]
- Référence du skill ou de la méthode utile : [à compléter]
- Résultat et preuve demandés : [à compléter]
- Ce que le parent doit vérifier au retour : [à compléter]
- Plafond d’itérations relu dans la configuration : [à compléter]
- Si la délégation manque : [traitement séquentiel pertinent / limite signalée]

## Modification et comparaison

- Ancienne règle : [à compléter]
- Nouvelle règle proposée : [à compléter]
- Raison : [constat réel]
- Résultat vérifié après modification : [à compléter]
- Retour à la version précédente : [copie ou mécanisme de restauration identifié]

Référence : [Délégation Hermes](https://hermes-agent.nousresearch.com/docs/user-guide/features/delegation).
