type Props = {
  dicteeDispo: boolean;
  lectureDispo: boolean;
  ecoute: boolean;
  lecture: boolean;
  surDictee: () => void;
  surLecture: (active: boolean) => void;
};

/** Bonus voix : appuyer pour parler (ou Espace) et lecture des réponses, seulement si le navigateur sait le faire. */
export function Voix({ dicteeDispo, lectureDispo, ecoute, lecture, surDictee, surLecture }: Props) {
  return (
    <>
      {dicteeDispo && (
        <button type="button" className="bouton-outil" onClick={surDictee} aria-pressed={ecoute} aria-keyshortcuts="Space">
          {ecoute ? "J'écoute…" : "Parler"}
        </button>
      )}
      {lectureDispo && (
        <button type="button" className="bouton-outil" aria-pressed={lecture} onClick={() => surLecture(!lecture)}>
          Lecture à voix haute
        </button>
      )}
    </>
  );
}
