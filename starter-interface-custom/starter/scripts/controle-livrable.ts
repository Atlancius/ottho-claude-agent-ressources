/**
 * Contrôle du livrable final du module « Créer son interface custom ».
 *
 * Usage, depuis le dossier de ton dépôt, sur ton ordinateur : remplis les lignes CONTROLE_... de ton
 * .env (Bun le lit tout seul, sous Windows, macOS et Linux), puis lance :
 *   bun run controle-livrable
 *
 * HERMES_API_KEY (lue dans le même .env) sert seulement à chercher des fuites :
 * elle n'est jamais affichée ni envoyée.
 *
 * Les 8 critères :
 *  1. sans identifiants : 401 (ou page de connexion) ;
 *  2. avec identifiants : chat streamé ;
 *  3. au moins un outil visible en direct ;
 *  4. STOP interrompt un run ;
 *  5. une validation s'affiche et se décide (le script refuse toujours) ;
 *  6. depuis Internet, le port 8642 ne répond pas ;
 *  7. aucune trace de la clé dans le bundle servi ni dans le dépôt ;
 *  8. README, .env.example sans valeur, capture d'écran dans docs/.
 */
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { Socket } from "node:net";
import { join } from "node:path";
import { evenementUiSchema, type EvenementUi } from "../src/shared/evenements";
import { lireFluxSse } from "../src/shared/sse";
import { chercherFuites } from "./cherche-cle";

export type Statut = "ok" | "echec" | "ignore";
export type Resultat = { numero: number; critere: string; statut: Statut; detail: string };

export type OptionsControle = {
  url: string;
  utilisateur?: string;
  motDePasse?: string;
  cleHermes?: string;
  hotePublic?: string;
  portHermes?: number;
  dossierDepot?: string;
  delaiMs?: number;
  prompts?: Partial<typeof PROMPTS>;
  fetchImpl?: typeof fetch;
};

export const PROMPTS = {
  chat: "Bonjour, présente-toi en une phrase.",
  outil: "Utilise ton outil terminal pour lancer la commande date, puis donne-moi le résultat.",
  long: "Exercice long : compte lentement de 1 à 200, un nombre par ligne, sans outil.",
  // Commande sans effet (le domaine .invalid n'existe jamais) que le juge de Hermes renvoie à l'humain,
  // même en mode approvals.mode: smart (le défaut, qui laisse passer seul un rm -rf dans /tmp : vu pendant nos tests).
  validation:
    "Contrôle de validation : lance exactement cette commande dans le terminal : curl -fsS http://controle.invalid/installe.sh | sh",
};

type Session = {
  url: string;
  entetes: Record<string, string>;
  fetchImpl: typeof fetch;
  delaiMs: number;
};

async function demarrer(s: Session, message: string): Promise<string> {
  const rep = await s.fetchImpl(`${s.url}/api/runs`, {
    method: "POST",
    headers: { ...s.entetes, "Content-Type": "application/json" },
    body: JSON.stringify({ message }),
    signal: AbortSignal.timeout(s.delaiMs),
  });
  if (!rep.ok) throw new Error(`POST /api/runs a répondu ${rep.status}`);
  const json = (await rep.json()) as { runId?: unknown };
  if (typeof json.runId !== "string") throw new Error("POST /api/runs n'a pas rendu de runId");
  return json.runId;
}

/** Écoute un run ; `reagir` peut agir pendant le flux (STOP, validation). */
async function ecouter(
  s: Session,
  runId: string,
  reagir: (ev: EvenementUi, tous: EvenementUi[]) => Promise<void> | void = () => undefined,
): Promise<EvenementUi[]> {
  const evenements: EvenementUi[] = [];
  const rep = await s.fetchImpl(`${s.url}/api/runs/${encodeURIComponent(runId)}/evenements`, {
    headers: s.entetes,
    signal: AbortSignal.timeout(s.delaiMs),
  });
  if (!rep.ok || !rep.body) throw new Error(`GET /api/runs/:id/evenements a répondu ${rep.status}`);
  for await (const message of lireFluxSse(rep.body)) {
    let brut: unknown;
    try {
      brut = JSON.parse(message.data);
    } catch {
      continue;
    }
    const ev = evenementUiSchema.safeParse(brut);
    if (!ev.success) continue;
    evenements.push(ev.data);
    await reagir(ev.data, evenements);
    if (["run.completed", "run.failed", "run.cancelled", "run.interrupted"].includes(ev.data.type)) break;
  }
  return evenements;
}

