import { useSyncExternalStore } from "react";

export const ACCENTS = ["red", "blue", "green", "violet"] as const;
export type Accent = (typeof ACCENTS)[number];

const listeners = new Set<() => void>();
const read = (): Accent => {
  const a = document.documentElement.dataset.accent as Accent | undefined;
  return a && ACCENTS.includes(a) ? a : "red";
};

export function useAccent() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    read,
    () => "red" as Accent,
  );
}

/** Cycle to the next accent colour and return its name. */
export function cycleAccent(): Accent {
  const next = ACCENTS[(ACCENTS.indexOf(read()) + 1) % ACCENTS.length];
  if (next === "red") delete document.documentElement.dataset.accent;
  else document.documentElement.dataset.accent = next;
  try {
    localStorage.setItem("accent", next);
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((l) => l());
  return next;
}
