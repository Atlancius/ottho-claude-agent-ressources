Kit vérifié le 21/12/2026 pour Hermes v1.0.8.

# Ma fiche de réponse à un incident

Module 06 · Ottho · gabarit privé à préparer avec tes ressources réelles, puis à utiliser si un incident survient. Cette fiche ne contient aucune valeur de secret. Préparer les chemins d’arrêt ne demande ni d’attaquer ton VPS ni de provoquer une panne.

## 1. Préparer les chemins utilisables sous pression

| Besoin | Ton chemin exact, sans secret | Responsable / secours |
|---|---|---|
| Accéder au panneau de l’hébergeur (hPanel chez Hostinger) et au secours | À compléter | À compléter |
| Identifier le VPS et le projet actif | À compléter | À compléter |
| Arrêter le processus Hermes dans son gestionnaire réel | À compléter | À compléter |
| Suspendre gateways, crons, boucles `/loop` et tâches | À compléter | À compléter |
| Suspendre Make, n8n ou un autre appelant externe | À compléter | À compléter |
| Retirer une publication ou isoler le flux dangereux | À compléter | À compléter |
| Révoquer les clés modèles, bots, MCP et OAuth | Une ligne par fournisseur | À compléter |
| Retrouver les journaux et leur rétention | À compléter | À compléter |
| Joindre le responsable et l’assistance compétente | À compléter | À compléter |
| Accéder au plan de restauration hors du VPS | À compléter | À compléter |

Repère ces contrôles avant l’incident. Pour un jeton, note son nom ou identifiant non secret et son périmètre. Ne copie pas sa valeur dans ce document.

## 2. Ouvrir l’incident

| Information | Observation |
|---|---|
| Identifiant d’incident choisi | À compléter |
| Première observation et fuseau | À compléter |
| Observateur et responsable de coordination | À compléter |
| Système, service, session ou tâche | À compléter |
| Symptôme exact | À compléter |
| Dernier changement connu | À compléter |
| Effet qui continue actuellement | À compléter |
| Accès et poste encore considérés fiables | À compléter |

**Faits confirmés :** à compléter avec leurs preuves.

**Hypothèses :** à compléter sans les présenter comme des faits.

**Incertitudes :** à compléter, avec la vérification qui pourrait les réduire.

