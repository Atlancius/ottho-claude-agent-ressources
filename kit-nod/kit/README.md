# Kit du module « Nod, l'agent personnel de n8n »

Version visée : **Nod v0.11.4** (tag `nod-v0.11.4`, publié le 24/12/2026), installé depuis les sources officielles `n8n-io/nod`, dossier `deployment/self-host/`. Licence de Nod : Apache 2.0. Statut annoncé par n8n : research preview.

Le module couvre deux voies : l'application de bureau (rien à copier, voir `bureau.md`) et le serveur sur le VPS. Rien dans ce kit ne remplace un fichier officiel. Il ajoute ce qu'il faut pour le VPS du cours : Traefik à la place de Caddy, des vérifications, une sauvegarde datée, des textes de départ.

| Fichier | Où il va | Rôle |
|---|---|---|
| `compose.override.yaml` | `~/nod/deployment/self-host/` | Ajoute au service `server` le réseau de Traefik et les labels de routage. Aucun port publié. |
| `.env.example` | modèle à lire, ne remplace pas le `.env` | Lignes à ajouter au `.env` créé par `setup.sh` : domaine, réseau Traefik, télémétrie. Aucune valeur secrète. |
| `verifier-nod.sh` | ton ordinateur, puis le VPS | 401 sans jeton, port 4310 fermé, 200 avec le jeton passé sans affichage ; OK ou ÉCHEC par contrôle, code 1 au moindre échec. Un contrôle impossible à faire compte comme un échec. |
| `sauvegarder-nod.sh` | `~/nod/deployment/self-host/` | Sauvegarde datée avec le `backup.sh` officiel, puis liste et marqueur de fin. |
| `premiers-reglages.md` | à coller dans le chat de Nod | Mémoire, plafond, règles et bot de suivi, avec des champs `[CLIENT]` à remplir. |
| `livrable-nod.md` | ton dossier de rendu | Gabarit du livrable en 8 critères. |
| `bureau.md` | à lire | Voie bureau : conditions, fichiers de la version, réglages à relever, liaison au serveur. |

## Ordre d'utilisation

0. Leçons « Bureau ou serveur : choisir ta voie » et « L'application de bureau pour démarrer vite » : `bureau.md`.
1. Leçon « Préparer le sous-domaine et le réseau de Traefik » : remplir `NOD_DOMAIN` et `NOD_TRAEFIK_NETWORK`.
2. Leçon « Récupérer Nod au bon tag et générer le .env » : `setup.sh`, puis ajout des lignes du `.env.example` et copie de `compose.override.yaml`.
3. Leçon « Construire, démarrer et vérifier » : `docker compose up -d --build --wait`, puis `verifier-nod.sh`.
4. Chapitres suivants : `premiers-reglages.md`, puis `sauvegarder-nod.sh`.

## Passer de v0.11.1 à v0.11.4

Fais-le si tu as installé Nod avec la première version de ce kit : v0.11.4 embarque une version de Baileys (la bibliothèque WhatsApp) qui corrige six failles publiées, dont trois de gravité haute. Le `compose.yaml` officiel, `backup.sh` et le contrôle d'accès n'ont pas changé : garde ton `.env` et ton `compose.override.yaml`.

Sur le VPS, dans `~/nod/deployment/self-host/`, une commande à la fois :

```bash
sh sauvegarder-nod.sh
docker compose stop
git fetch --depth 1 origin tag nod-v0.11.4
git checkout nod-v0.11.4
docker compose up -d --build --wait
sh verifier-nod.sh nod.tondomaine.fr --avec-jeton
```

Les données migrent au premier démarrage. Pour revenir en arrière, ne relance pas l'ancienne version sur la base déjà migrée : restaure la sauvegarde d'avant dans une installation neuve, comme l'explique la documentation officielle de Nod.

## Installer ce kit

Ce kit est livré par le plugin `kit-nod` de la Marketplace Ottho Academy. Dans ton dossier de travail, demande à ton agent « Installe le kit Nod » : il copie ces fichiers dans `kit-nod/` sans rien écraser.

## État de vérification (27/12/2026)

- Fichiers contrôlés : YAML et shell valides, aucun secret ; `verifier-nod.sh` testé avec des réponses simulées (port ouvert, refusé, muet, nom introuvable, jeton refusé).
- Sur un VPS de test, les 21 et 22/12/2026 : `verifier-nod.sh` et `sauvegarder-nod.sh` ont tourné contre un vrai Nod **v0.11.1** derrière Traefik ; `compose.override.yaml` a été validé par `docker compose config` (Compose valide, règle `Host`, message clair si `NOD_DOMAIN` manque).
- Pour **v0.11.4** : les fichiers de `deployment/self-host/` ont été comparés entre les deux tags. Seuls changent le `Caddyfile` (profil `https`, que ce kit n'utilise pas) et une ligne du `Dockerfile`. Le passage de v0.11.1 à v0.11.4 n'a pas été rejoué sur un VPS : fais la sauvegarde avant.
- Corrections reprises de ces essais : `ls -la` pour montrer le `.env` sauvegardé, entrée standard fermée pour `backup.sh`, limite mémoire de PostgreSQL, conseil d'attendre 10 secondes si Traefik répond 404 juste après un démarrage, et `verifier-nod.sh` qui dit OK ou ÉCHEC pour chaque contrôle et sort en code 1 au moindre échec.
