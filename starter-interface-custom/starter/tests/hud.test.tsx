import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { etatInitial, reduire } from "../src/client/etat";
import { allure } from "../src/client/hud/allure";
import { Cadran } from "../src/client/hud/Cadran";
import { CockpitHud } from "../src/client/hud/CockpitHud";
import { Etapes } from "../src/client/hud/Etapes";
import { echelleTour } from "../src/client/hud/geometrie";
import { Jetons } from "../src/client/hud/Jetons";
import { PanneauAgent } from "../src/client/hud/PanneauAgent";
import { telemetrie } from "../src/client/telemetrie";
import { etatPresence, type Presence } from "../src/client/presence";
import { BandeauSante } from "../src/client/composants/Instruments";

const rendre = (el: React.ReactElement) => renderToStaticMarkup(el).replaceAll("&#x27;", "'");

function runHeure() {
  let e = reduire(etatInitial("s-12345678"), { type: "envoi", texte: "Quelle heure est-il ?", id: "r1", a: 1_000 });
  e = reduire(e, { type: "evenement", evenement: { type: "tool.started", outil: "terminal", apercu: "date", appelId: "c" }, a: 4_100 });
  e = reduire(e, { type: "evenement", evenement: { type: "tool.completed", outil: "terminal", duree: 0.05, erreur: false, appelId: "c" }, a: 4_150 });
  e = reduire(e, { type: "evenement", evenement: { type: "message.delta", delta: "Il est 8 h 41." }, a: 4_550 });
  return reduire(
    e,
    {
      type: "evenement",
      evenement: {
        type: "run.completed",
        sortie: "Il est 8 h 41.",
        usage: { entree: 19_400, sortie: 50, total: 19_450, cacheLu: 18_000, cacheEcrit: 0 },
        modele: null,
        fournisseur: null,
      },
      a: 4_800,
    },
  );
}