Une panne, une erreur d’agent et une intrusion peuvent se ressembler. Tu peux néanmoins suspendre une action manifestement dangereuse sans attendre l’identification certaine de sa cause. [CERT-FR : bons réflexes](https://cert.ssi.gouv.fr/les-bons-reflexes-en-cas-dintrusion-sur-un-systeme-dinformation/)

## 3. Contenir et constater l’arrêt

| Niveau traité | Action décidée | Heure / responsable | Preuve obtenue | Limite restante |
|---|---|---|---|---|
| Action ou session en cours | À compléter | À compléter | À compléter | À compléter |
| Déclencheurs de nouveau travail | À compléter | À compléter | À compléter | À compléter |
| Processus ou conteneur | À compléter | À compléter | À compléter | À compléter |
| Entrées publiques et identités | À compléter | À compléter | À compléter | À compléter |
| Sorties vers services externes | À compléter | À compléter | À compléter | À compléter |
| Jetons et sessions fournisseurs | À compléter | À compléter | À compléter | À compléter |

Fermer le chat ne stoppe pas nécessairement la gateway ou le cron, ni une boucle `/loop` : une boucle active continue de se déclencher après la fermeture de la fenêtre. Le pare-feu entrant ne coupe pas nécessairement une connexion sortante. Une révocation doit être faite côté service qui accepte le secret. Relève les effets déjà produits : un arrêt ne rappelle pas un message envoyé.

Préserve un contrôle humain de confiance quand la situation le permet. Ne donne pas davantage de permissions à l’agent suspect pour lui demander de se nettoyer. L’arbitrage entre arrêt immédiat, isolement et conservation des éléments volatils dépend de l’urgence ; sollicite un spécialiste si le périmètre l’exige. [CISA : réponse et récupération](https://www.cisa.gov/stopransomware/ive-been-hit-ransomware)

## 4. Conserver une chronologie et des traces protégées

| Date / heure avec fuseau | Fait ou action | Résultat et preuve | Responsable |
|---|---|---|---|
| À compléter | À compléter | À compléter | À compléter |

Pour chaque copie de trace, note : source, intervalle couvert, emplacement protégé, personne qui collecte et éventuel contrôle d’intégrité. Sources possibles selon ton installation : SSH, panneau de l’hébergeur, Traefik, Docker, Hermes, tâche, gateway et fournisseur destinataire.

- Préserve les traces utiles avant rotation ou nettoyage.
- Évite les exports complets de variables, de configurations secrètes et de conversations.
- Ne transmets à une aide externe que les éléments utiles et expurgés.
- Note les journaux absents ou insuffisants : aucune trace trouvée dans un périmètre ne signifie pas aucune action.
- Pour une investigation formelle, fais organiser les acquisitions et leur conservation par l’intervenant compétent.

## 5. Traiter les accès exposés depuis un poste de confiance

| Fournisseur / accès | Exposition supposée ou confirmée | Révocation et heure | Remplaçant limité remis à | Ancien accès refusé / limite du test |
|---|---|---|---|---|
| À compléter, sans valeur secrète | À compléter | À compléter | À compléter | À compléter |

La preuve de révocation utilise une lecture ou un contrôle d’authentification sans effet métier lorsque le service le permet. Elle ne doit pas envoyer de message ni modifier une donnée. Si seul le panneau confirme la révocation, consigne cette preuve et la limite de la vérification. Vérifie aussi les copies des accès dans les intégrations, tâches et sessions encore actives.

## 6. Évaluer les effets externes avant de relancer

| Action / ressource | État | Preuve externe | Décision avant reprise |
|---|---|---|---|
| À compléter | Confirmé / absent dans le périmètre / incertain | À compléter | À compléter |

Une erreur locale peut survenir après une écriture externe réussie. Cherche les identifiants de requête, d’objet ou de livraison avant une nouvelle tentative. Pour des données de clients ou des personnes concernées, réunis les faits avec le responsable et l’accompagnement compétent ; cette fiche ne décide pas à elle seule des démarches nécessaires.

## 7. Réparer ou reconstruire, puis restaurer sous contrôle

**Cause comprise et correction limitée :** changement identifié, état précédent et preuve de retour à compléter.

**Confiance système remise en cause :** reconstruction depuis composants fiables, correction et périmètre de données réintroduites à compléter.

Dans l’agent, examine aussi mémoire, instructions, skills, plugins, MCP, connaissances synchronisées, tâches et boucles `/loop`. Une sauvegarde antérieure au premier symptôme n’est pas une preuve de propreté. [ANSSI : préparer la sauvegarde et la reprise](https://messervices.cyber.gouv.fr/guides/fondamentaux-sauvegarde-systemes-dinformation)

Utilise [plan-restauration.md](plan-restauration.md). La cible empêche les effets de production **avant le premier démarrage** : secrets absents ou remplacés, sorties bloquées, gateways, tâches et boucles `/loop` désactivées, volumes de production jamais montés en écriture. Sans cette preuve, restaure uniquement les fichiers dans un dossier distinct.

## 8. Autoriser la reprise et clôturer avec les limites

- [ ] Les accès humains utiles fonctionnent par une connexion neuve.
- [ ] Les accès retirés ou anciens secrets sont refusés dans le périmètre vérifié.
- [ ] Les sources de persistance concernées ont été examinées et traitées.
- [ ] Les effets externes ont été rapprochés avant relance.
- [ ] Un seul système peut exécuter les actions de production.
- [ ] Les intégrations sont remises en service progressivement.
- [ ] Les garde-fous, alertes et sauvegardes sont recontrôlés.
- [ ] Les incertitudes restantes ont une personne responsable et une échéance.

| Décision de reprise | Responsable | Date | Preuves | Réserves |
|---|---|---|---|---|
| À compléter | À compléter | À compléter | À compléter | À compléter |

**Amélioration retenue après incident :** à compléter avec le changement concret, son propriétaire et le prochain contrôle.
