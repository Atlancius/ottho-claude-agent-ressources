import { afterEach, describe, expect, test } from "bun:test";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { lireConfig } from "../src/server/config";
import { arretPropre } from "../src/server/arret";
import { traduireEvenementRun, traduireGroupesOutils } from "../src/server/hermes";
import type { EvenementUi } from "../src/shared/evenements";
import { CLE_TEST, json, lireEvenements, monterPile } from "./outils-test";

let pile: ReturnType<typeof monterPile> | null = null;
const monter = (...a: Parameters<typeof monterPile>) => (pile = monterPile(...a));
afterEach(() => {
  pile?.faux.arreter();
  pile = null;
});

const types = (evs: EvenementUi[]) => evs.map((e) => e.type);

async function runComplet(app: ReturnType<typeof monterPile>["app"], message: string) {
  const rep = await app.request("/api/runs", json({ message }));
  expect(rep.status).toBe(202);
  const { runId } = (await rep.json()) as { runId: string };
  return { runId, evenements: await lireEvenements(await app.request(`/api/runs/${runId}/evenements`)) };
}

describe("configuration (fail closed)", () => {
  test("refuse de démarrer sans clé, ou avec une clé trop courte", () => {
    expect(() => lireConfig({ HERMES_URL: "http://hermes:8642" })).toThrow("HERMES_API_KEY");
    expect(() => lireConfig({ HERMES_URL: "http://hermes:8642", HERMES_API_KEY: "court" })).toThrow("HERMES_API_KEY");
  });

  test("le message d'erreur ne contient jamais la valeur fournie", () => {
    try {
      lireConfig({ HERMES_URL: "pas-une-url", HERMES_API_KEY: "secret-trop-court" });
    } catch (err) {
      expect(String(err)).not.toContain("secret-trop-court");
      expect(String(err)).toContain("HERMES_URL");
    }
  });

  test("accepte une configuration complète", () => {
    const c = lireConfig({ HERMES_URL: "http://hermes:8642/", HERMES_API_KEY: CLE_TEST, PORT: "3000" });
    expect(c).toEqual({
      hermesUrl: "http://hermes:8642",
      hermesCle: CLE_TEST,
      port: 3000,
      adresseEcoute: "127.0.0.1",
    });
  });

  test("n'écoute sur le réseau que si ADRESSE_ECOUTE le demande, sans faute de frappe", () => {
    const base = { HERMES_URL: "http://hermes:8642", HERMES_API_KEY: CLE_TEST };
    expect(lireConfig({ ...base, ADRESSE_ECOUTE: "0.0.0.0" }).adresseEcoute).toBe("0.0.0.0");
    expect(() => lireConfig({ ...base, ADRESSE_ECOUTE: "0.0.0" })).toThrow("ADRESSE_ECOUTE");
  });
});

describe("chat en streaming via /v1/chat/completions", () => {
  test("relaie le texte et l'outil, avec la clé et la session côté serveur", async () => {
    const { app, faux } = monter();
    const rep = await app.request("/api/chat", json({ message: "Quelle heure est-il ?", sessionId: "session-demo1234" }));
    expect(rep.headers.get("content-type")).toContain("text/event-stream");
    const evs = await lireEvenements(rep);
    expect(types(evs)).toContain("tool.started");
    expect(evs.filter((e) => e.type === "message.delta").length).toBeGreaterThan(1);
    expect(evs.at(-1)).toEqual({ type: "run.completed", sortie: "Bonjour depuis le faux Hermes." });
    const appel = faux.appels.find((a) => a.chemin === "/v1/chat/completions");
    expect(appel?.autorise).toBe(true);
    expect(appel?.sessionId).toBe("session-demo1234");
  });
});

