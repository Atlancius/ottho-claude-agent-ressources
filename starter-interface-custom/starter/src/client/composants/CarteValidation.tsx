import { useEffect, useRef } from "react";
import type { ChoixValidation } from "../../shared/evenements";
import type { Validation } from "../etat";
import { consequenceCommande } from "../libelles";

type Props = {
  validation: Validation;
  surChoix: (choix: ChoixValidation) => void;
};

/**
 * La seule carte pleine du cockpit : l'agent attend ta décision avant d'exécuter.
 * Deux boutons de même poids, « Refuser » en premier : rien ne pousse à autoriser.
 */
export function CarteValidation({ validation, surChoix }: Props) {
  const titre = useRef<HTMLHeadingElement>(null);

  // À l'arrivée de la carte, le focus va sur son titre : clavier et lecteur d'écran y sont tout de suite.
  useEffect(() => {
    titre.current?.focus();
  }, [validation.commande]);

  return (
    <section className="validation" aria-labelledby="titre-validation" aria-describedby="detail-validation">
      <h2 id="titre-validation" ref={titre} tabIndex={-1}>
        L'agent attend ton accord
      </h2>
      <div id="detail-validation" className="validation-detail">
        <p className="validation-pourquoi">
          {consequenceCommande(validation.description) ?? (validation.description || "Commande à valider avant exécution.")}
        </p>
        {/* Texte brut, jamais interprété : React échappe tout. */}
        <pre className="validation-commande">
          <code>{validation.commande}</code>
        </pre>
      </div>
      <div className="validation-actions">
        {validation.choix.includes("deny") && (
          <button type="button" disabled={validation.envoyee} onClick={() => surChoix("deny")}>
            Refuser
          </button>
        )}
        {validation.choix.includes("once") && (
          <button type="button" disabled={validation.envoyee} onClick={() => surChoix("once")}>
            Autoriser une fois
          </button>
        )}
      </div>
      <p className="validation-note">
        {validation.envoyee
          ? "Réponse envoyée, l'agent reprend."
          : "Rien ne s'exécute sans ta réponse. Refuser : l'agent continue sans cette commande. STOP : tout s'arrête."}
      </p>
    </section>
  );
}
