import { useSyncExternalStore } from "react";

/** Trois mises en page : large (3 volets), moyen (2 volets + tiroir), mobile (une colonne + dock). */
export type Ecran = "large" | "moyen" | "mobile";

const MOBILE = "(max-width: 860px)";
const MOYEN = "(max-width: 1179px)";

function lire(): Ecran {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return "large";
  if (window.matchMedia(MOBILE).matches) return "mobile";
  if (window.matchMedia(MOYEN).matches) return "moyen";
  return "large";
}

function abonner(prevenir: () => void) {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => undefined;
  const listes = [MOBILE, MOYEN].map((q) => window.matchMedia(q));
  for (const l of listes) l.addEventListener("change", prevenir);
  return () => {
    for (const l of listes) l.removeEventListener("change", prevenir);
  };
}

export const useEcran = () => useSyncExternalStore(abonner, lire, (): Ecran => "large");
