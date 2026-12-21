/**
 * Lecteur de flux SSE (Server-Sent Events), partagé par le serveur et le navigateur.
 *
 * Format lu : des blocs séparés par une ligne vide, chaque ligne étant
 * `event: nom`, `data: ...`, `id: ...` ou un commentaire qui commence par `:`
 * (Hermes envoie `: keepalive` toutes les 10 secondes sans événement).
 */

export interface MessageSse {
  event: string | null;
  data: string;
  id: string | null;
}

/** Découpe un texte SSE complet en messages. Pratique pour les tests. */
export function analyserSse(texte: string): MessageSse[] {
  const messages: MessageSse[] = [];
  const decoupeur = creerDecoupeurSse((m) => messages.push(m));
  decoupeur.pousser(texte);
  decoupeur.terminer();
  return messages;
}

/** Découpeur incrémental : on lui pousse des morceaux de texte au fil de l'eau. */
export function creerDecoupeurSse(surMessage: (m: MessageSse) => void) {
  let reste = "";
  let evenement: string | null = null;
  let donnees: string[] = [];
  let id: string | null = null;

  const emettre = () => {
    if (donnees.length > 0) {
      surMessage({ event: evenement, data: donnees.join("\n"), id });
    }
    evenement = null;
    donnees = [];
    id = null;
  };

  const traiterLigne = (ligne: string) => {
    if (ligne === "") {
      emettre();
      return;
    }
    if (ligne.startsWith(":")) return; // commentaire, par exemple `: keepalive`
    const deuxPoints = ligne.indexOf(":");
    const champ = deuxPoints === -1 ? ligne : ligne.slice(0, deuxPoints);
    let valeur = deuxPoints === -1 ? "" : ligne.slice(deuxPoints + 1);
    if (valeur.startsWith(" ")) valeur = valeur.slice(1);
    if (champ === "event") evenement = valeur;
    else if (champ === "data") donnees.push(valeur);
    else if (champ === "id") id = valeur;
  };

  return {
    pousser(morceau: string) {
      reste += morceau;
      const lignes = reste.split(/\r\n|\r|\n/);
      reste = lignes.pop() ?? "";
      for (const ligne of lignes) traiterLigne(ligne);
    },
    terminer() {
      if (reste !== "") traiterLigne(reste);
      reste = "";
      emettre();
    },
  };
}

/** Lit un corps de réponse HTTP en flux et rend chaque message SSE dès qu'il est complet. */
export async function* lireFluxSse(
  corps: ReadableStream<Uint8Array>,
): AsyncGenerator<MessageSse> {
  const lecteur = corps.getReader();
  const decodeur = new TextDecoder();
  const enAttente: MessageSse[] = [];
  const decoupeur = creerDecoupeurSse((m) => enAttente.push(m));
  try {
    for (;;) {
      const { done, value } = await lecteur.read();
      if (done) break;
      decoupeur.pousser(decodeur.decode(value, { stream: true }));
      while (enAttente.length > 0) {
        const m = enAttente.shift();
        if (m) yield m;
      }
    }
    decoupeur.pousser(decodeur.decode());
    decoupeur.terminer();
    while (enAttente.length > 0) {
      const m = enAttente.shift();
      if (m) yield m;
    }
  } finally {
    lecteur.releaseLock();
  }
}
