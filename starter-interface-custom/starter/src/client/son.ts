import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Le son du cockpit : de petites notes synthétisées par le navigateur (Web Audio), aucun fichier chargé.
 * Coupé par défaut. Allumé par un clic (les navigateurs n'autorisent le son qu'après un geste).
 */
export type Signal = "outil" | "accord" | "stop" | "fin" | "erreur";

const NOTES: Record<Signal, { f: number[]; duree: number; forme: OscillatorType }> = {
  outil: { f: [660, 990], duree: 0.07, forme: "triangle" },
  accord: { f: [523, 784, 1046], duree: 0.12, forme: "sine" },
  stop: { f: [440, 330, 220], duree: 0.09, forme: "square" },
  fin: { f: [523, 659, 784], duree: 0.1, forme: "sine" },
  erreur: { f: [311, 233], duree: 0.14, forme: "sawtooth" },
};

const CLE = "comptoir.son";

export function useSon() {
  const [actif, setActif] = useState(() => {
    try {
      return typeof localStorage !== "undefined" && localStorage.getItem(CLE) === "1";
    } catch {
      return false;
    }
  });
  const contexte = useRef<AudioContext | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CLE, actif ? "1" : "0");
    } catch {
      // stockage refusé : le réglage vaut pour cette page seulement
    }
  }, [actif]);

  const basculer = useCallback(() => {
    setActif((a) => {
      if (!a && typeof window !== "undefined" && "AudioContext" in window) {
        contexte.current ??= new AudioContext();
        void contexte.current.resume();
      }
      return !a;
    });
  }, []);

  const jouer = useCallback(
    (signal: Signal) => {
      if (!actif || typeof window === "undefined" || !("AudioContext" in window)) return;
      const ctx = (contexte.current ??= new AudioContext());
      const note = NOTES[signal];
      let t = ctx.currentTime;
      for (const f of note.f) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = note.forme;
        osc.frequency.value = f;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(note.forme === "sine" ? 0.08 : 0.04, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + note.duree);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + note.duree + 0.02);
        t += note.duree * 0.8;
      }
    },
    [actif],
  );

  return { actif, basculer, jouer };
}
