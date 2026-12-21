import type { OutilsAgent } from "../../shared/evenements";
import type { ModeleServi } from "../etat";
import { formatNombre } from "../format";
import type { SanteVue } from "../useCockpit";

type Props = {
  sante: SanteVue;
  modele: ModeleServi | null;
  reponseRecue: boolean;
  outils: OutilsAgent | null;
  /** « erreur » : la liste n'a pas pu être lue ; un bouton permet de réessayer. */
  etatOutils?: "attente" | "ok" | "erreur";
  surRecharger?: () => void;
  /** Noms des outils qui tournent en ce moment : ils s'allument dans la liste. */
  enCours: string[];
  tokensConversation: number | null;
};

const SANTE: Record<SanteVue["hermes"], string> = {
  verification: "Vérification",
  ok: "En ligne",
  erreur: "Répond en erreur",
  cle_refusee: "Refuse la clé",
  injoignable: "Injoignable",
};

/**
 * L'agent d'un coup d'œil : santé et latence de Hermes, modèle servi, outils chargés (`/api/outils`).
 * Les noms d'outils viennent de Hermes : affichés comme du texte, jamais comme du HTML.
 */
export function PanneauAgent({ sante, modele, reponseRecue, outils, etatOutils = "attente", surRecharger, enCours, tokensConversation }: Props) {
  const actifs = outils?.groupes.filter((g) => g.actif) ?? [];
  return (
    <div className="agent">
      <dl className="agent-mesures">
        <div className={`mesure sante-${sante.hermes}`}>
          <dt>Hermes</dt>
          <dd>
            <span className="voyant" aria-hidden="true" />
            <span role="status">{SANTE[sante.hermes]}</span>
            {sante.latenceMs !== null && <span className="mesure-sous">{sante.latenceMs} ms</span>}
          </dd>
        </div>
        <div className="mesure">
          <dt>Modèle</dt>
          <dd>
            {modele?.modele ?? modele?.fournisseur ?? (reponseRecue ? "non indiqué par Hermes" : "connu après la première réponse")}
            {modele?.modele && modele.fournisseur && <span className="mesure-sous">{modele.fournisseur}</span>}
          </dd>
        </div>
        <div className="mesure">
          <dt>Jetons de la conversation</dt>
          <dd>{tokensConversation !== null ? formatNombre(tokensConversation) : "aucun pour l'instant"}</dd>
        </div>
      </dl>
      <section className="agent-outils" aria-labelledby="titre-outils-agent">
        <h2 id="titre-outils-agent">
          Outils chargés
          <span className="agent-total">{outils ? outils.total : "?"}</span>
        </h2>
        {outils ? (
          <ul className="groupes">
            {actifs.map((g) => (
              <li key={g.nom} className="groupe">
                <span className="groupe-nom">{g.nom}</span>
                <span className="groupe-outils">
                  {g.outils.map((o) => (
                    <code key={o} className={enCours.includes(o) ? "outil-allume" : undefined}>
                      {o}
                    </code>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        ) : sante.hermes === "cle_refusee" || sante.hermes === "injoignable" ? (
          <p className="agent-vide">
            {sante.hermes === "cle_refusee"
              ? "Liste indisponible tant que Hermes refuse la clé."
              : "Liste indisponible tant que Hermes ne répond pas."}
          </p>
        ) : etatOutils === "erreur" ? (
          <div className="agent-erreur" role="alert">
            <p>Liste indisponible : Hermes a répondu par une erreur.</p>
            {surRecharger && (
              <button type="button" className="bouton-hud" onClick={surRecharger}>
                Réessayer
              </button>
            )}
          </div>
        ) : (
          <p className="agent-vide">La liste arrive quand Hermes répond.</p>
        )}
      </section>
    </div>
  );
}
