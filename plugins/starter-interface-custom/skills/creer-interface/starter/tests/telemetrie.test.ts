import { describe, expect, test } from "bun:test";
import { etatInitial, reduire, type Etat } from "../src/client/etat";
import { telemetrie } from "../src/client/telemetrie";
import type { EvenementUi } from "../src/shared/evenements";

const ev = (e: Etat, evenement: EvenementUi, a: number) => reduire(e, { type: "evenement", evenement, a });

/** « Quelle heure est-il ? » : modèle, outil terminal, modèle qui écrit. Mesures proches de la recette (3,8 s). */
function runHeure() {
  let e = reduire(etatInitial("s-12345678"), { type: "envoi", texte: "Quelle heure est-il ?", id: "r1", a: 1_000 });
  e = reduire(e, { type: "run_demarre", runId: "run_abc", a: 1_014 });
  e = ev(e, { type: "tool.started", outil: "terminal", apercu: "date", appelId: "c1" }, 4_100);
  e = ev(e, { type: "tool.completed", outil: "terminal", duree: 0.05, erreur: false, appelId: "c1" }, 4_150);
  e = ev(e, { type: "message.delta", delta: "Il est " }, 4_550);
  e = ev(e, { type: "message.delta", delta: "8 h 41." }, 4_700);
  return ev(
    e,
    {
      type: "run.completed",
      sortie: "Il est 8 h 41.",
      usage: { entree: 19_400, sortie: 50, total: 19_450, cacheLu: 18_000, cacheEcrit: 0 },
      modele: null,
      fournisseur: null,
    },
    4_800,
  );
}

describe("télémétrie d'un run (déduite des événements de Hermes)", () => {
  test("découpe le run en appels au modèle, outil et écriture", () => {
    const e = runHeure();
    const t = telemetrie(e.runs[0]!, 10_000);
    expect(t.etapes.map((x) => [x.genre, x.libelle, x.detail, x.debut, x.fin])).toEqual([
      ["modele", "Préparation et modèle", "réfléchit", 0, 3_100],
      ["outil", "Lance une commande", "terminal", 3_100, 3_150],
      ["modele", "Modèle, appel 2", "réfléchit", 3_150, 3_550],
      ["modele", "Modèle, appel 2", "écrit", 3_550, 3_800],
    ]);
    expect(t).toMatchObject({ total: 3_800, accuse: 14, appelsModele: 2, tempsModele: 3_750, tempsOutils: 50, tempsEcriture: 250 });
    expect(t.jetonsParSeconde).toBe(200);
    expect(t.partCache).toBeCloseTo(0.928, 3);
  });

  test("pendant le run : la dernière étape est en cours, pas de débit avant la fin", () => {
    let e = reduire(etatInitial("s-12345678"), { type: "envoi", texte: "x", id: "r1", a: 0 });
    let t = telemetrie(e.runs[0]!, 1_200);
    expect(t.etapes).toEqual([
      { genre: "modele", debut: 0, fin: 1_200, libelle: "Préparation et modèle", detail: "réfléchit", rang: 1, enCours: true },
    ]);
    e = ev(e, { type: "tool.started", outil: "read_file", apercu: "a.csv", appelId: "c" }, 1_500);
    t = telemetrie(e.runs[0]!, 2_000);
    expect(t.etapes.at(-1)).toMatchObject({ genre: "outil", libelle: "Lit un fichier", enCours: true, debut: 1_500, fin: 2_000 });
    expect(t.etapes[0]?.enCours).toBe(false);
    expect(t.jetonsParSeconde).toBeNull();
  });

  test("une validation compte à part : le temps d'attente de ton accord", () => {
    let e = reduire(etatInitial("s-12345678"), { type: "envoi", texte: "x", id: "r1", a: 0 });
    e = ev(e, { type: "tool.started", outil: "terminal", apercu: "rm -rf /tmp/x", appelId: "c" }, 1_000);
    e = ev(
      e,
      { type: "approval.request", commande: "rm -rf /tmp/x", description: "recursive delete", choix: ["once", "deny"], requestId: null },
      1_100,
    );
    let t = telemetrie(e.runs[0]!, 5_100);
    expect(t.etapes.find((x) => x.genre === "accord")).toMatchObject({ debut: 1_100, fin: 5_100, enCours: true });
    expect(t.tempsAccord).toBe(4_000);
    e = ev(e, { type: "approval.responded", choix: "deny" }, 6_000);
    t = telemetrie(e.runs[0]!, 9_000);
    expect(t.etapes.find((x) => x.genre === "accord")).toMatchObject({ fin: 6_000, enCours: false });
  });
});
