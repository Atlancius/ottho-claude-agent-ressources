/** Petite géométrie des cadrans : angles en degrés, 0 en haut, sens des aiguilles d'une montre. */

export function point(cx: number, cy: number, r: number, angle: number) {
  const rad = (angle * Math.PI) / 180;
  return { x: cx + r * Math.sin(rad), y: cy - r * Math.cos(rad) };
}

/** Chemin SVG d'un arc de cercle. Un arc de 360° est coupé un rien avant pour rester dessinable. */
export function arc(cx: number, cy: number, r: number, debut: number, fin: number) {
  const f = Math.min(fin, debut + 359.9);
  const a = point(cx, cy, r, debut);
  const b = point(cx, cy, r, f);
  const grand = f - debut > 180 ? 1 : 0;
  return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${r} ${r} 0 ${grand} 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
}

/** Échelle d'un tour de cadran : le plus petit tour qui contient la durée, avec une marge. */
export const TOURS_S = [10, 30, 60, 120, 300, 600, 1800] as const;
export function echelleTour(dureeMs: number) {
  const s = (dureeMs / 1000) * 1.08;
  return TOURS_S.find((t) => t >= s) ?? TOURS_S[TOURS_S.length - 1]!;
}
