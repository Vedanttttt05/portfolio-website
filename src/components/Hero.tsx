import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { profile, rotatingWords } from "../data";
import { cycleAccent } from "../lib/accent";
import { scrollToId } from "../lib/scroll";
import { EASE, burstFrom, cn, toast } from "../lib/utils";
import { Magnetic, btn } from "./primitives";
import { ArrowRight, FileText, Github, Linkedin, Mail } from "./icons";
import { useConfig } from "../lib/config";
import { Terminal } from "./Terminal";

/** Letters rise in on load, then bounce and tilt when you hover or tap them. */
function PlayfulWord({ text, delay = 0, className }: { text: string; delay?: number; className?: string }) {
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setRevealed(true), (delay + text.length * 0.05 + 1) * 1000);
    return () => clearTimeout(t);
  }, [delay, text.length]);

  return (
    <span className={cn("inline-block pb-[0.1em] align-bottom", !revealed && "overflow-hidden", className)} aria-hidden>
      {Array.from(text).map((ch, i) => (
        <motion.span
          key={i}
          className="inline-block"
          initial={{ y: "110%" }}
          animate={{ y: 0 }}
          transition={{ duration: 0.9, ease: EASE, delay: delay + i * 0.05 }}
        >
          <motion.span
            className="inline-block cursor-default transition-colors duration-200 hover:text-accent"
            whileHover={{ y: "-14%", rotate: i % 2 ? 6 : -6, scale: 1.06 }}
            whileTap={{ y: "-14%", rotate: i % 2 ? 6 : -6, scale: 1.06 }}
            transition={{ type: "spring", stiffness: 500, damping: 10 }}
          >
            {ch}
          </motion.span>
        </motion.span>
      ))}
    </span>
  );
}

/** The full stop after the name: click it to cycle the site's accent colour. */
function AccentDot() {
  const [spins, setSpins] = useState(0);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    let clicked = false;
    try {
      clicked = localStorage.getItem("dot-clicked") === "1";
    } catch {
      /* ignore */
    }
    if (clicked) return;
    const t = setTimeout(() => setShowHint(true), 3200);
    return () => clearTimeout(t);
  }, []);

  return (
    <span className="relative inline-block">
      <motion.button
        type="button"
        aria-label="Change accent colour"
        data-cursor="colour"
        className="inline-block text-accent"
        initial={{ scale: 0 }}
        animate={{ scale: 1, rotate: spins * 360 }}
        whileHover={{ scale: 1.25 }}
        whileTap={{ scale: 0.8 }}
        transition={{ type: "spring", stiffness: 300, damping: 14 }}
        onClick={(e) => {
          const name = cycleAccent();
          setSpins((s) => s + 1);
          setShowHint(false);
          burstFrom(e.currentTarget, 22);
          toast(`Accent → ${name}`);
          try {
            localStorage.setItem("dot-clicked", "1");
          } catch {
            /* ignore */
          }
        }}
      >
        .
      </motion.button>

      <AnimatePresence>
        {showHint && (
          <motion.span
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="pointer-events-none absolute left-full top-[18%] ml-2 flex items-start gap-1 whitespace-nowrap font-display text-sm font-normal italic tracking-normal text-muted sm:text-base"
          >
            <svg width="34" height="22" viewBox="0 0 34 22" fill="none" className="mt-2 text-accent" aria-hidden>
              <motion.path
                d="M32 4C24 2 14 4 9 11 7 14 6 17 5 20M5 20 2 14M5 20l6-3"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.8, delay: 0.2 }}
              />
            </svg>
            psst, click me
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

function RotatingWord() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % rotatingWords.length), 2800);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="relative inline-flex overflow-hidden pb-[0.35em] align-bottom">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={rotatingWords[i]}
          initial={{ y: "110%" }}
          animate={{ y: 0 }}
          exit={{ y: "-110%" }}
          transition={{ duration: 0.6, ease: EASE }}
          className="relative inline-block font-display italic text-fg"
        >
          {rotatingWords[i]}
          <svg className="absolute -bottom-[0.3em] left-0 h-[0.4em] w-full text-accent" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden>
            <motion.path
              d="M2 8C30 3 55 10 85 6s60-4 80 0 25 2 33-1"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.7, delay: 0.35, ease: EASE }}
            />
          </svg>
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** Dotted grid with a soft accent glow that follows the pointer. */
function Backdrop({ container }: { container: React.RefObject<HTMLElement | null> }) {
  const reduce = useReducedMotion();
  const mx = useSpring(useMotionValue(-1000), { stiffness: 120, damping: 25 });
  const my = useSpring(useMotionValue(-1000), { stiffness: 120, damping: 25 });
  const glow = useMotionTemplate`radial-gradient(520px circle at ${mx}px ${my}px, color-mix(in srgb, var(--accent) 16%, transparent), transparent 70%)`;

  useEffect(() => {
    const el = container.current;
    if (!el || reduce) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      mx.set(e.clientX - r.left);
      my.set(e.clientY - r.top);
    };
    el.addEventListener("pointermove", onMove);
    return () => el.removeEventListener("pointermove", onMove);
  }, [container, mx, my, reduce]);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <div
        className="absolute inset-0 opacity-80 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_40%,#000_30%,transparent_100%)]"
        style={{
          backgroundImage: "radial-gradient(var(--line) 1.3px, transparent 1.3px)",
          backgroundSize: "26px 26px",
        }}
      />
      <motion.div className="absolute inset-0" style={{ background: glow }} />
    </div>
  );
}