describe("runs : texte, outils, fin", () => {
  test("un run simple streame des morceaux puis run.completed", async () => {
    const { app } = monter();
    const { evenements } = await runComplet(app, "Bonjour");
    expect(evenements.filter((e) => e.type === "message.delta").length).toBeGreaterThan(3);
    expect(evenements.at(-1)?.type).toBe("run.completed");
  });

  test("run.completed transmet les tokens et le modèle servi (champs usage et runtime de Hermes)", async () => {
    const { app } = monter();
    const { evenements } = await runComplet(app, "Prépare les commandes de Noël");
    expect(evenements.filter((e) => e.type === "tool.started").map((e) => (e.type === "tool.started" ? e.outil : ""))).toEqual([
      "read_file",
      "terminal",
      "write_file",
    ]);
    expect(evenements.at(-1)).toMatchObject({
      type: "run.completed",
      usage: { entree: 4182, sortie: 391, total: 4573, cacheLu: 2944, cacheEcrit: 0 },
      modele: "faux-hermes-1",
      fournisseur: "local",
    });
  });

  test("chemin « admission » de Hermes v1.0.8 : runtime vide et outil sans durée, relayés tels quels", async () => {
    const { app } = monter();
    const { evenements } = await runComplet(app, "Mode canonique : lance sleep 40");
    expect(evenements.find((e) => e.type === "tool.completed")).toMatchObject({ outil: "terminal", duree: 0 });
    expect(evenements.at(-1)).toMatchObject({
      type: "run.completed",
      usage: { total: 19_610, cacheLu: null, cacheEcrit: null },
      modele: null,
      fournisseur: null,
    });
  });

  test("/api/outils : noms des groupes et des outils seulement, total des outils actifs", async () => {
    const { app, faux } = monter();
    const rep = await app.request("/api/outils");
    expect(rep.status).toBe(200);
    const corps = (await rep.json()) as { groupes: { nom: string; actif: boolean; outils: string[] }[]; total: number };
    expect(corps.groupes[0]).toEqual({ nom: "terminal", actif: true, outils: ["terminal", "process"] });
    expect(corps.total).toBe(11);
    expect(JSON.stringify(corps)).not.toContain("description");
    expect(faux.appels.at(-1)).toMatchObject({ chemin: "/v1/toolsets", autorise: true });
    expect((await app.request("/api/skills")).status).toBe(404);
  });

  test("/v1/toolsets : l'enveloppe réelle de Hermes v1.0.8 et le tableau nu de la doc sont lus pareil", () => {
    const groupe = { name: "web", label: "Web", description: "Recherche", enabled: true, configured: true, tools: ["web_search"] };
    const attendu = { groupes: [{ nom: "web", actif: true, outils: ["web_search"] }], total: 1 };
    expect(traduireGroupesOutils({ object: "list", platform: "api_server", data: [groupe] })).toEqual(attendu);
    expect(traduireGroupesOutils([groupe])).toEqual(attendu);
    expect(traduireGroupesOutils({ object: "list" })).toBeNull();
    expect(traduireGroupesOutils("?")).toBeNull();
  });

  test("un usage absent ou mal formé ne casse rien : usage null", () => {
    const ev = traduireEvenementRun({ event: null, id: "1", data: JSON.stringify({ event: "run.completed", output: "ok", usage: "?" }) });
    expect(ev).toMatchObject({ type: "run.completed", sortie: "ok", usage: null, modele: null });
  });

  test("les outils arrivent en direct, appariés par tool_call_id", async () => {
    const { app } = monter();
    const { evenements } = await runComplet(app, "Utilise un outil pour lire l'heure");
    const debut = evenements.findIndex((e) => e.type === "tool.started");
    const fin = evenements.findIndex((e) => e.type === "tool.completed");
    expect(debut).toBeGreaterThanOrEqual(0);
    expect(fin).toBeGreaterThan(debut);
    expect(evenements[debut]).toEqual({ type: "tool.started", outil: "terminal", apercu: "date", appelId: "call_1" });
  });

  test("la session est transmise à Hermes", async () => {
    const { app, faux } = monter();
    await runComplet(app, "Bonjour");
    const rep = await app.request("/api/runs", json({ message: "Encore", sessionId: "session-12345678" }));
    expect(rep.status).toBe(202);
    expect(faux.appels.at(-1)?.corps).toEqual({ input: "Encore", session_id: "session-12345678" });
  });
});

describe("STOP", () => {
  test("STOP interrompt un run long : run.cancelled", async () => {
    const { app } = monter();
    const rep = await app.request("/api/runs", json({ message: "Exercice long" }));
    const { runId } = (await rep.json()) as { runId: string };
    const flux = Promise.resolve(app.request(`/api/runs/${runId}/evenements`)).then(lireEvenements);
    await Bun.sleep(80);
    const stop = await app.request(`/api/runs/${runId}/stop`, json({}));
    expect(stop.status).toBe(202);
    const evs = await flux;
    expect(evs.at(-1)?.type).toBe("run.cancelled");
    expect(evs.filter((e) => e.type === "message.delta").length).toBeLessThan(400);
  });

  test("STOP sur un run terminé : Hermes répond 200, l'interface 202, sans recopier le run", async () => {
    const { app } = monter();
    const { runId } = await runComplet(app, "Bonjour");
    const rep = await app.request(`/api/runs/${runId}/stop`, json({}));
    expect(rep.status).toBe(202);
    expect(await rep.json()).toEqual({ statut: "arret_demande" });
  });
});

