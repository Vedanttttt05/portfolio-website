import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { projects, type Project } from "../data";
import { resting as restingPlace } from "../lib/magnet";
import { scrollToY } from "../lib/scroll";
import { EASE, cn } from "../lib/utils";
import type { Scene } from "../scenes/kit";
import { momentum } from "../scenes/momentum";
import { outbox } from "../scenes/outbox";
import { outly } from "../scenes/outly";
import { outreach } from "../scenes/outreach";
import { Ink, Out, link } from "./primitives";
import { Captions, useScene } from "./Stage";

/**
 * Every project's name is the set for its own animation, so each one is composed
 * differently. `--n` is how many times wider than its size the name runs (see `giant`).
 * On wide screens the text hangs from one of the letters: the o of "outbox", the e
 * of "each", the t of "Outly". The space around a name shrinks in a low window, so
 * that everything can be seen at once when the page rests there (see lib/magnet.ts).
 * How it's built opens next to the text where there's room, so the page hardly grows.
 */
type Look = { scene: Scene; space?: string; layout?: string; set: string; canvas?: string; name: string; caption: string; about: string; /** Where the details open, and how they're set */ place?: string; details?: string; list?: string };

const looks: Record<string, Look> = {
  // Envelopes stand on the letters and fly over them
  outbox: {
    scene: outbox,
    layout: "md:grid md:grid-cols-[57.1%_1fr]",
    set: "[--n:3.7] pt-[clamp(1.3em,100svh-31.3rem,1.8em)] pb-[0.3em] md:col-span-2 md:[--n:6.02] md:pt-[clamp(0.6em,100svh-11.1rem-6.4*var(--text)-1em,1.25em)] md:pb-[0.2em]",
    name: "[font-stretch:85%] md:whitespace-nowrap",
    caption: "order-first md:col-span-2",
    about: "mt-6 md:col-start-2 md:row-start-3 md:self-start md:pr-6",
    place: "md:col-start-1 md:row-start-3",
    details: "md:pt-6 md:pr-[12%]",
  },
  // The name itself is made of what the project found
  outreach: {
    scene: outreach,
    layout: "xl:grid xl:grid-cols-[44%_1fr]",
    set: "[--n:4.39] py-[clamp(1.1em,50svh-13.8rem,1.5em)] md:py-[clamp(0.15em,50svh-0.4em-5.7rem-3.2*var(--text),0.6em)] xl:col-span-2",
    name: "[font-stretch:112%]",
    caption: "order-first md:ml-[44%] xl:col-span-2",
    about: "mt-6 xl:col-start-1 xl:row-start-3 xl:self-start xl:pr-0",
    place: "xl:col-start-2 xl:row-start-3",
    details: "xl:pt-6",
  },
  // A small name, and the lines that grow out of its full stop
  momentum: {
    scene: momentum,
    set: "[--n:5.4] pb-[clamp(3.4em,100svh-25.8rem,5.4em)] md:[--n:14.4] md:pt-[36svh] md:pb-0",
    canvas: "md:h-[calc(100%+27svh)]",
    name: "[font-stretch:110%]",
    space: "md:pt-[30vh]",
    caption: "order-first mb-6 md:absolute md:top-[2vh] md:mb-0 md:max-w-[46%]",
    about: "mt-6 md:mt-10 md:max-w-[34%]",
    details: "md:max-w-none",
    list: "md:columns-2 md:gap-[6%]",
  },
  // The O is where it's on
  outly: {
    scene: outly,
    layout: "md:grid md:grid-cols-[47.8%_1fr]",
    set: "[--n:3] py-[1em] md:col-span-2 md:pt-[clamp(0.06em,50svh-0.435em-3.65rem-2.4*var(--text),0.4em)] md:pb-[clamp(0.1em,50svh-0.365em-3.65rem-2.4*var(--text),0.4em)]",
    name: "[font-stretch:125%]",
    caption: "md:col-start-1 md:row-start-2",
    about: "mt-6 md:col-start-2 md:row-start-2 md:mt-1 md:self-start md:pl-0",
    // Below the caption
    place: "md:col-start-1 md:row-start-2",
    details: "md:pt-[4.5rem] md:pr-[12%]",
  },
};