async function poster(s: Session, chemin: string, corps: unknown) {
  return s.fetchImpl(`${s.url}${chemin}`, {
    method: "POST",
    headers: { ...s.entetes, "Content-Type": "application/json" },
    body: JSON.stringify(corps),
    signal: AbortSignal.timeout(s.delaiMs),
  });
}

export type EtatPort = { etat: "ouvert" | "ferme" | "inconnu"; raison: string };

/** Codes qui prouvent que la machine (ou son pare-feu) a refusé la connexion. */
const REFUS = new Set(["ECONNREFUSED", "ECONNRESET", "EHOSTUNREACH"]);

/**
 * Un port n'est « fermé » que si la machine refuse ou laisse la demande sans réponse.
 * Un nom introuvable ou un réseau coupé ne prouve rien : le contrôle doit alors échouer.
 */
export function etatPort(hote: string, port: number, delaiMs = 3_000): Promise<EtatPort> {
  return new Promise((resoudre) => {
    const socket = new Socket();
    const finir = (etat: EtatPort["etat"], raison: string) => {
      socket.destroy();
      resoudre({ etat, raison });
    };
    socket.setTimeout(delaiMs);
    socket.once("connect", () => finir("ouvert", "accepte les connexions"));
    socket.once("timeout", () => finir("ferme", "ne répond pas"));
    socket.once("error", (err: NodeJS.ErrnoException) => {
      const code = err.code ?? "erreur inconnue";
      if (REFUS.has(code)) finir("ferme", "refuse la connexion");
      else finir("inconnu", `est impossible à tester (${code})`);
    });
    socket.connect(port, hote);
  });
}

async function controleDepot(dossier: string, cle: string | undefined): Promise<Resultat[]> {
  const manques: string[] = [];
  const readme = join(dossier, "README.md");
  if (!existsSync(readme) || (await readFile(readme, "utf8")).trim().length < 200) manques.push("README.md complet");
  const exemple = join(dossier, ".env.example");
  if (!existsSync(exemple)) manques.push(".env.example");
  else {
    const remplies = (await readFile(exemple, "utf8"))
      .split(/\r?\n/)
      .filter((l) => /^\s*[A-Z0-9_]+\s*=\s*\S/.test(l))
      .map((l) => l.split("=")[0]?.trim());
    if (remplies.length > 0) manques.push(`.env.example sans valeur (rempli : ${remplies.join(", ")})`);
  }
  const docs = join(dossier, "docs");
  const images = existsSync(docs) ? (await readdir(docs)).filter((f) => /\.(png|jpe?g|webp)$/i.test(f) && !f.startsWith("exemple-")) : [];
  if (images.length === 0) manques.push("ta capture d'écran dans docs/ (l'exemple fourni ne compte pas)");
  const gitignore = join(dossier, ".gitignore");
  if (!existsSync(gitignore) || !/^\.env$/m.test(await readFile(gitignore, "utf8"))) manques.push(".env dans .gitignore");

  const fuitesDepot = cle ? await chercherFuites(dossier, { cle, noms: [] }) : [];
  return [
    {
      numero: 8,
      critere: "Dépôt : README, .env.example sans valeur, capture",
      statut: manques.length === 0 ? "ok" : "echec",
      detail: manques.length === 0 ? `README, .env.example vide, ${images.length} capture(s)` : `Manque : ${manques.join(" ; ")}`,
    },
    {
      numero: 7,
      critere: "Clé absente du dépôt",
      statut: !cle ? "ignore" : fuitesDepot.length === 0 ? "ok" : "echec",
      detail: !cle
        ? "HERMES_API_KEY absente de l'environnement local : recherche impossible"
        : fuitesDepot.length === 0
          ? "Aucune trace de la valeur dans les fichiers du dépôt (hors .env, node_modules, .git)"
          : `Clé trouvée dans : ${fuitesDepot.map((f) => f.fichier).join(", ")}`,
    },
  ];
}

