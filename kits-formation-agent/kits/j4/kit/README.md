Kit vérifié le 21/12/2026 pour Hermes v1.0.8.

# Kit d’administration accompagnée (module 04)

Ce kit sert à préparer les instructions de **Codex CLI ou Claude Code sur l’hôte de ton VPS**. Dans le cours, le VPS est chez Hostinger et Hermes se déploie avec **Hermes Agent dans le catalogue du Docker Manager** ; chez un autre hébergeur, remplace hPanel et le Docker Manager par les outils de ton panneau. Aucun fichier Compose concurrent n’est fourni ici.

## Choisir ton fichier

| Ton assistant | Fichier à adapter | Où le placer sur ton VPS |
|---|---|---|
| Codex CLI | `AGENTS.md` | Dans ton dossier de travail, proposé comme `~/pilotage-vps` |
| Claude Code | `CLAUDE.md` | Dans ce même type de dossier, pour ta voie Claude |

Le dossier proposé est une convention. Il ne correspond pas à un volume Hermes garanti et ne nécessite pas de travailler dans `/`. Le compte qui lance l’assistant doit être identifié : installer sur l’hôte ne veut pas dire lancer en permanence sous `root`.

## Utiliser le gabarit

1. Lis le fichier correspondant à ton outil.
2. Complète seulement les informations que tu as réellement observées. Écris « non relevé » pour le reste.
3. Retire les champs ou consignes inutiles à ton environnement.
4. Place le fichier choisi dans ton dossier de travail sur le VPS, sans écraser un fichier existant que tu n’as pas lu.
5. Ouvre une nouvelle session de l’assistant depuis ce dossier.
6. Vérifie les instructions prises en compte et les permissions effectives.

Ces fichiers sont du contexte pour le modèle. **Ils ne bloquent pas techniquement un accès et ne donnent aucun droit Linux.** Les paramètres d’exécution, les autorisations du compte et les contrôles système restent distincts. Aucune clé, aucun mot de passe ni jeton ne doit être ajouté aux gabarits.

Avec Claude Code, garde tes consignes durables dans `CLAUDE.md` : depuis la version 2.1.348, la mémoire automatique (`MEMORY.md`) n’est plus présentée à Claude comme des instructions à suivre exactement.

`prompts-administration.md` propose des formulations que tu adaptes à tes propres besoins. Il ne crée ni exercice fictif, ni changement obligatoire. Si ta machine ne nécessite pas de modification, l’inventaire ou la proposition préparée constitue un résultat utile.

## Maintenir le panneau comme référence

Pour les projets gérés par le panneau de ton hébergeur (hPanel chez Hostinger), utilise le panneau pour les opérations courantes. L’assistant peut lire des informations auxquelles son compte a accès, analyser un extrait nettoyé et guider l’opérateur. Il ne doit pas créer une seconde pile à côté du template ni remplacer une configuration générée sans méthode de gestion explicite.

La sécurité détaillée du VPS, de Traefik et des agents est traitée au module 6. Ce kit n’est ni une politique de droits complète ni un audit de sécurité.

Sources des mécanismes de contexte : [AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md), [CLAUDE.md](https://code.claude.com/docs/en/memory). Procédures d’installation et d’authentification : support Terminal du module.
