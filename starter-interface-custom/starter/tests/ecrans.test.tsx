import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Journal } from "../src/client/composants/Journal";
import { Presence } from "../src/client/composants/Presence";
import { Raccourcis } from "../src/client/composants/Raccourcis";
import { Voix } from "../src/client/composants/Voix";
import { etatPresence } from "../src/client/presence";
import { texteAnnonce } from "../src/client/composants/Annonce";
import { BoutonStop } from "../src/client/composants/BoutonStop";
import { CarteValidation } from "../src/client/composants/CarteValidation";
import { Fil, SUGGESTIONS, etiquetteAgent } from "../src/client/composants/Fil";
import { BandeauSante, Marque } from "../src/client/composants/Instruments";
import { MARQUE } from "../src/client/marque";
import { ListeRuns } from "../src/client/composants/ListeRuns";
import { Saisie } from "../src/client/composants/Saisie";
import { avecCoupures } from "../src/client/composants/Coupures";
import { Etapes } from "../src/client/hud/Etapes";
import { PanneauAgent } from "../src/client/hud/PanneauAgent";
import { telemetrie } from "../src/client/telemetrie";
import { etatInitial, modeleConnu, reduire, reponseRecue, type Etat, type Message, type Run } from "../src/client/etat";
import { formatNombre } from "../src/client/format";
import { consequenceCommande, expliquerErreur, libelleOutil } from "../src/client/libelles";
import { dureeOutil } from "../src/client/format";

/**
 * Les écrans du cockpit, rendus en HTML sans navigateur : chaque état a son dessin,
 * et le texte venu de l'agent reste du texte.
 */

const rendre = (el: React.ReactElement) => renderToStaticMarkup(el);
const rien = () => undefined;
const sansEntites = (html: string) => html.replaceAll("&#x27;", "'").replaceAll("&quot;", '"');

const unRun = (p: Partial<Run> = {}): Run => ({
  id: "r1",
  hermesId: "run_1",
  question: "Prépare les commandes de Noël",
  statut: "en_cours",
  debut: 1_000,
  fin: null,
  outils: [],
  usage: null,
  modele: null,
  fournisseur: null,
  erreur: null,
  repris: false,
  journal: [],
  accepte: null,
  premierTexte: null,
  accords: [],
  ...p,
});

const msg = (p: Partial<Message>): Message => ({ id: "m", run: "r1", role: "agent", texte: "", statut: "fini", ...p });

const fil = (messages: Message[], runs: Run[], envoiBloque: string | null = null) =>
  sansEntites(
    rendre(
      <Fil
        messages={messages}
        runs={runs}
        envoiBloque={envoiBloque}
        surSuggestion={rien}
      />,
    ),
  );

