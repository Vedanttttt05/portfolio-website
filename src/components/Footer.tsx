import { useAccent } from "../lib/accent";
import { setMotion, useMotionOn } from "../lib/motion";
import { scrollToId } from "../lib/scroll";
import { link } from "./primitives";

export function Footer({ onTerminal }: { onTerminal: () => void }) {
  const accent = useAccent();
  const moving = useMotionOn();
  return (
    <footer className="edge flex flex-wrap justify-between gap-x-12 gap-y-4 pb-10 text-base text-muted">
      <p>This page has one {accent} full stop, reused everywhere. In backend we call that pooling.</p>
      <ul className="flex flex-wrap gap-x-8 gap-y-3">
        <li>
          <button onClick={() => setMotion(!moving)} className={link}>
            {moving ? "Pause animations" : "Play animations"}
          </button>
        </li>
        <li>
          <button onClick={onTerminal} className={link}>
            Terminal
          </button>
        </li>
        <li>
          <button onClick={() => scrollToId("top")} className={link}>
            Back to top
          </button>
        </li>
      </ul>
    </footer>
  );
}
