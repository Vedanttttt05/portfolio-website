import { useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { projects, type Project } from "../data";
import { useMotionOn } from "../lib/motion";
import { EASE, cn } from "../lib/utils";
import type { Scene } from "../scenes/kit";
import { momentum } from "../scenes/momentum";
import { outbox } from "../scenes/outbox";
import { outly } from "../scenes/outly";
import { outreach } from "../scenes/outreach";
import { Ink, Out, link } from "./primitives";
import { useScene } from "./Stage";

/**
 * Every project's name is the set for its own animation, so each one is composed
 * differently. `--n` is how many times wider than its size the name runs (see `giant`).
 * On wide screens the text hangs from one of the letters: the o of "outbox", the e
 * of "each", the t of "Outly". The space around a name shrinks in a low window, so
 * that everything can be seen at once when the page rests there (see lib/magnet.ts).
 */
const looks: Record<string, { scene: Scene; space?: string; layout?: string; set: string; canvas?: string; name: string; caption: string; about: string }> = {
  // Envelopes stand on the letters and fly over them
  outbox: {
    scene: outbox,
    set: "[--n:3.7] pt-[clamp(1.3em,100svh-31.3rem,1.8em)] pb-[0.3em] md:[--n:6.02] md:pt-[clamp(0.6em,100svh-16.5rem-1em,1.25em)] md:pb-[0.2em]",
    name: "[font-stretch:85%] md:whitespace-nowrap",
    caption: "order-first",
    about: "mt-6 md:ml-[57.1%]",
  },
  // The name itself is made of what the project found
  outreach: {
    scene: outreach,
    set: "[--n:4.39] py-[clamp(1.1em,50svh-13.8rem,1.5em)] md:py-[clamp(0.15em,50svh-0.4em-9.3rem,0.6em)]",
    name: "[font-stretch:112%]",
    caption: "order-first md:ml-[44%]",
    about: "mt-6",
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
  },
  // The O is where it's on
  outly: {
    scene: outly,
    layout: "md:grid md:grid-cols-[47.8%_1fr]",
    set: "[--n:3] py-[1em] md:col-span-2 md:pt-[clamp(0.06em,50svh-0.435em-6.35rem,0.4em)] md:pb-[clamp(0.1em,50svh-0.365em-6.35rem,0.4em)]",
    name: "[font-stretch:125%]",
    caption: "",
    about: "mt-6 md:mt-1 md:pl-0",
  },
};

function Details({ id, project }: { id: string; project: Project }) {
  return (
    <motion.div
      id={id}
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
      className="overflow-hidden"
    >
      <ul className="space-y-3 pt-7">
        {project.points.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      <p className="mt-5 text-muted">Built with {project.tech.join(", ")}.</p>
    </motion.div>
  );
}

/** What's happening in the drawing. All lines share one spot, so it's always as tall as the longest. */
function Captions({ scene, line }: { scene: Scene; line: number }) {
  const moving = useMotionOn();
  const lines = [...new Set(scene.captions.map(([, text]) => text))];
  if (!moving) return <p className="max-w-[44em] text-muted">{lines.join(" ")}</p>;
  return (
    <div className="lead grid max-w-[24em]">
      {lines.map((text) => (
        <p
          key={text}
          className={cn("[grid-area:1/1] transition-[opacity,visibility]", text === scene.captions[line][1] ? "delay-150 duration-400" : "invisible opacity-0 duration-150")}
        >
          {text}
        </p>
      ))}
    </div>
  );
}

function ProjectView({ project }: { project: Project }) {
  const { scene, space, layout, set, canvas, name, caption, about } = looks[project.id];
  const { canvasRef, nameRef, line, resting, ready, replay } = useScene(project.id, scene);
  const [open, setOpen] = useState(false);
  const details = useId();
  return (
    <article id={`project-${project.id}`} className={cn("pt-[20vh]", space)}>
      {/* With the details open there's more to read than fits, so touch screens let go of it */}
      <div data-hold className={cn("relative flex flex-col", !open && "snap-center", layout)}>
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
        <Ink className={cn("edge max-w-[36em]", about)}>
          <p>{project.tagline}</p>
          <ul className="mt-5 flex flex-wrap gap-x-7 gap-y-3">
            {project.links.map((l) => (
              <li key={l.href}>
                <Out href={l.href}>{l.label}</Out>
              </li>
            ))}
            <li>
              <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls={details} className={link}>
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
          <AnimatePresence initial={false}>{open && <Details id={details} project={project} />}</AnimatePresence>
        </Ink>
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
