/**
 * Arrêt propre sur SIGTERM (`docker compose stop`) et SIGINT (Ctrl+C).
 * Dans le conteneur, Bun tourne en PID 1 : un signal sans gestionnaire y est ignoré, et Docker
 * tue le processus au bout de 10 s (code 137, constat U14 de la recette).
 */
export type ServeurArretable = { stop(fermerConnexions?: boolean): Promise<void> };

export function arretPropre(
  serveur: ServeurArretable,
  sortir: (code: number) => void = (code) => process.exit(code),
  journal: (ligne: string) => void = (ligne) => console.log(ligne),
) {
  let enCours = false;
  return async (signal: string) => {
    if (enCours) return;
    enCours = true;
    journal(`${signal} reçu : arrêt de l'interface.`);
    // true : les flux SSE ouverts sont coupés tout de suite. Le run continue côté Hermes,
    // et le navigateur le reprend quand l'interface redémarre (leçon sur la reprise).
    await serveur.stop(true).catch(() => undefined);
    sortir(0);
  };
}
