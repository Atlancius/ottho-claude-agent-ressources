import type { ChoixValidation, EvenementUi, Usage } from "../shared/evenements";
import { expliquerErreur, libelleOutil } from "./libelles";

/**
 * L'état du cockpit, et la seule fonction qui le change : `reduire`.
 * Fonction pure (pas de réseau, pas de DOM, pas d'horloge) : l'heure arrive dans l'action (`a`),
 * donc on la teste sans navigateur.
 */

export type Message = {
  id: string;
  /** Le run qui a produit ce message (même identifiant local que dans `runs`). */
  run: string;
  role: "toi" | "agent";
  texte: string;
  statut: "en_cours" | "fini" | "arrete" | "erreur";
};

export type Outil = {
  cle: string;
  nom: string;
  apercu: string;
  /** « attente » : la commande attend ta validation, rien ne s'exécute. */
  etat: "en_cours" | "attente" | "ok" | "erreur";
  /** Durée donnée par Hermes, en secondes, à la fin de l'outil. */
  duree: number | null;
  /** Heure de début vue par le navigateur (ms), pour le chrono en direct. */
  debut: number;
  /** Heure où l'outil s'est mis en attente d'accord (son chrono s'y fige), ou null. */
  attenteDepuis: number | null;
};

export type Validation = {
  requestId: string | null;
  commande: string;
  description: string;
  choix: ChoixValidation[];
  envoyee: boolean;
};

export type StatutRun = "inactif" | "demarrage" | "en_cours" | "attente_validation" | "arret_demande";
export type IssueRun = "fini" | "arrete" | "erreur";

/** Un run vu par le cockpit : la question, les outils, la fin, les tokens. */
/** Une ligne du journal d'activité d'un run : heure, genre, texte court (jamais de HTML). */
export type EntreeJournal = {
  a: number;
  genre: "demande" | "texte" | "outil" | "outil_fin" | "accord" | "decision" | "stop" | "fin" | "erreur";
  texte: string;
  /** Nom technique de l'outil, affiché en petit après le texte. */
  outil?: string;
};

export type Run = {
  id: string;
  hermesId: string | null;
  question: string;
  statut: Exclude<StatutRun, "inactif"> | IssueRun;
  debut: number;
  fin: number | null;
  outils: Outil[];
  usage: Usage | null;
  modele: string | null;
  fournisseur: string | null;
  erreur: string | null;
  /** Run retrouvé après un rechargement de la page (voir useCockpit). */
  repris: boolean;
  /** Journal horodaté des événements du run (60 lignes au plus). */
  journal: EntreeJournal[];
  /** Heure où Hermes a accepté le run (réponse 202) : le coût de l'interface et de l'accusé de réception. */
  accepte: number | null;
  /** Heure du premier morceau de texte de l'agent (télémétrie : début de l'écriture). */
  premierTexte: number | null;
  /** Attentes d'accord du run : début (approval.request) et fin (approval.responded). */
  accords: { debut: number; fin: number | null }[];
};

export type Etat = {
  sessionId: string;
  messages: Message[];
  runs: Run[];
  validation: Validation | null;
  runId: string | null;
  statutRun: StatutRun;
  /** Alerte passagère (STOP ou validation refusés par Hermes). Les erreurs d'un run vont dans le run. */
  erreur: string | null;
};

export type Action =
  | { type: "envoi"; texte: string; id: string; a?: number }
  | { type: "reprise"; texte: string; id: string; runId: string; a?: number }
  | { type: "run_demarre"; runId: string; a?: number }
  | { type: "evenement"; evenement: EvenementUi; a?: number }
  | { type: "arret_demande"; a?: number }
  | { type: "validation_envoyee" }
  | { type: "erreur"; message: string; a?: number }
  | { type: "alerte"; message: string }
  | { type: "fermer_alerte" }
  | { type: "flux_ferme"; a?: number }
  | { type: "nouvelle_conversation"; sessionId: string };

/** Garde-fou : le cockpit garde les 50 derniers runs de la conversation. */
const RUNS_MAX = 50;

function nouveauRun(id: string, question: string, a: number): Run {
  return {
    id,
    hermesId: null,
    question,
    statut: "demarrage",
    debut: a,
    fin: null,
    outils: [],
    usage: null,
    modele: null,
    fournisseur: null,
    erreur: null,
    repris: false,
    journal: [{ a, genre: "demande", texte: "Demande envoyée" }],
    accepte: null,
    premierTexte: null,
    accords: [],
  };
}

