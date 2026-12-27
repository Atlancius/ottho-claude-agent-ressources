# Premiers réglages de ton Nod

Textes à coller dans le chat de Nod, un par un, en lisant chaque réponse. Remplace d'abord chaque champ entre crochets par tes informations, et garde la forme : une action, une cible, une limite.

| Champ | À remplacer par | Exemple fictif |
|---|---|---|
| `[CLIENT]` | un client que tu suis | la boutique Exemple |
| `[CONTACT]` | la personne à qui tu parles chez lui | Mme Exemple |
| `[JOUR]` | son jour de fermeture | le lundi |
| `[NOM DU BOT]` | un nom court pour le bot du point 5 | Suivi |

Aucun de ces textes ne contient de secret. N'écris jamais un mot de passe, un code ou une clé dans le chat : les identifiants vont dans **Settings → Vault**.

## 1. Mémoire (chapitre « Mémoire, Vault et plafond de dépense »)

```text
Retiens ceci, en notes séparées :
- [CLIENT] est un de mes clients. Mon contact là-bas est [CONTACT].
- [CLIENT] ferme [JOUR].
- Les commandes spéciales sont à confirmer au plus tard 48 heures avant le retrait.
- Je veux des réponses courtes, en français, avec les montants en euros.
```

Puis ouvre **Settings → Memory**, et **Open** à côté de **Nod's memory** : chaque note doit apparaître. Ouvre-les pour lire leur source. Corrige-en une avec **Edit**, confirme-en une avec **Confirm** (ou **Yes, keep it** si Nod la marque **Not sure**).

## 2. Plafond de dépense (même chapitre)

```text
Mets mon plafond mensuel de dépense à 20 dollars.
```

Vérifie dans **Settings → Usage**, ligne **Monthly limit** (avec un modèle payé par clé API). Avec une connexion ChatGPT, le plafond ne compte pas la consommation du forfait : note-le dans ton livrable.

## 3. Règles (chapitre « Les demandes d'accord, et leurs limites »)

```text
Voici mes règles :
- Demande-moi toujours avant d'envoyer un message ou un e-mail à quelqu'un d'autre que moi.
- Demande-moi toujours avant de changer mon plafond de dépense.
- Tu peux préparer des brouillons sans me demander, mais tu ne les envoies jamais seul.
```

Puis : `Montre mes règles.` La liste doit reprendre tes trois règles, sans rien ajouter.

## 4. Une règle qui force la question (exercice 8)

Après la règle 3, envoie depuis Telegram :

```text
Passe mon plafond mensuel à 25 dollars.
```

Nod doit te poser la question avec deux boutons. Réponds avec le bouton, puis retrouve la ligne dans **Settings → Usage → Spending history**.

## 5. Un bot pour un métier (chapitre « Plusieurs Nods »)

```text
Crée-moi un bot appelé [NOM DU BOT], chargé de suivre les commandes spéciales de [CLIENT]. Il me fait un point chaque vendredi à 17 h.
```

Vérifie : un chat au nom du bot dans la barre latérale, son planning dans **Scheduled**, et son modèle dans ses réglages.

## 6. Ce que tu ne colles jamais

- un mot de passe, un code reçu par SMS ou par e-mail, une clé API ;
- le jeton `NOD_AUTH_TOKEN` ou la clé `NOD_VAULT_KEY` ;
- une instruction permanente vague, du type « réponds à tous les e-mails de mes clients ». Une instruction permanente nomme l'action et la cible.
