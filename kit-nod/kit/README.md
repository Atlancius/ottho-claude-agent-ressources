# Kit du module « Nod, l'agent personnel de n8n »

Version visée : **Nod v0.11.1** (tag `nod-v0.11.1`, publié le 17/12/2026), installé depuis les sources officielles `n8n-io/nod`, dossier `deployment/self-host/`. Licence de Nod : Apache 2.0. Statut annoncé par n8n : research preview.

Le module couvre deux voies : l'application de bureau (rien à copier, voir `bureau.md`) et le serveur sur le VPS. Rien dans ce kit ne remplace un fichier officiel. Il ajoute ce qu'il faut pour le VPS du cours : Traefik à la place de Caddy, des vérifications, une sauvegarde datée, des textes de départ.

| Fichier | Où il va | Rôle |
|---|---|---|
| `compose.override.yaml` | `~/nod/deployment/self-host/` | Ajoute au service `server` le réseau de Traefik et les labels de routage. Aucun port publié. |
| `.env.example` | modèle à lire, ne remplace pas le `.env` | Lignes à ajouter au `.env` créé par `setup.sh` : domaine, réseau Traefik, télémétrie. Aucune valeur secrète. |
| `verifier-nod.sh` | ton ordinateur, puis le VPS | 401 sans jeton, port 4310 fermé, 200 avec le jeton passé sans affichage ; OK ou ÉCHEC par contrôle, code 1 au moindre échec. |
| `sauvegarder-nod.sh` | `~/nod/deployment/self-host/` | Sauvegarde datée avec le `backup.sh` officiel, puis liste et marqueur de fin. |
| `premiers-reglages.md` | à coller dans le chat de Nod | Mémoire, plafond, règles, bot « Fournil » pour le fil rouge Boulangerie Durand. |
| `livrable-nod.md` | ton dossier de rendu | Gabarit du livrable en 8 critères. |
| `bureau.md` | à lire | Voie bureau : conditions, fichiers de la version, réglages à relever, liaison au serveur. |

## Ordre d'utilisation

0. Leçons « Bureau ou serveur : choisir ta voie » et « L'application de bureau pour démarrer vite » : `bureau.md`.
1. Leçon « Préparer le sous-domaine et le réseau de Traefik » : remplir `NOD_DOMAIN` et `NOD_TRAEFIK_NETWORK`.
2. Leçon « Récupérer Nod au bon tag et générer le .env » : `setup.sh`, puis ajout des lignes du `.env.example` et copie de `compose.override.yaml`.
3. Leçon « Construire, démarrer et vérifier » : `docker compose up -d --build --wait`, puis `verifier-nod.sh`.
4. Chapitres suivants : `premiers-reglages.md`, puis `sauvegarder-nod.sh`.

## Installer ce kit

Ce kit est livré par le plugin `kit-nod` de la Marketplace Ottho Academy. Dans ton dossier de travail, demande à ton agent « Installe le kit Nod » : il copie ces fichiers dans `kit-nod/` sans rien écraser.

## État de vérification (21/12/2026)

- Fichiers contrôlés : YAML et shell valides, aucun secret.
- Sur un VPS de test : `verifier-nod.sh` et `sauvegarder-nod.sh` ont tourné contre un vrai Nod v0.11.1 derrière Traefik ; `compose.override.yaml` a été validé par `docker compose config` (Compose valide, règle `Host`, message clair si `NOD_DOMAIN` manque).
- Corrections reprises de ces essais : `ls -la` pour montrer le `.env` sauvegardé, entrée standard fermée pour `backup.sh`, limite mémoire de PostgreSQL, conseil d'attendre 10 secondes si Traefik répond 404 juste après un démarrage, et `verifier-nod.sh` qui dit OK ou ÉCHEC pour chaque contrôle et sort en code 1 au moindre échec.