describe("conversation", () => {
  test("vide : un accueil et trois demandes d'exemple cliquables", () => {
    const html = fil([], []);
    for (const s of SUGGESTIONS) expect(html).toContain(s);
    expect(html.match(/<button/g)?.length).toBe(3);
  });

  test("Hermes injoignable : les exemples sont désactivés", () => {
    const html = fil([], [], "Hermes est injoignable.");
    expect(html.match(/disabled/g)?.length).toBe(3);
  });

  test("le texte de l'agent est échappé, jamais interprété", () => {
    const piege = `<img src=x onerror="alert(1)"><script>alert(2)</script>`;
    const html = rendre(
      <Fil messages={[msg({ texte: piege })]} runs={[unRun()]} envoiBloque={null} surSuggestion={rien} />,
    );
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<script");
    expect(html).toContain("&lt;img src=x");
  });

  test("l'étiquette dit ce que fait l'agent : réfléchit, outil, accord, écrit, arrêt", () => {
    const enCours = msg({ statut: "en_cours" });
    expect(etiquetteAgent(enCours, unRun())).toBe("réfléchit");
    expect(etiquetteAgent(enCours, unRun({ outils: [{ cle: "a", nom: "terminal", apercu: "", etat: "en_cours", duree: null, debut: 1, attenteDepuis: null }] }))).toBe(
      "lance une commande",
    );
    expect(etiquetteAgent(enCours, unRun({ statut: "attente_validation" }))).toBe("attend ton accord");
    expect(etiquetteAgent(msg({ statut: "en_cours", texte: "Pour" }), unRun())).toBe("écrit");
    expect(etiquetteAgent(msg({ statut: "arrete" }), unRun({ statut: "arrete" }))).toBe("arrêté");
    expect(etiquetteAgent(msg({ statut: "fini", texte: "ok" }), unRun({ statut: "fini" }))).toBe("");
  });

  test("les lignes vides en tête d'une réponse ne s'affichent pas", () => {
    const html = fil([msg({ texte: "\n\nLa commande n'a pas été exécutée." })], [unRun({ statut: "fini", fin: 2_000 })]);
    expect(html).toContain('<p class="texte">La commande');
  });

  test("réponse en attente : indicateur et texte pour lecteur d'écran", () => {
    const html = fil([msg({ texte: "", statut: "en_cours" })], [unRun()], "L'agent travaille.");
    expect(html).toContain("L'agent prépare sa réponse.");
    expect(html).toContain("réfléchit");
  });

  test("arrêté par STOP : la réponse le dit et rappelle que le déjà fait reste fait", () => {
    const html = fil([msg({ texte: "Ligne 1", statut: "arrete" })], [unRun({ statut: "arrete", fin: 2_000 })]);
    expect(html).toContain("Arrêté à ta demande");
  });

  test("erreur d'un run : cause expliquée en français, texte brut replié, pas de « Réessayer » inutile", () => {
    const run = unRun({ statut: "erreur", fin: 5_000, erreur: "Hermes is not connected to any AI provider yet." });
    const html = fil([msg({ statut: "erreur" })], [run]);
    expect(html).toContain("Aucun modèle n'est branché sur Hermes");
    expect(html).toContain("<details");
    expect(html).toContain("Hermes is not connected to any AI provider yet.");
    expect(html).not.toContain("Réessayer cette demande");
    const coupure = unRun({ statut: "erreur", fin: 5_000, erreur: "Connexion au flux perdue. Relance ta demande." });
    expect(fil([msg({ statut: "erreur" })], [coupure])).toContain("Réessayer cette demande");
  });

});

describe("contrôle : STOP et validation", () => {
  test("STOP toujours affiché : éteint au repos, rouge pendant un run, Échap seulement au clavier", () => {
    const repos = rendre(<BoutonStop actif={false} arretDemande={false} surStop={rien} taille="petit" />);
    expect(repos).toContain("disabled");
    expect(repos).toContain("aucun run à arrêter");
    const actif = rendre(<BoutonStop actif arretDemande={false} surStop={rien} />);
    expect(actif).not.toContain("disabled");
    expect(actif).toContain('aria-keyshortcuts="Escape"');
    expect(actif).toContain("Échap");
    expect(rendre(<BoutonStop actif arretDemande={false} surStop={rien} avecTouche={false} />)).not.toContain("Échap");
    expect(rendre(<BoutonStop actif arretDemande surStop={rien} />)).toContain("Arrêt demandé");
  });

  test("validation : « refuser » puis « une fois », jamais « toujours », commande en texte brut", () => {
    const html = rendre(
      <CarteValidation
        validation={{ requestId: "r", commande: "rm -rf /tmp/x && echo <b>", description: "Suppression récursive", choix: ["once", "deny"], envoyee: false }}
        surChoix={rien}
      />,
    );
    expect(html.indexOf("Refuser")).toBeLessThan(html.indexOf("Autoriser une fois"));
    expect(html).not.toMatch(/<button[^>]*>[^<]*Toujours/);
    expect(html).toContain("&lt;b&gt;");
    expect(html).toContain('tabindex="-1"');
  });

  test("validation envoyée : boutons désactivés, l'agent reprend", () => {
    const html = sansEntites(
      rendre(<CarteValidation validation={{ requestId: null, commande: "ls", description: "", choix: ["once", "deny"], envoyee: true }} surChoix={rien} />),
    );
    expect(html.match(/disabled/g)?.length).toBe(2);
    expect(html).toContain("Réponse envoyée");
  });

  test("saisie : la raison du blocage est écrite, Envoyer désactivé", () => {
    const html = sansEntites(
      rendre(
        <Saisie brouillon="Bonjour" envoiBloque="Hermes est injoignable." clavier surBrouillon={rien} surEnvoi={rien} />,
      ),
    );
    expect(html).toContain("Hermes est injoignable.");
    expect(html).toMatch(/<button type="submit" class="envoyer" disabled/);
  });
});

