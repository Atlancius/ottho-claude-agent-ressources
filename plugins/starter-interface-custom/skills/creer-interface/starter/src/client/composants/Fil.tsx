import { useEffect, useRef } from "react";
import type { Message, Run } from "../etat";
import { expliquerErreur, libelleOutil } from "../libelles";

export const SUGGESTIONS = [
  "Prépare les commandes de Noël",
  "Quelle heure est-il sur le serveur\u00a0?",
  "Supprime les bons de livraison de test",
];

type Props = {
  messages: Message[];
  runs: Run[];
  /** Raison qui empêche d'envoyer (run en cours, Hermes injoignable), ou null. */
  envoiBloque: string | null;
  surSuggestion: (texte: string) => void;
};

/** Ce que fait l'agent, en mots, d'après l'état du run : un seul mot par état, partout. */
export function etiquetteAgent(m: Message, run: Run | undefined): string {
  if (m.statut === "arrete") return "arrêté";
  if (m.statut === "erreur") return "erreur";
  if (m.statut === "fini" || !run) return "";
  if (run.statut === "attente_validation") return "attend ton accord";
  if (run.statut === "arret_demande") return "arrêt demandé";
  const outil = run.outils.findLast((o) => o.etat === "en_cours");
  if (outil) return (libelleOutil(outil.nom) ?? `lance ${outil.nom}`).toLowerCase();
  if (run.repris && m.texte === "") return "reprise du run";
  return m.texte === "" ? "réfléchit" : "écrit";
}

/** Erreur d'un run : la cause en clair, le texte brut de Hermes replié, et « Réessayer » quand ça a un sens. */
function ErreurRun({ run, envoiBloque, surReessai }: { run: Run; envoiBloque: string | null; surReessai: (t: string) => void }) {
  const e = expliquerErreur(run.erreur ?? "La demande s'est arrêtée sur une erreur.");
  return (
    <div className="message-erreur">
      <p>{e.message}</p>
      {e.technique && (
        <details className="bandeau-details">
          <summary>Détails techniques</summary>
          <code>{e.technique}</code>
        </details>
      )}
      {e.reessayable && (
        <button
          type="button"
          className="bouton-outil"
          disabled={envoiBloque !== null}
          title={envoiBloque ?? undefined}
          onClick={() => surReessai(run.question)}
        >
          Réessayer cette demande
        </button>
      )}
    </div>
  );
}

export function Fil({ messages, runs, envoiBloque, surSuggestion }: Props) {
  const fin = useRef<HTMLDivElement>(null);
  const dernierTexte = messages.at(-1)?.texte.length ?? 0;

  useEffect(() => {
    fin.current?.scrollIntoView({ block: "end" });
  }, [messages.length, dernierTexte]);

  if (messages.length === 0) {
    return (
      <div className="accueil">
        <h2>Que prépare-t-on ce matin&nbsp;?</h2>
        <p>
          L'agent travaille sur le serveur de la boulangerie. Tu vois chaque outil qu'il lance, et aucune commande sensible
          ne part sans ton accord.
        </p>
        <ul className="suggestions" aria-label="Exemples de demandes">
          {SUGGESTIONS.map((s) => (
            <li key={s}>
              <button type="button" className="suggestion" disabled={envoiBloque !== null} onClick={() => surSuggestion(s)}>
                {s}
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const runParId = new Map(runs.map((r) => [r.id, r]));
  return (
    <>
      <ol className="fil">
        {messages.map((m) => {
          const run = runParId.get(m.run);
          const etiquette = m.role === "agent" ? etiquetteAgent(m, run) : "";
          // Un vrai modèle commence souvent par des lignes vides : on ne les affiche pas (le texte reste intact).
          const texte = m.texte.replace(/^\s+/, "");
          return (
            <li key={m.id} id={m.role === "agent" ? `msg-${m.run}` : undefined} className={`message ${m.role} ${m.statut}`}>
              {m.role === "agent" && (
                <p className="auteur">
                  Agent
                  {etiquette && <span className="message-statut">{etiquette}</span>}
                </p>
              )}
              {/* Texte brut : React échappe tout. Jamais d'innerHTML sur un texte venu de l'agent. */}
              {texte ? (
                <p className="texte">{texte}</p>
              ) : m.statut === "en_cours" && run?.statut !== "attente_validation" ? (
                <p className="texte attente">
                  <span className="points" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                  <span className="invisible">L'agent prépare sa réponse.</span>
                </p>
              ) : null}
              {m.role === "agent" && m.statut === "arrete" && (
                <p className="message-note">Arrêté à ta demande. Ce que l'agent avait déjà lancé reste fait.</p>
              )}
              {m.role === "agent" && m.statut === "erreur" && run && <ErreurRun run={run} envoiBloque={envoiBloque} surReessai={surSuggestion} />}
            </li>
          );
        })}
      </ol>
      <div ref={fin} className="fil-fin" />
    </>
  );
}
