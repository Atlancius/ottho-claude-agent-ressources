---
name: creer-interface
description: "Crée le projet d'interface web de l'élève à partir du starter « Le comptoir » du module « Créer son interface custom » (formation Claude Agent d'Ottho Academy) : copie dans un nouveau dossier, bun install, vérification, démarrage avec le faux Hermes, puis branchement sur le vrai Hermes ou déploiement derrière Traefik. Utiliser quand l'élève demande « crée mon interface à partir du starter », « installe le starter », ou veut lancer, vérifier ou déployer le starter."
---

# Créer son interface à partir du starter

Le starter est dans le dossier `starter/` à la racine du plugin, c'est-à-dire `../../starter/` à partir du dossier de base de ce skill. Son `README.md` et son `CLAUDE.md` sont la référence : lis-les avant de toucher au code.

## 1. Créer le projet

1. Demande le nom du dossier (par défaut `mon-interface`), créé dans le dossier de travail. S'il existe déjà et n'est pas vide, arrête-toi et demande un autre nom : tu n'écrases rien.
2. Copie tout le contenu de `starter/` dans ce dossier, fichiers cachés compris (`.env.example`, `.gitignore`, `.dockerignore`), en une seule commande que l'élève approuve : `cp -R "<chemin du starter>/." mon-interface/` sous macOS, Linux ou Git Bash ; `Copy-Item -Path "<chemin du starter>\*" -Destination mon-interface -Recurse -Force` sous Windows PowerShell. Ne recopie pas les fichiers un par un : `docs/exemple-faux-hermes.jpg` est une image.
3. Si `git` est installé, propose `git init` puis un premier commit : `.gitignore` exclut déjà `.env`, `node_modules/` et `dist/`.

## 2. Installer et vérifier

Il faut [Bun](https://bun.sh) 1.4.5 ou plus récent (`bun --version`). S'il manque, donne à l'élève la commande d'installation officielle de son système et laisse-le la lancer.

```bash
bun install
bun run verifie
```

`verifie` enchaîne ESLint, TypeScript, les tests, le build et la recherche de la clé dans `dist/`. Attendu : tous les tests passent (103 dans la version livrée) et code de sortie 0. En cas d'échec, montre l'erreur exacte et corrige la cause avant d'aller plus loin.

## 3. Voir l'interface sans Hermes

```bash
bun run dev:faux
```

Puis ouvrir http://localhost:5173. Phrases d'essai du faux Hermes : « Prépare les commandes de Noël », « Quelle heure est-il ? », « Exercice long » (puis STOP), « Supprime les bons de livraison de test » (carte de validation).

## 4. Brancher le vrai Hermes, puis déployer

Suis les sections « Démarrer en local avec ton vrai Hermes » et « Déployer sur ton VPS » du `README.md` du starter, dans l'ordre. Règles :

- l'élève copie `.env.example` en `.env` et tape lui-même `HERMES_API_KEY` et la ligne `TRAEFIK_BASIC_AUTH` : tu ne demandes, n'affiches et ne recopies jamais ces valeurs ;
- Hermes reste sans port publié : l'interface le joint par le réseau Docker interne ;
- chaque commande sur le VPS est annoncée et attend l'accord de l'élève ;
- le livrable se contrôle avec `bun run controle-livrable` (8 critères, décrits dans le README).

## Version

Starter vérifié le 21/12/2026 : 103 tests sous Windows et Linux, déployé derrière Traefik contre Hermes v1.0.8. Versions figées dans `package.json` : n'en change une qu'avec une raison écrite.