describe("instruments et historique", () => {
  test("marque : les noms réglés dans marque.ts, en titre de page", () => {
    const html = rendre(<Marque />);
    expect(html).toMatch(/^<h1[^>]*>/);
    expect(html).toContain(MARQUE.nom);
    expect(html).toContain(MARQUE.organisation);
  });

  test("santé, modèle et jetons de l'agent : en clair, ou expliqués quand on ne les a pas encore", () => {
    const vide = sansEntites(
      rendre(
        <PanneauAgent sante={{ hermes: "injoignable", latenceMs: null }} modele={null} reponseRecue={false} outils={null} enCours={[]} tokensConversation={null} />,
      ),
    );
    expect(vide).toContain("Injoignable");
    expect(vide).toContain("connu après la première réponse");
    expect(vide).toContain("aucun pour l'instant");
    const plein = rendre(
      <PanneauAgent
        sante={{ hermes: "ok", latenceMs: 12 }}
        modele={{ modele: "faux-hermes-1", fournisseur: "local" }}
        reponseRecue
        outils={null}
        enCours={[]}
        tokensConversation={4573}
      />,
    );
    expect(plein).toMatch(/<span role="status">En ligne<\/span><span class="mesure-sous">12 ms/);
    expect(plein).toContain("faux-hermes-1");
    expect(plein).toContain(formatNombre(4573));
  });

  test("un outil inconnu garde seulement son nom dans les étapes", () => {
    expect(libelleOutil("outil_maison")).toBeNull();
    const run = unRun({ statut: "fini", fin: 3_000, outils: [{ cle: "a", nom: "outil_maison", apercu: "", etat: "ok", duree: 1, debut: 1_000, attenteDepuis: null }] });
    expect(rendre(<Etapes tele={telemetrie(run, 0)} />)).toContain("outil_maison");
  });

  test("Hermes injoignable : une phrase simple, le détail technique replié, un bouton pour revérifier", () => {
    const html = sansEntites(rendre(<BandeauSante surReverifier={rien} />));
    expect(html).toContain("L'agent ne répond pas pour l'instant.");
    expect(html).toContain("<details");
    expect(html).toContain("HERMES_URL");
    expect(html).toContain("Revérifier");
  });

  test("liste des demandes : vide expliquée, puis un lien par demande vers sa réponse", () => {
    expect(sansEntites(rendre(<ListeRuns runs={[]} maintenant={0} choisi={null} surChoisir={rien} />))).toContain("Aucune demande pour l'instant");
    const html = rendre(<ListeRuns runs={[unRun({ statut: "arrete", fin: 2_700 })]} maintenant={0} choisi="r1" surChoisir={rien} />);
    expect(html).toContain('href="#msg-r1"');
    expect(html).toContain('aria-current="true"');
    expect(html).toContain("Arrêté");
    expect(html).toContain("1,7 s");
  });

  test("annonces pour lecteur d'écran : une par étape, pas à chaque mot", () => {
    let e: Etat = reduire(etatInitial("s-12345678"), { type: "envoi", texte: "x", id: "r1", a: 1 });
    expect(texteAnnonce(e)).toBe("L'agent travaille.");
    e = reduire(e, {
      type: "evenement",
      evenement: { type: "approval.request", commande: "rm", description: "", choix: ["once", "deny"], requestId: null },
    });
    expect(texteAnnonce(e)).toContain("demande ton accord");
    e = reduire(e, { type: "evenement", evenement: { type: "run.cancelled" }, a: 5 });
    expect(texteAnnonce(e)).toBe("Run arrêté.");
  });
});

