/**
 * Libellés en français courant pour les outils les plus fréquents de Hermes.
 * Le nom technique reste affiché à côté (pour toi) ; un outil inconnu garde seulement son nom.
 */
const OUTILS: Record<string, string> = {
  terminal: "Lance une commande",
  execute_code: "Exécute du code",
  read_file: "Lit un fichier",
  write_file: "Écrit un fichier",
  patch: "Modifie un fichier",
  search_files: "Cherche dans les fichiers",
  web_search: "Cherche sur le web",
  web_extract: "Lit une page web",
  delegate_task: "Confie une tâche",
};

export function libelleOutil(nom: string): string | null {
  if (OUTILS[nom]) return OUTILS[nom];
  if (nom.startsWith("browser_")) return "Utilise le navigateur";
  return null;
}

/**
 * Ce que fait une commande à valider, en clair, d'après la description que Hermes v1.0.8 y joint
 * (motifs de `approval/detection/patterns.py`). Inconnue : on garde la description de Hermes.
 */
const CONSEQUENCES: [RegExp, string][] = [
  [/^(recursive delete|suppression récursive)|delete in root path/i, "Supprime un dossier et tout son contenu. Irréversible."],
  [/pipe remote content to shell|execute remote (script|content)/i, "Télécharge un script sur Internet et l'exécute aussitôt."],
  [/format filesystem|wipe disk|write to block device|dd to raw block device|disk copy/i, "Écrit sur un disque entier. Irréversible."],
  [/kill all processes|force kill processes|kill processes/i, "Arrête de force des programmes en cours."],
  [/shutdown|reboot|poweroff/i, "Éteint ou redémarre le serveur."],
  [/stop\/restart system service|stop\/delete service|force stop service/i, "Arrête ou redémarre un service du serveur."],
  [/overwrite system config/i, "Remplace un fichier de configuration du système."],
  [/access to (ssh keys|hermes secrets)|cloud metadata endpoint/i, "Lit des clés ou des secrets."],
  [/world\/other-writable|grant everyone access|chown to root/i, "Change les droits d'accès de fichiers."],
];

export function consequenceCommande(description: string): string | null {
  const trouve = CONSEQUENCES.find(([motif]) => motif.test(description.trim()));
  return trouve ? trouve[1] : null;
}

/** Erreur d'un run expliquée en français ; le texte brut de Hermes reste disponible en détail. */
export function expliquerErreur(brut: string): {
  message: string;
  court: string;
  technique: string | null;
  reessayable: boolean;
} {
  if (/not connected to any AI provider/i.test(brut)) {
    return {
      message: "Aucun modèle n'est branché sur Hermes : ajoute un fournisseur dans sa configuration, puis relance.",
      court: "aucun modèle branché sur Hermes",
      technique: brut,
      reessayable: false,
    };
  }
  if (/refuse la clé du serveur/i.test(brut)) {
    return {
      message: "Hermes refuse la clé de l'interface : vérifie la clé dans le .env du serveur.",
      court: "clé de l'interface refusée",
      technique: brut,
      reessayable: false,
    };
  }
  return { message: brut, court: brut.slice(0, 140), technique: null, reessayable: true };
}