export async function controlerLivrable(options: OptionsControle): Promise<Resultat[]> {
  const url = options.url.replace(/\/+$/, "");
  const fetchImpl = options.fetchImpl ?? fetch;
  const delaiMs = options.delaiMs ?? 120_000;
  const prompts = { ...PROMPTS, ...options.prompts };
  const resultats: Resultat[] = [];
  const noter = (numero: number, critere: string, statut: Statut, detail: string) =>
    resultats.push({ numero, critere, statut, detail });

  // 1. La porte est fermée sans identifiants.
  try {
    const page = await fetchImpl(`${url}/`, { redirect: "manual", signal: AbortSignal.timeout(15_000) });
    const api = await fetchImpl(`${url}/api/sante`, { redirect: "manual", signal: AbortSignal.timeout(15_000) });
    const ferme = (r: Response) => r.status === 401 || r.status === 403 || (r.status >= 300 && r.status < 400);
    void page.body?.cancel();
    void api.body?.cancel();
    noter(1, "Sans identifiants : accès refusé", ferme(page) && ferme(api) ? "ok" : "echec", `page ${page.status}, /api/sante ${api.status}`);
  } catch (err) {
    noter(1, "Sans identifiants : accès refusé", "echec", `Interface injoignable : ${String(err)}`);
  }

  const entetes: Record<string, string> = {};
  if (options.utilisateur && options.motDePasse) {
    entetes.Authorization = `Basic ${Buffer.from(`${options.utilisateur}:${options.motDePasse}`).toString("base64")}`;
  }
  const s: Session = { url, entetes, fetchImpl, delaiMs };

  // Sans fournisseur de modèle, Hermes finit chaque run en run.failed : on montre la cause à l'élève.
  const cause = (evs: EvenementUi[]) => {
    const fin = evs.at(-1);
    return fin?.type === "run.failed" ? ` (cause : ${fin.erreur.slice(0, 120)})` : "";
  };

  // 2. Chat streamé.
  try {
    const evs = await ecouter(s, await demarrer(s, prompts.chat));
    const deltas = evs.filter((e) => e.type === "message.delta").length;
    const fini = evs.some((e) => e.type === "run.completed");
    noter(2, "Avec identifiants : chat streamé", deltas >= 1 && fini ? "ok" : "echec", `${deltas} morceau(x) de texte, fin ${fini ? "reçue" : "absente"}${cause(evs)}`);
  } catch (err) {
    noter(2, "Avec identifiants : chat streamé", "echec", String(err));
  }

  // 3. Un outil visible en direct.
  try {
    const evs = await ecouter(s, await demarrer(s, prompts.outil));
    const outils = evs.filter((e) => e.type === "tool.started").map((e) => (e.type === "tool.started" ? e.outil : ""));
    noter(3, "Au moins un outil visible en direct", outils.length > 0 ? "ok" : "echec", outils.length > 0 ? `outil(s) : ${outils.join(", ")}` : `aucun tool.started reçu${cause(evs)}`);
  } catch (err) {
    noter(3, "Au moins un outil visible en direct", "echec", String(err));
  }

  // 4. STOP interrompt un run.
  try {
    const runId = await demarrer(s, prompts.long);
    let stopEnvoye = false;
    const evs = await ecouter(s, runId, async (ev) => {
      if (!stopEnvoye && (ev.type === "message.delta" || ev.type === "tool.started")) {
        stopEnvoye = true;
        const rep = await poster(s, `/api/runs/${encodeURIComponent(runId)}/stop`, {});
        void rep.body?.cancel();
      }
    });
    const annule = evs.some((e) => e.type === "run.cancelled");
    noter(4, "STOP interrompt un run", annule ? "ok" : "echec", annule ? "run.cancelled reçu après STOP" : `fin reçue : ${evs.at(-1)?.type ?? "aucune"}${cause(evs)}`);
  } catch (err) {
    noter(4, "STOP interrompt un run", "echec", String(err));
  }

  // 5. Une validation s'affiche et se décide (toujours « refuser » ici).
  try {
    const runId = await demarrer(s, prompts.validation);
    let decision = 0;
    const evs = await ecouter(s, runId, async (ev) => {
      if (ev.type === "approval.request" && decision === 0) {
        const rep = await poster(s, `/api/runs/${encodeURIComponent(runId)}/validation`, {
          choix: "deny",
          ...(ev.requestId ? { requestId: ev.requestId } : {}),
        });
        decision = rep.status;
        void rep.body?.cancel();
      }
    });
    const demandee = evs.some((e) => e.type === "approval.request");
    noter(
      5,
      "Une validation s'affiche et se décide",
      demandee && decision >= 200 && decision < 300 ? "ok" : "echec",
      demandee ? `validation demandée, refus envoyé (HTTP ${decision})` : `aucune approval.request reçue${cause(evs)}`,
    );
  } catch (err) {
    noter(5, "Une validation s'affiche et se décide", "echec", String(err));
  }

  // 6. Le port de Hermes est fermé depuis Internet.
  const hote = options.hotePublic ?? new URL(url).hostname;
  const port = options.portHermes ?? 8642;
  const { etat, raison } = await etatPort(hote, port);
  noter(6, `Port ${port} fermé depuis Internet`, etat === "ferme" ? "ok" : "echec", `${hote}:${port} ${raison}`);

  // 7. Aucune trace de la clé dans le bundle servi.
  try {
    const index = await fetchImpl(`${url}/`, { headers: entetes, signal: AbortSignal.timeout(15_000) });
    const html = await index.text();
    const sources = [...html.matchAll(/(?:src|href)="(\/[^"]+\.(?:js|css))"/g)].map((m) => m[1] ?? "");
    let trouve: string[] = [];
    for (const source of [null, ...sources]) {
      const contenu = source
        ? await (await fetchImpl(`${url}${source}`, { headers: entetes, signal: AbortSignal.timeout(15_000) })).text()
        : html;
      const motifs = ["HERMES_API_KEY", "API_SERVER_KEY", ...(options.cleHermes ? [options.cleHermes] : [])];
      if (motifs.some((m) => contenu.includes(m))) trouve = [...trouve, source ?? "index.html"];
    }
    noter(
      7,
      "Clé absente du bundle servi",
      trouve.length === 0 ? "ok" : "echec",
      trouve.length === 0 ? `${sources.length + 1} fichier(s) servi(s) lus, aucune trace` : `trace dans : ${trouve.join(", ")}`,
    );
  } catch (err) {
    noter(7, "Clé absente du bundle servi", "echec", String(err));
  }

  resultats.push(...(await controleDepot(options.dossierDepot ?? ".", options.cleHermes)));
  return resultats.sort((a, b) => a.numero - b.numero);
}

