import { useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useMediaQuery } from "../lib/utils";

/**
 * A soft follower dot. Grows over links/buttons and shows a label over
 * anything with a `data-cursor="label"` attribute. Mouse-only.
 */
export function Cursor() {
  const fine = useMediaQuery("(hover: hover) and (pointer: fine)");
  const reduce = useReducedMotion();
  if (!fine || reduce) return null;
  return <Follower />;
}

function Follower() {
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 600, damping: 40, mass: 0.35 });
  const sy = useSpring(y, { stiffness: 600, damping: 40, mass: 0.35 });
  const [label, setLabel] = useState<string | null>(null);
  const [hovering, setHovering] = useState(false);
  const [visible, setVisible] = useState(false);
  const [down, setDown] = useState(false);

  useEffect(() => {
    const inspect = (target: Element | null) => {
      setLabel(target?.closest("[data-cursor]")?.getAttribute("data-cursor") ?? null);
      setHovering(!!target?.closest("a, button, input, label"));
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x.set(e.clientX);
      y.set(e.clientY);
      setVisible(true);
      inspect(e.target instanceof Element ? e.target : null);
    };
    // Content moves under a still mouse while scrolling — re-check what's beneath it
    const onScroll = () => inspect(document.elementFromPoint(x.get(), y.get()));
    window.addEventListener("scroll", onScroll, { passive: true });
    const onLeave = () => setVisible(false);
    const onDown = () => setDown(true);
    const onUp = () => setDown(false);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
    };
  }, [x, y]);

  const size = label ? 78 : hovering ? 40 : 10;

  return (
    <motion.div aria-hidden className="pointer-events-none fixed left-0 top-0 z-[97]" style={{ x: sx, y: sy }}>
      <motion.div
        className="flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-accent"
        animate={{
          width: size,
          height: size,
          opacity: visible ? 1 : 0,
          scale: down ? 0.8 : 1,
        }}
        style={{
          background: hovering && !label ? "color-mix(in srgb, var(--accent) 12%, transparent)" : "var(--accent)",
        }}
        transition={{ type: "spring", stiffness: 400, damping: 30 }}
      >
        <AnimatePresence>
          {label && (
            <motion.span
              key={label}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              className="whitespace-nowrap font-display text-[13px] italic text-accent-fg"
            >
              {label}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
