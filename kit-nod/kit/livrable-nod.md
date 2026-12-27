# Livrable du module « Nod » : ton assistant personnel sur ton VPS

Une section par critère : la commande lancée et sa sortie copiée telle quelle, ou la capture recadrée demandée.
Remplace toute valeur secrète par `[masqué]` : jeton, clé, mot de passe, numéro de téléphone, identifiant Telegram.

## Critère 1 : Nod répond en HTTPS et exige le jeton (obligatoire)

```text
curl -sS -o /dev/null -w '%{http_code}\n' https://nod.__________/api/health   → ______ (attendu : 401)
sh verifier-nod.sh nod.__________ --avec-jeton (sur le VPS)                  → ______ (attendu : {"ok":true})
```

## Critère 2 : rien d'autre n'est exposé (obligatoire)

```text
curl -m 5 http://nod.__________:4310/   → ______ (attendu : échec)
ss -tln | grep 4310 (sur le VPS)         → ______ (attendu : 127.0.0.1:4310 seulement)
```

## Critère 3 : un modèle branché, la version notée

- Fournisseur et modèle choisis : ______
- Mode de paiement (forfait ChatGPT, clé API, serveur compatible OpenAI) : ______
- Version de Nod : `git -C ~/nod describe --tags` → ______

## Critère 4 : Telegram relié, une demande d'accord tranchée au bouton

- Capture recadrée de la question à deux boutons, sans numéro ni nom de compte.
- Ligne correspondante dans **Settings → Usage → Spending history** (copie le texte).

## Critère 5 : mémoire lue et corrigée

- Export Markdown de **Settings → Memory**, bouton **Download** à côté de **Export memory** (extrait, sans donnée personnelle sensible).
- Une note corrigée (avant, après) et une note confirmée.

## Critère 6 : plafond et règles posés

- Rubriques **This month** et **Limits** de **Settings → Usage**, avec le plafond, ou la mention « forfait ChatGPT ».
- Réponse de Nod à « Montre mes règles. »

## Critère 7 : sauvegarde complète copiée hors du VPS (obligatoire)

```text
cat complete         → ______ (attendu : nod-self-host-backup-v1)
cat source-commit    → ______
ls (sur ton ordinateur, dans la copie) → ______
```

## Critère 8 : ce qui sort du VPS, réglé

```text
grep -E '^(NOD_ANALYTICS_ENABLED|NOD_FEEDBACK_ENABLED|NOD_ONBOARDING_EMAIL_URL)=' .env → ______
```

- État de **Share usage data** et **Share conversation traces** dans **Settings → Privacy & data** : ______

## Ce qui m'a résisté

______
