/**
 * Masque ce qui ressemble à un secret avant de le faire lire à voix haute
 * (ou de l'afficher sur un écran partagé). Hermes masque déjà les aperçus d'outils,
 * mais la réponse finale de l'agent peut citer un fichier .env : on ne la lit pas telle quelle.
 */
const MOTIFS: RegExp[] = [
  // Clé privée entière, même si la fin manque (réponse coupée)
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g,
  // Identifiants dans une adresse (postgres://nom:motdepasse@hote)
  /\b[a-z][a-z0-9+.-]*:\/\/[^\s/:@]*:[^\s/@]+@/gi,
  // Clés au format « préfixe-valeur » des fournisseurs (sk-..., ghp_..., xoxb-..., hf_...)
  /\b(?:sk|pk|rk|gh[opsur]|github_pat|glpat|hf|xox[abpr]|xapp)[-_][A-Za-z0-9_-]{12,}/g,
  // Clés sans séparateur : Google (AIza...), AWS (AKIA..., ASIA...), jeton JWT (eyJ...)
  /\bAIza[A-Za-z0-9_-]{30,}/g,
  /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g,
  /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]*/g,
  // Jeton de bot Telegram (chiffres, deux-points, 35 caractères)
  /\b\d{8,10}:[A-Za-z0-9_-]{35}(?![A-Za-z0-9_-])/g,
  // En-tête d'authentification
  /\bAuthorization\s*:\s*\S+(?:[^\S\n]+\S+)?/gi,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/gi,
  // « mot de passe : valeur », « password=valeur », en toutes lettres
  /\b(?:mot de passe|passphrase|password|passwd|pwd)["'`*]*[^\S\n]*[=:][^\S\n]*\S+/gi,
  // « token: valeur », « api_key=valeur » : 8 caractères et un chiffre, pour laisser « le secret : une pâte froide »
  /\b(?:secret|token|jeton|clé api|api[ _-]?key)["'`*]*[^\S\n]*[=:][^\S\n]*(?=\S*\d)\S{8,}/gi,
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
