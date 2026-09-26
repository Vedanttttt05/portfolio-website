import { useRef } from "react";
import { motion, useScroll, useSpring } from "motion/react";
import { experience } from "../data";
import { scrollToId } from "../lib/scroll";
import { Reveal, SectionHeading, Tag } from "./primitives";
import { ArrowRight } from "./icons";

export function Experience() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 60%"] });
  const scaleY = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  return (
    <section id="experience" className="wrap pt-28 sm:pt-40">
      <SectionHeading index="01 — Experience" title="Where I've shipped" sub="Production backend work on real-time trading infrastructure." />

      <div ref={ref} className="relative mt-14 pl-8 sm:mt-20 sm:pl-12">
        <div aria-hidden className="absolute bottom-3 left-[5px] top-3 w-px bg-line" />
        <motion.div aria-hidden style={{ scaleY }} className="absolute bottom-3 left-[5px] top-3 w-px origin-top bg-accent" />

        {experience.map((job) => (
          <Reveal key={job.company} className="relative pb-16">
            <span aria-hidden className="absolute -left-8 top-1.5 size-[11px] rounded-full border-2 border-accent bg-bg sm:-left-12" />
            <div className="grid gap-4 md:grid-cols-[200px_1fr] md:gap-10">
              <div>
                <p className="font-mono text-xs text-accent">{job.period}</p>
                <p className="mt-1 text-sm text-muted">{job.location}</p>
              </div>
              <div>
                <h3 className="font-display text-3xl font-medium tracking-tight">
                  {job.role} <span className="text-muted">· {job.company}</span>
                </h3>
                <ul className="mt-5 space-y-3">
                  {job.points.map((p, i) => (
                    <motion.li
                      key={p}
                      initial={{ opacity: 0, x: -8 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, margin: "-40px" }}
                      transition={{ duration: 0.5, delay: 0.1 + i * 0.07 }}
                      className="relative pl-5 text-[15px] leading-relaxed text-muted before:absolute before:left-0 before:top-[0.7em] before:h-px before:w-2.5 before:bg-fg/30"
                    >
                      {p}
                    </motion.li>
                  ))}
                </ul>
                <div className="mt-6 flex flex-wrap gap-2">
                  {job.tech.map((t) => (
                    <Tag key={t}>{t}</Tag>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>
        ))}

        <Reveal className="relative">
          <span aria-hidden className="absolute -left-8 top-1.5 size-[11px] rounded-full border-2 border-dashed border-muted bg-bg sm:-left-12" />
          <div className="grid gap-2 md:grid-cols-[200px_1fr] md:gap-10">
            <p className="font-mono text-xs text-muted">Next</p>
            <button onClick={() => scrollToId("contact")} className="group inline-flex items-center gap-2 text-left text-2xl font-semibold tracking-tight text-muted transition-colors hover:text-fg">
              Your team?
              <ArrowRight className="transition-transform duration-300 group-hover:translate-x-1" />
            </button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
