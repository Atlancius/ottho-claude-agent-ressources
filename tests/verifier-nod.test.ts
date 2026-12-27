/** verifier-nod.sh avec un faux curl : seul un vrai refus ou un vrai silence prouve que le port 4310 est fermé. */
import { afterEach, beforeEach, describe, expect, setDefaultTimeout, test } from "bun:test";
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { delimiter, join } from "node:path";
import { dossierTemporaire, lancer, RACINE, trouverSh } from "./outils";

const SCRIPT = join(RACINE, "kit-nod", "kit", "verifier-nod.sh");
const DOMAINE = "nod.exemple.test";
const JETON = "jeton-factice-du-test";

/** Répond selon l'adresse demandée et note ses arguments ; -H @- lit l'en-tête sur l'entrée standard. */
const FAUX_CURL = `#!/bin/sh
printf '%s\\n' "$*" >> "$JOURNAL"
for a in "$@"; do adresse=$a; done
case "$*" in
  *"-H @-"*) IFS= read -r entete; printf '%s' "$entete" > "$JOURNAL.entete"; printf '%s' "$REPONSE_JETON"; exit 0 ;;
esac
case "$adresse" in
  *:4310/) exit "$SORTIE_4310" ;;
  *) printf '%s' "$CODE_HTTPS"; [ "$CODE_HTTPS" = 000 ] && exit 6; exit 0 ;;
esac
`;

// PowerShell et Git Bash mettent parfois plusieurs secondes à démarrer sur une machine de CI.
setDefaultTimeout(60_000);

let tmp: ReturnType<typeof dossierTemporaire>;
beforeEach(() => {
  tmp = dossierTemporaire();
  mkdirSync(join(tmp.chemin, "bin"));
  writeFileSync(join(tmp.chemin, "bin", "curl"), FAUX_CURL);
  chmodSync(join(tmp.chemin, "bin", "curl"), 0o755);
});
afterEach(() => tmp.nettoyer());

function verifier(args: string[], faux: { https?: string; port?: number; jeton?: string } = {}) {
  const sh = trouverSh();
  const journal = join(tmp.chemin, "appels.txt");
  writeFileSync(journal, "");
  const r = lancer([sh, SCRIPT, ...args], {
    cwd: tmp.chemin,
    env: {
      PATH: [join(tmp.chemin, "bin"), join(sh, ".."), process.env.PATH].join(delimiter),
      JOURNAL: "appels.txt",
      CODE_HTTPS: faux.https ?? "401",
      SORTIE_4310: String(faux.port ?? 7),
      REPONSE_JETON: faux.jeton ?? '{"ok":true}',
    },
  });
  return { ...r, appels: readFileSync(journal, "utf8") };
}

describe("verifier-nod.sh", () => {
  test.each([
    [7, "connexion refusée"],
    [28, "aucune réponse"],
  ])("port 4310, curl %i : fermé, tout est conforme", (port, texte) => {
    const r = verifier([DOMAINE], { port });
    expect(r.sortie).toContain(texte);
    expect(r.sortie).toContain("Tout est conforme.");
    expect(r.code).toBe(0);
  });

  test.each([
    [0, "répond depuis l'extérieur"],
    [52, "répond depuis l'extérieur"],
    [56, "répond depuis l'extérieur"],
    [6, "contrôle impossible"],
    [5, "contrôle impossible"],
    [127, "contrôle impossible"],
  ])("port 4310, curl %i : échec", (port, texte) => {
    const r = verifier([DOMAINE], { port });
    expect(r.sortie).toContain(texte);
    expect(r.sortie).not.toContain("Tout est conforme.");
    expect(r.code).toBe(1);
  });

  test.each(["000", "200", "403", "404", "502", "500"])("HTTPS sans jeton, code %s : échec", (https) => {
    const r = verifier([DOMAINE], { https });
    expect(r.sortie).toContain("1 contrôle(s) en échec.");
    expect(r.code).toBe(1);
  });

  test("--ip vise le VPS pour le port 4310, le domaine pour HTTPS, sans proxy", () => {
    const r = verifier([DOMAINE, "--ip", "203.0.113.10"]);
    expect(r.code).toBe(0);
    expect(r.appels).toContain(`https://${DOMAINE}/api/health`);
    expect(r.appels).toContain("--noproxy * -o /dev/null http://203.0.113.10:4310/");
    expect(r.appels).not.toContain(`http://${DOMAINE}:4310/`);
  });

  test("--avec-jeton passe le jeton par l'entrée standard, jamais à l'écran ni en argument", () => {
    writeFileSync(join(tmp.chemin, ".env"), `NOD_DOMAIN=${DOMAINE}\nNOD_AUTH_TOKEN=${JETON}\n`);
    const r = verifier([DOMAINE, "--avec-jeton"]);
    expect(r.code).toBe(0);
    expect(readFileSync(join(tmp.chemin, "appels.txt.entete"), "utf8")).toBe(`Authorization: Bearer ${JETON}`);
    expect(r.sortie + r.appels).not.toContain(JETON);
    expect(verifier([DOMAINE, "--avec-jeton"], { jeton: "non autorisé" }).code).toBe(1);
  });

  test("sans .env, --avec-jeton échoue ; sans domaine ou avec une option inconnue, l'usage s'affiche", () => {
    expect(verifier([DOMAINE, "--avec-jeton"]).code).toBe(1);
    for (const args of [[], [DOMAINE, "--ip"], [DOMAINE, "--inconnu"]]) {
      const r = verifier(args);
      expect(r.code).not.toBe(0);
      expect(r.sortie).toContain("Usage :");
      expect(r.appels).toBe("");
    }
  });
});
