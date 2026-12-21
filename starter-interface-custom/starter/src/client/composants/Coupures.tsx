/** Permet d'aller à la ligne après chaque « / » d'un chemin ou d'une adresse, plutôt qu'au milieu d'un mot. */
export function avecCoupures(texte: string) {
  return texte.split(/(?<=\/)/).flatMap((morceau, i) => (i === 0 ? [morceau] : [<wbr key={i} />, morceau]));
}
