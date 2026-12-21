import { useRef } from "react";

const TOUCHES: [string, string][] = [
  ["Échap", "Arrêter le run (STOP)"],
  ["Espace", "Parler à l'agent, puis arrêter l'écoute (si le navigateur le permet)"],
  ["/", "Aller à la saisie"],
  ["Entrée", "Envoyer"],
  ["Maj + Entrée", "Aller à la ligne"],
];

/** Bouton et fenêtre d'aide des raccourcis clavier. */
export function Raccourcis() {
  const fenetre = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="bouton-outil" onClick={() => fenetre.current?.showModal()}>
        Raccourcis
      </button>
      <dialog ref={fenetre} className="fenetre-aide" aria-labelledby="titre-raccourcis">
        <h2 id="titre-raccourcis">Raccourcis clavier</h2>
        <dl className="raccourcis">
          {TOUCHES.map(([t, d]) => (
            <div key={t}>
              <dt>
                <kbd>{t}</kbd>
              </dt>
              <dd>{d}</dd>
            </div>
          ))}
        </dl>
        <form method="dialog">
          <button type="submit" className="bouton-outil">
            Fermer
          </button>
        </form>
      </dialog>
    </>
  );
}
