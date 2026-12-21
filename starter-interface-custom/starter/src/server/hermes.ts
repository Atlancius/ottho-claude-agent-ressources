import {
  CHOIX_VALIDATION,
  evenementUiSchema,
  outilsAgentSchema,
  type OutilsAgent,
  type ChoixValidation,
  type EvenementUi,
} from "../shared/evenements";
import type { MessageSse } from "../shared/sse";

/**
 * Client de l'API serveur Hermes (doc officielle : user-guide/features/api-server).
 * Liste blanche : seules les méthodes ci-dessous existent. Pas de « proxy générique »
 * qui relaierait n'importe quel chemin vers Hermes.
 */
export class ClientHermes {
  constructor(
    private readonly baseUrl: string,
    private readonly cle: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  private appel(chemin: string, init: RequestInit = {}, delaiMs: number | null = 15_000) {
    const entetes = new Headers(init.headers);
    entetes.set("Authorization", `Bearer ${this.cle}`);
    if (init.body !== undefined) entetes.set("Content-Type", "application/json");
    const signaux = [init.signal, delaiMs === null ? null : AbortSignal.timeout(delaiMs)].filter(
      (s): s is AbortSignal => s instanceof AbortSignal,
    );
    return this.fetchImpl(`${this.baseUrl}${chemin}`, {
      ...init,
      headers: entetes,
      signal: signaux.length > 0 ? AbortSignal.any(signaux) : null,
    });
  }

  /** GET /health : vivant ou pas. */
  sante() {
    return this.appel("/health", {}, 5_000);
  }

  /**
   * GET /v1/capabilities : sert seulement à savoir si Hermes accepte la clé. `/health` ne demande
   * aucune clé ; sans ce second appel, une mauvaise clé passerait pour « en ligne ».
   */
  verifierCle() {
    return this.appel("/v1/capabilities", {}, 5_000);
  }

  /** GET /v1/toolsets : les groupes d'outils de l'agent, en lecture seule (leçon « Santé, compétences et outils de l'agent »). */
  groupesOutils() {
    return this.appel("/v1/toolsets", {}, 8_000);
  }

  /** POST /v1/chat/completions en streaming (leçon « Le serveur intermédiaire en Hono », la version la plus simple). */
  chatEnFlux(message: string, sessionId: string | undefined, signal: AbortSignal) {
    const entetes: Record<string, string> = {};
    if (sessionId) entetes["X-Hermes-Session-Id"] = sessionId;
    return this.appel(
      "/v1/chat/completions",
      {
        method: "POST",
        headers: entetes,
        signal,
        body: JSON.stringify({
          model: "hermes-agent",
          stream: true,
          messages: [{ role: "user", content: message }],
        }),
      },
      null,
    );
  }

  /** POST /v1/runs : démarre un run, renvoie { run_id, status }. */
  demarrerRun(message: string, sessionId: string | undefined) {
    const corps: Record<string, string> = { input: message };
    if (sessionId) corps.session_id = sessionId;
    return this.appel("/v1/runs", { method: "POST", body: JSON.stringify(corps) });
  }

  /** GET /v1/runs/{id}/events : flux SSE du run (deltas, outils, validations, fin). */
  evenementsRun(runId: string, signal: AbortSignal) {
    return this.appel(`/v1/runs/${encodeURIComponent(runId)}/events`, { signal }, null);
  }

  /** GET /v1/runs/{id} : état du run (sert à lire les validations en attente). */
  lireRun(runId: string) {
    return this.appel(`/v1/runs/${encodeURIComponent(runId)}`);
  }

  /** POST /v1/runs/{id}/stop : demande l'arrêt au prochain point sûr. */
  arreterRun(runId: string) {
    return this.appel(`/v1/runs/${encodeURIComponent(runId)}/stop`, { method: "POST", body: "{}" });
  }

  /**
   * POST /v1/runs/{id}/approval. Deux formes selon le mode du gateway :
   * - mode canonique : `GET /v1/runs/{id}` expose `pending_controls` ; on répond avec
   *   `request_id` (le prompt_id), `execution_generation` et `choice`, rien d'autre ;
   * - sinon : `{ choice, request_id? }`.
   */
  async repondreValidation(runId: string, choix: ChoixValidation, requestId?: string) {
    let corps: Record<string, unknown> = { choice: choix };
    if (requestId) corps.request_id = requestId;
    const etat = await this.lireRun(runId);
    if (etat.ok) {
      const json: unknown = await etat.json();
      const enAttente = lireValidationEnAttente(json, requestId);
      if (enAttente) {
        corps = {
          request_id: enAttente.promptId,
          execution_generation: enAttente.generation,
          choice: choix,
        };
      }
    }
    return this.appel(`/v1/runs/${encodeURIComponent(runId)}/approval`, {
      method: "POST",
      body: JSON.stringify(corps),
    });
  }
}

function lireValidationEnAttente(
  json: unknown,
  requestId: string | undefined,
): { promptId: string; generation: number } | null {
  if (!estObjet(json) || !Array.isArray(json.pending_controls)) return null;
  const generation = json.execution_generation;
  if (typeof generation !== "number") return null;
  for (const controle of json.pending_controls) {
    if (!estObjet(controle) || controle.kind !== "approval") continue;
    const promptId = controle.prompt_id;
    if (typeof promptId !== "string") continue;
    if (requestId && promptId !== requestId) continue;
    return { promptId, generation };
  }
  return null;
}

function estObjet(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

const coupe = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

const nombre = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : 0);

/** `usage` de Hermes (input_tokens, output_tokens…) vers nos noms. Absent ou vide : null. */
function lireUsage(v: unknown) {
  if (!estObjet(v) || typeof v.total_tokens !== "number") return null;
  return {
    entree: nombre(v.input_tokens),
    sortie: nombre(v.output_tokens),
    total: nombre(v.total_tokens),
    // Absent du run.completed réel (test du 21/12/2026) : null, jamais un faux 0 %.
    cacheLu: typeof v.cache_read_tokens === "number" ? nombre(v.cache_read_tokens) : null,
    cacheEcrit: typeof v.cache_write_tokens === "number" ? nombre(v.cache_write_tokens) : null,
  };
}

/**
 * Traduit un événement de `GET /v1/runs/{id}/events` en événement pour le navigateur.
 * Hermes envoie `data: {"event": "tool.started", "run_id": ..., "tool": ..., ...}`.
 * Tout type absent de la liste est jeté (rendu `null`).
 */
export function traduireEvenementRun(message: MessageSse): EvenementUi | null {
  let brut: unknown;
  try {
    brut = JSON.parse(message.data);
  } catch {
    return null;
  }
  if (!estObjet(brut)) return null;
  const nom = typeof brut.event === "string" ? brut.event : message.event;
  const appelId = typeof brut.tool_call_id === "string" ? brut.tool_call_id.slice(0, 200) : null;
  let candidat: unknown;
  switch (nom) {
    case "message.delta":
      candidat = { type: nom, delta: coupe(brut.delta, 20_000) };
      break;
    case "tool.started":
      candidat = { type: nom, outil: coupe(brut.tool, 200), apercu: coupe(brut.preview, 2_000), appelId };
      break;
    case "tool.completed":
      candidat = {
        type: nom,
        outil: coupe(brut.tool, 200),
        duree: typeof brut.duration === "number" && brut.duration >= 0 ? brut.duration : 0,
        erreur: brut.error === true,
        appelId,
      };
      break;
    case "approval.request": {
      const proposes = Array.isArray(brut.choices) ? brut.choices : [];
      candidat = {
        type: nom,
        commande: coupe(brut.command, 4_000),
        description: coupe(brut.description, 4_000),
        // On ne garde que « une fois » et « refuser », même si Hermes propose plus.
        choix: CHOIX_VALIDATION.filter((c) => proposes.includes(c)),
        requestId: typeof brut.request_id === "string" ? brut.request_id.slice(0, 256) : null,
      };
      break;
    }
    case "approval.responded":
      candidat = { type: nom, choix: coupe(brut.choice, 20) };
      break;
    case "run.completed": {
      const servi = estObjet(brut.runtime) ? brut.runtime : {};
      candidat = {
        type: nom,
        sortie: coupe(brut.output, 200_000),
        usage: lireUsage(brut.usage),
        modele: coupe(servi.model, 120) || null,
        fournisseur: coupe(servi.provider, 60) || null,
      };
      break;
    }
    case "run.failed":
      candidat = { type: nom, erreur: coupe(brut.error, 2_000) || "Le run a échoué." };
      break;
    case "run.cancelled":
      candidat = { type: nom };
      break;
    case "run.interrupted":
      candidat = { type: nom, erreur: coupe(brut.error, 2_000) };
      break;
    default:
      return null;
  }
  const valide = evenementUiSchema.safeParse(candidat);
  return valide.success ? valide.data : null;
}

/**
 * Traduit un message du flux `/v1/chat/completions` (format OpenAI + `hermes.tool.progress`).
 * Rend une liste (souvent vide) et signale la fin du flux.
 */
export function traduireMorceauChat(message: MessageSse): { evenements: EvenementUi[]; fin: boolean } {
  if (message.data === "[DONE]") return { evenements: [], fin: true };
  let brut: unknown;
  try {
    brut = JSON.parse(message.data);
  } catch {
    return { evenements: [], fin: false };
  }
  if (!estObjet(brut)) return { evenements: [], fin: false };
  if (message.event === "hermes.tool.progress") {
    const ev = evenementUiSchema.safeParse({
      type: "tool.started",
      outil: coupe(brut.tool, 200),
      apercu: coupe(brut.label, 2_000),
      appelId: typeof brut.toolCallId === "string" ? brut.toolCallId.slice(0, 200) : null,
    });
    return { evenements: ev.success ? [ev.data] : [], fin: false };
  }
  if (message.event !== null) return { evenements: [], fin: false };
  const evenements: EvenementUi[] = [];
  const choix = Array.isArray(brut.choices) ? brut.choices[0] : undefined;
  if (estObjet(choix)) {
    const delta = estObjet(choix.delta) ? choix.delta : {};
    if (typeof delta.content === "string" && delta.content !== "") {
      evenements.push({ type: "message.delta", delta: delta.content.slice(0, 20_000) });
    }
    if (choix.finish_reason === "cancelled") evenements.push({ type: "run.cancelled" });
    if (choix.finish_reason === "error") {
      const erreur = estObjet(brut.error) ? coupe(brut.error.message, 2_000) : "";
      evenements.push({ type: "run.failed", erreur: erreur || "Le tour a échoué." });
    }
  }
  return { evenements, fin: false };
}

/**
 * Réduit la réponse de `GET /v1/toolsets` à `{ groupes, total }` : nom du groupe, actif ou non,
 * noms des outils. Tout le reste (descriptions, configuration) est jeté. Réponse illisible : null.
 * Hermes v1.0.8 renvoie une enveloppe `{ "object": "list", "platform": "api_server", "data": [...] }`
 * (`_handle_toolsets` dans `gateway/platforms/api_server.py`), alors que sa doc montre un tableau nu :
 * on accepte les deux.
 */
export function traduireGroupesOutils(brut: unknown): OutilsAgent | null {
  const liste = Array.isArray(brut) ? brut : estObjet(brut) && Array.isArray(brut.data) ? brut.data : null;
  if (!liste) return null;
  const groupes = liste.filter(estObjet).slice(0, 40).map((g) => ({
    nom: coupe(g.name, 64) || "sans nom",
    actif: g.enabled === true,
    outils: Array.isArray(g.tools) ? g.tools.filter((t): t is string => typeof t === "string").slice(0, 80).map((t) => t.slice(0, 64)) : [],
  }));
  const actifs = new Set(groupes.filter((g) => g.actif).flatMap((g) => g.outils));
  const resultat = outilsAgentSchema.safeParse({ groupes, total: actifs.size });
  return resultat.success ? resultat.data : null;
}
