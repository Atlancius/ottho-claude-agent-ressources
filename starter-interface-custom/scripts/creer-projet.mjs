/**
 * Copie le starter dans un nouveau dossier, sans jamais rien écraser. Aucune dépendance.
 * Même commande sous Windows, macOS et Linux :
 *   bun "<dossier du plugin>/scripts/creer-projet.mjs" mon-interface
 */
import { constants } from "node:fs";
import { copyFile, mkdir, readdir, realpath } from "node:fs/promises";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const STARTER = await realpath(resolve(dirname(fileURLToPath(import.meta.url)), "..", "starter"));
// Ce qu'un essai lancé dans le plugin aurait pu y laisser : jamais dans le projet de l'élève.
const IGNORES = new Set(["node_modules", "dist", ".env"]);

function arreter(message) {
  console.error(message);
  process.exit(1);
}

/** Le vrai chemin d'un dossier qui n'existe peut-être pas encore : ses parents peuvent être des liens. */
async function vraiChemin(chemin) {
  try {
    return await realpath(chemin);
  } catch {
    const parent = dirname(chemin);
    return parent === chemin ? chemin : join(await vraiChemin(parent), basename(chemin));
  }
}

/** Copie un dossier ; COPYFILE_EXCL fait échouer la copie si un fichier existe déjà. */
async function copier(source, cible) {
  await mkdir(cible, { recursive: true });
  let total = 0;
  for (const entree of await readdir(source, { withFileTypes: true })) {
    if (IGNORES.has(entree.name)) continue;
    const de = join(source, entree.name);
    const vers = join(cible, entree.name);
    if (entree.isDirectory()) total += await copier(de, vers);
    else {
      await copyFile(de, vers, constants.COPYFILE_EXCL);
      total += 1;
    }
  }
  return total;
}

const nom = process.argv[2];
if (!nom || process.argv.length > 3) {
  arreter('Usage : bun "<dossier du plugin>/scripts/creer-projet.mjs" mon-interface (entre guillemets si le nom contient un espace)');
}
const cible = await vraiChemin(resolve(nom));
if (cible === STARTER || cible.startsWith(STARTER + sep)) arreter("Choisis un dossier en dehors du plugin.");

let contenu = [];
try {
  contenu = await readdir(cible);
} catch (err) {
  if (err.code !== "ENOENT") arreter(`Rien n'est copié : ${cible} n'est pas un dossier utilisable (${err.code}).`);
}
if (contenu.length > 0) arreter(`Rien n'est copié : ${cible} existe déjà et n'est pas vide. Choisis un autre nom.`);

const total = await copier(STARTER, cible);
console.log(`${total} fichiers copiés dans ${cible}.`);
console.log(`Ensuite, dans le dossier ${relative(await realpath(process.cwd()), cible) || "."} : bun install, puis bun run verifie.`);
