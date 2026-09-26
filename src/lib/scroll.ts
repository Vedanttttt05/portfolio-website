import Lenis from "lenis";

let lenis: Lenis | null = null;
let locks = 0;

export const NAV_OFFSET = -88;

export function initSmoothScroll() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  lenis = new Lenis({ autoRaf: true, lerp: 0.1, wheelMultiplier: 1 });
}

export function destroySmoothScroll() {
  lenis?.destroy();
  lenis = null;
}

export function scrollToId(id: string) {
  const target = id === "top" ? 0 : document.getElementById(id);
  if (target === null) return;
  const offset = id === "top" ? 0 : NAV_OFFSET;
  if (lenis) {
    lenis.scrollTo(target, { offset, duration: 1.2, force: true });
    return;
  }
  const top = typeof target === "number" ? 0 : target.getBoundingClientRect().top + window.scrollY + offset;
  window.scrollTo({ top, behavior: "smooth" });
}

/** Reference-counted scroll lock so overlapping overlays don't unlock each other. */
export function lockScroll() {
  locks++;
  if (locks === 1) {
    lenis?.stop();
    document.documentElement.style.overflow = "hidden";
  }
  return () => {
    locks = Math.max(0, locks - 1);
    if (locks === 0) {
      lenis?.start();
      document.documentElement.style.overflow = "";
    }
  };
}
