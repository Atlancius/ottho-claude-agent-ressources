import type { Run, StatutRun } from "./etat";

/** Petits formats d'affichage, purs, en français. Testés à part. */

/** 4573 → « 4 573 » (espace fine insécable), le même résultat dans tous les navigateurs. */
export const formatNombre = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f");

/** Durée lisible : « 0,4 s », « 12 s », « 2 min 05 s ». */
export function formatDuree(ms: number): string {
  const s = Math.max(0, ms) / 1000;
  if (s < 10) return `${s.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`;
  if (s < 60) return `${Math.floor(s)} s`;
  const min = Math.floor(s / 60);
  const reste = Math.floor(s % 60);
  return `${min} min ${String(reste).padStart(2, "0")} s`;
}

/** Chrono d'un run en cours : « 00:07,3 ». */
export function formatChrono(ms: number): string {
  const total = Math.max(0, ms);
  const min = Math.floor(total / 60_000);
  const s = Math.floor((total % 60_000) / 1000);
  const dixiemes = Math.floor((total % 1000) / 100);
  return `${String(min).padStart(2, "0")}:${String(s).padStart(2, "0")},${dixiemes}`;
}

/** Heure locale « 08:41 ». */
export const formatHeure = (ms: number) =>
  new Date(ms).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

/** Durée d'un outil : celle de Hermes quand il a fini, sinon le temps écoulé vu par le navigateur. */
export function dureeOutil(o: { duree: number | null; debut: number; attenteDepuis?: number | null }, maintenant: number): number {
  if (o.duree !== null) return o.duree * 1000;
  // En attente d'accord, rien ne s'exécute : le chrono de l'outil reste figé.
  const fin = o.attenteDepuis ?? maintenant;
  return Math.max(0, fin - o.debut);
}

/** Durée d'un run : jusqu'à sa fin, ou jusqu'à maintenant s'il tourne. */
export const dureeRun = (r: Pick<Run, "debut" | "fin">, maintenant: number) => (r.fin ?? maintenant) - r.debut;

export const LIBELLES_STATUT: Record<Run["statut"] | StatutRun, string> = {
  inactif: "Prêt",
  demarrage: "Démarrage",
  en_cours: "En cours",
  attente_validation: "Attend ton accord",
  arret_demande: "Arrêt demandé",
  fini: "Terminé",
  arrete: "Arrêté",
  erreur: "Erreur",
};

/** Ton visuel d'un statut, pour une classe CSS. Le texte reste toujours écrit à côté. */
export function tonStatut(statut: Run["statut"] | StatutRun): "calme" | "actif" | "accord" | "alerte" | "ok" | "danger" {
  switch (statut) {
    case "inactif":
      return "calme";
    case "demarrage":
    case "en_cours":
      return "actif";
    case "attente_validation":
      return "accord";
    case "arret_demande":
      return "alerte";
    case "fini":
      return "ok";
    case "arrete":
    case "erreur":
      return "danger";
  }
}
