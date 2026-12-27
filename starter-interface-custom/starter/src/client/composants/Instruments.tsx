import { MARQUE } from "../marque";

/** Le nom de l'interface et de l'organisation, réglés dans `src/client/marque.ts`. */
export function Marque() {
  return (
    <h1 className="marque">
      <span className="marque-nom">{MARQUE.nom}</span>
      <span className="marque-sous">{MARQUE.organisation}</span>
    </h1>
  );
}

/** Alerte passagère (STOP ou validation refusés) : ce qui ne va pas, et un bouton pour la fermer. */
export function Alerte({ message, surFermer }: { message: string; surFermer: () => void }) {
  return (
    <div className="bandeau" role="alert">
      <p>{message}</p>
      <button type="button" className="bouton-lien" onClick={surFermer}>
        Fermer
      </button>
    </div>
  );
}

/**
 * Hermes injoignable, ou joignable mais qui refuse la clé du serveur : une phrase simple
 * pour la personne qui utilise l'interface, le détail technique pour toi. Aucun nom de
 * variable de clé ici : ce texte part dans le navigateur.
 */
export function BandeauSante({
  raison = "injoignable",
  surReverifier,
}: {
  raison?: "injoignable" | "cle_refusee";
  surReverifier: () => void;
}) {
  return (
    <div className="bandeau" role="alert">
      <div>
        <p>
          <strong>{raison === "cle_refusee" ? "Hermes refuse la clé de l'interface." : "L'agent ne répond pas pour l'instant."}</strong>
          <span className="bandeau-relance"> {MARQUE.nom} réessaie toutes les 30 secondes.</span>
        </p>
        <details className="bandeau-details">
          <summary>Détails techniques</summary>
          {raison === "cle_refusee" ? (
            <p>
              Hermes répond, mais la clé que le serveur de l'interface lui envoie n'est pas la sienne. Mets dans le{" "}
              <code>.env</code> du serveur la même clé que celle de Hermes, puis redémarre le conteneur de l'interface.
            </p>
          ) : (
            <p>
              Le serveur de l'interface n'arrive pas à joindre Hermes. Vérifie que son conteneur tourne (<code>docker ps</code>)
              et que <code>HERMES_URL</code> pointe vers lui.
            </p>
          )}
        </details>
      </div>
      <button type="button" className="bouton-outil" onClick={surReverifier}>
        Revérifier
      </button>
    </div>
  );
}
