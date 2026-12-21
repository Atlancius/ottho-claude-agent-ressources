import { evenementUiSchema, type ChoixValidation, type EvenementUi } from "../shared/evenements";
import { lireFluxSse } from "../shared/sse";

/**
 * Appels du navigateur vers NOTRE serveur (/api/...). Jamais vers Hermes directement :
 * le navigateur ne connaît ni l'adresse de Hermes ni sa clé.
 */

async function lireErreur(rep: Response): Promise<string> {
  const json: unknown = await rep.json().catch(() => null);
  if (typeof json === "object" && json !== null && "erreur" in json && typeof json.erreur === "string") {
    return json.erreur;
  }
  return `Erreur ${rep.status}`;
}

async function envoyerJson(chemin: string, corps: unknown): Promise<Response> {
  const rep = await fetch(chemin, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corps),
  });
  if (!rep.ok) throw new Error(await lireErreur(rep));
  return rep;
}

export async function demarrerRun(message: string, sessionId: string): Promise<string> {
  const rep = await envoyerJson("/api/runs", { message, sessionId });
  const json: unknown = await rep.json();
  if (typeof json === "object" && json !== null && "runId" in json && typeof json.runId === "string") {
    return json.runId;
  }
  throw new Error("Réponse inattendue du serveur.");
}

export async function ecouterRun(
  runId: string,
  surEvenement: (ev: EvenementUi) => void,
  signal: AbortSignal,
): Promise<void> {
  const rep = await fetch(`/api/runs/${encodeURIComponent(runId)}/evenements`, { signal });
  if (!rep.ok || !rep.body) throw new Error(await lireErreur(rep));
  for await (const message of lireFluxSse(rep.body)) {
    let brut: unknown;
    try {
      brut = JSON.parse(message.data);
    } catch {
      continue;
    }
    // Le navigateur revalide aussi : un événement mal formé est ignoré, pas affiché.
    const ev = evenementUiSchema.safeParse(brut);
    if (ev.success) surEvenement(ev.data);
  }
}

export async function arreterRun(runId: string): Promise<void> {
  await envoyerJson(`/api/runs/${encodeURIComponent(runId)}/stop`, {});
}

export async function repondreValidation(
  runId: string,
  choix: ChoixValidation,
  requestId: string | null,
): Promise<void> {
  await envoyerJson(`/api/runs/${encodeURIComponent(runId)}/validation`, {
    choix,
    ...(requestId ? { requestId } : {}),
  });
}

/** « cle_refusee » : Hermes répond, mais refuse la clé du serveur de l'interface. */
export type EtatHermes = "ok" | "erreur" | "cle_refusee" | "injoignable";
export type Sante = { hermes: EtatHermes; latenceMs: number | null };

export async function lireSante(): Promise<Sante> {
  try {
    const rep = await fetch("/api/sante", { cache: "no-store" });
    const json: unknown = await rep.json();
    if (typeof json === "object" && json !== null && "hermes" in json) {
      const hermes =
        json.hermes === "ok" || json.hermes === "erreur" || json.hermes === "cle_refusee" ? json.hermes : "injoignable";
      const latence = "latenceMs" in json && typeof json.latenceMs === "number" ? json.latenceMs : null;
      return { hermes, latenceMs: latence };
    }
  } catch {
    // serveur injoignable
  }
  return { hermes: "injoignable", latenceMs: null };
}
