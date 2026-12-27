/** Outils communs aux tests du dépôt (ils ne font partie d'aucun plugin). */
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";

export const RACINE = resolve(import.meta.dir, "..");
export const WINDOWS = process.platform === "win32";

const IGNORES = new Set([".git", "node_modules", "dist"]);

/** Tous les fichiers d'un dossier, chemins relatifs avec des /, triés. */
export function fichiers(dossier: string, base = dossier): string[] {
  return readdirSync(dossier, { withFileTypes: true })
    .filter((e) => !IGNORES.has(e.name))
    .flatMap((e) => {
      const chemin = join(dossier, e.name);
      return e.isDirectory() ? fichiers(chemin, base) : [relative(base, chemin).replaceAll("\\", "/")];
    })
    .sort();
}

export function lire(...morceaux: string[]): string {
  return readFileSync(join(RACINE, ...morceaux), "utf8");
}

/** Un dossier temporaire au nom difficile : espaces, accents, apostrophe. */
export function dossierTemporaire(): { chemin: string; nettoyer: () => void } {
  const chemin = mkdtempSync(join(tmpdir(), "élève d'essai "));
  return { chemin, nettoyer: () => rmSync(chemin, { recursive: true, force: true }) };
}

/** Le sh de l'élève : celui de Git sous Windows, jamais le bash.exe de WSL dans System32. */
export function trouverSh(): string {
  if (!WINDOWS) return "/bin/sh";
  const git = Bun.which("git");
  for (let d = git ? dirname(git) : ""; d && d !== dirname(d); d = dirname(d)) {
    const sh = join(d, "usr", "bin", "sh.exe");
    if (existsSync(sh)) return sh;
  }
  throw new Error("Git pour Windows est introuvable : installe-le pour lancer ces tests.");
}

export function lancer(commande: string[], options: { cwd?: string; env?: Record<string, string | undefined> } = {}) {
  const r = Bun.spawnSync(commande, { cwd: options.cwd, env: { ...process.env, ...options.env }, stdout: "pipe", stderr: "pipe" });
  return { code: r.exitCode, sortie: r.stdout.toString() + r.stderr.toString() };
}

/** Les blocs de code d'un fichier Markdown pour un langage donné, sans leur retrait. */
export function blocs(markdown: string, langage: string): string[] {
  return [...markdown.matchAll(new RegExp(`^([ \\t]*)\`\`\`${langage}\\n([\\s\\S]*?)^\\1\`\`\``, "gm"))].map(([, retrait, corps]) =>
    corps!
      .split("\n")
      .map((l) => (l.startsWith(retrait!) ? l.slice(retrait!.length) : l))
      .join("\n")
      .trim(),
  );
}