function Details({ id, project, look, onOpen }: { id: string; project: Project; look: Look; onOpen: (bottom: number) => void }) {
  const inner = useRef<HTMLDivElement>(null);
  const opened = useRef(onOpen);
  opened.current = onOpen;
  // It has no height yet, but what's in it does
  useEffect(() => {
    const box = inner.current!.getBoundingClientRect();
    opened.current(box.top + box.height);
  }, []);
  return (
    <motion.div
      id={id}
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
      className={cn("overflow-hidden", look.place)}
    >
      <div ref={inner} className={cn("edge max-w-[38em] pt-7", look.details)}>
        <ul className={cn("space-y-3", look.list)}>
          {project.points.map((p) => (
            <li key={p} className="break-inside-avoid">
              {p}
            </li>
          ))}
          {project.more?.map((p) => (
            <li key={p} className="hidden break-inside-avoid md:list-item">
              {p}
            </li>
          ))}
        </ul>
        <p className="mt-5 text-muted">Built with {project.tech.join(", ")}.</p>
      </div>
    </motion.div>
  );
}

/** A sentence that starts with the project's name. While the name is in pieces, that's where to find it. */
function Tagline({ project: { title, tagline }, gone }: { project: Project; gone: boolean }) {
  if (!tagline.startsWith(title)) return <p>{tagline}</p>;
  return (
    <p>
      {title}
      <span className={cn("transition-opacity duration-700", gone && "opacity-65")}>{tagline.slice(title.length)}</span>
    </p>
  );
}

function ProjectView({ project }: { project: Project }) {
  const look = looks[project.id];
  const { scene, space, layout, set, canvas, name, caption, about } = look;
  const { canvasRef, nameRef, line, resting, gone, ready, replay } = useScene(project.id, scene);
  const [open, setOpen] = useState(false);
  const details = useId();
  const hold = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);

  /** Motion puts the page back where it was once it has measured what opens or closes, so only after that. */
  const glide = useRef(0);
  const glideTo = (y: number) => {
    clearTimeout(glide.current);
    if (Math.abs(y - window.scrollY) > 4) glide.current = window.setTimeout(scrollToY, 70, y, 0.9);
  };
  useEffect(() => () => clearTimeout(glide.current), []);

  /** Bring what has just opened into view, but never so far that the text next to it is lost. */
  const reveal = (bottom: number) => {
    const all = hold.current!.getBoundingClientRect();
    const text = words.current!.getBoundingClientRect();
    const down = Math.min(restingPlace(all.top, Math.max(all.bottom, bottom), true), window.scrollY + text.top - 96);
    glideTo(Math.max(down, window.scrollY));
  };
  const toggle = () => {
    setOpen(!open);
    // Closed, it ends where the text ends
    if (open) glideTo(restingPlace(hold.current!.getBoundingClientRect().top, words.current!.getBoundingClientRect().bottom));
  };

  return (
    <article id={`project-${project.id}`} className={cn("pt-[20vh]", space)}>
      {/* With the details open there's more to read than fits, so touch screens let go of it */}
      <div ref={hold} data-hold className={cn("relative flex flex-col", !open && "snap-center", layout)}>
        <div className={cn("giant relative", set)}>
          <h3 ref={nameRef} className={cn("edge", name, scene.heavy && ready && "text-transparent")}>
            <span data-word>{project.title}</span>
            <span data-stop className="stop" />
            {project.rest && <span className="sr-only"> {project.rest}</span>}
          </h3>
          <canvas ref={canvasRef} role="img" aria-label={scene.story} className={cn("pointer-events-none absolute inset-0 size-full tracking-normal", canvas)} />
        </div>
        <div aria-hidden className={cn("edge", caption)}>
          <Captions scene={scene} line={line} />
        </div>
        <Ink ref={words} className={cn("edge max-w-[36em]", about)}>
          <Tagline project={project} gone={gone} />
          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-3">
            {project.links.map((l) => (
              <li key={l.href}>
                <Out href={l.href}>{l.label}</Out>
              </li>
            ))}
            <li>
              <button onClick={toggle} aria-expanded={open} aria-controls={details} className={link}>
                {open ? "Hide details" : "How it's built"}
              </button>
            </li>
            <li className="text-muted">{project.period}</li>
            {/* Its place is kept free, because the page would move if it took one more line */}
            <li className={cn(!resting && "invisible")}>
              <button onClick={replay} className={`${link} text-muted`}>
                Play again
              </button>
            </li>
          </ul>
        </Ink>
        <AnimatePresence initial={false}>{open && <Details id={details} project={project} look={look} onOpen={reveal} />}</AnimatePresence>
      </div>
    </article>
  );
}

export function Projects() {
  return (
    <section id="projects">
      <h2 className="sr-only">Projects</h2>
      {projects.map((p) => (
        <ProjectView key={p.id} project={p} />
      ))}
    </section>
  );
}
