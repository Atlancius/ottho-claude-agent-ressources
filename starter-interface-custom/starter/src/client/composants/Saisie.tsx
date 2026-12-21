import type { FormEvent, ReactNode } from "react";

type Props = {
  brouillon: string;
  /** Raison qui empêche d'envoyer (run en cours, Hermes injoignable), ou null. */
  envoiBloque: string | null;
  /** Clavier physique probable : on parle des raccourcis. */
  clavier: boolean;
  surBrouillon: (texte: string) => void;
  surEnvoi: (texte: string) => void;
  /** Boutons en plus (dictée, lecture) posés à côté d'Envoyer. */
  children?: ReactNode;
};

const MAX = 8000;

export function Saisie({ brouillon, envoiBloque, clavier, surBrouillon, surEnvoi, children }: Props) {
  const envoyer = (e: FormEvent) => {
    e.preventDefault();
    const texte = brouillon.trim();
    if (texte === "" || envoiBloque) return;
    surEnvoi(texte);
  };

  const aide =
    brouillon.length > MAX - 500
      ? `${brouillon.length} sur ${MAX} caractères`
      : (envoiBloque ?? (clavier ? "Entrée pour envoyer, Maj + Entrée pour aller à la ligne" : ""));

  return (
    <form className="saisie" onSubmit={envoyer}>
      <label htmlFor="message" className="invisible">
        Ton message à l'agent
      </label>
      <textarea
        id="message"
        value={brouillon}
        onChange={(e) => surBrouillon(e.target.value)}
        onKeyDown={(e) => {
          if (clavier && e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) envoyer(e);
        }}
        placeholder="Demande quelque chose à l'agent"
        rows={2}
        maxLength={MAX}
        aria-describedby="aide-saisie"
      />
      <div className="saisie-pied">
        <p id="aide-saisie" className={`saisie-aide${envoiBloque ? " bloque" : ""}`}>
          {aide}
        </p>
        <div className="saisie-actions">
          {children}
          <button type="submit" className="envoyer" disabled={envoiBloque !== null || brouillon.trim() === ""}>
            Envoyer
          </button>
        </div>
      </div>
    </form>
  );
}
