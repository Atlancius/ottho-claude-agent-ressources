# llm-wiki

Le skill `llm-wiki` de [Hermes Agent](https://github.com/NousResearch/hermes-agent) (Nous Research, licence MIT), version 2.2.0, celle livrée avec Hermes v1.0.8. Il suit l'idée du « LLM Wiki » d'Andrej Karpathy : ton agent range tes sources et tient à jour des pages markdown reliées entre elles, au lieu de tout relire à chaque question.

- **Où va le wiki** : dans le dossier de la variable `WIKI_PATH`, sinon dans `~/wiki`. Dis à ton agent le dossier que tu veux avant de commencer.
- **Sur ton VPS** : Hermes livre déjà ce skill en option, inutile d'installer ce plugin là-bas.
- **Noms d'outils** : le skill cite ceux de Hermes (`read_file`, `search_files`, `web_extract`). Claude Code et Codex ont leurs équivalents.

## Origine et changement

Texte repris du dépôt de Hermes Agent, au tag `v1.0.8` : [original](https://github.com/NousResearch/hermes-agent/tree/v1.0.8/optional-skills/research/llm-wiki). **Le texte de `SKILL.md` a été modifié** : les tirets longs sont devenus des deux-points ou des virgules. Aucun mot n'a changé (comparaison mot à mot le 27/12/2026, `v1.1.1` compris). `references/typed-graph.md` est identique à l'original. La licence MIT d'origine est dans `LICENSE` ; elle s'applique à ce dossier, pas au reste du dépôt.
