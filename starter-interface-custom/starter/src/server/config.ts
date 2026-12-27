import { z } from "zod";

/**
 * Configuration lue dans l'environnement. Règle : si la clé Hermes manque ou est trop courte,
 * le serveur refuse de démarrer (« fail closed »). Jamais de mode « sans clé = sans contrôle ».
 */
const schema = z.object({
  HERMES_URL: z.url({ protocol: /^https?$/ }),
  HERMES_API_KEY: z.string().min(32, "HERMES_API_KEY doit faire au moins 32 caractères"),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  // Sur ton ordinateur : la boucle locale seulement. 0.0.0.0 est réservé au conteneur (Dockerfile),
  // où aucun port n'est publié et où Traefik demande le mot de passe avant de relayer.
  ADRESSE_ECOUTE: z.enum(["127.0.0.1", "0.0.0.0"]).default("127.0.0.1"),
});

export type Config = {
  hermesUrl: string;
  hermesCle: string;
  port: number;
  adresseEcoute: "127.0.0.1" | "0.0.0.0";
};

export class ConfigInvalide extends Error {}

export function lireConfig(env: Record<string, string | undefined>): Config {
  const resultat = schema.safeParse({
    HERMES_URL: env.HERMES_URL || undefined,
    HERMES_API_KEY: env.HERMES_API_KEY || undefined,
    PORT: env.PORT || undefined,
    ADRESSE_ECOUTE: env.ADRESSE_ECOUTE || undefined,
  });
  if (!resultat.success) {
    // On nomme les variables en cause, jamais leur valeur.
    const variables = [...new Set(resultat.error.issues.map((i) => String(i.path[0])))];
    throw new ConfigInvalide(`Configuration invalide : ${variables.join(", ")}`);
  }
  return {
    hermesUrl: resultat.data.HERMES_URL.replace(/\/+$/, ""),
    hermesCle: resultat.data.HERMES_API_KEY,
    port: resultat.data.PORT,
    adresseEcoute: resultat.data.ADRESSE_ECOUTE,
  };
}
