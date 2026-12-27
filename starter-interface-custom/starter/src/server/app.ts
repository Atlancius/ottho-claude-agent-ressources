import { Hono, type Context } from "hono";
import { bodyLimit } from "hono/body-limit";
import { secureHeaders } from "hono/secure-headers";
import { streamSSE, type SSEStreamingApi } from "hono/streaming";
import type { MiddlewareHandler } from "hono";
import type { ZodType } from "zod";
import {
  RUN_ID,
  TYPES_TERMINAUX,
  demandeMessageSchema,
  demandeValidationSchema,
  type EvenementUi,
} from "../shared/evenements";
import { lireFluxSse } from "../shared/sse";
import { traduireEvenementRun, traduireGroupesOutils, traduireMorceauChat, type ClientHermes } from "./hermes";

export type OptionsApp = {
  hermes: ClientHermes;
  /** Middleware de fichiers statiques (le build Vite) ; absent en dev et dans les tests. */
  statique?: { fichiers: MiddlewareHandler; index: MiddlewareHandler };
  /**
   * Vrai dans le conteneur seulement : Traefik a déjà choisi le domaine et vérifié le mot de passe.
   * Faux (par défaut) : seules les adresses locales sont acceptées dans l'en-tête Host.
   */
  derriereTraefik?: boolean;
  /** Écrit une ligne de journal. Jamais le contenu des messages. */
  journal?: (ligne: string) => void;
  /** Intervalle des commentaires `: keepalive` vers le navigateur. */
  keepaliveMs?: number;
};

const HOTES_LOCAUX = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** L'en-tête Host désigne-t-il cet ordinateur ? Le port est libre : Vite relaie depuis le 5173. */
function hoteLocal(c: Context): boolean {
  const hote = c.req.header("host") ?? new URL(c.req.url).host;
  return URL.canParse(`http://${hote}`) && HOTES_LOCAUX.has(new URL(`http://${hote}`).hostname);
}

