import { useEffect, useRef, useState } from "react";
import { Annonce } from "../composants/Annonce";
import { BoutonStop } from "../composants/BoutonStop";
import { CarteValidation } from "../composants/CarteValidation";
import { Fil } from "../composants/Fil";
import { Alerte, BandeauSante, Marque } from "../composants/Instruments";
import { avecCoupures } from "../composants/Coupures";
import { Journal } from "../composants/Journal";
import { ListeRuns } from "../composants/ListeRuns";
import { Raccourcis } from "../composants/Raccourcis";
import { Saisie } from "../composants/Saisie";
import { Voix } from "../composants/Voix";
import { dernierRun, modeleConnu, reponseRecue, runActif, totalTokens } from "../etat";
import { dureeRun, formatChrono, formatDuree, formatNombre } from "../format";
import { etatPresence } from "../presence";
import { useSon } from "../son";
import { telemetrie } from "../telemetrie";
import { useCockpit } from "../useCockpit";
import { useEcran } from "../useEcran";
import { useOutilsAgent } from "../useOutilsAgent";
import { Cadran } from "./Cadran";
import { Etapes } from "./Etapes";
import { echelleTour } from "./geometrie";
import { Jetons } from "./Jetons";
import { PanneauAgent } from "./PanneauAgent";
import { Reacteur } from "./Reacteur";

/**
 * Le cockpit en HUD plein écran, sombre : « Le comptoir ».
 * Au centre, le chronographe : le réacteur de braise (la présence de l'agent) entouré d'un cadran où le run
 * se dessine en direct (modèle, outils, ton accord). Autour, des panneaux en verre : l'agent (santé, modèle,
 * outils chargés), le journal, les étapes chronométrées et les jetons ; à droite, la conversation en flux et,
 * sous le pouce, la validation, la saisie et STOP.
 */