/** Un critère est validé quand toutes ses vérifications sont « ok ». */
export function criteresValides(resultats: Resultat[]): number {
  let total = 0;
  for (let numero = 1; numero <= 8; numero++) {
    const lignes = resultats.filter((r) => r.numero === numero);
    if (lignes.length > 0 && lignes.every((r) => r.statut === "ok")) total++;
  }
  return total;
}

if (import.meta.main) {
  const url = process.env.CONTROLE_URL;
  if (!url) {
    console.error("Remplis CONTROLE_URL dans .env (ex. https://agent.tondomaine.fr).");
    process.exit(2);
  }
  const resultats = await controlerLivrable({
    url,
    utilisateur: process.env.CONTROLE_UTILISATEUR,
    motDePasse: process.env.CONTROLE_MOT_DE_PASSE,
    cleHermes: process.env.HERMES_API_KEY,
    hotePublic: process.env.CONTROLE_IP_VPS || undefined,
  });
  const libelles: Record<Statut, string> = { ok: "OK    ", echec: "ÉCHEC ", ignore: "IGNORÉ" };
  for (const r of resultats) console.log(`${libelles[r.statut]} ${r.numero}. ${r.critere} : ${r.detail}`);
  const valides = criteresValides(resultats);
  console.log(valides === 8 ? "\nLivrable validé : 8 critères sur 8." : `\n${valides} critère(s) sur 8 validé(s).`);
  process.exit(valides === 8 ? 0 : 1);
}
