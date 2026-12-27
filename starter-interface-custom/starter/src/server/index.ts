import { serveStatic } from "@hono/bun";
import { creerApp } from "./app";
import { arretPropre } from "./arret";
import { ConfigInvalide, lireConfig } from "./config";
import { ClientHermes } from "./hermes";

let config;
try {
  config = lireConfig(process.env);
} catch (err) {
  // Fail closed : sans clé valide, on ne démarre pas.
  console.error(err instanceof ConfigInvalide ? err.message : "Configuration illisible.");
  process.exit(1);
}

const production = process.env.NODE_ENV === "production";
const app = creerApp({
  hermes: new ClientHermes(config.hermesUrl, config.hermesCle),
  derriereTraefik: config.adresseEcoute === "0.0.0.0",
  statique: production
    ? {
        fichiers: serveStatic({ root: "./dist/client" }),
        index: serveStatic({ path: "./dist/client/index.html" }),
      }
    : undefined,
});

const serveur = Bun.serve({
  // Sans cette ligne, Bun écoute sur toutes les cartes réseau : tout le Wi-Fi piloterait l'agent.
  hostname: config.adresseEcoute,
  port: config.port,
  // Un flux SSE reste ouvert longtemps : le serveur envoie un « keepalive » toutes les 8 s,
  // sous ce délai d'inactivité (10 s par défaut dans Bun).
  idleTimeout: 30,
  fetch: app.fetch,
});

console.log(`Interface prête sur ${config.adresseEcoute}:${serveur.port} (Hermes : ${new URL(config.hermesUrl).host})`);

const arreter = arretPropre(serveur);
for (const signal of ["SIGTERM", "SIGINT"] as const) process.on(signal, () => void arreter(signal));