describe("validations", () => {
  test("l'UI ne propose que « une fois » et « refuser », même si Hermes offre « toujours »", async () => {
    const { app, faux } = monter();
    const rep = await app.request("/api/runs", json({ message: "Supprime le dossier de test" }));
    const { runId } = (await rep.json()) as { runId: string };
    const evs: EvenementUi[] = [];
    const flux = await app.request(`/api/runs/${runId}/evenements`);
    const lecture = lireEvenements(flux).then((l) => evs.push(...l));
    await Bun.sleep(80);
    const decision = await app.request(`/api/runs/${runId}/validation`, json({ choix: "once", requestId: "req-1" }));
    expect(decision.status).toBe(200);
    await lecture;
    const demande = evs.find((e) => e.type === "approval.request");
    expect(demande).toEqual({
      type: "approval.request",
      commande: "rm -rf /tmp/commandes-test",
      description: "Suppression récursive",
      choix: ["once", "deny"],
      requestId: "req-1",
    });
    expect(types(evs)).toContain("approval.responded");
    expect(evs.at(-1)?.type).toBe("run.completed");
    expect(faux.appels.find((a) => a.chemin.endsWith("/approval"))?.corps).toEqual({ choice: "once", request_id: "req-1" });
  });

  test("mode canonique : request_id = prompt_id, execution_generation, choice, rien d'autre", async () => {
    const { app, faux } = monter({ modeCanonique: true });
    const rep = await app.request("/api/runs", json({ message: "Supprime le dossier de test" }));
    const { runId } = (await rep.json()) as { runId: string };
    const lecture = Promise.resolve(app.request(`/api/runs/${runId}/evenements`)).then(lireEvenements);
    await Bun.sleep(80);
    const decision = await app.request(`/api/runs/${runId}/validation`, json({ choix: "deny" }));
    expect(decision.status).toBe(200);
    const evs = await lecture;
    expect(faux.appels.find((a) => a.chemin.endsWith("/approval"))?.corps).toEqual({
      request_id: "prm-1",
      execution_generation: 1,
      choice: "deny",
    });
    const outil = evs.find((e) => e.type === "tool.completed");
    expect(outil?.type === "tool.completed" && outil.erreur).toBe(true);
  });

  test("« always » est refusé par le serveur de l'interface", async () => {
    const { app, faux } = monter();
    const rep = await app.request("/api/runs/run_x/validation", json({ choix: "always" }));
    expect(rep.status).toBe(400);
    expect(faux.appels.some((a) => a.chemin.endsWith("/approval"))).toBe(false);
  });

  test("valider sans validation en attente : Hermes dit 400 invalid_params, l'interface 409 lisible", async () => {
    const { app } = monter();
    const { runId } = await runComplet(app, "Bonjour");
    const rep = await app.request(`/api/runs/${runId}/validation`, json({ choix: "once" }));
    expect(rep.status).toBe(409);
    const corps = await rep.text();
    expect(corps).toContain("Aucune validation en attente");
    expect(corps).not.toContain("invalid_params");
  });

});

