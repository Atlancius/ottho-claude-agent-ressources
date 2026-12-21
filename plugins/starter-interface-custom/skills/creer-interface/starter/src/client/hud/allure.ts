import type { Presence } from "../presence";

/**
 * Comment le réacteur se comporte pour chaque état de présence de l'agent. Fonction pure, testée.
 * - energie : 0 (éteint) à 1 (pleine chauffe) ; règle la lumière des fissures, la couronne et la vitesse.
 * - chaud / tiede : couleur des fissures les plus chaudes et de la braise moyenne (RVB de 0 à 1).
 * - pouls : le cœur bat (attente d'un accord humain).
 */
export type Allure = {
  energie: number;
  chaud: [number, number, number];
  tiede: [number, number, number];
  pouls: boolean;
};

const BRAISE: Pick<Allure, "chaud" | "tiede"> = { chaud: [1, 0.86, 0.62], tiede: [1, 0.42, 0.17] };
const ACIER: Pick<Allure, "chaud" | "tiede"> = { chaud: [0.82, 0.93, 1], tiede: [0.49, 0.77, 1] };
const OR: Pick<Allure, "chaud" | "tiede"> = { chaud: [1, 0.93, 0.7], tiede: [1, 0.77, 0.43] };
const CENDRE: Pick<Allure, "chaud" | "tiede"> = { chaud: [0.75, 0.78, 0.82], tiede: [0.42, 0.45, 0.5] };
const ROUGE: Pick<Allure, "chaud" | "tiede"> = { chaud: [1, 0.6, 0.55], tiede: [1, 0.25, 0.22] };

export function allure(presence: Presence): Allure {
  switch (presence) {
    case "eveil":
      return { energie: 0.3, pouls: false, ...BRAISE };
    case "veille":
      return { energie: 0.22, pouls: false, ...BRAISE };
    case "reflechit":
      // Le modèle réfléchit : lumière d'acier, la couleur des appels au modèle dans la télémétrie.
      return { energie: 0.72, pouls: false, ...ACIER };
    case "outil":
      return { energie: 0.95, pouls: false, ...BRAISE };
    case "ecrit":
      return { energie: 0.8, pouls: false, ...ACIER };
    case "attend":
      return { energie: 0.55, pouls: true, ...OR };
    case "ecoute":
      return { energie: 0.5, pouls: true, ...ACIER };
    case "parle":
      return { energie: 0.6, pouls: false, ...BRAISE };
    case "arret":
      return { energie: 0.08, pouls: false, ...CENDRE };
    case "erreur":
      return { energie: 0.4, pouls: false, ...ROUGE };
    case "hors_ligne":
      return { energie: 0.03, pouls: false, ...CENDRE };
  }
}
