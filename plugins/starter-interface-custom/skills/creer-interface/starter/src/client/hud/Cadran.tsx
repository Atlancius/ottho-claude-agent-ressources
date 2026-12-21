import type { Telemetrie } from "../telemetrie";
import { arc, echelleTour, point } from "./geometrie";

type Props = {
  tele: Telemetrie | null;
  actif: boolean;
  /** Nombre d'outils lancés : chaque nouvel outil envoie une onde depuis le cœur. */
  outilsLances: number;
  /** Clé qui change à la fin d'un run réussi : la lunette se verrouille dans un éclat. */
  verrou: string;
};

const C = 300;
const PISTES = { modele: 252, outil: 234, accord: 218 } as const;

const nombre = (s: number) => s.toLocaleString("fr-FR", { maximumFractionDigits: 1 });

/**
 * Le chronographe : le run se dessine en direct autour du réacteur.
 * Trois pistes : le modèle (acier ; plus clair quand il écrit), les outils (une nuance de braise par outil),
 * ton accord (or). L'index parcourt la lunette avec le temps ; l'échelle d'un tour (10 s, 30 s, 1 min…)
 * s'élargit d'un cran quand le run la dépasse. Une onde part du cœur à chaque outil, la lunette se verrouille
 * à la fin d'un run réussi. Muet pour les lecteurs d'écran : les mêmes chiffres sont écrits dans les étapes.
 */
export function Cadran({ tele, actif, outilsLances, verrou }: Props) {
  const total = tele?.total ?? 0;
  const tour = echelleTour(total);
  const deg = (ms: number) => (ms / (tour * 1000)) * 360;
  const angle = deg(total);
  const index1 = point(C, C, 262, angle);
  const index2 = point(C, C, 296, angle);
  return (
    <svg className={`cadran ${actif ? "actif" : ""}`} viewBox="0 0 600 600" aria-hidden="true" focusable="false">
      <circle cx={C} cy={C} r={296} className="lunette" />
      <g className="cadran-graduations">
        {Array.from({ length: 120 }, (_, i) => {
          const a = i * 3;
          const majeur = i % 10 === 0;
          const p1 = point(C, C, 292, a);
          const p2 = point(C, C, majeur ? 274 : 284, a);
          return <line key={i} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} className={majeur ? "graduation majeure" : "graduation"} />;
        })}
      </g>
      {[1, 2, 3].map((q) => {
        const p = point(C, C, 314, q * 90);
        return (
          <text key={q} x={p.x} y={p.y} className="chiffre-lunette" textAnchor="middle" dominantBaseline="middle">
            {nombre((tour * q) / 4)}
          </text>
        );
      })}
      <circle cx={C} cy={C} r={266} className="trait-fin" />
      {Object.entries(PISTES).map(([genre, r]) => (
        <circle key={genre} cx={C} cy={C} r={r} className={`piste piste-${genre}`} />
      ))}
      {tele?.etapes.map((e, i) => {
        const debut = deg(e.debut);
        const fin = Math.max(deg(e.fin), debut + 2.5);
        const classe = e.genre === "outil" ? `c-${e.rang}` : e.genre;
        return (
          <path
            key={`${e.genre}-${e.debut}-${i}`}
            d={arc(C, C, PISTES[e.genre], debut, fin)}
            pathLength={1}
            className={`secteur ${classe} ${e.detail === "écrit" ? "ecrit" : ""} ${e.enCours ? "en-cours" : ""}`}
          />
        );
      })}
      {/* Lunette intérieure gravée, qui tourne lentement (plus vite quand l'agent travaille). */}
      <g className="anneau-contre">
        {Array.from({ length: 6 }, (_, i) => (
          <path key={i} d={arc(C, C, 202, i * 60 + 8, i * 60 + 44)} className="trait-segment" />
        ))}
      </g>
      <g className="anneau-lunette">
        {Array.from({ length: 36 }, (_, i) => {
          const p1 = point(C, C, 196, i * 10);
          const p2 = point(C, C, i % 3 === 0 ? 188 : 192, i * 10);
          return <line key={i} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} className={i % 3 === 0 ? "graduation majeure" : "graduation"} />;
        })}
      </g>
      <g className="index">
        <line x1={index1.x} y1={index1.y} x2={index2.x} y2={index2.y} />
        <circle cx={index2.x} cy={index2.y} r={5} />
      </g>
      {outilsLances > 0 && <circle key={`onde-${outilsLances}`} cx={C} cy={C} r={160} className="onde-outil" />}
      {verrou && <circle key={`verrou-${verrou}`} cx={C} cy={C} r={266} className="verrou" />}
    </svg>
  );
}