describe("HUD : le cockpit plein écran", () => {
  {
    test("premier affichage : marque, STOP éteint, présence muette, légende du cadran, rien de secret", () => {
      const html = rendre(<CockpitHud />);
      expect(html).toContain("1 tour = 10 s");
      expect(html).toContain("Le comptoir");
      expect(html).toContain("STOP, aucun run à arrêter");
      expect(html).toContain('aria-label="Présence de l\'agent"');
      expect(html).toContain('aria-pressed="false"');
      expect(html).toMatch(/<canvas[^>]*aria-hidden="true"/);
      expect(html).not.toMatch(/HERMES_API_KEY|Bearer/);
    });
  }

  test("chaque état de présence a son allure ; l'accord bat, l'arrêt et le hors ligne s'éteignent", () => {
    const etats: Presence[] = ["eveil", "veille", "reflechit", "outil", "ecrit", "attend", "ecoute", "parle", "arret", "erreur", "hors_ligne"];
    for (const p of etats) {
      const a = allure(p);
      expect(a.energie).toBeGreaterThanOrEqual(0);
      expect(a.energie).toBeLessThanOrEqual(1);
    }
    expect(allure("attend").pouls).toBe(true);
    expect(allure("outil").energie).toBeGreaterThan(allure("reflechit").energie);
    expect(allure("hors_ligne").energie).toBeLessThan(0.1);
    expect(allure("arret").energie).toBeLessThan(0.1);
  });

  test("les étapes s'écrivent en clair, avec leur durée et l'aperçu de l'outil", () => {
    const run = runHeure().runs[0]!;
    const html = rendre(<Etapes tele={telemetrie(run, 10_000)} />);
    expect(html).toContain("Préparation et modèle");
    expect(html).toContain("3,1 s");
    expect(html).toContain("Lance une commande");
    expect(html).toContain("Modèle, appel 2");
    expect(html).toContain("2 appels");
    expect(html).toContain(">date<");
  });

  test("cadran : un secteur par étape, onde à chaque outil, verrou à la fin, muet pour les lecteurs d'écran", () => {
    const tele = telemetrie(runHeure().runs[0]!, 10_000);
    const cadran = rendre(<Cadran tele={tele} actif={false} outilsLances={1} verrou="r1-4800" />);
    expect(cadran.match(/class="secteur /g)?.length).toBe(tele.etapes.length);
    expect(cadran).toContain('aria-hidden="true"');
    expect(cadran).toContain('class="onde-outil"');
    expect(cadran).toContain('class="verrou"');
    expect(cadran).toContain(">2,5<");
    expect([echelleTour(3_800), echelleTour(12_000), echelleTour(50_000), echelleTour(100_000)]).toEqual([10, 30, 60, 120]);
  });

  test("jetons : entrée avec la part en cache, sortie, débit ; rien d'inventé pendant le run", () => {
    const fin = rendre(
      <Jetons usage={{ entree: 19_400, sortie: 50, total: 19_450, cacheLu: 18_000, cacheEcrit: 0 }} partCache={0.928} jetonsParSeconde={200} enCours={false} />,
    );
    expect(fin).toContain("19\u202f400");
    expect(fin).toContain("93 % en cache");
    expect(fin).toContain("200/s");
    expect(rendre(<Jetons usage={null} partCache={null} jetonsParSeconde={null} enCours />)).toContain("en attente de la fin");
  });

  test("panneau de l'agent : outils chargés en texte (jamais en HTML), outil en cours allumé", () => {
    const html = renderToStaticMarkup(
      <PanneauAgent
        sante={{ hermes: "ok", latenceMs: 3 }}
        modele={null}
        reponseRecue
        outils={{ groupes: [{ nom: "<b>piège</b>", actif: true, outils: ["terminal", "<img src=x onerror=alert(1)>"] }], total: 2 }}
        enCours={["terminal"]}
        tokensConversation={19_450}
      />,
    );
    expect(html).toContain("&lt;b&gt;piège&lt;/b&gt;");
    expect(html).not.toContain("<img src=x");
    expect(html).toContain('class="outil-allume">terminal');
    expect(html).toContain("non indiqué par Hermes");
  });

  test("recette U5 : sans champ de cache dans run.completed, « cache non fourni par Hermes », jamais 0 %", () => {
    const usage = { entree: 19_400, sortie: 210, total: 19_610, cacheLu: null, cacheEcrit: null };
    const html = rendre(<Jetons usage={usage} partCache={null} jetonsParSeconde={null} enCours={false} />);
    expect(html).toContain("cache non fourni par Hermes");
    expect(html).not.toContain("% en cache");
    let e = reduire(etatInitial("s-12345678"), { type: "envoi", texte: "x", id: "r1", a: 0 });
    e = reduire(e, { type: "evenement", evenement: { type: "run.completed", sortie: "ok", usage, modele: null, fournisseur: null }, a: 1_000 });
    expect(telemetrie(e.runs[0]!, 2_000).partCache).toBeNull();
  });

  test("recette U4 : outils illisibles, le panneau le dit et propose de réessayer", () => {
    const html = rendre(
      <PanneauAgent
        sante={{ hermes: "ok", latenceMs: 3 }}
        modele={null}
        reponseRecue={false}
        outils={null}
        etatOutils="erreur"
        surRecharger={() => undefined}
        enCours={[]}
        tokensConversation={null}
      />,
    );
    expect(html).toContain("Liste indisponible : Hermes a répondu par une erreur.");
    expect(html).toContain(">Réessayer<");
    expect(html).toContain('role="alert"');
    expect(html).not.toContain("La liste arrive quand Hermes répond.");
  });

  test("recette U11 : clé refusée, panneau, présence et bandeau le disent", () => {
    const html = rendre(
      <PanneauAgent sante={{ hermes: "cle_refusee", latenceMs: 4 }} modele={null} reponseRecue={false} outils={null} enCours={[]} tokensConversation={null} />,
    );
    expect(html).toContain("Refuse la clé");
    expect(html).not.toContain("En ligne");
    // Recette U13 : la liste n'est pas demandée quand la clé est refusée ; le panneau le dit.
    expect(html).toContain("Liste indisponible tant que Hermes refuse la clé.");
    expect(html).not.toContain("La liste arrive quand Hermes répond.");
    expect(etatPresence(etatInitial("s-12345678"), { ecoute: false, parle: false }, "cle_refusee")).toMatchObject({
      presence: "hors_ligne",
      texte: "Hermes refuse la clé",
    });
    const bandeau = rendre(<BandeauSante raison="cle_refusee" surReverifier={() => undefined} />);
    expect(bandeau).toContain("Hermes refuse la clé de l");
    expect(bandeau).not.toContain("HERMES_API_KEY");
  });
});
