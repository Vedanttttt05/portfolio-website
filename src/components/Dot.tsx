import { useEffect, useRef, useState } from "react";
import { DOT_SIZE, addAnchor, start, stop } from "../lib/dot";
import { motionOn } from "../lib/motion";
import { cn } from "../lib/utils";

/** The page's one red full stop. lib/dot.ts decides where it is. */
export function Dot() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    start(ref.current!, motionOn() ? 900 : 0);
    return stop;
  }, []);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-30 overflow-clip">
      <span ref={ref} className="absolute left-0 top-0 rounded-full bg-[var(--accent)] opacity-0" style={{ width: DOT_SIZE, height: DOT_SIZE }} />
    </div>
  );
}

/** Keeps the place of the dot while it's away, in the colour of the text. Absolute, because a block in here would put a line break into copied text. */
export function StandIn({ shown, small }: { shown: boolean; small?: boolean }) {
  return <span className={cn("absolute inset-0 rounded-full bg-current", shown ? `${small ? "scale-60" : "scale-100"} transition-transform delay-100 duration-300` : "scale-0")} />;
}

/**
 * A full stop the dot can visit. While it's away, one in the colour of the text
 * keeps its place (except with `late`, which stays empty until the first visit).
 */
export function DotSlot({ id, late, size, onLand, onPress }: { id: string; late?: boolean; /** In small text the dot would hardly be seen */ size?: string; onLand?: () => void; onPress?: { label: string; run: () => void } }) {
  const ref = useRef<HTMLElement>(null);
  const land = useRef(onLand);
  land.current = onLand;
  const [state, setState] = useState<"empty" | "held" | "away">(late ? "empty" : "away");

  useEffect(() => {
    const el = ref.current!;
    return addAnchor({
      id,
      el,
      pose: () => {
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 };
      },
      onHold: (held) => {
        setState(held ? "held" : "away");
        if (held) land.current?.();
      },
    });
  }, [id]);

  const stand = <StandIn shown={state === "away"} small={!!size} />;
  return (
    <span className="whitespace-nowrap">
      {/* The real character, so that copied text has it too */}
      <span className="text-[0px]">.</span>
      {onPress ? (
        <button
          type="button"
          ref={ref as React.RefObject<HTMLButtonElement>}
          onClick={onPress.run}
          aria-label={onPress.label}
          className={cn("stop", "before:absolute before:-inset-[0.12em] before:content-['']")}
        >
          {stand}
        </button>
      ) : (
        <span ref={ref} aria-hidden className="stop" style={{ width: size, height: size }}>
          {stand}
        </span>
      )}
    </span>
  );
}
