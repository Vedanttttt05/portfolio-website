import { Fragment, useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { motion } from "motion/react";
import { projects, skillGroups, skillsIn, usedIn } from "../data";
import { borrow } from "../lib/dot";
import { scrollToId } from "../lib/scroll";
import { DotSlot } from "./Dot";
import { Ink, link } from "./primitives";

const FIRST = skillsIn(skillGroups[0])[0];

/** The word that's being pointed at, and what to say if it isn't used in any of the projects. */
type Picked = { skill: string; word: HTMLElement; note: string };

/** Places a skill was used, with "all four projects" for short. */
function places(skill: string) {
  const all = usedIn(skill);
  const rest = all.filter((p) => !p.target.startsWith("project-"));
  return all.length - rest.length === projects.length ? [{ label: "all four projects", target: "projects" }, ...rest] : all;
}

/** A small note between the lines, under the word it's about. The dot comes along to point it out. */
function Note({ picked: { skill, word, note }, text, onLeave }: { picked: Picked; text: RefObject<HTMLDivElement | null>; onLeave: () => void }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const point = useRef<HTMLSpanElement>(null);
  const leave = useRef(onLeave);
  leave.current = onLeave;
  const used = places(skill);

  useLayoutEffect(() => {
    const el = ref.current!;
    const box = text.current!.getBoundingClientRect();
    const at = word.getBoundingClientRect();
    // Not over the edge on the right
    el.style.left = `${Math.max(0, Math.min(at.left - box.left, box.width - el.offsetWidth))}px`;
    el.style.top = `${at.bottom - box.top}px`;
    let up = true;
    borrow({
      id: skill,
      el: word,
      pose: () => {
        const r = point.current?.getBoundingClientRect() ?? word.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: 3.5 };
      },
      onHold: (held) => {
        if (!held && up) leave.current();
      },
    });
    return () => {
      up = false;
    };
  }, [skill, word, text]);

  return (
    <motion.p
      ref={ref}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25, delay: 0.12 }}
      className="absolute -mt-[0.35em] whitespace-nowrap text-[clamp(0.9rem,1.1vw,1.15rem)] leading-tight tracking-normal text-muted"
    >
      <span className="sr-only">{skill}: </span>
      <span ref={point} aria-hidden className="mr-2 inline-block size-[7px] align-[0.1em]" />
      {!used.length
        ? note
        : used.map((p, i) => (
            <Fragment key={p.label}>
              {i > 0 && (i === used.length - 1 ? " and " : ", ")}
              <button onClick={() => scrollToId(p.target)} className={link}>
                {p.label}
              </button>
            </Fragment>
          ))}
    </motion.p>
  );
}

export function Skills() {
  const [picked, setPicked] = useState<Picked | null>(null);
  const text = useRef<HTMLDivElement>(null);
  const hover = useRef(0);

  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    const from = (e.target as HTMLElement).dataset.skill;
    if (!step || !from) return;
    e.preventDefault();
    const all = [...text.current!.querySelectorAll<HTMLElement>("[data-skill]")];
    all[(all.findIndex((b) => b.dataset.skill === from) + step + all.length) % all.length].focus();
  };

  return (
    <section id="skills" className="edge pt-[30vh]">
      <Ink>
        {/* One running text, with enough room between the lines for a note and the dot */}
        <div ref={text} className="relative text-[clamp(1.4rem,2.55vw,3rem)] leading-[1.95] tracking-[-0.018em]">
          <h2 className="inline">
            What I use
            <DotSlot id="skills" />
          </h2>{" "}
          <div role="toolbar" aria-label="Skills. Use the arrow keys to see where each was used." onKeyDown={onKeyDown} className="inline">
            {skillGroups.map((group) => (
              <Fragment key={group.title}>
                <p className="inline">
                  {group.text.split(/\[(.+?)\]/).map((part, i) => {
                    if (i % 2 === 0)
                      return (
                        <span key={i} className="text-muted">
                          {part}
                        </span>
                      );
                    const pick = (word: HTMLElement) => setPicked({ skill: part, word, note: group.note });
                    return (
                      <button
                        key={i}
                        type="button"
                        data-skill={part}
                        // One stop for the Tab key, then the arrow keys
                        tabIndex={part === (picked?.skill ?? FIRST) ? 0 : -1}
                        onClick={(e) => pick(e.currentTarget)}
                        onFocus={(e) => pick(e.currentTarget)}
                        onPointerEnter={(e) => {
                          const el = e.currentTarget;
                          if (e.pointerType === "mouse") hover.current = window.setTimeout(() => pick(el), 90);
                        }}
                        onPointerLeave={() => clearTimeout(hover.current)}
                        className="cursor-default whitespace-nowrap leading-[1.3]"
                      >
                        {part}
                      </button>
                    );
                  })}
                </p>{" "}
              </Fragment>
            ))}
          </div>
          <div aria-live="polite">
            {picked && <Note key={picked.skill} picked={picked} text={text} onLeave={() => setPicked((p) => (p === picked ? null : p))} />}
          </div>
        </div>
      </Ink>
    </section>
  );
}
