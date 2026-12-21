type Props = {
  actif: boolean;
  arretDemande: boolean;
  surStop: () => void;
  /** « plein » : le gros bouton du run en cours ; « petit » : la pastille affichée au repos. */
  taille?: "plein" | "petit";
  /** Affiche la touche Échap (clavier). Masquée sur téléphone. */
  avecTouche?: boolean;
};

/**
 * Le bouton STOP est toujours affiché : en pastille discrète au repos, rouge et large pendant un run.
 * Échap fait la même chose, d'où que soit le focus (voir useCockpit).
 */
export function BoutonStop({ actif, arretDemande, surStop, taille = "plein", avecTouche = true }: Props) {
  const libelle = arretDemande ? "Arrêt demandé" : "STOP";
  return (
    <button
      type="button"
      className={`stop ${taille}`}
      onClick={surStop}
      disabled={!actif || arretDemande}
      aria-keyshortcuts="Escape"
      aria-label={actif ? `${libelle}, arrêter le run` : "STOP, aucun run à arrêter"}
    >
      <span className="stop-carre" aria-hidden="true" />
      <span>{libelle}</span>
      {avecTouche && actif && !arretDemande && (
        <kbd className="stop-touche" aria-hidden="true">
          Échap
        </kbd>
      )}
    </button>
  );
}
