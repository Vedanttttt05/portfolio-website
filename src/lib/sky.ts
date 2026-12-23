/**
 * The page has one long gradient for a sky (`--day` in index.css). Whatever isn't
 * part of the page, but should look as if it was, can ask here what colour it is.
 */
type Stop = { at: number; rgb: number[] };

let day = "";
let stops: Stop[] = [];

/** Takes "#rrggbb 40%, …". Only the first and the last colour may go without a position. */
function read() {
  const now = getComputedStyle(document.documentElement).getPropertyValue("--day");
  if (now === day) return;
  day = now;
  const found = [...day.matchAll(/#([0-9a-f]{6})(?:\s+([\d.]+)%)?/gi)];
  stops = found.map(([, hex, at], i) => ({
    at: at ? Number(at) / 100 : i / (found.length - 1),
    rgb: [0, 2, 4].map((k) => parseInt(hex.slice(k, k + 2), 16)),
  }));
}

/** The colour of the sky, `y` pixels down the page. */
export function skyAt(y: number) {
  read();
  const p = Math.min(1, Math.max(0, y / document.documentElement.scrollHeight));
  const next = Math.max(1, stops.findIndex((s) => s.at >= p));
  const [a, b] = [stops[next - 1], stops[next]];
  const k = (p - a.at) / (b.at - a.at);
  return `rgb(${a.rgb.map((v, i) => Math.round(v + (b.rgb[i] - v) * k)).join(" ")})`;
}

/**
 * Keeps the scrollbar, and what shows when a phone scrolls past the end, in the
 * colour of the sky. It's one colour for the whole height of the screen, so the
 * one from the part of the page you've reached.
 */
export function followSky() {
  const root = document.documentElement;
  let queued = 0;
  let shown = "";
  const update = () => {
    queued = 0;
    const past = window.scrollY / Math.max(1, root.scrollHeight - window.innerHeight);
    const now = skyAt(past * root.scrollHeight);
    if (now !== shown) root.style.setProperty("--sky", (shown = now));
  };
  // The whole page inherits from <html>, so not on every single frame
  const soon = () => {
    queued ||= window.setTimeout(update, 60);
  };
  update();
  window.addEventListener("scroll", soon, { passive: true });
  const size = new ResizeObserver(soon);
  size.observe(document.body);
  const theme = new MutationObserver(update);
  theme.observe(root, { attributeFilter: ["data-theme"] });
  return () => {
    clearTimeout(queued);
    window.removeEventListener("scroll", soon);
    size.disconnect();
    theme.disconnect();
  };
}
