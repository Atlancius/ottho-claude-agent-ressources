/**
 * Contrôle avec le vrai « docker compose config » : le starter, puis l'override du kit Nod fusionné
 * au compose.yaml officiel. Lancé par la CI (il faut Docker Compose et une copie de Nod au bon tag) :
 *   bun tests/compose.ts <dossier de Nod>
 * Aucun conteneur n'est démarré, aucune valeur n'est un vrai secret.
 */
import { copyFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { dossierTemporaire, lancer, RACINE } from "./outils";

type Service = {
  labels?: Record<string, string>;
  networks?: Record<string, unknown>;
  ports?: { host_ip?: string; published?: string; target: number }[];
  mem_limit?: string | number;
};
type Projet = { services: Record<string, Service>; networks: Record<string, { name: string; external?: boolean }> };

const echecs: string[] = [];
function controler(nom: string, ok: boolean, detail: unknown = "") {
  console.log(`${ok ? "OK   " : "ÉCHEC"} ${nom}${ok ? "" : ` : ${JSON.stringify(detail)}`}`);
  if (!ok) echecs.push(nom);
}

function config(dossier: string, env: Record<string, string>): Projet {
  writeFileSync(join(dossier, ".env"), Object.entries(env).map(([cle, valeur]) => `${cle}='${valeur}'\n`).join(""));
  const r = Bun.spawnSync(["docker", "compose", "config", "--format", "json"], { cwd: dossier, stdout: "pipe", stderr: "pipe" });
  if (r.exitCode !== 0) throw new Error(`docker compose config : ${r.stderr.toString()}`);
  return JSON.parse(r.stdout.toString()) as Projet;
}

function refuse(dossier: string, env: Record<string, string>, variable: string) {
  writeFileSync(join(dossier, ".env"), Object.entries(env).filter(([cle]) => cle !== variable).map(([cle, valeur]) => `${cle}='${valeur}'\n`).join(""));
  const r = lancer(["docker", "compose", "config", "--quiet"], { cwd: dossier });
  controler(`${variable} absent : refus qui nomme la variable`, r.code !== 0 && r.sortie.includes(variable), r);
}

const tmp = dossierTemporaire();
try {
  console.log("Starter");
  copyFileSync(join(RACINE, "starter-interface-custom", "starter", "compose.yaml"), join(tmp.chemin, "compose.yaml"));
  const envStarter = {
    HERMES_URL: "http://hermes:8642",
    HERMES_API_KEY: "valeur-factice",
    DOMAINE_UI: "ui.exemple.test",
    RESEAU_HERMES: "reseau-hermes",
    RESEAU_TRAEFIK: "reseau-traefik",
    TRAEFIK_ENTRYPOINT: "websecure",
    TRAEFIK_CERTRESOLVER: "letsencrypt",
    TRAEFIK_BASIC_AUTH: "toi:$2y$05$factice",
  };
  const starter = config(tmp.chemin, envStarter).services.interface!;
  controler("aucun port publié", !starter.ports?.length, starter.ports);
  controler("limite de débit avant le mot de passe", starter.labels?.["traefik.http.routers.interface-agent.middlewares"] === "interface-agent-debit,interface-agent-auth", starter.labels);
  controler("les $ du mot de passe haché restent intacts", starter.labels?.["traefik.http.middlewares.interface-agent-auth.basicauth.users"]?.replaceAll("$$", "$") === envStarter.TRAEFIK_BASIC_AUTH, starter.labels);
  for (const variable of ["HERMES_API_KEY", "TRAEFIK_BASIC_AUTH", "RESEAU_TRAEFIK"]) refuse(tmp.chemin, envStarter, variable);

  const nod = process.argv[2];
  if (!nod) throw new Error("Usage : bun tests/compose.ts <dossier de Nod>");
  console.log("Kit Nod");
  const selfHost = join(nod, "deployment", "self-host");
  copyFileSync(join(RACINE, "kit-nod", "kit", "compose.override.yaml"), join(selfHost, "compose.override.yaml"));
  const envNod = {
    NOD_AUTH_TOKEN: "valeur-factice",
    NOD_VAULT_KEY: "valeur-factice",
    NOD_POSTGRES_PASSWORD: "valeur-factice",
    NOD_PUBLIC_URL: "https://nod.exemple.test",
    NOD_DOMAIN: "nod.exemple.test",
    NOD_TRAEFIK_NETWORK: "reseau-traefik",
  };
  const { services, networks } = config(selfHost, envNod);
  const serveur = services.server!;
  const publies = Object.values(services).flatMap((s) => s.ports ?? []);
  controler("seul le port 4310 est publié, sur 127.0.0.1", publies.length === 1 && publies[0]!.host_ip === "127.0.0.1" && publies[0]!.published === "4310", publies);
  controler("server garde ses réseaux et rejoint Traefik", ["backend", "control", "outbound", "traefik"].every((r) => r in (serveur.networks ?? {})), serveur.networks);
  controler("aucun autre service ne rejoint Traefik", Object.entries(services).every(([nom, s]) => nom === "server" || !("traefik" in (s.networks ?? {}))));
  controler("réseau Traefik externe, au nom donné", networks.traefik?.external === true && networks.traefik.name === "reseau-traefik", networks.traefik);
  controler("règle Host du domaine", serveur.labels?.["traefik.http.routers.nod-vps.rule"] === "Host(`nod.exemple.test`)", serveur.labels);
  controler("mémoire de PostgreSQL limitée à 192 Mo", Number(services.postgres!.mem_limit) === 192 * 1024 * 1024, services.postgres!.mem_limit);
  for (const variable of ["NOD_DOMAIN", "NOD_TRAEFIK_NETWORK"]) refuse(selfHost, envNod, variable);
} finally {
  tmp.nettoyer();
}
if (echecs.length > 0) {
  console.log(`${echecs.length} contrôle(s) en échec.`);
  process.exit(1);
}
