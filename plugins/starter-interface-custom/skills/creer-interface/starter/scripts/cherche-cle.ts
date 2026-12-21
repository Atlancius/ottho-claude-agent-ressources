/**
 * Cherche une fuite de la clé Hermes dans un dossier (par défaut : le build `dist`).
 * Usage : bun scripts/cherche-cle.ts [dossier]
 * La valeur de HERMES_API_KEY (lue dans l'environnement ou le .env, que Bun charge seul)
 * n'est jamais affichée : on dit seulement où elle apparaît.
 */
import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";

export const NOMS_INTERDITS = ["HERMES_API_KEY", "API_SERVER_KEY"];
const IGNORES = new Set(["node_modules", ".git", ".env"]);

export async function* fichiers(dossier: string, ignorer: Set<string> = IGNORES): AsyncGenerator<string> {
  for (const entree of await readdir(dossier, { withFileTypes: true })) {
    if (ignorer.has(entree.name) || (entree.name.startsWith(".env") && entree.name !== ".env.example")) continue;
    const chemin = join(dossier, entree.name);
    if (entree.isDirectory()) yield* fichiers(chemin, ignorer);
    else if (entree.isFile()) yield chemin;
  }
}

export type Fuite = { fichier: string; motif: "valeur de la clé" | string };

export async function chercherFuites(
  dossier: string,
  options: { cle?: string; noms?: string[]; ignorer?: Set<string> } = {},
): Promise<Fuite[]> {
  const fuites: Fuite[] = [];
  const noms = options.noms ?? NOMS_INTERDITS;
  for await (const chemin of fichiers(dossier, options.ignorer ?? IGNORES)) {
    const contenu = await readFile(chemin, "utf8").catch(() => "");
    if (options.cle && options.cle.length >= 16 && contenu.includes(options.cle)) {
      fuites.push({ fichier: relative(dossier, chemin), motif: "valeur de la clé" });
    }
    for (const nom of noms) {
      if (contenu.includes(nom)) fuites.push({ fichier: relative(dossier, chemin), motif: nom });
    }
  }
  return fuites;
}

if (import.meta.main) {
  const dossier = process.argv[2] ?? "dist";
  const fuites = await chercherFuites(dossier, { cle: process.env.HERMES_API_KEY });
  if (!process.env.HERMES_API_KEY) {
    console.log("HERMES_API_KEY absente de l'environnement : recherche des noms de variables seulement.");
  }
  if (fuites.length === 0) {
    console.log(`Aucune trace de la clé dans ${dossier}.`);
  } else {
    for (const f of fuites) console.error(`FUITE : ${f.motif} dans ${f.fichier}`);
    process.exit(1);
  }
}
