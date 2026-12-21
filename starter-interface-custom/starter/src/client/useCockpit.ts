import { useEffect, useReducer, useRef, useState } from "react";
import { RUN_ID, type ChoixValidation } from "../shared/evenements";
import { arreterRun, demarrerRun, ecouterRun, lireSante, repondreValidation, type Sante } from "./api";
import { etatInitial, reduire, runActif, type Action } from "./etat";
import {
  couperLaVoix,
  creerReconnaissance,
  lireAVoixHaute,
  syntheseDisponible,
  texteReconnu,
  type Reconnaissance,
} from "./voix";

const nouvelId = () => crypto.randomUUID();
const messageErreur = (err: unknown) => (err instanceof Error ? err.message : "Erreur inconnue.");
const estAnnulation = (err: unknown) => err instanceof DOMException && err.name === "AbortError";

/** Santé de Hermes vérifiée toutes les 30 secondes, et au retour sur l'onglet. */
const SANTE_MS = 30_000;

export type SanteVue = Sante | { hermes: "verification"; latenceMs: null };

/**
 * Mémoire de l'onglet : si la page se recharge (ou si le téléphone la recharge) pendant un run,
 * on retrouve le run et son bouton STOP. `sessionStorage` vit le temps de l'onglet ;
 * on n'y range ni clé ni secret, seulement l'identifiant du run et la question.
 */
const CLE_MEMOIRE = "comptoir.run-en-cours";
type Memoire = { id: string; runId: string; question: string; sessionId: string };

function lireMemoire(): Memoire | null {
  try {
    if (typeof sessionStorage === "undefined") return null;
    const brut: unknown = JSON.parse(sessionStorage.getItem(CLE_MEMOIRE) ?? "null");
    if (typeof brut !== "object" || brut === null) return null;
    const m = brut as Record<string, unknown>;
    const ok =
      typeof m.id === "string" &&
      m.id.length <= 64 &&
      typeof m.runId === "string" &&
      RUN_ID.test(m.runId) &&
      typeof m.question === "string" &&
      m.question.length <= 8_000 &&
      typeof m.sessionId === "string" &&
      /^[A-Za-z0-9_-]{8,64}$/.test(m.sessionId);
    return ok ? { id: m.id as string, runId: m.runId as string, question: m.question as string, sessionId: m.sessionId as string } : null;
  } catch {
    return null;
  }
}

function memoriser(m: Memoire) {
  try {
    sessionStorage.setItem(CLE_MEMOIRE, JSON.stringify(m));
  } catch {
    // stockage indisponible (navigation privée stricte) : tant pis pour la reprise
  }
}

function oublier() {
  try {
    sessionStorage.removeItem(CLE_MEMOIRE);
  } catch {
    // rien à faire
  }
}

/** Horloge du cockpit : avance tous les dixièmes de seconde pendant un run, s'arrête ensuite. */
function useMaintenant(actif: boolean) {
  const [maintenant, setMaintenant] = useState(0);
  useEffect(() => {
    if (!actif) return;
    const tic = () => setMaintenant(Date.now());
    const minuteur = setInterval(tic, 100);
    const premier = setTimeout(tic, 0);
    return () => {
      clearInterval(minuteur);
      clearTimeout(premier);
    };
  }, [actif]);
  return maintenant;
}

/**
 * Toute la logique du cockpit, sans rendu : la mise en page n'a plus qu'à afficher.
 * Le navigateur ne parle qu'à /api (notre serveur), jamais à Hermes.
 */
