import { useSyncExternalStore } from "react";

export const ACCENTS = ["terracotta", "sage", "ochre", "clay"] as const;
export type Accent = (typeof ACCENTS)[number];

const listeners = new Set<() => void>();
const read = (): Accent => {
  const a = document.documentElement.dataset.accent as Accent | undefined;
  return a && ACCENTS.includes(a) ? a : "terracotta";
};

export function useAccent() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    read,
    () => "terracotta" as Accent,
  );
}

/** Cycle to the next earthy accent colour and return its name. */
export function cycleAccent(): Accent {
  const next = ACCENTS[(ACCENTS.indexOf(read()) + 1) % ACCENTS.length];
  if (next === "terracotta") delete document.documentElement.dataset.accent;
  else document.documentElement.dataset.accent = next;
  try {
    localStorage.setItem("accent", next);
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((l) => l());
  return next;
}
