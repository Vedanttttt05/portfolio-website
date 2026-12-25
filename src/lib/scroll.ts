import Lenis, { type VirtualScrollData } from "lenis";
import { BOTTOM, TOP, drawn, letGo, magnet } from "./magnet";
import { motionOn } from "./motion";

const root = document.documentElement;
/** Where fingers do the scrolling, the browser is best at it. It can also hold on to things by itself. */
const touch = window.matchMedia("(hover: none) and (pointer: coarse)").matches;

/** Keys that scroll, and whether it's downwards */
export const KEYS: Record<string, boolean> = { ArrowDown: true, PageDown: true, End: true, " ": true, ArrowUp: false, PageUp: false, Home: false };

let lenis: Lenis | null = null;
let locks = 0;

/** Ends a glide, and has Lenis look up where the page really is. */
function refresh() {
  if (!lenis || lenis.isStopped) return;
  letGo();
  lenis.stop();
  lenis.start();
}

/** A glide would hold the page until it's over. Keys take over right away. */
const onKey = (e: KeyboardEvent) => {
  if (e.key in KEYS) refresh();
};

function onWheel(data: VirtualScrollData) {
  // Keys, the scrollbar and a reload move the page too. Lenis hears of that a frame late, and would go back
  if (lenis!.isScrolling !== "smooth" && Math.abs(lenis!.targetScroll - window.scrollY) > 2) refresh();
  return magnet(lenis!, data);
}

export function initSmoothScroll() {
  if (touch) Object.assign(root.style, { scrollSnapType: "y proximity", scrollPadding: `${TOP}px 0 ${BOTTOM}px` });
  else {
    lenis = new Lenis({ autoRaf: true, lerp: 0.1, wheelMultiplier: 1, virtualScroll: onWheel });
    window.addEventListener("keydown", onKey);
  }
}

export function destroySmoothScroll() {
  Object.assign(root.style, { scrollSnapType: "", scrollPadding: "" });
  window.removeEventListener("keydown", onKey);
  letGo();
  lenis?.destroy();
  lenis = null;
}

/** Go to a section, or to where a project is in full view. Each one starts with its own white space, so no offset is needed. */
export function scrollToId(id: string) {
  const target = document.getElementById(id);
  if (id !== "top" && !target) return;
  scrollToY(id === "top" ? 0 : drawn(target!.getBoundingClientRect().top + window.scrollY));
}

/** Glide to an exact spot on the page. */
export function scrollToY(top: number, duration = 1.4) {
  letGo();
  if (lenis) lenis.scrollTo(top, { duration, force: true });
  else window.scrollTo({ top, behavior: motionOn() ? "smooth" : "auto" });
}

/** Reference-counted scroll lock so overlapping overlays don't unlock each other. */
export function lockScroll() {
  locks++;
  if (locks === 1) {
    lenis?.stop();
    root.style.overflow = "hidden";
  }
  return () => {
    locks = Math.max(0, locks - 1);
    if (locks === 0) {
      lenis?.start();
      root.style.overflow = "";
    }
  };
}
