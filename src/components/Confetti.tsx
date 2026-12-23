import { useEffect, useState } from "react";
import { MotionConfig, motion } from "motion/react";

type Piece = { id: number; x: number; y: number; dx: number; dy: number; rot: number; color: string; size: number; round: boolean };

const COLORS = ["var(--c-red)", "var(--c-blue)", "var(--c-green)", "var(--c-violet)", "var(--glow)"];
let seq = 0;

export function Confetti() {
  const [pieces, setPieces] = useState<Piece[]>([]);

  useEffect(() => {
    const onBurst = (e: Event) => {
      const { x, y, count } = (e as CustomEvent<{ x: number; y: number; count: number }>).detail;
      const batch = Array.from({ length: count }, () => {
        const angle = Math.random() * Math.PI * 2;
        const dist = 60 + Math.random() * (count > 30 ? 320 : 120);
        return {
          id: seq++,
          x,
          y,
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist,
          rot: (Math.random() - 0.5) * 720,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          size: 5 + Math.random() * 7,
          round: Math.random() > 0.5,
        };
      });
      setPieces((p) => [...p, ...batch]);
      const ids = new Set(batch.map((b) => b.id));
      setTimeout(() => setPieces((p) => p.filter((q) => !ids.has(q.id))), 1600);
    };
    window.addEventListener("app:burst", onBurst);
    return () => window.removeEventListener("app:burst", onBurst);
  }, []);

  return (
    // Confetti only ever fires from a deliberate click, so it plays even when the OS asks for reduced motion
    <MotionConfig reducedMotion="never">
      <div aria-hidden className="pointer-events-none fixed inset-0 z-[96] overflow-hidden">
        {pieces.map((p) => (
          <motion.span
            key={p.id}
            className="absolute"
            style={{
              left: p.x,
              top: p.y,
              width: p.size,
              height: p.round ? p.size : p.size * 0.5,
              background: p.color,
              borderRadius: p.round ? "999px" : "2px",
            }}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.4 }}
            animate={{ x: p.dx, y: [0, p.dy * 0.6, p.dy + 140], opacity: [1, 1, 0], rotate: p.rot, scale: 1 }}
            transition={{ duration: 1.4, ease: [0.15, 0.7, 0.4, 1] }}
          />
        ))}
      </div>
    </MotionConfig>
  );
}
