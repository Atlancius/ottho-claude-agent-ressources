---
name: installer-kit
description: Installe dans le dossier de travail le kit d'une leçon de la formation Claude Agent d'Ottho Academy (coffre Obsidian kit-vault du jour 3, kits des jours 4, 5 et 6, cas d'usage Hermes, orchestration). Utiliser quand l'élève demande « installe le kit du jour 5 », « le kit de sécurité », « les gabarits de skills », « le kit-vault », ou cite un fichier kit/... de la formation qu'il n'a pas encore.
---

# Installer un kit de la formation Claude Agent

Les kits sont dans le dossier `kits/` à la racine du plugin, c'est-à-dire `../../kits/` à partir du dossier de base de ce skill. Tu copies le kit demandé dans le dossier de travail de l'élève. Tu ne modifies aucun fichier du kit et tu n'écrases jamais un fichier existant.

## 1. Trouver le kit

| L'élève parle de | Dossier source (`kits/`) | Destination (dossier de travail) | Contenu |
|---|---|---|---|
| jour 3, coffre Obsidian, `kit-vault` | `kits/j3/kit-vault/` | `kit-vault/` | accueil, conventions, première note, 4 modèles de notes |
| jour 4, VPS, administration accompagnée | `kits/j4/kit/` | `kit/` | `README.md`, `CLAUDE.md`, `AGENTS.md`, `prompts-administration.md` |
| jour 5, Hermes en service, gabarits, fiche agent | `kits/j5/kit/` | `kit/` | fiche agent personnelle, gabarits de note et de skills, mode d'emploi |
| jour 6, sécurité, posture, incident, restauration | `kits/j6/kit/` | `kit/` | `fiche-posture.md`, `fiche-incident.md`, `plan-restauration.md` |
| cas d'usage Hermes, mandat, journal, cas fictifs | `kits/cas-usage/kit/` | `kit/` | `mandat.md`, `journal.csv`, `cas-fictifs.csv`, `README.md` |
| orchestration, délégation, charte, grille de décision | `kits/orchestration/kit/` | `kit/` | brief de délégation, charte d'organisation, grille de décision, journal |

Si l'élève cite un fichier (par exemple `kit/fiche-posture.md`), cherche-le dans `kits/` et prends le kit qui le contient. Si la demande est ambiguë, affiche ce tableau et demande quel kit installer.

## 2. Choisir le dossier de travail

Le dossier de travail est le dossier où tu as été lancé. Si c'est le dossier personnel de l'élève ou la racine d'un disque, propose plutôt un dossier dédié (par exemple `formation-claude-agent/`) et attends sa réponse avant de copier.

## 3. Copier sans écraser

1. Liste les fichiers du kit, puis ceux qui existent déjà à destination.
2. Fichier absent : copie-le. Fichier identique : passe. Fichier du même nom mais différent (par exemple le `README.md` du jour 4 et celui du cas d'usage, tous deux dans `kit/`) : n'écrase rien, installe ce kit en entier dans `kit-<dossier source>/` (par exemple `kit-cas-usage/`) et dis-le à l'élève.
3. Copie avec tes outils de fichiers, en gardant les noms et l'arborescence, ou avec la commande du terminal que tu utilises. Remplace `<source>` par le chemin absolu du dossier source, et `kit` par la destination. Aucune des deux ne remplace un fichier déjà présent.

   macOS, Linux ou Git Bash (selon la version de `cp`, code de sortie 1 quand un fichier déjà présent est laissé en place) :

   ```bash
   mkdir -p "kit"
   cp -Rn "<source>/." "kit/"
   ```

   Windows, dans PowerShell ou l'invite de commandes (code de sortie 1 = fichiers copiés, 8 ou plus = erreur) :

   ```powershell
   robocopy "<source>" "kit" /E /XC /XN /XO
   ```

4. Relis la liste des fichiers à destination : tous ceux du kit doivent y être, fichiers cachés compris.

## 4. Rendre compte

- Liste les fichiers installés avec leur chemin.
- S'il y a un `README.md` ou un `LIRE_LES_GABARITS.md`, résume-le en trois lignes.
- Rappelle les règles du kit : les gabarits se remplissent avec des informations réellement observées, jamais avec une clé, un mot de passe ou un jeton.
- Kit du jour 4 : `CLAUDE.md` (Claude Code) ou `AGENTS.md` (Codex) se place ensuite dans le dossier de travail **sur le VPS** (proposé : `~/pilotage-vps`). Ne l'envoie sur le serveur que si l'élève le demande, et sans écraser un fichier qu'il n'a pas lu.

## Version

Kits vérifiés le 21/12/2026 pour Hermes v1.0.8 (et Paperclip v2026.1214.0 pour les fichiers qui en parlent). Chaque fichier Markdown des kits porte cette ligne ; les deux CSV ne la portent pas, pour rester lisibles dans un tableur.
