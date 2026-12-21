import { z } from "zod";

/**
 * Les seuls événements que le navigateur reçoit. Le serveur lit le flux de Hermes,
 * garde ces types-là, retire les champs inutiles et jette tout le reste.
 * Les noms sont ceux de Hermes (`GET /v1/runs/{id}/events`), pour que tu les retrouves dans sa doc.
 */

const texteCourt = (max: number) => z.string().max(max);

/** Choix proposés dans l'interface : une seule fois, ou refuser. Jamais « toujours ». */
export const CHOIX_VALIDATION = ["once", "deny"] as const;
export type ChoixValidation = (typeof CHOIX_VALIDATION)[number];

const compte = z.number().int().nonnegative().max(1_000_000_000);

/** Tokens d'un run (champ `usage` de Hermes), renommés en français. Le coût n'est pas fourni par l'API. */
export const usageSchema = z.object({
  entree: compte,
  sortie: compte,
  total: compte,
  /** null : Hermes ne l'a pas fourni (son chemin « admission » n'envoie que input, output et total). */
  cacheLu: compte.nullable(),
  cacheEcrit: compte.nullable(),
});
export type Usage = z.infer<typeof usageSchema>;

export const evenementUiSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("message.delta"), delta: texteCourt(20_000) }),
  z.object({
    type: z.literal("tool.started"),
    outil: texteCourt(200),
    apercu: texteCourt(2_000),
    appelId: texteCourt(200).nullable(),
  }),
  z.object({
    type: z.literal("tool.completed"),
    outil: texteCourt(200),
    duree: z.number().nonnegative(),
    erreur: z.boolean(),
    appelId: texteCourt(200).nullable(),
  }),
  z.object({
    type: z.literal("approval.request"),
    commande: texteCourt(4_000),
    description: texteCourt(4_000),
    choix: z.array(z.enum(CHOIX_VALIDATION)),
    requestId: texteCourt(256).nullable(),
  }),
  z.object({ type: z.literal("approval.responded"), choix: texteCourt(20) }),
  z.object({
    type: z.literal("run.completed"),
    sortie: texteCourt(200_000),
    // Hermes joint au run.completed le compte de tokens et le modèle qui a vraiment servi.
    usage: usageSchema.nullable().optional(),
    modele: texteCourt(120).nullable().optional(),
    fournisseur: texteCourt(60).nullable().optional(),
  }),
  z.object({ type: z.literal("run.failed"), erreur: texteCourt(2_000) }),
  z.object({ type: z.literal("run.cancelled") }),
  z.object({ type: z.literal("run.interrupted"), erreur: texteCourt(2_000) }),
]);

export type EvenementUi = z.infer<typeof evenementUiSchema>;

export const TYPES_TERMINAUX = new Set<EvenementUi["type"]>([
  "run.completed",
  "run.failed",
  "run.cancelled",
  "run.interrupted",
]);

/** Corps accepté par `POST /api/runs` et `POST /api/chat`. */
export const demandeMessageSchema = z.object({
  message: z.string().trim().min(1).max(8_000),
  sessionId: z
    .string()
    .regex(/^[A-Za-z0-9_-]{8,64}$/)
    .optional(),
});
export type DemandeMessage = z.infer<typeof demandeMessageSchema>;

/** Corps accepté par `POST /api/runs/:id/validation`. */
export const demandeValidationSchema = z.object({
  choix: z.enum(CHOIX_VALIDATION),
  requestId: z.string().min(1).max(256).optional(),
});
export type DemandeValidation = z.infer<typeof demandeValidationSchema>;

/** Format d'un identifiant de run accepté dans une URL. */
export const RUN_ID = /^[A-Za-z0-9_-]{1,128}$/;

/**
 * Outils chargés par l'agent (`GET /v1/toolsets` de Hermes v1.0.8), réduits à ce que l'écran affiche :
 * le nom du groupe, s'il est actif, et le nom de ses outils. Aucune description, aucune configuration.
 */
export const outilsAgentSchema = z.object({
  groupes: z
    .array(
      z.object({
        nom: texteCourt(64),
        actif: z.boolean(),
        outils: z.array(texteCourt(64)).max(80),
      }),
    )
    .max(40),
  total: z.number().int().nonnegative().max(5_000),
});
export type OutilsAgent = z.infer<typeof outilsAgentSchema>;