export function etatInitial(sessionId: string): Etat {
  return { sessionId, messages: [], runs: [], validation: null, runId: null, statutRun: "inactif", erreur: null };
}

export const runActif = (etat: Etat) => etat.statutRun !== "inactif";

/** Le run en cours, ou le dernier terminé. */
export const dernierRun = (etat: Etat): Run | null => etat.runs.at(-1) ?? null;

/** Les outils du run en cours (ou du dernier run). */
export const outilsDuRun = (etat: Etat): Outil[] => dernierRun(etat)?.outils ?? [];

/** Tokens cumulés de la conversation, si Hermes les a donnés. */
export function totalTokens(etat: Etat): number | null {
  const avec = etat.runs.filter((r) => r.usage !== null);
  return avec.length === 0 ? null : avec.reduce((s, r) => s + (r.usage?.total ?? 0), 0);
}

export type ModeleServi = { modele: string | null; fournisseur: string | null };

/**
 * Le dernier modèle annoncé par Hermes (champ `runtime` du run.completed), ou son fournisseur seul.
 * null si aucun run ne l'a dit : sur son chemin « admission », Hermes v1.0.8 envoie un runtime vide.
 */
export function modeleConnu(etat: Etat): ModeleServi | null {
  for (let i = etat.runs.length - 1; i >= 0; i--) {
    const r = etat.runs[i];
    if (r?.modele || r?.fournisseur) return { modele: r.modele, fournisseur: r.fournisseur };
  }
  return null;
}

/** Au moins une réponse terminée : passé ce cap, un modèle absent est un modèle que Hermes n'a pas donné. */
export const reponseRecue = (etat: Etat) => etat.runs.some((r) => r.statut === "fini");

function majDernierAgent(messages: Message[], maj: (m: Message) => Message): Message[] {
  const index = messages.findLastIndex((m) => m.role === "agent");
  if (index === -1) return messages;
  return messages.map((m, i) => (i === index ? maj(m) : m));
}

function majDernierRun(runs: Run[], maj: (r: Run) => Run): Run[] {
  if (runs.length === 0) return runs;
  return runs.map((r, i) => (i === runs.length - 1 ? maj(r) : r));
}

const avecStatut = (etat: Etat, statut: StatutRun): Etat => ({
  ...etat,
  statutRun: statut,
  runs: statut === "inactif" ? etat.runs : majDernierRun(etat.runs, (r) => ({ ...r, statut })),
});

/**
 * Durée vue par le navigateur, en secondes, jusqu'à `a` (ou jusqu'à la mise en attente).
 * Sert quand Hermes ne donne pas de durée : sur son chemin « admission », Hermes v1.0.8 émet
 * tool.completed sans durée, donc 0, même pour un outil qui a tourné 13 s (recette du 21/12/2026).
 */
function dureeMesuree(o: Outil, a: number): number {
  if (a <= 0) return 0;
  return Math.max(0, ((o.attenteDepuis ?? a) - o.debut) / 1000);
}

type Fin = { statut: IssueRun; erreur: string | null; a: number; sortie?: string; usage?: Usage | null; modele?: string | null; fournisseur?: string | null };

function finDeRun(etat: Etat, fin: Fin): Etat {
  const etatOutil = fin.statut === "fini" ? "ok" : "erreur";
  return {
    ...etat,
    messages: majDernierAgent(etat.messages, (m) => ({
      ...m,
      texte: m.texte === "" && fin.sortie ? fin.sortie : m.texte,
      statut: fin.statut,
    })),
    runs: majDernierRun(etat.runs, (r) => ({
      ...r,
      statut: fin.statut,
      fin: fin.a,
      erreur: fin.erreur,
      accords: r.accords.map((x) => (x.fin === null ? { ...x, fin: fin.a } : x)),
      usage: fin.usage ?? r.usage,
      modele: fin.modele ?? r.modele,
      fournisseur: fin.fournisseur ?? r.fournisseur,
      outils: r.outils.map((o) =>
        o.etat === "en_cours" || o.etat === "attente"
          ? { ...o, etat: etatOutil, duree: o.duree ?? dureeMesuree(o, fin.a), attenteDepuis: null }
          : o,
      ),
    })),
    validation: null,
    runId: null,
    statutRun: "inactif",
  };
}

