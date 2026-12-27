/** Cohérence du dépôt : versions, licences, liens et textes. */
import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { blocs, fichiers, lire, RACINE } from "./outils";

type Manifeste = { name: string; version: string; description: string; license?: string; skills?: string };
const json = <T>(chemin: string): T => JSON.parse(lire(chemin)) as T;
const marketplace = json<{ plugins: (Manifeste & { source: string })[] }>(".claude-plugin/marketplace.json");
const PLUGINS = marketplace.plugins.map((p) => p.name);

const BINAIRES = new Set([".jpg", ".png", ".glb", ".webp", ".ktx2", ".woff2"]);
const textes = fichiers(RACINE).filter((f) => !BINAIRES.has(extname(f)));
const markdowns = textes.filter((f) => f.endsWith(".md"));

describe("manifestes", () => {
  test("les deux marketplaces listent les mêmes plugins, chacun dans son dossier", () => {
    const codex = json<{ plugins: { name: string; source: { path: string } }[] }>(".agents/plugins/marketplace.json");
    expect(codex.plugins.map((p) => p.name)).toEqual(PLUGINS);
    for (const p of marketplace.plugins) expect(p.source).toBe(`./${p.name}`);
    for (const p of codex.plugins) expect(p.source.path).toBe(`./${p.name}`);
  });

  test.each(PLUGINS)("%s : même version partout, inscrite au CHANGELOG", (nom) => {
    const claude = json<Manifeste>(`${nom}/.claude-plugin/plugin.json`);
    const codex = json<Manifeste>(`${nom}/.codex-plugin/plugin.json`);
    expect(claude.name).toBe(nom);
    expect(codex.name).toBe(nom);
    expect(codex.version).toBe(claude.version);
    expect(codex.description).toBe(claude.description);
    expect(marketplace.plugins.find((p) => p.name === nom)!.version).toBe(claude.version);
    expect(lire("CHANGELOG.md")).toContain(`### ${nom} ${claude.version}\n`);
  });

  test("le starter porte la version de son plugin, image Docker comprise", () => {
    const { version } = json<Manifeste>("starter-interface-custom/.claude-plugin/plugin.json");
    expect(json<Manifeste>("starter-interface-custom/starter/package.json").version).toBe(version);
    expect(lire("starter-interface-custom/starter/compose.yaml")).toContain(`image: interface-agent:${version}\n`);
  });

  test("le kit Nod vise une seule version de Nod", () => {
    const version = /Version visée : \*\*Nod v([\d.]+)\*\*/.exec(lire("kit-nod/kit/README.md"))![1]!;
    for (const f of ["README.md", "kit-nod/kit/.env.example", "kit-nod/kit/bureau.md", "kit-nod/kit/compose.override.yaml", "kit-nod/kit/sauvegarder-nod.sh", "kit-nod/kit/verifier-nod.sh"]) {
      expect(/Nod \(?v([\d.]+\d)/.exec(lire(f))?.[1], f).toBe(version);
    }
    expect(lire(".github/workflows/ci.yml")).toContain(`NOD_TAG: nod-v${version}\n`);
    expect(lire("kit-nod/skills/installer-kit-nod/SKILL.md")).toContain(`récupéré Nod au tag \`nod-v${version}\``);
    expect(marketplace.plugins.find((p) => p.name === "kit-nod")!.description).toContain(`Nod v${version} `);
  });
});

describe("licences", () => {
  test.each(["kits-formation-agent", "kit-nod", "starter-interface-custom", "starter-interface-custom/starter"])("%s contient la licence du dépôt", (dossier) => {
    expect(lire(dossier, "LICENSE")).toBe(lire("LICENSE"));
  });

  test("llm-wiki garde la licence MIT et le crédit de Nous Research, et signale la modification", () => {
    const licence = lire("llm-wiki/LICENSE");
    expect(licence).toContain("MIT License");
    expect(licence).toContain("Copyright (c) 2025 Nous Research");
    expect(json<Manifeste>("llm-wiki/.claude-plugin/plugin.json").license).toBe("MIT");
    expect(lire("llm-wiki/README.md")).toContain("a été modifié");
    expect(lire("llm-wiki/skills/llm-wiki/SKILL.md")).toContain("Modified: long dashes replaced");
  });
});

describe("textes", () => {
  test("aucun tiret cadratin ni demi-cadratin", () => {
    expect(textes.filter((f) => /[\u2013\u2014]/.test(lire(f)))).toEqual([]);
  });

  test("aucun chemin de compte personnel, aucune adresse e-mail, aucun serveur réel", () => {
    const traces = /[A-Za-z]:[\\/]+(?:Users|Projets)[\\/ ]|\/(?:Users|home)\/(?!bun\b)[a-z][\w.-]*\/|[\w.+-]+@(?:gmail|outlook|hotmail|icloud|yahoo)\.|\bsrv\d+\.|\.hstgr\.cloud/i;
    expect(textes.filter((f) => f !== "tests/depot.test.ts" && traces.test(lire(f)))).toEqual([]);
  });

  test("aucun && dans un bloc de commandes : PowerShell 5.1 le refuse", () => {
    const fautifs = markdowns.filter((f) => ["bash", "powershell", "sh"].some((l) => blocs(lire(f), l).some((b) => b.includes("&&"))));
    expect(fautifs).toEqual([]);
  });

  test("les liens relatifs et les fichiers cités dans les skills existent", () => {
    const absents = markdowns.flatMap((f) =>
      [...lire(f).matchAll(/\]\((?!https?:|#|mailto:)([^)\s]+)\)/g)]
        .map(([, lien]) => decodeURI(lien!.split("#")[0]!))
        .filter((lien) => !existsSync(join(RACINE, dirname(f), lien)))
        .map((lien) => `${f} : ${lien}`),
    );
    expect(absents).toEqual([]);
  });

  test("chaque skill porte le nom de son dossier et une description", () => {
    const skills = fichiers(RACINE).filter((f) => f.endsWith("/SKILL.md"));
    expect(skills.length).toBe(PLUGINS.length);
    for (const f of skills) {
      const entete = /^---\n([\s\S]*?)\n---\n/.exec(lire(f))?.[1] ?? "";
      expect(/^name: (.+)$/m.exec(entete)?.[1], f).toBe(dirname(f).split("/").at(-1)!);
      expect(/^description: .{40,}/m.test(entete), f).toBe(true);
    }
  });
});
