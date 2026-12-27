import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Context, Next } from "hono";
import { creerApp } from "../src/server/app";
import { ClientHermes } from "../src/server/hermes";
import { controlerLivrable, criteresValides, etatPort } from "../scripts/controle-livrable";
import { CLE_TEST } from "./outils-test";
import { demarrerFauxHermes } from "./faux-hermes";

/**
 * Pile complète en local : faux Hermes, serveur de l'interface avec un « build » factice,
 * et un faux Traefik qui exige une authentification Basic devant l'interface.
 */
const UTILISATEUR = "toi";
const MOT_DE_PASSE = "mot-de-passe-de-test";
const ASSETS: Record<string, string> = {
  "/": '<!doctype html><html><head><script type="module" src="/assets/app.js"></script><link rel="stylesheet" href="/assets/app.css"></head><body></body></html>',
  "/assets/app.js": "console.log('interface')",
  "/assets/app.css": "body{}",
};

let faux: ReturnType<typeof demarrerFauxHermes>;
let traefik: ReturnType<typeof Bun.serve>;
let depot: string;
let portLibre: number;

beforeAll(async () => {
  faux = demarrerFauxHermes({ cle: CLE_TEST, pasMs: 5 });
  const statique = async (c: Context, next: Next) => {
    const contenu = ASSETS[c.req.path];
    if (contenu === undefined) return next();
    return c.body(contenu, 200, { "Content-Type": c.req.path.endsWith(".js") ? "text/javascript" : "text/html" });
  };
  const app = creerApp({
    hermes: new ClientHermes(faux.url, CLE_TEST),
    journal: () => undefined,
    statique: { fichiers: statique, index: statique },
  });
  const attendu = `Basic ${Buffer.from(`${UTILISATEUR}:${MOT_DE_PASSE}`).toString("base64")}`;
  traefik = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: (req) =>
      req.headers.get("authorization") === attendu
        ? app.fetch(req)
        : new Response("401 Unauthorized", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="agent"' } }),
  });
  const libre = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: () => new Response("") });
  portLibre = libre.port ?? 1;
  await libre.stop(true);

  depot = await mkdtemp(join(tmpdir(), "depot-eleve-"));
  await writeFile(join(depot, "README.md"), `# Mon agent\n\n${"Interface de démonstration de mon agent. ".repeat(10)}`);
  await writeFile(join(depot, ".env.example"), "HERMES_URL=\nHERMES_API_KEY=\n# commentaire=ok\n");
  await writeFile(join(depot, ".gitignore"), "node_modules/\n.env\n");
  await mkdir(join(depot, "docs"));
  await writeFile(join(depot, "docs", "capture.png"), "png");
  await writeFile(join(depot, ".env"), `HERMES_API_KEY=${CLE_TEST}\n`);
});

afterAll(async () => {
  faux.arreter();
  await traefik.stop(true);
  await rm(depot, { recursive: true, force: true });
});

describe("script controle-livrable", () => {
  test("Hermes sans fournisseur de modèle : l'échec affiche la cause donnée par Hermes", async () => {
    const resultats = await controlerLivrable({
      url: `http://127.0.0.1:${traefik.port}`,
      utilisateur: UTILISATEUR,
      motDePasse: MOT_DE_PASSE,
      cleHermes: CLE_TEST,
      hotePublic: "127.0.0.1",
      portHermes: portLibre,
      dossierDepot: depot,
      delaiMs: 20_000,
      prompts: { chat: "Test sans fournisseur de modèle" },
    });
    const chat = resultats.find((r) => r.numero === 2);
    expect(chat?.statut).toBe("echec");
    expect(chat?.detail).toContain("cause : Hermes is not connected to any AI provider yet.");
  });

  test("une pile conforme valide les 8 critères", async () => {
    const resultats = await controlerLivrable({
      url: `http://127.0.0.1:${traefik.port}`,
      utilisateur: UTILISATEUR,
      motDePasse: MOT_DE_PASSE,
      cleHermes: CLE_TEST,
      hotePublic: "127.0.0.1",
      portHermes: portLibre,
      dossierDepot: depot,
      delaiMs: 20_000,
    });
    const echecs = resultats.filter((r) => r.statut !== "ok");
    expect(echecs).toEqual([]);
    expect(criteresValides(resultats)).toBe(8);
  }, 30_000);

  test("détecte un port Hermes ouvert, une clé commitée et un .env.example rempli", async () => {
    await writeFile(join(depot, ".env.example"), "HERMES_URL=http://hermes:8642\nHERMES_API_KEY=\n");
    await writeFile(join(depot, "config.ts"), `export const cle = "${CLE_TEST}";\n`);
    const resultats = await controlerLivrable({
      url: `http://127.0.0.1:${traefik.port}`,
      utilisateur: UTILISATEUR,
      motDePasse: MOT_DE_PASSE,
      cleHermes: CLE_TEST,
      hotePublic: "127.0.0.1",
      portHermes: faux.port ?? 0,
      dossierDepot: depot,
      delaiMs: 20_000,
    });
    const echoue = (n: number) => resultats.filter((r) => r.numero === n).some((r) => r.statut === "echec");
    expect(echoue(6)).toBe(true);
    expect(echoue(7)).toBe(true);
    expect(echoue(8)).toBe(true);
    expect(echoue(2)).toBe(false);
  }, 30_000);

  test("sans identifiants, les critères 2 à 5 échouent et le 1 passe", async () => {
    const resultats = await controlerLivrable({
      url: `http://127.0.0.1:${traefik.port}`,
      hotePublic: "127.0.0.1",
      portHermes: portLibre,
      dossierDepot: depot,
      delaiMs: 5_000,
    });
    const statut = (n: number) => resultats.find((r) => r.numero === n)?.statut;
    expect(statut(1)).toBe("ok");
    for (const n of [2, 3, 4, 5]) expect(statut(n)).toBe("echec");
  }, 30_000);

  test("etatPort distingue un port fermé, un port ouvert et un hôte introuvable", async () => {
    expect((await etatPort("127.0.0.1", portLibre, 1_000)).etat).toBe("ferme");
    expect((await etatPort("127.0.0.1", faux.port ?? 0, 1_000)).etat).toBe("ouvert");
    expect((await etatPort("nom-introuvable.invalid", 8642, 5_000)).etat).toBe("inconnu");
  }, 10_000);

  test("un nom d'hôte introuvable ne valide pas le critère 6", async () => {
    const resultats = await controlerLivrable({
      url: `http://127.0.0.1:${traefik.port}`,
      hotePublic: "nom-introuvable.invalid",
      portHermes: portLibre,
      dossierDepot: depot,
      delaiMs: 5_000,
    });
    const port = resultats.find((r) => r.numero === 6);
    expect(port?.statut).toBe("echec");
    expect(port?.detail).toContain("impossible à tester");
  }, 30_000);
});