function appliquerEvenement(etat: Etat, ev: EvenementUi, a: number): Etat {
  const demarre = (e: Etat) => (e.statutRun === "demarrage" ? avecStatut(e, "en_cours") : e);
  switch (ev.type) {
    case "message.delta": {
      const e = demarre(etat);
      return {
        ...e,
        messages: majDernierAgent(e.messages, (m) => ({ ...m, texte: m.texte + ev.delta })),
        runs: majDernierRun(e.runs, (r) => (r.premierTexte === null && ev.delta !== "" ? { ...r, premierTexte: a } : r)),
      };
    }
    case "tool.started": {
      const e = demarre(etat);
      return {
        ...e,
        runs: majDernierRun(e.runs, (r) => ({
          ...r,
          outils: [
            ...r.outils,
            {
              cle: ev.appelId ?? `${ev.outil}-${r.outils.length}`,
              nom: ev.outil,
              apercu: ev.apercu,
              etat: "en_cours",
              duree: null,
              debut: a,
              attenteDepuis: null,
            },
          ],
        })),
      };
    }
    case "tool.completed":
      return {
        ...etat,
        runs: majDernierRun(etat.runs, (r) => {
          // On apparie par tool_call_id : deux appels du même outil peuvent finir dans le désordre.
          let index = ev.appelId ? r.outils.findIndex((o) => o.cle === ev.appelId) : -1;
          if (index === -1) {
            index = r.outils.findLastIndex((o) => o.nom === ev.outil && (o.etat === "en_cours" || o.etat === "attente"));
          }
          if (index === -1) return r;
          return {
            ...r,
            outils: r.outils.map((o, i) =>
              i === index
                ? { ...o, etat: ev.erreur ? "erreur" : "ok", duree: ev.duree > 0 ? ev.duree : dureeMesuree(o, a), attenteDepuis: null }
                : o,
            ),
          };
        }),
      };
    case "approval.request": {
      // L'outil qui demande l'accord ne tourne plus : il attend. Son chrono se fige.
      const base = etat.statutRun === "arret_demande" ? etat : avecStatut(etat, "attente_validation");
      return {
        ...base,
        runs: majDernierRun(base.runs, (r) => {
          const accords = [...r.accords, { debut: a, fin: null }];
          const i = r.outils.findLastIndex((o) => o.etat === "en_cours");
          return i === -1
            ? { ...r, accords }
            : { ...r, accords, outils: r.outils.map((o, j) => (j === i ? { ...o, etat: "attente", attenteDepuis: a } : o)) };
        }),
        validation: {
          requestId: ev.requestId,
          commande: ev.commande,
          description: ev.description,
          choix: ev.choix,
          envoyee: false,
        },
      };
    }
    case "approval.responded": {
      const base = etat.statutRun === "attente_validation" ? avecStatut(etat, "en_cours") : etat;
      return {
        ...base,
        runs: majDernierRun(base.runs, (r) => ({
          ...r,
          accords: r.accords.map((x, i) => (i === r.accords.length - 1 && x.fin === null ? { ...x, fin: a } : x)),
          outils: r.outils.map((o) => (o.etat === "attente" ? { ...o, etat: "en_cours", attenteDepuis: null } : o)),
        })),
        validation: null,
      };
    }
    case "run.completed":
      return finDeRun(etat, {
        statut: "fini",
        erreur: null,
        a,
        sortie: ev.sortie,
        usage: ev.usage ?? null,
        modele: ev.modele ?? null,
        fournisseur: ev.fournisseur ?? null,
      });
    case "run.failed":
      return finDeRun(etat, { statut: "erreur", erreur: ev.erreur, a });
    case "run.cancelled":
      return finDeRun(etat, { statut: "arrete", erreur: null, a });
    case "run.interrupted":
      return finDeRun(etat, { statut: "erreur", erreur: ev.erreur || "Run interrompu par un redémarrage de Hermes.", a });
  }
}

const JOURNAL_MAX = 60;