export function useCockpit() {
  const [memoire] = useState(lireMemoire);
  const [etat, dispatch] = useReducer(reduire, undefined, () => {
    if (!memoire) return etatInitial(nouvelId());
    return reduire(etatInitial(memoire.sessionId), {
      type: "reprise",
      id: memoire.id,
      texte: memoire.question,
      runId: memoire.runId,
      a: Date.now(),
    });
  });
  const [brouillon, setBrouillon] = useState("");
  const [sante, setSante] = useState<SanteVue>({ hermes: "verification", latenceMs: null });
  const [tourSante, setTourSante] = useState(0);
  const [lecture, setLectureBrute] = useState(false);
  // Voix (bonus) : dictée (appuyer pour parler) et lecture des réponses, avec les API du navigateur.
  const [dicteeDispo] = useState(() => creerReconnaissance() !== null);
  const [lectureDispo] = useState(syntheseDisponible);
  const [ecouteVoix, setEcouteVoix] = useState(false);
  const [parle, setParle] = useState(false);
  const reconnaissance = useRef<Reconnaissance | null>(null);
  const ecoute = useRef<AbortController | null>(null);
  const lectureActive = useRef(lecture);
  // Quand la page se décharge (rechargement, onglet fermé), le navigateur coupe le flux :
  // ce n'est pas une erreur du run, et il faut garder la mémoire pour la reprise.
  const quitte = useRef(false);
  const actif = runActif(etat);
  const maintenant = useMaintenant(actif);

  useEffect(() => {
    lectureActive.current = lecture;
  }, [lecture]);

  useEffect(() => {
    const surDepart = () => {
      quitte.current = true;
    };
    window.addEventListener("pagehide", surDepart);
    return () => window.removeEventListener("pagehide", surDepart);
  }, []);

  useEffect(() => {
    let vivant = true;
    const verifier = () =>
      void lireSante().then((s) => {
        if (vivant) setSante(s);
      });
    verifier();
    const minuteur = setInterval(verifier, SANTE_MS);
    const auRetour = () => {
      if (document.visibilityState === "visible") verifier();
    };
    document.addEventListener("visibilitychange", auRetour);
    return () => {
      vivant = false;
      clearInterval(minuteur);
      document.removeEventListener("visibilitychange", auRetour);
    };
  }, [tourSante]);

  /** Écoute le flux d'un run jusqu'à sa fin. Sert à l'envoi comme à la reprise. */
  const suivre = async (runId: string, envoi: (a: Action) => void, reprise: boolean) => {
    ecoute.current?.abort();
    const controleur = new AbortController();
    ecoute.current = controleur;
    try {
      await ecouterRun(
        runId,
        (evenement) => {
          envoi({ type: "evenement", evenement, a: Date.now() });
          if (evenement.type === "run.completed" && lectureActive.current) {
            lireAVoixHaute(evenement.sortie, { debut: () => setParle(true), fin: () => setParle(false) });
          }
        },
        controleur.signal,
      );
      if (quitte.current) return;
      envoi({ type: "flux_ferme", a: Date.now() });
      oublier();
    } catch (err) {
      if (estAnnulation(err) || quitte.current) return;
      oublier();
      const message = messageErreur(err);
      envoi({
        type: "erreur",
        message: reprise && message === "Run introuvable." ? "Ce run n'est plus disponible chez Hermes (plus de 5 minutes)." : message,
        a: Date.now(),
      });
    }
  };

  // Reprise après rechargement : on se réabonne, Hermes rejoue les événements du run depuis le début.
  useEffect(() => {
    if (memoire) void suivre(memoire.runId, dispatch, true);
    return () => ecoute.current?.abort();
  }, [memoire]);

  const envoyer = async (texte: string) => {
    if (actif) return;
    const id = nouvelId();
    dispatch({ type: "envoi", texte, id, a: Date.now() });
    setBrouillon("");
    try {
      const runId = await demarrerRun(texte, etat.sessionId);
      dispatch({ type: "run_demarre", runId, a: Date.now() });
      memoriser({ id, runId, question: texte, sessionId: etat.sessionId });
      await suivre(runId, dispatch, false);
    } catch (err) {
      if (!estAnnulation(err)) dispatch({ type: "erreur", message: messageErreur(err), a: Date.now() });
    }
  };

  const stop = async () => {
    if (!etat.runId || etat.statutRun === "arret_demande") return;
    dispatch({ type: "arret_demande", a: Date.now() });
    try {
      await arreterRun(etat.runId);
    } catch (err) {
      dispatch({ type: "alerte", message: messageErreur(err) });
    }
  };

  const choisir = async (choix: ChoixValidation) => {
    if (!etat.runId || !etat.validation || etat.validation.envoyee) return;
    dispatch({ type: "validation_envoyee" });
    try {
      await repondreValidation(etat.runId, choix, etat.validation.requestId);
    } catch (err) {
      dispatch({ type: "alerte", message: messageErreur(err) });
    }
  };

  const nouvelleConversation = () => {
    if (actif) return;
    ecoute.current?.abort();
    oublier();
    dispatch({ type: "nouvelle_conversation", sessionId: nouvelId() });
  };

  const setLecture = (active: boolean) => {
    if (!active) {
      couperLaVoix();
      setParle(false);
    }
    setLectureBrute(active);
  };

  /** Appuyer pour parler : un appui lance l'écoute, le suivant (ou la fin de la phrase) l'arrête. */
  const basculerDictee = () => {
    if (ecouteVoix) {
      reconnaissance.current?.stop();
      return;
    }
    const r = creerReconnaissance();
    if (!r) return;
    r.onresult = (e) => setBrouillon(texteReconnu(e));
    r.onend = () => setEcouteVoix(false);
    r.onerror = () => setEcouteVoix(false);
    reconnaissance.current = r;
    setEcouteVoix(true);
    r.start();
  };
  useEffect(() => () => reconnaissance.current?.stop(), []);

  // Raccourcis : Échap arrête le run, Espace parle (hors d'un champ ou d'un bouton), « / » va à la saisie.
  const touches = useRef({ stop, basculerDictee });
  useEffect(() => {
    touches.current = { stop, basculerDictee };
  });
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      // Une fenêtre ouverte (tiroir, aide) garde ses touches.
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]")) return;
      if (e.key === "Escape") {
        void touches.current.stop();
        return;
      }
      const cible = e.target instanceof HTMLElement ? e.target : null;
      if (cible?.closest("input, textarea, select, button, a, summary, [contenteditable]")) return;
      if (e.key === " " && dicteeDispo) {
        e.preventDefault();
        touches.current.basculerDictee();
      } else if (e.key === "/") {
        e.preventDefault();
        document.getElementById("message")?.focus();
      }
    };
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, [dicteeDispo]);

  /** Raison qui empêche d'envoyer, ou null. */
  const envoiBloque = actif
    ? "L'agent travaille. STOP pour l'arrêter."
    : sante.hermes === "injoignable"
      ? "Hermes est injoignable : l'envoi reprendra dès qu'il répondra."
      : sante.hermes === "cle_refusee"
        ? "Hermes refuse la clé du serveur : l'envoi reprendra quand elle sera corrigée."
        : null;

  return {
    etat,
    actif,
    maintenant,
    sante,
    envoiBloque,
    brouillon,
    setBrouillon,
    lecture,
    setLecture,
    voix: { dicteeDispo, lectureDispo, ecoute: ecouteVoix, parle, basculerDictee },
    envoyer: (texte: string) => void envoyer(texte),
    stop: () => void stop(),
    choisir: (choix: ChoixValidation) => void choisir(choix),
    nouvelleConversation,
    fermerAlerte: () => dispatch({ type: "fermer_alerte" }),
    reverifierSante: () => setTourSante((t) => t + 1),
  };
}

export type Cockpit = ReturnType<typeof useCockpit>;