describe("présence de l'agent (la braise)", () => {
  const repos = { ecoute: false, parle: false };
  const envoye = () => reduire(etatInitial("s-12345678"), { type: "envoi", texte: "x", id: "r1", a: 1 });

  test("chaque état du run donne un état de braise et une phrase", () => {
    expect(etatPresence(etatInitial("s-12345678"), repos, "verification")).toMatchObject({ presence: "eveil" });
    expect(etatPresence(etatInitial("s-12345678"), repos, "ok")).toMatchObject({ presence: "veille", texte: "Prêt" });
    expect(etatPresence(etatInitial("s-12345678"), repos, "injoignable")).toMatchObject({ presence: "hors_ligne" });
    let e = envoye();
    expect(etatPresence(e, repos, "ok")).toMatchObject({ presence: "reflechit", texte: "Je réfléchis" });
    e = reduire(e, { type: "evenement", evenement: { type: "tool.started", outil: "terminal", apercu: "date", appelId: "a" }, a: 2 });
    expect(etatPresence(e, repos, "ok")).toEqual({ presence: "outil", texte: "Lance une commande", outils: 1 });
    e = reduire(e, {
      type: "evenement",
      evenement: { type: "approval.request", commande: "rm", description: "", choix: ["once", "deny"], requestId: null },
    });
    expect(etatPresence(e, repos, "ok")).toMatchObject({ presence: "attend", texte: "J'attends ton accord" });
    e = reduire(e, { type: "arret_demande" });
    expect(etatPresence(e, repos, "ok").presence).toBe("attend");
    e = reduire(e, { type: "evenement", evenement: { type: "run.cancelled" }, a: 3 });
    expect(etatPresence(e, repos, "ok")).toMatchObject({ presence: "arret", texte: "Arrêté à ta demande" });
  });

  test("la voix passe avant le repos : écoute, puis lecture de la réponse", () => {
    expect(etatPresence(etatInitial("s-12345678"), { ecoute: true, parle: false }, "ok").presence).toBe("ecoute");
    expect(etatPresence(etatInitial("s-12345678"), { ecoute: false, parle: true }, "ok").presence).toBe("parle");
  });

  test("la braise est muette pour les lecteurs d'écran, l'état est écrit à côté", () => {
    const html = sansEntites(rendre(<Presence vue={{ presence: "attend", texte: "J'attends ton accord", outils: 2 }} taille="grande" />));
    expect(html).toMatch(/<svg class="presence-orbe"[^>]*aria-hidden="true"/);
    expect(html).toContain("presence attend grande");
    expect(html).toContain("J'attends ton accord");
    expect(html.match(/class="satellite"/g)?.length).toBe(2);
  });

});

