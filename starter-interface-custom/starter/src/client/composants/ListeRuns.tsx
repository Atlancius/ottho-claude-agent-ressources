import type { Run } from "../etat";
import { LIBELLES_STATUT, dureeRun, formatDuree, formatHeure, tonStatut } from "../format";

type Props = {
  runs: Run[];
  maintenant: number;
  /** Identifiant de la demande dont le ticket est affiché. */
  choisi: string | null;
  surChoisir: (id: string) => void;
};

/** Les demandes de la conversation (un run chacune), de la plus récente à la plus ancienne. */
export function ListeRuns({ runs, maintenant, choisi, surChoisir }: Props) {
  if (runs.length === 0) {
    return <p className="runs-vide">Aucune demande pour l'instant. La première s'inscrira ici.</p>;
  }
  return (
    <ol className="runs">
      {[...runs].reverse().map((r) => (
        <li key={r.id}>
          <a
            className="run-ligne"
            href={`#msg-${r.id}`}
            aria-current={r.id === choisi ? "true" : undefined}
            onClick={() => surChoisir(r.id)}
          >
            <span className="run-question">{r.question}</span>
            <span className="run-meta">
              <span className={`badge ${tonStatut(r.statut)}`}>{LIBELLES_STATUT[r.statut]}</span>
              {r.debut > 0 && <span>{formatHeure(r.debut)}</span>}
              <span>{formatDuree(dureeRun(r, maintenant))}</span>
              <span>
                {r.outils.length} outil{r.outils.length > 1 ? "s" : ""}
              </span>
            </span>
          </a>
        </li>
      ))}
    </ol>
  );
}
