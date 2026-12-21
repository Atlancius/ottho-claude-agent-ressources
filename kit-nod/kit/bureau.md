# Voie bureau : installer l'application de Nod (v0.11.1)

Aucun fichier à copier : l'application se télécharge depuis la page officielle des versions, https://github.com/n8n-io/nod/releases. Ne passe pas par une commande qui télécharge et exécute un script d'un seul coup (règle du Jour 6) : télécharge, vérifie, puis exécute.

## Avant d'installer

| Système | Conditions (documentation de Nod, v0.11.1) |
|---|---|
| Mac | macOS 14 ou plus, puce Apple ou Intel ; environ 1,8 Go à télécharger pour l'assistant local |
| Windows | Windows 11, processeur Intel ou AMD x64 ; pour l'assistant local : WSL 2, virtualisation matérielle, 20 Go libres. Windows sur Arm non pris en charge. |
| Linux | Préversion Flatpak x64, coffre de secrets (GNOME Keyring ou KWallet), KVM pour l'assistant local ; vérifier `nod-linux-x64.flatpak` avec `SHA256SUMS-linux-x64` |

## Fichiers de la version

| Système | Fichier sur la page de la version |
|---|---|
| Mac, puce Apple | `nod-arm64.dmg` |
| Mac, Intel | `nod-x64.dmg` |
| Windows | `nod-Setup-x64.exe` |
| Linux | `nod-linux-x64.flatpak` et `SHA256SUMS-linux-x64` |

## Après l'installation

1. Écran d'accueil : **Get started** (assistant local) ou **Connect to a server** (adresse `https://nod.tondomaine.fr` et jeton).
2. **Settings → General**, rubrique **Desktop app** : relève **Open at login** et **Keep this computer awake when plugged in**.
3. Pour relier plus tard une application déjà en assistant local à ton serveur : **Replay onboarding… → Change server**. Pour revenir à l'assistant local : **Replay onboarding… → Change server → Use this computer**.
4. Pour arrêter Nod : **Turn Off Nod** (fermer la fenêtre ne l'arrête pas).
5. Pour effacer les données locales : **Settings → Privacy & data → Remove all data**.

Vu pendant notre test du 21/12/2026 sur un poste Windows : application v0.11.1 (éditeur n8n GmbH), réglages **Open at login** et **Keep this computer awake when plugged in** actifs, nom d'un Nod limité à 24 caractères.
