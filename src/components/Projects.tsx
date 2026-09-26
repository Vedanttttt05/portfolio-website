import { useEffect, useRef, useState, type PointerEvent } from "react";
import { AnimatePresence, motion, useDragControls, useReducedMotion, useSpring } from "motion/react";
import { projectFilters, projects, type Project } from "../data";
import { lockScroll } from "../lib/scroll";
import { EASE, cn } from "../lib/utils";
import { SectionHeading, Tag } from "./primitives";
import { ArrowRight, ArrowUpRight, Close } from "./icons";

function ProjectCard({ project, onOpen }: { project: Project; onOpen: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const rotateX = useSpring(0, { stiffness: 220, damping: 20 });
  const rotateY = useSpring(0, { stiffness: 220, damping: 20 });

  const onMove = (e: PointerEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--x", `${e.clientX - r.left}px`);
    el.style.setProperty("--y", `${e.clientY - r.top}px`);
    if (reduce || e.pointerType !== "mouse") return;
    rotateY.set(((e.clientX - r.left) / r.width - 0.5) * 10);
    rotateX.set(-((e.clientY - r.top) / r.height - 0.5) * 10);
  };

  return (
    <motion.article
      ref={ref}
      layout
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.4, ease: EASE }}
      onPointerMove={onMove}
      onPointerLeave={() => {
        rotateX.set(0);
        rotateY.set(0);
      }}
      style={{ rotateX, rotateY, transformPerspective: 900 }}
      data-cursor="view"
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-card p-6 transition-[border-color,box-shadow] duration-300 hover:border-fg/15 hover:shadow-[0_20px_60px_-30px_rgb(0_0_0/0.35)] sm:p-7"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(420px circle at var(--x, 50%) var(--y, 0%), color-mix(in srgb, var(--accent) 9%, transparent), transparent 65%)",
        }}
      />
      <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
        {project.kind}
        {project.period && ` · ${project.period}`}
      </p>
      <h3 className="mt-4 font-display text-2xl font-medium tracking-tight sm:text-[1.7rem]">{project.title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted">{project.tagline}</p>

      <dl className="mt-7 grid grid-cols-3 gap-3 border-t border-line pt-5">
        {project.metrics.map((m) => (
          <div key={m.label}>
            <dt className="sr-only">{m.label}</dt>
            <dd className="text-lg font-semibold tracking-tight">{m.value}</dd>
            <dd className="text-[11px] text-muted">{m.label}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 flex flex-wrap gap-1.5">
        {project.tech.slice(0, 4).map((t) => (
          <Tag key={t}>{t}</Tag>
        ))}
        {project.tech.length > 4 && <Tag>+{project.tech.length - 4}</Tag>}
      </div>

      <button
        onClick={onOpen}
        className="mt-auto inline-flex items-center gap-1.5 pt-7 text-sm font-medium after:absolute after:inset-0 after:content-['']"
        aria-label={`View details for ${project.title}`}
      >
        View details
        <ArrowRight width={15} height={15} className="transition-transform duration-300 group-hover:translate-x-1" />
      </button>
    </motion.article>
  );
}

function ProjectModal({ project, onClose }: { project: Project | null; onClose: () => void }) {
  const panelRef = useRef<HTMLDivElement>(null);
  const drag = useDragControls();

  useEffect(() => {
    if (!project) return;
    const unlock = lockScroll();
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    requestAnimationFrame(() => panelRef.current?.focus({ preventScroll: true }));
    return () => {
      unlock();
      window.removeEventListener("keydown", onKey);
      prev?.focus({ preventScroll: true });
    };
  }, [project, onClose]);

  return (
    <AnimatePresence>
      {project && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="project-title">
          <motion.div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={onClose}
          />
          <motion.div
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            drag="y"
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            ref={panelRef}
            tabIndex={-1}
            onDragEnd={(_, info) => {
              if (info.offset.y > 120 || info.velocity.y > 600) onClose();
            }}
            className="relative flex max-h-[88svh] outline-none focus-visible:outline-none w-full flex-col overflow-hidden rounded-t-3xl border border-line bg-card sm:max-w-2xl sm:rounded-3xl"
          >
            <div
              className="flex shrink-0 touch-none justify-center pb-1 pt-3 sm:hidden"
              onPointerDown={(e) => drag.start(e)}
              aria-hidden
            >
              <span className="h-1 w-10 rounded-full bg-fg/15" />
            </div>

            <button
              onClick={onClose}
              className="absolute right-4 top-4 z-10 grid size-9 place-items-center rounded-full border border-line bg-card text-muted transition-colors hover:text-fg"
              aria-label="Close"
            >
              <Close width={16} height={16} />
            </button>

            <div data-lenis-prevent className="overflow-y-auto overscroll-contain p-6 pt-3 sm:p-10">
              <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
                {project.kind}
                {project.period && ` · ${project.period}`}
              </p>
              <h3 id="project-title" className="mt-3 pr-10 font-display text-3xl font-medium tracking-tight sm:text-5xl">
                {project.title}
              </h3>
              <p className="mt-3 text-muted">{project.tagline}</p>

              <dl className="mt-8 grid grid-cols-3 gap-3 rounded-2xl border border-line p-4 sm:p-5">
                {project.metrics.map((m) => (
                  <div key={m.label}>
                    <dt className="sr-only">{m.label}</dt>
                    <dd className="text-xl font-semibold tracking-tight sm:text-2xl">{m.value}</dd>
                    <dd className="text-xs text-muted">{m.label}</dd>
                  </div>
                ))}
              </dl>

              <h4 className="mt-9 font-mono text-xs uppercase tracking-wider text-muted">What I built</h4>
              <ul className="mt-4 space-y-3.5">
                {project.points.map((p, i) => (
                  <motion.li
                    key={p}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.15 + i * 0.05 }}
                    className="relative pl-5 text-[15px] leading-relaxed before:absolute before:left-0 before:top-[0.7em] before:h-px before:w-2.5 before:bg-accent"
                  >
                    {p}
                  </motion.li>
                ))}
              </ul>

              <h4 className="mt-9 font-mono text-xs uppercase tracking-wider text-muted">Stack</h4>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {project.tech.map((t) => (
                  <Tag key={t}>{t}</Tag>
                ))}
              </div>

              {project.link && (
                <a
                  href={project.link.href}
                  target="_blank"
                  rel="noreferrer"
                  className="group mt-9 inline-flex h-11 items-center gap-2 rounded-full bg-fg px-5 text-sm font-medium text-bg transition-colors hover:bg-accent hover:text-accent-fg"
                >
                  {project.link.label}
                  <ArrowUpRight width={16} height={16} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Projects() {
  const [filter, setFilter] = useState("All");
  const [openId, setOpenId] = useState<string | null>(null);
  const visible = projects.filter((p) => filter === "All" || p.tech.includes(filter));
  const open = projects.find((p) => p.id === openId) ?? null;

  useEffect(() => {
    const onOpen = (e: Event) => setOpenId((e as CustomEvent<string>).detail);
    window.addEventListener("app:open-project", onOpen);
    return () => window.removeEventListener("app:open-project", onOpen);
  }, []);

  const close = useRef(() => setOpenId(null)).current;

  return (
    <section id="projects" className="wrap pt-28 sm:pt-40">
      <SectionHeading index="02 — Projects" title="Selected work" sub="Tap a card for the full breakdown. Filter by stack." />

      <div className="no-scrollbar isolate -mx-4 mt-10 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filter projects by technology">
        {projectFilters.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={cn(
              "relative shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors",
              filter === f ? "border-transparent text-bg" : "border-line text-muted hover:text-fg",
            )}
          >
            {filter === f && (
              <motion.span layoutId="filter-active" className="absolute inset-0 -z-10 rounded-full bg-fg" transition={{ type: "spring", stiffness: 400, damping: 34 }} />
            )}
            <span className="relative">{f}</span>
          </button>
        ))}
      </div>

      <motion.div layout className="relative isolate mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout" initial={false}>
          {visible.map((p) => (
            <ProjectCard key={p.id} project={p} onOpen={() => setOpenId(p.id)} />
          ))}
        </AnimatePresence>
      </motion.div>

      <ProjectModal project={open} onClose={close} />
    </section>
  );
}
