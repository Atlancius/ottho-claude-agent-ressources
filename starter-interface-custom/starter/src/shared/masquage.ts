/**
 * Masque ce qui ressemble à un secret avant de le faire lire à voix haute
 * (ou de l'afficher sur un écran partagé). Hermes masque déjà les aperçus d'outils,
 * mais la réponse finale de l'agent peut citer un fichier .env : on ne la lit pas telle quelle.
 */
const MOTIFS: RegExp[] = [
  // Clés au format « préfixe-valeur » des fournisseurs (sk-..., ghp_..., xoxb-...)
  /\b(?:sk|pk|rk|ghp|gho|ghs|xox[abpr])[-_][A-Za-z0-9_-]{12,}\b/g,
  // En-tête d'authentification
  /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/gi,
  // NOM_EN_MAJUSCULES=valeur (KEY, TOKEN, SECRET, PASSWORD dans le nom)
  /\b[A-Z0-9_]*(?:KEY|TOKEN|SECRET|PASSWORD|PASS)[A-Z0-9_]*\s*[=:]\s*\S+/g,
  // Longues suites hexadécimales ou base64 (32 caractères et plus)
  /\b[A-Fa-f0-9]{32,}\b/g,
  /\b[A-Za-z0-9+/]{40,}={0,2}/g,
];

export const MASQUE = "[masqué]";

export function masquerSecrets(texte: string): string {
  return MOTIFS.reduce((acc, motif) => acc.replace(motif, MASQUE), texte);
}
