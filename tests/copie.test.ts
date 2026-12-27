/** Copie du starter et des kits : les commandes des SKILL.md, lancées telles quelles, ne doivent rien écraser. */
import { afterEach, beforeEach, describe, expect, setDefaultTimeout, test } from "bun:test";
import { cpSync, existsSync, mkdirSync, readFileSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { blocs, dossierTemporaire, fichiers, lancer, lire, RACINE, trouverSh, WINDOWS } from "./outils";

// PowerShell et Git Bash mettent parfois plusieurs secondes à démarrer sur une machine de CI.
setDefaultTimeout(60_000);

let tmp: ReturnType<typeof dossierTemporaire>;
beforeEach(() => {
  tmp = dossierTemporaire();
});
afterEach(() => tmp.nettoyer());

describe("creer-projet.mjs", () => {
  const PLUGIN = join(RACINE, "starter-interface-custom");
  const attendus = fichiers(join(PLUGIN, "starter")).filter((f) => f !== ".env");
  const creer = (script: string, ...args: string[]) => lancer([process.execPath, script, ...args], { cwd: tmp.chemin });

  test("copie tout le starter, fichiers cachés compris, dans un nouveau dossier", () => {
    const r = creer(join(PLUGIN, "scripts", "creer-projet.mjs"), "mon interface");
    expect(r.sortie).toContain(`${attendus.length} fichiers copiés`);
    expect(r.code).toBe(0);
    const copies = fichiers(join(tmp.chemin, "mon interface"));
    expect(copies).toEqual(attendus);
    for (const f of [".env.example", ".gitignore", ".dockerignore", "LICENSE", "docs/exemple-faux-hermes.jpg"]) expect(copies).toContain(f);
    expect(readFileSync(join(tmp.chemin, "mon interface", "package.json"), "utf8")).toBe(lire("starter-interface-custom/starter/package.json"));
  });

  test("accepte un dossier vide, refuse un dossier qui contient déjà quelque chose", () => {
    const script = join(PLUGIN, "scripts", "creer-projet.mjs");
    mkdirSync(join(tmp.chemin, "vide"));
    expect(creer(script, "vide").code).toBe(0);
    mkdirSync(join(tmp.chemin, "plein"));
    writeFileSync(join(tmp.chemin, "plein", "README.md"), "mes notes");
    const r = creer(script, "plein");
    expect(r.code).toBe(1);
    expect(r.sortie).toContain("Rien n'est copié");
    expect(fichiers(join(tmp.chemin, "plein"))).toEqual(["README.md"]);
    expect(readFileSync(join(tmp.chemin, "plein", "README.md"), "utf8")).toBe("mes notes");
  });

  test("refuse un fichier du même nom, un nom absent ou plusieurs noms", () => {
    const script = join(PLUGIN, "scripts", "creer-projet.mjs");
    writeFileSync(join(tmp.chemin, "occupe"), "x");
    expect(creer(script, "occupe").code).toBe(1);
    expect(readFileSync(join(tmp.chemin, "occupe"), "utf8")).toBe("x");
    expect(creer(script).code).toBe(1);
    expect(creer(script, "mon", "interface").code).toBe(1);
    expect(existsSync(join(tmp.chemin, "mon"))).toBe(false);
  });

  test("n'emporte ni node_modules, ni dist, ni .env, et refuse d'écrire dans le plugin", () => {
    const plugin = join(tmp.chemin, "plugin");
    mkdirSync(join(plugin, "starter", "src"), { recursive: true });
    mkdirSync(join(plugin, "starter", "node_modules", "x"), { recursive: true });
    mkdirSync(join(plugin, "starter", "dist"));
    writeFileSync(join(plugin, "starter", "src", "a.ts"), "a");
    writeFileSync(join(plugin, "starter", ".env"), "HERMES_API_KEY=");
    writeFileSync(join(plugin, "starter", "node_modules", "x", "i.js"), "x");
    writeFileSync(join(plugin, "starter", "dist", "i.js"), "x");
    cpSync(join(PLUGIN, "scripts"), join(plugin, "scripts"), { recursive: true });
    const script = join(plugin, "scripts", "creer-projet.mjs");
    expect(creer(script, "neuf").sortie).toContain("1 fichiers copiés");
    expect(fichiers(join(tmp.chemin, "neuf"))).toEqual(["src/a.ts"]);
    expect(existsSync(join(tmp.chemin, "neuf", "node_modules"))).toBe(false);
    expect(existsSync(join(tmp.chemin, "neuf", "dist"))).toBe(false);
    expect(creer(script, join(plugin, "starter", "dedans")).code).toBe(1);
    // Même dossier atteint par un lien (sous macOS, /var est un lien vers /private/var).
    symlinkSync(plugin, join(tmp.chemin, "lien"), "junction");
    expect(creer(script, join(tmp.chemin, "lien", "starter", "dedans")).code).toBe(1);
    expect(existsSync(join(plugin, "starter", "dedans"))).toBe(false);
  });
});

const KITS = [
  { skill: "kits-formation-agent/skills/installer-kit/SKILL.md", source: "kits-formation-agent/kits/j3/kit-vault", cible: "kit" },
  { skill: "kits-formation-agent/skills/installer-kit/SKILL.md", source: "kits-formation-agent/kits/j5/kit", cible: "kit" },
  { skill: "kit-nod/skills/installer-kit-nod/SKILL.md", source: "kit-nod/kit", cible: "kit-nod" },
];

/** Chaque terminal possible sur ce système, avec le bloc du SKILL.md qui le concerne. */
const TERMINAUX: { nom: string; langage: string; lancer: (commande: string, cwd: string) => ReturnType<typeof lancer>; reussi: (code: number) => boolean }[] = [
  { nom: WINDOWS ? "Git Bash" : "sh", langage: "bash", lancer: (c, cwd) => lancer([trouverSh(), "-c", c], { cwd }), reussi: (code) => code === 0 },
];
if (WINDOWS) {
  const robocopy = (code: number) => code < 8;
  for (const nom of ["powershell", "pwsh"]) {
    if (Bun.which(nom)) {
      TERMINAUX.push({ nom, langage: "powershell", lancer: (c, cwd) => lancer([nom, "-NoProfile", "-Command", `${c}\nexit $LASTEXITCODE`], { cwd }), reussi: robocopy });
    }
  }
  TERMINAUX.push({
    nom: "cmd",
    langage: "powershell",
    lancer: (c, cwd) => {
      writeFileSync(join(cwd, "..", "essai.cmd"), `@chcp 65001 >nul\r\n@${c}\r\n`);
      return lancer(["cmd", "/d", "/c", "..\\essai.cmd"], { cwd });
    },
    reussi: robocopy,
  });
}

for (const terminal of TERMINAUX) {
  describe(`commande de copie des kits, ${terminal.nom}`, () => {
    for (const kit of KITS) {
      test(`${kit.source} vers ${kit.cible}/`, () => {
        // La source passe aussi par un chemin difficile, comme un compte Windows au nom accentué.
        const source = join(tmp.chemin, "cache du plugin", "source");
        cpSync(join(RACINE, kit.source), source, { recursive: true });
        const travail = join(tmp.chemin, "mon dossier");
        mkdirSync(travail);
        const [bloc, ...autres] = blocs(lire(kit.skill), terminal.langage);
        expect(bloc).toContain("<source>");
        expect(autres).toEqual([]);
        const commande = bloc!.replaceAll("<source>", terminal.langage === "bash" ? source.replaceAll("\\", "/") : source);

        const premier = terminal.lancer(commande, travail);
        expect(terminal.reussi(premier.code), premier.sortie).toBe(true);
        const attendus = fichiers(source);
        expect(fichiers(join(travail, kit.cible))).toEqual(attendus);

        // Deuxième passage : une note modifiée reste, un fichier disparu revient.
        const [modifie, supprime] = [attendus[0]!, attendus.at(-1)!];
        writeFileSync(join(travail, kit.cible, modifie), "mes notes à moi");
        const contenu = readFileSync(join(travail, kit.cible, supprime), "utf8");
        writeFileSync(join(travail, kit.cible, "perso.md"), "à garder");
        unlinkSync(join(travail, kit.cible, supprime));
        terminal.lancer(commande, travail);
        expect(readFileSync(join(travail, kit.cible, modifie), "utf8")).toBe("mes notes à moi");
        expect(readFileSync(join(travail, kit.cible, supprime), "utf8")).toBe(contenu);
        expect(readFileSync(join(travail, kit.cible, "perso.md"), "utf8")).toBe("à garder");
      });
    }
  });
}
