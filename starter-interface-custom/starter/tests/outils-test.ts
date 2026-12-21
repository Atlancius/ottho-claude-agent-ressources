import { evenementUiSchema, type EvenementUi } from "../src/shared/evenements";
import { creerApp } from "../src/server/app";
import { ClientHermes } from "../src/server/hermes";
import { lireFluxSse } from "../src/shared/sse";
import { demarrerFauxHermes, type OptionsFaux } from "./faux-hermes";

export const CLE_TEST = "cle-de-test-0123456789abcdef0123456789abcdef-boulangerie";

export function monterPile({ cleClient, ...options }: Partial<OptionsFaux> & { cleClient?: string } = {}) {
  const faux = demarrerFauxHermes({ cle: CLE_TEST, pasMs: 5, ...options });
  const journal: string[] = [];
  const app = creerApp({
    hermes: new ClientHermes(faux.url, cleClient ?? CLE_TEST),
    journal: (l) => journal.push(l),
    keepaliveMs: 50,
  });
  return { faux, app, journal };
}

export async function lireEvenements(rep: Response): Promise<EvenementUi[]> {
  const evs: EvenementUi[] = [];
  if (!rep.body) return evs;
  for await (const m of lireFluxSse(rep.body)) {
    const ev = evenementUiSchema.safeParse(JSON.parse(m.data));
    if (ev.success) evs.push(ev.data);
  }
  return evs;
}

export const json = (corps: unknown, entetes: Record<string, string> = {}) => ({
  method: "POST",
  headers: { "Content-Type": "application/json", ...entetes },
  body: JSON.stringify(corps),
});