describe("sécurité du serveur intermédiaire", () => {
  test("exige du JSON : un formulaire d'un autre site est refusé (415)", async () => {
    const { app, faux } = monter();
    const rep = await app.request("/api/runs", { method: "POST", headers: { "Content-Type": "text/plain" }, body: "message=rm" });
    expect(rep.status).toBe(415);
    expect(faux.appels.length).toBe(0);
  });

  test("valide le corps : message vide ou session mal formée refusés (400)", async () => {
    const { app } = monter();
    expect((await app.request("/api/runs", json({ message: "   " }))).status).toBe(400);
    expect((await app.request("/api/runs", json({ message: "ok", sessionId: "../../etc" }))).status).toBe(400);
  });

  test("limite la taille du corps (413)", async () => {
    const { app } = monter();
    const rep = await app.request("/api/runs", json({ message: "x".repeat(40_000) }));
    expect(rep.status).toBe(413);
  });

  test("liste blanche : une route inconnue n'est jamais relayée à Hermes", async () => {
    const { app, faux } = monter();
    for (const chemin of ["/api/v1/skills", "/api/jobs", "/api/terminal", "/api/runs"]) {
      const rep = await app.request(chemin, { method: "GET" });
      expect(rep.status).toBe(404);
    }
    expect(faux.appels.length).toBe(0);
  });

  test("identifiant de run mal formé : 400", async () => {
    const { app } = monter();
    expect((await app.request("/api/runs/a%20b/stop", json({}))).status).toBe(400);
  });

  test("en-têtes de sécurité présents (CSP, X-Frame-Options, nosniff)", async () => {
    const { app } = monter();
    const rep = await app.request("/api/sante");
    expect(rep.headers.get("content-security-policy")).toContain("default-src 'self'");
    expect(rep.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(rep.headers.get("x-frame-options")).toBe("DENY");
    expect(rep.headers.get("x-content-type-options")).toBe("nosniff");
    expect(await rep.json()).toMatchObject({ ui: "ok", hermes: "ok", latenceMs: expect.any(Number) });
  });

  test("Hermes vivant mais qui refuse la clé, /api/sante le dit (pas « ok »)", async () => {
    const { app, faux } = monter({ cleClient: "une-autre-cle-0123456789abcdef0123456789" });
    const rep = await app.request("/api/sante");
    expect(await rep.json()).toMatchObject({ ui: "ok", hermes: "cle_refusee", latenceMs: expect.any(Number) });
    expect(faux.appels.some((x) => x.chemin === "/v1/capabilities" && !x.autorise)).toBe(true);
  });

  test("mauvaise clé côté serveur : erreur claire, sans recopier la réponse de Hermes", async () => {
    const { app } = monter({ cleClient: "une-autre-cle-0123456789abcdef0123456789" });
    const rep = await app.request("/api/runs", json({ message: "Bonjour" }));
    expect(rep.status).toBe(502);
    const texte = await rep.text();
    expect(texte).toContain("refuse la clé");
    expect(texte).not.toContain("Invalid API key");
  });

  test("le journal ne contient jamais le texte des messages", async () => {
    const { app, journal } = monter();
    await runComplet(app, "Commande spéciale de Claire Martin : fraisier");
    expect(journal.length).toBeGreaterThan(0);
    expect(journal.join("\n")).not.toContain("Claire");
    expect(journal.join("\n")).toContain("/api/runs/:id/evenements");
  });

  test("la durée d'un flux est journalisée à sa fermeture, pas quand il commence", async () => {
    const { app, journal } = monter();
    const rep = await app.request("/api/runs", json({ message: "Prépare les commandes de Noël" }));
    const { runId } = (await rep.json()) as { runId: string };
    const debut = performance.now();
    await lireEvenements(await app.request(`/api/runs/${runId}/evenements`));
    const ecoule = performance.now() - debut;
    const lignes = journal.filter((l) => l.startsWith("GET /api/runs/:id/evenements"));
    expect(lignes).toHaveLength(1);
    const ms = Number(lignes[0]?.match(/ 200 (\d+)ms$/)?.[1]);
    expect(ms).toBeGreaterThanOrEqual(Math.floor(ecoule * 0.8));
  });

  test("le code du navigateur ne mentionne ni la clé ni process.env", async () => {
    const dossiers = ["src/client", "src/client/composants", "src/shared"];
    for (const dossier of dossiers) {
      for (const f of await readdir(dossier)) {
        if (!/\.(ts|tsx)$/.test(f)) continue;
        const contenu = await readFile(join(dossier, f), "utf8");
        expect(contenu).not.toContain("HERMES_API_KEY");
        expect(contenu).not.toContain("process.env");
        expect(contenu).not.toMatch(/\.innerHTML\s*=|dangerouslySetInnerHTML=/);
      }
    }
  });
});

describe("arrêt propre", () => {
  test("SIGTERM : coupe les connexions, sort en 0, une seule fois même si le signal revient", async () => {
    const appels: string[] = [];
    const arreter = arretPropre(
      { stop: async (fermer) => void appels.push(`stop:${fermer}`) },
      (code) => void appels.push(`sortie:${code}`),
      () => undefined,
    );
    await Promise.all([arreter("SIGTERM"), arreter("SIGTERM")]);
    expect(appels).toEqual(["stop:true", "sortie:0"]);
  });
});
