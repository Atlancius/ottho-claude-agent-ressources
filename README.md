# Ressources de la formation Claude Agent (Ottho Academy)

Quatre plugins pour **Claude Code** et **Codex** qui livrent les ressources de la formation Claude Agent d'Ottho Academy directement dans ton dossier de travail. Tu installes le plugin une fois, puis tu demandes à ton agent la ressource de la leçon : il la copie sans rien écraser et te dit quoi en faire.

| Plugin | Ce qu'il installe | Phrase à dire à ton agent |
|---|---|---|
| `kits-formation-agent` | les kits des leçons : coffre Obsidian `kit-vault` (jour 3), administration accompagnée du VPS (jour 4), gabarits de connaissances et de skills (jour 5), posture, incident et restauration (jour 6), cas d'usage Hermes, orchestration | « Installe le kit du jour 5 » |
| `kit-nod` | le kit du module Nod : Nod v0.11.4 derrière le Traefik de ton VPS, vérification, sauvegarde datée, premiers réglages, livrable, voie bureau | « Installe le kit Nod » |
| `starter-interface-custom` | le starter « Le comptoir » du module « Créer son interface custom » : un cockpit web pour piloter ton agent Hermes (Bun, Hono, React) | « Crée mon interface à partir du starter » |
| `llm-wiki` | le skill de Hermes Agent (Nous Research, MIT) pour construire et interroger une base de connaissance en markdown | « Crée un wiki sur mon sujet » |

## Installation

Dans ton terminal, sur ton ordinateur (ou sur ton VPS si tu y travailles). La première commande ajoute la marketplace, une seule fois. Lance ensuite celle du plugin dont ta leçon a besoin. Les commandes sont les mêmes sous Windows, macOS et Linux : colle-les une par une.

**Claude Code**

```bash
claude plugin marketplace add https://github.com/Atlancius/ottho-claude-agent-ressources.git
claude plugin install kits-formation-agent@ottho-claude-agent
claude plugin install kit-nod@ottho-claude-agent
claude plugin install starter-interface-custom@ottho-claude-agent
claude plugin install llm-wiki@ottho-claude-agent
```

Puis lance `claude` dans ton dossier de travail et dis la phrase du tableau, ou tape le skill : `/kits-formation-agent:installer-kit`, `/kit-nod:installer-kit-nod`, `/starter-interface-custom:creer-interface`, `/llm-wiki:llm-wiki`.

**Codex**

```bash
codex plugin marketplace add https://github.com/Atlancius/ottho-claude-agent-ressources.git
codex plugin add kits-formation-agent@ottho-claude-agent
codex plugin add kit-nod@ottho-claude-agent
codex plugin add starter-interface-custom@ottho-claude-agent
codex plugin add llm-wiki@ottho-claude-agent
```

Puis lance `codex` dans ton dossier de travail et dis la phrase du tableau. Pour le starter, il faut [Bun](https://bun.sh) 1.4.5 ou plus récent. `bun install` a besoin du réseau : si Codex le bloque, accepte quand il te le demande ou lance la commande toi-même.

## Mettre à jour

Relance ces commandes avec le nom de ton plugin, puis rouvre Claude Code ou Codex. Ce qui a changé est dans `CHANGELOG.md`.

**Claude Code**

```bash
claude plugin marketplace update ottho-claude-agent
claude plugin update kit-nod@ottho-claude-agent
```

**Codex**

```bash
codex plugin marketplace upgrade ottho-claude-agent
codex plugin add kit-nod@ottho-claude-agent
```

Une mise à jour change le plugin, jamais les fichiers déjà copiés dans ton dossier de travail. Pour les corriger, demande à ton agent de comparer ta copie à la nouvelle version.

## Ce que font les plugins, et ce qu'ils ne font jamais

- Les kits et le starter copient des fichiers dans ton dossier de travail, sans écraser un fichier existant : en cas de conflit de nom, le kit va dans un dossier à part et ton agent te le dit.
- `llm-wiki` ne copie rien à l'installation : ton agent crée le wiki quand tu le demandes, dans le dossier de `WIKI_PATH`, sinon dans `~/wiki`.
- Ils n'envoient rien sur ton VPS sans que tu le demandes, et chaque commande sur le serveur est annoncée avant d'être lancée.
- Aucun secret dans la conversation : clés, jetons et mots de passe se tapent par toi, dans ton terminal ou dans ton `.env`. Le dépôt ne contient aucun secret.

## Contenu du dépôt

| Dossier | Rôle |
|---|---|
| `kits-formation-agent/kits/` | les six kits, rangés par module (`j3/kit-vault`, `j4/kit`, `j5/kit`, `j6/kit`, `cas-usage/kit`, `orchestration/kit`) ; le skill est dans `kits-formation-agent/skills/installer-kit/` |
| `kit-nod/kit/` | le kit Nod et son `README.md` (où va chaque fichier) ; le skill est dans `kit-nod/skills/installer-kit-nod/` |
| `starter-interface-custom/starter/` | le starter complet, avec son `README.md`, son `CLAUDE.md` et ses tests ; le skill est dans `starter-interface-custom/skills/creer-interface/`, le script de copie dans `starter-interface-custom/scripts/` |
| `llm-wiki/skills/llm-wiki/` | le skill de Hermes Agent et sa référence `typed-graph.md`, sous licence MIT (`llm-wiki/LICENSE`) |
| `.claude-plugin/`, `.agents/plugins/`, `*/.claude-plugin/`, `*/.codex-plugin/` | manifestes pour Claude Code et Codex |
| `tests/`, `.github/workflows/ci.yml` | contrôles du dépôt : commandes de copie, script du kit Nod, cohérence des versions et des textes (`bun test ./tests/`) |

## État de vérification (27/12/2026)

- **Kits** : relus et corrigés pour Hermes v1.0.8 (20/12/2026) et Paperclip v2026.1214.0 ; les clés de configuration citées (`delegation.max_iterations`, `approvals.mode`, `approvals.unattended_mode`, `hermes -z`) contrôlées le 21/12/2026 sur une instance Hermes v1.0.8 réelle. Chaque fichier Markdown porte la ligne « Kit vérifié le 21/12/2026 ».
- **Kit Nod** : lancé les 21 et 22/12/2026 contre un vrai Nod v0.11.1 derrière Traefik sur un VPS de test. Pour v0.11.4, les fichiers officiels ont été comparés un par un à ceux de v0.11.1 ; cette version n'a pas été relancée sur un VPS.
- **Starter** : version 1.1.0 vérifiée par sa suite de tests sous Windows et Linux, contre le faux Hermes. Le déploiement derrière Traefik contre Hermes v1.0.8, contrôle du livrable compris, a été fait le 21/12/2026 avec la version 1.0.0.

La CI rejoue les tests sous Ubuntu, Windows et macOS à chaque changement.

## Licence

Tu peux utiliser ces ressources pour tes projets et ceux de tes clients. L'interface que tu bâtis à partir du starter est à toi ; le starter, les kits et les plugins ne se republient pas. Le texte qui fait foi est le fichier `LICENSE`, repris dans chaque plugin et dans le starter, sauf le dossier `llm-wiki/`, repris de Hermes Agent (Nous Research) et soumis à sa licence MIT (`llm-wiki/LICENSE`). Les logiciels tiers cités (Hermes Agent, Nod, Docker, Traefik, Bun, Obsidian, Paperclip) restent soumis à leur propre licence.
