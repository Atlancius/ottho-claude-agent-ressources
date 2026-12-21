/**
 * Faux Hermes local, pour les tests et le mode `bun run dev:faux`.
 * Il imite seulement les routes de l'API serveur Hermes que l'interface utilise,
 * avec les formats relevés dans la doc et le code de Hermes v1.0.8 :
 * - SSE des runs : `id: N` puis `data: {"event": ..., "run_id": ..., "timestamp": ..., "seq": N}` ;
 * - commentaires `: open` et `: keepalive` ;
 * - `/v1/chat/completions` en `chat.completion.chunk` + `event: hermes.tool.progress`.
 * Aucun modèle, aucun outil réel : des scénarios écrits à l'avance, choisis selon le message.
 */

type Evenement = Record<string, unknown> & { event: string };
type Validation = { requestId: string; promptId: string; resoudre: (choix: string) => void };

type Run = {
  id: string;
  statut: string;
  journal: Evenement[];
  abonnes: Set<(ev: Evenement | null) => void>;
  termine: boolean;
  stop: boolean;
  validation: Validation | null;
  generation: number;
  sortie: string;
};

export type AppelEnregistre = {
  methode: string;
  chemin: string;
  autorise: boolean;
  sessionId: string | null;
  corps: unknown;
};

export type OptionsFaux = {
  cle: string;
  port?: number;
  /** Imite le mode « canonique » du gateway : validation par prompt_id et execution_generation. */
  modeCanonique?: boolean;
  /** Pause entre deux événements d'un scénario. */
  pasMs?: number;
};

