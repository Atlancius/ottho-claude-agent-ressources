---
name: creer-interface
description: "Crée le projet d'interface web de l'élève à partir du starter « Le comptoir » du module « Créer son interface custom » (formation Claude Agent d'Ottho Academy) : copie dans un nouveau dossier, bun install, vérification, démarrage avec le faux Hermes, puis branchement sur le vrai Hermes ou déploiement derrière Traefik. Utiliser quand l'élève demande « crée mon interface à partir du starter », « installe le starter », ou veut lancer, vérifier ou déployer le starter."
---

# Créer son interface à partir du starter

Le starter est dans le dossier `starter/` à la racine du plugin, c'est-à-dire `../../starter/` à partir du dossier de base de ce skill. Son `README.md` et son `CLAUDE.md` sont la référence : lis-les avant de toucher au code.

## 1. Créer le projet

1. Vérifie [Bun](https://bun.sh) : `bun --version` doit répondre 1.4.5 ou plus récent. S'il manque, donne à l'élève la commande d'installation officielle de son système et laisse-le la lancer.
2. Demande le nom du dossier (par défaut `mon-interface`), créé dans le dossier de travail.
3. Copie le starter avec le script du plugin, une seule commande que l'élève approuve, la même sous Windows, macOS et Linux. `<plugin>` est le chemin absolu de `../../` à partir du dossier de base de ce skill :

   ```bash
   bun "<plugin>/scripts/creer-projet.mjs" "mon-interface"
   ```

   Le script copie tout, fichiers cachés compris. Si le dossier existe déjà et n'est pas vide, il s'arrête sans rien copier : demande un autre nom, ne vide jamais le dossier de l'élève.
4. Si `git` est installé, propose `git init` puis un premier commit : `.gitignore` exclut déjà `.env`, `node_modules/` et `dist/`.
5. Demande le nom à afficher dans l'interface et celui de l'entreprise, et mets-les dans `src/client/marque.ts`.

## 2. Installer et vérifier

Dans le dossier du projet, une commande à la fois :

```bash
bun install
bun run verifie
```

`verifie` enchaîne ESLint, TypeScript, les tests, le build et la recherche de la clé dans `dist/`. Attendu : aucun test en échec et code de sortie 0. En cas d'échec, montre l'erreur exacte et corrige la cause avant d'aller plus loin.

## 3. Voir l'interface sans Hermes

```bash
bun run dev:faux
```

Puis ouvrir http://localhost:5173. Phrases d'essai du faux Hermes : « Prépare les commandes de Noël », « Quelle heure est-il ? », « Exercice long » (puis STOP), « Supprime les bons de livraison de test » (carte de validation).

## 4. Brancher le vrai Hermes, puis déployer

Suis les sections « Démarrer en local avec ton vrai Hermes » et « Déployer sur ton VPS » du `README.md` du starter, dans l'ordre. Règles :

- l'élève copie `.env.example` en `.env` et tape lui-même `HERMES_API_KEY` et la ligne `TRAEFIK_BASIC_AUTH`, et les lignes `CONTROLE_...` sur son ordinateur : tu ne demandes, n'affiches et ne recopies jamais ces valeurs ;
- Hermes reste sans port publié : l'interface le joint par le réseau Docker interne ;
- chaque commande sur le VPS est annoncée et attend l'accord de l'élève ;
- le livrable se contrôle avec `bun run controle-livrable` (8 critères, décrits dans le README).

## Version

Starter 1.1.0 vérifié le 27/12/2026 : suite complète verte sous Windows et Linux, contre le faux Hermes. La version 1.0.0 a été déployée derrière Traefik contre Hermes v1.0.8 le 21/12/2026. Versions figées dans `package.json` : n'en change une qu'avec une raison écrite.
