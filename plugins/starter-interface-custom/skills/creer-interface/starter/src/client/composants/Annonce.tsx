import { dernierRun, type Etat } from "../etat";
import { expliquerErreur } from "../libelles";

/** Texte lu par les lecteurs d'écran quand le run change d'étape (et pas à chaque mot). */
export function texteAnnonce(etat: Etat): string {
  if (etat.validation && !etat.validation.envoyee) return "L'agent demande ton accord pour lancer une commande.";
  const run = dernierRun(etat);
  if (!run) return "";
  switch (run.statut) {
    case "demarrage":
    case "en_cours":
      return "L'agent travaille.";
    case "attente_validation":
      return "Réponse envoyée, l'agent reprend.";
    case "arret_demande":
      return "Arrêt demandé.";
    case "fini":
      return "Réponse terminée.";
    case "arrete":
      return "Run arrêté.";
    case "erreur":
      return `Le run s'est arrêté sur une erreur. ${run.erreur ? expliquerErreur(run.erreur).message : ""}`.trim();
  }
}

export function Annonce({ etat }: { etat: Etat }) {
  return (
    <p className="invisible" aria-live="polite">
      {texteAnnonce(etat)}
    </p>
  );
}
