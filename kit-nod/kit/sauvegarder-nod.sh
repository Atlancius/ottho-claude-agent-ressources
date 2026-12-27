#!/bin/sh
# Sauvegarde datée de Nod v0.11.4 avec le script officiel backup.sh.
# À poser dans nod/deployment/self-host/, à côté de backup.sh, puis :
#   sh sauvegarder-nod.sh
#
# Le script officiel arrête le serveur, le navigateur et l'espace de travail pendant la copie,
# puis relance ce qui tournait. Il refuse un dossier de destination qui existe déjà.
# La sauvegarde contient le .env : jeton d'accès, clé du Vault, mot de passe de la base.
# Copie-la hors du VPS et chiffre-la.
# Testé sur VPS le 21/12/2026 avec Nod v0.11.1 : 29 secondes, huit éléments, services relancés.
# backup.sh est identique dans v0.11.4 (fichiers comparés le 27/12/2026).
# backup.sh lit l'entrée standard (docker compose exec -T) : on la lui ferme avec </dev/null,
# sinon il avalerait la suite d'un script qui l'appellerait par un heredoc.

set -eu
cd "$(dirname "$0")"
umask 077
racine="${NOD_SAUVEGARDES:-$HOME/sauvegardes/nod}"
mkdir -p "$racine"
dest="$racine/nod-$(date +%Y-%m-%d-%H%M)"
sh backup.sh "$dest" </dev/null
echo
echo "Contenu de la sauvegarde (le .env caché compris : il porte tes secrets) :"
ls -la "$dest"
echo
echo "Marqueur de fin (attendu : nod-self-host-backup-v1) : $(cat "$dest/complete")"
echo "Version enregistrée (source-commit) : $(cat "$dest/source-commit")"
echo
echo "Depuis ton ordinateur, copie-la hors du VPS, par exemple :"
echo "  scp -r UTILISATEUR@IP_DU_VPS:$dest ."