export function demarrerFauxHermes({ cle, port = 0, modeCanonique = false, pasMs = 15 }: OptionsFaux) {
  const runs = new Map<string, Run>();
  const appels: AppelEnregistre[] = [];
  let compteur = 0;
  const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

  const pousser = (run: Run, ev: Evenement) => {
    const complet: Evenement = { ...ev, run_id: run.id, timestamp: Date.now() / 1000 };
    run.journal.push(complet);
    for (const abonne of run.abonnes) abonne(complet);
  };

  const terminer = (run: Run, statut: string, champs: Record<string, unknown> = {}) => {
    run.statut = statut;
    run.termine = true;
    pousser(run, { event: `run.${statut}`, ...champs });
    for (const abonne of run.abonnes) abonne(null);
  };

  const ecrireTexte = async (run: Run, texte: string) => {
    for (const mot of texte.split(/(?<= )/)) {
      if (run.stop) return false;
      run.sortie += mot;
      pousser(run, { event: "message.delta", delta: mot });
      await attendre(pasMs);
    }
    return true;
  };

  // Comme Hermes v1.0.8 : run.completed porte `usage` (tokens) et `runtime` (modèle qui a servi).
  // Le modèle s'appelle « faux-hermes-1 » : aucun vrai modèle ne répond ici.
  const RUNTIME = { provider: "local", model: "faux-hermes-1", route_source: "global" };
  const usage = (entree: number, sortie: number, cacheLu = 0) => ({
    input_tokens: entree,
    output_tokens: sortie,
    total_tokens: entree + sortie,
    cache_read_tokens: cacheLu,
    cache_write_tokens: 0,
  });
  const fini = (run: Run, u: ReturnType<typeof usage>) =>
    terminer(run, "completed", { completed: true, output: run.sortie, usage: u, runtime: RUNTIME });

  /** Un outil qui démarre, travaille `pas` pauses, puis se termine. Rend false si STOP. */
  const outil = async (run: Run, id: string, tool: string, preview: string, duree: number, pas: number) => {
    pousser(run, { event: "tool.started", tool, preview, tool_call_id: id });
    for (let i = 0; i < pas; i++) {
      if (run.stop) return false;
      await attendre(pasMs);
    }
    pousser(run, { event: "tool.completed", tool, duration: duree, error: false, tool_call_id: id, preview: "" });
    return true;
  };

  async function executer(run: Run, entree: string) {
    const texte = entree.toLowerCase();
    await attendre(pasMs);
    if (texte.includes("fournisseur")) {
      // Panne vue pendant nos tests sur un vrai Hermes v1.0.8 sans fournisseur de modèle : run.failed en quelques secondes.
      await attendre(pasMs * 4);
      return terminer(run, "failed", { error: "Hermes is not connected to any AI provider yet." });
    }
    if (texte.includes("long")) {
      for (let i = 0; i < 400 && !run.stop; i++) {
        pousser(run, { event: "message.delta", delta: `Ligne ${i + 1} de l'inventaire du fournil. ` });
        await attendre(Math.max(pasMs, 20));
      }
      if (run.stop) return terminer(run, "cancelled", { completed: false, interrupted: true });
      return fini(run, usage(3020, 2875));
    }
    if (texte.includes("supprime") || texte.includes("validation")) {
      pousser(run, { event: "tool.started", tool: "terminal", preview: "rm -rf /tmp/commandes-test", tool_call_id: "call_v1" });
      const choix = await new Promise<string>((resoudre) => {
        run.generation += 1;
        run.validation = { requestId: "req-1", promptId: "prm-1", resoudre };
        run.statut = "waiting_for_approval";
        pousser(run, {
          event: "approval.request",
          command: "rm -rf /tmp/commandes-test",
          description: "Suppression récursive",
          pattern_key: "recursive_delete",
          allow_permanent: true,
          allow_session: true,
          choices: ["once", "session", "always", "deny"],
          request_id: "req-1",
        });
      });
      run.validation = null;
      run.statut = "running";
      pousser(run, { event: "approval.responded", choice: choix, resolved: 1 });
      const refuse = choix === "deny";
      pousser(run, {
        event: "tool.completed",
        tool: "terminal",
        duration: 0.2,
        error: refuse,
        tool_call_id: "call_v1",
        preview: refuse ? "BLOCKED: refusé par l'utilisateur" : "",
      });
      const ok = await ecrireTexte(run, refuse ? "Commande refusée, rien n'a été supprimé." : "Dossier de test supprimé.");
      if (!ok) return terminer(run, "cancelled", { completed: false, interrupted: true });
      return fini(run, usage(2210, 64, 1408));
    }
    if (texte.includes("commande")) {
      // Scénario de démonstration de la Boulangerie Durand : trois outils, puis la réponse.
      const etapes: [string, string, string, number, number][] = [
        ["call_c1", "read_file", "commandes/noel-2026.csv", 0.62, 6],
        ["call_c2", "terminal", "python3 compter_buches.py --jour 2026-12-24", 1.38, 12],
        ["call_c3", "write_file", "fournil/plan-cuisson-24-decembre.md", 0.21, 3],
      ];
      for (const [id, tool, preview, duree, pas] of etapes) {
        if (!(await outil(run, id, tool, preview, duree, pas))) {
          return terminer(run, "cancelled", { completed: false, interrupted: true });
        }
      }
      const ok = await ecrireTexte(
        run,
        "Pour le 24 décembre, il faut 38 bûches (dont 12 chocolat-poire), 214 baguettes tradition " +
          "et 9 plateaux de petits fours. Le plan de cuisson est dans fournil/plan-cuisson-24-decembre.md : " +
          "premier enfournement à 4 h 10.",
      );
      if (!ok) return terminer(run, "cancelled", { completed: false, interrupted: true });
      return fini(run, usage(4182, 391, 2944));
    }
    if (texte.includes("canonique")) {
      // Chemin « admission » de Hermes v1.0.8 (api_server_runs.py) : tool.completed sans durée (donc 0)
      // et runtime nettoyé mais vide (model "", provider ""). Vu sur un VPS, test du 21/12/2026.
      pousser(run, { event: "tool.started", tool: "terminal", preview: "sleep 40", tool_call_id: "call_c" });
      for (let i = 0; i < 6 && !run.stop; i++) await attendre(pasMs);
      pousser(run, { event: "tool.completed", tool: "terminal", duration: 0, error: run.stop, tool_call_id: "call_c", preview: "" });
      if (run.stop) return terminer(run, "cancelled", { completed: false, interrupted: true });
      const ok = await ecrireTexte(run, "Fait. ");
      if (!ok) return terminer(run, "cancelled", { completed: false, interrupted: true });
      return terminer(run, "completed", {
        completed: true,
        output: run.sortie,
        // Comme le vrai Hermes sur ce chemin : ni cache_read_tokens ni cache_write_tokens.
        usage: { input_tokens: 19_400, output_tokens: 210, total_tokens: 19_610 },
        runtime: { provider: "", model: "", route_source: "global" },
      });
    }
    if (texte.includes("outil") || texte.includes("heure")) {
      pousser(run, { event: "tool.started", tool: "terminal", preview: "date", tool_call_id: "call_1" });
      await attendre(pasMs * 2);
      pousser(run, { event: "tool.completed", tool: "terminal", duration: 0.05, error: false, tool_call_id: "call_1", preview: "lun. 21 déc. 2026 08:00" });
    }
    const ok = await ecrireTexte(run, "Bonjour, ici le faux Hermes de la Boulangerie Durand. ");
    if (!ok) return terminer(run, "cancelled", { completed: false, interrupted: true });
    return fini(run, usage(1240, 52, 896));
  }

  const json = (corps: unknown, status = 200) =>
    new Response(JSON.stringify(corps), { status, headers: { "Content-Type": "application/json" } });
  const erreur = (status: number, message: string, code?: string) =>
    json({ error: { message, type: "invalid_request_error", code: code ?? null } }, status);

  const fluxRun = (run: Run) => {
    const encodeur = new TextEncoder();
    let seq = 0;
    let fermer: (() => void) | null = null;
    return new ReadableStream<Uint8Array>({
      start(controleur) {
        const ecrire = (s: string) => controleur.enqueue(encodeur.encode(s));
        const envoyer = (ev: Evenement) => {
          const n = seq++;
          ecrire(`id: ${n}\ndata: ${JSON.stringify({ ...ev, seq: n })}\n\n`);
        };
        ecrire(": open\n\n");
        for (const ev of run.journal) envoyer(ev);
        if (run.termine) {
          ecrire(": stream closed\n\n");
          controleur.close();
          return;
        }
        const keepalive = setInterval(() => ecrire(": keepalive\n\n"), 1_000);
        const abonne = (ev: Evenement | null) => {
          if (ev) return envoyer(ev);
          clearInterval(keepalive);
          run.abonnes.delete(abonne);
          ecrire(": stream closed\n\n");
          controleur.close();
        };
        run.abonnes.add(abonne);
        fermer = () => {
          clearInterval(keepalive);
          run.abonnes.delete(abonne);
        };
      },
      cancel() {
        fermer?.();
      },
    });
  };

  const fluxChat = (entree: string) => {
    const encodeur = new TextEncoder();
    const texte = entree.toLowerCase();
    return new ReadableStream<Uint8Array>({
      async start(controleur) {
        const ecrire = (s: string) => controleur.enqueue(encodeur.encode(s));
        const morceau = (delta: Record<string, unknown>, fin: string | null = null) =>
          ecrire(
            `data: ${JSON.stringify({
              id: "chatcmpl-faux",
              object: "chat.completion.chunk",
              created: 1766300000,
              model: "hermes-agent",
              choices: [{ index: 0, delta, finish_reason: fin }],
            })}\n\n`,
          );
        morceau({ role: "assistant" });
        if (texte.includes("outil") || texte.includes("heure")) {
          ecrire(
            `event: hermes.tool.progress\ndata: ${JSON.stringify({
              tool: "terminal",
              emoji: "",
              label: "date",
              toolCallId: "call_1",
              status: "running",
            })}\n\n`,
          );
        }
        for (const mot of "Bonjour depuis le faux Hermes.".split(/(?<= )/)) {
          morceau({ content: mot });
          await attendre(pasMs);
        }
        morceau({}, "stop");
        ecrire("data: [DONE]\n\n");
        controleur.close();
      },
    });
  };

  const serveur = Bun.serve({
    port,
    hostname: "127.0.0.1",
    idleTimeout: 30,
    async fetch(req) {
      const url = new URL(req.url);
      const chemin = url.pathname;
      const autorise = req.headers.get("authorization") === `Bearer ${cle}`;
      let corps: unknown = null;
      if (req.method === "POST") corps = await req.json().catch(() => null);
      appels.push({ methode: req.method, chemin, autorise, sessionId: req.headers.get("x-hermes-session-id"), corps });

      if (req.method === "GET" && (chemin === "/health" || chemin === "/v1/health")) return json({ status: "ok" });
      if (!autorise) return erreur(401, "Invalid API key", "invalid_api_key");

      if (req.method === "GET" && chemin === "/v1/models") {
        return json({ object: "list", data: [{ id: "hermes-agent", object: "model", owned_by: "hermes" }] });
      }
      if (req.method === "GET" && chemin === "/v1/capabilities") {
        return json({ object: "capabilities", platform: "hermes-agent", features: { run_submission: true } });
      }
      if (req.method === "GET" && chemin === "/v1/toolsets") {
        // Forme réelle de Hermes v1.0.8 (`_handle_toolsets`) : une enveloppe { object, platform, data }.
        // La doc montre un tableau nu ; le test du 21/12/2026 a vu l'enveloppe sur le vrai Hermes.
        return json({ object: "list", platform: "api_server", data: [
          { name: "terminal", label: "Terminal", description: "Commandes shell", enabled: true, configured: true, tools: ["terminal", "process"] },
          { name: "file", label: "Fichiers", description: "Lire et écrire", enabled: true, configured: true, tools: ["read_file", "write_file", "patch", "search_files"] },
          { name: "web", label: "Web", description: "Recherche", enabled: true, configured: true, tools: ["web_search", "web_extract"] },
          { name: "browser", label: "Navigateur", description: "Pilotage", enabled: false, configured: false, tools: ["browser_navigate", "browser_click"] },
          { name: "code_execution", label: "Code", description: "Python isolé", enabled: true, configured: true, tools: ["execute_code"] },
          { name: "delegation", label: "Délégation", description: "Sous-agents", enabled: true, configured: true, tools: ["delegate_task"] },
          { name: "<b>piège</b>", label: "x", description: "nom piégé pour les tests", enabled: true, configured: true, tools: ["<img src=x onerror=alert(1)>"] },
        ] });
      }
      if (req.method === "GET" && chemin === "/v1/capabilities") {
        return json({
          object: "hermes.api_server.capabilities",
          platform: "hermes-agent",
          model: "hermes-agent",
          auth: { type: "bearer", required: true },
          features: { chat_completions: true, run_submission: true, run_events_sse: true, run_stop: true, run_approval: true },
        });
      }
      if (req.method === "POST" && chemin === "/v1/chat/completions") {
        const c = corps as { messages?: { role: string; content: string }[] } | null;
        const dernier = c?.messages?.at(-1)?.content ?? "";
        return new Response(fluxChat(String(dernier)), {
          headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" },
        });
      }
      if (req.method === "POST" && chemin === "/v1/runs") {
        const c = corps as { input?: unknown } | null;
        if (typeof c?.input !== "string" || c.input === "") return erreur(400, "input is required");
        const enCours = [...runs.values()].filter((r) => !r.termine).length;
        if (enCours >= 10) return erreur(429, "Too many concurrent runs (max 10)");
        const run: Run = {
          id: `run_faux${++compteur}`,
          statut: "running",
          journal: [],
          abonnes: new Set(),
          termine: false,
          stop: false,
          validation: null,
          generation: 0,
          sortie: "",
        };
        runs.set(run.id, run);
        void executer(run, c.input);
        return json({ run_id: run.id, status: "started", replayed: false }, 202);
      }

      const m = chemin.match(/^\/v1\/runs\/([^/]+)(?:\/(events|stop|approval))?$/);
      if (m) {
        const run = runs.get(decodeURIComponent(m[1] ?? ""));
        if (!run) return erreur(404, "Run not found", "run_not_found");
        const action = m[2];
        if (req.method === "GET" && !action) {
          const enAttente =
            modeCanonique && run.validation
              ? [{ kind: "approval", prompt_id: run.validation.promptId, command: "rm -rf /tmp/commandes-test" }]
              : [];
          return json({
            object: "hermes.run",
            run_id: run.id,
            status: run.statut,
            output: run.sortie,
            ...(modeCanonique ? { pending_controls: enAttente, execution_generation: run.generation } : {}),
          });
        }
        if (req.method === "GET" && action === "events") {
          return new Response(fluxRun(run), {
            headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" },
          });
        }
        if (req.method === "POST" && action === "stop") {
          // Comme Hermes v1.0.8 (relevé pendant nos tests) : STOP sur un run terminé répond 200 avec le run.
          if (run.termine) return json({ object: "hermes.run", run_id: run.id, status: run.statut });
          run.stop = true;
          run.statut = "stopping";
          if (run.validation) run.validation.resoudre("deny");
          return json({ run_id: run.id, status: "stopping" });
        }
        if (req.method === "POST" && action === "approval") {
          const c = (corps ?? {}) as Record<string, unknown>;
          // Hermes v1.0.8 répond 400 invalid_params quand aucune validation n'attend (relevé pendant nos tests).
          if (!run.validation) return erreur(400, "invalid_params", "invalid_params");
          const choix = String(c.choice ?? "");
          if (modeCanonique) {
            const cles = Object.keys(c).sort().join(",");
            if (cles !== "choice,execution_generation,request_id") return erreur(400, "invalid_params", "invalid_params");
            if (c.request_id !== run.validation.promptId || c.execution_generation !== run.generation) {
              return erreur(409, "stale_generation", "stale_generation");
            }
          } else if (c.request_id !== undefined && c.request_id !== run.validation.requestId) {
            return erreur(409, "approval_not_pending", "approval_not_pending");
          }
          if (!["once", "session", "always", "deny"].includes(choix)) {
            return erreur(400, "Invalid approval choice", "invalid_approval_choice");
          }
          run.validation.resoudre(choix);
          return json({ object: "hermes.run.approval_response", run_id: run.id, choice: choix, resolved: 1 });
        }
      }
      return erreur(404, "Not found");
    },
  });

  return {
    url: `http://127.0.0.1:${serveur.port}`,
    port: serveur.port,
    appels,
    arreter: () => serveur.stop(true),
  };
}
