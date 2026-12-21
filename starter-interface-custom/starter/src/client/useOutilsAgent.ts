import { useCallback, useEffect, useState } from "react";
import { outilsAgentSchema, type OutilsAgent } from "../shared/evenements";

export type EtatOutils = { outils: OutilsAgent | null; etat: "attente" | "ok" | "erreur"; recharger: () => void };

/**
 * Les outils chargés par l'agent (`GET /api/outils`, lecture seule). Lus au démarrage, à chaque retour
 * de Hermes après une panne, et sur demande (bouton Réessayer). Un échec se dit, il ne reste pas en attente.
 */
export function useOutilsAgent(hermesJoignable: boolean): EtatOutils {
  const [outils, setOutils] = useState<OutilsAgent | null>(null);
  const [etat, setEtat] = useState<EtatOutils["etat"]>("attente");
  const [tour, setTour] = useState(0);
  const recharger = useCallback(() => {
    setEtat("attente");
    setTour((t) => t + 1);
  }, []);
  useEffect(() => {
    if (!hermesJoignable) return;
    const arret = new AbortController();
    fetch("/api/outils", { signal: arret.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((corps: unknown) => {
        const lu = outilsAgentSchema.safeParse(corps);
        setOutils(lu.success ? lu.data : null);
        setEtat(lu.success ? "ok" : "erreur");
      })
      .catch(() => {
        if (!arret.signal.aborted) setEtat("erreur");
      });
    return () => arret.abort();
  }, [hermesJoignable, tour]);
  return { outils, etat, recharger };
}