export function creerApp({
  hermes,
  statique,
  derriereTraefik = false,
  journal = console.log,
  keepaliveMs = 8_000,
}: OptionsApp) {
  const app = new Hono();

  // Journal minimal : méthode, chemin, statut, durée. Le corps des messages n'est jamais écrit.
  const cheminMasque = (chemin: string) => chemin.replace(/\/api\/runs\/[^/]+/, "/api/runs/:id");
  const journaliserFlux = (c: Context, debut: number) =>
    journal(`${c.req.method} ${cheminMasque(c.req.path)} 200 ${Math.round(performance.now() - debut)}ms`);
  app.use(async (c, next) => {
    const debut = performance.now();
    await next();
    // Un flux SSE n'est pas fini quand le gestionnaire rend la main : il se journalise à sa fermeture.
    if ((c.res.headers.get("content-type") ?? "").startsWith("text/event-stream")) return;
    journal(`${c.req.method} ${cheminMasque(c.req.path)} ${c.res.status} ${Math.round(performance.now() - debut)}ms`);
  });

  app.use(
    secureHeaders({
      contentSecurityPolicy: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        imgSrc: ["'self'", "data:"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
      },
      xFrameOptions: "DENY",
      permissionsPolicy: { microphone: ["self"], camera: [], geolocation: [] },
    }),
  );

  // Contre le « DNS rebinding » : un site piégé peut faire pointer son propre nom vers 127.0.0.1 et
  // parler à ce serveur depuis ton navigateur. Son nom reste dans l'en-tête Host : on refuse.
  if (!derriereTraefik) {
    app.use(async (c, next) => {
      if (!hoteLocal(c)) return c.json({ erreur: "Adresse refusée : ouvre l'interface avec http://localhost." }, 403);
      await next();
    });
  }

  app.use("/api/*", bodyLimit({ maxSize: 32 * 1024, onError: (c) => c.json({ erreur: "Message trop long." }, 413) }));

  const ecrireKeepalive = (stream: SSEStreamingApi) => {
    const minuteur = setInterval(() => {
      void stream.write(": keepalive\n\n").catch(() => undefined);
    }, keepaliveMs);
    stream.onAbort(() => clearInterval(minuteur));
    return () => clearInterval(minuteur);
  };

  const envoyer = (stream: SSEStreamingApi, ev: EvenementUi) =>
    stream.writeSSE({ event: ev.type, data: JSON.stringify(ev) });

  app.get("/api/sante", async (c) => {
    const debut = performance.now();
    try {
      const rep = await hermes.sante();
      void rep.body?.cancel().catch(() => undefined);
      const latenceMs = Math.round(performance.now() - debut);
      if (!rep.ok) return c.json({ ui: "ok", hermes: "erreur", latenceMs });
      // /health ne demande pas de clé : on vérifie aussi qu'une route protégée l'accepte.
      const cle = await hermes.verifierCle().catch(() => null);
      void cle?.body?.cancel().catch(() => undefined);
      const refusee = cle?.status === 401 || cle?.status === 403;
      return c.json({ ui: "ok", hermes: refusee ? "cle_refusee" : "ok", latenceMs });
    } catch {
      return c.json({ ui: "ok", hermes: "injoignable", latenceMs: null });
    }
  });

  /** Leçon « Santé, compétences et outils de l'agent » : les outils chargés par l'agent, en lecture seule (noms seulement). */
  app.get("/api/outils", async (c) => {
    const rep = await hermes.groupesOutils().catch(() => null);
    if (!rep) return c.json({ erreur: "Hermes ne répond pas." }, 502);
    if (!rep.ok) return erreurAmont(c, rep);
    const outils = traduireGroupesOutils(await rep.json().catch(() => null));
    if (!outils) return c.json({ erreur: "Réponse de Hermes illisible." }, 502);
    return c.json(outils);
  });

  /** Leçon « Le serveur intermédiaire en Hono » : le chat le plus simple, via /v1/chat/completions en streaming. */
  app.post("/api/chat", async (c) => {
    const debut = performance.now();
    const demande = await lireJson(c, demandeMessageSchema);
    if (!demande.ok) return demande.reponse;
    const controleur = new AbortController();
    let rep: Response;
    try {
      rep = await hermes.chatEnFlux(demande.valeur.message, demande.valeur.sessionId, controleur.signal);
    } catch {
      return c.json({ erreur: "Hermes ne répond pas." }, 502);
    }
    if (!rep.ok || !rep.body) return erreurAmont(c, rep);
    const corps = rep.body;
    return streamSSE(c, async (stream) => {
      stream.onAbort(() => controleur.abort());
      const arreterKeepalive = ecrireKeepalive(stream);
      let sortie = "";
      let termine = false;
      try {
        for await (const message of lireFluxSse(corps)) {
          const { evenements, fin } = traduireMorceauChat(message);
          for (const ev of evenements) {
            if (ev.type === "message.delta") sortie += ev.delta;
            if (TYPES_TERMINAUX.has(ev.type)) termine = true;
            await envoyer(stream, ev);
          }
          if (fin) break;
        }
        if (!termine) await envoyer(stream, { type: "run.completed", sortie: sortie.slice(0, 200_000) });
      } catch {
        if (!stream.aborted) await envoyer(stream, { type: "run.failed", erreur: "Flux interrompu." });
      } finally {
        arreterKeepalive();
        journaliserFlux(c, debut);
      }
    });
  });

  /** Leçon « Les runs et leur flux d'événements » : démarre un run. Le navigateur s'abonne ensuite à ses événements. */
  app.post("/api/runs", async (c) => {
    const demande = await lireJson(c, demandeMessageSchema);
    if (!demande.ok) return demande.reponse;
    let rep: Response;
    try {
      rep = await hermes.demarrerRun(demande.valeur.message, demande.valeur.sessionId);
    } catch {
      return c.json({ erreur: "Hermes ne répond pas." }, 502);
    }
    if (!rep.ok) return erreurAmont(c, rep);
    const json: unknown = await rep.json().catch(() => null);
    const runId = typeof json === "object" && json !== null && "run_id" in json ? json.run_id : null;
    if (typeof runId !== "string" || !RUN_ID.test(runId)) {
      return c.json({ erreur: "Réponse inattendue de Hermes." }, 502);
    }
    return c.json({ runId }, 202);
  });

  app.get("/api/runs/:id/evenements", async (c) => {
    const debut = performance.now();
    const runId = c.req.param("id");
    if (!RUN_ID.test(runId)) return c.json({ erreur: "Identifiant de run invalide." }, 400);
    const controleur = new AbortController();
    let rep: Response;
    try {
      rep = await hermes.evenementsRun(runId, controleur.signal);
    } catch {
      return c.json({ erreur: "Hermes ne répond pas." }, 502);
    }
    if (!rep.ok || !rep.body) return erreurAmont(c, rep);
    const corps = rep.body;
    return streamSSE(c, async (stream) => {
      stream.onAbort(() => controleur.abort());
      const arreterKeepalive = ecrireKeepalive(stream);
      try {
        for await (const message of lireFluxSse(corps)) {
          const ev = traduireEvenementRun(message);
          if (!ev) continue;
          await envoyer(stream, ev);
          if (TYPES_TERMINAUX.has(ev.type)) break;
        }
      } catch {
        if (!stream.aborted) await envoyer(stream, { type: "run.failed", erreur: "Flux interrompu." });
      } finally {
        arreterKeepalive();
        controleur.abort();
        journaliserFlux(c, debut);
      }
    });
  });

  app.post("/api/runs/:id/stop", async (c) => {
    const runId = c.req.param("id");
    if (!RUN_ID.test(runId)) return c.json({ erreur: "Identifiant de run invalide." }, 400);
    if (!estJson(c)) return c.json({ erreur: "Envoie du JSON." }, 415);
    try {
      const rep = await hermes.arreterRun(runId);
      if (!rep.ok) return erreurAmont(c, rep, "stop");
      return c.json({ statut: "arret_demande" }, 202);
    } catch {
      return c.json({ erreur: "Hermes ne répond pas." }, 502);
    }
  });

  app.post("/api/runs/:id/validation", async (c) => {
    const runId = c.req.param("id");
    if (!RUN_ID.test(runId)) return c.json({ erreur: "Identifiant de run invalide." }, 400);
    const demande = await lireJson(c, demandeValidationSchema);
    if (!demande.ok) return demande.reponse;
    try {
      const rep = await hermes.repondreValidation(runId, demande.valeur.choix, demande.valeur.requestId);
      if (!rep.ok) return erreurAmont(c, rep, "validation");
      return c.json({ choix: demande.valeur.choix });
    } catch {
      return c.json({ erreur: "Hermes ne répond pas." }, 502);
    }
  });

  // Toute autre route /api/* n'existe pas : rien n'est relayé « au cas où ».
  app.all("/api/*", (c) => c.json({ erreur: "Route inconnue." }, 404));

  if (statique) {
    app.use("/*", statique.fichiers);
    app.get("*", statique.index);
  }

  app.onError((_err, c) => c.json({ erreur: "Erreur interne." }, 500));

  return app;
}

