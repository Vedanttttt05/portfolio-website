import { useRef, type ReactNode } from "react";
import { motion, useReducedMotion, useSpring } from "motion/react";
import { EASE, cn } from "../lib/utils";

export function Reveal({
  children,
  className,
  delay = 0,
  y = 24,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.8, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

export function SectionHeading({ index, title, sub }: { index: string; title: string; sub?: string }) {
  return (
    <Reveal className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="font-mono text-xs tracking-wider text-accent">{index}</p>
        <h2 className="mt-3 font-display text-5xl font-medium tracking-tight sm:text-6xl">
          {title.split(" ").slice(0, -1).join(" ")} <em className="font-normal">{title.split(" ").at(-1)}</em>
        </h2>
      </div>
      {sub && <p className="max-w-xs text-sm text-muted sm:text-right">{sub}</p>}
    </Reveal>
  );
}

/** Pulls its child gently toward the mouse pointer. */
export function Magnetic({ children, strength = 0.25, className }: { children: ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const x = useSpring(0, { stiffness: 220, damping: 16, mass: 0.4 });
  const y = useSpring(0, { stiffness: 220, damping: 16, mass: 0.4 });

  return (
    <motion.div
      ref={ref}
      style={{ x, y }}
      className={cn("inline-block", className)}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse" || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * strength);
        y.set((e.clientY - (r.top + r.height / 2)) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border border-line px-2.5 py-1 font-mono text-[11px] text-muted", className)}>
      {children}
    </span>
  );
}

export const btn = {
  primary:
    "group inline-flex h-11 items-center gap-2 rounded-full bg-fg px-5 text-sm font-medium text-bg transition-colors hover:bg-accent hover:text-accent-fg",
  ghost:
    "group inline-flex h-11 items-center gap-2 rounded-full border border-line px-5 text-sm font-medium text-fg transition-colors hover:border-fg/30 hover:bg-fg/[0.03]",
};
