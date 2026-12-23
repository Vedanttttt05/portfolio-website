import { useSyncExternalStore } from "react";

/** Whether things move. Follows the system setting until the visitor picks for themselves in the footer. */
const listeners = new Set<() => void>();
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

const stored = () => {
  try {
    return localStorage.getItem("motion");
  } catch {
    return null;
  }
};
const read = () => {
  const choice = stored();
  return choice ? choice === "on" : !calm.matches;
};

let on = read();
const update = () => {
  on = read();
  listeners.forEach((l) => l());
};
calm.addEventListener("change", update);

export const motionOn = () => on;

export function setMotion(next: boolean) {
  try {
    localStorage.setItem("motion", next ? "on" : "off");
  } catch {
    /* storage unavailable: the choice lasts until the page is closed */
  }
  on = next;
  listeners.forEach((l) => l());
}

export const useMotionOn = () =>
  useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => on,
  );
