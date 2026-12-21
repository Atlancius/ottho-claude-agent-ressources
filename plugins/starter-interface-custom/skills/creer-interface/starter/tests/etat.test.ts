import { describe, expect, test } from "bun:test";
import {
  dernierRun,
  etatInitial,
  modeleConnu,
  outilsDuRun,
  reduire,
  runActif,
  totalTokens,
  type Action,
  type Etat,
} from "../src/client/etat";
import { dureeOutil, formatChrono, formatDuree, formatNombre } from "../src/client/format";

const appliquer = (etat: Etat, ...actions: Action[]) => actions.reduce(reduire, etat);
const depart = () => appliquer(etatInitial("session-test-1"), { type: "envoi", texte: "Bonjour", id: "m1" });

describe("état de l'écran", () => {
  test("un envoi ajoute ton message et une réponse vide en cours", () => {
    const e = depart();
    expect(e.messages.map((m) => [m.role, m.statut])).toEqual([
      ["toi", "fini"],
      ["agent", "en_cours"],
    ]);
    expect(runActif(e)).toBe(true);
  });

  test("les morceaux de texte s'ajoutent à la réponse, la fin libère l'écran", () => {
    const e = appliquer(
      depart(),
      { type: "run_demarre", runId: "run_1" },
      { type: "evenement", evenement: { type: "message.delta", delta: "Bon" } },
      { type: "evenement", evenement: { type: "message.delta", delta: "jour" } },
      { type: "evenement", evenement: { type: "run.completed", sortie: "Bonjour" } },
    );
    expect(e.messages[1]).toMatchObject({ texte: "Bonjour", statut: "fini" });
    expect(runActif(e)).toBe(false);
    expect(e.runId).toBeNull();
  });

  test("deux appels du même outil s'apparient par identifiant, même dans le désordre", () => {
    const e = appliquer(
      depart(),
      { type: "evenement", evenement: { type: "tool.started", outil: "terminal", apercu: "date", appelId: "a" } },
      { type: "evenement", evenement: { type: "tool.started", outil: "terminal", apercu: "uptime", appelId: "b" } },
      { type: "evenement", evenement: { type: "tool.completed", outil: "terminal", duree: 0.1, erreur: true, appelId: "b" } },
    );
    expect(outilsDuRun(e).map((o) => [o.cle, o.etat])).toEqual([
      ["a", "en_cours"],
      ["b", "erreur"],
    ]);
  });

  test("une validation met le run en attente, la réponse le relance", () => {
    let e = appliquer(depart(), {
      type: "evenement",
      evenement: { type: "approval.request", commande: "rm -rf /tmp/x", description: "", choix: ["once", "deny"], requestId: "r" },
    });
    expect(e.statutRun).toBe("attente_validation");
    e = appliquer(e, { type: "validation_envoyee" });
    expect(e.validation?.envoyee).toBe(true);
    e = appliquer(e, { type: "evenement", evenement: { type: "approval.responded", choix: "deny" } });
    expect(e.validation).toBeNull();
    expect(e.statutRun).toBe("en_cours");
  });

  test("STOP puis run.cancelled : réponse marquée arrêtée", () => {
    const e = appliquer(depart(), { type: "arret_demande" }, { type: "evenement", evenement: { type: "run.cancelled" } });
    expect(e.messages[1]?.statut).toBe("arrete");
    expect(runActif(e)).toBe(false);
  });

  test("un flux fermé sans fin ne laisse pas l'écran bloqué, et le run dit pourquoi", () => {
    const e = appliquer(depart(), { type: "flux_ferme" });
    expect(runActif(e)).toBe(false);
    expect(dernierRun(e)?.erreur).toContain("Connexion");
    expect(e.erreur).toBeNull();
  });

  test("reprise après rechargement : le run rouvert garde son identifiant Hermes", () => {
    const e = appliquer(etatInitial("session-test-1"), { type: "reprise", texte: "Prépare les commandes", id: "r9", runId: "run_42", a: 7 });
    expect(runActif(e)).toBe(true);
    expect(e.runId).toBe("run_42");
    expect(dernierRun(e)).toMatchObject({ hermesId: "run_42", repris: true, question: "Prépare les commandes" });
    expect(e.messages.map((m) => m.role)).toEqual(["toi", "agent"]);
  });

  test("une alerte n'arrête pas le run", () => {
    const e = appliquer(depart(), { type: "alerte", message: "Hermes refuse cette action maintenant." });
    expect(runActif(e)).toBe(true);
    expect(e.erreur).toBe("Hermes refuse cette action maintenant.");
  });
});

