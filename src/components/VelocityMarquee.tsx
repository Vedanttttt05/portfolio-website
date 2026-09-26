import { useRef, type ReactNode } from "react";
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";

const wrap = (min: number, max: number, v: number) => {
  const range = max - min;
  return ((((v - min) % range) + range) % range) + min;
};

/** A marquee row that speeds up, reverses and leans with scroll velocity. */
function Row({ children, baseVelocity }: { children: ReactNode; baseVelocity: number }) {
  const reduce = useReducedMotion();
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const factor = useTransform(velocity, [0, 1000], [0, 4], { clamp: false });
  const skewX = useTransform(velocity, [-2500, 2500], [10, -10]);
  const x = useTransform(baseX, (v) => `${wrap(-25, -50, v)}%`);
  const direction = useRef(1);

  useAnimationFrame((_, delta) => {
    // Always scroll like a signboard; the scroll-driven boost is the only part reduced motion skips
    if (reduce) {
      baseX.set(baseX.get() + baseVelocity * (delta / 1000));
      return;
    }
    let move = direction.current * baseVelocity * (delta / 1000);
    if (factor.get() < 0) direction.current = -1;
    else if (factor.get() > 0) direction.current = 1;
    move += direction.current * move * factor.get();
    baseX.set(baseX.get() + move);
  });

  return (
    <div className="flex overflow-hidden whitespace-nowrap">
      <motion.div className="flex shrink-0 whitespace-nowrap" style={{ x, skewX: reduce ? 0 : skewX }}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} aria-hidden={i > 0} className="flex shrink-0 items-center">
            {children}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

const rowOne = ["Scalable APIs", "Data pipelines", "Trading systems", "Real-time apps", "Backtesting"];
const rowTwo = ["Node.js", "TypeScript", "PostgreSQL", "MongoDB", "Prisma", "Socket.IO", "Express"];

export function VelocityMarquee() {
  return (
    <section aria-label="What I work on" className="mt-28 select-none space-y-3 border-y border-line py-8 sm:mt-40 sm:py-10">
      <Row baseVelocity={-2}>
        {rowOne.map((w) => (
          <span key={w} className="flex items-center font-display text-4xl font-medium italic tracking-tight sm:text-6xl">
            {w}
            <span className="mx-6 text-3xl not-italic text-accent sm:mx-10 sm:text-4xl">✺</span>
          </span>
        ))}
      </Row>
      <Row baseVelocity={2}>
        {rowTwo.map((w) => (
          <span key={w} className="flex items-center text-4xl font-semibold tracking-tight sm:text-6xl">
            <span className="text-transparent [-webkit-text-stroke:1px_var(--muted)]">{w}</span>
            <span className="mx-6 text-2xl text-muted sm:mx-10">/</span>
          </span>
        ))}
      </Row>
    </section>
  );
}
