import type { Telemetrie } from "../telemetrie";
import { avecCoupures } from "../composants/Coupures";
import { formatDuree } from "../format";

type Props = {
  tele: Telemetrie | null;
  /** Avec la frise horizontale (direction « Forge ») ou sans (le cadran la dessine déjà). */
  frise?: boolean;
};

const pct = (x: number, total: number) => `${((x / Math.max(total, 1)) * 100).toFixed(2)}%`;

/**
 * Les étapes du run, chronométrées : chaque appel au modèle, chaque outil, chaque attente de ton accord.
 * C'est la version lisible (et lue par les lecteurs d'écran) de ce que dessinent les anneaux ou le cadran.
 */
export function Etapes({ tele, frise = true }: Props) {
  if (!tele || tele.etapes.length === 0) {
    return (
      <p className="etapes-vide">
        Chaque demande se découpe ici : le temps du modèle, celui de chaque outil, celui de ton accord.
      </p>
    );
  }
  const t = tele;
  return (
    <div className="etapes">
      {frise && (
        <div className="frise" aria-hidden="true">
          {t.etapes.map((e, i) => (
            <span
              key={`${e.genre}-${e.debut}-${i}`}
              className={`frise-bloc ${e.genre === "outil" ? `c-${e.rang}` : e.genre} ${e.detail === "écrit" ? "ecrit" : ""} ${e.enCours ? "en-cours" : ""}`}
              style={{ left: pct(e.debut, t.total), width: pct(Math.max(e.fin - e.debut, t.total * 0.006), t.total) }}
            />
          ))}
        </div>
      )}
      <ol className="etapes-liste" aria-label="Étapes de la demande">
        {t.etapes.map((e, i) => (
          <li key={`${e.genre}-${e.debut}-${i}`} className={`etape ${e.genre} ${e.enCours ? "en-cours" : ""}`}>
            <span className={`etape-pastille ${e.genre === "outil" ? `c-${e.rang}` : e.genre} ${e.detail === "écrit" ? "ecrit" : ""}`} aria-hidden="true" />
            <span className="etape-nom">
              {e.libelle}
              <span className="etape-detail">{e.genre === "outil" ? <code>{e.detail}</code> : e.detail}</span>
              {e.apercu && <code className="etape-apercu">{avecCoupures(e.apercu)}</code>}
            </span>
            <span className="etape-duree">
              {formatDuree(e.fin - e.debut)}
              {e.enCours && <span className="invisible"> (en cours)</span>}
            </span>
          </li>
        ))}
      </ol>
      <dl className="etapes-bilan">
        <div>
          <dt>Modèle et préparation</dt>
          <dd>
            {formatDuree(t.tempsModele)}
            <span className="bilan-sous">
              {t.appelsModele} appel{t.appelsModele > 1 ? "s" : ""}
            </span>
          </dd>
        </div>
        <div>
          <dt>Outils</dt>
          <dd>{formatDuree(t.tempsOutils)}</dd>
        </div>
        {t.tempsAccord > 0 && (
          <div>
            <dt>Ton accord</dt>
            <dd>{formatDuree(t.tempsAccord)}</dd>
          </div>
        )}
        <div>
          <dt>Total</dt>
          <dd>
            {formatDuree(t.total)}
            {t.accuse !== null && <span className="bilan-sous">accusé de Hermes en {t.accuse} ms</span>}
          </dd>
        </div>
      </dl>
    </div>
  );
}
