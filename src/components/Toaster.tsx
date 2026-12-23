import { useEffect, useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import { skyAt } from "../lib/sky";

/** A line of text that fades in at the bottom of the screen for a moment. */
export function Toaster() {
  const [msg, setMsg] = useState<{ id: number; text: string; sky: string } | null>(null);

  useEffect(() => {
    let timer: number;
    const onToast = (e: Event) => {
      setMsg({ id: Date.now(), text: (e as CustomEvent<string>).detail, sky: skyAt(window.scrollY + window.innerHeight) });
      clearTimeout(timer);
      timer = window.setTimeout(() => setMsg(null), 2400);
    };
    window.addEventListener("app:toast", onToast);
    return () => {
      window.removeEventListener("app:toast", onToast);
      clearTimeout(timer);
    };
  }, []);

  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-0 z-[90]">
      <AnimatePresence>
        {msg && (
          <motion.p
            key={msg.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            style={{ "--sky": msg.sky } as CSSProperties}
            className="absolute inset-x-0 bottom-0 bg-linear-to-t from-[var(--sky)] from-50% to-transparent px-6 pb-8 pt-24 text-center"
          >
            {msg.text}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
