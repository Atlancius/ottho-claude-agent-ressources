import type { Usage } from "../../shared/evenements";
import { formatNombre } from "../format";
import { arc } from "./geometrie";

type Props = {
  usage: Usage | null;
  partCache: number | null;
  jetonsParSeconde: number | null;
  enCours: boolean;
};

function Jauge({ libelle, valeur, part, classe, sous }: { libelle: string; valeur: string; part: number | null; classe: string; sous?: string }) {
  const angle = part === null ? 0 : Math.max(Math.min(part, 1), 0) * 270;
  return (
    <div className={`jauge ${classe}`}>
      <div className="jauge-cadran">
        <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
          <path d={arc(50, 50, 40, -135, 135)} className="jauge-fond" />
          {angle > 0 && <path d={arc(50, 50, 40, -135, -135 + angle)} className="jauge-valeur" />}
        </svg>
        {valeur && <p className="jauge-chiffre">{valeur}</p>}
      </div>
      <p className="jauge-libelle">
        {libelle}
        {sous && <span className="jauge-sous">{sous}</span>}
      </p>
    </div>
  );
}

/**
 * Les jetons du run, en trois jauges : entrée (dont la part lue en cache), sortie, débit d'écriture.
 * Hermes v1.0.8 les donne à la fin du run (`usage` de `run.completed`) : pendant le run, les jauges attendent.
 */
export function Jetons({ usage, partCache, jetonsParSeconde, enCours }: Props) {
  const attente = enCours ? "en attente de la fin" : "non fournis par Hermes";
  const maxi = usage ? Math.max(usage.entree, usage.sortie, 1) : 1;
  return (
    <div className="jetons" role="group" aria-label="Jetons de la demande">
      <Jauge
        libelle="Entrée"
        classe="entree"
        valeur={usage ? formatNombre(usage.entree) : ""}
        part={usage ? usage.entree / maxi : null}
        sous={
          partCache !== null
            ? `${Math.round(partCache * 100)} % en cache`
            : usage
              ? usage.cacheLu === null
                ? "cache non fourni par Hermes"
                : undefined
              : attente
        }
      />
      <Jauge
        libelle="Sortie"
        classe="sortie"
        valeur={usage ? formatNombre(usage.sortie) : ""}
        part={usage ? Math.max(usage.sortie / maxi, 0.02) : null}
        sous={usage ? undefined : attente}
      />
      <Jauge
        libelle="Débit"
        classe="debit"
        valeur={jetonsParSeconde !== null ? `${formatNombre(jetonsParSeconde)}/s` : ""}
        part={jetonsParSeconde !== null ? Math.min(jetonsParSeconde / 150, 1) : null}
        sous={jetonsParSeconde !== null ? "jetons écrits par seconde" : enCours ? "en attente de la fin" : "non mesuré"}
      />
    </div>
  );
}