function estJson(c: Context) {
  return (c.req.header("content-type") ?? "").toLowerCase().startsWith("application/json");
}

/** Lit un corps JSON et le valide. Exiger application/json bloque les formulaires d'un autre site. */
async function lireJson<T>(
  c: Context,
  schema: ZodType<T>,
): Promise<{ ok: true; valeur: T } | { ok: false; reponse: Response }> {
  if (!estJson(c)) return { ok: false, reponse: c.json({ erreur: "Envoie du JSON." }, 415) };
  const brut: unknown = await c.req.json().catch(() => undefined);
  const resultat = schema.safeParse(brut);
  if (!resultat.success) return { ok: false, reponse: c.json({ erreur: "Demande invalide." }, 400) };
  return { ok: true, valeur: resultat.data };
}

/** Traduit une erreur de Hermes sans recopier son corps (il peut contenir des détails internes). */
function erreurAmont(c: Context, rep: Response, contexte?: "stop" | "validation") {
  void rep.body?.cancel().catch(() => undefined);
  // Hermes v1.0.8 répond 400 invalid_params à une validation qui n'attend plus : ce n'est pas une panne.
  if (rep.status === 400 && contexte === "validation") {
    return c.json({ erreur: "Aucune validation en attente pour ce run." }, 409);
  }
  if (rep.status === 400 && contexte === "stop") return c.json({ erreur: "Hermes refuse cette action maintenant." }, 409);
  if (rep.status === 401 || rep.status === 403) return c.json({ erreur: "Hermes refuse la clé du serveur." }, 502);
  if (rep.status === 404) return c.json({ erreur: "Run introuvable." }, 404);
  if (rep.status === 409) return c.json({ erreur: "Hermes refuse cette action maintenant." }, 409);
  if (rep.status === 429) return c.json({ erreur: "Trop de runs en cours. Réessaie dans un instant." }, 429);
  return c.json({ erreur: "Hermes a répondu par une erreur." }, 502);
}