/** Ce que l'action ajoute au journal du run en cours (ou rien). Texte court, jamais de HTML. */
function ligneJournal(avant: Etat, apres: Etat, action: Action): Omit<EntreeJournal, "a"> | null {
  switch (action.type) {
    case "arret_demande":
      return runActif(avant) ? { genre: "stop", texte: "STOP demandé" } : null;
    case "validation_envoyee":
      return avant.validation ? { genre: "decision", texte: "Réponse envoyée" } : null;
    case "erreur":
    case "flux_ferme": {
      const r = dernierRun(apres);
      return runActif(avant) && r?.erreur ? { genre: "erreur", texte: r.erreur.slice(0, 160) } : null;
    }
    case "evenement": {
      const ev = action.evenement;
      switch (ev.type) {
        case "message.delta": {
          const agent = avant.messages.findLast((m) => m.role === "agent");
          return agent && agent.texte === "" ? { genre: "texte", texte: "L'agent commence sa réponse" } : null;
        }
        case "tool.started":
          return { genre: "outil", texte: `Début : ${libelleOutil(ev.outil) ?? ev.outil}`, outil: ev.outil };
        case "tool.completed": {
          // La durée retenue au ticket (celle de Hermes, ou la durée mesurée quand Hermes renvoie 0).
          const outil = dernierRun(apres)?.outils.find((o) => (ev.appelId ? o.cle === ev.appelId : o.nom === ev.outil && o.duree !== null));
          const secondes = outil?.duree ?? ev.duree;
          const duree = secondes.toLocaleString("fr-FR", { maximumFractionDigits: secondes < 10 ? 2 : 1 });
          return {
            genre: ev.erreur ? "erreur" : "outil_fin",
            texte: `${ev.erreur ? "Erreur ou refus" : "Fin"} : ${libelleOutil(ev.outil) ?? ev.outil} (${duree} s)`,
            outil: ev.outil,
          };
        }
        case "approval.request":
          return { genre: "accord", texte: "L'agent demande ton accord" };
        case "approval.responded":
          return { genre: "decision", texte: ev.choix === "deny" ? "Tu as refusé la commande" : "Tu as autorisé la commande une fois" };
        case "run.completed":
          return { genre: "fin", texte: "Réponse terminée" };
        case "run.failed":
          return { genre: "erreur", texte: `Échec : ${expliquerErreur(ev.erreur).court}` };
        case "run.cancelled":
          return { genre: "stop", texte: "Run arrêté" };
        case "run.interrupted":
          return { genre: "erreur", texte: "Run interrompu" };
      }
      return null;
    }
    default:
      return null;
  }
}

export function reduire(etat: Etat, action: Action): Etat {
  const apres = reduireSansJournal(etat, action);
  const ligne = ligneJournal(etat, apres, action);
  if (!ligne || apres.runs.length === 0) return apres;
  const a = "a" in action && typeof action.a === "number" ? action.a : 0;
  return {
    ...apres,
    runs: majDernierRun(apres.runs, (r) => ({ ...r, journal: [...r.journal, { a, ...ligne }].slice(-JOURNAL_MAX) })),
  };
}

function reduireSansJournal(etat: Etat, action: Action): Etat {
  switch (action.type) {
    case "reprise": {
      // Après un rechargement : on rouvre le run en cours, Hermes rejouera ses événements depuis le début.
      const e = reduire(etat, { type: "envoi", texte: action.texte, id: action.id, a: action.a });
      return { ...e, runId: action.runId, runs: majDernierRun(e.runs, (r) => ({ ...r, hermesId: action.runId, repris: true })) };
    }
    case "envoi": {
      const run = nouveauRun(action.id, action.texte, action.a ?? 0);
      return {
        ...etat,
        messages: [
          ...etat.messages,
          { id: `${action.id}-toi`, run: action.id, role: "toi", texte: action.texte, statut: "fini" },
          { id: `${action.id}-agent`, run: action.id, role: "agent", texte: "", statut: "en_cours" },
        ],
        runs: [...etat.runs, run].slice(-RUNS_MAX),
        validation: null,
        runId: null,
        statutRun: "demarrage",
        erreur: null,
      };
    }
    case "run_demarre":
      return {
        ...etat,
        runId: action.runId,
        runs: majDernierRun(etat.runs, (r) => ({ ...r, hermesId: action.runId, accepte: action.a ?? r.accepte })),
      };
    case "evenement":
      return appliquerEvenement(etat, action.evenement, action.a ?? 0);
    case "arret_demande":
      return runActif(etat) ? avecStatut(etat, "arret_demande") : etat;
    case "validation_envoyee":
      return etat.validation ? { ...etat, validation: { ...etat.validation, envoyee: true } } : etat;
    case "erreur":
      return finDeRun(etat, { statut: "erreur", erreur: action.message, a: action.a ?? 0 });
    case "alerte":
      return { ...etat, erreur: action.message };
    case "fermer_alerte":
      return { ...etat, erreur: null };
    case "flux_ferme":
      // Le flux s'est fermé sans événement de fin : on ne laisse pas l'écran « en cours » pour toujours.
      return runActif(etat)
        ? finDeRun(etat, { statut: "erreur", erreur: "Connexion au flux perdue. Relance ta demande.", a: action.a ?? 0 })
        : etat;
    case "nouvelle_conversation":
      return etatInitial(action.sessionId);
  }
}
