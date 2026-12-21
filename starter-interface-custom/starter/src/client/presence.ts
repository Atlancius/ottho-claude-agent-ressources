import { dernierRun, runActif, type Etat } from "./etat";
import { libelleOutil } from "./libelles";

/**
 * La « présence » de l'agent : ce que montre la braise, et la phrase écrite à côté.
 * Fonction pure : on la teste sans navigateur (exercice de la leçon « Niveau 2 : une vraie voix, et le réacteur »).
 */
export type Presence =
  | "eveil"
  | "veille"
  | "reflechit"
  | "outil"
  | "ecrit"
  | "attend"
  | "arret"
  | "ecoute"
  | "parle"
  | "erreur"
  | "hors_ligne";

export type EtatVoix = { ecoute: boolean; parle: boolean };
export type EtatSante = "verification" | "ok" | "erreur" | "cle_refusee" | "injoignable";

export type VuePresence = {
  presence: Presence;
  /** Phrase courte, toujours affichée à côté de la braise (la braise seule ne suffit pas). */
  texte: string;
  /** Nombre d'outils en cours : un satellite par outil. */
  outils: number;
};

export function etatPresence(etat: Etat, voix: EtatVoix, sante: EtatSante): VuePresence {
  const run = dernierRun(etat);
  const enCours = run?.outils.filter((o) => o.etat === "en_cours") ?? [];
  const actif = runActif(etat);

  if (sante === "injoignable") return { presence: "hors_ligne", texte: "Hermes ne répond pas", outils: 0 };
  if (sante === "cle_refusee") return { presence: "hors_ligne", texte: "Hermes refuse la clé", outils: 0 };
  if (voix.ecoute) return { presence: "ecoute", texte: "Je t'écoute", outils: 0 };
  if (etat.validation && !etat.validation.envoyee) {
    return { presence: "attend", texte: "J'attends ton accord", outils: enCours.length };
  }
  if (actif && etat.statutRun === "arret_demande") return { presence: "arret", texte: "Je m'arrête", outils: 0 };
  if (actif) {
    const outil = enCours.at(-1);
    if (outil) {
      return { presence: "outil", texte: libelleOutil(outil.nom) ?? `Lance ${outil.nom}`, outils: enCours.length };
    }
    const agent = etat.messages.findLast((m) => m.role === "agent");
    if (agent && agent.texte.trim() !== "") return { presence: "ecrit", texte: "J'écris la réponse", outils: 0 };
    return { presence: "reflechit", texte: run?.repris ? "Je reprends le run" : "Je réfléchis", outils: 0 };
  }
  if (voix.parle) return { presence: "parle", texte: "Je lis la réponse", outils: 0 };
  if (sante === "verification") return { presence: "eveil", texte: "Je m'allume", outils: 0 };
  if (run?.statut === "erreur") return { presence: "erreur", texte: "La dernière demande a échoué", outils: 0 };
  if (run?.statut === "arrete") return { presence: "arret", texte: "Arrêté à ta demande", outils: 0 };
  return { presence: "veille", texte: run ? "Prêt pour la suite" : "Prêt", outils: 0 };
}