describe("cockpit : runs, tokens, modèle", () => {
  test("chaque envoi ouvre un run daté ; la fin le date et garde ses outils", () => {
    let e = appliquer(etatInitial("session-test-1"), { type: "envoi", texte: "Prépare les commandes", id: "r1", a: 1_000 });
    e = appliquer(
      e,
      { type: "run_demarre", runId: "run_1" },
      { type: "evenement", evenement: { type: "tool.started", outil: "read_file", apercu: "noel.csv", appelId: "a" }, a: 1_200 },
      { type: "evenement", evenement: { type: "tool.completed", outil: "read_file", duree: 0.6, erreur: false, appelId: "a" }, a: 1_800 },
      {
        type: "evenement",
        evenement: {
          type: "run.completed",
          sortie: "38 bûches",
          usage: { entree: 100, sortie: 20, total: 120, cacheLu: 0, cacheEcrit: 0 },
          modele: "faux-hermes-1",
          fournisseur: "local",
        },
        a: 3_000,
      },
    );
    const run = dernierRun(e);
    expect(run).toMatchObject({ hermesId: "run_1", statut: "fini", debut: 1_000, fin: 3_000, modele: "faux-hermes-1" });
    expect(run?.outils[0]).toMatchObject({ nom: "read_file", etat: "ok", duree: 0.6, debut: 1_200 });
    expect(totalTokens(e)).toBe(120);
    expect(modeleConnu(e)).toEqual({ modele: "faux-hermes-1", fournisseur: "local" });
  });

  test("les tokens s'additionnent sur la conversation, le modèle reste le dernier connu", () => {
    const fin = (total: number, modele: string | null) => ({
      type: "evenement" as const,
      evenement: { type: "run.completed" as const, sortie: "", usage: { entree: total, sortie: 0, total, cacheLu: 0, cacheEcrit: 0 }, modele },
    });
    const e = appliquer(
      etatInitial("session-test-1"),
      { type: "envoi", texte: "a", id: "r1" },
      fin(100, "m1"),
      { type: "envoi", texte: "b", id: "r2" },
      fin(50, null),
    );
    expect(e.runs.map((r) => r.statut)).toEqual(["fini", "fini"]);
    expect(totalTokens(e)).toBe(150);
    expect(modeleConnu(e)?.modele).toBe("m1");
  });

  test("le statut du run suit l'écran : attente d'accord, arrêt demandé, arrêté", () => {
    let e = depart();
    e = appliquer(e, {
      type: "evenement",
      evenement: { type: "approval.request", commande: "rm", description: "", choix: ["once", "deny"], requestId: null },
    });
    expect(dernierRun(e)?.statut).toBe("attente_validation");
    e = appliquer(e, { type: "arret_demande" });
    expect(dernierRun(e)?.statut).toBe("arret_demande");
    e = appliquer(e, { type: "evenement", evenement: { type: "run.cancelled" }, a: 9 });
    expect(dernierRun(e)).toMatchObject({ statut: "arrete", fin: 9 });
  });

  test("une erreur avant le run (Hermes injoignable) termine le run en erreur avec le message", () => {
    const e = appliquer(depart(), { type: "erreur", message: "Hermes ne répond pas.", a: 4 });
    expect(dernierRun(e)).toMatchObject({ statut: "erreur", erreur: "Hermes ne répond pas.", fin: 4 });
    expect(e.messages[1]?.statut).toBe("erreur");
    expect(appliquer(e, { type: "fermer_alerte" }).erreur).toBeNull();
  });

  test("sans run, pas de tokens ni de modèle inventés", () => {
    expect(totalTokens(etatInitial("s"))).toBeNull();
    expect(modeleConnu(etatInitial("s"))).toBeNull();
  });
});

describe("formats d'affichage", () => {
  test("durées, chrono, nombres en français", () => {
    expect(formatDuree(400)).toBe("0,4 s");
    expect(formatDuree(12_300)).toBe("12 s");
    expect(formatDuree(125_000)).toBe("2 min 05 s");
    expect(formatDuree(-5)).toBe("0,0 s");
    expect(formatChrono(7_340)).toBe("00:07,3");
    expect(formatChrono(61_000)).toBe("01:01,0");
    expect(formatNombre(4573)).toMatch(/^4\s573$/u);
  });

  test("durée d'un outil : celle de Hermes quand il a fini, le temps écoulé sinon", () => {
    expect(dureeOutil({ duree: 1.38, debut: 0 }, 99_999)).toBe(1_380);
    expect(dureeOutil({ duree: null, debut: 1_000 }, 2_500)).toBe(1_500);
  });
});