describe("journal, voix et raccourcis", () => {
  test("le journal horodate chaque étape du run, dans l'ordre, en mots simples", () => {
    let e = reduire(etatInitial("s-12345678"), { type: "envoi", texte: "x", id: "r1", a: Date.UTC(2026, 11, 21, 8, 0, 0) });
    e = reduire(e, { type: "evenement", evenement: { type: "tool.started", outil: "terminal", apercu: "date", appelId: "a" }, a: 2 });
    e = reduire(e, { type: "evenement", evenement: { type: "tool.completed", outil: "terminal", duree: 0.05, erreur: false, appelId: "a" }, a: 3 });
    e = reduire(e, { type: "evenement", evenement: { type: "run.completed", sortie: "ok" }, a: 4 });
    const journal = e.runs[0]?.journal ?? [];
    expect(journal.map((l) => l.genre)).toEqual(["demande", "outil", "outil_fin", "fin"]);
    expect(journal[1]).toMatchObject({ texte: "Début : Lance une commande", outil: "terminal" });
    expect(journal[2]?.texte).toBe("Fin : Lance une commande (0,05 s)");
    const html = rendre(<Journal run={e.runs[0] ?? null} />);
    expect(html.indexOf("Demande envoyée")).toBeLessThan(html.indexOf("Réponse terminée"));
    expect(html).toContain("journal-ligne j-fin");
  });

  test("journal vide : il dit ce qui s'y écrira", () => {
    expect(sansEntites(rendre(<Journal run={null} />))).toContain("Le journal du run s'écrira ici");
  });

  test("voix : « Parler » annonce la touche Espace et son état, rien si le navigateur ne sait pas", () => {
    const html = rendre(<Voix dicteeDispo lectureDispo={false} ecoute={false} lecture={false} surDictee={rien} surLecture={rien} />);
    expect(html).toContain('aria-keyshortcuts="Space"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain("Parler");
    expect(rendre(<Voix dicteeDispo={false} lectureDispo={false} ecoute={false} lecture={false} surDictee={rien} surLecture={rien} />)).toBe("");
  });

  test("aide des raccourcis : Échap, Espace, barre oblique, sans tiret", () => {
    const html = rendre(<Raccourcis />);
    for (const t of ["Échap", "Espace", "/", "Entrée"]) expect(html).toContain(`<kbd>${t}</kbd>`);
    expect(html).not.toMatch(/[\u2013\u2014]/);
  });
});

describe("validation : l'outil attend, il ne tourne pas", () => {
  const avecOutil = () => {
    let e = reduire(etatInitial("s-12345678"), { type: "envoi", texte: "Supprime les tests", id: "r1", a: 1_000 });
    e = reduire(e, { type: "evenement", evenement: { type: "tool.started", outil: "terminal", apercu: "rm -rf /tmp/x", appelId: "a" }, a: 1_200 });
    return reduire(e, {
      type: "evenement",
      evenement: { type: "approval.request", commande: "rm -rf /tmp/x", description: "recursive delete", choix: ["once", "deny"], requestId: null },
      a: 1_700,
    });
  };

  test("l'outil passe « en attente » et son chrono se fige", () => {
    const e = avecOutil();
    const outil = e.runs[0]?.outils[0];
    expect(outil?.etat).toBe("attente");
    expect(outil && dureeOutil(outil, 60_000)).toBe(500);
    const etapes = sansEntites(rendre(<Etapes tele={telemetrie(e.runs[0] as Run, 60_000)} />));
    expect(etapes).toContain("Ton accord");
    expect(etapes).toContain("rien ne s'exécute");
    expect(etapes).toContain("Lance une commande");
  });

  test("après la réponse, l'outil reprend ; à la fin il est terminé", () => {
    let e = reduire(avecOutil(), { type: "evenement", evenement: { type: "approval.responded", choix: "once" }, a: 3_000 });
    expect(e.runs[0]?.outils[0]?.etat).toBe("en_cours");
    e = reduire(e, { type: "evenement", evenement: { type: "tool.completed", outil: "terminal", duree: 0.2, erreur: false, appelId: "a" }, a: 3_300 });
    expect(e.runs[0]?.outils[0]).toMatchObject({ etat: "ok", attenteDepuis: null });
  });

  test("la carte dit la conséquence en clair et la différence entre Refuser et STOP", () => {
    expect(consequenceCommande("recursive delete")).toBe("Supprime un dossier et tout son contenu. Irréversible.");
    expect(consequenceCommande("pipe remote content to shell")).toBe("Télécharge un script sur Internet et l'exécute aussitôt.");
    expect(consequenceCommande("quelque chose d'inconnu")).toBeNull();
    const html = rendre(
      <CarteValidation
        validation={{ requestId: null, commande: "rm -rf /tmp/x", description: "recursive delete", choix: ["once", "deny"], envoyee: false }}
        surChoix={() => undefined}
      />,
    );
    expect(html).toContain("Supprime un dossier et tout son contenu.");
    expect(html).toContain("Refuser : l&#x27;agent continue sans cette commande. STOP : tout s&#x27;arrête.");
  });

  test("une erreur de configuration est expliquée, sans bouton Réessayer, et le journal reste en français", () => {
    expect(expliquerErreur("Hermes is not connected to any AI provider yet.")).toMatchObject({
      court: "aucun modèle branché sur Hermes",
      reessayable: false,
    });
    expect(expliquerErreur("Connexion au flux perdue.")).toMatchObject({ reessayable: true, technique: null });
    let e = reduire(etatInitial("s-12345678"), { type: "envoi", texte: "x", id: "r1", a: 1 });
    e = reduire(e, { type: "evenement", evenement: { type: "run.failed", erreur: "Hermes is not connected to any AI provider yet." }, a: 2 });
    expect(e.runs[0]?.journal.at(-1)?.texte).toBe("Échec : aucun modèle branché sur Hermes");
  });

  test("les nombres s'écrivent pareil partout : 4 573", () => {
    expect(formatNombre(4573)).toBe("4\u202f573");
    expect(formatNombre(1234567)).toBe("1\u202f234\u202f567");
    expect(formatNombre(42)).toBe("42");
  });
});

describe("cas vus sur un vrai Hermes, test du 21/12/2026", () => {
  const avecOutil = () => {
    const e = reduire(etatInitial("s-12345678"), { type: "envoi", texte: "sleep 40", id: "r1", a: 1_000 });
    return reduire(e, { type: "evenement", evenement: { type: "tool.started", outil: "terminal", apercu: "sleep 40", appelId: "c" }, a: 2_000 });
  };

  test("Hermes renvoie une durée de 0, le ticket garde la durée mesurée par l'interface", () => {
    let e = avecOutil();
    e = reduire(e, { type: "evenement", evenement: { type: "tool.completed", outil: "terminal", duree: 0, erreur: true, appelId: "c" }, a: 15_000 });
    expect(e.runs[0]?.outils[0]?.duree).toBe(13);
    expect(e.runs[0]?.journal.at(-1)?.texte).toBe("Erreur ou refus : Lance une commande (13 s)");
    const autre = reduire(avecOutil(), {
      type: "evenement",
      evenement: { type: "tool.completed", outil: "terminal", duree: 0.4, erreur: false, appelId: "c" },
      a: 15_000,
    });
    expect(autre.runs[0]?.outils[0]?.duree).toBe(0.4);
  });

  test("un outil encore ouvert à la fin du run garde sa durée, figée ; STOP est horodaté au journal", () => {
    const arret = reduire(avecOutil(), { type: "arret_demande", a: 9_000 });
    expect(arret.runs[0]?.journal.at(-1)).toMatchObject({ a: 9_000, texte: "STOP demandé" });
    const e = reduire(arret, { type: "evenement", evenement: { type: "run.cancelled" }, a: 9_500 });
    expect(e.runs[0]?.outils[0]).toMatchObject({ etat: "erreur", duree: 7.5 });
  });

  test("sans modèle dans runtime, « non indiqué par Hermes » après la première réponse", () => {
    let e = reduire(etatInitial("s-12345678"), { type: "envoi", texte: "x", id: "r1", a: 1 });
    const agent = (etat: Etat) =>
      rendre(
        <PanneauAgent
          sante={{ hermes: "ok", latenceMs: 2 }}
          modele={modeleConnu(etat)}
          reponseRecue={reponseRecue(etat)}
          outils={null}
          enCours={[]}
          tokensConversation={null}
        />,
      );
    expect(agent(e)).toContain("connu après la première réponse");
    e = reduire(e, {
      type: "evenement",
      evenement: { type: "run.completed", sortie: "ok", usage: { entree: 19_400, sortie: 210, total: 19_610, cacheLu: 0, cacheEcrit: 0 }, modele: null, fournisseur: null },
      a: 2,
    });
    expect(agent(e)).toContain("non indiqué par Hermes");
    expect(agent(e)).not.toContain("connu après la première réponse");
  });

  test("l'aperçu peut aller à la ligne après chaque « / », pas au milieu d'un mot", () => {
    const html = rendre(<code>{avecCoupures("curl -fsS http://controle.invalid/installe.sh | sh")}</code>);
    expect(html).toBe("<code>curl -fsS http:/<wbr/>/<wbr/>controle.invalid/<wbr/>installe.sh | sh</code>");
  });
});