export function CockpitHud() {
  const c = useCockpit();
  const ecran = useEcran();
  const son = useSon();
  const { etat, actif, maintenant } = c;
  const [choisi, setChoisi] = useState<string | null>(null);
  const tiroir = useRef<HTMLDialogElement>(null);
  const clavier = ecran !== "mobile";
  const outilsAgent = useOutilsAgent(c.sante.hermes === "ok");

  const run = dernierRun(etat);
  const runAffiche = etat.runs.find((r) => r.id === choisi) ?? run;
  const vue = etatPresence(etat, { ecoute: c.voix.ecoute, parle: c.voix.parle }, c.sante.hermes);
  const tele = runAffiche ? telemetrie(runAffiche, maintenant) : null;
  const enCours = run && runActif(etat) ? run.outils.filter((o) => o.etat === "en_cours").map((o) => o.nom) : [];

  // Micro-événements : un éclat du réacteur et une note (si le son est allumé).
  const nbOutils = run?.outils.length ?? 0;
  const [eclat, setEclat] = useState(0);
  const precedent = useRef({ outils: 0, validation: false, arret: false, fin: null as number | null, id: "" });
  useEffect(() => {
    const p = precedent.current;
    const memeRun = p.id === (run?.id ?? "");
    if (memeRun && nbOutils > p.outils) {
      setEclat((x) => x + 1);
      son.jouer("outil");
    }
    if (etat.validation && !p.validation) son.jouer("accord");
    if (etat.statutRun === "arret_demande" && !p.arret) son.jouer("stop");
    if (run?.fin && run.fin !== p.fin && memeRun) {
      setEclat((x) => x + 1);
      son.jouer(run.statut === "erreur" ? "erreur" : "fin");
    }
    precedent.current = {
      outils: nbOutils,
      validation: etat.validation !== null,
      arret: etat.statutRun === "arret_demande",
      fin: run?.fin ?? null,
      id: run?.id ?? "",
    };
  }, [nbOutils, etat.validation, etat.statutRun, run?.fin, run?.id, run?.statut, son]);

  const envoyer = (texte: string) => {
    setChoisi(null);
    c.envoyer(texte);
  };
  const choisir = (id: string) => {
    setChoisi(id);
    tiroir.current?.close();
  };

  const chrono = run ? formatChrono(dureeRun(run, maintenant)) : "00:00,0";
  const outilCourant = run?.outils.findLast((o) => o.etat === "en_cours" || o.etat === "attente");
  const verrou = run?.fin && run.statut === "fini" ? `${run.id}-${run.fin}` : "";

  const tour = echelleTour(tele?.total ?? 0);
  const scene = (
    <div className="scene-coeur">
      <Reacteur vue={vue} eclat={eclat} definitionMax={ecran === "mobile" ? 420 : 820} />
      <Cadran tele={tele} actif={actif} outilsLances={nbOutils} verrou={verrou} />
    </div>
  );

  const lecture = (
    <div className="scene-lecture">
      <p className="lecture-etat">{vue.texte}</p>
      <p className="lecture-chrono" aria-hidden="true">
        {chrono}
      </p>
      {actif && outilCourant && (
        <p className="lecture-outil">
          <code>{outilCourant.nom}</code>
          {outilCourant.apercu && <code className="lecture-apercu">{avecCoupures(outilCourant.apercu)}</code>}
        </p>
      )}
      {ecran !== "mobile" && (
        <ul className="legende" aria-label="Lecture du cadran">
          <li className="legende-echelle">1 tour = {tour < 60 ? `${tour} s` : `${tour / 60} min`}</li>
          <li>
            <span className="legende-trait modele" aria-hidden="true" />
            Modèle
          </li>
          <li>
            <span className="legende-trait c-0" aria-hidden="true" />
            Outils
          </li>
          <li>
            <span className="legende-trait accord" aria-hidden="true" />
            Ton accord
          </li>
        </ul>
      )}
      {ecran === "mobile" && tele && tele.etapes.length > 0 && (
        <p className="lecture-bilan">
          Modèle et préparation {formatDuree(tele.tempsModele)}, outils {formatDuree(tele.tempsOutils)}
          {runAffiche?.usage ? `, ${formatNombre(runAffiche.usage.total)} jetons` : ""}
        </p>
      )}
    </div>
  );

  const panneauAgent = (
    <PanneauAgent
      sante={c.sante}
      modele={modeleConnu(etat)}
      reponseRecue={reponseRecue(etat)}
      outils={outilsAgent.outils}
      etatOutils={outilsAgent.etat}
      surRecharger={outilsAgent.recharger}
      enCours={enCours}
      tokensConversation={totalTokens(etat)}
    />
  );
  const panneauRun = (
    <>
      <h2 className="panneau-titre">
        {runAffiche ? `Demande de ${new Date(runAffiche.debut).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}` : "Le run"}
      </h2>
      <Etapes tele={tele} frise={false} />
      {runAffiche && (
        <Jetons
          usage={runAffiche.usage}
          partCache={tele?.partCache ?? null}
          jetonsParSeconde={tele?.jetonsParSeconde ?? null}
          enCours={runAffiche.fin === null}
        />
      )}
    </>
  );
  const journal = (
    <section className="bloc-journal" aria-labelledby="titre-journal">
      <h2 id="titre-journal">Journal du run</h2>
      <Journal run={runAffiche} />
    </section>
  );

  return (
    <div className={`hud theme-nuit taille-${ecran} etat-${vue.presence}`}>
      <div className="hud-fond" aria-hidden="true" />
      <header className="hud-barre">
        <Marque />
        <div className="barre-actions">
          <button type="button" className="bouton-hud bouton-son" aria-pressed={son.actif} onClick={son.basculer}>
            <span className="son-voyant" aria-hidden="true" />
            Son
          </button>
          {clavier && <Raccourcis />}
          <button type="button" className="bouton-hud" onClick={() => tiroir.current?.showModal()}>
            {ecran === "large" ? "Demandes" : "Détails"} <span className="compte">{etat.runs.length}</span>
          </button>
        </div>
      </header>

      <section className="hud-scene" aria-label="Présence de l'agent">
        {scene}
        {lecture}
      </section>

      {ecran === "large" && (
        <>
          <aside className="hud-panneau panneau-agent" aria-label="L'agent">
            {panneauAgent}
          </aside>
          <aside className="hud-panneau panneau-journal" aria-label="Journal">
            {journal}
          </aside>
        </>
      )}
      {ecran !== "mobile" && (
        <aside className="hud-panneau panneau-demande" aria-label="La demande en chiffres">
          {panneauRun}
        </aside>
      )}

      <div className="hud-conversation">
      {/* Hors du fil défilant : au téléphone, le fil est trop court pour le montrer en entier (recette U12). */}
      {(c.sante.hermes === "injoignable" || c.sante.hermes === "cle_refusee") && (
        <BandeauSante raison={c.sante.hermes} surReverifier={c.reverifierSante} />
      )}
      <main className="hud-fil" aria-label="Conversation">
        {etat.erreur && <Alerte message={etat.erreur} surFermer={c.fermerAlerte} />}
        <Fil
          messages={etat.messages}
          runs={etat.runs}
          envoiBloque={c.envoiBloque}
          surSuggestion={envoyer}
        />
      </main>

      <div className="hud-dock">
        {etat.validation && <CarteValidation validation={etat.validation} surChoix={c.choisir} />}
        <div className="dock-ligne">
          <BoutonStop
            actif={actif}
            arretDemande={etat.statutRun === "arret_demande"}
            surStop={c.stop}
            taille={actif ? "plein" : "petit"}
            avecTouche={clavier}
          />
          <Saisie brouillon={c.brouillon} envoiBloque={c.envoiBloque} clavier={clavier} surBrouillon={c.setBrouillon} surEnvoi={envoyer}>
            <Voix
              dicteeDispo={c.voix.dicteeDispo}
              lectureDispo={c.voix.lectureDispo}
              ecoute={c.voix.ecoute}
              lecture={c.lecture}
              surDictee={c.voix.basculerDictee}
              surLecture={c.setLecture}
            />
          </Saisie>
        </div>
      </div>
      </div>

      <dialog ref={tiroir} className="tiroir" aria-labelledby="titre-tiroir">
        <div className="tiroir-tete">
          <h2 id="titre-tiroir">{ecran === "large" ? "Demandes" : "Détails de l'agent"}</h2>
          <button type="button" className="bouton-hud" onClick={() => tiroir.current?.close()}>
            Fermer
          </button>
        </div>
        {ecran !== "large" && panneauAgent}
        {ecran === "mobile" && <div className="tiroir-run">{panneauRun}</div>}
        {ecran !== "large" && journal}
        <section className="demandes" aria-labelledby="titre-demandes">
          <h2 id="titre-demandes">Demandes</h2>
          <ListeRuns runs={etat.runs} maintenant={maintenant} choisi={runAffiche?.id ?? null} surChoisir={choisir} />
        </section>
        <button
          type="button"
          className="bouton-hud"
          disabled={actif}
          onClick={() => {
            setChoisi(null);
            tiroir.current?.close();
            c.nouvelleConversation();
          }}
        >
          Nouvelle conversation
        </button>
      </dialog>
      <Annonce etat={etat} />
    </div>
  );
}
