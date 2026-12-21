---
name: installer-kit-nod
description: Installe le kit du module Nod de la formation Claude Agent d'Ottho Academy (Nod v0.11.1 derrière Traefik sur le VPS, verifier-nod.sh, sauvegarder-nod.sh, premiers réglages, livrable, voie bureau) dans le dossier de travail, puis guide son usage. Utiliser quand l'élève demande « installe le kit Nod », veut vérifier ou sauvegarder son Nod, ou cite compose.override.yaml, verifier-nod.sh ou sauvegarder-nod.sh.
---

# Installer le kit Nod

Le kit est dans le dossier `kit/` à la racine du plugin, c'est-à-dire `../../kit/` à partir du dossier de base de ce skill. Lis d'abord son `README.md` : il dit où va chaque fichier.

## 1. Copier le kit sur l'ordinateur

1. Le dossier de travail est le dossier où tu as été lancé. Si c'est le dossier personnel ou la racine d'un disque, propose un dossier dédié et attends la réponse.
2. Copie le contenu de ce dossier `kit/` dans `kit-nod/` du dossier de travail, sans écraser un fichier existant : un fichier du même nom et différent reste en place, et tu le signales.
3. Liste les fichiers installés et résume le tableau du `README.md` du kit.

## 2. Les fichiers du VPS (seulement si l'élève le demande)

`compose.override.yaml` et `sauvegarder-nod.sh` vont sur le VPS dans `~/nod/deployment/self-host/`, à côté du `compose.yaml` officiel de Nod. Avant tout envoi :

- l'élève a déjà récupéré Nod au tag `nod-v0.11.1` et lancé `sh setup.sh` (qui crée le `.env` et ses secrets sans les afficher) ;
- annonce la commande exacte (par exemple `scp kit-nod/compose.override.yaml kit-nod/sauvegarder-nod.sh <compte>@<vps>:~/nod/deployment/self-host/`) et attends son accord ;
- n'écrase pas un fichier déjà présent sur le serveur sans l'avoir montré à l'élève.

Le `.env.example` du kit ne remplace **jamais** le `.env` : il liste les lignes à ajouter ou modifier (`NOD_PUBLIC_URL`, `NOD_DOMAIN`, `NOD_TRAEFIK_NETWORK`, `TRAEFIK_ENTRYPOINT`, `TRAEFIK_CERTRESOLVER`, télémétrie). L'élève les édite lui-même. Tu n'affiches, ne lis à voix haute et ne copies jamais `NOD_AUTH_TOKEN`, `NOD_VAULT_KEY` ni `NOD_POSTGRES_PASSWORD`.

## 3. Vérifier

- Depuis l'ordinateur : `sh kit-nod/verifier-nod.sh nod.tondomaine.fr` (sous Windows, dans Git Bash ou WSL).
- Sur le VPS, dans `~/nod/deployment/self-host/` : `sh verifier-nod.sh nod.tondomaine.fr --avec-jeton` (le jeton passe par l'entrée standard, jamais à l'écran).
- Chaque contrôle affiche OK ou ÉCHEC ; le script sort en code 1 au moindre échec. Juste après un démarrage, un 404 peut durer quelques secondes : attends 10 secondes et relance.

## 4. Sauvegarder

Sur le VPS : `sh sauvegarder-nod.sh`. Il appelle le `backup.sh` officiel (Nod s'arrête le temps de la copie), écrit une sauvegarde datée dans `~/sauvegardes/nod/` et affiche son contenu. La sauvegarde contient le `.env` et donc les secrets : rappelle à l'élève de la copier hors du VPS et de la chiffrer.

## Version

Kit vérifié le 21/12/2026 pour Nod v0.11.1 (tag `nod-v0.11.1`). Si l'élève a une autre version de Nod, dis-le avant d'appliquer le kit.
