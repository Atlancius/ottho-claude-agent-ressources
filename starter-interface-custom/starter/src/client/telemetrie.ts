import type { Run } from "./etat";
import { dureeOutil } from "./format";
import { libelleOutil } from "./libelles";

/**
 * Télémétrie d'un run, déduite de ce que l'interface a reçu. Fonction pure, testée.
 *
 * Hermes v1.0.8 ne signale ni le début ni la fin d'un appel au modèle : son flux donne les outils
 * (`tool.started`, `tool.completed`), les validations, le texte (`message.delta`) et la fin.
 * Les trous entre ces événements sont donc le temps du modèle : avant le premier texte, il réfléchit
 * (le premier trou contient aussi la préparation de Hermes) ; après, il écrit.
 */

export type GenreEtape = "modele" | "outil" | "accord";

export type Etape = {
  genre: GenreEtape;
  /** Millisecondes depuis le début du run. */
  debut: number;
  fin: number;
  libelle: string;
  /** Pour le modèle : « réfléchit » ou « écrit ». Pour un outil : son nom technique. */
  detail: string;
  /** Numéro de l'appel au modèle (1, 2…) ; teinte de braise pour un outil (0 à 4). */
  rang: number;
  enCours: boolean;
  /** Pour un outil : l'aperçu de ses arguments envoyé par Hermes (texte, jamais du HTML). */
  apercu?: string;
};

export type Telemetrie = {
  etapes: Etape[];
  total: number;
  /** De l'envoi à l'accusé de réception de Hermes (202), en ms : ce que coûte l'interface. */
  accuse: number | null;
  /** Nombre d'appels au modèle déduits (un par trou entre deux outils ou validations). */
  appelsModele: number;
  tempsModele: number;
  tempsOutils: number;
  tempsAccord: number;
  tempsEcriture: number;
  /** Jetons de sortie par seconde d'écriture, à la fin du run (null si on ne peut pas le dire). */
  jetonsParSeconde: number | null;
  /** Part des jetons d'entrée lus en cache, de 0 à 1 (null sans `usage` ou quand Hermes ne donne pas le cache). */
  partCache: number | null;
};

const SEUIL_MS = 40;

/**
 * Teinte d'un outil : une des cinq nuances de braise, toujours la même pour un même nom
 * (« terminal » garde sa couleur d'une demande à l'autre). L'or reste à l'accord, l'acier au modèle.
 */
export function teinteOutil(nom: string): number {
  let h = 0;
  for (const c of nom) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 5;
}

type Intervalle = { debut: number; fin: number };

function union(intervalles: Intervalle[]): Intervalle[] {
  const tries = [...intervalles].filter((i) => i.fin > i.debut).sort((x, y) => x.debut - y.debut);
  const res: Intervalle[] = [];
  for (const i of tries) {
    const dernier = res.at(-1);
    if (dernier && i.debut <= dernier.fin) dernier.fin = Math.max(dernier.fin, i.fin);
    else res.push({ ...i });
  }
  return res;
}

export function telemetrie(run: Run, maintenant: number): Telemetrie {
  const fin = Math.max((run.fin ?? maintenant) - run.debut, 0);
  const actif = run.fin === null;
  const borne = (t: number) => Math.min(Math.max(t, 0), fin);

  const outils: Etape[] = run.outils.map((o) => {
    const d = borne(o.debut - run.debut);
    return {
      genre: "outil",
      debut: d,
      fin: borne(d + dureeOutil(o, maintenant)),
      libelle: libelleOutil(o.nom) ?? o.nom,
      detail: o.nom,
      rang: teinteOutil(o.nom),
      enCours: o.etat === "en_cours",
      apercu: o.apercu,
    };
  });
  const accords: Etape[] = run.accords.map((x) => ({
    genre: "accord",
    debut: borne(x.debut - run.debut),
    fin: borne((x.fin ?? maintenant) - run.debut),
    libelle: "Ton accord",
    detail: "rien ne s'exécute",
    rang: 0,
    enCours: x.fin === null && actif,
  }));

  const occupe = union([...outils, ...accords]);
  const texte = run.premierTexte === null ? null : borne(run.premierTexte - run.debut);
  const modele: Etape[] = [];
  let appel = 0;
  let curseur = 0;
  const trou = (debut: number, finTrou: number) => {
    if (finTrou - debut < SEUIL_MS) return;
    appel += 1;
    const morceaux: [number, number, "réfléchit" | "écrit"][] =
      texte === null || finTrou <= texte
        ? [[debut, finTrou, "réfléchit"]]
        : debut >= texte
          ? [[debut, finTrou, "écrit"]]
          : [
              [debut, texte, "réfléchit"],
              [texte, finTrou, "écrit"],
            ];
    for (const [d, f, detail] of morceaux) {
      if (f - d < SEUIL_MS && morceaux.length > 1) continue;
      modele.push({
        genre: "modele",
        debut: d,
        fin: f,
        libelle: appel === 1 && detail === "réfléchit" ? "Préparation et modèle" : `Modèle, appel ${appel}`,
        detail,
        rang: appel,
        enCours: false,
      });
    }
  };
  for (const i of occupe) {
    trou(curseur, i.debut);
    curseur = Math.max(curseur, i.fin);
  }
  trou(curseur, fin);
  const dernierModele = modele.at(-1);
  if (actif && dernierModele && dernierModele.fin >= fin - 1 && !outils.some((o) => o.enCours) && !accords.some((x) => x.enCours)) {
    dernierModele.enCours = true;
  }

  const etapes = [...modele, ...outils, ...accords].sort((x, y) => x.debut - y.debut || x.fin - y.fin);
  const somme = (liste: Intervalle[]) => liste.reduce((s, e) => s + (e.fin - e.debut), 0);
  const tempsEcriture = somme(modele.filter((e) => e.detail === "écrit"));
  const sortie = run.usage?.sortie ?? 0;
  const entree = run.usage?.entree ?? 0;

  return {
    etapes,
    total: fin,
    accuse: run.accepte === null ? null : Math.max(run.accepte - run.debut, 0),
    appelsModele: appel,
    tempsModele: somme(modele),
    tempsOutils: somme(union(outils)),
    tempsAccord: somme(accords),
    tempsEcriture,
    jetonsParSeconde: !actif && sortie > 0 && tempsEcriture >= 250 ? sortie / (tempsEcriture / 1000) : null,
    partCache: run.usage && run.usage.cacheLu !== null && entree > 0 ? Math.min(run.usage.cacheLu / entree, 1) : null,
  };
}
