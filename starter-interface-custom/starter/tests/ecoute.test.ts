import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { networkInterfaces } from "node:os";
import { join } from "node:path";
import { creerApp } from "../src/server/app";
import { ClientHermes } from "../src/server/hermes";
import { etatPort } from "../scripts/controle-livrable";
import { CLE_TEST } from "./outils-test";
import { demarrerFauxHermes } from "./faux-hermes";

/**
 * Sur l'ordinateur de l'élève, l'interface n'a pas de mot de passe : c'est Traefik qui le demande,
 * et seulement sur le VPS. En local, elle ne doit donc répondre qu'à cet ordinateur.
 */
const RACINE = join(import.meta.dir, "..");
const adresseReseau = Object.values(networkInterfaces())
  .flat()
  .find((i) => i?.family === "IPv4" && !i.internal && !i.address.startsWith("169.254."))?.address;

async function portLibre(): Promise<number> {
  const s = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: () => new Response("") });
  const port = s.port ?? 0;
  await s.stop(true);
  return port;
}

/** Lance le vrai serveur (`src/server/index.ts`), comme `bun run start`, et attend sa ligne « prête ». */
async function lancer(env: Record<string, string>) {
  const port = await portLibre();
  const processus = Bun.spawn([process.execPath, "src/server/index.ts"], {
    cwd: RACINE,
    env: { ...process.env, NODE_ENV: "test", ADRESSE_ECOUTE: "", ...env, PORT: String(port) },
    stdout: "pipe",
    stderr: "inherit",
  });
  const lecteur = processus.stdout.getReader();
  let sortie = "";
  while (!sortie.includes("prête")) {
    const { done, value } = await lecteur.read();
    if (done) throw new Error(`Le serveur s'est arrêté : ${sortie}`);
    sortie += new TextDecoder().decode(value);
  }
  lecteur.releaseLock();
  return {
    port,
    arreter: async () => {
      processus.kill();
      await processus.exited;
    },
  };
}

let faux: ReturnType<typeof demarrerFauxHermes>;
beforeAll(() => {
  faux = demarrerFauxHermes({ cle: CLE_TEST, pasMs: 5 });
});
afterAll(() => faux.arreter());

const hermes = () => ({ HERMES_URL: faux.url, HERMES_API_KEY: CLE_TEST });

describe("écoute du serveur", () => {
  test("par défaut : répond à cet ordinateur, pas au reste du réseau", async () => {
    const serveur = await lancer(hermes());
    try {
      expect((await fetch(`http://127.0.0.1:${serveur.port}/api/sante`)).status).toBe(200);
      if (adresseReseau) expect((await etatPort(adresseReseau, serveur.port, 2_000)).etat).toBe("ferme");
    } finally {
      await serveur.arreter();
    }
  }, 20_000);

  test("dans le conteneur (ADRESSE_ECOUTE=0.0.0.0) : joignable par le réseau, avec le domaine public", async () => {
    const serveur = await lancer({ ...hermes(), ADRESSE_ECOUTE: "0.0.0.0" });
    try {
      const rep = await fetch(`http://${adresseReseau ?? "127.0.0.1"}:${serveur.port}/api/sante`, {
        headers: { Host: "agent.exemple.fr" },
      });
      expect(rep.status).toBe(200);
    } finally {
      await serveur.arreter();
    }
  }, 20_000);
});

describe("en-tête Host (DNS rebinding)", () => {
  const app = (derriereTraefik?: boolean) =>
    creerApp({ hermes: new ClientHermes(faux.url, CLE_TEST), journal: () => undefined, derriereTraefik });
  const demander = (hote: string, derriereTraefik?: boolean) =>
    app(derriereTraefik).request("/api/runs", {
      method: "POST",
      headers: { Host: hote, "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Bonjour" }),
    });

  test.each(["localhost:5173", "localhost", "127.0.0.1:8787", "[::1]:8787"])("accepte %s en local", async (hote) => {
    expect((await demander(hote)).status).toBe(202);
  });

  test.each(["site-piege.example", "localhost.site-piege.example", "127.0.0.1.nip.io:8787", "192.168.1.20:8787", "a b"])(
    "refuse %s en local, sans appeler Hermes",
    async (hote) => {
      const avant = faux.appels.length;
      expect((await demander(hote)).status).toBe(403);
      expect(faux.appels.length).toBe(avant);
    },
  );

  test("derrière Traefik, le domaine public passe", async () => {
    expect((await demander("agent.exemple.fr", true)).status).toBe(202);
  });
});

describe("fichiers de déploiement", () => {
  const lire = (f: string) => readFile(join(RACINE, f), "utf8");

  test("seul le conteneur écoute sur 0.0.0.0, et compose.yaml ne publie aucun port", async () => {
    expect(await lire("Dockerfile")).toMatch(/^ENV ADRESSE_ECOUTE=0\.0\.0\.0$/m);
    expect(await lire("compose.yaml")).not.toMatch(/^\s*ports:/m);
  });

  test("Traefik limite le débit avant de vérifier le mot de passe", async () => {
    expect(await lire("compose.yaml")).toMatch(/\.middlewares=\S+-debit,\S+-auth$/m);
  });

  test("chaque variable obligatoire de compose.yaml est dans .env.example, sans valeur", async () => {
    const exemple = await lire(".env.example");
    const obligatoires = [...(await lire("compose.yaml")).matchAll(/\$\{([A-Z_]+):\?/g)].map((m) => m[1] ?? "");
    expect(obligatoires.length).toBeGreaterThan(0);
    for (const nom of obligatoires) expect(exemple).toMatch(new RegExp(`^${nom}=$`, "m"));
  });
});
