import { useId } from "react";
import type { VuePresence } from "../presence";

type Props = {
  vue: VuePresence;
  taille: "petite" | "mini" | "cadran" | "moyenne" | "grande";
  /** Écrit l'état à côté de la braise (par défaut). Sinon le texte doit être affiché ailleurs. */
  avecTexte?: boolean;
};

const C = 100;

/**
 * La braise en SVG : le repli du réacteur quand le navigateur n'a pas WebGL 2 (aucune bibliothèque, aucun CDN).
 * Elle est muette pour les lecteurs d'écran : l'état est écrit à côté, et annoncé par la région dédiée.
 */
export function Presence({ vue, taille, avecTexte = true }: Props) {
  const id = useId().replaceAll(":", "");
  const satellites = Math.min(vue.outils, 6);
  return (
    <div className={`presence ${vue.presence} ${taille}`}>
      <svg className="presence-orbe" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
        <defs>
          <radialGradient id={`coeur-${id}`} cx="42%" cy="38%" r="62%">
            <stop offset="0%" className="stop-a" />
            <stop offset="55%" className="stop-b" />
            <stop offset="100%" className="stop-c" />
          </radialGradient>
        </defs>
        <circle className="presence-halo" cx={C} cy={C} r={96} />
        <circle className="presence-onde onde-1" cx={C} cy={C} r={60} />
        <circle className="presence-onde onde-2" cx={C} cy={C} r={60} />
        <circle className="presence-anneau anneau-a" cx={C} cy={C} r={84} pathLength={100} />
        <circle className="presence-anneau anneau-b" cx={C} cy={C} r={70} pathLength={100} />
        <g className="presence-satellites">
          {Array.from({ length: satellites }, (_, i) => {
            const a = (i / Math.max(satellites, 1)) * 2 * Math.PI;
            return <circle key={i} className="satellite" cx={C + 58 * Math.sin(a)} cy={C - 58 * Math.cos(a)} r={5} />;
          })}
        </g>
        <circle className="presence-coeur" cx={C} cy={C} r={42} fill={`url(#coeur-${id})`} />
        <circle className="presence-noyau" cx={C - 8} cy={C - 10} r={12} />
      </svg>
      {avecTexte && <p className="presence-texte">{vue.texte}</p>}
    </div>
  );
}
