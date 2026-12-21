# Règles du projet pour Claude Code

Interface web maison qui pilote un agent Hermes via son API serveur. Navigateur : Vite, React, TypeScript (`src/client`). Serveur : Hono sur Bun (`src/server`). Code commun : `src/shared`.

## Sécurité, non négociable

- La clé Hermes (`HERMES_API_KEY`) reste côté serveur. Jamais dans `src/client`, jamais dans `src/shared`, jamais dans un log, jamais dans un message d'erreur.
- Le navigateur n'appelle que `/api/...`. Jamais l'adresse de Hermes.
- Le serveur n'a pas de proxy générique : chaque route Hermes appelée est une méthode de `ClientHermes` (`src/server/hermes.ts`). Ajouter une route = l'ajouter à la liste blanche, avec un test.
- Tout texte venu de l'agent s'affiche comme du texte. Jamais `dangerouslySetInnerHTML`, `innerHTML`, `insertAdjacentHTML`, jamais d'iframe vers une URL choisie par l'agent.
- Les validations proposées à l'utilisateur : `once` et `deny` seulement. Jamais `session` ni `always`.
- Toute entrée externe passe par un schéma Zod (`src/shared/evenements.ts`).
- Sans clé valide, le serveur ne démarre pas. Ne jamais ajouter de mode « sans clé ».
- Pas de terminal web, pas de WebSocket ouvert sans authentification.

## Méthode

- Avant de coder contre une route Hermes, lis sa doc officielle (`user-guide/features/api-server` du dépôt NousResearch/hermes-agent) et ajoute-la au faux Hermes (`tests/faux-hermes.ts`).
- Chaque changement passe `bun run verifie` (lint, typecheck, tests, build, recherche de la clé dans `dist/`).
- Versions figées dans `package.json` : n'en change une qu'avec une raison écrite.
- Textes de l'interface en français, tutoiement.

## Organisation du navigateur

- `src/client/etat.ts` : tout l'état et la seule fonction qui le change (`reduire`), pure et testée.
- `src/client/useCockpit.ts` : réseau, santé de Hermes, STOP (et Échap), validations, reprise après rechargement.
- `src/client/Cockpit.tsx` : la mise en page (grand écran, écran moyen, téléphone) ; `src/client/composants/` : les briques (ticket, panneau du run, carte de validation, fil, saisie, demandes).
- `src/client/styles.css` : jetons en tête de fichier (couleurs, six tailles de texte). Un seul élément sombre (le run), une seule carte pleine (la validation).
- Chaque écran a un test de rendu dans `tests/ecrans.test.tsx`.
