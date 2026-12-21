/**
 * Lance l'environnement de développement :
 * - `bun run dev`      : serveur Hono (port 8787) + Vite (port 5173), Hermes lu dans .env ;
 * - `bun run dev:faux` : idem, avec le faux Hermes local à la place du vrai (aucun réseau sortant).
 */
import { demarrerFauxHermes } from "../tests/faux-hermes";

const avecFaux = process.argv.includes("--faux");
const env: Record<string, string | undefined> = { ...process.env, PORT: "8787" };
let faux: ReturnType<typeof demarrerFauxHermes> | null = null;

if (avecFaux) {
  const cle = crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");
  faux = demarrerFauxHermes({ cle, port: 18642, pasMs: 80 });
  env.HERMES_URL = faux.url;
  env.HERMES_API_KEY = cle;
  console.log(`Faux Hermes sur ${faux.url} (clé générée pour cette session, jamais affichée).`);
  console.log(
    "Essaie : « prépare les commandes de Noël » (trois outils), « exercice long » (STOP), " +
      "« supprime les bons de test » (validation), « test sans fournisseur » (erreur d'un vrai Hermes sans modèle).",
  );
}

const serveur = Bun.spawn([process.execPath, "--watch", "src/server/index.ts"], {
  env,
  stdout: "inherit",
  stderr: "inherit",
});
const vite = Bun.spawn([process.execPath, "node_modules/vite/bin/vite.js"], {
  env: { ...process.env },
  stdout: "inherit",
  stderr: "inherit",
});

const arreter = () => {
  serveur.kill();
  vite.kill();
  faux?.arreter();
  process.exit(0);
};
process.on("SIGINT", arreter);
process.on("SIGTERM", arreter);

await Promise.race([serveur.exited, vite.exited]);
arreter();