export function Hero() {
  const { resumeUrl } = useConfig();
  const ref = useRef<HTMLElement>(null);

  return (
    <section id="top" ref={ref} className="relative isolate flex min-h-[100svh] items-center overflow-hidden pb-20 pt-28 sm:pt-32">
      <Backdrop container={ref} />

      <div className="wrap grid items-center gap-14 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <div>
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE }}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-card/60 px-3 py-1.5 text-xs text-muted backdrop-blur"
          >
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-sage opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex size-2 rounded-full bg-sage" />
            </span>
            Open to backend roles
          </motion.p>

          <h1
            aria-label={profile.name}
            className="mt-7 font-display text-[clamp(3.5rem,12vw,7.5rem)] font-medium leading-[0.9] tracking-[-0.035em]"
          >
            <PlayfulWord text="Vedant" delay={0.1} />
            <br />
            <PlayfulWord text="Patil" delay={0.35} className="italic" />
            <AccentDot />
          </h1>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.6 }}
          >
            <p className="mt-8 text-lg text-muted sm:text-xl">
              Backend developer building <RotatingWord />
            </p>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">
              Node.js, TypeScript, PostgreSQL &amp; MongoDB — with a focus on clean architecture, efficient queries and
              real-time systems.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Magnetic>
                <button onClick={() => scrollToId("projects")} className={btn.primary}>
                  View my work
                  <ArrowRight width={16} height={16} className="transition-transform duration-300 group-hover:translate-x-0.5" />
                </button>
              </Magnetic>
              {resumeUrl && (
                <Magnetic>
                  <a href={resumeUrl} target="_blank" rel="noreferrer" data-cursor="résumé" className={btn.ghost}>
                    <FileText width={16} height={16} />
                    Resume
                  </a>
                </Magnetic>
              )}
              <Magnetic>
                <a href={`mailto:${profile.email}`} className={btn.ghost}>
                  Get in touch
                </a>
              </Magnetic>
              <div className="ml-1 flex items-center gap-1">
                {[
                  { href: profile.github, label: "GitHub", icon: <Github /> },
                  { href: profile.linkedin, label: "LinkedIn", icon: <Linkedin /> },
                  { href: `mailto:${profile.email}`, label: "Email", icon: <Mail /> },
                ].map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target={s.href.startsWith("http") ? "_blank" : undefined}
                    rel="noreferrer"
                    aria-label={s.label}
                    className="grid size-10 place-items-center rounded-full text-muted transition-all duration-300 hover:-translate-y-0.5 hover:rotate-[-8deg] hover:text-accent"
                  >
                    {s.icon}
                  </a>
                ))}
              </div>
            </div>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30, rotate: 2 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{ duration: 1, ease: EASE, delay: 0.5 }}
          className="min-w-0"
        >
          <Terminal />
        </motion.div>
      </div>

      <motion.button
        onClick={() => scrollToId("experience")}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.4 }}
        className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-muted sm:flex"
        aria-label="Scroll down"
      >
        scroll
        <span className="relative h-8 w-px overflow-hidden bg-line">
          <motion.span
            className="absolute inset-x-0 top-0 h-3 bg-accent"
            animate={{ y: [-12, 32] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
          />
        </span>
      </motion.button>
    </section>
  );
}
