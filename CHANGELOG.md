# Changelog

## 27/12/2026

### starter-interface-custom 1.1.0

Sécurité :

- Sur ton ordinateur, l'interface n'écoute plus que sur `127.0.0.1`. Avant, elle répondait à tout le réseau local, sans mot de passe. Dans le conteneur, elle écoute sur `0.0.0.0`, derrière Traefik (variable `ADRESSE_ECOUTE`, posée par le `Dockerfile`).
- En local, une requête dont l'en-tête `Host` n'est ni `localhost`, ni `127.0.0.1`, ni `[::1]` est refusée (403) : une page web piégée ne peut plus viser l'interface par un faux nom de domaine.
- Derrière Traefik, la limite de débit passe avant le mot de passe : les essais de mots de passe sont freinés.
- Le masquage reconnaît davantage de secrets : clés privées, mots de passe dans une adresse, jetons GitHub, GitLab, Hugging Face, Slack, Google, AWS et Telegram, JWT, en-têtes `Authorization`, phrases comme « mot de passe : ... ».
- `controle-livrable.ts` ne valide plus un port « fermé » quand le contrôle est impossible (nom introuvable, réseau coupé). `CONTROLE_IP_VPS` permet de viser le VPS lui-même derrière un intermédiaire comme Cloudflare.

Usage :

- Le starter se copie avec `scripts/creer-projet.mjs`, la même commande sous Windows, macOS et Linux. Le script refuse un dossier qui n'est pas vide.
- Le nom affiché et celui de l'entreprise se règlent dans `src/client/marque.ts`. Les textes liés à un client d'exemple ont disparu.
- `controle-livrable.ts` lit ses réglages dans `.env` : plus de variable à taper devant la commande, ce que PowerShell n'accepte pas.
- Dépendances mises à jour (Hono 5.0.6, Vite 8.4.6), `bun audit` sans alerte. Code mort retiré, image d'exemple refaite.

### kit-nod 1.1.0

- Le kit vise Nod v0.11.4 (24/12/2026), qui corrige des failles, dont six dans la bibliothèque WhatsApp Baileys. Le `README.md` du kit explique comment passer de v0.11.1 à v0.11.4.
- `verifier-nod.sh` ne dit plus « conforme » quand le contrôle du port 4310 est impossible. L'option `--ip` vise le VPS lui-même derrière un intermédiaire.
- Voie bureau : empreintes à comparer avant d'ouvrir l'application.
- Premiers réglages : noms de menus de v0.11.4, champs `[CLIENT]` à remplir à la place d'un client d'exemple.
- Commandes de copie exactes pour Windows, macOS et Linux.

### kits-formation-agent 1.1.0

- Hébergeur, réseau Docker, conteneur et profil Hermes sont des champs à remplir. Hostinger, l'hébergeur du cours, reste cité en exemple.
- Commandes de copie exactes pour Windows, macOS et Linux, qui n'écrasent rien.

### llm-wiki 1.0.1

- Le plugin dit dans son `README.md`, sa description et `SKILL.md` que la ponctuation du texte d'origine a été retouchée. Aucun mot n'a changé.

### Dépôt

- Licence 1.1 : l'interface que tu bâtis à partir du starter t'appartient, le starter lui-même ne se republie pas. Le fichier est repris dans chaque plugin et dans le starter.
- Commandes d'installation du `README.md` : une par ligne, valables dans PowerShell 5.1.
- Tests du dépôt (`tests/`) et CI sous Ubuntu, Windows et macOS.

## 22/12/2026

- `kit-nod` 1.0.2 : fichier Traefik éprouvé tel quel sur un vrai nom de domaine.
- `llm-wiki` 1.0.0 : première version.

## 21/12/2026

- `kits-formation-agent`, `kit-nod` et `starter-interface-custom` : première version, puis corrections de textes (1.0.1, et 1.0.2 pour le starter).
