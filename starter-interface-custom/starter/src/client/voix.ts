import { masquerSecrets } from "../shared/masquage";

/**
 * Bonus voix, niveau 1 : les API vocales du navigateur (gratuites, sans clé).
 * La reconnaissance vocale n'existe pas dans tous les navigateurs, et le micro exige HTTPS
 * (ou localhost). On détecte, on ne suppose pas.
 */

type ResultatReconnaissance = { results: ArrayLike<ArrayLike<{ transcript: string }>> };

export type Reconnaissance = {
  lang: string;
  interimResults: boolean;
  onresult: ((e: ResultatReconnaissance) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
};

export function creerReconnaissance(): Reconnaissance | null {
  if (typeof window === "undefined") return null;
  const fenetre = window as unknown as Record<string, unknown>;
  const Constructeur = fenetre.SpeechRecognition ?? fenetre.webkitSpeechRecognition;
  if (typeof Constructeur !== "function") return null;
  const reconnaissance = new (Constructeur as new () => Reconnaissance)();
  reconnaissance.lang = "fr-FR";
  reconnaissance.interimResults = false;
  return reconnaissance;
}

export function texteReconnu(e: ResultatReconnaissance): string {
  return Array.from(e.results)
    .map((r) => r[0]?.transcript ?? "")
    .join(" ")
    .trim();
}

export const syntheseDisponible = () => typeof window !== "undefined" && "speechSynthesis" in window;

/** Lit une réponse à voix haute, secrets masqués d'abord. `quand` prévient du début et de la fin. */
export function lireAVoixHaute(texte: string, quand?: { debut: () => void; fin: () => void }) {
  if (!syntheseDisponible() || texte.trim() === "") return;
  window.speechSynthesis.cancel();
  const enonce = new SpeechSynthesisUtterance(masquerSecrets(texte).slice(0, 2_000));
  enonce.lang = "fr-FR";
  if (quand) {
    enonce.onstart = quand.debut;
    enonce.onend = quand.fin;
    enonce.onerror = quand.fin;
  }
  window.speechSynthesis.speak(enonce);
}

export function couperLaVoix() {
  if (syntheseDisponible()) window.speechSynthesis.cancel();
}
