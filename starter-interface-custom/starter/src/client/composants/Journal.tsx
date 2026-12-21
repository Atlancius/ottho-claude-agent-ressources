import { useEffect, useRef } from "react";
import type { EntreeJournal, Run } from "../etat";

const heure = (ms: number) =>
  ms > 0 ? new Date(ms).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "";

/** Étiquette du genre de chaque ligne (doublée par le texte, donc muette pour les lecteurs d'écran). */
const MARQUE: Record<EntreeJournal["genre"], string> = {
  demande: "envoi",
  texte: "texte",
  outil: "outil",
  outil_fin: "outil",
  accord: "accord",
  decision: "décision",
  stop: "stop",
  fin: "fin",
  erreur: "erreur",
};

/** Le journal horodaté du run, dans l'ordre (comme le ticket) ; il défile tout seul vers la dernière ligne. */
export function Journal({ run }: { run: Run | null }) {
  const liste = useRef<HTMLOListElement>(null);
  const lignes = run?.journal.length ?? 0;
  useEffect(() => {
    const el = liste.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lignes]);

  if (!run || lignes === 0) {
    return <p className="journal-vide">Le journal du run s'écrira ici : chaque outil, chaque décision, avec l'heure.</p>;
  }
  return (
    <ol ref={liste} className="journal" aria-label="Journal du run, dans l'ordre">
      {run.journal.map((e, i) => (
        <li key={`${e.a}-${i}`} className={`journal-ligne j-${e.genre}`}>
          <time className="journal-heure">{heure(e.a)}</time>
          <span className="journal-marque" aria-hidden="true">
            {MARQUE[e.genre]}
          </span>
          <span className="journal-texte">
            {e.texte}
            {e.outil && <code className="journal-outil">{e.outil}</code>}
          </span>
        </li>
      ))}
    </ol>
  );
}
